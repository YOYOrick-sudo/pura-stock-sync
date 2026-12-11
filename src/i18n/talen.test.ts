import { describe, expect, it } from 'vitest';
import nl from './nl.json';
import en from './en.json';
import es from './es.json';

function sleutels(o: Record<string, unknown>, p = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? sleutels(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`],
  );
}

describe('vertalingen', () => {
  it('Engels en Spaans hebben precies dezelfde teksten als Nederlands', () => {
    expect(sleutels(en).sort()).toEqual(sleutels(nl).sort());
    expect(sleutels(es).sort()).toEqual(sleutels(nl).sort());
  });
});
