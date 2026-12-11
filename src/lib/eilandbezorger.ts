import { taalTag } from '@/i18n/datum';
import { tx } from '@/i18n/tx';
import type { StatusToon } from '@/components/pura';

export const AANDACHT = ['geblokkeerd', 'uitkomst_onbekend', 'geweigerd', 'verzenden', 'afgekeurd', 'ter_beoordeling'] as const;

const LABELS: Record<string, { tekst: string; toon: StatusToon }> = {
  ontvangen: { get tekst() { return tx('Ontvangen'); }, toon: 'neutraal' },
  test_ok: { get tekst() { return tx('Test ok'); }, toon: 'goed' },
  afgekeurd: { get tekst() { return tx('Afgekeurd'); }, toon: 'fout' },
  geblokkeerd: { get tekst() { return tx('Geblokkeerd'); }, toon: 'let-op' },
  gepland: { get tekst() { return tx('Gepland'); }, toon: 'neutraal' },
  geannuleerd: { get tekst() { return tx('Geannuleerd'); }, toon: 'neutraal' },
  verzenden: { get tekst() { return tx('Bezig'); }, toon: 'let-op' },
  verzonden: { get tekst() { return tx('In kassa'); }, toon: 'goed' },
  geweigerd: { get tekst() { return tx('Geweigerd'); }, toon: 'fout' },
  uitkomst_onbekend: { get tekst() { return tx('Onzeker'); }, toon: 'fout' },
  ter_beoordeling: { get tekst() { return tx('Ter beoordeling'); }, toon: 'let-op' },
};
export const statusLabel = (s: string) => LABELS[s] ?? { tekst: s, toon: 'neutraal' as StatusToon };

/** Welke beheeracties bij een status passen. Testbestellingen gaan nooit naar de kassa. */
export function actiesVoor(status: string, modus: string): ('annuleren' | 'vrijgeven' | 'teruglezen' | 'in_kassa' | 'herverzenden')[] {
  const a: ReturnType<typeof actiesVoor> = [];
  if (modus === 'live' && status === 'geblokkeerd') a.push('vrijgeven');
  if (modus === 'live' && status === 'uitkomst_onbekend') a.push('teruglezen', 'in_kassa', 'herverzenden');
  if (modus === 'live' && status === 'geweigerd') a.push('herverzenden');
  if (['ontvangen', 'gepland', 'geblokkeerd', 'afgekeurd', 'test_ok', 'ter_beoordeling'].includes(status)) a.push('annuleren');
  return a;
}

export const euro = (cent: number) => (cent / 100).toLocaleString(taalTag(), { style: 'currency', currency: 'EUR' });
