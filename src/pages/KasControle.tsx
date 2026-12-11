import { taalTag } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle, Copy, Download, Loader2, RefreshCw, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { SidebarLayout } from '@/components/SidebarLayout';
import { devError } from "@/lib/devLog";
import { WisselkassaAanvraagButton } from '@/components/kassa/WisselkassaAanvraagButton';
import { useIsMobile } from '@/hooks/use-mobile';
import { segmentTabsKlasse } from '@/components/pura';

interface KassaAfdracht {
  id: string;
  created_at: string;
  created_by: string | null;
  location: string;
  type: 'open' | 'sluit';
  week_number: number;
  date: string;
  naam: string;
  kassa_lade_denominations: Record<string, number | string>;
  kassa_lade_total: number;
  wisselkas_denominations: Record<string, number | string>;
  wisselkas_total: number;
  total: number;
  opmerkingen: string | null;
  extra: Record<string, any>;
}

/** Dagregel: één dag × één vestiging, met openen en sluiten naast elkaar. */
interface DagRegel {
  key: string;
  date: string;
  location: string;
  week_number: number;
  open: KassaAfdracht | null;
  sluit: KassaAfdracht | null;
  openDubbel: number;
  sluitDubbel: number;
  cashOmzet: number | null;
  afdracht: number | null;
  kasverschil: number | null;
}

interface DagBeleving {
  date: string;
  location: string;
  ontbijt: 'rustig' | 'gemiddeld' | 'druk' | null;
  lunch: 'rustig' | 'gemiddeld' | 'druk' | null;
  diner: 'rustig' | 'gemiddeld' | 'druk' | null;
}

const BELEVING_STIJL: Record<string, { label: string; color: string; bg: string }> = {
  rustig: { get label() { return tx('rustig'); }, color: 'hsl(var(--success))', bg: 'hsl(var(--success) / 0.12)' },
  gemiddeld: { get label() { return tx('gemiddeld'); }, color: 'hsl(var(--warning))', bg: 'hsl(var(--warning) / 0.12)' },
  druk: { get label() { return tx('druk'); }, color: 'hsl(var(--destructive))', bg: 'hsl(var(--destructive) / 0.12)' },
};

const BELEVING_MOMENTEN: { key: 'ontbijt' | 'lunch' | 'diner'; kort: string }[] = [
  { key: 'ontbijt', kort: 'O' },
  { key: 'lunch', kort: 'L' },
  { key: 'diner', kort: 'D' },
];

const DENOM_ORDER = ['500', '200', '100', '50', '20', '10', '5', '2', '1', '0.50', '0.20', '0.10', '0.05'];

/** Drempels voor het kasverschil (in euro). Hier aanpassen als de norm verandert. */
const KASVERSCHIL_OK = 2;
const KASVERSCHIL_LET_OP = 10;

type Niveau = 'ok' | 'letop' | 'hoog';

const niveauVanVerschil = (v: number | null): Niveau | null => {
  if (v == null) return null;
  const abs = Math.abs(v);
  if (abs <= KASVERSCHIL_OK) return 'ok';
  if (abs <= KASVERSCHIL_LET_OP) return 'letop';
  return 'hoog';
};

const NIVEAU_KLEUR: Record<Niveau, string> = {
  ok: 'hsl(var(--primary))',
  letop: 'hsl(var(--warning))',
  hoog: 'hsl(var(--destructive))',
};

const NIVEAU_ACHTERGROND: Record<Niveau, string> = {
  ok: 'hsl(var(--primary) / 0.1)',
  letop: 'hsl(var(--warning) / 0.12)',
  hoog: 'hsl(var(--destructive) / 0.12)',
};

const fmtEuro = (n: number) =>
  `€${Number(n ?? 0).toFixed(2).replace('.', ',')}`;

const fmtEuroSigned = (n: number) =>
  `${n > 0 ? '+' : n < 0 ? '−' : ''}€${Math.abs(Number(n ?? 0)).toFixed(2).replace('.', ',')}`;

