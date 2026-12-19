import { describe, it, expect } from 'vitest';
import { vasteHandelingLabel } from './mepHandelingLabel';

describe('vaste MEP-handelinglabels', () => {
  it('Rijgen heeft vaste labels in NL, EN en ES', () => {
    expect(vasteHandelingLabel('Rijgen', 'nl')).toBe('Rijgen');
    expect(vasteHandelingLabel('Rijgen', 'en')).toBe('Thread onto skewers');
    expect(vasteHandelingLabel('Rijgen', 'es')).toBe('Ensartar en brochetas');
  });
  it('Uithalen heeft vaste labels in NL, EN en ES', () => {
    expect(vasteHandelingLabel('Uithalen', 'nl')).toBe('Uithalen');
    expect(vasteHandelingLabel('Uithalen', 'en')).toBe('Take out');
    expect(vasteHandelingLabel('Uithalen', 'es')).toBe('Sacar');
    expect(vasteHandelingLabel('Ontdooien', 'en')).toBe('Defrost');
  });
  it('andere handelingen houden hun bestaande weergave', () => {
    expect(vasteHandelingLabel('Snijden', 'es')).toBe('Cortar');
    expect(vasteHandelingLabel('Aanbraden', 'en')).toBeNull();
    expect(vasteHandelingLabel(null, 'en')).toBeNull();
  });
});
