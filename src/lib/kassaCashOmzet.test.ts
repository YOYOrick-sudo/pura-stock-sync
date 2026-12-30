import { describe, expect, it } from 'vitest';
import { isCashOmzetGeldig } from './kassaCashOmzet';

describe('isCashOmzetGeldig', () => {
  it('weigert een lege cash-omzet op beide vestigingen', () => {
    expect(isCashOmzetGeldig('', 'West')).toBe(false);
    expect(isCashOmzetGeldig('', 'Midsland')).toBe(false);
  });

  it('staat €0 cash-omzet alleen op West toe', () => {
    expect(isCashOmzetGeldig(0, 'West')).toBe(true);
    expect(isCashOmzetGeldig(0, 'Midsland')).toBe(false);
  });

  it('houdt Midsland gelijk aan de bestaande eis groter dan 0', () => {
    expect(isCashOmzetGeldig(0.01, 'Midsland')).toBe(true);
    expect(isCashOmzetGeldig(12.5, 'Midsland')).toBe(true);
    expect(isCashOmzetGeldig(-1, 'Midsland')).toBe(false);
  });

  it('weigert een negatieve cash-omzet ook op West', () => {
    expect(isCashOmzetGeldig(-0.01, 'West')).toBe(false);
    expect(isCashOmzetGeldig(0.01, 'West')).toBe(true);
  });

  it('laat een onbekende vestiging dezelfde eis als Midsland houden', () => {
    expect(isCashOmzetGeldig(0, '')).toBe(false);
    expect(isCashOmzetGeldig(0, null)).toBe(false);
    expect(isCashOmzetGeldig(5, 'Test')).toBe(true);
  });
});
