import { useTranslation } from 'react-i18next';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeukenBronTekst } from './KeukenBronTekst';
import { MepTaakKeuzes, type Keuzes } from './MepTaakKeuzes';
import { Pencil, Check, Clock, StickyNote } from 'lucide-react';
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
import { MepTaak } from '@/hooks/useMepTaken';
import {
  isReceptEenheid,
  isZwarteBakEenheid,
  mepEenheidOpslaan,
} from '@/lib/mep-hoeveelheid';

interface Props {
  taak: MepTaak | null;
  recept?: ReactNode;
  opener?: HTMLElement | null;
  vestiging: string;
  medewerkers: { id: string; name: string }[];
  onOpenChange: (open: boolean) => void;
  onOpslaan: (taakId: string, patch: Partial<MepTaak>) => Promise<unknown>;
  onAfronden?: (taak: MepTaak) => void;
}

export function MepTaakBewerken({
  taak,
  recept,
  opener,
  vestiging,
  medewerkers,
  onOpenChange,
  onOpslaan,
  onAfronden,
}: Props) {
  useTaalVersie();
  const { t } = useTranslation(undefined, { lng: vestiging === 'West' ? 'nl' : undefined });
  const isWest = vestiging === 'West';
  const hv = useMepHoeveelheid(vestiging);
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
  const [uitgebreid, setUitgebreid] = useState(false);
  const [aangepast, setAangepast] = useState(false);
  const kopRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setUitgebreid(false);
    setAangepast(false);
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

  const getal = aantal.trim() === '' ? null : Number(aantal.replace(',', '.'));
  const kies = (patch: Partial<Keuzes>) => {
    setAangepast(true);
    if (patch.doel_aantal !== undefined) setAantal(patch.doel_aantal == null ? '' : String(patch.doel_aantal));
    if (patch.doel_eenheid !== undefined) setEenheid({ eenheid: patch.doel_eenheid ?? '', zelfGetypt: false });
    if (patch.handeling !== undefined) setHandeling(patch.handeling);
    if (patch.prioriteit !== undefined) setPrioriteit(patch.prioriteit);
    if (patch.toegewezen_aan !== undefined) setPersoon(patch.toegewezen_aan);
    if (patch.taak_datum) setDag(patch.taak_datum);
  };
  // Alleen echt gewijzigde velden versturen. Een collega kan intussen een ander veld bijwerken.
  const patch: Partial<MepTaak> = {};
  if (taak) {
    if (titel.trim() !== taak.titel.trim()) patch.titel = titel.trim();
    if (dag && dag !== taak.taak_datum) patch.taak_datum = dag;
    if (handeling !== taak.handeling) patch.handeling = handeling;
    if (persoon !== taak.toegewezen_aan) patch.toegewezen_aan = persoon;
    if (prioriteit !== (taak.prioriteit === 1 ? 1 : 2)) patch.prioriteit = prioriteit;
    if (getal !== (taak.doel_aantal == null ? null : Number(taak.doel_aantal))) patch.doel_aantal = getal;
    if (eenheid !== (taak.doel_eenheid ?? '') && teBewarenEenheid() !== taak.doel_eenheid) patch.doel_eenheid = teBewarenEenheid();
    if (deadline !== (taak.deadline?.slice(0, 5) ?? '')) patch.deadline = deadline ? deadline + ':00' : null;
    if (notitie.trim() !== (taak.notitie ?? '').trim()) patch.notitie = notitie.trim() || null;
  }
  const gewijzigd = Object.keys(patch).length > 0;
  const opslaan = async () => {
    if (!taak || bezig) return;
    if (!gewijzigd) {
      onOpenChange(false);
      return;
    }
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
      await onOpslaan(taak.id, patch);
      toast.success(
        dag && taak.taak_datum !== dag ? tx('Taak verplaatst naar een andere dag') : tx('Taak bijgewerkt'),
      );
      onOpenChange(false);
    } catch {
      toast.error(t('mep.opslaanFout'));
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
      <DialogContent className="max-w-[860px] max-h-[92dvh] flex flex-col gap-3 overflow-hidden"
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
        <DialogHeader className={recept ? 'shrink-0 flex-row items-center gap-1 space-y-0 pr-10' : 'shrink-0'}>
          <DialogTitle ref={kopRef} tabIndex={-1} className={`max-h-[18dvh] overflow-y-auto text-left text-xl leading-snug [overflow-wrap:anywhere] ${recept ? 'min-w-0 flex-1' : 'pr-10'}`}>
            {uitgebreid ? taak?.titel : taak && bronTekst('titel', taak.titel)}
          </DialogTitle>
          {recept}
        </DialogHeader>
        {taak && <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-1 pb-1">
          <MepTaakKeuzes
            vestiging={vestiging}
            medewerkers={medewerkers}
            waarde={{ taak_datum: dag || taak.taak_datum, doel_aantal: getal, doel_eenheid: eenheid,
              prioriteit, toegewezen_aan: persoon, handeling }}
            onKies={kies}
            disabled={bezig}
            invoer={{ tekst: aantal, wijzig: tekst => { setAantal(tekst); setAangepast(true); } }}
            handelingInfo={handeling && handeling === taak.handeling && (
              <span className="inline-flex items-center gap-1 font-medium text-foreground">{bronTekst('handeling', handeling)}</span>
            )}
          />
          {!uitgebreid ? (
            <div className="flex items-start gap-3 border-t border-border/60 pt-3">
              <div className="min-w-0 flex-1">
                <Button type="button" variant="ghost" size="touch" className="gap-1.5 px-1 text-muted-foreground" onClick={() => setUitgebreid(true)}>
                  <StickyNote />{tx('Notitie')}<Pencil />
                </Button>
                {taak.notitie && <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{bronTekst('notitie', taak.notitie)}</div>}
              </div>
              {taak.deadline && <div className="flex shrink-0 items-center gap-1.5 text-sm tabular-nums">
                <Clock className="h-4 w-4" />{tx('Klaar voor')} {taak.deadline.slice(0, 5)}
              </div>}
            </div>
          ) : (
            <fieldset disabled={bezig} className="grid min-w-0 grid-cols-2 gap-3 border-t border-border/60 pt-3 sm:grid-cols-4">
              <div className="col-span-2 space-y-1">
                <Label htmlFor="mep-titel">{tx('Naam van de taak')}</Label>
                <Input id="mep-titel" className="h-11 text-base" value={titel} onChange={e => setTitel(e.target.value)} />
              </div>
              <div className="col-span-2 min-w-0 space-y-1">
                <Label htmlFor="mep-eenheid">{tx('Eenheid')}</Label>
                <Input id="mep-eenheid" className="h-11 text-base" value={eenheidTekst}
                  onChange={e => setEenheid({ eenheid: e.target.value, zelfGetypt: true })}
                  placeholder={isWest ? 'bak, kg, stuk…' : tx('GN 1/3, bak, kg, stuk…')} />
              </div>
              <div className="col-span-2 space-y-1 sm:col-span-3">
                <Label htmlFor="mep-notitie">{tx('Notitie')}</Label>
                <Textarea id="mep-notitie" rows={2} className="min-h-14 text-base" value={notitie}
                  onChange={e => setNotitie(e.target.value)} placeholder={tx('Bijzonderheden voor de keuken')} />
              </div>
              <div className="col-span-2 min-w-0 space-y-1 sm:col-span-1">
                <Label htmlFor="mep-deadline">{tx('Klaar voor')}</Label>
                <Input id="mep-deadline" type="time" className="h-11 text-base" value={deadline} onChange={e => setDeadline(e.target.value)} />
              </div>
            </fieldset>
          )}
        </div>}
        <DialogFooter className="shrink-0 flex-row flex-wrap justify-end gap-2 border-t border-border/60 pt-3 sm:space-x-0">
          <Button size="touch" variant="ghost" className="mr-auto px-2" onClick={() => onOpenChange(false)} disabled={bezig}>
            {tx('Annuleren')}
          </Button>
          {!uitgebreid && <Button variant="outline" size="touch" className="gap-1 px-2 sm:px-4" onClick={() => setUitgebreid(true)}>
            <Pencil className="hidden sm:block" />{tx('Bewerken')}
          </Button>}
          {gewijzigd || aangepast || uitgebreid ? (
            <Button size="touch" className="gap-1 px-3 sm:px-5" onClick={opslaan} disabled={bezig}>
              <Check className="hidden sm:block" />{bezig ? tx('Opslaan…') : tx('Opslaan')}
            </Button>
          ) : taak && taak.status !== 'afgerond' && onAfronden && (
            <Button size="touch" className="gap-1 px-3 sm:px-5" onClick={() => { onOpenChange(false); onAfronden(taak); }}>
              <Check className="hidden sm:block" />{tx('Afronden')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
