import { taalTag, datumLocale } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, Banknote, Receipt, ShoppingBasket, CalendarDays, TrendingUp } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { EUR, EUR2, vestigingenVan, vergelijkModeVan, prevLabel, type Periode, type VestKeuze, type VergelijkMode } from './types';
import { useCountUp } from './useCountUp';
import { DeltaPill } from './chartHelpers';
import type { DeltaIntent } from './deltaKleur';

interface Props { periode: Periode; vestigingKeuze: VestKeuze; van: string; tot: string; mode?: VergelijkMode }


type BronMix = { lightspeed: number; eitje: number; geen: number };
type Samenvatting = {
  periode?: { van: string; tot: string };
  vorige_periode?: { van: string; tot: string };
  totaal: {
    omzet: number;
    bonnen: number | null;
    open_dagen: number | null;
    vorige_omzet: number | null;
    omzet_bron_mix?: BronMix;
    vorige_omzet_bron_mix?: BronMix;
  };
  per_vestiging: Array<{
    vestiging: string;
    omzet: number;
    bonnen: number | null;
    open_dagen: number | null;
    vorige_omzet: number | null;
    omzet_bron_mix?: BronMix;
    vorige_omzet_bron_mix?: BronMix;
  }>;
};

function bronLabel(m?: BronMix): string {
  if (!m) return 'onbekend';
  const parts: string[] = [];
  if (m.lightspeed > 0) parts.push('Lightspeed');
  if (m.eitje > 0) parts.push('Eitje');
  if (parts.length === 0) return 'geen data';
  return parts.length === 1 ? parts[0] : parts.join(' + ');
}

function bronMismatch(cur?: BronMix, prev?: BronMix): boolean {
  if (!cur || !prev) return false;
  if (prev.lightspeed + prev.eitje === 0) return false; // geen vorige data → geen mismatch (delta wordt '—')
  const curHasEitje = cur.eitje > 0;
  const curHasLs = cur.lightspeed > 0;
  const prvHasEitje = prev.eitje > 0;
  const prvHasLs = prev.lightspeed > 0;
  // Mismatch als bron-samenstelling niet gelijk is
  return curHasEitje !== prvHasEitje || curHasLs !== prvHasLs;
}

function fmtRange(van?: string, tot?: string): string {
  if (!van || !tot) return '';
  const dv = new Date(van); const dt = new Date(tot);
  const sameDay = van === tot;
  const nowYear = new Date().getFullYear();
  const showYear = dv.getFullYear() !== nowYear || dt.getFullYear() !== nowYear;
  if (sameDay) {
    return format(dv, showYear ? 'd MMM yyyy' : 'd MMM', { locale: datumLocale() });
  }
  if (dv.getFullYear() === dt.getFullYear() && dv.getMonth() === dt.getMonth()) {
    return `${format(dv, 'd', { locale: datumLocale() })} – ${format(dt, showYear ? 'd MMM yyyy' : 'd MMM', { locale: datumLocale() })}`;
  }
  return `${format(dv, 'd MMM', { locale: datumLocale() })} – ${format(dt, showYear ? 'd MMM yyyy' : 'd MMM', { locale: datumLocale() })}`;
}

