import { useKeukenEenheid } from '@/hooks/useKeukenEenheid';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { datumLocale } from '@/i18n/datum';
import { KeukenBronTekst, useVasteHandeling } from './KeukenBronTekst';
import { Pencil, Check } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { MepTaak } from '@/hooks/useMepTaken';
import { useMepHandelingen } from '@/hooks/useMepPlanning';
import { MepDagKiezer } from '@/components/kitchen/MepDagKiezer';
import {
  MEP_EENHEDEN_MIDSLAND,
  isReceptEenheid,
  isZwarteBakEenheid,
  mepEenheidOpslaan,
  zelfdeMepEenheid,
} from '@/lib/mep-hoeveelheid';

const PRIO = [
  { waarde: 2, get label() { return tx('Normaal'); } },
  { waarde: 1, get label() { return tx('Belangrijk'); } },
];

interface Props {
  taak: MepTaak | null;
  opener?: HTMLElement | null;
  vestiging: string;
  medewerkers: { id: string; name: string }[];
  onOpenChange: (open: boolean) => void;
  onOpslaan: (taakId: string, patch: Partial<MepTaak>) => Promise<unknown>;
  onAfronden?: (taak: MepTaak) => void;
}

function Chip({
  actief,
  onClick,
  children,
  disabled,
}: {
  actief: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="outline"
      size="touch"
      aria-pressed={actief}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'rounded-polar-md border px-4 min-h-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
        actief
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
      )}
    >
      {children}
    </Button>
  );
}

