import { describe, it, expect } from 'vitest';
import { keukenPdfRijen } from './keukenPdfLijsten';

const rijen = keukenPdfRijen();
const per = (s: string) => rijen.filter(r => r.bron_sleutel.startsWith(`${s}-`));

describe('Midsland-keukenlijsten uit de pdf', () => {
  it('aantallen per document', () => {
    expect(per('open').length).toBe(32);
    expect(per('tussen').length).toBe(33);
    expect(per('sluit-warm').length).toBe(41);
    expect(per('sluit-koud').length).toBe(41);
  });
  it('27 subtaken en 9 sterren', () => {
    expect(rijen.filter(r => r.ouder_sleutel).length).toBe(27);
    expect(rijen.filter(r => r.markering === 'ster').length).toBe(9);
  });
  it('subkoppen in bronvolgorde', () => {
    const koppen = (s: string) => [...new Set(per(s).map(r => r.kop))];
    expect(koppen('open')).toEqual(['Algemeen aanzetten', 'Koelwerkbank & pas openen', 'Mise en place water & brood', 'Bain-marie & stoomapparaat', 'Apparatuur aanzetten — vanaf 09:30', 'Zoet op de bar — klaar vóór 10:00', 'Doorlopend tijdens de ochtend']);
    expect(koppen('sluit-koud')).toEqual(['Aanvullen — in één ronde', 'Schoonmaken', 'Afval & afsluiten', 'Spoelkeuken', 'Algemeen / Samen', 'Voor je stopt']);
  });
  it('subtaken verwijzen naar een hoofdtaak die vóór hen staat in dezelfde lijst', () => {
    for (const r of rijen.filter(r => r.ouder_sleutel)) {
      const ouder = rijen.find(o => o.bron_sleutel === r.ouder_sleutel)!;
      expect(ouder.ouder_sleutel).toBeNull(); expect(ouder.kant).toBe(r.kant); expect(ouder.sort_order).toBeLessThan(r.sort_order);
    }
  });
  it('unieke sleutels en strikt oplopende volgorde per fase', () => {
    expect(new Set(rijen.map(r => r.bron_sleutel)).size).toBe(rijen.length);
    for (const f of ['open', 'tussen', 'sluit']) {
      const s = rijen.filter(r => r.fase === f).map(r => r.sort_order);
      expect(s).toEqual([...s].sort((a, b) => a - b));
      expect(new Set(s).size).toBe(s.length);
    }
  });
  it('elke kant heeft eigen afsluitinstructies', () => {
    const sterren = (k: string) => rijen.filter(r => r.kant === k && r.markering === 'ster').map(r => r.bron_sleutel);
    expect(sterren('warm')).toHaveLength(3);
    expect(sterren('koud')).toHaveLength(3);
    expect(sterren('warm').some(s => sterren('koud').includes(s))).toBe(false);
  });
  it('getallen, °, % en tijden staan in alle drie talen', () => {
    const tokens = (s: string) => (s.match(/\d+(?:[.,:/]\d+)*|°|%/g) ?? []).sort();
    for (const r of rijen) for (const [nl, en, es] of [[r.title, r.title_en, r.title_es], [r.kop, r.kop_en, r.kop_es], [r.description ?? '', r.description_en ?? '', r.description_es ?? '']]) {
      expect(tokens(en), `${r.bron_sleutel} EN`).toEqual(tokens(nl));
      expect(tokens(es), `${r.bron_sleutel} ES`).toEqual(tokens(nl));
    }
  });
  it('ontkenningen en verboden gaan mee', () => {
    const neg = { en: /\b(no|not|nothing|never|don't|do not|only)\b/i, es: /\b(no|nada|ni|nunca|solo)\b|¡no/i };
    for (const r of rijen) if (/\b(niet|géén|geen|niets)\b/i.test(r.title)) {
      expect(r.title_en, r.bron_sleutel).toMatch(neg.en);
      expect(r.title_es, r.bron_sleutel).toMatch(neg.es);
    }
  });
  it('merken en namen blijven herkenbaar', () => {
    for (const r of rijen) for (const naam of ['Rational', 'Tork', 'Horeko', 'Jorian', 'Josefien']) if (r.title.includes(naam)) {
      expect(r.title_en).toContain(naam); expect(r.title_es).toContain(naam);
    }
  });
  it('EN vult aan waar NL meer zegt', () => {
    expect(per('sluit-warm').find(r => r.title.startsWith('Opzetkoeling volledig'))!.title_en).toMatch(/backup|spare/i);
    expect(per('sluit-koud')[0].title_en).toMatch(/walk-in/i);
  });
  it('patisserielijst bij Zoet bijvullen', () => {
    const r = rijen.find(r => r.title.startsWith('Zoet bijvullen'))!;
    expect(r.description).toContain('Wortel-kaneel-vanille muffin');
    expect(r.description_es).toContain('Pastel de nata');
  });
});

import { groepeerPdfTaken, kies } from '@/components/foh/KeukenPdfLijst';
describe('weergave pdf-lijst', () => {
  const taken = keukenPdfRijen().filter(r => r.fase === 'sluit').map((r, i) => ({ ...r, id: `t${i}`, completed: false }));
  it('Sluiten splitst in Warme en Koude kant met elk 6 koppen', () => {
    const g = groepeerPdfTaken([...taken].reverse());
    expect(g.map(k => k.kant)).toEqual(['warm', 'koud']);
    expect(g.map(k => k.koppen.length)).toEqual([6, 6]);
    expect(g[0].koppen[1].taken[0].sub).toHaveLength(3);
  });
  it('taal kiest vaste tekst met NL-terugval, zelfde id', () => {
    const r = taken[0];
    expect(kies('es', r.title, r.title_en, r.title_es)).toBe(r.title_es);
    expect(kies('es', r.title, r.title_en, null)).toBe(r.title);
  });
});

import { zichtbareKant } from '@/components/foh/KeukenPdfLijst';
import { kopGroepen, kantTellers, herordenBinnenGroep, kantLabel } from './keukenKopGroepen';
describe('kantkeuze en beheergroepen', () => {
  const sluit = keukenPdfRijen().filter(r => r.fase === 'sluit').map((r, i) => ({ ...r, id: `t${i}`, completed: false, category: 'Keuken' }));
  it('Sluiten toont één kant tegelijk: beide kanten zijn te kiezen, elk met 41 eigen taken', () => {
    const g = groepeerPdfTaken(sluit);
    const kanten = g.map(k => k.kant);
    expect(zichtbareKant(kanten, 'warm')).toBe('warm');
    expect(zichtbareKant(kanten, 'koud')).toBe('koud');
    for (const kant of ['warm', 'koud']) {
      const zichtbaar = g.filter(k => k.kant === zichtbareKant(kanten, kant)).flatMap(k => k.koppen.flatMap(c => c.taken.flatMap(x => [x.taak, ...x.sub])));
      expect(zichtbaar).toHaveLength(41);
      expect(zichtbaar.every(t => t.kant === kant)).toBe(true);
    }
  });
  it('lijst zonder kanten (Openen, Tussen) toont alles zonder keuze', () => {
    expect(zichtbareKant([null], 'koud')).toBeNull();
    for (const [fase, n] of [['open', 7], ['tussen', 3]] as const) {
      const g = groepeerPdfTaken(keukenPdfRijen().filter(r => r.fase === fase).map((r, i) => ({ ...r, id: `x${i}`, completed: false })));
      expect(g).toHaveLength(1);
      expect(g[0].koppen).toHaveLength(n);
    }
  });
  it('beheer groepeert op kant en kop, nooit op de ene opgeslagen categorie', () => {
    const g = kopGroepen(sluit, ['Keuken']);
    const uitKop = g.filter(x => x.uitKop);
    expect(uitKop).toHaveLength(12);
    expect(uitKop.filter(x => x.kant === 'warm')).toHaveLength(6);
    expect(new Set(uitKop.map(x => x.sleutel)).size).toBe(12);
    expect(uitKop.every(x => x.taken.every(t => t.kant === x.kant && t.category === 'Keuken'))).toBe(true);
    expect(kantTellers(uitKop)).toEqual([{ kant: 'warm', aantal: 41, koppen: 6 }, { kant: 'koud', aantal: 41, koppen: 6 }]);
    expect(g[g.length - 1]).toMatchObject({ uitKop: false, category: 'Keuken', taken: [] });
    expect(kantLabel('koud', 'es')).toBe('Lado frío');
  });
  it('volgorde wijzigen blijft binnen de groep en hergebruikt dezelfde sort_order-waarden', () => {
    const groep = kopGroepen(sluit).find(x => x.kant === 'koud')!;
    const [a, b, c] = groep.taken;
    const u = herordenBinnenGroep(groep.taken, c.id, a.id);
    expect(u.map(x => x.sort_order).sort((x, y) => x - y)).toEqual([a.sort_order, b.sort_order, c.sort_order]);
    expect(u.find(x => x.id === c.id)!.sort_order).toBe(a.sort_order);
    expect(herordenBinnenGroep(groep.taken, a.id, a.id)).toEqual([]);
  });
});
