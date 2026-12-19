import { nl as nlLocale } from 'date-fns/locale';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { addDays, format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { Snowflake, ChefHat, Tag, Minus, Plus, Printer, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { SidebarLayout } from '@/components/SidebarLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { PER_PAGINA, StickerSnelkeuzes } from '@/components/kitchen/StickerSnelkeuzes';
import { StickerProductCombobox } from '@/components/kitchen/StickerProductCombobox';
import { PrintStatusBalk } from '@/components/kitchen/PrintStatusBalk';
import {
  useCreateStickerPrintJob,
  useTopStickerProducten,
  type StickerProduct,
} from '@/hooks/useStickerProducten';
import {
  buildStickerZpl,
  labelaryPreviewUrl,
  type StickerType,
} from '@/lib/labelZpl';

const DEFAULT_THT: Record<StickerType, number> = {
  ontdooid: 2,
  bereid: 3,
  vrij: 0,
  bain: 5,
};
const THT_RANGE: Record<StickerType, { min: number; max: number }> = {
  ontdooid: { min: 1, max: 30 },
  bereid: { min: 1, max: 30 },
  vrij: { min: 0, max: 0 },
  bain: { min: 1, max: 30 },
};
const AANTAL_RANGE = { min: 1, max: 20 };

const TYPES: {
  key: StickerType;
  label: string;
  icon: typeof Snowflake;
}[] = [
  { key: 'ontdooid', label: 'Ontdooid', icon: Snowflake },
  { key: 'bereid', label: 'Bereid', icon: ChefHat },
  { key: 'vrij', label: 'Vrij', icon: Tag },
];

function fmt(d: Date) {
  // Stickerdatum: altijd Nederlands, los van de schermtaal.
  return format(d, 'EEE dd-MM', { locale: nlLocale });
}

function SectionTitle({ label, meta }: { label: string; meta?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {meta && <div className="text-xs text-muted-foreground">{meta}</div>}
    </div>
  );
}

function Stepper({
  value,
  min,
  max,
  onChange,
  suffix,
  ariaLabel,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  suffix?: string;
  ariaLabel: string;
}) {
  useTaalVersie();
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  return (
    <div className="flex items-center gap-1" aria-label={ariaLabel}>
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        className="h-11 w-11 md:h-8 md:w-8 rounded-polar-md border border-input bg-card hover:bg-muted disabled:opacity-40 disabled:hover:bg-card flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={tx('Minder')}
      >
        <Minus className="h-4 w-4 md:h-3.5 md:w-3.5" />
      </button>
      <div className="w-10 text-center text-sm font-semibold tabular-nums">
        {value}
        {suffix && <span className="text-[10px] font-normal text-muted-foreground">{suffix}</span>}
      </div>
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        className="h-11 w-11 md:h-8 md:w-8 rounded-polar-md border border-input bg-card hover:bg-muted disabled:opacity-40 disabled:hover:bg-card flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={tx('Meer')}
      >
        <Plus className="h-4 w-4 md:h-3.5 md:w-3.5" />
      </button>
    </div>
  );
}

export default function SnelPrinten() {
  const taalVersie = useTaalVersie();
  const { t } = useTranslation();
  const { userLocation } = useUserLocation();
  const [type, setType] = useState<StickerType>('ontdooid');
  const [naam, setNaam] = useState('');
  const [thtDagen, setThtDagen] = useState<number>(DEFAULT_THT.ontdooid);
  const [aantal, setAantal] = useState<number>(1);
  const createJob = useCreateStickerPrintJob();
  const modus = useTakenApparaat();
  const keuken = isMidslandKeuken(userLocation, modus);
  const { data: topProducten = [] } = useTopStickerProducten(keuken ? 'alle' : PER_PAGINA);

  const today = useMemo(() => new Date(), []);
  const datum1 = fmt(today);
  const datum2 = type === 'vrij' ? undefined : fmt(addDays(today, thtDagen));

  const zpl = useMemo(
    () =>
      buildStickerZpl({
        type,
        naam: naam.trim() || 'Voorbeeld',
        datum1,
        datum2,
      }),
    [type, naam, datum1, datum2],
  );
  const previewUrl = labelaryPreviewUrl(zpl);

  const handleTypeChange = (t: StickerType) => {
    setType(t);
    setThtDagen(DEFAULT_THT[t]);
  };

  const handlePickSuggestion = (p: StickerProduct) => {
    setNaam(p.naam);
    if (p.laatst_type) {
      setType(p.laatst_type);
      setThtDagen(p.laatst_tht_dagen ?? DEFAULT_THT[p.laatst_type]);
    }
  };

  const handlePrint = async () => {
    const cleanNaam = naam.trim();
    if (cleanNaam.length < 2) {
      toast.error(tx('Vul een productnaam in'));
      return;
    }
    try {
      const res = await createJob.mutateAsync({
        type,
        naam: cleanNaam,
        datum1,
        datum2,
        tht_dagen: type === 'vrij' ? null : thtDagen,
        aantal,
      });
      toast.success(
        res.count > 1
          ? tx('{{v0}} stickers in de wachtrij', { v0: res.count })
          : tx('Sticker in de wachtrij — komt er niets uit, kijk dan bij de statusbalk'),
      );
      setNaam('');
      setAantal(1);
    } catch (e: any) {
      toast.error(e?.message ?? 'Printen mislukt');
    }
  };

  const canPrint = naam.trim().length >= 2 && !createJob.isPending;
  const activeType = TYPES.find((t) => t.key === type)!;

  const sectie = cn('p-4 sm:p-5 bg-card shadow-sm', keuken && 'sm:py-4');
  const snelkeuzes = topProducten.map((p) => {
    const isActive = naam.trim().toLowerCase() === p.naam.toLowerCase();
    const soort = keuken && p.laatst_type
      ? t(`printen.soort.${p.laatst_type}`, { defaultValue: p.laatst_type })
      : p.laatst_type ?? tx('nieuw');
    return (
      <button
        key={p.id}
        type="button"
        aria-pressed={keuken ? isActive : undefined}
        title={keuken ? p.naam : undefined}
        onClick={() => handlePickSuggestion(p)}
        className={cn(
          'min-h-[52px] rounded-polar-md px-3 py-2 text-left transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          keuken ? 'min-w-0 px-2 py-1 focus-visible:ring-inset' : 'focus-visible:ring-offset-2',
          isActive
            ? 'bg-primary/10 border border-primary/40'
            : 'bg-muted/40 hover:bg-muted border border-transparent',
        )}
      >
        <div className={cn('text-sm font-semibold text-foreground', keuken ? 'line-clamp-2 leading-4 [overflow-wrap:anywhere]' : 'truncate')}>
          {p.naam}
        </div>
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground mt-0.5">
          {soort} · {p.keer_geprint}×
        </div>
      </button>
    );
  });

  return (
    <SidebarLayout>
      <div className={cn('page-stack max-w-5xl', keuken && '[container-type:inline-size]')}>
        <PrintStatusBalk />
        <div className={cn(
          'grid gap-4 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_320px]',
          keuken && 'grid-cols-1 [@container(max-width:659px)]:!grid-cols-1',
        )}>
          {/* Linker kolom */}
          <div className={cn('space-y-3', keuken && 'sm:space-y-2')}>
            {/* Snelkeuzes */}
            {topProducten.length > 0 && (
              <Card className={cn(sectie, keuken && 'py-3 sm:py-3')}>
                {keuken && snelkeuzes.length > PER_PAGINA ? (
                  <StickerSnelkeuzes knoppen={snelkeuzes} />
                ) : (
                  <>
                    <SectionTitle
                      label={t('printen.snelkeuzes')}
                      meta={<span className="flex items-center gap-1"><Sparkles className="h-3 w-3" />{tx('meest geprint')}</span>}
                    />
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{snelkeuzes}</div>
                  </>
                )}
              </Card>
            )}

            {/* Type */}
            <Card className={sectie}>
              <SectionTitle label={t('printen.type')} />
              <div className="grid grid-cols-3 gap-2">
                {TYPES.map(({ key, label, icon: Icon }) => {
                  const active = type === key;
                  return (
                    <button
                      key={key}
                      onClick={() => handleTypeChange(key)}
                      className={cn(
                        'h-16 rounded-polar-md flex flex-col items-center justify-center gap-1 transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        active
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-muted/40 hover:bg-muted text-foreground border border-transparent',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-xs font-semibold">{t(`printen.soort.${key}`, { defaultValue: label })}</span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Product */}
            <Card className={sectie}>
              <SectionTitle label={t('printen.product')} />
              <div>
                <StickerProductCombobox
                  value={naam}
                  onChange={setNaam}
                  onPickSuggestion={handlePickSuggestion}
                  placeholder={t('printen.zoek')}
                />
              </div>
            </Card>

            {/* Datums */}
            <Card className={sectie}>
              <SectionTitle label={t('printen.datums')} />

              {type === 'vrij' ? (
                <div className="rounded-polar-md bg-muted/40 px-3 py-2.5">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{t('printen.datum')}</div>
                  <div className="text-sm font-semibold text-foreground capitalize">{datum1}</div>
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-polar-md bg-muted/40 px-3 py-2.5">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      {type === 'ontdooid' ? t('printen.uitVriezer') : t('printen.bereidOp')}
                    </div>
                    <div className="text-sm font-semibold text-foreground capitalize">{datum1}</div>
                  </div>

                  <div className={`rounded-polar-md bg-muted/40 px-3 py-2.5 flex items-center justify-between gap-2${taalVersie === 'es' ? ' flex-wrap' : ''}`}>
                    <div className={taalVersie === 'es' ? 'min-w-24 flex-1' : 'min-w-0'}>
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{t('printen.gebruikenTm')}</div>
                      <div className="text-sm font-semibold text-foreground capitalize truncate">{datum2}</div>
                    </div>
                    <Stepper
                      value={thtDagen}
                      min={THT_RANGE[type].min}
                      max={THT_RANGE[type].max}
                      onChange={setThtDagen}
                      suffix="d"
                      ariaLabel={tx('Aantal dagen houdbaarheid')}
                    />
                  </div>
                </div>
              )}
            </Card>

            {/* Print + aantal inline */}
            <div className="space-y-1.5">
              <div className="flex items-stretch gap-2">
                <div className="flex items-center gap-1 rounded-polar-lg border border-border bg-card px-2 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setAantal((n) => Math.max(AANTAL_RANGE.min, n - 1))}
                    disabled={aantal <= AANTAL_RANGE.min}
                    className="h-11 w-11 rounded-polar-md hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={t('printen.minder')}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <div className="w-8 text-center text-sm font-semibold tabular-nums">
                    {aantal}
                    <span className="text-[10px] font-normal text-muted-foreground">×</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAantal((n) => Math.min(AANTAL_RANGE.max, n + 1))}
                    disabled={aantal >= AANTAL_RANGE.max}
                    className="h-11 w-11 rounded-polar-md hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={t('printen.meer')}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <Button onClick={handlePrint} disabled={!canPrint} className="flex-1 h-11">
                  <Printer className="h-4 w-4 mr-2" />
                  {createJob.isPending
                    ? t('printen.bezig')
                    : aantal > 1
                      ? t('printen.printMeer', { aantal })
                      : t('printen.print')}
                </Button>
              </div>
              {!canPrint && !createJob.isPending && (
                <p className="text-xs text-muted-foreground text-center">{t('printen.eerstNaam')}</p>
              )}
            </div>
          </div>

          {/* Rechter kolom */}
          <div className="h-fit md:sticky md:top-4">
            <Card className="p-4 bg-card shadow-sm">
              <SectionTitle label={userLocation === 'Midsland' ? t('printen.voorbeeld') : 'Voorbeeld'} />
              <div className="aspect-[57/32] bg-white rounded-polar-md border border-border flex items-center justify-center overflow-hidden">
                <img
                  src={previewUrl}
                  alt={tx('Sticker voorbeeld')}
                  className="max-w-full max-h-full object-contain"
                  loading="lazy"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-4">
                <Badge variant="secondary" className="text-xs capitalize">
                  {activeType.label}
                </Badge>
                {naam.trim() && (
                  <Badge variant="secondary" className="text-xs max-w-[180px] truncate">
                    {naam.trim()}
                  </Badge>
                )}
                {datum2 && (
                  <Badge variant="secondary" className="text-xs capitalize">
                    t/m {datum2}
                  </Badge>
                )}
                {aantal > 1 && (
                  <Badge variant="secondary" className="text-xs">
                    {aantal}×
                  </Badge>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
