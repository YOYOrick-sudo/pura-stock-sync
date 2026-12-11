import { describe, expect, it } from 'vitest';
import {
  GN_EENHEDEN,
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