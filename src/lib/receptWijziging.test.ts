import { describe, expect, it } from 'vitest';
import { receptFout, receptWijziging, type ReceptFormulier } from './receptWijziging';

const basis: ReceptFormulier = {
  name: 'Hummus', type: 'halffabricaat', category: 'Sauzen', bereiding: 'Meng alles.',
  thtDagen: '90', porties: '4', arbeidMinuten: '10',
  ingredients: [
    { id: 'a', ingredient_id: 'master-a', naam: 'Citroen', hoeveelheid: '1', eenheid: 'stuks', sort_order: 10 },
    { id: 'b', ingredient_id: 'master-b', naam: 'Tahini', hoeveelheid: '50', eenheid: 'g', sort_order: 30 },
  ],
};

describe('automatisch opslaan van bestaande recepten', () => {
  it('schrijft niets na openen of bij een lege invoerrij', () => {
    expect(receptWijziging(basis, basis)).toBeNull();
    const leeg = { id: 'c', naam: '', hoeveelheid: '', sort_order: 31 };
    expect(receptWijziging(basis, { ...basis, ingredients: [...basis.ingredients, leeg] })).toBeNull();
  });

  it('laat uitzonderlijke houdbaarheid en alle ingrediënten ongemoeid bij tekstbewerking', () => {
    const f = { ...basis, bereiding: 'Maal eerst de tahini.' };
    expect(receptFout(f, basis)).toBeNull();
    expect(receptWijziging(basis, f)).toEqual({
      recept: { bereiding: f.bereiding }, nieuw: [], gewijzigd: [], verwijderd: [],
    });
  });

  it('verandert alleen de hoeveelheid op de bijbehorende regel', () => {
    const [a, b] = basis.ingredients;
    const f = { ...basis, ingredients: [a, { ...b, hoeveelheid: ' 0,5 ' }] };
    expect(receptWijziging(basis, f)).toEqual({
      recept: {}, nieuw: [], gewijzigd: [{ id: 'b', patch: { hoeveelheid: '0,5' } }], verwijderd: [],
    });
  });

  it('verplaatst regels zonder koppelingen te vervangen', () => {
    const [a, b] = basis.ingredients;
    const f = { ...basis, ingredients: [{ ...b, sort_order: 10 }, { ...a, sort_order: 30 }] };
    expect(receptWijziging(basis, f)).toEqual({
      recept: {}, nieuw: [], gewijzigd: [{ id: 'b', patch: { sort_order: 10 } }, { id: 'a', patch: { sort_order: 30 } }], verwijderd: [],
    });
  });

  it('verwijdert alleen de gekozen regel en behoudt de id van een toevoeging bij opnieuw proberen', () => {
    const nieuw = { id: 'c', naam: 'Munt', hoeveelheid: '3', eenheid: 'g', sort_order: 31, ingredient_id: null };
    const f = { ...basis, ingredients: [basis.ingredients[1], nieuw] };
    expect(receptWijziging(basis, f)).toEqual({ recept: {}, nieuw: [nieuw], gewijzigd: [], verwijderd: ['a'] });
    expect(receptWijziging(f, f)).toBeNull();
  });

  it('stuurt geen lege naam, halve getallen of half ingevulde regels', () => {
    expect(receptFout({ ...basis, name: '  ' }, basis)).toBe('naam');
    expect(receptFout({ ...basis, porties: '1.2' }, basis)).toBe('porties');
    expect(receptFout({ ...basis, arbeidMinuten: '-5' }, basis)).toBe('minuten');
    expect(receptFout({ ...basis, thtDagen: '' }, basis)).toBe('dagen');
    expect(receptFout({ ...basis, thtDagen: '31' }, basis)).toBe('dagen');
    expect(receptFout({ ...basis, ingredients: [{ id: 'c', naam: ' ', hoeveelheid: '1', sort_order: 0 }] }, basis)).toBe('ingredient');
  });
});
