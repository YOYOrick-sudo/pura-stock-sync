import { describe, expect, it } from 'vitest';
import { afvalCategorieLabel, afvalLaatst, afvalTaakTekst, isAfvalTaakTitel } from './afvalTaak';
import { FRACTION_LABEL, SOURCE_LABEL, sluitTaak, terugTaak } from '../../supabase/functions/generate-waste-tasks/planning';

const p = (source: string, fraction: string) => ({ id: 'x', pickup_date: '2026-12-18', source, fraction });

describe('afvaltaken: vaste weergave', () => {
  it('vertaalt elke bron en afvalsoort die de generator kan maken, in EN en ES', () => {
    for (const source of Object.keys(SOURCE_LABEL)) for (const fraction of Object.keys(FRACTION_LABEL)) {
      for (const t of [sluitTaak('Midsland', p(source, fraction), '2026-12-17'), terugTaak(p(source, fraction), '2026-12-18')]) {
        expect(isAfvalTaakTitel(t.title)).toBe(true);
        for (const taal of ['en', 'es']) {
          expect(afvalTaakTekst(t.title, taal)).toBeTruthy();
          expect(afvalTaakTekst(t.description, taal)).toContain('2026-12-18');
        }
        expect(afvalTaakTekst(t.title, 'nl')).toBeNull();
      }
    }
  });
  it('noemt de juiste afvalsoort', () => {
    expect(afvalTaakTekst('🗑️ TST (grote) Glas-container aan de weg zetten', 'en')).toBe('🗑️ Put the TST (large) glass bin out at the road');
    expect(afvalTaakTekst('🗑️ Gemeente GFT-container aan de weg zetten', 'es')).toBe('🗑️ Sacar el contenedor de Ayuntamiento orgánico a la calle');
    expect(afvalTaakTekst('♻️ TST (grote) Restafval-container terughalen – pas als hij leeg is', 'en')).toBe('♻️ Bring the TST (large) general waste bin back in – only once it is empty');
    expect(afvalTaakTekst('♻️ TST (grote) Papier-container terughalen – pas als hij leeg is', 'es')).toBe('♻️ Recoger el contenedor de TST (grande) papel – solo cuando esté vacío');
    expect(afvalTaakTekst('♻️ Lege Gemeente Papier-container ophalen', 'en')).toBe('♻️ Bring the empty Council paper bin back in');
  });
  it('laat gewone taken en onbekende soorten met rust', () => {
    expect(afvalTaakTekst('Terras vegen', 'en')).toBeNull();
    expect(afvalTaakTekst('🗑️ Onbekend Iets-container aan de weg zetten', 'en')).toBeNull();
    expect(isAfvalTaakTitel('Container legen')).toBe(false);
    expect(afvalTaakTekst(null, 'es')).toBeNull();
  });
  it('zet Afval achteraan en behoudt de rest van de volgorde', () => {
    expect(Object.keys(afvalLaatst({ Binnen: 1, Afval: 2, Terras: 3, TERRAS: 4 }))).toEqual(['Binnen', 'Terras', 'TERRAS', 'Afval']);
    expect(Object.keys(afvalLaatst({ Binnen: 1, Terras: 3 }))).toEqual(['Binnen', 'Terras']);
    expect([afvalCategorieLabel('nl'), afvalCategorieLabel('en'), afvalCategorieLabel('es')]).toEqual(['Afval', 'Waste', 'Residuos']);
  });
});
