import { nl as nlLocale } from 'date-fns/locale';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Printer, Snowflake, ChefHat, Tag } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { datumLocale } from '@/i18n/datum';
import { cn } from '@/lib/utils';
import { MepTaak } from '@/hooks/useMepTaken';
import { useCreateStickerPrintJob } from '@/hooks/useStickerProducten';
import type { StickerType } from '@/lib/labelZpl';
import { MEP_MIN_AANTAL, isReceptEenheid, isZwarteBakEenheid, mepAantalStap, rondMepAantal } from '@/lib/mep-hoeveelheid';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';

interface Props {
  taak: MepTaak | null;
  onOpenChange: (v: boolean) => void;
  /** Toont de stickeroptie voor vestigingen met een ingestelde printroute. */
  printen?: boolean;
  onAfronden: (args: {
    taakId: string;
    aantal: number;
    temperatuur?: number | null;
  }) => Promise<{ batch_nummer: string; hoeveelheid: number; eenheid: string } | unknown>;
}

const TYPES: { key: StickerType; label: string; icon: typeof Snowflake }[] = [
  { key: 'bereid', label: 'Bereid', icon: ChefHat },
  { key: 'ontdooid', label: 'Ontdooid', icon: Snowflake },
  { key: 'vrij', label: 'Vrij', icon: Tag },
];
const DEFAULT_THT: Record<StickerType, number> = { ontdooid: 2, bereid: 3, vrij: 0, bain: 5 };

function fmtDatum(d: Date) {
  // Stickerdatum: altijd Nederlands, los van de schermtaal.
  return format(d, 'EEE dd-MM', { locale: nlLocale });
}

