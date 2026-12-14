import { describe, it, expect } from 'vitest';
import { keukenEenheidLabel } from './keukenEenheid';
describe('leesbare eenheid in de keukentaal', () => {
  it('vertaalt woorden, laat g/ml/kg en onbekende eenheden staan', () => {
    expect(keukenEenheidLabel('stuks', 'en')).toBe('pcs');
    expect(keukenEenheidLabel('el', 'es')).toBe('cda');
    expect(keukenEenheidLabel('ml', 'en')).toBe('ml');
    expect(keukenEenheidLabel('GN 1/4', 'es')).toBe('GN 1/4');
  });
  it('blijft in het Nederlands het origineel', () => {
    expect(keukenEenheidLabel('stuks', 'nl')).toBe('stuks');
    expect(keukenEenheidLabel(null, 'en')).toBe('');
  });
});
