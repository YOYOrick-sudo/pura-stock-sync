import { dagKort, maandNaam } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useMemo, useState } from 'react';
import { Trash2, AlertTriangle, Leaf, Newspaper, Wine, ChevronLeft, ChevronRight, Sprout } from 'lucide-react';
import { useWastePickups, type WastePickup, type WasteFraction, type WasteSource } from '@/hooks/useWastePickups';
import { isGemisteSluitTaak } from '@/lib/afvalGemist';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { getLocationDisplayName } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { FoutRegel } from '@/components/pura';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Index = getDay() (0=zondag, 1=maandag, ...)
const DAY_NAMES = ['Zon', 'Maa', 'Din', 'Woe', 'Don', 'Vri', 'Zat'];
const MONTH_NAMES = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

// SOURCE = blok-stijl (bron herken je aan kleur + rand)
const SOURCE_META: Record<WasteSource, { label: string; chip: string; tag: string }> = {
  tst: {
    get label() { return tx('TST'); },
    chip: 'bg-primary/15 border-primary/60 border-2 text-primary font-semibold',
    tag: 'TST',
  },
  gemeente: {
    get label() { return tx('Gemeente'); },
    chip: 'bg-slate-500/10 border-slate-400 border-2 border-dashed text-slate-700 dark:text-slate-300',
    get tag() { return tx('Gem.'); },
  },
};

// FRACTION = icoon + naam
const FRACTION_META: Record<WasteFraction, { label: string; Icon: typeof Trash2 }> = {
  restafval: { get label() { return tx('Restafval'); }, Icon: Trash2 },
  gft: { get label() { return tx('GFT'); }, Icon: Leaf },
  papier: { get label() { return tx('Papier'); }, Icon: Newspaper },
  glas: { get label() { return tx('Glas'); }, Icon: Wine },
  klein_tuinafval: { get label() { return tx('Klein tuinafval'); }, Icon: Sprout },
};

function fmtNl(d: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(d);
}
function todayNl() { return fmtNl(new Date()); }

function startOfWeekMonday(d: Date) {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  const dow = x.getDay();
  const diff = (dow + 6) % 7;
  x.setDate(x.getDate() - diff);
  return x;
}

