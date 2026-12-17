import { describe, expect, it } from 'vitest';
import { isClosed, sluitDatum, sluitNuAanmaken, sluitTaak, terugDatum, terugTaak } from './planning.ts';

const p = (pickup_date: string, source = 'tst', fraction = 'restafval') => ({ id: pickup_date + source + fraction, pickup_date, source, fraction });

describe('Midsland: open en dicht', () => {
  it('kent de vaste dagen en de kerstuitzonderingen 2026', () => {
    expect(isClosed('Midsland', '2026-12-21')).toBe(true);  // ma
    expect(isClosed('Midsland', '2026-12-22')).toBe(true);  // di
    expect(isClosed('Midsland', '2026-12-26')).toBe(true);  // za, dicht
    expect(isClosed('Midsland', '2026-12-27')).toBe(false); // zo
    expect(isClosed('Midsland', '2026-12-28')).toBe(true);  // ma
    expect(isClosed('Midsland', '2026-12-29')).toBe(false); // di, open
    expect(isClosed('Midsland', '2026-06-15')).toBe(false);
  });
  it('kent de winterstop 11 jan t/m 11 feb 2027', () => {
    expect(isClosed('Midsland', '2027-01-10')).toBe(false);
    expect(isClosed('Midsland', '2027-01-11')).toBe(true);
    expect(isClosed('Midsland', '2027-01-27')).toBe(true); // woensdag in de stop
    expect(isClosed('Midsland', '2027-02-11')).toBe(true);
    expect(isClosed('Midsland', '2027-02-12')).toBe(false);
  });
});

describe('Midsland: dag waarop de container aan de weg gaat', () => {
  it.each([
    ['2026-12-18', '2026-12-17'], // vr → do
    ['2026-12-22', '2026-12-20'], // di → zo
    ['2026-12-24', '2026-12-23'],
    ['2026-12-30', '2026-12-29'], // wo → di 29 (open), niet zo 27
    ['2026-12-31', '2026-12-30'],
    ['2027-01-05', '2027-01-03'], // di → zo
    ['2027-01-06', '2027-01-03'], // wo → zo
    ['2027-01-08', '2027-01-07'],
    ['2027-02-16', '2027-02-14'], // eerste dinsdag na de stop
    ['2026-12-27', '2026-12-25'], // zo → vr, want za 26 dicht
  ])('%s → %s', (pickup, due) => expect(sluitDatum('Midsland', pickup)).toBe(due));

  it('plant niets voor ophalingen in of direct na de winterstop', () => {
    for (const d of ['2027-01-14', '2027-01-15', '2027-01-19', '2027-01-28', '2027-02-05', '2027-02-11', '2027-02-12'])
      expect(sluitDatum('Midsland', d)).toBeNull();
  });

  it('maakt alleen op de dag zelf aan: niet vooruit, niet achteraf', () => {
    expect(sluitNuAanmaken('Midsland', '2026-12-17', '2026-12-17')).toBe(true);
    expect(sluitNuAanmaken('Midsland', '2026-12-17', '2026-12-16')).toBe(false);
    expect(sluitNuAanmaken('Midsland', '2026-12-17', '2026-12-18')).toBe(false);
  });
});

