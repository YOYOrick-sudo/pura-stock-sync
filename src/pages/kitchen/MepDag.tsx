import { useKeukenEenheid } from '@/hooks/useKeukenEenheid';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { KeukenBronTekst } from '@/components/kitchen/KeukenBronTekst';
import { KeukenReceptInMep } from '@/components/kitchen/KeukenReceptInMep';
import { useKeukenVertaling } from '@/hooks/useKeukenVertaling';
import { KeukenVertalingInfo } from '@/components/kitchen/KeukenVertalingInfo';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useIsMobile } from '@/hooks/use-mobile';
import { segmentTabsKlasse } from '@/components/pura/patronen';
import { RijMenu } from '@/components/pura/lijst';
import { EmptyState } from '@/components/kitchen/EmptyState';
import { MepAdvies } from '@/components/kitchen/MepAdvies';
import { MepTaakToevoegen } from '@/components/kitchen/MepTaakToevoegen';
import { MepAfrondDialog } from '@/components/kitchen/MepAfrondDialog';
import { MepTaakBewerken } from '@/components/kitchen/MepTaakBewerken';
import {
  Plus,
  Check,
  Undo2,
  Trash2,
  User,
  Clock,
  StickyNote,
  MoreVertical,
  Settings,
  ChevronLeft,
  ChevronRight,
  Tag,
  CalendarDays,
  ChevronDown,
  AlertTriangle,
  ArrowRight,
  Info,
  GripVertical,
} from 'lucide-react';
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { nl } from 'date-fns/locale';
import { datumLocale } from '@/i18n/datum';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { mepDatumAmsterdam, naarVolgendeDag } from '@/lib/mep-avondgrens';
import { useMepKlok } from '@/hooks/useMepKlok';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { useKeukenMedewerkers } from '@/hooks/useMepPlanning';
import {
  MepTaak,
  
  dagenOpen,
  useMepTaakMutaties,
  useMepTaken,
  useProductieBatches,
  ymd,
} from '@/hooks/useMepTaken';
import { telwoord } from '@/lib/hoeveelheid';
import { MepVoorWest } from '@/components/kitchen/MepVoorWest';
import { MepVoorWestV2 } from '@/components/kitchen/MepVoorWestV2';
import { useFase2VlagAan } from '@/hooks/useOntvangstV2';
import { useInterneV2MepKlaar } from '@/hooks/useInterneLeveringV2';
import { INTERNE_LEVERING_V2, v2MepZichtbaar } from '@/lib/interneLeveringV2';
import { foutTekst } from '@/hooks/useInterneLevering';

const PRIO_LABEL: Record<number, string> = { get 1() { return tx('Belangrijk'); } };
const PRIO_CLASS: Record<number, string> = {
  1: 'bg-destructive/10 text-destructive border-destructive/20',
};

export default function MepDag() {
  const { userLocation } = useUserLocation();
  return <MepDagPerVestiging key={userLocation === 'Midsland' ? userLocation : undefined} vestiging={userLocation} />;
}