export function CijfersMetricsBar({ periode, vestigingKeuze, van, tot, mode }: Props) {
  useTaalVersie();
  const isMobile = useIsMobile();
  const vestigingen = vestigingenVan(vestigingKeuze);
  const effMode = mode ?? vergelijkModeVan(periode);
  const q = useQuery({
    queryKey: ['cijfers-samenvatting', periode, vestigingKeuze, van, tot, effMode],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('rpc_cijfers_samenvatting', {
        p_vestigingen: vestigingen, p_van: van, p_tot: tot, p_mode: effMode,
      });
      if (error) throw error;
      return data as unknown as Samenvatting;
    },
    refetchOnWindowFocus: true,
  });


  if (q.isLoading) {
    return (
      <div className="rounded-[20px] border border-border bg-card shadow-card cj-card-in overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{ padding: '18px 20px', borderLeft: i === 0 ? undefined : '1px solid hsl(var(--border))' }}>
              <Skeleton className="h-3 w-20 mb-2" />
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-3 w-32 mt-2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const s = q.data;
  const omzet = Number(s?.totaal.omzet ?? 0);
  const prev = s?.totaal.vorige_omzet == null ? null : Number(s.totaal.vorige_omzet);
  const opnDgn = s?.totaal.open_dagen == null ? null : Number(s.totaal.open_dagen);
  const bonnen = s?.totaal.bonnen == null ? null : Number(s.totaal.bonnen);
  const gemDag = opnDgn != null && opnDgn > 0 ? omzet / opnDgn : null;
  const gemBon = bonnen != null && bonnen > 0 ? omzet / bonnen : null;
  const per = s?.per_vestiging ?? [];
  const pct = prev != null && prev > 0 ? ((omzet - prev) / prev) * 100 : null;

  const bronMix = s?.totaal.omzet_bron_mix;
  const nEitje = Number(bronMix?.eitje ?? 0);

  const beideSubline = (getter: (p: Samenvatting['per_vestiging'][number]) => string) =>
    vestigingKeuze === 'Beide' && per.length > 0 ? per.map(getter).join(' · ') : null;

  const dash = '—';

  const prevLbl = prevLabel(s?.vorige_periode?.van, s?.vorige_periode?.tot);
  const vsLabel = prevLbl ? tx('T.o.v. {{v0}}', { v0: prevLbl }) : tx('T.o.v. vorige periode');

  const cols: { label: string; value: React.ReactNode; sub: React.ReactNode; dp?: number | null; intent?: DeltaIntent }[] = [
    {
      label: tx('Omzet'),
      value: <Money v={omzet} />,
      sub: beideSubline((p) => `${p.vestiging} ${EUR.format(Number(p.omzet))}`) ?? tx('vestiging {{v0}}', { v0: tx(vestigingKeuze) }),
      dp: pct,
      intent: 'hoger-is-goed',
    },
    {
      label: tx('Bonnen'),
      value: bonnen == null ? <span>{dash}</span> : <Count v={bonnen} />,
      sub: bonnen == null ? tx('niet beschikbaar bij Eitje-omzet') : tx('aantal transacties'),
    },
    {
      label: tx('Gem. besteding / bon'),
      value: gemBon == null ? <span>{dash}</span> : <Money v={gemBon} decimals={2} />,
      sub: gemBon == null ? tx('niet beschikbaar bij Eitje-omzet') : tx('per bon'),
    },
    {
      label: tx('Gem. per open dag'),
      value: gemDag == null ? <span>{dash}</span> : <Money v={gemDag} />,
      sub: opnDgn == null
        ? tx('niet beschikbaar bij Eitje-omzet')
        : `${opnDgn} open ${opnDgn === 1 ? tx('dag') : tx('dagen')}`,
    },
    {
      label: vsLabel,
      value: pct === null ? dash : `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`,
      sub: (() => {
        const prevRange = fmtRange(s?.vorige_periode?.van, s?.vorige_periode?.tot);
        const curRange = fmtRange(s?.periode?.van ?? van, s?.periode?.tot ?? tot);
        const curBron = bronLabel(s?.totaal.omzet_bron_mix);
        const prvBron = bronLabel(s?.totaal.vorige_omzet_bron_mix);
        const mismatch = bronMismatch(s?.totaal.omzet_bron_mix, s?.totaal.vorige_omzet_bron_mix);
        const label = prev == null ? tx('geen vergelijkbare omzet') : `t.o.v. ${prevRange}`;
        const tip = (
          <div className="text-xs leading-snug space-y-1">
            <div><b>{tx('Huidig:')}</b> {EUR2.format(omzet)} ({curBron})<br /><span className="text-muted-foreground">{curRange}</span></div>
            <div><b>{tx('Vorig:')}</b> {prev == null ? '—' : `${EUR2.format(prev)} (${prvBron})`}<br /><span className="text-muted-foreground">{prevRange || '—'}</span></div>
            {prev != null && (
              <div>{tx('Verschil: {{v0}}{{v1}}', { v0: omzet - prev >= 0 ? '+' : '', v1: EUR2.format(omzet - prev) })}</div>
            )}
            {mismatch && (
              <div className="text-amber-600 pt-1 border-t">{tx('Vergelijking over verschillende bronnen — betrouwbaarheid beperkt.')}</div>
            )}
          </div>
        );
        return (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'help' }}>
                  {mismatch && <AlertTriangle size={11} className="text-amber-600" />}
                  <span>{label}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[280px]">{tip}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })(),
      dp: pct,
      intent: 'hoger-is-goed',
    },
  ];

  return (
    <div className="rounded-[20px] border border-border bg-card shadow-card cj-card-in overflow-hidden">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        {cols.map((c, i) => (
          <MetricCol
            key={c.label}
            label={c.label}
            value={c.value}
            sub={c.sub}
            dp={c.dp}
            intent={c.intent}
            first={i === 0}
            icon={isMobile ? [Banknote, Receipt, ShoppingBasket, CalendarDays, TrendingUp][i] : undefined}
          />
        ))}
      </div>
      {nEitje > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px',
          borderTop: '1px solid hsl(var(--border))', background: 'hsl(var(--muted)/0.4)',
          fontSize: 12, color: 'hsl(var(--muted-foreground))',
        }}>
          <AlertTriangle size={14} className="text-amber-600" />
          <span>
            {tx('{{v0}} {{v1}} uit Eitje (Lightspeed leeg of niet-representatief). Bonnen, gem. besteding en gem. per open dag zijn dan niet beschikbaar.', { v0: nEitje, v1: nEitje === 1 ? tx('dag omzet') : tx('dagen omzet') })}
          </span>
        </div>
      )}
    </div>
  );
}

