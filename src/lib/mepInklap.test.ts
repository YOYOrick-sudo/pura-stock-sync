import { describe, expect, it } from 'vitest';
import { moetOpenklappen } from './mepInklap';

describe('moetOpenklappen', () => {
  it('blijft dicht zonder open aanvragen', () => expect(moetOpenklappen(null, 0)).toBe(false));
  it('klapt open bij een nieuwe aanvraag', () => expect(moetOpenklappen(2, 3)).toBe(true));
  it('blijft dicht als er niets nieuw is', () => expect(moetOpenklappen(3, 3)).toBe(false));
});
