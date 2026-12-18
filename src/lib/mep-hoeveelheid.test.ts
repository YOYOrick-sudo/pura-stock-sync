import { describe, expect, it } from 'vitest';
import {
  GN_EENHEDEN,
  MEP_EENHEDEN_MIDSLAND,
  formatMepHoeveelheidMidsland,
  isReceptEenheid,
  isZwarteBakEenheid,
  mepEenheidInvoer,
  mepEenheidNaam,
  mepEenheidOpslaan,
  splitsAantalUitTitel,
  zelfdeMepEenheid,
  MEP_EENHEDEN,
  formatMepHoeveelheid,
  isGnEenheid,
  mepAantalStap,
  rondMepAantal,
} from './mep-hoeveelheid';

describe('GN-eenheden en halve bakken', () => {
  it('bevat alle zes GN-maten in de vaste keuzelijst', () => {
    for (const gn of GN_EENHEDEN) {
      expect(MEP_EENHEDEN).toContain(gn);
      expect(isGnEenheid(gn)).toBe(true);
    }
    expect(isGnEenheid('bak')).toBe(false);
  });

  it('toont GN-bakken en halve bakken overal gelijk', () => {
    expect(formatMepHoeveelheid(0.5, 'GN 1/4')).toBe('½ GN 1/4');
    expect(formatMepHoeveelheid(2, 'GN 1/3')).toBe('2 × GN 1/3');
    expect(formatMepHoeveelheid(1.5, 'GN 1/2')).toBe('1½ × GN 1/2');
    expect(formatMepHoeveelheid(2, 'bak')).toBe('2 bak');
    expect(formatMepHoeveelheid(0.5, 'bak')).toBe('½ bak');
    expect(formatMepHoeveelheid(null, 'GN 1/6')).toBeNull();
  });

  it('stapt in halven bij GN-eenheden met ondergrens 0,5', () => {
    expect(mepAantalStap('GN 1/4')).toBe(0.5);
    expect(mepAantalStap('stuks')).toBe(1);
    expect(rondMepAantal(1 - mepAantalStap('GN 1/4'))).toBe(0.5);
    expect(rondMepAantal(0.5 - mepAantalStap('GN 1/4'))).toBe(0.5);
    expect(rondMepAantal(0.5 + mepAantalStap('GN 1/4'))).toBe(1);
  });
});
describe('Midsland: zwarte bak en × het recept', () => {
  it('toont zwarte bakken met enkel- en meervoud', () => {
    expect(formatMepHoeveelheidMidsland(1, 'zwarte bak')).toBe('1 zwarte bak');
    expect(formatMepHoeveelheidMidsland(2, 'zwarte bak')).toBe('2 zwarte bakken');
    expect(formatMepHoeveelheidMidsland(0.5, 'zwarte bak')).toBe('½ zwarte bak');
    expect(formatMepHoeveelheidMidsland(1, 'zwarte bak', 'en')).toBe('1 black container');
    expect(formatMepHoeveelheidMidsland(2, 'zwarte bak', 'en')).toBe('2 black containers');
    expect(formatMepHoeveelheidMidsland(0.5, 'zwarte bak', 'es')).toBe('½ recipiente negro');
    expect(formatMepHoeveelheidMidsland(2, 'zwarte bak', 'es')).toBe('2 recipientes negros');
  });

  it('toont batch en recept als vermenigvuldiger van het recept, nooit als batch', () => {
    for (const bron of ['batch', 'recept', 'Recept']) {
      expect(formatMepHoeveelheidMidsland(1, bron)).toBe('1× het recept');
      expect(formatMepHoeveelheidMidsland(2, bron)).toBe('2× het recept');
      expect(formatMepHoeveelheidMidsland(0.5, bron)).toBe('½× het recept');
      expect(formatMepHoeveelheidMidsland(1, bron, 'en')).toBe('1× the recipe');
      expect(formatMepHoeveelheidMidsland(1, bron, 'es')).toBe('1× la receta');
      expect(mepEenheidNaam(bron)).toBe('recept');
      expect(mepEenheidInvoer(bron)).toBe('recept');
    }
    expect(mepEenheidNaam('batch', 'en')).toBe('recipe');
    expect(mepEenheidNaam('zwarte bak', 'es')).toBe('recipiente negro');
  });

  it('laat gewone eenheden en GN ongewijzigd', () => {
    expect(formatMepHoeveelheidMidsland(2, 'bak')).toBe('2 bak');
    expect(formatMepHoeveelheidMidsland(2, 'GN 1/3')).toBe('2 × GN 1/3');
    expect(formatMepHoeveelheidMidsland(3, 'stuks', 'en', () => 'pcs')).toBe('3 pcs');
    expect(formatMepHoeveelheidMidsland(null, 'batch')).toBeNull();
  });

  it('bewaart de bronwaarde als de eenheid niet wisselt', () => {
    expect(mepEenheidOpslaan('recept', 'batch')).toBe('batch');
    expect(mepEenheidOpslaan('recept', 'Recept')).toBe('Recept');
    expect(mepEenheidOpslaan('batch', 'Recept')).toBe('Recept');
    expect(mepEenheidOpslaan('recept', 'stuks')).toBe('batch');
    expect(mepEenheidOpslaan('recipe', null)).toBe('batch');
    expect(mepEenheidOpslaan('zwarte bakken', 'bak')).toBe('zwarte bak');
    expect(mepEenheidOpslaan('zwarte bak', 'zwarte bak')).toBe('zwarte bak');
    expect(mepEenheidOpslaan('bak', 'batch')).toBe('bak');
    expect(mepEenheidOpslaan(' GN 1/3 ', 'batch')).toBe('GN 1/3');
    expect(mepEenheidOpslaan('', 'batch')).toBeNull();
  });

  it('heeft één knop per keuze', () => {
    expect(new Set(MEP_EENHEDEN_MIDSLAND).size).toBe(MEP_EENHEDEN_MIDSLAND.length);
    expect(MEP_EENHEDEN_MIDSLAND.filter((e) => isReceptEenheid(e))).toHaveLength(1);
    expect(MEP_EENHEDEN_MIDSLAND.filter((e) => isZwarteBakEenheid(e))).toHaveLength(1);
    expect(zelfdeMepEenheid('batch', 'Recept')).toBe(true);
    expect(zelfdeMepEenheid('bak', 'zwarte bak')).toBe(false);
    expect(zelfdeMepEenheid('bak', 'bak')).toBe(true);
  });

  it('herkent zwarte bakken en × het recept in de titel, alleen in Midsland', () => {
    const m = { midsland: true };
    expect(splitsAantalUitTitel('2 zwarte bakken soep', m)).toMatchObject({ titel: 'Soep', aantal: 2, eenheid: 'zwarte bak' });
    expect(splitsAantalUitTitel('soep 1 zwarte bak', m)).toMatchObject({ titel: 'Soep', aantal: 1, eenheid: 'zwarte bak' });
    expect(splitsAantalUitTitel('soep 2x het recept', m)).toMatchObject({ titel: 'Soep', aantal: 2, eenheid: 'batch' });
    expect(splitsAantalUitTitel('2× recept hummus', m)).toMatchObject({ titel: 'Hummus', aantal: 2, eenheid: 'batch' });
    expect(splitsAantalUitTitel('½x het recept soep', m)).toMatchObject({ titel: 'Soep', aantal: 0.5, eenheid: 'batch' });
    // bestaande herkenning blijft gelijk
    expect(splitsAantalUitTitel('2x taco', m)).toMatchObject({ titel: 'Taco', aantal: 2, eenheid: 'stuks' });
    expect(splitsAantalUitTitel('2 bakken soep', m)).toMatchObject({ titel: 'Soep', aantal: 2, eenheid: 'bak' });
    expect(splitsAantalUitTitel('Zwarte bakken afwassen', m)).toMatchObject({ aantal: null, aangepast: false });
    // West: precies zoals voorheen
    for (const tekst of ['2 zwarte bakken soep', 'soep 2x het recept', '2x taco', 'soep 2 bakken']) {
      expect(splitsAantalUitTitel(tekst)).toEqual(splitsAantalUitTitel(tekst, { midsland: false }));
    }
    expect(splitsAantalUitTitel('soep 2x het recept').eenheid).toBeNull();
    expect(splitsAantalUitTitel('2 zwarte bakken soep').aantal).toBeNull();
  });
});
