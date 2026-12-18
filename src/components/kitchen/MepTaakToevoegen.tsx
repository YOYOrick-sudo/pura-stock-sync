import { useKeukenEenheid } from '@/hooks/useKeukenEenheid';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { KeukenBronTekst } from '@/components/kitchen/KeukenBronTekst';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useTranslation } from 'react-i18next';
import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Clock, Plus, Check } from 'lucide-react';
import { toast } from 'sonner';
import { MepSnelkeuzes } from './MepSnelkeuzes';
import { MepTaakKeuzes, type Keuzes } from './MepTaakKeuzes';
import {
  isReceptEenheid,
  splitsAantalUitTitel,
} from '@/lib/mep-hoeveelheid';
import { supabase } from '@/integrations/supabase/client';
import { mepDatumAmsterdam, naarVolgendeDag } from '@/lib/mep-avondgrens';
import {
  MepFavoriet,
  MepReceptOptie,
  MepTaak,
  MepTaakInput,
  useMepFavorieten,
  useMepRecepten,
} from '@/hooks/useMepTaken';

interface Props {
  vestiging: string;
  datum: string;
  medewerkers: { id: string; name: string }[];
  onToevoegen: (input: MepTaakInput) => Promise<unknown>;
  /** Optioneel: taak bijwerken ná toevoegen (handeling / persoon). */
  onBijwerken?: (taakId: string, patch: Partial<MepTaak>) => Promise<unknown>;
  /** Optioneel: iets naast het zoekveld (bv. weergave-tabs). */
  rechts?: React.ReactNode;
}