export function WasteCalendarCard() {
  const taal = useTaalVersie();
  const { userLocation } = useUserLocation();
  const [weekOffset, setWeekOffset] = useState(0);
  const { data: pickups, isLoading, isError, refetch } = useWastePickups(userLocation, weekOffset);

  const { days, weekLabel } = useMemo(() => {
    const today = todayNl();
    const baseMonday = startOfWeekMonday(new Date());
    baseMonday.setDate(baseMonday.getDate() + weekOffset * 7);

    const arr: { date: string; dayNum: number; dayName: string; isToday: boolean; pickups: WastePickup[] }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(baseMonday);
      d.setDate(d.getDate() + i);
      const dateStr = fmtNl(d);
      arr.push({
        date: dateStr,
        dayNum: d.getDate(),
        dayName: dagKort(DAY_NAMES[d.getDay()]),
        isToday: dateStr === today,
        pickups: (pickups ?? []).filter((p) => p.pickup_date === dateStr),
      });
    }

    const first = new Date(baseMonday);
    const last = new Date(baseMonday);
    last.setDate(last.getDate() + 6);
    const sameMonth = first.getMonth() === last.getMonth();
    const label = sameMonth
      ? `${first.getDate()}–${last.getDate()} ${maandNaam(first.getMonth(), MONTH_NAMES)}`
      : `${first.getDate()} ${maandNaam(first.getMonth(), MONTH_NAMES)} – ${last.getDate()} ${maandNaam(last.getMonth(), MONTH_NAMES)}`;

    return { days: arr, weekLabel: label };
  }, [pickups, weekOffset, taal]);

  if (userLocation !== 'Midsland' && userLocation !== 'West') return null;

  const today = todayNl();
  const cardTitle = tx('Afvalkalender {{v0}}', { v0: getLocationDisplayName(userLocation) });

  return (
    <div className="bg-card rounded-[20px] p-6 shadow-[var(--shadow-card)] border border-border/60">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Trash2 size={20} className="text-primary" />
          <h3 className="font-semibold text-foreground">{cardTitle}</h3>
        </div>
        <div className="flex items-center gap-1">
          {weekOffset !== 0 && (
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => setWeekOffset(0)}>
              {tx('Vandaag')}
            </Button>
          )}
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-[10px]" onClick={() => setWeekOffset((w) => w - 1)} aria-label={tx('Vorige week')}>
            <ChevronLeft size={16} />
          </Button>
          <span className="text-xs font-medium text-foreground min-w-[110px] text-center px-1">{weekLabel}</span>
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-[10px]" onClick={() => setWeekOffset((w) => w + 1)} aria-label={tx('Volgende week')}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      {isError && (
        <div className="-mx-4 mb-2 lg:-mx-6" role="alert">
          <FoutRegel tekst={tx('De afvalkalender kon niet worden geladen.')} onOpnieuw={() => { void refetch(); }} />
        </div>
      )}

      {isLoading ? (
        <div className="text-sm text-muted-foreground">{tx('Laden…')}</div>
      ) : isError && !pickups ? null : (
        <TooltipProvider>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((d) => {
              const hasMissed = d.pickups.some((p) => isGemisteSluitTaak(p, today));
              // TST eerst (bovenaan), dan Gemeente
              const sorted = [...d.pickups].sort((a, b) =>
                a.source === b.source ? 0 : a.source === 'tst' ? -1 : 1,
              );
              return (
                <div
                  key={d.date}
                  className={[
                    'flex flex-col rounded-[14px] border min-h-[150px] p-1.5 transition-colors',
                    d.isToday ? 'ring-2 ring-primary border-transparent bg-primary/[0.03]' : 'border-border',
                    hasMissed ? '!border-destructive border-2 !border-solid' : '',
                  ].join(' ')}
                >
                  <div className="flex items-baseline justify-between px-1 mb-1">
                    <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">{d.dayName}</span>
                    <span className={`text-xs font-bold ${d.isToday ? 'text-primary' : 'text-foreground'}`}>{d.dayNum}</span>
                  </div>

                  <div className="flex flex-col gap-1 flex-1">
                    {sorted.length === 0 && (
                      <div className="flex items-center justify-center flex-1">
                        <span className="text-[10px] text-muted-foreground">—</span>
                      </div>
                    )}
                    {sorted.map((p) => {
                      const fr = FRACTION_META[p.fraction];
                      const src = SOURCE_META[p.source];
                      const Icon = fr.Icon;
                      const missed = isGemisteSluitTaak(p, today);
                      return (
                        <Tooltip key={p.id}>
                          <TooltipTrigger asChild>
                            <div
                              className={`relative rounded-[8px] flex items-center gap-1 px-1.5 py-1 ${src.chip} ${taal !== 'nl' ? 'flex-col text-center xl:flex-row xl:text-left' : ''}`}
                              aria-label={`${src.label} ${fr.label}`}
                            >
                              <Icon size={13} className="shrink-0" />
                              <div className="flex flex-col leading-tight min-w-0 flex-1">
                                <span className={taal === 'nl' ? 'text-[10px] truncate' : 'text-[10px] [overflow-wrap:anywhere]'}>{fr.label}</span>
                                <span className="text-[8px] opacity-70 leading-none">{src.tag}</span>
                              </div>
                              {missed && (
                                <AlertTriangle size={10} className="absolute -top-1 -right-1 text-destructive bg-background rounded-full" />
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">
                              <strong>{src.label}</strong> — {fr.label}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legenda: bron + fractie — gefilterd op wat in deze locatie voorkomt */}
          {(() => {
            const sourcesInUse = Array.from(new Set((pickups ?? []).map((p) => p.source))) as WasteSource[];
            const fractionsInUse = Array.from(new Set((pickups ?? []).map((p) => p.fraction))) as WasteFraction[];
            const sourcesToShow = sourcesInUse.length ? sourcesInUse : (Object.keys(SOURCE_META) as WasteSource[]);
            const fractionsToShow = fractionsInUse.length ? fractionsInUse : (Object.keys(FRACTION_META) as WasteFraction[]);
            return (
              <div className="mt-4 pt-3 border-t border-border space-y-2">
                {sourcesToShow.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-muted-foreground font-medium mr-1">{tx('Bron:')}</span>
                    {sourcesToShow.map((s) => (
                      <div key={s} className={`flex items-center gap-1 px-2 py-0.5 rounded-[6px] ${SOURCE_META[s].chip}`}>
                        <span className="text-[10px]">
                          {s === 'tst' ? tx('TST (grote container)') : tx('Gemeente (kleine container)')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="font-medium">{tx('Fractie:')}</span>
                  {fractionsToShow.map((k) => {
                    const m = FRACTION_META[k];
                    const I = m.Icon;
                    return (
                      <div key={k} className="flex items-center gap-1">
                        <I size={12} />
                        <span className="text-[10px]">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </TooltipProvider>
      )}
    </div>
  );
}
