import { useState } from 'react';
import { Check, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { kies, kantLabel, leesKantKeuze, bewaarKantKeuze, KANT_VOLGORDE, type KeukenTaal } from '@/lib/keukenKopGroepen';

export { kies };

export type PdfTaakRij = {
  id: string; title: string; title_en?: string | null; title_es?: string | null;
  description?: string | null; description_en?: string | null; description_es?: string | null;
  kop?: string | null; kop_en?: string | null; kop_es?: string | null; kant?: string | null;
  markering?: string | null; bron_sleutel?: string | null; ouder_sleutel?: string | null;
  completed: boolean; sort_order?: number | null;
};
type Taal = KeukenTaal;

const CATEGORIEEN: Record<Taal, string> = { nl: 'Categorieën', en: 'Categories', es: 'Categorías' };
const KANT_KEUZE: Record<Taal, string> = { nl: 'Kies een kant', en: 'Choose a side', es: 'Elige un lado' };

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
  return kanten.sort((a, b) => KANT_VOLGORDE.indexOf(a.kant as 'warm') - KANT_VOLGORDE.indexOf(b.kant as 'warm'));
}

/** Welke kant in beeld staat: de bewaarde keuze als die bestaat, anders de eerste kant; lijsten zonder kant tonen alles. */
export function zichtbareKant(kanten: (string | null)[], keuze: string): string | null {
  const echte = kanten.filter((k): k is string => !!k);
  if (echte.length === 0) return null;
  return echte.includes(keuze) ? keuze : echte[0];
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

/** Brede, contrastrijke kopbalk met titel en teller; gedeeld door daglijst en beheer. */
export function KeukenKopBalk({ titel, klaar, totaal, id }: { titel: string; klaar?: number; totaal: number; id?: string }) {
  const af = klaar !== undefined && totaal > 0 && klaar === totaal;
  return (
    <h3 id={id} data-testid="keuken-kop"
      className="mb-2 flex min-h-12 scroll-mt-4 items-center justify-between gap-3 rounded-polar-md bg-primary px-4 py-3 text-primary-foreground">
      <span className="min-w-0 break-words text-base font-semibold">{titel}</span>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-foreground/20 px-3 py-1 text-sm font-semibold tabular-nums">
        {af && <Check className="h-4 w-4" aria-hidden />}
        {klaar === undefined ? totaal : `${klaar}/${totaal}`}
      </span>
    </h3>
  );
}

/** Twee grote keuzeknoppen naast elkaar; alleen de gekozen kant is gevuld. */
export function KeukenKantKeuze({ kanten, actief, taal, onKies }: {
  kanten: { kant: string; stand: string }[]; actief: string; taal: Taal; onKies: (kant: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3" role="group" aria-label={KANT_KEUZE[taal]}>
      {kanten.map(k => {
        const gekozen = k.kant === actief;
        return (
          <button key={k.kant} type="button" onClick={() => onKies(k.kant)} aria-pressed={gekozen} data-testid={`kantkeuze-${k.kant}`}
            className={cn('flex min-h-16 min-w-0 flex-col items-start justify-center gap-1 rounded-polar-lg border-2 px-4 py-3 text-left transition-colors',
              gekozen ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground')}>
            <span className="break-words text-base font-semibold">{kantLabel(k.kant, taal)}</span>
            <span className={cn('text-sm font-medium tabular-nums', !gekozen && 'text-muted-foreground')}>{k.stand}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Compacte, horizontaal scrolbare categorieknoppen die naar de sectie springen. */
export function KeukenKopNavigatie({ items, taal }: { items: { id: string; titel: string; stand: string; af?: boolean }[]; taal: Taal }) {
  if (items.length < 2) return null;
  return (
    <nav aria-label={CATEGORIEEN[taal]} data-testid="keuken-kopnavigatie" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {items.map(i => (
        <button key={i.id} type="button"
          onClick={() => document.getElementById(i.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className={cn('inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors',
            i.af ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground')}>
          {i.af && <Check className="h-4 w-4" aria-hidden />}
          {i.titel}
          <span className="tabular-nums text-muted-foreground">{i.stand}</span>
        </button>
      ))}
    </nav>
  );
}

export function KeukenPdfLijst({ taken, taal, onToggle }: { taken: PdfTaakRij[]; taal: Taal; onToggle?: (id: string, c: boolean) => void }) {
  const [keuze, setKeuze] = useState<string>(() => leesKantKeuze());
  const kanten = groepeerPdfTaken(taken);
  const actief = zichtbareKant(kanten.map(k => k.kant), keuze);
  const standVan = (kant: string | null) => {
    const alle = taken.filter(t => (t.kant ?? null) === kant);
    return `${alle.filter(t => t.completed).length}/${alle.length}`;
  };
  const zichtbaar = kanten.filter(k => k.kant === actief);
  const secties = zichtbaar.flatMap(k => k.koppen.map((kop, i) => {
    const leden = kop.taken.flatMap(x => [x.taak, ...x.sub]);
    const klaar = leden.filter(t => t.completed).length;
    return { id: `keuken-kop-${k.kant ?? 'lijst'}-${i}`, kop, leden, klaar };
  }));
  return (
    <div className="space-y-4">
      {actief && (
        <KeukenKantKeuze taal={taal} actief={actief}
          kanten={kanten.filter(k => k.kant).map(k => ({ kant: k.kant as string, stand: standVan(k.kant) }))}
          onKies={k => { setKeuze(k); bewaarKantKeuze(k); }} />
      )}
      <KeukenKopNavigatie taal={taal}
        items={secties.map(s => ({ id: s.id, titel: kies(taal, s.kop.kop.kop, s.kop.kop.kop_en, s.kop.kop.kop_es), stand: `${s.klaar}/${s.leden.length}`, af: s.klaar === s.leden.length }))} />
      <div className="space-y-6" data-testid={actief ? `kant-${actief}` : 'kant-lijst'}>
        {secties.map(s => (
          <section key={s.id}>
            <KeukenKopBalk id={s.id} titel={kies(taal, s.kop.kop.kop, s.kop.kop.kop_en, s.kop.kop.kop_es)} klaar={s.klaar} totaal={s.leden.length} />
            {s.kop.taken.map(({ taak, sub }) => (
              <div key={taak.id}>
                <Rij t={taak} taal={taal} onToggle={onToggle} />
                {sub.map(x => <Rij key={x.id} t={x} taal={taal} sub onToggle={onToggle} />)}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
