import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { addDays, format, parseISO } from 'date-fns';
import { CalendarDays, Check, ChevronDown, Flag, Minus, Plus, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useMepHandelingen } from '@/hooks/useMepPlanning';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';
import type { MepTaak } from '@/hooks/useMepTaken';
import { datumLocale } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { mepDatumAmsterdam } from '@/lib/mep-avondgrens';
import {
  GN_EENHEDEN, MEP_BASISEENHEDEN, MEP_EENHEDEN_MIDSLAND, MEP_MIN_AANTAL,
  formatMepAantal, isGnEenheid, mepAantalStap, mepEenheidOpslaan, rondMepAantal, zelfdeMepEenheid,
} from '@/lib/mep-hoeveelheid';
import { cn } from '@/lib/utils';
import { KeukenBronTekst, useVasteHandeling } from './KeukenBronTekst';
import { MepDagKiezer } from './MepDagKiezer';

export type Keuzes = Pick<MepTaak, 'taak_datum' | 'toegewezen_aan' | 'prioriteit' | 'handeling' | 'doel_aantal' | 'doel_eenheid'>;
interface Props {
  waarde: Keuzes;
  vestiging: string;
  medewerkers: { id: string; name: string }[];
  onKies: (patch: Partial<Keuzes>) => void;
  disabled?: boolean;
  invoer?: { tekst: string; wijzig: (tekst: string) => void };
  handelingInfo?: ReactNode;
}

function Keuze({ actief, onClick, children }: { actief: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" size="touch" variant={actief ? 'default' : 'outline'} aria-pressed={actief}
      onClick={onClick} className={cn('h-auto min-h-11 min-w-11 max-w-full rounded-polar-md px-2.5 py-1.5 whitespace-normal [overflow-wrap:anywhere]', !actief && 'bg-card')}>
      {children}
    </Button>
  );
}

const veld = 'h-auto min-h-11 w-full min-w-0 justify-between gap-1.5 rounded-polar-md bg-card px-3 py-2 whitespace-normal text-left';
const kop = 'mb-1.5 block text-sm font-medium text-muted-foreground';
const menu = 'w-[min(24rem,calc(100vw-2rem))] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-polar p-3';

