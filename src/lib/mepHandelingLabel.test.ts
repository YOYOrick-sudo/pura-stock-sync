import { describe, it, expect } from 'vitest';
import { vasteHandelingLabel } from './mepHandelingLabel';

describe('vaste MEP-handelinglabels', () => {
  it('Rijgen heeft vaste labels in NL, EN en ES', () => {
    expect(vasteHandelingLabel('Rijgen', 'nl')).toBe('Rijgen');
    expect(vasteHandelingLabel('Rijgen', 'en')).toBe('Thread onto skewers');
    expect(vasteHandelingLabel('Rijgen', 'es')).toBe('Ensartar en brochetas');
  });
  it('andere handelingen houden hun bestaande weergave', () => {
    expect(vasteHandelingLabel('Snijden', 'en')).toBeNull();
    expect(vasteHandelingLabel(null, 'en')).toBeNull();
  });
});