function MetricCol({
  label, value, sub, dp, intent, first, icon: Icon,
}: { label: string; value: React.ReactNode; sub: React.ReactNode; dp?: number | null; intent?: DeltaIntent; first: boolean; icon?: typeof Banknote }) {
  const isMobile = useIsMobile();
  return (
    <div
      className={isMobile ? '!p-3 !border-l-0 border-b border-border last:border-b-0 [&>div:nth-child(2)]:flex-wrap [&>div:nth-child(3)]:!whitespace-normal' : undefined}
      style={{
        padding: '18px 20px',
        borderLeft: first ? undefined : '1px solid hsl(var(--border))',
        minWidth: 0,
      }}
    >
      <div style={{
        fontSize: 10.5, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase',
        color: 'hsl(var(--muted-foreground))',
      }}>{isMobile && Icon && <Icon className="inline-block h-4 w-4 mr-2 align-middle text-primary" />}{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 9 }}>
        <span style={{
          fontSize: 25, fontWeight: 700, letterSpacing: '-0.02em',
          fontVariantNumeric: 'tabular-nums', lineHeight: 1, color: 'hsl(var(--foreground))',
        }}>{value}</span>
        {dp !== undefined && <DeltaPill pct={dp} intent={intent ?? 'hoger-is-goed'} />}
      </div>
      <div style={{
        fontSize: 11.5, color: 'hsl(var(--muted-foreground))', marginTop: 8,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      }}>{sub}</div>
    </div>
  );
}

function Money({ v, decimals = 0 }: { v: number; decimals?: number }) {
  const anim = useCountUp(v, 320);
  const fmt = decimals === 2 ? EUR2 : EUR;
  return <span>{fmt.format(anim)}</span>;
}
function Count({ v }: { v: number }) {
  const anim = useCountUp(v, 320);
  return <span>{Math.round(anim).toLocaleString(taalTag())}</span>;
}
