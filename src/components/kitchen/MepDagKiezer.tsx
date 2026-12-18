import { datumLocale } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useState } from 'react';
import { addDays, format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { useMepKalender, ymd } from '@/hooks/useMepPlanning';

interface Props {
  vestiging: string;
  /** Dag die nu geldt voor de taak (yyyy-MM-dd). */
  waarde: string;
  /** De dag die op de pagina bekeken wordt (yyyy-MM-dd). */
  bekekenDatum: string;
  onKies: (dag: string) => void;
  disabled?: boolean;
  label?: string;
}

/**
 * Dagkeuze voor een MEP-taak: de bekeken dag, de eerstvolgende open dagen en
 * een kalender voor een andere dag. Gesloten dagen mogen, maar alleen na een
 * extra bevestiging — zodat niemand per ongeluk op een dichte dag plant.
 */
export function MepDagKiezer({
  vestiging,
  waarde,
  bekekenDatum,
  onKies,
  disabled,
  label = tx('Wanneer?'),
}: Props) {
  useTaalVersie();
  const kalender = useMepKalender(vestiging);
  const [kalenderOpen, setKalenderOpen] = useState(false);
  const [bevestigDag, setBevestigDag] = useState<string | null>(null);

  // Gebruik dezelfde kalenderdag als de MEP-lijst, ook tussen middernacht en 04.00 uur.
  const vandaag = parseISO(bekekenDatum);
  const morgen = ymd(addDays(vandaag, 1));
  const opties = (() => {
    const lijst: { waarde: string; label: string }[] = [];
    const voegToe = (d: Date, tekst?: string) => {
      const key = ymd(d);
      if (lijst.some((o) => o.waarde === key)) return;
      lijst.push({ waarde: key, label: tekst ?? format(d, 'EEE d MMM', { locale: datumLocale() }) });
    };
    voegToe(vandaag, tx('Vandaag'));
    voegToe(parseISO(morgen), tx('Morgen'));
    let zoek = parseISO(morgen);
    for (let i = 0; i < 3 && lijst.length < 4; i++) {
      zoek = kalender.volgendeOpenDag(zoek);
      voegToe(zoek, format(zoek, 'EEE d MMM', { locale: datumLocale() }));
    }
    return lijst.slice(0, 4);
  })();

  const kies = (dag: string) => {
    if (dag === waarde) { setBevestigDag(null); return; }
    const datum = parseISO(dag);
    if (!kalender.isOpen(datum)) {
      setBevestigDag(dag);
      return;
    }
    setBevestigDag(null);
    onKies(dag);
  };

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-2">
        {opties.map((o) => (
          <button
            key={o.waarde}
            type="button"
            disabled={disabled}
            aria-pressed={waarde === o.waarde}
            onClick={() => kies(o.waarde)}
            className={cn(
              'rounded-polar-md border px-4 min-h-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
              waarde === o.waarde
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
            )}
          >
            {o.label}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setKalenderOpen((v) => !v)}
          className={cn(
            'rounded-polar-md border px-4 min-h-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
            !opties.some((o) => o.waarde === waarde)
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
          )}
        >
          {tx('Andere dag…')}
        </button>
      </div>

      {kalenderOpen && (
        <input
          type="date"
          value={waarde}
          min={bekekenDatum}
          max={ymd(addDays(vandaag, 60))}
          disabled={disabled}
          onChange={(e) => e.target.value && kies(e.target.value)}
          className="mt-1 w-full min-h-[44px] rounded-polar-md border border-border/60 bg-card px-3 text-[15px] text-foreground"
        />
      )}

      {bevestigDag && (
        <div className="rounded-polar-md border border-destructive/30 bg-destructive/5 p-3 space-y-2">
          <p className="text-[14px] text-foreground">
            {tx('{{v0}} is een gesloten dag{{v1}}. Toch op deze dag plannen?', { v0: format(parseISO(bevestigDag), 'EEEE d MMMM', { locale: datumLocale() }), v1: kalender.sluitReden(parseISO(bevestigDag))
              ? ` (${kalender.sluitReden(parseISO(bevestigDag))})`
              : '' })}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onKies(bevestigDag);
                setBevestigDag(null);
              }}
              className="rounded-polar-md border border-primary bg-primary px-4 min-h-[44px] text-[14px] font-medium text-primary-foreground"
            >
              {tx('Ja, toch plannen')}
            </button>
            <button
              type="button"
              onClick={() => setBevestigDag(null)}
              className="rounded-polar-md border border-border/60 bg-card px-4 min-h-[44px] text-[14px] font-medium"
            >
              {tx('Annuleren')}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