export function MepTaakKeuzes({ waarde, vestiging, medewerkers, onKies, disabled, invoer, handelingInfo }: Props) {
  useTaalVersie();
  const west = vestiging === 'West';
  const hv = useMepHoeveelheid(vestiging);
  const vasteHandeling = useVasteHandeling();
  const { data: acties = [] } = useMepHandelingen(vestiging);
  const [getypt, setGetypt] = useState<string | null>(null);
  const [open, setOpen] = useState<'dag' | 'persoon' | 'gn' | null>(null);
  const { taak_datum: dag, prioriteit, toegewezen_aan: persoon, handeling, doel_aantal: aantal, doel_eenheid: eenheid } = waarde;
  const vandaag = mepDatumAmsterdam(new Date());
  const morgen = format(addDays(parseISO(vandaag), 1), 'yyyy-MM-dd');
  const dagNaam = dag === vandaag ? tx('Vandaag') : dag === morgen ? tx('Morgen') : format(parseISO(dag), 'EEE d MMM', { locale: datumLocale() });
  const wie = medewerkers.find(m => m.id === persoon)?.name ?? (persoon ? tx('Onbekend') : tx('Niet toegewezen'));
  const n = aantal == null || !Number.isFinite(aantal) ? 0 : Number(aantal);
  const stap = west ? 1 : mepAantalStap(eenheid);
  const min = west ? 1 : MEP_MIN_AANTAL;
  const reeks: readonly string[] = west ? MEP_BASISEENHEDEN : MEP_EENHEDEN_MIDSLAND;
  const gelijk = (e: string) => west ? eenheid === e : zelfdeMepEenheid(eenheid, e);
  const opties = eenheid && !reeks.some(gelijk) ? [eenheid, ...reeks] : reeks;
  const kies = (patch: Partial<Keuzes>) => {
    setOpen(null);
    onKies(patch);
  };
  const kiesEenheid = (e: string) => kies({ doel_eenheid: west ? e : mepEenheidOpslaan(e, eenheid) });
  const getal = aantal == null || !Number.isFinite(aantal) ? '—' : formatMepAantal(n);
  const samenvatting = west ? [getal, eenheid].filter(Boolean).join(' ') : hv.formatteer(aantal, eenheid) ?? hv.naam(eenheid);
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3">
      <div>
        <div className={kop}>{tx('Hoeveelheid')}
          <span data-testid="mep-hoeveel-samenvatting" className="ml-2 font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">{samenvatting}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-polar-md border border-border bg-card">
            <Button type="button" size="touch-icon" variant="ghost" aria-label={west ? 'Eén minder' : tx('Minder')}
              disabled={n <= min} onClick={() => kies({ doel_aantal: rondMepAantal(n - stap, min) })}><Minus /></Button>
            <input id={invoer ? 'mep-aantal' : undefined} aria-label={tx('Aantal')} inputMode="decimal" autoComplete="off"
              className="h-11 w-14 rounded-polar-md bg-transparent text-center text-base font-semibold tabular-nums focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              value={invoer ? invoer.tekst : getypt ?? getal}
              placeholder="—"
              onFocus={e => {
                if (!invoer) setGetypt(aantal == null ? '' : String(aantal));
                e.currentTarget.select();
              }}
              onClick={e => e.currentTarget.select()}
              onChange={e => invoer ? invoer.wijzig(e.target.value) : setGetypt(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              onBlur={() => {
                if (invoer || getypt == null) return;
                setGetypt(null);
                const nieuw = Number(getypt.trim().replace(',', '.'));
                if (!getypt.trim() && aantal == null) return;
                if (!Number.isFinite(nieuw) || nieuw <= 0) toast.error(tx('Vul een geldig aantal in'));
                else if (nieuw !== n) kies({ doel_aantal: nieuw });
              }}
            />
            <Button type="button" size="touch-icon" variant="ghost" aria-label={west ? 'Eén meer' : tx('Meer')}
              onClick={() => kies({ doel_aantal: rondMepAantal(n ? n + stap : 1, min) })}><Plus /></Button>
          </div>
          {!west && <Button type="button" size="touch" variant={n === 0.5 ? 'default' : 'outline'}
            className="min-w-11 rounded-polar-md px-2 text-base" aria-label={tx('Half')} aria-pressed={n === 0.5}
            onClick={() => kies({ doel_aantal: 0.5 })}>½</Button>}
          {opties.filter(e => west || !isGnEenheid(e)).map(e => (
            <Keuze key={e} actief={gelijk(e)} onClick={() => kiesEenheid(e)}>{west ? e : hv.naam(e)}</Keuze>
          ))}
          {!west && <Popover open={open === 'gn'} onOpenChange={v => setOpen(v ? 'gn' : null)}>
            <PopoverTrigger asChild>
              <Button type="button" size="touch" variant={isGnEenheid(eenheid) ? 'default' : 'outline'}
                className="gap-1 rounded-polar-md px-3">{isGnEenheid(eenheid) ? eenheid : 'GN'} <ChevronDown /></Button>
            </PopoverTrigger>
            <PopoverContent className={menu} collisionPadding={12}>
              <div className="grid grid-cols-3 gap-2">
                {GN_EENHEDEN.map(e => <Keuze key={e} actief={gelijk(e)} onClick={() => kiesEenheid(e)}>{e}</Keuze>)}
              </div>
            </PopoverContent>
          </Popover>}
        </div>
      </div>
      {(acties.length > 0 || handeling) && (
        <div>
          <div className={cn(kop, 'flex items-center gap-1')}>{tx('Handeling')}{handelingInfo}</div>
          <div className="flex flex-wrap gap-1.5">
            {handeling && !acties.some(h => h.naam === handeling) && (
              <Keuze actief onClick={() => kies({ handeling: null })}>{vasteHandeling(handeling) ?? handeling}</Keuze>
            )}
            {acties.map(h => (
              <Keuze key={h.id} actief={handeling === h.naam}
                onClick={() => kies({ handeling: handeling === h.naam ? null : h.naam })}>
                {vasteHandeling(h.naam) ?? <KeukenBronTekst kind="handeling" id={h.id} versie={h.naam} veld="naam" bron={h.naam} />}
              </Keuze>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto] [&>div]:flex [&>div]:flex-col [&>div>button]:flex-1">
        <div className="min-w-0">
          <span className={kop}>{tx('Dag')}</span>
          <Popover open={open === 'dag'} onOpenChange={v => setOpen(v ? 'dag' : null)}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="touch" className={veld}>
                <CalendarDays /><span className="flex-1">{dagNaam}</span><ChevronDown />
              </Button>
            </PopoverTrigger>
            <PopoverContent className={menu} collisionPadding={12}>
              <MepDagKiezer vestiging={vestiging} waarde={dag} bekekenDatum={vandaag}
                onKies={taak_datum => kies({ taak_datum })} />
            </PopoverContent>
          </Popover>
        </div>
        <div className="min-w-0">
          <span className={kop}>{tx('Wie doet het?')}</span>
          <Popover open={open === 'persoon'} onOpenChange={v => setOpen(v ? 'persoon' : null)}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="touch" className={veld}>
                <UserRound /><span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{wie}</span><ChevronDown />
              </Button>
            </PopoverTrigger>
            <PopoverContent className={menu} collisionPadding={12}>
              <div className="grid grid-cols-2 gap-2">
                <Keuze actief={!persoon} onClick={() => kies({ toegewezen_aan: null })}>{tx('Niemand')}</Keuze>
                {medewerkers.map(m => <Keuze key={m.id} actief={m.id === persoon} onClick={() => kies({ toegewezen_aan: m.id })}>
                  {m.id === persoon && <Check />}{m.name}
                </Keuze>)}
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <Button type="button" variant="outline" size="touch" aria-pressed={prioriteit === 1}
          className={cn('col-span-2 self-end rounded-polar-md bg-card sm:col-span-1', prioriteit === 1 && 'border-warning bg-warning/10 text-warning')}
          onClick={() => kies({ prioriteit: prioriteit === 1 ? 2 : 1 })}>
          <Flag className={prioriteit === 1 ? 'fill-current' : undefined} />{tx('Belangrijk')}
        </Button>
      </div>
    </fieldset>
  );
}
