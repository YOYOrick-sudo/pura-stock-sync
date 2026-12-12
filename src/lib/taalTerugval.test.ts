import { describe, expect, it } from 'vitest';
import { moetTerugNaarNl, TERUGVAL_MS } from './taalTerugval';
import { buildStickerZpl } from './labelZpl';
import i18n from '@/i18n';

describe('taal', () => {
  it('gaat na 5 minuten zonder aanraken terug naar Nederlands', () => {
    expect(moetTerugNaarNl('en', 0, TERUGVAL_MS)).toBe(true);
    expect(moetTerugNaarNl('es', 0, TERUGVAL_MS - 1)).toBe(false);
    expect(moetTerugNaarNl('nl', 0, TERUGVAL_MS * 2)).toBe(false);
  });

  it('stickers blijven Nederlands, welke taal ook gekozen is', async () => {
    const input = { type: 'bereid' as const, naam: 'Kip', datum1: 'vr 11-12', datum2: 'ma 14-12' };
    await i18n.changeLanguage('nl');
    const nl = buildStickerZpl(input);
    await i18n.changeLanguage('en');
    expect(buildStickerZpl(input)).toBe(nl);
    await i18n.changeLanguage('es');
    expect(buildStickerZpl(input)).toBe(nl);
    await i18n.changeLanguage('nl');
  });
});