describe('Midsland: dag waarop de lege container terugkomt', () => {
  it.each([
    ['2026-12-18', '2026-12-18'], // open ophaaldag → dezelfde dag, niet een dag later
    ['2026-12-21', '2026-12-23'], // ma dicht → wo
    ['2026-12-22', '2026-12-23'], // di dicht → wo
    ['2026-12-23', '2026-12-23'],
    ['2026-12-24', '2026-12-24'],
    ['2026-12-28', '2026-12-29'], // ma dicht → di 29 (open)
    ['2026-12-30', '2026-12-30'],
    ['2026-12-31', '2026-12-31'],
    ['2027-01-05', '2027-01-06'], // jaarwisseling: di → wo
    ['2027-01-08', '2027-01-08'],
    ['2027-02-16', '2027-02-17'], // eerste dinsdag na de winterstop
  ])('%s → %s', (pickup, terug) => expect(terugDatum(pickup)).toBe(terug));

  it('nooit vóór de ophaaldag en hooguit 3 dagen later, altijd op een open dag', () => {
    for (let i = 0; i < 400; i++) {
      const d = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
      const t = terugDatum(d);
      if (!t) continue;
      expect(t >= d).toBe(true);
      expect((Date.parse(t) - Date.parse(d)) / 86400000).toBeLessThanOrEqual(3);
      expect(isClosed('Midsland', t)).toBe(false);
      expect(sluitDatum('Midsland', d)).not.toBeNull();
    }
  });

  it('winterstop: geen terughaaltaak over de sluiting heen of zonder buitenzetdag', () => {
    // ma 11 en di 12 jan: wel buiten gezet (zo 10), maar geen open dag binnen 3 dagen.
    for (const d of ['2027-01-11', '2027-01-12', '2027-01-14', '2027-01-28', '2027-02-10', '2027-02-11', '2027-02-12'])
      expect(terugDatum(d)).toBeNull();
  });
});

describe('taakinhoud', () => {
  it('Midsland: buitenzetten onderaan de tussenlijst, terughalen op de openlijst, beide voorkant', () => {
    const s = sluitTaak('Midsland', p('2026-12-18'), '2026-12-17');
    expect(s).toMatchObject({ department: 'voorkant', category: 'Afval', phase: 'tussen', due_date: '2026-12-17', location: 'Midsland', sort_order: 9990 });
    expect(s.title).toBe('🗑️ TST (grote) Restafval-container aan de weg zetten');
    expect(s.description).toBe('Container wordt opgehaald op 2026-12-18');
    const t = terugTaak(p('2026-12-22', 'tst', 'glas'), '2026-12-23');
    expect(t).toMatchObject({ department: 'voorkant', category: 'Afval', phase: 'open', due_date: '2026-12-23', location: 'Midsland' });
    expect(t.title).toBe('♻️ TST (grote) Glas-container terughalen – pas als hij leeg is');
    expect(t.description).toContain('2026-12-22');
  });
  it('weigert een onbekende bron in plaats van "undefined" in de titel', () => {
    expect(() => sluitTaak('Midsland', p('2026-12-18', 'onbekend'), '2026-12-17')).toThrow();
  });
});

describe('West blijft zoals het was', () => {
  // Oude regel, letterlijk: woensdag dicht, laatste open dag binnen 7 dagen.
  const oud = (pickup: string) => {
    const [y, m, d] = pickup.split('-').map(Number);
    for (let i = 1; i <= 7; i++) {
      const dt = new Date(Date.UTC(y, m - 1, d - i));
      if (dt.getUTCDay() !== 3) return dt.toISOString().slice(0, 10);
    }
    return '';
  };
  it('geeft voor elke dag van dec 2026 t/m 2027 dezelfde dag als de oude regel', () => {
    for (let i = 0; i < 400; i++) {
      const d = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
      expect(sluitDatum('West', d)).toBe(oud(d));
      expect(isClosed('West', d)).toBe(new Date(d + 'T00:00:00Z').getUTCDay() === 3);
    }
  });
  it('houdt samen, Extra Maandag en inhalen (vandaag of eerder)', () => {
    const s = sluitTaak('West', p('2027-01-05', 'gemeente', 'klein_tuinafval'), '2027-01-04');
    expect(s).toEqual({
      location: 'West', title: '🗑️ Gemeente Klein tuinafval-container aan de weg zetten', due_date: '2027-01-04', phase: 'sluit',
      category: 'Extra Maandag', department: 'samen', priority: 1, estimated_minutes: 5, description: 'Container wordt opgehaald op 2027-01-05',
    });
    expect(s.title).toBe('🗑️ Gemeente Klein tuinafval-container aan de weg zetten');
    expect(s.description).toBe('Container wordt opgehaald op 2027-01-05');
    expect(sluitNuAanmaken('West', '2027-01-04', '2027-01-05')).toBe(true);
    expect(sluitNuAanmaken('West', '2027-01-04', '2027-01-03')).toBe(false);
  });
});
