import { describe, it, expect } from 'vitest';
import { afdelingVoorApparaat, overdrachtAfdeling, leesTakenApparaat } from './takenApparaat';

const opslag = (v: Record<string, string>) => ({ getItem: (k: string) => v[k] ?? null });

describe('takenApparaat', () => {
  it('keuken-iPad op de Foodbar toont alleen de keukenlijst', () => {
    expect(afdelingVoorApparaat('Midsland', 'keuken')).toBe('keuken');
  });
  it('bediening-iPad toont alleen de bedieningslijst', () => {
    expect(afdelingVoorApparaat('Midsland', 'bediening')).toBe('voorkant');
  });
  it('onbekende iPad valt terug op bediening', () => {
    expect(leesTakenApparaat(opslag({}))).toBe('bediening');
    expect(leesTakenApparaat(opslag({ foh_device_mode_midsland: 'keuken' }))).toBe('keuken');
  });
  it('overdracht apart op de Foodbar, één overdracht in West', () => {
    expect(overdrachtAfdeling('Midsland', 'keuken')).toBe('keuken');
    expect(overdrachtAfdeling('Midsland', 'bediening')).toBe('bediening');
    expect(overdrachtAfdeling('West', 'keuken')).toBe('bediening');
  });
});