export function MepTaakToevoegen({
  vestiging,
  datum,
  medewerkers,
  onToevoegen,
  onBijwerken,
  rechts,
}: Props) {
  useTaalVersie();
  const eenheidLabel = useKeukenEenheid();
  const { data: opties = [] } = useMepRecepten(vestiging);
  const { data: favorieten = [] } = useMepFavorieten(vestiging);
  const isWest = vestiging === 'West';
  const hv = useMepHoeveelheid(vestiging);
  const keukenScope = isMidslandKeuken(vestiging, useTakenApparaat());
  const { t } = useTranslation(undefined, { lng: isWest ? 'nl' : undefined });
  const zoekveld = useRef<HTMLInputElement>(null);
  const [zoek, setZoek] = useState('');
  const [bezig, setBezig] = useState(false);
  const [opslaan, setOpslaan] = useState(false);
  const wacht = useRef<Partial<Keuzes> | null>(null);
  const schrijft = useRef(false);
  const sluitenNaOpslag = useRef(false);
  const [netToegevoegd, setNetToegevoegd] = useState<MepTaak | null>(null);

  const gefilterd = useMemo(() => {
    const q = zoek.trim().toLowerCase();
    if (q.length < 2) return [];
    return opties.filter((o) => o.recept_naam.toLowerCase().includes(q)).slice(0, 8);
  }, [opties, zoek]);

  const exacteMatch = useMemo(() => {
    const q = zoek.trim().toLowerCase();
    return q.length >= 2 && opties.some((o) => o.recept_naam.toLowerCase() === q);
  }, [opties, zoek]);

  const toonNieuw = zoek.trim().length >= 2 && !exacteMatch;

  // Aantallen horen in het vakje "Hoeveel", niet in de naam.
  const ontleed = useMemo(() => splitsAantalUitTitel(zoek, { midsland: hv.midsland }), [zoek, hv.midsland]);

  const naToevoegen = (taak: MepTaak | null) => {
    zoekveld.current?.blur();
    setZoek('');
    setNetToegevoegd(taak && onBijwerken ? taak : null);
  };

  const voegToe = async (input: MepTaakInput, label: string) => {
    if (bezig || schrijft.current) return false;
    setBezig(true);
    try {
      const n = new Date();
      const vandaag = keukenScope ? mepDatumAmsterdam(n) : `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
      if (naarVolgendeDag(input.taak_datum, vandaag, n)) {
        const { data, error } = await supabase.rpc('mep_volgende_open_dag', { _vestiging: vestiging, _vanaf: vandaag });
        if (keukenScope && (error || !data || data <= vandaag)) {
          toast.error(t('mep.openDagFout'));
          return;
        }
        if (data) input = { ...input, taak_datum: data as string };
      }
      const taak = (await onToevoegen(input)) as MepTaak;
      if (!taak?.id) throw new Error('De taak is niet opgeslagen');
      if (!onBijwerken) toast.success(tx('{{v0}} toegevoegd', { v0: label }));
      naToevoegen(taak);
      return true;
    } catch {
      toast.error(t('mep.toevoegenFout'));
      return false;
    } finally {
      setBezig(false);
    }
  };

  const voegReceptToe = (o: MepReceptOptie) =>
    voegToe(
      {
        vestiging,
        taak_datum: datum,
        titel: o.heeft_methode ? `${o.recept_naam} · ${o.type}` : o.recept_naam,
        categorie: o.categorie || 'Algemeen',
        recept_id: o.recept_id,
        methode_id: o.methode_id,
        doel_aantal: 1,
        doel_eenheid: o.visuele_eenheid,
        prioriteit: 2,
      },
      o.recept_naam,
    );

  const voegVrijToe = async () => {
    const { titel, aantal, eenheid, aangepast } = ontleed;
    if (titel.length < 2) return;
    const gelukt = await voegToe(
      {
        vestiging,
        taak_datum: datum,
        titel,
        categorie: 'Algemeen',
        prioriteit: 2,
        doel_aantal: aantal ?? 1,
        doel_eenheid: eenheid ?? 'stuks',
      },
      titel,
    );
    if (gelukt && aangepast) {
      toast.info(
        hv.midsland
          ? tx('Aantal apart gezet: {{v0}} {{v1}}', { v0: hv.formatteer(aantal, eenheid), v1: '' }).trim()
          : tx('Aantal apart gezet: {{v0}} {{v1}}', { v0: aantal, v1: eenheid }),
      );
    }
  };

  const snelToevoegen = (f: MepFavoriet) =>
    voegToe(
      {
        vestiging,
        taak_datum: datum,
        titel: f.titel,
        categorie: f.categorie,
        recept_id: f.recept_id,
        methode_id: f.methode_id,
        handeling: f.handeling,
        doel_aantal: f.doel_aantal,
        doel_eenheid: f.doel_eenheid,
        prioriteit: 2,
      },
      f.titel,
    );

  // Reageer direct op tikken. Tijdens een lopende opslag combineren we volgende
  // keuzes, zodat een traag antwoord een nieuwere hoeveelheid niet overschrijft.
  const pasAan = async (wijziging: Partial<Keuzes>) => {
    if (!netToegevoegd || !onBijwerken || bezig) return;
    setNetToegevoegd(taak => taak && { ...taak, ...wijziging });
    wacht.current = { ...wacht.current, ...wijziging };
    if (schrijft.current) return;
    schrijft.current = true;
    setOpslaan(true);
    let bewaard = netToegevoegd;
    try {
      while (wacht.current) {
        const patch = wacht.current;
        wacht.current = null;
        const rij = await onBijwerken(bewaard.id, patch) as MepTaak;
        bewaard = rij?.id === bewaard.id ? rij : { ...bewaard, ...patch };
      }
      setNetToegevoegd(sluitenNaOpslag.current ? null : bewaard);
    } catch {
      wacht.current = null;
      setNetToegevoegd(bewaard);
      toast.error(t('mep.opslaanFout'));
    } finally {
      schrijft.current = false;
      sluitenNaOpslag.current = false;
      setOpslaan(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          ref={zoekveld}
          readOnly={bezig}
          className="h-12 pl-9 text-base"
          placeholder={t('mep.toevoegen')}
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (gefilterd.length > 0) voegReceptToe(gefilterd[0]);
              else voegVrijToe();
            }
          }}
          autoComplete="off"
        />
      </div>
      {rechts && <div className="shrink-0">{rechts}</div>}
      </div>

      {toonNieuw && ontleed.aangepast && (
        <p className="text-sm text-muted-foreground">
          {tx('Wordt opgeslagen als')} <span className="font-medium text-foreground">{ontleed.titel}</span> ·{' '}
          {hv.midsland ? hv.formatteer(ontleed.aantal, ontleed.eenheid) : <>{ontleed.aantal} {ontleed.eenheid}</>}
        </p>
      )}
      {toonNieuw && !ontleed.aangepast && ontleed.losGetal && (
        <p className="text-sm text-muted-foreground">{tx('Zet het aantal bij Hoeveel — niet in de naam.')}</p>
      )}


      {(gefilterd.length > 0 || toonNieuw) && (
        <div className="max-h-72 overflow-y-auto rounded-polar border border-border/60 divide-y divide-border/60">
          {gefilterd.map((o) => (
            <button
              key={o.methode_id ?? `recept:${o.recept_id}`}
              type="button"
              disabled={bezig || opslaan}
              onClick={() => voegReceptToe(o)}
              className="w-full text-left px-4 py-3 min-h-[56px] transition-colors hover:bg-primary/5 active:bg-primary/10 disabled:opacity-50"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[15px] font-medium"><KeukenBronTekst kind="receptoptie" id={o.recept_id} versie={o.recept_naam + o.type} veld="recipe.name" bron={o.recept_naam} /></span>
                <Badge variant="secondary" className="font-normal shrink-0">
                  {o.methode_id ? <KeukenBronTekst kind="receptoptie" id={o.recept_id} versie={o.recept_naam + o.type} veld={`method.${o.methode_id}.type`} bron={o.type} /> : tx('recept')}
                </Badge>
              </div>
              {o.heeft_methode && (
                <div className="mt-0.5 flex items-center gap-3 text-sm text-muted-foreground">
                  <span>
                    {hv.midsland
                      ? isReceptEenheid(o.visuele_eenheid) && isReceptEenheid(o.output_eenheid) && Number(o.output_hoeveelheid) === 1
                        ? hv.formatteer(1, o.visuele_eenheid)
                        : <>{hv.formatteer(1, o.visuele_eenheid)} = {hv.formatteer(o.output_hoeveelheid, o.output_eenheid)}</>
                      : <>1 {eenheidLabel(o.visuele_eenheid)} = {o.output_hoeveelheid} {eenheidLabel(o.output_eenheid)}</>}
                  </span>
                  {o.standaard_duur != null && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />{tx('~{{v0}} min', { v0: o.standaard_duur })}
                    </span>
                  )}
                </div>
              )}
            </button>
          ))}
          {toonNieuw && (
            <button
              type="button"
              disabled={bezig || opslaan}
              onClick={voegVrijToe}
              className="w-full text-left px-4 py-3 min-h-[56px] flex items-center gap-2 transition-colors hover:bg-primary/5 active:bg-primary/10 disabled:opacity-50"
            >
              <Plus className="w-4 h-4 text-primary shrink-0" />
              <span className="text-[15px] font-medium truncate">{tx('Nieuw: “{{v0}}”', { v0: zoek.trim() })}</span>
              <Badge variant="outline" className="ml-auto font-normal shrink-0">
                {tx('vrije taak')}
              </Badge>
            </button>
          )}
        </div>
      )}

      {favorieten.length > 0 && !zoek.trim() && (
        <MepSnelkeuzes key={vestiging} favorieten={favorieten} keuken={keukenScope} west={isWest}
          disabled={bezig || opslaan} vast={bezig || !!netToegevoegd} onKies={snelToevoegen} />
      )}

      {netToegevoegd && !zoek.trim() && (
        <div className="space-y-3 rounded-polar border border-primary/30 bg-primary/5 p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <Check aria-hidden className="h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]" role="status">
              <KeukenBronTekst kind="taak" id={netToegevoegd.id}
                versie={JSON.stringify([netToegevoegd.titel, netToegevoegd.handeling, netToegevoegd.notitie, netToegevoegd.recept_id, netToegevoegd.updated_at])}
                veld="titel" bron={netToegevoegd.titel} />
              <span className="ml-2 text-sm font-normal text-muted-foreground">{opslaan ? tx('Opslaan…') : tx('toegevoegd')}</span>
            </div>
            <Button type="button" size="touch" disabled={bezig} onClick={() => {
              // Tik op Klaar kan zelf de opslag starten als het getal nog focus had.
              if (schrijft.current) sluitenNaOpslag.current = true;
              else setNetToegevoegd(null);
            }}>
              {tx('Klaar')}
            </Button>
          </div>
          <MepTaakKeuzes key={netToegevoegd.id} vestiging={vestiging} medewerkers={medewerkers} waarde={netToegevoegd}
            onKies={pasAan} disabled={bezig} />
        </div>
      )}
    </div>
  );
}
