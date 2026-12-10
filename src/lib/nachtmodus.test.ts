import { describe, it, expect } from 'vitest';
import { isNachtUur } from './nachtmodus';

// december: Amsterdam = UTC+1
describe('isNachtUur', () => {
  it('20:59 is dag', () => expect(isNachtUur(new Date('2026-12-10T19:59:00Z'))).toBe(false));
  it('21:00 is nacht', () => expect(isNachtUur(new Date('2026-12-10T20:00:00Z'))).toBe(true));
  it('06:59 is nacht', () => expect(isNachtUur(new Date('2026-12-11T05:59:00Z'))).toBe(true));
  it('07:00 is dag', () => expect(isNachtUur(new Date('2026-12-11T06:00:00Z'))).toBe(false));
});
