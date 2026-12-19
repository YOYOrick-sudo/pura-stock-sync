import { describe, expect, it } from 'vitest';
import i18n from '../../src/i18n';
import { tx } from '../../src/i18n/tx';
import { zetSchermVestiging } from '../../src/i18n/schermVestiging';
import keys from '../../src/i18n/ui-sleutels.json';
import en from '../../src/i18n/ui.en.json';
import es from '../../src/i18n/ui.es.json';

describe('supplied Midsland release boundaries', () => {
  it('contains all 2943 unique Midsland UI keys in both languages', () => {
    expect(keys).toHaveLength(2943);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(expect.arrayContaining(['Bereid','Ontdooid','T.h.t.','Vrije sticker','onbekende fout']));
    expect(Object.keys(en).sort()).toEqual([...keys].sort());
    expect(Object.keys(es).sort()).toEqual([...keys].sort());
  });
  it('does not translate West or an unselected location with a foreign language active', async () => {
    for (const language of ['en', 'es']) {
      await i18n.changeLanguage(language);
      for (const location of ['West', '']) {
        zetSchermVestiging(location);
        expect(tx('Planning')).toBe('Planning');
        expect(tx('Nieuwe collega')).toBe('Nieuwe collega');
      }
    }
  });
  it('uses the chosen language in Midsland and leaves unregistered staff messages intact', async () => {
    zetSchermVestiging('Midsland');
    await i18n.changeLanguage('es');
    expect(tx('Nieuwe collega')).toBe('Nuevo compañero');
    expect(tx('Fictieve eigen notitie XYZ')).toBe('Fictieve eigen notitie XYZ');
    zetSchermVestiging('');
  });
});