export function MepAfrondDialog({ taak, onOpenChange, onAfronden, printen = true }: Props) {
  const taal = useTaalVersie();
  const [aantal, setAantal] = useState(1);
  const [temperatuur, setTemperatuur] = useState('');
  const [sticker, setSticker] = useState(true);
  const [stickerType, setStickerType] = useState<StickerType>('bereid');
  const [stickerNaam, setStickerNaam] = useState('');
  const [thtDagen, setThtDagen] = useState(3);
  const [stickerAantal, setStickerAantal] = useState(1);
  const [bezig, setBezig] = useState(false);
  const printSticker = useCreateStickerPrintJob();
  const isWest = taak?.vestiging === 'West';
  const hv = useMepHoeveelheid(taak?.vestiging);
  const eigenWeergave = hv.midsland && (isReceptEenheid(taak?.doel_eenheid) || isZwarteBakEenheid(taak?.doel_eenheid));
  const aantalStap = isWest ? 1 : mepAantalStap(taak?.doel_eenheid);

  useEffect(() => {
    if (taak) {
      setAantal(Number(taak.doel_aantal ?? 1));
      setTemperatuur('');
      setSticker(printen);
      setStickerType('bereid');
      setStickerNaam(taak.titel);
      setThtDagen(DEFAULT_THT.bereid);
      setStickerAantal(1);
    }
  }, [taak, printen]);

  const kiesType = (t: StickerType) => {
    setStickerType(t);
    setThtDagen(DEFAULT_THT[t]);
  };

  const bevestig = async () => {
    if (!taak) return;
    if (aantal <= 0) {
      toast.error(tx('Aantal moet groter dan 0 zijn'));
      return;
    }
    setBezig(true);
    let afrondingGelukt = false;
    try {
      const res: any = await onAfronden({
        taakId: taak.id,
        aantal,
        temperatuur: temperatuur === '' ? null : Number(temperatuur),
      });
      afrondingGelukt = true;
      toast.success(`${tx('Afgerond')} · ${tx('batch')} ${res?.batch_nummer ?? ''}`.trim());
    } catch (e: any) {
      toast.error(tx('Afronden mislukt') + ': ' + (e?.message ?? tx('onbekende fout')));
      setBezig(false);
      return;
    }

    if (printen && sticker) {
      const naam = stickerNaam.trim() || taak.titel;
      if (naam) {
        try {
          const vandaag = new Date();
          await printSticker.mutateAsync({
            type: stickerType,
            naam,
            datum1: fmtDatum(vandaag),
            datum2: stickerType === 'vrij' ? undefined : fmtDatum(addDays(vandaag, thtDagen)),
            tht_dagen: stickerType === 'vrij' ? null : thtDagen,
            aantal: stickerAantal,
            bron: 'mep',
          });
          toast.success(
            stickerAantal > 1
              ? tx('{{v0}} stickers in de wachtrij', { v0: stickerAantal })
              : tx('Sticker in de wachtrij — komt er niets uit, kijk dan bij de statusbalk'),
          );
        } catch (e: any) {
          toast.warning(
            tx('Taak afgerond, maar sticker kon niet worden geprint: {{v0}}', { v0: e?.message ?? tx('onbekende fout') }),
          );
        }
      } else {
        toast.warning(tx('Taak afgerond. Vul een productnaam in om een sticker te printen.'));
      }
    }

    onOpenChange(false);
    setBezig(false);
  };

  return (
    <Dialog open={!!taak} onOpenChange={(v) => !v && onOpenChange(false)}>
      <DialogContent className="max-w-[560px] p-4 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-1">
          <DialogTitle className="text-lg">{tx('{{v0}} afronden', { v0: taak?.titel })}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Aantal + temperatuur */}
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm">{eigenWeergave
                ? <>{tx('Hoeveel?')} <span className="font-semibold">{hv.formatteer(aantal, taak?.doel_eenheid)}</span></>
                : tx('Hoeveel {{v0}}?', { v0: taak?.doel_eenheid ?? 'stuks' })}</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 w-12 text-lg"
                  disabled={!isWest && aantal <= MEP_MIN_AANTAL}
                  onClick={() => setAantal((a) => isWest ? Math.max(1, a - 1) : rondMepAantal(a - aantalStap))}
                >
                  −
                </Button>
                <Input
                  className="h-12 text-center text-lg tabular-nums"
                  type="number"
                  step={isWest ? undefined : "any"}
                  min={isWest ? undefined : MEP_MIN_AANTAL}
                  inputMode="decimal"
                  value={aantal}
                  onChange={(e) => setAantal(Number(e.target.value))}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 w-12 text-lg"
                  onClick={() => setAantal((a) => isWest ? a + 1 : rondMepAantal(a + aantalStap))}
                >
                  +
                </Button>
                {!isWest && <Button
                  type="button"
                  variant={Math.abs(aantal - 0.5) < 0.001 ? 'default' : 'outline'}
                  className="h-12 min-w-[48px] text-base"
                  onClick={() => setAantal(0.5)}
                >
                  ½
                </Button>}
              </div>
            </div>

            <div className="space-y-1.5 w-[110px]">
              <Label className="text-sm">{tx('Kerntemp.')}</Label>
              <Input
                className="h-12 text-center"
                type="number"
                inputMode="decimal"
                placeholder="°C"
                value={temperatuur}
                onChange={(e) => setTemperatuur(e.target.value)}
              />
            </div>
          </div>

          {/* Sticker */}
          <div className={printen ? 'rounded-polar border border-border/60' : 'hidden'}>
            <div className="flex items-center justify-between px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-muted-foreground" />
                <span className="text-[15px] font-medium">{tx('Sticker printen')}</span>
              </div>
              <Switch checked={sticker} onCheckedChange={setSticker} />
            </div>

            {sticker && (
              <div className="space-y-3 border-t border-border/60 px-3 py-3">
                <div className="flex flex-wrap gap-2">
                  {TYPES.map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => kiesType(key)}
                      className={cn(
                        'inline-flex min-h-[40px] items-center gap-1.5 rounded-polar-md border px-3 text-[14px] transition-colors',
                        stickerType === key
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-input bg-card hover:bg-muted',
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {key === 'vrij' && taal !== 'nl' ? tx('Vrije sticker') : tx(label)}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-sm">{tx('Naam op sticker')}</Label>
                  <Input
                    className="h-11"
                    value={stickerNaam}
                    onChange={(e) => setStickerNaam(e.target.value)}
                    placeholder={tx('Productnaam')}
                  />
                </div>

                <div className="flex flex-wrap items-end gap-4">
                  {stickerType !== 'vrij' && (
                    <div className="space-y-1.5">
                      <Label className="text-sm">{tx('Houdbaar (dagen)')}</Label>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-10 w-10"
                          onClick={() => setThtDagen((d) => Math.max(1, d - 1))}
                        >
                          −
                        </Button>
                        <span className="w-9 text-center text-[16px] font-medium tabular-nums">
                          {thtDagen}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-10 w-10"
                          onClick={() => setThtDagen((d) => Math.min(30, d + 1))}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label className="text-sm">{tx('Aantal stickers')}</Label>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 w-10"
                        onClick={() => setStickerAantal((a) => Math.max(1, a - 1))}
                      >
                        −
                      </Button>
                      <span className="w-9 text-center text-[16px] font-medium tabular-nums">
                        {stickerAantal}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10 w-10"
                        onClick={() => setStickerAantal((a) => Math.min(20, a + 1))}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                </div>

                {stickerType !== 'vrij' && (
                  <p className="text-sm text-muted-foreground">
                    {tx('T.h.t.')} {format(addDays(new Date(), thtDagen), 'EEE dd-MM', { locale: datumLocale() })}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={bezig}>
            {tx('Annuleren')}
          </Button>
          <Button onClick={bevestig} disabled={bezig} className="min-h-[44px]">
            {bezig ? tx('Afronden…') : tx('Klaar')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