const fmtDate = (d: string) => {
  try {
    return new Date(d).toLocaleDateString(taalTag(), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return d;
  }
};

const fmtTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleTimeString(taalTag(), {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
};

const isoDag = (d: Date) => d.toISOString().slice(0, 10);

/** Maandag van de week waarin `d` valt. */
const maandagVan = (d: Date) => {
  const kopie = new Date(d);
  const dag = (kopie.getDay() + 6) % 7; // maandag = 0
  kopie.setDate(kopie.getDate() - dag);
  return kopie;
};

const getNum = (v: unknown): number | null => {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Twee tellingen zijn "dubbel" als type, totaal en naam gelijk zijn op dezelfde dag. */
const bouwDagRegels = (rows: KassaAfdracht[]): DagRegel[] => {
  const map = new Map<string, DagRegel & { opens: KassaAfdracht[]; sluiten: KassaAfdracht[] }>();

  for (const r of rows) {
    const key = `${r.date}__${r.location}`;
    let regel = map.get(key);
    if (!regel) {
      regel = {
        key,
        date: r.date,
        location: r.location,
        week_number: r.week_number,
        open: null,
        sluit: null,
        openDubbel: 0,
        sluitDubbel: 0,
        cashOmzet: null,
        afdracht: null,
        kasverschil: null,
        opens: [],
        sluiten: [],
      };
      map.set(key, regel);
    }
    if (r.type === 'open') regel.opens.push(r);
    else regel.sluiten.push(r);
  }

  const out: DagRegel[] = [];
  for (const regel of map.values()) {
    // Nieuwste telling is leidend; oudere gelijke tellingen tellen als dubbel.
    const sorteer = (a: KassaAfdracht, b: KassaAfdracht) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    regel.opens.sort(sorteer);
    regel.sluiten.sort(sorteer);

    regel.open = regel.opens[0] ?? null;
    regel.sluit = regel.sluiten[0] ?? null;
    regel.openDubbel = Math.max(0, regel.opens.length - 1);
    regel.sluitDubbel = Math.max(0, regel.sluiten.length - 1);

    const extra = regel.sluit?.extra ?? {};
    regel.cashOmzet = getNum(extra.cashOmzetLightspeed);
    regel.afdracht = getNum(extra.afdracht);
    regel.kasverschil = getNum(extra.kasverschil);

    const { opens, sluiten, ...rest } = regel;
    out.push(rest);
  }

  out.sort((a, b) =>
    a.date === b.date ? a.location.localeCompare(b.location) : (a.date < b.date ? 1 : -1),
  );
  return out;
};

export const KasControleContent = ({ embedded = false }: { embedded?: boolean } = {}) => {
  useTaalVersie();
  const isMobile = useIsMobile();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<KassaAfdracht[]>([]);
  const [beleving, setBeleving] = useState<Map<string, DagBeleving>>(new Map());
  const [actieveTab, setActieveTab] = useState<'tellingen' | 'beoordelingen'>('tellingen');
  const [locationFilter, setLocationFilter] = useState<'all' | 'West' | 'Midsland'>('all');

  const today = new Date();
  const monthAgo = new Date(Date.now() - 30 * 86400000);
  const [fromDate, setFromDate] = useState(isoDag(monthAgo));
  const [toDate, setToDate] = useState(isoDag(today));

  const [detail, setDetail] = useState<KassaAfdracht | null>(null);

  const load = async () => {
    setLoading(true);
    let query = supabase
      .from('kassa_afdrachten')
      .select('*')
      .gte('date', fromDate)
      .lte('date', toDate)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (locationFilter !== 'all') query = query.eq('location', locationFilter);

    const { data, error } = await query;
    if (error) {
      devError(error);
      toast.error(tx('Laden mislukt: {{v0}}', { v0: error.message }));
      setRows([]);
    } else {
      setRows((data ?? []) as KassaAfdracht[]);
    }

    // Dagbeoordelingen ophalen voor dezelfde periode (losse tabel, zacht falen)
    let belevingQuery = supabase
      .from('dag_beleving')
      .select('date, location, ontbijt, lunch, diner')
      .gte('date', fromDate)
      .lte('date', toDate);
    if (locationFilter !== 'all') belevingQuery = belevingQuery.eq('location', locationFilter);
    const { data: belevingData, error: belevingError } = await belevingQuery;
    if (belevingError) {
      devError(belevingError);
    } else {
      const map = new Map<string, DagBeleving>();
      for (const b of (belevingData ?? []) as DagBeleving[]) {
        map.set(`${b.date}__${b.location}`, b);
      }
      setBeleving(map);
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationFilter, fromDate, toDate]);

  const dagen = useMemo(() => bouwDagRegels(rows), [rows]);

  /** Samenvatting per vestiging. */
  const samenvatting = useMemo(() => {
    const out: Record<string, { dagen: number; afdracht: number; kasverschil: number; metVerschil: number }> = {};
    for (const d of dagen) {
      const s = out[d.location] ?? { dagen: 0, afdracht: 0, kasverschil: 0, metVerschil: 0 };
      s.dagen += 1;
      s.afdracht += d.afdracht ?? 0;
      s.kasverschil += d.kasverschil ?? 0;
      if (d.kasverschil != null && Math.abs(d.kasverschil) > KASVERSCHIL_OK) s.metVerschil += 1;
      out[d.location] = s;
    }
    return out;
  }, [dagen]);

  /** Signalen: wat vraagt aandacht in deze periode. */
  const signalen = useMemo(() => {
    const uit: { soort: 'geen-sluit' | 'geen-open' | 'dubbel' | 'verschil'; tekst: string }[] = [];
    for (const d of dagen) {
      const label = `${fmtDate(d.date)} · ${d.location}`;
      if (!d.sluit) uit.push({ soort: 'geen-sluit', tekst: tx('{{v0}} — geen sluittelling', { v0: label }) });
      if (!d.open) uit.push({ soort: 'geen-open', tekst: tx('{{v0}} — geen opentelling', { v0: label }) });
      const dubbel = d.openDubbel + d.sluitDubbel;
      if (dubbel > 0) uit.push({ soort: 'dubbel', tekst: dubbel === 1 ? tx('{{v0}} — telling dubbel ingediend', { v0: label }) : tx('{{v0}} — {{v1}} dubbele tellingen', { v0: label, v1: dubbel }) });
      const niveau = niveauVanVerschil(d.kasverschil);
      if (niveau === 'letop' || niveau === 'hoog') {
        uit.push({ soort: 'verschil', tekst: tx('{{v0}} — kasverschil {{v1}}', { v0: label, v1: fmtEuroSigned(d.kasverschil as number) }) });
      }
    }
    return uit;
  }, [dagen]);

  /** Beoordelingen: chronologische lijst + tellers per moment, nieuwste eerst. */
  const belevingLijst = useMemo(
    () =>
      Array.from(beleving.values()).sort((a, b) =>
        a.date === b.date ? a.location.localeCompare(b.location) : a.date < b.date ? 1 : -1,
      ),
    [beleving],
  );

  const belevingTellers = useMemo(() => {
    const tellers: Record<'ontbijt' | 'lunch' | 'diner', Record<'rustig' | 'gemiddeld' | 'druk', number>> = {
      ontbijt: { rustig: 0, gemiddeld: 0, druk: 0 },
      lunch: { rustig: 0, gemiddeld: 0, druk: 0 },
      diner: { rustig: 0, gemiddeld: 0, druk: 0 },
    };
    let nietIngevuld = 0;
    for (const b of belevingLijst) {
      let iets = false;
      for (const m of BELEVING_MOMENTEN) {
        const w = b[m.key];
        if (w) {
          tellers[m.key][w] += 1;
          iets = true;
        }
      }
      if (!iets) nietIngevuld += 1;
    }
    return { tellers, nietIngevuld, totaal: belevingLijst.length };
  }, [belevingLijst]);

  const zetPeriode = (soort: 'deze-week' | 'vorige-week' | 'deze-maand') => {
    const nu = new Date();
    if (soort === 'deze-week') {
      const ma = maandagVan(nu);
      setFromDate(isoDag(ma));
      setToDate(isoDag(nu));
    } else if (soort === 'vorige-week') {
      const ma = maandagVan(nu);
      const vorigeMa = new Date(ma);
      vorigeMa.setDate(vorigeMa.getDate() - 7);
      const vorigeZo = new Date(ma);
      vorigeZo.setDate(vorigeZo.getDate() - 1);
      setFromDate(isoDag(vorigeMa));
      setToDate(isoDag(vorigeZo));
    } else {
      setFromDate(isoDag(new Date(nu.getFullYear(), nu.getMonth(), 1)));
      setToDate(isoDag(nu));
    }
  };

  const exportCsv = () => {
    const header = [
      'Datum', 'Week', 'Locatie',
      'Open door', 'Open tijd', 'Open totaal',
      'Sluit door', 'Sluit tijd', 'Sluit totaal',
      'Cash omzet', 'Afdracht', 'Kasverschil',
      'Dubbele tellingen', 'Opmerkingen',
    ];
    const lines = [header.join(';')];
    const nl = (n: number | null | undefined) =>
      n == null ? '' : Number(n).toFixed(2).replace('.', ',');
    for (const d of dagen) {
      const opmerkingen = [d.open?.opmerkingen, d.sluit?.opmerkingen]
        .filter(Boolean)
        .join(' | ')
        .replace(/"/g, '""')
        .replace(/\n/g, ' ');
      lines.push([
        d.date,
        d.week_number,
        d.location,
        `"${(d.open?.naam ?? '').replace(/"/g, '""')}"`,
        d.open ? fmtTime(d.open.created_at) : '',
        nl(d.open?.total as number | undefined),
        `"${(d.sluit?.naam ?? '').replace(/"/g, '""')}"`,
        d.sluit ? fmtTime(d.sluit.created_at) : '',
        nl(d.sluit?.total as number | undefined),
        nl(d.cashOmzet),
        nl(d.afdracht),
        nl(d.kasverschil),
        d.openDubbel + d.sluitDubbel,
        `"${opmerkingen}"`,
      ].join(';'));
    }
    const csv = '\uFEFF' + lines.join('\n'); // BOM voor Excel
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kas-controle_${fromDate}_tot_${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const periodeKnop = (label: string, soort: 'deze-week' | 'vorige-week' | 'deze-maand') => (
    isMobile ? <Button key={soort} type="button" variant="outline" size="touch" className="shrink-0" onClick={() => zetPeriode(soort)}>{tx(label)}</Button> :
    <button
      key={soort}
      type="button"
      onClick={() => zetPeriode(soort)}
      style={{
        minHeight: 36, padding: '6px 12px', borderRadius: 14, fontSize: 13, fontWeight: 500,
        border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))',
        color: 'hsl(var(--foreground))', cursor: 'pointer',
      }}
    >
      {tx(label)}
    </button>
  );

  const inner = (
      <div className={isMobile ? 'page-stack min-w-0 max-w-full !p-0 [&_input]:!min-h-11 [&_input]:!min-w-0 [&_input]:!text-base [&_select]:!min-h-11 [&_select]:!text-base [&_button]:min-h-11 [&_table]:tabular-nums' : undefined} style={{ padding: embedded ? '0' : '24px', maxWidth: '1400px', margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: 44, height: 44, borderRadius: 14,
              background: 'hsl(var(--primary) / 0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Wallet className="h-5 w-5" style={{ color: 'hsl(var(--primary))' }} />
            </div>
            <div>
              <p style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>
                {tx('Per dag en vestiging: openen, sluiten en het kasverschil.')}
              </p>
            </div>
          </div>
          <div className={isMobile ? 'w-full [&>button]:flex-1 [&_button]:!px-3' : undefined} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <WisselkassaAanvraagButton />
            <Button variant="outline" onClick={load} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {tx('Verversen')}
            </Button>
            <Button onClick={exportCsv} disabled={dagen.length === 0}>
              <Download className="h-4 w-4 mr-2" />
              {tx('Exporteer CSV')}
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className={isMobile ? '!grid-cols-2 !rounded-polar-lg [&>div]:min-w-0 [&>div:first-child]:col-span-2 [&>div:last-child]:col-span-2' : undefined} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 12,
          padding: 16,
          background: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: 20,
          marginBottom: 16,
        }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{tx('Locatie')}</label>
            <select
              value={locationFilter}
              onChange={e => setLocationFilter(e.target.value as any)}
              style={{
                width: '100%', marginTop: 4, padding: '8px 10px', minHeight: 40,
                border: '1px solid hsl(var(--border))', borderRadius: 14,
                background: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: 14,
              }}
            >
              <option value="all">{tx('Alle locaties')}</option>
              <option value="West">{tx('Daily')}</option>
              <option value="Midsland">{tx('Foodbar')}</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{tx('Vanaf')}</label>
            <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ marginTop: 4 }} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{tx('T/m')}</label>
            <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ marginTop: 4 }} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{tx('Snel kiezen')}</label>
            <div className={isMobile ? '!flex-nowrap overflow-x-auto' : undefined} style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
              {periodeKnop('Deze week', 'deze-week')}
              {periodeKnop('Vorige week', 'vorige-week')}
              {periodeKnop('Deze maand', 'deze-maand')}
            </div>
          </div>
        </div>

        {/* Tabbladen */}
        <div className={isMobile ? `${segmentTabsKlasse} !flex !w-full !flex-nowrap overflow-x-auto !rounded-polar-lg` : undefined} style={{
          display: 'inline-flex', gap: 4, padding: 4, marginBottom: 16,
          background: 'hsl(var(--muted))', borderRadius: 14,
        }}>
          {([['tellingen', 'Tellingen'], ['beoordelingen', 'Beoordelingen']] as const).map(([key, label]) => (
            isMobile ? <Button key={key} type="button" variant="ghost" size="touch" onClick={() => setActieveTab(key)} className={`shrink-0 ${actieveTab === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>{tx(label)}</Button> : <button
              key={key}
              type="button"
              onClick={() => setActieveTab(key)}
              style={{
                minHeight: 36, padding: '6px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                border: 'none', cursor: 'pointer',
                background: actieveTab === key ? 'hsl(var(--card))' : 'transparent',
                color: actieveTab === key ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))',
                boxShadow: actieveTab === key ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              {tx(label)}
            </button>
          ))}
        </div>

        {actieveTab === 'tellingen' && (<>
        {/* Samenvatting per vestiging */}
        {Object.keys(samenvatting).length > 0 && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            {Object.entries(samenvatting).map(([loc, s]) => {
              const niveau = niveauVanVerschil(s.kasverschil) ?? 'ok';
              return (
                <div key={loc} className={isMobile ? 'w-full !min-w-0 !rounded-polar-lg' : undefined} style={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 20, padding: '12px 16px', minWidth: 220,
                }}>
                  <div style={{ fontSize: 11, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase', fontWeight: 600, marginBottom: 6 }}>
                    {loc} · {s.dagen} {s.dagen === 1 ? tx('dag') : tx('dagen')}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 2 }}>
                    <span style={{ color: 'hsl(var(--muted-foreground))' }}>{tx('Afdracht')}</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{fmtEuro(s.afdracht)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 2 }}>
                    <span style={{ color: 'hsl(var(--muted-foreground))' }}>{tx('Kasverschil')}</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: NIVEAU_KLEUR[niveau] }}>
                      {fmtEuroSigned(s.kasverschil)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'hsl(var(--muted-foreground))' }}>{tx('Dagen met verschil')}</span>
                    <span style={{ fontWeight: 600 }}>{s.metVerschil}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Signalen */}
        {!loading && signalen.length > 0 && (
          <div style={{
            background: 'hsl(var(--warning) / 0.1)',
            border: '1px solid hsl(var(--warning) / 0.35)',
            borderRadius: 20, padding: 16, marginBottom: 16,
          }}>
            <p style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'hsl(var(--foreground))', marginBottom: 8 }}>
              <AlertTriangle className="h-4 w-4" style={{ color: 'hsl(var(--warning))' }} />
              {tx('Vraagt aandacht ({{v0}})', { v0: signalen.length })}
            </p>
            <ul style={{ display: 'grid', gap: 4 }}>
              {signalen.map((s, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'hsl(var(--foreground))' }}>
                  {s.soort === 'dubbel'
                    ? <Copy className="h-3.5 w-3.5 shrink-0" style={{ color: 'hsl(var(--muted-foreground))' }} />
                    : <span style={{ width: 6, height: 6, borderRadius: 999, background: 'hsl(var(--warning))', flexShrink: 0 }} />}
                  {s.tekst}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Dagoverzicht */}
        <div className={isMobile ? 'min-w-0 max-w-full !rounded-polar-lg' : undefined} style={{
          background: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: 20,
          overflow: 'hidden',
        }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <Loader2 className="h-6 w-6 animate-spin inline" style={{ color: 'hsl(var(--primary))' }} />
            </div>
          ) : dagen.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>
              {tx('Geen tellingen gevonden in deze periode.')}
            </div>
          ) : (
            <div className={isMobile ? 'min-w-0 max-w-full [&_th:first-child]:sticky [&_th:first-child]:left-0 [&_th:first-child]:z-10 [&_th:first-child]:bg-muted [&_td:first-child]:sticky [&_td:first-child]:left-0 [&_td:first-child]:z-10 [&_td:first-child]:bg-card' : undefined} style={{ overflowX: 'auto' }}>
              <table className={isMobile ? 'min-w-max [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap' : undefined} style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ background: 'hsl(var(--muted))', borderBottom: '1px solid hsl(var(--border))' }}>
                    {[tx('Dag'), tx('Locatie'), tx('Openen'), tx('Sluiten'), tx('Cash omzet'), tx('Afdracht'), tx('Kasverschil'), tx('Beoordeling'), tx('Opmerkingen')].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid hsl(var(--border) / 0.6)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dagen.map((d, i) => {
                    const niveau = niveauVanVerschil(d.kasverschil);
                    const opmerkingen = [d.open?.opmerkingen, d.sluit?.opmerkingen].filter(Boolean).join(' · ');
                    const cel: React.CSSProperties = {
                      padding: '10px 12px',
                      borderRight: '1px solid hsl(var(--border) / 0.5)',
                      verticalAlign: 'middle',
                    };
                    return (
                      <tr
                        key={d.key}
                        style={{
                          borderBottom: '1px solid hsl(var(--border) / 0.5)',
                          background: i % 2 === 0 ? 'transparent' : 'hsl(var(--muted) / 0.3)',
                        }}
                      >
                        <td style={{ ...cel, color: 'hsl(var(--foreground))', fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {fmtDate(d.date)}
                          <span style={{ marginLeft: 6, fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>{tx('wk {{v0}}', { v0: d.week_number })}</span>
                        </td>
                        <td style={{ ...cel, color: 'hsl(var(--foreground))' }}>{d.location}</td>

                        <td style={cel}>
                          <TellingCel
                            telling={d.open}
                            dubbel={d.openDubbel}
                            ontbreektTekst="Geen opentelling"
                            onClick={() => d.open && setDetail(d.open)}
                          />
                        </td>
                        <td style={cel}>
                          <TellingCel
                            telling={d.sluit}
                            dubbel={d.sluitDubbel}
                            ontbreektTekst="Geen sluittelling"
                            onClick={() => d.sluit && setDetail(d.sluit)}
                          />
                        </td>

                        <td style={{ ...cel, fontFamily: 'monospace', color: 'hsl(var(--foreground))' }}>
                          {d.cashOmzet != null ? fmtEuro(d.cashOmzet) : '—'}
                        </td>
                        <td style={{ ...cel, fontFamily: 'monospace', fontWeight: 600, color: 'hsl(var(--foreground))' }}>
                          {d.afdracht != null ? fmtEuro(d.afdracht) : '—'}
                        </td>
                        <td style={cel}>
                          {niveau ? (
                            <span style={{
                              display: 'inline-block', padding: '4px 10px', borderRadius: 999,
                              fontFamily: 'monospace', fontSize: 14, fontWeight: 700,
                              background: NIVEAU_ACHTERGROND[niveau], color: NIVEAU_KLEUR[niveau],
                            }}>
                              {fmtEuroSigned(d.kasverschil as number)}
                            </span>
                          ) : (
                            <span style={{ color: 'hsl(var(--muted-foreground))' }}>—</span>
                          )}
                        </td>
                        <td style={cel}>
                          {(() => {
                            const b = beleving.get(d.key);
                            const gevuld = b && BELEVING_MOMENTEN.some(m => b[m.key]);
                            if (!gevuld) return <span style={{ color: 'hsl(var(--muted-foreground))' }}>—</span>;
                            return (
                              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                {BELEVING_MOMENTEN.map(m => {
                                  const waarde = b[m.key];
                                  if (!waarde) return null;
                                  const stijl = BELEVING_STIJL[waarde];
                                  return (
                                    <span
                                      key={m.key}
                                      title={`${m.key}: ${stijl.label}`}
                                      style={{
                                        display: 'inline-block', padding: '2px 8px', borderRadius: 999,
                                        fontSize: 12, fontWeight: 600,
                                        background: stijl.bg, color: stijl.color, whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {m.kort}: {stijl.label}
                                    </span>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </td>
                        <td style={{ padding: '10px 12px', color: 'hsl(var(--muted-foreground))', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {opmerkingen || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        </>)}

        {actieveTab === 'beoordelingen' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Samenvatting per moment */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {BELEVING_MOMENTEN.map((m) => {
                const t = belevingTellers.tellers[m.key];
                const totaal = t.rustig + t.gemiddeld + t.druk;
                const label = m.key.charAt(0).toUpperCase() + m.key.slice(1);
                return (
                  <div key={m.key} className={isMobile ? '!min-w-0 !basis-full !rounded-polar-lg' : undefined} style={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 20, padding: '12px 16px', minWidth: 220, flex: '1 1 220px',
                  }}>
                    <div style={{ fontSize: 11, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase', fontWeight: 600, marginBottom: 8 }}>
                      {tx('{{v0}} · {{v1}}× ingevuld', { v0: label, v1: totaal })}
                    </div>
                    {(['rustig', 'gemiddeld', 'druk'] as const).map((w) => (
                      <div key={w} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, marginBottom: 4 }}>
                        <span style={{
                          display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontWeight: 600,
                          background: BELEVING_STIJL[w].bg, color: BELEVING_STIJL[w].color,
                        }}>
                          {BELEVING_STIJL[w].label}
                        </span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{t[w]}×</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            {/* Chronologische lijst */}
            <div className={isMobile ? 'min-w-0 max-w-full !overflow-x-auto !rounded-polar-lg' : undefined} style={{
              background: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: 20,
              overflow: 'hidden',
            }}>
              {loading ? (
                <div style={{ padding: 40, textAlign: 'center' }}>
                  <Loader2 className="h-6 w-6 animate-spin inline" style={{ color: 'hsl(var(--primary))' }} />
                </div>
              ) : belevingLijst.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>
                  {tx('Nog geen beoordelingen in deze periode. Ze verschijnen hier zodra iemand na het sluiten van de kassa "Hoe was de dag?" invult.')}
                </div>
              ) : (
                <div>
                  {belevingLijst.map((b, i) => (
                    <div
                      key={`${b.date}__${b.location}`}
                      className={isMobile ? '!min-h-12 min-w-max !flex-nowrap [&>div]:shrink-0 [&>div:first-child]:sticky [&>div:first-child]:left-0 [&>div:first-child]:z-10 [&>div:first-child]:bg-card [&>div:last-child]:!flex-nowrap' : undefined}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
                        padding: '10px 16px',
                        borderBottom: i < belevingLijst.length - 1 ? '1px solid hsl(var(--border) / 0.5)' : 'none',
                        background: i % 2 === 0 ? 'transparent' : 'hsl(var(--muted) / 0.3)',
                      }}
                    >
                      <div style={{ minWidth: 130, fontWeight: 500, color: 'hsl(var(--foreground))', fontSize: 14 }}>
                        {fmtDate(b.date)}
                      </div>
                      <div style={{ minWidth: 80, fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>
                        {b.location}
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {BELEVING_MOMENTEN.map((m) => {
                          const w = b[m.key];
                          if (!w) {
                            return (
                              <span key={m.key} style={{
                                display: 'inline-block', padding: '2px 8px', borderRadius: 999,
                                fontSize: 12, color: 'hsl(var(--muted-foreground))',
                                border: '1px dashed hsl(var(--border))', whiteSpace: 'nowrap',
                              }}>
                                {m.kort}: —
                              </span>
                            );
                          }
                          const stijl = BELEVING_STIJL[w];
                          return (
                            <span key={m.key} style={{
                              display: 'inline-block', padding: '2px 8px', borderRadius: 999,
                              fontSize: 12, fontWeight: 600,
                              background: stijl.bg, color: stijl.color, whiteSpace: 'nowrap',
                            }}>
                              {m.kort}: {stijl.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}


        {/* Detail dialog */}
        <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
          <DialogContent className={isMobile ? 'min-w-0 [&_table]:tabular-nums [&_td]:break-words' : undefined} style={{ maxWidth: 650 }}>
            <DialogHeader>
              <DialogTitle className={isMobile ? 'break-words pr-8 text-left' : undefined}>
                {tx('Telling {{v0}} · {{v1}} · {{v2}}', { v0: detail && fmtDate(detail.date), v1: detail?.location, v2: detail?.type === 'open' ? 'Open' : 'Sluit' })}
              </DialogTitle>
            </DialogHeader>
            {detail && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
                <div className={isMobile ? 'flex-wrap gap-2 [&>div]:min-w-0 [&>div]:break-words' : undefined} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <div><span style={{ color: 'hsl(var(--muted-foreground))' }}>{tx('Door:')}</span> <strong>{detail.naam}</strong></div>
                  <div><span style={{ color: 'hsl(var(--muted-foreground))' }}>{tx('Ingediend:')}</span> {fmtTime(detail.created_at)}</div>
                  <div><span style={{ color: 'hsl(var(--muted-foreground))' }}>{tx('Week:')}</span> {detail.week_number}</div>
                </div>

                <div>
                  <h3 style={{ fontSize: 13, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase', marginBottom: 8 }}>
                    {detail.type === 'sluit' ? tx('Coupures') : tx('Kassa-lade')}
                  </h3>
                  <DenomTable denominations={detail.kassa_lade_denominations} total={Number(detail.kassa_lade_total)} />
                </div>

                {detail.type === 'open' && (
                  <div>
                    <h3 style={{ fontSize: 13, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase', marginBottom: 8 }}>{tx('Wisselkas')}</h3>
                    <DenomTable denominations={detail.wisselkas_denominations} total={Number(detail.wisselkas_total)} />
                  </div>
                )}

                <div style={{
                  background: 'hsl(var(--primary) / 0.08)',
                  borderRadius: 14, padding: 12,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{tx('Eindtotaal')}</span>
                  <span style={{ fontSize: 22, fontWeight: 700, color: 'hsl(var(--primary))', fontFamily: 'monospace' }}>{fmtEuro(Number(detail.total))}</span>
                </div>

                {detail.type === 'sluit' && detail.extra && Object.keys(detail.extra).length > 0 && (
                  <div style={{ background: 'hsl(var(--muted) / 0.5)', borderRadius: 14, padding: 12, fontSize: 14, display: 'grid', gap: 6 }}>
                    {detail.extra.cashOmzetLightspeed != null && <Row label={tx('Cash omzet (Lightspeed)')} value={fmtEuro(detail.extra.cashOmzetLightspeed)} />}
                    {detail.extra.doelsaldo != null && <Row label={tx('Doelsaldo')} value={fmtEuro(detail.extra.doelsaldo)} />}
                    {detail.extra.afdracht != null && <Row label={tx('Afdracht')} value={fmtEuro(detail.extra.afdracht)} />}
                    {detail.extra.kasverschil != null && (
                      <Row
                        label={tx('Kasverschil')}
                        value={fmtEuroSigned(Number(detail.extra.kasverschil))}
                        valueColor={NIVEAU_KLEUR[niveauVanVerschil(Number(detail.extra.kasverschil)) ?? 'ok']}
                      />
                    )}
                  </div>
                )}

                {detail.opmerkingen && (
                  <div>
                    <h3 style={{ fontSize: 13, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase', marginBottom: 6 }}>{tx('Opmerkingen')}</h3>
                    <p style={{ fontSize: 14, color: 'hsl(var(--foreground))', whiteSpace: 'pre-wrap' }}>{detail.opmerkingen}</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
  );
  return embedded ? inner : <SidebarLayout>{inner}</SidebarLayout>;
};

const KasControle = () => <KasControleContent />;

/** Openen/sluiten-cel: wie, hoe laat, totaal — of een duidelijke lege staat. */
const TellingCel = ({
  telling,
  dubbel,
  ontbreektTekst,
  onClick,
}: {
  telling: KassaAfdracht | null;
  dubbel: number;
  ontbreektTekst: string;
  onClick: () => void;
}) => {
  useTaalVersie();
  if (!telling) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'hsl(var(--warning))', fontWeight: 500 }}>
        <AlertTriangle className="h-3.5 w-3.5" />
        {ontbreektTekst}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2,
        minHeight: 44, padding: '4px 8px', borderRadius: 14, border: '1px solid transparent',
        background: 'transparent', cursor: 'pointer', textAlign: 'left', width: '100%',
      }}
    >
      <span style={{ fontSize: 14, color: 'hsl(var(--foreground))', fontWeight: 500 }}>
        {telling.naam}
        <span style={{ marginLeft: 6, fontSize: 12, color: 'hsl(var(--muted-foreground))', fontFamily: 'monospace' }}>
          {fmtTime(telling.created_at)}
        </span>
      </span>
      <span style={{ fontSize: 12, color: 'hsl(var(--muted-foreground))', fontFamily: 'monospace' }}>
        {fmtEuro(Number(telling.total))}
        {dubbel > 0 && (
          <span style={{ marginLeft: 6, color: 'hsl(var(--warning))', fontFamily: 'Inter, sans-serif', fontWeight: 600 }}>
            {tx('· {{v0}}× ingediend', { v0: dubbel + 1 })}
          </span>
        )}
      </span>
    </button>
  );
};

const Row = ({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
    <span style={{ color: 'hsl(var(--muted-foreground))' }}>{label}</span>
    <span style={{ fontFamily: 'monospace', fontWeight: 600, color: valueColor ?? 'hsl(var(--foreground))' }}>{value}</span>
  </div>
);

const DenomTable = ({ denominations, total }: { denominations: Record<string, number | string>; total: number }) => {
  useTaalVersie();
  const entries = DENOM_ORDER
    .map(d => ({ denom: d, count: Number(denominations?.[d] ?? 0) }))
    .filter(e => e.count > 0);
  return (
    <div style={{ border: '1px solid hsl(var(--border))', borderRadius: 14, overflow: 'hidden' }}>
      <table style={{ width: '100%', fontSize: 13 }}>
        <tbody>
          {entries.length === 0 ? (
            <tr><td style={{ padding: 12, color: 'hsl(var(--muted-foreground))', textAlign: 'center' }}>{tx('Geen coupures')}</td></tr>
          ) : entries.map(({ denom, count }) => (
            <tr key={denom} style={{ borderBottom: '1px solid hsl(var(--border) / 0.5)' }}>
              <td style={{ padding: '6px 12px', fontFamily: 'monospace' }}>€{denom.replace('.', ',')}</td>
              <td style={{ padding: '6px 12px', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>× {count}</td>
              <td style={{ padding: '6px 12px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{fmtEuro(parseFloat(denom) * count)}</td>
            </tr>
          ))}
          <tr style={{ background: 'hsl(var(--muted) / 0.5)' }}>
            <td colSpan={2} style={{ padding: '8px 12px', fontWeight: 600 }}>{tx('Totaal')}</td>
            <td style={{ padding: '8px 12px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'hsl(var(--primary))' }}>{fmtEuro(total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default KasControle;
