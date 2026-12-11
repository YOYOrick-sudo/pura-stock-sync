import { describe, expect, it, vi } from 'vitest';
import { apparaatIsDonker, volgApparaatThema } from './apparaatThema';

function nepMedia(start: boolean) {
  let fn: (() => void) | null = null;
  const mq = { matches: start, addEventListener: (_: string, f: () => void) => { fn = f; }, removeEventListener: vi.fn() };
  vi.stubGlobal("window", { matchMedia: vi.fn(() => mq) });
  return { zet: (d: boolean) => { mq.matches = d; fn?.(); }, mq };
}

describe('apparaatThema', () => {
  it('volgt de stand van het apparaat', () => {
    nepMedia(true);
    expect(apparaatIsDonker()).toBe(true);
    nepMedia(false);
    expect(apparaatIsDonker()).toBe(false);
  });
  it('wisselt direct mee als het apparaat wisselt', () => {
    const m = nepMedia(false);
    const terug = vi.fn();
    const stop = volgApparaatThema(terug);
    m.zet(true);
    expect(terug).toHaveBeenLastCalledWith(true);
    stop();
    expect(m.mq.removeEventListener).toHaveBeenCalled();
  });
});
