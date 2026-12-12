import { useState } from 'react';
import { Check, ChevronDown, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export type PdfTaakRij = {
  id: string; title: string; title_en?: string | null; title_es?: string | null;
  description?: string | null; description_en?: string | null; description_es?: string | null;
  kop?: string | null; kop_en?: string | null; kop_es?: string | null; kant?: string | null;
  markering?: string | null; bron_sleutel?: string | null; ouder_sleutel?: string | null;
  completed: boolean; sort_order?: number | null;
};
type Taal = 'nl' | 'en' | 'es';

export const kies = (taal: Taal, nl?: string | null, en?: string | null, es?: string | null) =>
  (taal === 'en' ? en : taal === 'es' ? es : nl)?.trim() || nl || '';

const KANTEN: Record<string, Record<Taal, string>> = {
  warm: { nl: 'Warme kant', en: 'Hot side', es: 'Lado caliente' },
  koud: { nl: 'Koude kant', en: 'Cold side', es: 'Lado frío' },
};

/** Groepeert pdf-taken op kant → kop, met subtaken onder hun hoofdtaak. Volgorde = sort_order. */
export function groepeerPdfTaken<T extends PdfTaakRij>(taken: T[]) {
  const gesorteerd = [...taken].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const kanten: { kant: string | null; koppen: { kop: T; taken: { taak: T; sub: T[] }[] }[] }[] = [];
  const hoofd = new Map<string, { taak: T; sub: T[] }>();
  for (const t of gesorteerd) {
    if (t.ouder_sleutel) { const h = hoofd.get(t.ouder_sleutel); if (h) { h.sub.push(t); continue; } }
    let k = kanten.find(x => x.kant === (t.kant ?? null));
    if (!k) { k = { kant: t.kant ?? null, koppen: [] }; kanten.push(k); }
    let kop = k.koppen[k.koppen.length - 1];
    if (!kop || kop.kop.kop !== t.kop) { kop = { kop: t, taken: [] }; k.koppen.push(kop); }
    const item = { taak: t, sub: [] as T[] };
    kop.taken.push(item);
    if (t.bron_sleutel) hoofd.set(t.bron_sleutel, item);
  }
  return kanten;
}

function Rij({ t, taal, sub, onToggle }: { t: PdfTaakRij; taal: Taal; sub?: boolean; onToggle?: (id: string, c: boolean) => void }) {
  const uitleg = t.description ? kies(taal, t.description, t.description_en, t.description_es) : null;
  return (
    <button type="button" disabled={!onToggle} onClick={() => onToggle?.(t.id, t.completed)} data-testid="pdf-taak" data-sleutel={t.bron_sleutel ?? undefined}
      aria-pressed={t.completed}
      className={cn('flex w-full min-h-12 items-start gap-3 border-b border-border py-3 text-left transition-colors', sub ? 'pl-10 pr-2' : 'px-2', t.completed && 'bg-muted/40')}>
      <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2', t.completed ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>
        {t.completed && <Check className="h-4 w-4" />}
      </span>
      {t.markering === 'ster' && <Star className="mt-1 h-4 w-4 shrink-0 fill-primary text-primary" aria-label="★" />}
      <span className="min-w-0 flex-1">
        <span className={cn('block text-sm', sub ? 'text-muted-foreground' : 'font-medium text-foreground', t.completed && 'line-through opacity-60')}>{kies(taal, t.title, t.title_en, t.title_es)}</span>
        {uitleg && <span className="mt-1 block text-xs text-muted-foreground">{uitleg}</span>}
      </span>
    </button>
  );
}

export function KeukenPdfLijst({ taken, taal, onToggle }: { taken: PdfTaakRij[]; taal: Taal; onToggle?: (id: string, c: boolean) => void }) {
  const [dicht, setDicht] = useState<Record<string, boolean>>({});
  const kanten = groepeerPdfTaken(taken);
  return (
    <div className="space-y-6">
      {kanten.map(k => {
        const alle = taken.filter(t => (t.kant ?? null) === k.kant);
        const klaar = alle.filter(t => t.completed).length;
        const sleutel = k.kant ?? 'lijst';
        const inhoud = (
          <div className="space-y-6">
            {k.koppen.map(kop => {
              const leden = kop.taken.flatMap(x => [x.taak, ...x.sub]);
              const g = leden.filter(t => t.completed).length;
              return (
                <section key={`${sleutel}-${kop.kop.id}`}>
                  <h3 className={cn('mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide', g === leden.length ? 'text-primary' : 'text-muted-foreground')}>
                    {kies(taal, kop.kop.kop, kop.kop.kop_en, kop.kop.kop_es)}
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">{g}/{leden.length}</span>
                  </h3>
                  {kop.taken.map(({ taak, sub }) => (
                    <div key={taak.id}>
                      <Rij t={taak} taal={taal} onToggle={onToggle} />
                      {sub.map(s => <Rij key={s.id} t={s} taal={taal} sub onToggle={onToggle} />)}
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        );
        if (!k.kant) return <div key={sleutel}>{inhoud}</div>;
        const isDicht = !!dicht[sleutel];
        return (
          <section key={sleutel} className="rounded-polar-lg border border-border bg-card" data-testid={`kant-${k.kant}`}>
            <button type="button" onClick={() => setDicht(d => ({ ...d, [sleutel]: !isDicht }))} aria-expanded={!isDicht}
              className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left">
              <span className="text-base font-semibold text-foreground">{KANTEN[k.kant]?.[taal] ?? k.kant}</span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">{klaar}/{alle.length}
                <ChevronDown className={cn('h-4 w-4 transition-transform', isDicht && '-rotate-90')} /></span>
            </button>
            {!isDicht && <div className="px-4 pb-4">{inhoud}</div>}
          </section>
        );
      })}
    </div>
  );
}
