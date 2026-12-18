import { useKeukenEenheid } from '@/hooks/useKeukenEenheid';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { KeukenBronTekst, useVasteHandeling } from '@/components/kitchen/KeukenBronTekst';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Clock, Zap, Plus, Check, X, Minus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  MEP_BASISEENHEDEN,
  MEP_EENHEDEN_MIDSLAND,
  MEP_MIN_AANTAL,
  formatMepAantal,
  isReceptEenheid,
  mepAantalStap,
  mepEenheidOpslaan,
  zelfdeMepEenheid,
  rondMepAantal,
  splitsAantalUitTitel,
} from '@/lib/mep-hoeveelheid';
import { useMepHandelingen } from '@/hooks/useMepPlanning';
import { supabase } from '@/integrations/supabase/client';
import { naarVolgendeDag } from '@/lib/mep-avondgrens';
import { MepDagKiezer } from '@/components/kitchen/MepDagKiezer';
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
  const { data: handelingen = [] } = useMepHandelingen(vestiging);
  const vasteHandeling = useVasteHandeling();
  const isWest = vestiging === 'West';
  const hv = useMepHoeveelheid(vestiging);
  const keukenScope = isMidslandKeuken(vestiging, useTakenApparaat());
  const { t } = useTranslation(undefined, { lng: isWest ? 'nl' : undefined });
  const [zoek, setZoek] = useState('');
  const [bezig, setBezig] = useState(false);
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
    setZoek('');
    setNetToegevoegd(taak && onBijwerken ? taak : null);
  };

  const voegToe = async (input: MepTaakInput, label: string) => {
    if (bezig) return;
    setBezig(true);
    try {
      const n = new Date();
      const vandaag = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
      let naMorgen = false;
      if (naarVolgendeDag(input.taak_datum, vandaag, n)) {
        const { data } = await supabase.rpc('mep_volgende_open_dag', { _vestiging: vestiging, _vanaf: vandaag });
        if (data) { input = { ...input, taak_datum: data as string }; naMorgen = true; }
      }
      const taak = (await onToevoegen(input)) as MepTaak;
      if (!taak?.id) throw new Error('De taak is niet opgeslagen');
      toast.success(naMorgen ? tx('{{v0}} staat op de MEP voor de volgende open dag', { v0: label }) : tx('{{v0}} toegevoegd', { v0: label }));
      naToevoegen(taak);
    } catch (e: any) {
      toast.error('Toevoegen mislukt: ' + (e?.message ?? 'onbekende fout'));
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
    await voegToe(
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
    if (aangepast) {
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

  const patchNieuweTaak = async (patch: Partial<MepTaak>, melding: string) => {
    if (!netToegevoegd || !onBijwerken || bezig) return;
    setBezig(true);
    try {
      await onBijwerken(netToegevoegd.id, patch);
      setNetToegevoegd({ ...netToegevoegd, ...patch });
      toast.success(melding);
    } catch (e: any) {
      toast.error('Opslaan mislukt: ' + (e?.message ?? 'onbekende fout'));
    } finally {
      setBezig(false);
    }
  };

  const huidigAantal = Number(netToegevoegd?.doel_aantal ?? 1) || 1;
  const huidigeEenheid = netToegevoegd?.doel_eenheid ?? 'stuks';
  const aantalStap = isWest ? 1 : mepAantalStap(huidigeEenheid);
  const minimum = isWest ? 1 : MEP_MIN_AANTAL;

  /** Eigen eenheid van het recept (bijvoorbeeld "bak") houden we erbij. */
  const eenheidOpties = useMemo(() => {
    const eigen = netToegevoegd?.doel_eenheid;
    const lijst: string[] = [...(isWest ? MEP_BASISEENHEDEN : MEP_EENHEDEN_MIDSLAND)];
    // Midsland: 'batch' en 'Recept' zijn dezelfde knop "recept", dus geen dubbele knop.
    const staatErIn = isWest ? lijst.includes(eigen ?? '') : lijst.some((e) => zelfdeMepEenheid(e, eigen));
    return eigen && !staatErIn ? [eigen, ...lijst] : lijst;
  }, [netToegevoegd?.doel_eenheid, isWest]);

  /** Aantal/eenheid direct opslaan — zonder toast, anders tikt het scherm vol. */
  const patchStil = async (patch: Partial<MepTaak>) => {
    if (!netToegevoegd || !onBijwerken) return;
    const vorige = netToegevoegd;
    setNetToegevoegd({ ...vorige, ...patch });
    try {
      await onBijwerken(vorige.id, patch);
    } catch (e: any) {
      setNetToegevoegd(vorige);
      toast.error('Opslaan mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  const zetAantal = (waarde: number) =>
    patchStil({ doel_aantal: isWest ? Math.max(1, waarde) : rondMepAantal(waarde), doel_eenheid: huidigeEenheid });

  const zetEenheid = (eenheid: string) =>
    patchStil({
      // Midsland: zelfde keuze houdt de bestaande bronwaarde; nieuw "recept" wordt de bestaande batch-waarde.
      doel_eenheid: isWest ? eenheid : mepEenheidOpslaan(eenheid, huidigeEenheid) ?? eenheid,
      doel_aantal: huidigAantal,
    });

  /** Taak naar een andere dag zetten; de bevestigingsbalk blijft staan. */
  const verplaatsNieuweTaak = (dag: string) => patchStil({ taak_datum: dag });

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="h-12 pl-9 text-[15px]"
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
              disabled={bezig}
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
              disabled={bezig}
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

      {netToegevoegd && (
        <div className="rounded-polar border border-primary/30 bg-primary/5 p-3 space-y-3">
          <div className="flex items-center gap-2 text-[15px]">
            <Check className="w-5 h-5 text-primary shrink-0" />
            <span className="font-medium truncate">{<KeukenBronTekst kind="taak" id={netToegevoegd.id} versie={JSON.stringify([netToegevoegd.titel,netToegevoegd.handeling])} veld="titel" bron={netToegevoegd.titel}/>}</span>
            {netToegevoegd.handeling && (
              <Badge variant="secondary" className="font-normal shrink-0">
                {vasteHandeling(netToegevoegd.handeling) ?? netToegevoegd.handeling}
              </Badge>
            )}
            <span className="text-muted-foreground shrink-0 hidden sm:inline">{tx('toegevoegd')}</span>
            <button
              type="button"
              disabled={bezig}
              onClick={() => patchStil({ prioriteit: netToegevoegd.prioriteit === 1 ? 2 : 1 })}
              aria-pressed={netToegevoegd.prioriteit === 1}
              className={cn(
                'ml-auto shrink-0 rounded-polar-md border px-3 min-h-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
                netToegevoegd.prioriteit === 1
                  ? 'border-destructive bg-destructive/10 text-destructive'
                  : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
              )}
            >
              {tx('! Belangrijk')}
            </button>
            <Button
              size="icon"
              variant="ghost"
              className="h-11 w-11 shrink-0"
              onClick={() => setNetToegevoegd(null)}
              aria-label={tx('Klaar')}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {medewerkers.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {tx('Wie doet het?')}
              </p>
              <div className="flex flex-wrap gap-2">
                {medewerkers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={bezig}
                    onClick={() =>
                      patchNieuweTaak(
                        {
                          toegewezen_aan:
                            netToegevoegd.toegewezen_aan === m.id ? null : m.id,
                        },
                        `${netToegevoegd.titel} → ${m.name}`,
                      )
                    }
                    className={cn(
                      'rounded-polar-md border px-4 min-h-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
                      netToegevoegd.toegewezen_aan === m.id
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
                    )}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {handelingen.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {tx('Wat moet ermee gebeuren?')}
              </p>
              <div className="flex flex-wrap gap-2">
                {handelingen.map((h: { id: string; naam: string }) => (
                  <button
                    key={h.id}
                    type="button"
                    disabled={bezig}
                    onClick={() =>
                      patchNieuweTaak(
                        { handeling: netToegevoegd.handeling === h.naam ? null : h.naam },
                        `${netToegevoegd.titel} · ${vasteHandeling(h.naam) ?? h.naam}`,
                      )
                    }
                    className={cn(
                      'rounded-polar-md border px-4 min-h-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
                      netToegevoegd.handeling === h.naam
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
                    )}
                  >
                    <KeukenBronTekst kind="handeling" id={h.id} versie={h.naam} veld="naam" bron={h.naam} />
                  </button>
                ))}
              </div>
            </div>
          )}


          <MepDagKiezer
            vestiging={vestiging}
            waarde={netToegevoegd.taak_datum}
            bekekenDatum={datum}
            disabled={bezig}
            onKies={(dag) => verplaatsNieuweTaak(dag)}
          />

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {tx('Hoeveel?')}
              {hv.midsland && <span className="ml-2 normal-case tracking-normal text-foreground" data-testid="mep-hoeveel-samenvatting">{hv.formatteer(huidigAantal, huidigeEenheid)}</span>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-polar-md border border-border/60 bg-card">
                <button
                  type="button"
                  disabled={bezig || huidigAantal <= minimum}
                  onClick={() => zetAantal(huidigAantal - aantalStap)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-polar-md text-foreground hover:bg-primary/5 active:bg-primary/10 disabled:opacity-40"
                  aria-label={isWest ? "Eén minder" : tx('Minder')}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="min-w-[2.5rem] text-center text-[15px] font-semibold tabular-nums">
                  {isWest ? huidigAantal : formatMepAantal(huidigAantal)}
                </span>
                <button
                  type="button"
                  disabled={bezig}
                  onClick={() => zetAantal(huidigAantal + aantalStap)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-polar-md text-foreground hover:bg-primary/5 active:bg-primary/10 disabled:opacity-50"
                  aria-label={isWest ? "Eén meer" : tx('Meer')}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {!isWest && <button
                type="button"
                disabled={bezig}
                onClick={() => zetAantal(0.5)}
                className={cn(
                  'rounded-polar-md border px-3 min-h-[44px] min-w-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
                  Math.abs(huidigAantal - 0.5) < 0.001
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
                )}
                aria-label={tx('Halve bak')}
              >
                ½
              </button>}
              {eenheidOpties.map((e) => (
                <button
                  key={e}
                  type="button"
                  disabled={bezig}
                  onClick={() => zetEenheid(e)}
                  className={cn(
                    'rounded-polar-md border px-3 min-h-[44px] text-[14px] font-medium transition-colors disabled:opacity-50',
                    (isWest ? (netToegevoegd.doel_eenheid ?? 'stuks') === e : zelfdeMepEenheid(netToegevoegd.doel_eenheid ?? 'stuks', e))
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border/60 bg-card hover:bg-primary/5 active:bg-primary/10',
                  )}
                  aria-pressed={isWest ? undefined : zelfdeMepEenheid(netToegevoegd.doel_eenheid ?? 'stuks', e)}
                >
                  {isWest ? e : hv.naam(e)}
                </button>
              ))}
            </div>
          </div>


          <Button className="h-12 w-full" onClick={() => setNetToegevoegd(null)}>
            {tx('Klaar')}
          </Button>

        </div>
      )}

      {favorieten.length > 0 && !zoek.trim() && (
        <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5">
          {favorieten.map((f) => (
            <button
              key={f.sleutel}
              type="button"
              disabled={bezig}
              onClick={() => snelToevoegen(f)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-polar-md border border-border/60 bg-card px-3 min-h-[44px] text-[14px] font-medium hover:bg-primary/5 active:bg-primary/10 transition-colors disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 shrink-0 text-primary/70" />
              <span className="whitespace-nowrap">{keukenScope && f.bron_id && f.bron_titel ? <KeukenBronTekst kind="taak" id={f.bron_id} versie={JSON.stringify([f.bron_titel,f.handeling])} veld="titel" bron={f.bron_titel}/> : f.titel}</span>
              {f.handeling && (
                <span className="whitespace-nowrap text-muted-foreground">· {keukenScope && f.bron_id ? <KeukenBronTekst kind="taak" id={f.bron_id} versie={JSON.stringify([f.bron_titel,f.handeling])} veld="handeling" bron={f.handeling}/> : f.handeling}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