export function MepTaakBewerken({
  taak,
  opener,
  vestiging,
  medewerkers,
  onOpenChange,
  onOpslaan,
  onAfronden,
}: Props) {
  useTaalVersie();
  const eenheidLabel = useKeukenEenheid();
  const isWest = vestiging === 'West';
  const hv = useMepHoeveelheid(vestiging);
  const { data: handelingen = [] } = useMepHandelingen(vestiging);
  const vasteHandeling = useVasteHandeling();
  const [titel, setTitel] = useState('');
  const [dag, setDag] = useState('');
  const [handeling, setHandeling] = useState<string | null>(null);
  const [persoon, setPersoon] = useState<string | null>(null);
  const [prioriteit, setPrioriteit] = useState(2);
  const [aantal, setAantal] = useState('');
  const [{ eenheid, zelfGetypt }, setEenheid] = useState({ eenheid: '', zelfGetypt: false });
  // Vertaal alleen het label van de keuze. Houd de bronwaarde en vrije invoer apart van de schermtaal.
  const eenheidTekst = hv.midsland && !zelfGetypt && (isReceptEenheid(eenheid) || isZwarteBakEenheid(eenheid))
    ? hv.naam(eenheid)
    : eenheid;
  const [deadline, setDeadline] = useState('');
  const [notitie, setNotitie] = useState('');
  const [bezig, setBezig] = useState(false);
  const [bewerken, setBewerken] = useState(false);
  const kopRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setBewerken(false);
    if (!taak) return;
    setTitel(taak.titel);
    setDag(taak.taak_datum);
    setHandeling(taak.handeling);
    setPersoon(taak.toegewezen_aan);
    setPrioriteit(taak.prioriteit === 1 ? 1 : 2);
    setAantal(taak.doel_aantal != null ? String(Number(taak.doel_aantal)) : '');
    setEenheid({ eenheid: taak.doel_eenheid ?? '', zelfGetypt: false });
    setDeadline(taak.deadline ? taak.deadline.slice(0, 5) : '');
    setNotitie(taak.notitie ?? '');
  }, [taak]);

  const teBewarenEenheid = () =>
    isWest ? eenheid.trim() || null : mepEenheidOpslaan(eenheid, taak?.doel_eenheid);

  const isGewijzigd = () => {
    if (!taak) return false;
    const getal = aantal.trim() === '' ? null : Number(aantal.replace(',', '.'));
    const huidigAantal = taak.doel_aantal != null ? Number(taak.doel_aantal) : null;
    return (
      titel.trim() !== taak.titel ||
      dag !== taak.taak_datum ||
      handeling !== taak.handeling ||
      persoon !== taak.toegewezen_aan ||
      prioriteit !== (taak.prioriteit === 1 ? 1 : 2) ||
      getal !== huidigAantal ||
      teBewarenEenheid() !== (taak.doel_eenheid ?? null) ||
      (deadline.trim() ? `${deadline}:00` : null) !== (taak.deadline ?? null) ||
      (notitie.trim() || null) !== (taak.notitie ?? null)
    );
  };

  const opslaan = async () => {
    if (!taak || bezig) return;
    if (!isGewijzigd()) {
      onOpenChange(false);
      return;
    }
    const getal = aantal.trim() === '' ? null : Number(aantal.replace(',', '.'));
    if (getal != null && (!Number.isFinite(getal) || getal < 0)) {
      toast.error(tx('Vul een geldig aantal in'));
      return;
    }
    if (titel.trim().length < 2) {
      toast.error(tx('Geef de taak een naam'));
      return;
    }
    setBezig(true);
    try {
      await onOpslaan(taak.id, {
        titel: titel.trim(),
        taak_datum: dag || taak.taak_datum,
        handeling,
        toegewezen_aan: persoon,
        prioriteit,
        doel_aantal: getal,
        doel_eenheid: teBewarenEenheid(),
        deadline: deadline.trim() ? `${deadline}:00` : null,
        notitie: notitie.trim() || null,
      });
      toast.success(
        dag && taak.taak_datum !== dag ? tx('Taak verplaatst naar een andere dag') : tx('Taak bijgewerkt'),
      );
      onOpenChange(false);
    } catch (e: any) {
      toast.error('Opslaan mislukt: ' + (e?.message ?? 'onbekende fout'));
    } finally {
      setBezig(false);
    }
  };

  // Only explicit Save writes; every dismissal discards the local draft.
  const handleOpenChange = (open: boolean) => {
    if (open) return;
    if (bezig) return;
    onOpenChange(false);
  };

  const bronTekst = (veld: string, bron: string) => taak ? (
    <KeukenBronTekst kind="taak" id={taak.id}
      versie={JSON.stringify([taak.titel, taak.handeling, taak.notitie, taak.recept_id, taak.updated_at])}
      veld={veld} bron={bron} info />
  ) : bron;

  return (
    <Dialog open={!!taak} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[650px] max-h-[90dvh] flex flex-col gap-3 overflow-hidden"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          // Safari touch clicks need not focus a button; retain the actual row target.
          openerRef.current = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
          kopRef.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          if (openerRef.current?.isConnected) {
            event.preventDefault();
            openerRef.current.focus({ preventScroll: true });
          }
        }}
      >
        <DialogHeader>
          <DialogTitle ref={kopRef} tabIndex={-1} className="text-left pr-8 break-words leading-snug">
            {bewerken ? taak?.titel : taak && bronTekst('titel', taak.titel)}
          </DialogTitle>
        </DialogHeader>

        {!bewerken && taak ? (
          <dl className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 content-start gap-4 pr-1">
            <div className="space-y-1">
              <dt className="text-sm text-muted-foreground">{tx('Op welke dag?')}</dt>
              <dd className="font-medium">{format(parseISO(taak.taak_datum), 'EEEE d MMMM yyyy', { locale: datumLocale() })}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-sm text-muted-foreground">{tx('Klaar voor')}</dt>
              <dd className="font-medium tabular-nums">{taak.deadline?.slice(0, 5) || '—'}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-sm text-muted-foreground">{tx('Wie doet het?')}</dt>
              <dd className="font-medium break-words">{medewerkers.find(m => m.id === taak.toegewezen_aan)?.name || (taak.toegewezen_aan ? tx('Onbekend') : tx('Niet toegewezen'))}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-sm text-muted-foreground">{tx('Prioriteit')}</dt>
              <dd className="font-medium">{taak.prioriteit === 1 ? tx('Belangrijk') : tx('Normaal')}</dd>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-sm text-muted-foreground">{tx('Wat moet ermee gebeuren?')}</dt>
              <dd className="font-medium break-words">{taak.handeling ? bronTekst('handeling', taak.handeling) : tx('Geen')}</dd>
            </div>
            {(taak.doel_aantal != null || taak.doel_eenheid) && <div className="space-y-1 sm:col-span-2">
              <dt className="text-sm text-muted-foreground">{tx('Hoeveelheid')}</dt>
              <dd className="font-medium tabular-nums">{hv.midsland
                ? hv.formatteer(taak.doel_aantal, taak.doel_eenheid) ?? `— ${hv.naam(taak.doel_eenheid)}`
                : <>{taak.doel_aantal != null ? Number(taak.doel_aantal) : '—'} {eenheidLabel(taak.doel_eenheid)}</>}</dd>
            </div>}
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-sm text-muted-foreground">{tx('Notitie')}</dt>
              <dd className="whitespace-pre-wrap break-words">{taak.notitie ? bronTekst('notitie', taak.notitie) : '—'}</dd>
            </div>
          </dl>
        ) : <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1">
          <div className="space-y-2">
            <Label htmlFor="mep-titel">{tx('Naam van de taak')}</Label>
            <Input
              id="mep-titel"
              className="h-12"
              value={titel}
              onChange={(e) => setTitel(e.target.value)}
            />
          </div>

          {taak && (
            <MepDagKiezer
              vestiging={vestiging}
              waarde={dag || taak.taak_datum}
              bekekenDatum={taak.taak_datum}
              disabled={bezig}
              onKies={setDag}
              label={tx('Op welke dag?')}
            />
          )}

          {handelingen.length > 0 && (
            <div className="space-y-2">
              <Label>{tx('Wat moet ermee gebeuren?')}</Label>
              <div className="flex flex-wrap gap-2">
                <Chip actief={!handeling} onClick={() => setHandeling(null)}>
                  {tx('Geen')}
                </Chip>
                {handelingen.map((h: { id: string; naam: string }) => (
                  <Chip
                    key={h.id}
                    actief={handeling === h.naam}
                    onClick={() => setHandeling(h.naam)}
                  >
                    {vasteHandeling(h.naam) ?? h.naam}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>{tx('Wie doet het?')}</Label>
            <div className="flex flex-wrap gap-2">
              <Chip actief={!persoon} onClick={() => setPersoon(null)}>
                {tx('Niemand')}
              </Chip>
              {medewerkers.map((m) => (
                <Chip key={m.id} actief={persoon === m.id} onClick={() => setPersoon(m.id)}>
                  {m.name}
                </Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{tx('Prioriteit')}</Label>
              <div className="flex flex-wrap gap-2">
                {PRIO.map((p) => (
                  <Chip
                    key={p.waarde}
                    actief={prioriteit === p.waarde}
                    onClick={() => setPrioriteit(p.waarde)}
                  >
                    {p.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mep-deadline">{tx('Klaar voor')}</Label>
              <Input
                id="mep-deadline"
                type="time"
                className="h-12"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="mep-aantal">{tx('Aantal')}</Label>
              <div className={isWest ? undefined : "flex items-center gap-2"}>
                <Input
                  id="mep-aantal"
                  inputMode="decimal"
                  className="h-12"
                  value={aantal}
                  onChange={(e) => setAantal(e.target.value)}
                  placeholder="1"
                />
                {!isWest && <Chip actief={Number(aantal.replace(',', '.')) === 0.5} onClick={() => setAantal('0.5')}>
                  ½
                </Chip>}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mep-eenheid">{tx('Eenheid')}</Label>
              <Input
                id="mep-eenheid"
                className="h-12"
                value={eenheidTekst}
                onChange={(e) => setEenheid({ eenheid: e.target.value, zelfGetypt: true })}
                placeholder={isWest ? "bak, kg, stuk…" : tx('GN 1/3, bak, kg, stuk…')}
              />
            </div>
          </div>

          {!isWest && <div className="flex flex-wrap gap-2">
            {MEP_EENHEDEN_MIDSLAND.map((e) => (
              <Chip
                key={e}
                actief={zelfdeMepEenheid(eenheid, e)}
                onClick={() => setEenheid({ eenheid: e, zelfGetypt: false })}
              >
                {hv.naam(e)}
              </Chip>
            ))}
          </div>}


          <div className="space-y-2">
            <Label htmlFor="mep-notitie">{tx('Notitie')}</Label>
            <Textarea
              id="mep-notitie"
              rows={2}
              value={notitie}
              onChange={(e) => setNotitie(e.target.value)}
              placeholder={tx('Bijzonderheden voor de keuken')}
            />
          </div>
        </div>}

        <DialogFooter className="shrink-0 gap-2 border-t border-border/60 pt-3 bg-background">
          <Button
            variant="outline"
            className="h-12"
            onClick={() => onOpenChange(false)}
            disabled={bezig}
          >
            {tx('Annuleren')}
          </Button>
          {bewerken ? <Button className="h-12 min-w-[120px]" onClick={opslaan} disabled={bezig}>
            {bezig ? tx('Opslaan…') : tx('Opslaan')}
          </Button> : <>
            <Button variant="outline" size="touch" onClick={() => setBewerken(true)}>
              <Pencil className="h-4 w-4" />{tx('Bewerken')}
            </Button>
            {taak && taak.status !== 'afgerond' && onAfronden && <Button size="touch" onClick={() => { onOpenChange(false); onAfronden(taak); }}>
              <Check className="h-4 w-4" />{tx('Afronden')}
            </Button>}
          </>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
