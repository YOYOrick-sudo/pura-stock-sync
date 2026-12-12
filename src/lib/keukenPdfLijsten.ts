// Vaste Midsland-keukenlijsten. Canonieke bron: keukenChecklists.json (147 regels, stabiele ID's, NL + gereviewde EN/ES).
// Bron voor de releaseactie (scripts/genereer-keukenlijsten-sql.ts) en de brontests. Wijzig alleen samen met een nieuwe import.
import bron from './keukenChecklists.json';

export type Tekst = { nl: string; en: string; es: string };
export type CanoniekeRegel = {
  id: string; kind: 'task' | 'subtask' | 'star'; order: number; parent: string | null;
  phase: 'open' | 'tussen' | 'sluit'; side: 'warm' | 'koud' | null;
  section: Tekst & { id: string; order: number }; text: Tekst; note: Tekst | null;
};
export const KEUKEN_CHECKLIST_BRON = bron as CanoniekeRegel[];

export type PdfSjabloonRij = {
  bron_sleutel: string; ouder_sleutel: string | null; fase: 'open' | 'tussen' | 'sluit'; kant: 'warm' | 'koud' | null;
  sectie: string; kop: string; kop_en: string; kop_es: string; title: string; title_en: string; title_es: string;
  description: string | null; description_en: string | null; description_es: string | null;
  markering: 'ster' | null; sort_order: number;
};

/** Platte, deterministische sjabloonrijen; volgorde = bronvolgorde, koude kant na warme kant. */
export function keukenPdfRijen(): PdfSjabloonRij[] {
  return [...KEUKEN_CHECKLIST_BRON]
    .sort((a, b) => a.phase.localeCompare(b.phase) || (a.side ?? '').localeCompare(b.side ?? '') * -1 || a.order - b.order)
    .map(r => ({
      bron_sleutel: r.id, ouder_sleutel: r.parent, fase: r.phase, kant: r.side, sectie: r.section.id,
      kop: r.section.nl, kop_en: r.section.en, kop_es: r.section.es,
      title: r.text.nl, title_en: r.text.en, title_es: r.text.es,
      description: r.note?.nl ?? null, description_en: r.note?.en ?? null, description_es: r.note?.es ?? null,
      markering: r.kind === 'star' ? 'ster' : null,
      sort_order: (r.side === 'koud' ? 5000 : 0) + r.order * 10,
    }));
}
