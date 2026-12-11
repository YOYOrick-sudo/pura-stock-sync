import { describe, expect, it } from 'vitest';
import { vertaalMidsland } from './midsland';
import i18n from './index';
import nl from './midsland-nl.json';
import en from './midsland-en.json';
import es from './midsland-es.json';

describe('Midsland-only presentation', () => {
  it('never changes West or the unselected location, even with a saved foreign language', () => {
    for (const location of ['West', '', null, undefined]) {
      for (const language of ['nl', 'en', 'es']) {
        expect(vertaalMidsland('Naam medewerker', location, language)).toBe('Naam medewerker');
      }
    }
  });
  it('keeps unknown staff content unchanged and localizes only registered Midsland labels', () => {
    expect(vertaalMidsland('Naam medewerker', 'Midsland', 'es')).toBe('Nombre del empleado');
    expect(vertaalMidsland('Eigen bericht met bouillon', 'Midsland', 'es')).toBe('Eigen bericht met bouillon');
    expect(vertaalMidsland('Naam medewerker', 'Midsland', 'nl')).toBe('Naam medewerker');
  });
  it('has complete non-empty dictionaries with identical literal keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(nl).sort());
    expect(Object.keys(es).sort()).toEqual(Object.keys(nl).sort());
    for (const key of Object.keys(nl)) {
      expect(i18n.exists(key, { lng: 'en', ns: 'midsland', keySeparator: false, nsSeparator: false })).toBe(true);
      expect((es as Record<string, string>)[key]?.trim()).not.toBe('');
    }
  });
});