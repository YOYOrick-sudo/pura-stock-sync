import { describe, it, expect } from 'vitest';
import { afdelingVoorApparaat, hoortBijMidslandApparaat, midslandAfdelingFilter, midslandBeheerAfdeling, overdrachtAfdeling } from './takenApparaat';

describe('Foodbar keuken/bediening scheiding', () => {
  it('keuken-iPad ziet alleen keukentaken', () => {
    expect(hoortBijMidslandApparaat('keuken', 'keuken')).toBe(true);
    for (const d of ['voorkant', 'achterkant', null, undefined]) expect(hoortBijMidslandApparaat(d, 'keuken')).toBe(false);
  });
  it('bediening-iPad ziet voorkant, achterkant en historisch NULL, nooit keuken', () => {
    for (const d of ['voorkant', 'achterkant', null, undefined]) expect(hoortBijMidslandApparaat(d, 'bediening')).toBe(true);
    expect(hoortBijMidslandApparaat('keuken', 'bediening')).toBe(false);
  });
  it('filter volgt dezelfde regel', () => {
    expect(midslandAfdelingFilter('keuken')).toBe('department.eq.keuken');
    expect(midslandAfdelingFilter('bediening')).toBe('department.is.null,department.neq.keuken');
  });
  it('beheer houdt keuken als keuken', () => {
    expect(midslandBeheerAfdeling('keuken')).toBe('keuken');
    expect(midslandBeheerAfdeling('achterkant')).toBe('achterkant');
    expect(midslandBeheerAfdeling(null)).toBe('voorkant');
  });
  it('West blijft ongemoeid', () => {
    expect(afdelingVoorApparaat('West', 'bediening')).toBe('bediening');
    expect(overdrachtAfdeling('West', 'keuken')).toBe('bediening');
    expect(overdrachtAfdeling('Midsland', 'keuken')).toBe('keuken');
  });
});
