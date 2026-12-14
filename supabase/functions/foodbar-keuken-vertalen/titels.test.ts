import { describe, it, expect } from 'vitest';
import titels from './titels.json';
import { vasteTitel, splitsRegels, voegRegelsSamen, titelEmmers, type VertaalVeld } from './logica';
const tabel = titels as Record<string, string[]>;
const veld = (key: string, bron: string, text: string, veilig = true): VertaalVeld => ({ key, bron, text, veilig, onzeker: veilig ? [] : ['betekenis niet bevestigd'] });
describe('vaste recepttitels', () => {
  it('vertaalt gewone titels en behoudt eigennamen', () => {
    expect(vasteTitel('Appeltaart vegan', 'en', tabel)).toBe('Vegan apple pie');
    expect(vasteTitel('  appeltaart  VEGAN ', 'es', tabel)).toBe('Tarta de manzana vegana');
    expect(vasteTitel('Harira', 'en', tabel)).toBe('Harira');
    expect(vasteTitel('Lady Blue', 'es', tabel)).toBe('Lady Blue');
  });
  it('houdt allergenen in titels correct', () => {
    expect(vasteTitel('pinda saus', 'en', tabel)).toBe('Peanut sauce');
    expect(vasteTitel('pinda saus', 'es', tabel)).toBe('Salsa de cacahuete');
    expect(vasteTitel('Noten tapenade', 'en', tabel)).toBe('Nut tapenade');
  });
  it('geeft niets voor Nederlands of een onbekende titel', () => {
    expect(vasteTitel('Appeltaart vegan', 'nl', tabel)).toBe(null);
    expect(vasteTitel('Gloednieuw gerecht', 'en', tabel)).toBe(null);
  });
  it('heeft voor elke titel een Engelse en Spaanse tekst', () => {
    for (const [nl, rij] of Object.entries(tabel)) expect(rij.length === 2 && rij.every((t) => t.trim().length > 0), nl).toBe(true);
  });
});
describe('bereiding per regel', () => {
  const bron = { key: 'recipe.bereiding', text: '1. Snij de ui\n\n2. Geen noten toevoegen\n3. Koel bewaren' };
  it('splitst alleen niet-lege regels en laat één regel heel', () => {
    expect(splitsRegels(bron).map((v) => v.key)).toEqual(['recipe.bereiding#0', 'recipe.bereiding#2', 'recipe.bereiding#3']);
    expect(splitsRegels({ key: 'ingredient.x', text: 'Ui' })).toEqual([{ key: 'ingredient.x', text: 'Ui' }]);
  });
  it('houdt een onzekere regel op de bron en telt die', () => {
    const [uit] = voegRegelsSamen([bron], [
      veld('recipe.bereiding#0', '1. Snij de ui', '1. Cut the onion'),
      veld('recipe.bereiding#2', '2. Geen noten toevoegen', '2. Geen noten toevoegen', false),
      veld('recipe.bereiding#3', '3. Koel bewaren', '3. Keep chilled'),
    ]);
    expect(uit.text).toBe('1. Cut the onion\n\n2. Geen noten toevoegen\n3. Keep chilled');
    expect(uit.veilig).toBe(true);
    expect(uit.deels).toBe(1);
    expect(uit.bron).toBe(bron.text);
  });
  it('valt volledig terug op de bron als niets veilig is of de regel niet meer klopt', () => {
    const [uit] = voegRegelsSamen([bron], [veld('recipe.bereiding#0', 'Andere bron', 'Other')]);
    expect(uit.veilig).toBe(false);
    expect(uit.text).toBe(bron.text);
  });
});
describe('nieuwe titels gebundeld', () => {
  it('dedupliceert, bundelt per beginletter en kapt boven de 40 niets af', () => {
    const emmers = titelEmmers(['Zoete soep', 'zoete  soep', 'Appel nieuw', ...Array.from({ length: 50 }, (_, i) => `Bietje ${i}`)], 40);
    expect(emmers.map((e) => e.length)).toEqual([1, 40, 10, 1]);
    expect(emmers.flat().length).toBe(52);
    expect(emmers[2][0].key).toBe('n0');
    expect(emmers[0][0]).toEqual({ key: 'n0', text: 'Appel nieuw' });
  });
});
