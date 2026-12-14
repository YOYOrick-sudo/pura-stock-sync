import { describe, it, expect } from 'vitest';
import { receptTitelVersie } from './receptTitelVersie';
const a = { id: '1', name: 'Vissoep' };
const b = { id: '2', name: 'Harira' };
describe('versie van de titellijst', () => {
  it('blijft gelijk bij een andere volgorde en is leeg zonder recepten', () => {
    expect(receptTitelVersie([a, b])).toBe(receptTitelVersie([b, a]));
    expect(receptTitelVersie([])).toBe('');
  });
  it('wijzigt bij een even lange hernoeming', () => {
    expect(receptTitelVersie([{ id: '1', name: 'Vissaus' }, b])).not.toBe(receptTitelVersie([a, b]));
  });
  it('wijzigt als twee recepten van naam wisselen of een recept wordt vervangen', () => {
    expect(receptTitelVersie([{ id: '1', name: 'Harira' }, { id: '2', name: 'Vissoep' }])).not.toBe(receptTitelVersie([a, b]));
    expect(receptTitelVersie([a, { id: '3', name: 'Harira' }])).not.toBe(receptTitelVersie([a, b]));
  });
});