function MepDagPerVestiging({ vestiging }: { vestiging: string }) {
  const batchEenheid = useKeukenEenheid();
  const hvBatch = useMepHoeveelheid(vestiging);
  useTaalVersie();
  const modus = useTakenApparaat();
  const keuken = isMidslandKeuken(vestiging, modus);
  const isWest = vestiging === 'West';
  const { t: vt } = useTranslation(undefined, { lng: isWest ? 'nl' : undefined });
  const locale = isWest ? nl : datumLocale();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const nu = useMepKlok(keuken);
  const vandaagYmd = keuken ? mepDatumAmsterdam(nu) : ymd(nu);
  const vandaag = parseISO(vandaagYmd);
  const morgenYmd = ymd(addDays(vandaag, 1));
  const datumParam = params.get('datum');
  // Een bewust gekozen datum blijft op die datum staan als de iPad middernacht passeert.
  const verschil = datumParam ? differenceInCalendarDays(parseISO(datumParam), vandaag) : 0;
  const dagOffset = Number.isFinite(verschil) ? verschil : 0;
  const datum = ymd(addDays(vandaag, dagOffset));
  const setDagOffset = (fn: (d: number) => number) => {
    const next = fn(dagOffset);
    setParams(next === 0 ? {} : { datum: ymd(addDays(vandaag, next)) }, { replace: true });
  };

  const { data: taken = [], isLoading, isPlaceholderData, isError: takenFout } = useMepTaken(vestiging, datum);
  const { data: batches = [] } = useProductieBatches(vestiging, datum);
  const { data: medewerkers = [] } = useKeukenMedewerkers(vestiging);
  const internV2 = useFase2VlagAan(vestiging || null, INTERNE_LEVERING_V2);
  const toonV2Mep = v2MepZichtbaar(vestiging, internV2);
  const aanvragenKaart = toonV2Mep
    ? <MepVoorWestV2 vestiging={vestiging} gekozenDag={datum} />
    : <MepVoorWest vestiging={vestiging} />;
  const v2Klaar = useInterneV2MepKlaar();
  const { toevoegen, bijwerken, verwijderen, afronden, heropenen, herordenen } =
    useMepTaakMutaties(vestiging, datum);

  // Slepen: op tablet pas na een korte druk, zodat scrollen en tikken normaal blijft.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [afrondTaak, setAfrondTaak] = useState<MepTaak | null>(null);
  const [bewerkTaak, setBewerkTaak] = useState<MepTaak | null>(null);
  const bewerkOpenerRef = useRef<HTMLElement | null>(null);
  const [weergave, setWeergave] = useState<'alles' | 'persoon' | 'handeling'>('alles');
  const [batchesOpen, setBatchesOpen] = useState(false);

  // Taken die vooruit gepland zijn blijven zichtbaar, maar apart: ze tellen niet
  // mee in de voortgang van deze dag.
  const dagTaken = useMemo(() => taken.filter((t) => t.taak_datum <= datum), [taken, datum]);
  const laterTaken = useMemo(() => taken.filter((t) => t.taak_datum > datum), [taken, datum]);

  const klaar = dagTaken.filter((t) => t.status === 'afgerond');
  const voortgang = dagTaken.length ? Math.round((klaar.length / dagTaken.length) * 100) : 0;
  const isVandaag = datum === vandaagYmd;
  const naAvond = naarVolgendeDag(datum, vandaagYmd, nu);
  // Eén keer automatisch sluiten. Handmatig openen blijft gelden tot de volgende dag.
  const avond = keuken && naAvond;
  const [vouwstand, setVouwstand] = useState<{
    datum: string; avond: boolean; openIds: Set<string> | null;
  } | null>(null);
  const keuze = vouwstand?.datum === datum && vouwstand.avond === avond ? vouwstand : null;
  const vandaagDicht = keuze ? keuze.openIds !== null : avond;
  const openVandaag = useMemo(() => new Set(dagTaken
    .filter(t => t.taak_datum === datum && t.status !== 'afgerond')
    .map(t => t.id)), [dagTaken, datum]);
  useEffect(() => {
    if (!isVandaag || isLoading || isPlaceholderData || !vandaagDicht) return;
    const bekend = keuze?.openIds;
    // Een taak die expliciet naar vandaag is gezet moet meteen zichtbaar worden.
    if (bekend && [...openVandaag].some(id => !bekend.has(id))) {
      setVouwstand({ datum, avond, openIds: null });
    } else if (!bekend || bekend.size !== openVandaag.size) {
      setVouwstand({ datum, avond, openIds: openVandaag });
    }
  }, [isVandaag, isLoading, isPlaceholderData, vandaagDicht, keuze, openVandaag, datum, avond]);

  const teLaat = isVandaag
    ? dagTaken.filter((t) => t.status !== 'afgerond' && t.taak_datum < datum)
    : [];

  // Na de avondgrens (17:00) schuift "te laat" in beide vestigingen door naar de volgende open dag.
  const { data: volgendeDag } = useQuery({
    queryKey: ['mep-volgende-open-dag', vestiging, vandaagYmd],
    enabled: !!vestiging && naAvond,
    queryFn: async () => {
      const { data } = await supabase.rpc('mep_volgende_open_dag', { _vestiging: vestiging, _vanaf: vandaagYmd });
      return (data as string | null) ?? null;
    },
  });
  const doorschuifDatum = naAvond && volgendeDag ? volgendeDag : vandaagYmd;
  const doorschuifLabel =
    doorschuifDatum === vandaagYmd
      ? 'vandaag'
      : doorschuifDatum === morgenYmd
        ? 'morgen'
        : format(parseISO(doorschuifDatum), 'EEE', { locale });

  const alleTaken = useMemo(() => [...dagTaken, ...laterTaken], [dagTaken, laterTaken]);

  // Blokken: in "Alle taken" één blok per dag; anders per persoon/handeling.
  type Blok = { key: string; naam: string; rijen: MepTaak[]; doelDatum: string | null; rood?: boolean; persoon?: string | null };
  const groepen = useMemo<Blok[]>(() => {
    if (weergave === 'alles') {
      const teLaatRijen = alleTaken.filter((t) => t.taak_datum < datum && t.status !== 'afgerond');
      const dezeDag = alleTaken.filter(
        (t) => t.taak_datum === datum || (t.taak_datum < datum && t.status === 'afgerond'),
      );
      const blokken: Blok[] = [];
      if (teLaatRijen.length) blokken.push({ key: 'telaat', naam: 'Te laat', rijen: teLaatRijen, doelDatum: null, rood: true });
      blokken.push({
        key: datum,
        naam: isVandaag ? vt('mep.vandaag') : format(parseISO(datum), 'EEEE d MMM', { locale }),
        rijen: dezeDag,
        doelDatum: datum,
      });
      const perDag = new Map<string, MepTaak[]>();
      for (const t of laterTaken) {
        if (!perDag.has(t.taak_datum)) perDag.set(t.taak_datum, []);
        perDag.get(t.taak_datum)!.push(t);
      }
      for (const [d, rijen] of [...perDag.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        const naam = d === morgenYmd ? vt('mep.morgen') : format(parseISO(d), 'EEEE d MMM', { locale });
        blokken.push({ key: d, naam, rijen, doelDatum: d });
      }
      return blokken;
    }
    if (weergave === 'persoon') {
      const blokken: Blok[] = [
        { key: 'iedereen', naam: 'Iedereen', rijen: alleTaken.filter((t) => !t.toegewezen_aan || !medewerkers.some((m) => m.id === t.toegewezen_aan)), doelDatum: null, persoon: null },
        ...[...medewerkers]
          .sort((a, b) => a.name.localeCompare(b.name, 'nl'))
          .map((m) => ({ key: m.id, naam: m.name, rijen: alleTaken.filter((t) => t.toegewezen_aan === m.id), doelDatum: null, persoon: m.id })),
      ];
      return blokken;
    }
    const map = new Map<string, MepTaak[]>();
    for (const t of alleTaken) {
      const sleutel =
        weergave === 'handeling'
          ? t.handeling || 'Geen handeling'
          : medewerkers.find((m) => m.id === t.toegewezen_aan)?.name ?? 'Niet toegewezen';
      if (!map.has(sleutel)) map.set(sleutel, []);
      map.get(sleutel)!.push(t);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], 'nl'))
      .map(([naam, rijen]) => ({ key: naam, naam, rijen, doelDatum: null }));
  }, [alleTaken, laterTaken, weergave, medewerkers, datum, isVandaag, morgenYmd, locale, vt]);

  const dagLabel =
    dagOffset === 0
      ? vt('mep.vandaag')
      : dagOffset === 1
        ? vt('mep.morgen')
        : format(parseISO(datum), 'EEEE d MMMM', { locale });

  const verwijder = async (t: MepTaak) => {
    try {
      await verwijderen.mutateAsync(t.id);
      toast.success(tx('Taak verwijderd'));
    } catch (e: any) {
      toast.error('Verwijderen mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  const heropen = async (t: MepTaak) => {
    try {
      await heropenen.mutateAsync(t.id);
      toast.success(tx('Taak weer open gezet'));
    } catch (e: any) {
      toast.error('Heropenen mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  // Te laat opruimen: naar vandaag of laten vervallen (status geannuleerd, niets verwijderd).
  const opruimen = async (rijen: MepTaak[], actie: 'vandaag' | 'wissen') => {
    const oud = rijen.map((t) => ({ id: t.id, taak_datum: t.taak_datum, status: t.status }));
    const nu = doorschuifDatum;
    try {
      await Promise.all(
        rijen.map((t) =>
          bijwerken.mutateAsync(actie === 'vandaag' ? { id: t.id, taak_datum: nu } : { id: t.id, status: 'geannuleerd' }),
        ),
      );
      toast.success(
        actie === 'vandaag' ? tx('{{v0}} nu op {{v1}}', { v0: telwoord(rijen.length, 'taak staat', 'taken staan'), v1: doorschuifLabel }) : `${telwoord(rijen.length, 'taak vervalt', 'taken vervallen')}`,
        { action: { label: tx('Ongedaan maken'), onClick: () => { oud.forEach((o) => bijwerken.mutate(o)); } } },
      );
    } catch (e: any) {
      toast.error('Opruimen mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  const blokVan = (id: string) => groepen.find((g) => g.rijen.some((r) => r.id === id));

  const sleepKlaar = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const taakId = String(active.id);
    const overId = String(over.id);
    const bron = blokVan(taakId);
    const doel = overId.startsWith('blok-')
      ? groepen.find((g) => `blok-${g.key}` === overId)
      : blokVan(overId);
    if (!bron || !doel) return;
    const doelOpen = doel.rijen.filter((r) => r.status !== 'afgerond');

    if (bron.key === doel.key) {
      const van = doelOpen.findIndex((r) => r.id === taakId);
      const naar = doelOpen.findIndex((r) => r.id === overId);
      if (van < 0 || naar < 0) return;
      try {
        await herordenen.mutateAsync(arrayMove(doelOpen, van, naar).map((r) => r.id));
      } catch (e: any) {
        toast.error('Volgorde niet opgeslagen: ' + (e?.message ?? 'onbekende fout'));
      }
      return;
    }

    const taak = alleTaken.find((t) => t.id === taakId);
    if (!taak) return;
    if (weergave === 'persoon') {
      const oudPersoon = taak.toegewezen_aan;
      try {
        await bijwerken.mutateAsync({ id: taakId, toegewezen_aan: doel.persoon ?? null });
        toast.success(tx('{{v0}} staat nu bij {{v1}}', { v0: taak.titel, v1: doel.naam }), {
          action: { label: tx('Ongedaan maken'), onClick: () => { bijwerken.mutate({ id: taakId, toegewezen_aan: oudPersoon }); } },
        });
      } catch (e: any) {
        toast.error('Verplaatsen mislukt: ' + (e?.message ?? 'onbekende fout'));
      }
      return;
    }
    if (!doel.doelDatum) return; // naar "Te laat" kan niet
    const oud = { taak_datum: taak.taak_datum, volgorde: taak.volgorde };
    const plek = doelOpen.findIndex((r) => r.id === overId);
    const ids = doelOpen.map((r) => r.id);
    ids.splice(plek < 0 ? ids.length : plek, 0, taakId);
    try {
      await bijwerken.mutateAsync({ id: taakId, taak_datum: doel.doelDatum });
      await herordenen.mutateAsync(ids);
      toast.success(tx('{{v0}} staat nu op {{v1}}', { v0: taak.titel, v1: doel.naam.toLowerCase() }), {
        action: {
          label: tx('Ongedaan maken'),
          onClick: () => {
            bijwerken.mutate({ id: taakId, ...oud });
          },
        },
      });
    } catch (e: any) {
      toast.error('Verplaatsen mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  const toewijzen = async (t: MepTaak, persoonId: string | null) => {
    const oud = t.toegewezen_aan;
    if (oud === persoonId) return;
    const naam = persoonId ? medewerkers.find((m) => m.id === persoonId)?.name ?? '' : 'niemand';
    try {
      await bijwerken.mutateAsync({ id: t.id, toegewezen_aan: persoonId });
      toast.success(`${t.titel} → ${naam}`, {
        action: { label: tx('Ongedaan maken'), onClick: () => { bijwerken.mutate({ id: t.id, toegewezen_aan: oud }); } },
      });
    } catch (e: any) {
      toast.error('Toewijzen mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };
  const isMobile = useIsMobile();
  const nietToegewezen = alleTaken.filter(
    (t) => t.status !== 'afgerond' && (!t.toegewezen_aan || !medewerkers.some((m) => m.id === t.toegewezen_aan)),
  ).length;

  const weergaveTabs = (
        <Tabs
          value={weergave}
          onValueChange={(v) => setWeergave(v as 'alles' | 'persoon' | 'handeling')}
        >
          <TabsList className={isMobile ? cn(segmentTabsKlasse, 'w-max min-w-full flex-nowrap [&>button]:flex-none [&>button]:whitespace-nowrap') : undefined}>
            <TabsTrigger value="alles">{vt('mep.alleTaken')}</TabsTrigger>
            <TabsTrigger value="persoon">{vt('mep.perPersoon')}</TabsTrigger>

            <TabsTrigger value="handeling">{vt('mep.perHandeling')}</TabsTrigger>
          </TabsList>
        </Tabs>
  );

  return (
    <SidebarLayout>
      <div className="space-y-4">
        {/* Kop */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-medium capitalize">
              {format(parseISO(datum), 'EEEE d MMMM', { locale })}
            </p>
            <p className="text-sm text-muted-foreground">
              {vestiging} · {klaar.length}/{dagTaken.length} {vt('mep.klaar')}
              {laterTaken.length > 0 && tx('· {{v0}} voor later', { v0: laterTaken.length })}
              {teLaat.length > 0 && (
                <span className="text-destructive font-medium">
                  {tx('· {{v0}} te laat', { v0: teLaat.length })}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="outline"
              className="h-11 w-11"
              onClick={() => setDagOffset((d) => d - 1)}
              aria-label={tx('Vorige dag')}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <span className="min-w-[92px] text-center text-[15px] font-medium">{dagLabel}</span>
            <Button
              size="icon"
              variant="outline"
              className="h-11 w-11"
              onClick={() => setDagOffset((d) => d + 1)}
              aria-label={tx('Volgende dag')}
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-11 w-11"
              onClick={() => navigate('/kitchen/mep/week')}
              aria-label={tx('Weekweergave')}
            >
              <CalendarDays className="w-5 h-5" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-11 w-11"
              onClick={() => navigate('/settings/mep')}
              aria-label={tx('Instellingen')}
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {dagTaken.length > 0 && <Progress value={voortgang} className="h-1 -mt-2" />}

        {/* Taak toevoegen — inline */}
        {avond && volgendeDag && volgendeDag > vandaagYmd && (
          <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            <CalendarDays aria-hidden="true" className="h-4 w-4 text-primary" />
            {vt('mep.nieuweTakenVoor', {
              dag: volgendeDag === morgenYmd ? vt('mep.morgen').toLowerCase() : format(parseISO(volgendeDag), 'EEEE d MMMM', { locale }),
            })}
          </p>
        )}
        <MepTaakToevoegen
          key={vestiging}
          vestiging={vestiging}
          datum={datum}
          medewerkers={medewerkers}
          onToevoegen={(input) => toevoegen.mutateAsync(input)}
          onBijwerken={(taakId, patch) => bijwerken.mutateAsync({ id: taakId, ...patch })}
          rechts={isMobile ? undefined : weergaveTabs}
        />
        {/* Telefoon: weergave-tabs op één veegbare regel onder het invoerveld. */}
        {isMobile && <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]">{weergaveTabs}</div>}

        {keuken && isVandaag && datum >= '2026-12-19' && datum < '2027-01-02' && (
          <MepAdvies key={datum} dag={datum} avond={avond} taken={isLoading || isPlaceholderData || takenFout ? undefined : taken} taakFout={takenFout} />
        )}

        {isWest && aanvragenKaart}

        {isLoading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{vt('mep.laden')}</p>
        ) : taken.length === 0 ? (
          <EmptyState
            icon={Plus}
            title={vt('mep.leegTitel')}
            description={vt('mep.leegUitleg')}
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={sleepKlaar}
          >
            <div className="space-y-4">
              {groepen.map((g) => {
                const openRijen = g.rijen.filter((r) => r.status !== 'afgerond');
                const klaarRijen = g.rijen.filter((r) => r.status === 'afgerond');
                const sleepbaar = weergave !== 'handeling';
                const rij = (t: MepTaak) => (
                  <TaakRij
                    key={t.id}
                    t={t}
                    datum={datum}
                    weergave={weergave}
                    medewerkers={medewerkers}
                    sleepbaar={sleepbaar && t.status !== 'afgerond'}
                    onBewerk={(taak, opener) => {
                      bewerkOpenerRef.current = opener;
                      setBewerkTaak(taak);
                    }}
                    onAfrond={setAfrondTaak}
                    onHeropen={heropen}
                     onVerwijder={verwijder}
                    onToewijzen={toewijzen}
                    onNaarVandaag={(t) => opruimen([t], 'vandaag')}
                    doorschuifLabel={doorschuifLabel}
                  />
                );
                return (
                  <DagBlok
                    key={g.key}
                    id={`blok-${g.key}`}
                    naam={keuken && g.key === 'telaat' ? tx('Te laat') : weergave === 'handeling' && g.key !== 'telaat' && g.rijen[0]?.handeling ? (
                      <KeukenBronTekst kind="taak" id={g.rijen[0].id} versie={JSON.stringify([g.rijen[0].titel,g.rijen[0].handeling,g.rijen[0].notitie,g.rijen[0].recept_id,g.rijen[0].updated_at])} veld="handeling" bron={g.naam} />
                    ) : keuken && g.key === 'iedereen' && weergave === 'persoon' ? vt('mep.iedereen')
                      : keuken && weergave === 'handeling' && !g.rijen[0]?.handeling ? vt('mep.geenHandeling')
                      : keuken && g.key === 'telaat' ? tx('Te laat') : g.naam}
                    rood={g.rood}
                    stand={`${klaarRijen.length}/${g.rijen.length}`}
                    inklappen={vestiging === 'Midsland' && isVandaag && g.doelDatum === datum ? {
                      dicht: vandaagDicht,
                      restant: keuken && vandaagDicht && openRijen.length > 0
                        ? vt('mep.nogOpen', { aantal: openRijen.length }) : undefined,
                      wissel: () => setVouwstand({ datum, avond, openIds: vandaagDicht ? null : openVandaag }),
                    } : undefined}
                    dropbaar={weergave === 'persoon' || (sleepbaar && !!g.doelDatum)}
                    acties={
                      g.key === 'telaat' && openRijen.length > 0 ? (
                        <>
                          <Button size="sm" variant="outline" className="h-11" onClick={() => opruimen(openRijen, 'vandaag')}>
                            <ArrowRight className="w-4 h-4" />
                            {tx('Alles naar')} {doorschuifLabel}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-11 text-muted-foreground" onClick={() => opruimen(openRijen, 'wissen')}>
                            {tx('Wissen')}
                          </Button>
                        </>
                      ) : undefined
                    }
                  >
                    <SortableContext
                      items={openRijen.map((r) => r.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <ul className="divide-y divide-border/60">{openRijen.map(rij)}</ul>
                    </SortableContext>
                    {openRijen.length === 0 && klaarRijen.length === 0 && (
                      <p className="px-5 py-4 text-sm text-muted-foreground">{tx('Sleep hier een taak naartoe')}</p>
                    )}
                    {klaarRijen.length > 0 && (
                      <>
                        <div className="px-4 sm:px-5 pt-3 pb-1 flex items-center gap-2">
                          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            {tx('Afgerond')}
                          </span>
                          <span className="h-px flex-1 bg-border/60" />
                        </div>
                        <ul className="divide-y divide-border/60">{klaarRijen.map(rij)}</ul>
                      </>
                    )}
                  </DagBlok>
                );
              })}
            </div>
            {nietToegewezen > 0 && (
              <p className="mt-3 text-right text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{nietToegewezen}</span> {vt('mep.nietToegewezen')}
              </p>
            )}
          </DndContext>
        )}

        {!isWest && aanvragenKaart}

        {/* Batches van vandaag */}
        {batches.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setBatchesOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronDown className={cn('w-4 h-4 transition-transform', !batchesOpen && '-rotate-90')} />
              {tx('Geproduceerd vandaag ({{v0}})', { v0: batches.length })}
            </button>
            {batchesOpen && (
            <ul className="mt-1 divide-y divide-border/60">
              {batches.map((b: any) => (
                <li key={b.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Tag className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{b.omschrijving}</span>
                  </span>
                  <span className="text-muted-foreground tabular-nums shrink-0">
                    {b.hoeveelheid ? `${hvBatch.midsland ? hvBatch.formatteer(Number(b.hoeveelheid), b.eenheid) : `${Number(b.hoeveelheid)} ${batchEenheid(b.eenheid)}`} · ` : ''}
                    {b.batch_nummer}
                    {b.houdbaar_tot
                      ? ` · t/m ${format(new Date(b.houdbaar_tot), 'd MMM', { locale })}`
                      : ''}
                  </span>
                </li>
              ))}
            </ul>
            )}
          </div>
        )}
      </div>

      <MepAfrondDialog
        taak={afrondTaak}
        onOpenChange={(v) => !v && setAfrondTaak(null)}
        onAfronden={toonV2Mep ? async (args) => {
          const res = await afronden.mutateAsync(args);
          try {
            await v2Klaar.mutateAsync({ vestiging, taakId: args.taakId, aantal: args.aantal });
          } catch (e: unknown) {
            toast.warning(tx('De taak is afgerond. Het klaar-aantal voor West is niet bijgewerkt: {{v0}}', { v0: foutTekst(e) }));
          }
          return res;
        } : (args) => afronden.mutateAsync(args)}
        printen={vestiging === 'West' || vestiging === 'Midsland'}
      />

      <MepTaakBewerken
        taak={bewerkTaak}
        opener={bewerkOpenerRef.current}
        vestiging={vestiging}
        medewerkers={medewerkers}
        onOpenChange={(v) => !v && setBewerkTaak(null)}
        onOpslaan={(taakId, patch) => bijwerken.mutateAsync({ id: taakId, ...patch })}
        onAfronden={setAfrondTaak}
      />

    </SidebarLayout>
  );
}

function DagBlok({
  id,
  naam,
  rood,
  stand,
  inklappen,
  dropbaar,
  acties,
  hint,
  children,
}: {
  acties?: React.ReactNode;
  hint?: string;
  id: string;
  naam: React.ReactNode;
  rood?: boolean;
  stand: string;
  inklappen?: { dicht: boolean; restant?: string; wissel: () => void };
  dropbaar: boolean;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: !dropbaar });
  const kop = 'px-4 sm:px-5 py-3 border-b border-border/60 flex items-center justify-between bg-muted/30';
  const teller = (
    <span className="text-xs font-medium text-muted-foreground tabular-nums rounded-full bg-muted px-2.5 py-0.5">
      {stand}
    </span>
  );
  return (
    <Card
      ref={setNodeRef}
      className={cn('overflow-hidden bg-card shadow-sm', isOver && 'ring-2 ring-primary/40')}
    >
      {inklappen ? (
        <h2>
          <button
            type="button"
            className={cn(kop, 'min-h-12 w-full text-left hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', inklappen.dicht && 'border-b-0')}
            aria-expanded={!inklappen.dicht}
            aria-controls={`${id}-taken`}
            onClick={inklappen.wissel}
          >
            <span className="text-[15px] font-semibold capitalize text-foreground">{naam}</span>
            <span className="flex items-center gap-2">
              {inklappen.restant && (
                <span className="rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground">
                  {inklappen.restant}
                </span>
              )}
              {teller}
              <ChevronDown aria-hidden="true" className={cn('h-5 w-5 text-muted-foreground motion-safe:transition-transform', inklappen.dicht && '-rotate-90')} />
            </span>
          </button>
        </h2>
      ) : (
        <div className={kop}>
          <h2 className={cn('text-[15px] font-semibold capitalize', rood ? 'text-destructive' : 'text-foreground')}>
            {naam}
          </h2>
          <div className="flex items-center gap-2">
            {acties}
            {teller}
          </div>
        </div>
      )}
      {hint && (
        <div className="px-4 sm:px-5 py-2.5 text-[13px] leading-snug text-muted-foreground bg-muted/20 border-b border-border/60 flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          {hint}
        </div>
      )}
      {inklappen ? (
        <div id={`${id}-taken`} hidden={inklappen.dicht}>
          {!inklappen.dicht && children}
        </div>
      ) : children}
    </Card>
  );
}

interface TaakRijProps {
  t: MepTaak;
  datum: string;
  weergave: 'alles' | 'persoon' | 'handeling';
  medewerkers: { id: string; name: string }[];
  sleepbaar: boolean;
  onBewerk: (t: MepTaak, opener: HTMLElement) => void;
  onAfrond: (t: MepTaak) => void;
  onHeropen: (t: MepTaak) => void;
  onVerwijder: (t: MepTaak) => void;
  onToewijzen: (t: MepTaak, persoonId: string | null) => void;
  onNaarVandaag: (t: MepTaak) => void;
  doorschuifLabel: string;
}

function TaakRij({
  t,
  datum,
  weergave,
  medewerkers,
  sleepbaar,
  onBewerk,
  onAfrond,
  onHeropen,
  onVerwijder,
  onToewijzen,
  onNaarVandaag,
  doorschuifLabel,
}: TaakRijProps) {
  useTaalVersie();
  const locale = t.vestiging === 'West' ? nl : datumLocale();
  const vertaling = useKeukenVertaling('taak', t.id, JSON.stringify([t.titel,t.handeling,t.notitie,t.recept_id,t.updated_at]));
  const hv = useMepHoeveelheid(t.vestiging);
  const isKlaar = t.status === 'afgerond';
  // Taak staat gepland op een latere dag: zichtbaar, maar duidelijk anders.
  const hoeveelheid = t.vestiging === 'West' && t.doel_aantal != null
    ? `${Number(t.doel_aantal)} ${t.doel_eenheid ?? ''}`.trim()
    : hv.formatteer(t.doel_aantal, t.doel_eenheid);
  const handeling = vertaling.tekst('handeling', t.handeling ?? '');
  const notitie = t.notitie && vertaling.tekst('notitie', t.notitie);
  const isLater = t.taak_datum > datum;
  const laterLabel = isLater
    ? format(parseISO(t.taak_datum), vertaling.actief ? 'EEE d' : 'EEEE d MMM', { locale })
    : '';
  // Taak is van een eerdere dag meegekomen en nog niet af: overtijd = meteen prio.
  // Alleen op "vandaag" relevant (bij terugbladeren was het toen gewoon een dagtaak).
  const isOvertijd =
    !isKlaar && !isLater && t.taak_datum < datum && datum === ymd(new Date());
  const dagenTeLaat = isOvertijd
    ? differenceInCalendarDays(parseISO(datum), parseISO(t.taak_datum))
    : 0;
  const isMobile = useIsMobile();
  const compact = isMobile && vertaling.actief;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: t.id,
    disabled: !sleepbaar,
  });

  const informatie = vertaling.actief ? <>
    <KeukenVertalingInfo bron={[t.titel,t.handeling,t.notitie].filter(Boolean).join('\n')} fields={vertaling.fields} fout={vertaling.fout}/>
    {t.recept_id && <KeukenReceptInMep taakId={t.id} receptId={t.recept_id} methodeId={t.methode_id}/>}
  </> : null;

  return (
    <li
      ref={sleepbaar ? setNodeRef : undefined}
      style={
        sleepbaar
          ? { transform: CSS.Transform.toString(transform), transition }
          : undefined
      }
      className={cn(
        isMobile ? 'flex items-stretch gap-2 px-3 py-2 min-h-[64px]' : 'flex items-stretch gap-3 px-4 sm:px-5 py-3 min-h-[64px]',
        vertaling.actief && 'min-h-[56px] items-center gap-1 px-2 py-1.5 sm:gap-1.5 sm:px-3',
        'bg-card',
        isOvertijd && 'bg-destructive/5',
        isKlaar && 'opacity-60',
        isDragging && 'relative z-10 shadow-md rounded-polar-md',
      )}
    >
      {sleepbaar ? (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={tx('Verplaats {{v0}}', { v0: t.titel })}
          className="-ml-2 w-8 shrink-0 flex items-center justify-center text-muted-foreground/50 hover:text-muted-foreground touch-none cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      ) : null}
      {/* Statusbalk links: groen = klaar, rood = overtijd, oranje = belangrijk, grijs = normaal */}
      <span
        aria-hidden
        className={cn(
          'w-1.5 shrink-0 rounded-full my-1',
          vertaling.actief && 'w-1 self-stretch my-0.5 mr-1',
          isKlaar
            ? 'bg-success'
            : isOvertijd
              ? 'bg-destructive'
              : t.prioriteit === 1
                ? 'bg-warning'
                : 'bg-border',
        )}
      />
      <button
        type="button"
        onClick={(event) => onBewerk(t, event.currentTarget)}
        className={cn("min-w-0 flex-1 text-left rounded-polar-md -mx-1 px-1 py-1 hover:bg-primary/5 active:bg-primary/10 transition-colors",vertaling.actief && 'min-h-11 py-0.5 mr-0')}
      >
        <div className={cn('flex flex-wrap items-center gap-2',vertaling.actief && 'gap-y-0.5 leading-5')}>
          <span
            className={cn(
              'text-[16px] font-semibold text-foreground',
              vertaling.actief && 'min-w-0 text-[15px] leading-5 [overflow-wrap:anywhere]',
              isKlaar && 'line-through text-muted-foreground',
            )}
          >
            {vertaling.tekst('titel', t.titel)}
          </span>
          {vertaling.actief && hoeveelheid && (
            <span className="max-w-full rounded-md bg-primary/10 px-1.5 text-sm font-medium tabular-nums text-foreground [overflow-wrap:anywhere]">
              <span className="sr-only">{tx('Aantal')} </span>{hoeveelheid}
            </span>
          )}
          {vertaling.actief && handeling && <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{handeling}</span>}
          {vertaling.actief && t.deadline && (
            <span className="inline-flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
              <Clock className="h-3.5 w-3.5"/>{t.deadline.slice(0,5)}
            </span>
          )}
          {isLater && weergave !== 'alles' && (
            <Badge
              variant="outline"
              className={vertaling.actief ? 'px-1 text-xs font-normal text-muted-foreground border-transparent' : 'font-normal bg-primary/10 text-primary border-primary/20 inline-flex items-center gap-1 capitalize'}
            >
              {!vertaling.actief && <CalendarDays className="w-3.5 h-3.5" />}
              {laterLabel}
            </Badge>
          )}
          {isOvertijd && (
            <Badge
              variant="outline"
              className="font-medium bg-destructive/10 text-destructive border-destructive/25 inline-flex items-center gap-1"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {dagenTeLaat > 1 ? tx('{{v0}} dagen', { v0: dagenTeLaat }) : tx('Gisteren')}
            </Badge>
          )}
          {t.prioriteit === 1 && (
            <Badge variant="outline" className={cn('font-normal', PRIO_CLASS[1])}>
              {PRIO_LABEL[1]}
            </Badge>
          )}
          {dagenOpen(t.taak_datum, datum) >= 7 && (
            <Badge
              variant="outline"
              className="font-normal bg-destructive/10 text-destructive border-destructive/30 inline-flex items-center gap-1"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {tx('7+ dagen — nog nodig?')}
            </Badge>
          )}
        </div>
        {!vertaling.actief && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground mt-0.5">
            {[handeling, hoeveelheid].filter(Boolean).join(' · ')}
            {t.deadline && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {t.deadline.slice(0, 5)}
              </span>
            )}
            {notitie && <span className="whitespace-pre-wrap break-words">{notitie}</span>}
          </div>
        )}
        {vertaling.actief && notitie?.trim() && (
          <span className="mt-0.5 flex items-start gap-1 text-sm leading-[18px] text-foreground/80">
            <StickyNote aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="sr-only">{tx('Notitie')}</span>{' '}
              <span className="whitespace-pre-wrap">{notitie}</span>
            </span>
          </span>
        )}
      </button>

      <div className={vertaling.actief ? 'flex shrink-0 items-center gap-0.5 sm:gap-1' : 'contents'}>
        {vertaling.actief && (compact ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="touch-icon" aria-label={tx('Opties {{v0}}',{v0:t.titel})}>
                <MoreVertical className="h-4 w-4"/>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto max-w-[90vw] p-2">
              <div className="flex flex-wrap items-center gap-1">
                {informatie}
                {!isKlaar && <Button variant="ghost" size="touch" className="text-destructive" onClick={()=>onVerwijder(t)}>
                  <Trash2 className="w-4 h-4"/>{tx('Verwijderen')}
                </Button>}
              </div>
              {isOvertijd && <Button variant="outline" size="touch" onClick={()=>onNaarVandaag(t)}>{doorschuifLabel}</Button>}
            </PopoverContent>
          </Popover>
        ) : informatie)}
        {isKlaar ? (
          <Button
            size="icon"
            variant="ghost"
            className="h-11 w-11"
            onClick={() => onHeropen(t)}
            aria-label={tx('Heropenen')}
          >
            <Undo2 className="w-5 h-5" />
          </Button>
        ) : (
          <>
            {isMobile && !compact ? (
              <div className="flex shrink-0 items-center">
                <RijMenu naam={t.titel} acties={[
                  ...(isOvertijd ? [{ label: doorschuifLabel.charAt(0).toUpperCase() + doorschuifLabel.slice(1), onClick: () => onNaarVandaag(t) }] : []),
                  { label: tx('Verwijderen'), onClick: () => onVerwijder(t), gevaar: true },
                ]} />
              </div>
            ) : null}
            {!isMobile && isOvertijd && (
              <Button
                size="sm"
                variant="outline"
                className="h-11 shrink-0 rounded-full text-muted-foreground capitalize"
                onClick={() => onNaarVandaag(t)}
              >
                <ArrowRight className="w-4 h-4" />
                {doorschuifLabel}
              </Button>
            )}
            <PersoonKiezer
              kort={vertaling.actief}
              persoon={medewerkers.find((m) => m.id === t.toegewezen_aan) ?? null}
              medewerkers={medewerkers}
              onKies={(id) => onToewijzen(t, id)}
            />
            {!isMobile && <Button
              size="icon"
              variant="ghost"
              className="h-11 w-11 text-muted-foreground/60 hover:text-destructive"
              onClick={() => onVerwijder(t)}
              aria-label={tx('Verwijderen')}
            >
              <Trash2 className="w-4 h-4" />
            </Button>}
            <Button className={cn("h-11 min-w-[44px]",vertaling.actief && 'w-11 px-0 sm:w-14')} aria-label={tx('Afronden')} onClick={() => onAfrond(t)}>
              <Check className="w-5 h-5" />
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

function Initiaal({ naam, actief }: { naam: string; actief?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold uppercase',
        actief ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
      )}
    >
      {naam.trim().charAt(0) || '?'}
    </span>
  );
}

function PersoonKiezer({
  kort,
  persoon,
  medewerkers,
  onKies,
}: {
  kort?: boolean;
  persoon: { id: string; name: string } | null;
  medewerkers: { id: string; name: string }[];
  onKies: (id: string | null) => void;
}) {
  useTaalVersie();
  const [open, setOpen] = useState(false);
  const kies = (id: string | null) => {
    setOpen(false);
    onKies(id);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={persoon ? `Toegewezen aan ${persoon.name}, wijzigen` : tx('Toewijzen')}
          className={cn(
            'h-11 shrink-0 inline-flex items-center gap-2 rounded-full border text-[14px] font-medium transition-colors',
            persoon
              ? 'pl-1.5 pr-3 border-primary/25 bg-primary/5 text-primary hover:bg-primary/10'
              : 'w-11 justify-center border-dashed border-muted-foreground/40 text-muted-foreground hover:bg-muted',
            kort && persoon && 'w-11 justify-center px-0 xl:w-auto xl:pl-1.5 xl:pr-3',
          )}
        >
          {persoon ? (
            <>
              <Initiaal naam={persoon.name} actief />
              <span className={cn('hidden max-w-[90px] truncate',kort?'xl:inline':'sm:inline')}>{persoon.name}</span>
            </>
          ) : (
            <User className="w-5 h-5" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 p-1.5">
        <div className="max-h-72 overflow-y-auto">
          {persoon && (
            <button
              type="button"
              onClick={() => kies(null)}
              className="flex w-full items-center gap-3 rounded-polar-md px-2 min-h-[44px] text-[15px] text-muted-foreground hover:bg-primary/5 active:bg-primary/10"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-muted-foreground/50">
                <User className="w-4 h-4" />
              </span>
              {tx('Niemand')}
            </button>
          )}
          {medewerkers.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => kies(m.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-polar-md px-2 min-h-[44px] text-[15px] hover:bg-primary/5 active:bg-primary/10',
                persoon?.id === m.id && 'bg-primary/10 font-medium',
              )}
            >
              <Initiaal naam={m.name} actief={persoon?.id === m.id} />
              <span className="truncate">{m.name}</span>
            </button>
          ))}
          {medewerkers.length === 0 && (
            <p className="px-2 py-3 text-sm text-muted-foreground">{tx('Nog geen keukenmedewerkers.')}</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
