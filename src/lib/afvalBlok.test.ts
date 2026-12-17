import { describe, expect, it } from 'vitest';
import { afvalBlokBereik, maandagVan, vandaagAmsterdam } from './afvalBlok';

const plus = (s: string, n: number) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

describe('afvalBlokBereik', () => {
  const vandaag = '2026-12-17'; // donderdag

  it('geeft binnen één blok steeds hetzelfde bereik', () => {
    const b0 = afvalBlokBereik(vandaag, 0);
    for (let w = 0; w <= 7; w++) expect(afvalBlokBereik(vandaag, w)).toEqual(b0);
    const bMin = afvalBlokBereik(vandaag, -1);
    for (let w = -8; w <= -1; w++) expect(afvalBlokBereik(vandaag, w)).toEqual(bMin);
    expect(bMin).not.toEqual(b0);
  });

  it('dekt elke dag van elke week in het blok, ook over de jaarwisseling', () => {
    for (let w = -20; w <= 20; w++) {
      const { van, tot } = afvalBlokBereik(vandaag, w);
      const ma = plus(maandagVan(vandaag), w * 7);
      expect(van <= ma).toBe(true);
      expect(tot >= plus(ma, 6)).toBe(true);
    }
    const b0 = afvalBlokBereik(vandaag, 2); // week van 28 dec t/m 3 jan
    expect(b0.van).toBe('2026-11-09');
    expect(b0.tot).toBe('2027-02-14');
  });

  it('dekt 30 dagen terug en morgen rond vandaag, ook op maandag en zondag', () => {
    for (const dag of ['2026-12-14', '2026-12-20', '2026-12-31', '2027-01-01']) {
      const { van, tot } = afvalBlokBereik(dag, 0);
      expect(van <= plus(dag, -30)).toBe(true);
      expect(tot >= plus(dag, 1)).toBe(true);
    }
  });

  it('rekent de dag in Amsterdam, niet in UTC', () => {
    expect(vandaagAmsterdam(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01');
    expect(maandagVan('2027-01-03')).toBe('2026-12-28');
  });
});
