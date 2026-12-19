// @ts-ignore Vitest is beschikbaar in de aparte testomgeving.
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import '@/i18n';
import SnelPrinten from './SnelPrinten';

const scherm = vi.hoisted(() => ({ locatie: 'Midsland', modus: 'keuken', aantal: 100 }));
vi.mock('@/components/SidebarLayout', () => ({ SidebarLayout: ({ children }) => children }));
vi.mock('@/components/kitchen/PrintStatusBalk', () => ({ PrintStatusBalk: () => null }));
vi.mock('@/components/kitchen/StickerProductCombobox', () => ({ StickerProductCombobox: () => null }));
vi.mock('@/contexts/UserLocationContext', () => ({ useUserLocation: () => ({ userLocation: scherm.locatie }) }));
vi.mock('@/hooks/useTakenApparaat', () => ({ useTakenApparaat: () => scherm.modus }));
vi.mock('@/hooks/useStickerProducten', () => ({
  useCreateStickerPrintJob: () => ({ isPending: false }),
  useTopStickerProducten: (limiet: number | 'alle') => ({
    data: Array.from({ length: limiet === 'alle' ? scherm.aantal : Math.min(limiet, scherm.aantal) }, (_, i) => ({
      id: String(i), naam: 'Testproduct-' + (i + 1), laatst_type: 'bereid', keer_geprint: scherm.aantal - i,
    })),
  }),
}));

function toon(locatie: string, modus: string, aantal = 100) {
  Object.assign(scherm, { locatie, modus, aantal });
  return renderToStaticMarkup(<SnelPrinten />);
}

describe('snelkeuzes voor stickers', () => {
  it('toont alle producten van de keuken in Midsland in groepen van zes, ook de laatste groep', () => {
    const html = toon('Midsland', 'keuken');
    expect(html).toContain('1 / 17');
    expect(html).toContain('Vorige snelkeuzes');
    expect(html).toContain('Volgende snelkeuzes');
    expect(html.match(/>Testproduct-\d+</g)).toEqual(Array.from({ length: 100 }, (_, i) => '>Testproduct-' + (i + 1) + '<'));
  });

  it.each([0, 1, 6])('verbergt de pijlen bij %i producten', (aantal) => {
    const html = toon('Midsland', 'keuken', aantal);
    expect(html).not.toContain('Volgende snelkeuzes');
    expect(html.match(/>Testproduct-\d+</g) ?? []).toHaveLength(aantal);
  });

  it.each([['West', 'keuken'], ['West', 'bediening'], ['Midsland', 'bediening']])(
    '%s %s houdt de bestaande zes snelkeuzes', (locatie, modus) => {
      const html = toon(locatie, modus);
      expect(html).not.toContain('Volgende snelkeuzes');
      expect(html.match(/>Testproduct-\d+</g)).toHaveLength(6);
    },
  );
});
