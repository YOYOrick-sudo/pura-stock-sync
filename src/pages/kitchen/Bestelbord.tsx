import { taalTag, getalOpmaak } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { hoeveelheid } from '@/lib/hoeveelheid';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatInTimeZone } from 'date-fns-tz';
import { toast } from 'sonner';
import { Minus, Plus, Truck, ClipboardList, Check, Search, Link2, ShoppingBag, Warehouse } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useOntvangstModus, useOntvangstData, useFase2VlagAan } from '@/hooks/useOntvangstV2';
import { bordRestStatusPerSignaal, openRestVoorArtikel, restWaarschuwing } from '@/lib/ontvangstV2';
import { ZonderPrijsFilter } from '@/components/kitchen/bestelbord/BestelbordTabs';
import { DetailLade, KaartKop, LaadRijen, LijstKaart, Invoerbalk } from '@/components/pura/patronen';
import { TabelVoet } from '@/components/pura/lijst';
import { EmptyState } from '@/components/pura/EmptyState';
import { Stappen } from '@/components/pura/blokken';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { parseYmd } from '@/lib/leverdatum';
import { eerstvolgendeLeverdagen, plusDagenYmd, standaardLeverdag } from '@/lib/standaardLeverdag';
import { useUserLocation } from '@/contexts/UserLocationContext';
import {
  useBestelSignalen, useBestelbordMutaties, useLeveranciers, useLeverancierSoorten, useLeveranciersVoorVestiging, useLeverancierBesteldagen, useVestigingOpenDagen, useArtikelVormen, zoekBordSuggesties, zoekArtikelstam, maakConceptArtikel, useBordRegelInfo, useBordHerhaalNamen,
  type BestelSignaal, type ArtikelVorm, type BordSuggestie,
} from '@/hooks/useBestelbord';
import { useRole } from '@/hooks/useRole';
import { usePrijsSignalen } from '@/hooks/usePrijsSignalen';
import { zoekSignaal, type PrijsSignaal } from '@/lib/prijsSignaal';

import { useIsMobile } from '@/hooks/use-mobile';
import { BordTabel } from '@/components/kitchen/bestelbord/BordTabel';
import { BesteldDialoog } from '@/components/kitchen/bestelbord/BesteldDialoog';
import { LeveranciersOverzicht } from '@/components/kitchen/bestelbord/LeveranciersOverzicht';
import { eerderVrijeRegels, filterEerderSuggesties } from '@/lib/bordSnelkeuze';
import { leverancierNaam, leverancierSoort } from '@/components/kitchen/bestelbord/presentatie';
import { ZelfHalenTabel } from '@/components/kitchen/bestelbord/ZelfHalenTabel';
import { InternBestellen } from '@/components/kitchen/bestelbord/InternBestellen';
import { InternGroepV2 } from '@/components/kitchen/bestelbord/InternGroepV2';
import { internBestellenZichtbaar } from '@/hooks/useInterneLevering';
import { INTERNE_LEVERING_V2, v1InternZichtbaar, v2BordZichtbaar } from '@/lib/interneLeveringV2';
import { KoppelPaneel } from '@/components/kitchen/bestelbord/KoppelPaneel';
import { koppelAanBestaand, koppelNieuwArtikel, leverancierKeuzeLabel, type AanmaakVelden } from '@/components/kitchen/bestelbord/koppelActies';
import { suggestieOnderschrift } from '@/lib/leverancierSoort';
import { actieveSuggestieIndex, bestelbotNormaliseer, enterKiestSuggestie, suggestieSubtekst } from '@/lib/bordZoeken';
import { artikelstamLabel, naEersteBestelling } from '@/lib/artikelstam';
import { useBesteldeadlines } from '@/hooks/useBesteldeadlines';
import { RegelInfo } from '@/components/kitchen/bestelbord/RegelInfo';
import { verpakkingWeergave, eenheidLabel } from '@/components/kitchen/bestelbord/verpakking';

const SOORTEN = ['stuks', 'doos', 'zak', 'fles', 'pak', 'bak', 'emmer', 'kg', 'bos', 'tray', 'rol', 'fust'] as const;

const norm = (s: string) => s.trim().toLowerCase();
const foutmelding = (e: unknown) => {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === 'object' && e && 'message' in e && typeof e.message === 'string' && e.message) return e.message;
  return 'onbekende fout';
};

function Stepper({ waarde, onChange, eenheid, uit }: { waarde: number | null; onChange: (n: number | null) => void; eenheid?: string; uit?: boolean }) {
  useTaalVersie();
  return (
    <div className={cn('flex items-center gap-2', eenheid !== undefined && 'gap-0 rounded-polar-lg border border-input bg-background')}>
      <Button type="button" variant="ghost" size="touch-icon" aria-label={tx('Minder')} disabled={uit} onClick={() => onChange(Math.max(1, (waarde ?? 1) - 1))}>
        <Minus className="h-4 w-4" />
      </Button>
      {eenheid !== undefined ? (
        <label className={cn('flex h-11 min-w-[6.5rem] cursor-text items-baseline justify-center gap-2 px-2', uit && 'opacity-50')}>
          {uit ? <span className="self-center text-sm text-muted-foreground">{tx('kies verpakking')}</span> : <>
            <input
              value={waarde == null ? '' : String(waarde)}
              onChange={(e) => { const d = e.target.value.replace(/[^0-9]/g, ''); onChange(d ? Math.max(1, Number(d) || 1) : null); }}
              inputMode="numeric"
              style={{ width: `${Math.max(1, String(waarde ?? '').length)}ch` }}
              className="self-center bg-transparent p-0 text-center text-lg font-semibold tabular-nums text-foreground outline-none"
              aria-label={tx('Aantal')}
            />
            <span className="self-center text-sm text-muted-foreground">{eenheid}</span>
          </>}
        </label>
      ) : (
        <Input
          value={waarde == null ? '' : String(waarde)}
          onChange={(e) => { const d = e.target.value.replace(/[^0-9]/g, ''); onChange(d ? Math.max(1, Number(d) || 1) : null); }}
          inputMode="numeric"
          className="h-11 w-14 text-center text-base font-semibold"
          aria-label={tx('Aantal')}
        />
      )}
      <Button type="button" variant="ghost" size="touch-icon" aria-label={tx('Meer')} disabled={uit} onClick={() => onChange((waarde ?? 0) + 1)}>
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}

/** Eén rustige regel: wat je met dit aantal krijgt. */
function VerpakkingRegel({ vorm, aantal }: { vorm: ArtikelVorm; aantal: number | null }) {
  const w = verpakkingWeergave(vorm, aantal);
  const delen = [
    w.inhoud ? `${hoeveelheid(aantal ?? 1, w.eenheid)} van ${w.inhoud}` : null,
    w.totaal ? `${w.totaal} totaal` : null,
    w.prijs,
  ].filter(Boolean);
  if (!delen.length) return null;
  return <p className="text-sm text-muted-foreground tabular-nums">{delen.join('  ·  ')}</p>;
}

function SoortKeuze({ waarde, onChange }: { waarde: string | null; onChange: (s: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {SOORTEN.map((s) => (
        <Button variant={waarde === s ? 'default' : 'outline'}
          key={s}
          type="button"
          size="touch"
          onClick={() => onChange(s)}
        >
          {s}
        </Button>
      ))}
    </div>
  );
}

const euroFmt = getalOpmaak({ style: 'currency', currency: 'EUR' });
const euro = (n: number) => euroFmt.format(n);

function prijsTip(v: ArtikelVorm): string {
  if (v.prijs == null) return '';
  if (v.prijs_bron === 'horeko') return `Horeko-prijs · ${euro(Number(v.prijs))}`;
  const d = v.prijs_datum ? parseYmd(v.prijs_datum).toLocaleDateString(taalTag(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : null;
  return `laatst ${euro(Number(v.prijs))}${d ? ` · ${d}` : ''}`;
}

/** Keuze tussen verpakkingsvormen van één artikel: vorm · leverancier · prijs. */
function VormKeuze({
  vormen, gekozen, leveranciers, onKies,
}: {
  vormen: ArtikelVorm[];
  gekozen: string | null;
  leveranciers?: Map<string, string>;
  onKies: (v: ArtikelVorm) => void;
}) {
  useTaalVersie();
  return (
    <div className="w-full space-y-2">
      <p className="text-sm font-medium text-foreground">{tx('Bestellen per')}</p>
      <div className="grid w-full grid-cols-2 gap-2" role="radiogroup" aria-label={tx('Verpakkingsvorm')}>
        {vormen.map((v) => {
          const lev = v.leverancier_naam ?? (v.leverancier_id ? leveranciers?.get(v.leverancier_id) : null);
          const geblokkeerd = !!v.geblokkeerd;
          const actief = gekozen === v.id;
          const w = verpakkingWeergave(v, 1);
          const titel = v.eenheid.charAt(0).toUpperCase() + v.eenheid.slice(1);
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={actief}
              disabled={geblokkeerd}
              onClick={() => onKies(v)}
              className={cn(
                'flex min-h-11 w-full flex-col items-start gap-2 rounded-polar-lg border px-4 py-2 text-left transition-colors duration-150',
                actief ? 'border-primary bg-primary/10 ring-1 ring-primary' : 'border-border bg-card hover:bg-muted/60',
                geblokkeerd && 'cursor-not-allowed opacity-50',
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-base font-semibold leading-tight text-foreground">{titel}</span>
                {actief && <Check className="h-4 w-4 text-primary" />}
              </span>
              <span className="text-sm text-foreground tabular-nums">
                {[w.inhoud, w.totaal && w.inhoud !== w.totaal ? `= ${w.totaal}` : null].filter(Boolean).join(' ') || '—'}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {geblokkeerd ? tx('controleren') : [w.prijs, w.perBasis, lev].filter(Boolean).join(' · ') || '–'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function leverDatumLabel(datum: string | null): string {
  if (!datum) return 'geen datum';
  return parseYmd(datum).toLocaleDateString(taalTag(), { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function Bestelbord() {
  useTaalVersie();
  const { userLocation } = useUserLocation();
  const vestiging = userLocation ?? '';
  const deadlines = useBesteldeadlines(vestiging);
  const { data: signalen = [], isLoading } = useBestelSignalen(vestiging || null);
  const {
    toevoegen, zetBesteld, markeerBesteldRegels, verwijderen, herstel, wijzig,
    markeerGeleverd, terugNaarBesteld,
    koppelen, artikelAanmaken, koppelAlleenArtikel,
  } = useBestelbordMutaties(vestiging);
  const { data: leveranciers } = useLeveranciers();
  const koppelVlag = useFase2VlagAan(vestiging, 'leverancier_kiezen');
  const internVlag = useFase2VlagAan(vestiging || null, 'interne_levering');
  const internV2 = useFase2VlagAan(vestiging || null, INTERNE_LEVERING_V2);
  const { data: leverancierSoorten } = useLeverancierSoorten();
  const { data: leverancierKeuze = [] } = useLeveranciersVoorVestiging(koppelVlag ? vestiging || null : null);
  const { isManager } = useRole();
  // Ontvangst v2: alleen actief bij schakelaar aan of testmodus; uit = huidig gedrag.
  const modus = useOntvangstModus(vestiging);
  const v2 = modus.ontvangstV2;
  const test = modus.test;
  // Interne levering: vlag aan en geen testmodus. Zonder rijen uit de productlijst blijft de kaart weg, en er is geen RPC zolang de vlag uit staat.
  // v2 vervangt die kaart alleen waar interne_levering_v2 aan staat. Uit = de regel hierboven, ongewijzigd.
  const toonV2Bord = v2BordZichtbaar(vestiging, internV2);
  const internAan = v1InternZichtbaar(toonV2Bord, internBestellenZichtbaar({ vlagAan: internVlag, test }));
  const ontvangst = useOntvangstData(modus);
  const restanten = v2 ? ontvangst.restanten.data ?? [] : [];
  const restStatusPerSignaal = bordRestStatusPerSignaal(restanten);
  const { isOpen } = useVestigingOpenDagen(vestiging || null);
  const { data: besteldagen = [] } = useLeverancierBesteldagen(vestiging || null);
  const [naam, setNaam] = useState('');
  const [aantal, setAantal] = useState<number | null>(1);
  const [soort, setSoort] = useState<string | null>(null);
  const [bewerk, setBewerk] = useState<BestelSignaal | null>(null);
  const [koppelTab, setKoppelTab] = useState<'koppel' | 'nieuw'>('koppel');
  const [bewerkAantal, setBewerkAantal] = useState<number | null>(1);
  const [bewerkSoort, setBewerkSoort] = useState<string | null>(null);
  const [besteldGroep, setBesteldGroep] = useState<{ naam: string; regels: BestelSignaal[] } | null>(null);
  const invoer = useRef<HTMLInputElement>(null);
  const { data: vormen } = useArtikelVormen(vestiging || null);
  const { data: regelInfoMap } = useBordRegelInfo(vestiging || null);
  const regelInfo = (s: BestelSignaal) => regelInfoMap?.get(s.id);
  const { data: prijsSignalen = [] } = usePrijsSignalen(vestiging || null);
  const [suggesties, setSuggesties] = useState<BordSuggestie[]>([]);
  const [lijstOpen, setLijstOpen] = useState(false);
  const [actief, setActief] = useState(-1);
  const [gekozen, setGekozen] = useState<BordSuggestie | null>(null);
  const [vormId, setVormId] = useState<string | null>(null);
  const [bewerkVormId, setBewerkVormId] = useState<string | null>(null);
  const zoekNr = useRef(0);
  const zoek = '';
  const [alleenZonderPrijs, setAlleenZonderPrijs] = useState(false);


  const { open, besteld } = useMemo(
    () => ({
      open: signalen.filter((s) => s.status === 'open'),
      besteld: signalen.filter((s) => s.status === 'besteld'),
    }),
    [signalen],
  );

  /** Alleen presentatie: leverancier uit signaal, dan artikelvorm; order blijft apart. */
  const leverancier = (s: BestelSignaal) => leverancierNaam(s, leveranciers, vormById);

  // Keuzelijst uit de productdatabase: debounce 150 ms, oude antwoorden negeren.
  useEffect(() => {
    const q = naam.trim();
    if (!q || !vestiging || gekozen) {
      setSuggesties([]);
      return;
    }
    const nr = ++zoekNr.current;
    const t = setTimeout(() => {
      zoekBordSuggesties(vestiging, q)
        .then((r) => {
          if (nr !== zoekNr.current) return;
          setSuggesties(r);
          setActief(actieveSuggestieIndex(r));
        })
        .catch(() => nr === zoekNr.current && setSuggesties([]));
    }, 150);
    return () => clearTimeout(t);
  }, [naam, vestiging, gekozen]);

  const wijzigNaam = (v: string) => {
    setNaam(v);
    setLijstOpen(true);
    if (gekozen && v !== gekozen.naam) {
      // Handmatig gewijzigd: koppeling met artikel/vorm vervalt.
      setGekozen(null);
      setVormId(null);
    }
  };

  // Eerder vrij getypte bordregels (zonder artikel), nieuwste eerst — snelkeuze zoals vroeger.
  const eerderVrij = useMemo(() => eerderVrijeRegels(signalen), [signalen]);
  const eerderSuggesties = useMemo(
    () => (gekozen ? [] : filterEerderSuggesties(eerderVrij, naam, suggesties.map((s) => s.naam))),
    [naam, gekozen, eerderVrij, suggesties],
  );

  const kiesEerder = (s: BestelSignaal) => {
    setNaam(s.naam);
    setSoort(null);
    setGekozen(null);
    setVormId(null);
    setSuggesties([]);
    setLijstOpen(false);
  };

  const vormNodig = !!gekozen && gekozen.vormen.length > 1 && !vormId;
  const gekozenVorm = gekozen && vormId ? gekozen.vormen.find((x) => x.id === vormId) ?? null : null;
  const metBlokkade = (vs: ArtikelVorm[]) => vs.map((v) => ({ ...v, geblokkeerd: v.geblokkeerd ?? vormById.get(v.id)?.geblokkeerd ?? false }));

  const kiesArtikel = (s: BordSuggestie) => {
    // Geen voorkeuze: alleen bij precies één vorm ligt die vast.
    const enige = s.vormen.length === 1 ? s.vormen[0] : null;
    setNaam(s.naam);
    setGekozen(s);
    setVormId(enige?.id ?? null);
    setSoort(enige ? enige.eenheid : s.vormen.length > 1 ? null : s.standaard_eenheid ?? soort);
    setSuggesties([]);
    setLijstOpen(false);
    setActief(-1);
  };

  const leeg = () => {
    setNaam('');
    setAantal(1);
    setSoort(null);
    setGekozen(null);
    setVormId(null);
    setSuggesties([]);
    invoer.current?.focus();
  };

  const voegToe = () => {
    const n = naam.trim();
    if (test || n.length < 2 || !vestiging || isLoading || aantal == null || vormNodig) return;
    const eenheid = soort ?? 'stuks';
    const v = gekozen && vormId ? gekozen.vormen.find((x) => x.id === vormId) : undefined;
    const koppeling = gekozen
      ? { artikel_id: gekozen.artikel_id, leverancier_id: v?.leverancier_id ?? gekozen.leverancier_id ?? null, artikel_vorm_id: v && v.eenheid === eenheid ? v.id : null }
      : null;
    const bestaand = open.find((s) => norm(s.naam) === norm(n) && (s.artikel_vorm_id ?? null) === (koppeling?.artikel_vorm_id ?? null));
    if (bestaand) {
      toast(tx('Staat er al ({{v0}} {{v1}})', { v0: Number(bestaand.aantal), v1: bestaand.eenheid }), {
        action: {
          label: tx('+{{v0}} erbij', { v0: aantal }),
          onClick: () =>
            wijzig.mutate({ id: bestaand.id, aantal: Number(bestaand.aantal) + aantal, eenheid: bestaand.eenheid }),
        },
      });
      leeg();
      return;
    }
    const onderwegMatch = besteld.find((s) => norm(s.naam) === norm(n));
    if (onderwegMatch) {
      toast(tx('Let op: al onderweg, verwacht {{v0}}', { v0: leverDatumLabel(onderwegMatch.verwachte_levering) }));
    }
    const rest = v2 ? openRestVoorArtikel(restanten, { artikel_id: koppeling?.artikel_id ?? null, naam: n }) : null;
    if (rest) toast.warning(restWaarschuwing(rest));
    toevoegen.mutate(
      { naam: n, aantal, eenheid, koppeling },
      {
        onSuccess: () => toast.success(tx('{{v0}} — {{v1}} {{v2}} staat erop', { v0: n, v1: aantal, v2: eenheid })),
        onError: (e: any) => toast.error('Niet opgeslagen: ' + (e?.message ?? 'onbekende fout')),
      },
    );
    leeg();
  };

  // Indicatieprijs per regel.
  const vormById = useMemo(() => new Map((vormen ?? []).map((v) => [v.id, v])), [vormen]);
  const leverancierIdVan = (s: { leverancier_id?: string | null; artikel_vorm_id?: string | null }) => s.leverancier_id ?? (s.artikel_vorm_id ? vormById.get(s.artikel_vorm_id)?.leverancier_id ?? null : null);
  const deadlineHint = (s: BestelSignaal) => deadlines.hint(leverancierIdVan(s));
  const deadlineVoorbij = (s: BestelSignaal) => deadlines.verstreken(leverancierIdVan(s));
  const leverdagVoor = (leverancierId: string | null) => {
    const lokaal = formatInTimeZone(new Date(), 'Europe/Amsterdam', 'yyyy-MM-dd HH:mm:ss');
    const vandaag = lokaal.slice(0, 10);
    const ruw = standaardLeverdag({
      basis: vandaag,
      tijd: lokaal.slice(11),
      leverancierId,
      vestiging,
      regels: besteldagen,
      isOpen: (dag) => isOpen(parseYmd(dag)),
    });
    const max = plusDagenYmd(vandaag, 30);
    if (ruw < vandaag) return vandaag;
    if (ruw > max) return max;
    return ruw;
  };
  const amsterdamVandaag = formatInTimeZone(new Date(), 'Europe/Amsterdam', 'yyyy-MM-dd');
  const prijsVan = (s: BestelSignaal): { vorm: ArtikelVorm; totaal: number } | null => {
    let v: ArtikelVorm | undefined;
    if (s.artikel_vorm_id) v = vormById.get(s.artikel_vorm_id);
    else if (s.artikel_id) {
      const kand = (vormen ?? []).filter((x) => x.artikel_id === s.artikel_id && x.eenheid === s.eenheid);
      if (kand.length === 1) v = kand[0];
    }
    if (!v || v.prijs == null || v.eenheid !== s.eenheid) return null;
    return { vorm: v, totaal: Number(s.aantal) * Number(v.prijs) };
  };

  const signaalVan = (s: BestelSignaal): PrijsSignaal | null =>
    zoekSignaal(prijsSignalen, {
      leverancier_id: s.leverancier_id, artikel_id: s.artikel_id, naam: s.naam,
      vorm: s.artikel_vorm_id ? vormById.get(s.artikel_vorm_id)?.vorm ?? null : null,
    });

  const bewerkVormen = useMemo(
    () => (bewerk?.artikel_id ? (vormen ?? []).filter((v) => v.artikel_id === bewerk.artikel_id) : []),
    [bewerk, vormen],
  );

  const naBesteld = (okIds: string[], regels: BestelSignaal[]) => {
    if (!okIds.length) return;
    const label = okIds.length === 1 ? (regels.find((s) => s.id === okIds[0])?.naam ?? '1 regel') : `${okIds.length} regels`;
    toast.success(tx('{{v0}} besteld', { v0: label }), {
      action: { label: tx('Ongedaan maken'), onClick: () => okIds.forEach((id) => zetBesteld.mutate({ id, besteld: false })) },
    });
    if (okIds.length !== 1) return;
    const s = regels.find((r) => r.id === okIds[0]);
    if (!s || s.artikel_id) return;
    void naEersteBestelling(
            { id: s.id, naam: s.naam, artikel_id: null, leverancier_id: s.leverancier_id, vestiging: s.vestiging },
            {
              zoek: zoekArtikelstam,
              maak: maakConceptArtikel,
              koppel: (id, artikelId) => koppelAlleenArtikel.mutateAsync({ id, artikelId }),
            },
          ).then((uit) => {
            if (uit.soort === 'voorstel') {
              const label = artikelstamLabel(uit.status);
              toast(tx('{{v0}} lijkt op {{v1}}', { v0: s.naam, v1: uit.naam }), {
                description: label || undefined,
                duration: 15000,
                action: {
                  label: tx('Koppelen'),
                  onClick: () => koppelAlleenArtikel.mutate(
                    { id: s.id, artikelId: uit.artikel_id },
                    {
                      onSuccess: () => toast.success(tx('{{v0}} gekoppeld aan {{v1}}', { v0: s.naam, v1: uit.naam })),
                      onError: (e: unknown) => toast.error('Koppelen mislukt: ' + foutmelding(e)),
                    },
                  ),
                },
              });
            } else if (uit.soort === 'aangemaakt') {
              toast.success(tx('{{v0}} staat in de artikelstam', { v0: s.naam }), { description: tx('Nieuw, nog bevestigen') });
            } else if (uit.soort === 'fout') {
              toast.error('Stam bijwerken mislukt: ' + uit.bericht);
            }
          }).catch((e: unknown) => toast.error('Stam bijwerken mislukt: ' + foutmelding(e)));
  };

  const rondBestellingAf = (regels: BestelSignaal[], leverdatum: string, referentie: string) => {
    if (test || !regels.length) return;
    markeerBesteldRegels.mutate(
      { ids: regels.map((s) => s.id), leverdatum, referentie: referentie.trim() || null },
      {
        onSuccess: (uit) => {
          const ok = uit.filter((r) => r.status === 'ok').map((r) => r.id);
          const mis = uit.filter((r) => r.status !== 'ok');
          naBesteld(ok, regels);
          if (mis.length) toast.error(mis.map((m) => m.reden || 'overgeslagen').join('; '));
          if (ok.length) setBesteldGroep(null);
        },
        onError: (e: unknown) => toast.error('Niet opgeslagen: ' + foutmelding(e)),
      },
    );
  };

  const markeerBesteld = (s: BestelSignaal, b: boolean) => {
    if (test) return;
    if (!b) {
      zetBesteld.mutate({ id: s.id, besteld: false });
      return;
    }
    rondBestellingAf([s], leverdagVoor(leverancierIdVan(s)), '');
  };

  const vervallen = (s: BestelSignaal) =>
    !test && verwijderen.mutate(s.id, {
      onSuccess: () =>
        toast(tx('{{v0}} weg', { v0: s.naam }), { action: { label: 'Ongedaan maken', onClick: () => herstel.mutate(s.id) } }),
    });

  const vinkGeleverd = (ids: string[], label: string) =>
    !test && markeerGeleverd.mutate(ids, {
      onSuccess: () =>
        toast.success(tx('{{v0}} binnen', { v0: label }), {
          action: { label: 'Ongedaan maken', onClick: () => ids.forEach((id) => terugNaarBesteld.mutate(id)) },
        }),
      onError: (e: any) => toast.error('Niet opgeslagen: ' + (e?.message ?? 'onbekende fout')),
    });

  const openBewerk = (s: BestelSignaal, tab: 'koppel' | 'nieuw' = 'koppel') => {
    if (test) return;
    setKoppelTab(tab);
    setBewerk(s);
    setBewerkAantal(Math.max(1, Number(s.aantal) || 1));
    setBewerkSoort(s.eenheid);
    const heeftVormen = !!s.artikel_id && (vormen ?? []).some((v) => v.artikel_id === s.artikel_id);
    setBewerkVormId(regelInfo(s)?.eenheid_controleren && heeftVormen ? null : s.artikel_vorm_id);
  };

  const koppelBestaand = async (keuze: { artikelId: string; artikelVormId: string; leverancierNaam: string }) => {
    if (test || !bewerk || bewerkAantal == null) return;
    try {
      await koppelAanBestaand({
        test, koppelen: (v) => koppelen.mutateAsync(v), wijzig: (v) => wijzig.mutateAsync(v),
        signaalId: bewerk.id, aantal: bewerkAantal, artikelId: keuze.artikelId, artikelVormId: keuze.artikelVormId,
      });
      toast.success(tx('{{v0}} gekoppeld aan {{v1}}', { v0: bewerk.naam, v1: keuze.leverancierNaam }));
      setBewerk(null);
    } catch (e: unknown) {
      toast.error('Niet opgeslagen: ' + foutmelding(e));
    }
  };

  const maakEnKoppel = async (velden: AanmaakVelden) => {
    if (test || !bewerk || bewerkAantal == null) return;
    try {
      await koppelNieuwArtikel({
        test, aanmaken: (v) => artikelAanmaken.mutateAsync(v), koppelen: (v) => koppelen.mutateAsync(v), wijzig: (v) => wijzig.mutateAsync(v),
        signaalId: bewerk.id, aantal: bewerkAantal, velden,
      });
      const lev = leverancierKeuze.find((l) => l.id === velden.leverancierId);
      toast.success(tx('{{v0}} gekoppeld aan {{v1}}', { v0: velden.naam, v1: lev ? leverancierKeuzeLabel(lev) : 'leverancier' }));
      setBewerk(null);
    } catch (e: unknown) {
      toast.error('Niet opgeslagen: ' + foutmelding(e));
    }
  };

  const isMobile = useIsMobile();
  const leveranciersTabel = <LeveranciersOverzicht open={open} leverancier={leverancier} prijsVan={prijsVan} />;
  const herhaalNamen = useBordHerhaalNamen(vestiging || null, signalen);
  const toonMaakArtikel = (s: BestelSignaal) => koppelVlag && !test && s.status === 'open' && !s.artikel_id && herhaalNamen.has(bestelbotNormaliseer(s.naam));
  const bordProps = { ...(v2 ? { restStatus: (s: BestelSignaal) => restStatusPerSignaal.get(s.id) ?? null, artikelRest: (s: BestelSignaal) => restStatusPerSignaal.has(s.id) ? null : openRestVoorArtikel(restanten, { artikel_id: s.artikel_id ?? null, naam: s.naam }), alleenLezen: test } : {}), regelInfo, leverancier, deadlineHint, deadlineVoorbij, prijsVan, prijsSignaal: signaalVan, prijsTip, onBesteld: markeerBesteld, onGroepBesteld: test ? undefined : (rs: BestelSignaal[]) => setBesteldGroep({ naam: leverancier(rs[0]), regels: rs }), onBewerk: openBewerk, onVervallen: vervallen, toonMaakArtikel, onMaakArtikel: (s: BestelSignaal) => openBewerk(s, 'nieuw') };
  const zonderPrijs = open.filter((s) => !prijsVan(s)).length;
  const zonderPrijsFilter = (className: string) => <ZonderPrijsFilter aantal={zonderPrijs} aan={alleenZonderPrijs} onToggle={() => setAlleenZonderPrijs((v) => !v)} className={className} />;
  const q = zoek.trim().toLowerCase();
  const filter = (r: BestelSignaal[]) => r.filter((s) => (!q || s.naam.toLowerCase().includes(q)) && (!alleenZonderPrijs || !prijsVan(s)));
  const soortVan = (s: BestelSignaal) => koppelVlag ? leverancierSoort(s, leverancierSoorten, vormById) : null;
  const isWinkel = (s: BestelSignaal) => soortVan(s) === 'winkel';
  const isIntern = (s: BestelSignaal) => soortVan(s) === 'intern';
  const onbekendZicht = filter(open).filter((s) => leverancier(s) === 'Leverancier onbekend' && !isWinkel(s) && !isIntern(s));
  const winkelZicht = koppelVlag ? filter(open).filter(isWinkel) : [];
  const internZicht = koppelVlag ? filter(open).filter(isIntern) : [];
  const openZicht = filter(open).filter((s) => leverancier(s) !== 'Leverancier onbekend' && !isWinkel(s) && !isIntern(s));
  const internRegels = !toonV2Bord && koppelVlag && !isLoading && internZicht.length > 0 ? (
    <>
      <p className="px-4 py-2 text-sm text-muted-foreground lg:px-6">{tx('Komt op de MEP van Midsland.')}</p>
      <ZelfHalenTabel soort="intern" regels={internZicht} leverancier={leverancier} onGehaald={(s) => vinkGeleverd([s.id], s.naam)} onAllesGehaald={(ids) => vinkGeleverd(ids, `${ids.length} ${ids.length === 1 ? tx('regel') : tx('regels')}`)} onBewerk={openBewerk} onVervallen={vervallen} alleenLezen={test} />
    </>
  ) : null;
  const internKaart = internRegels
    ? <LijstKaart kop={<KaartKop icoon={Warehouse} titel={tx('Intern uit Midsland')} teller={internZicht.length} />}>{internRegels}</LijstKaart>
    : null;
  const filterAan = !!q || alleenZonderPrijs;
  const openPrijzen = (koppelVlag ? openZicht : open).map(prijsVan).filter((p) => p != null);
  const openTotaal = openPrijzen.length ? euro(openPrijzen.reduce((n, p) => n + p.totaal, 0)) : '—';
  const koppelModus = koppelVlag && !!bewerk && !bewerk.artikel_id && bewerk.status === 'open';
    const leegKaart = (titel: string) => <EmptyState icon={filterAan ? Search : ClipboardList} title={filterAan ? tx('Niets gevonden') : titel} description={filterAan ? tx('Pas je zoekopdracht of filter aan.') : ''} className="border-0 shadow-none" action={filterAan ? <Button variant="outline" size="touch" onClick={() => { setAlleenZonderPrijs(false); }}>{tx('Filter wissen')}</Button> : undefined} />;

  return (
    <SidebarLayout>
      <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {test && <Badge variant="secondary">{tx('Test')}</Badge>}
            {zonderPrijsFilter('hidden lg:inline-flex')}
          </div>
            <div className="min-w-0 space-y-4">
                {zonderPrijsFilter('lg:hidden')}
                <LijstKaart clip={false}>
        <div className={cn('space-y-4 rounded-t-polar-lg border-b border-border bg-muted/30 p-4 lg:px-6', test && 'hidden')}>
          <Invoerbalk>
            <div className="relative min-w-0 basis-full sm:flex-1 sm:basis-auto">
              <Plus className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                ref={invoer}
                id="bestel-product"
                value={naam}
                onChange={(e) => wijzigNaam(e.target.value)}
                onBlur={() => setTimeout(() => setLijstOpen(false), 150)}
                onFocus={() => naam.trim() && setLijstOpen(true)}
                onKeyDown={(e) => {
                  const zichtbaar = lijstOpen && suggesties.length > 0;
                  if (e.key === 'ArrowDown' && zichtbaar) {
                    e.preventDefault();
                    setActief((i) => (i + 1) % suggesties.length);
                  } else if (e.key === 'ArrowUp' && zichtbaar) {
                    e.preventDefault();
                    setActief((i) => (i <= 0 ? suggesties.length - 1 : i - 1));
                  } else if (e.key === 'Escape') {
                    setLijstOpen(false);
                    setActief(-1);
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (enterKiestSuggestie(zichtbaar, actief)) kiesArtikel(suggesties[actief]);
                    else voegToe();
                  }
                }}
                placeholder={tx('Product toevoegen…')}
                aria-label={tx('Product toevoegen')}
                className="h-11 w-full pl-9 text-base"
                role="combobox"
                aria-expanded={lijstOpen && suggesties.length > 0}
                aria-autocomplete="list"
              />
              {lijstOpen && naam.trim().length > 0 && suggesties.length > 0 && (
                <div role="listbox" className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-polar-lg border border-border bg-popover shadow-md">
                  {suggesties.map((s, i) => {
                    const sub = suggestieSubtekst(s.bron, suggestieOnderschrift(s, leverancierSoorten, leveranciers));
                    return (
                      <Button variant="ghost"
                        key={s.artikel_id ?? `${s.bron}-${s.naam}`}
                        type="button"
                        role="option"
                        aria-selected={i === actief}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => kiesArtikel(s)}
                        className={cn('block h-auto min-h-11 w-full px-4 py-2 text-left', i === actief ? 'bg-muted' : 'hover:bg-muted/60')}
                      >
                        <span className="block text-sm font-medium text-foreground">{s.naam}</span>
                        {sub && <span className="block text-xs text-muted-foreground">{sub}</span>}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
            {naam.trim().length >= 2 && <>
            {gekozenVorm ? (
              <Stepper waarde={aantal} onChange={setAantal} eenheid={eenheidLabel(gekozenVorm.eenheid, aantal)} />
            ) : vormNodig ? (
              <Stepper waarde={aantal} onChange={setAantal} eenheid="" uit />
            ) : <>
              <Stepper waarde={aantal} onChange={setAantal} />
              <Select value={soort ?? 'stuks'} onValueChange={setSoort}>
                <SelectTrigger className="h-11 w-[110px] border-0 shadow-none" aria-label={tx('Verpakking')}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SOORTEN.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}
                </SelectContent>
              </Select>
            </>}
            {naam.trim().length >= 2 && !vormNodig && <Button size="touch" className="ml-auto gap-2" aria-label={tx('Erbij zetten')} onClick={voegToe} disabled={!vestiging || isLoading || aantal == null || !!gekozenVorm?.geblokkeerd || !!(gekozenVorm && vormById.get(gekozenVorm.id)?.geblokkeerd)}>
              <Check className="h-4 w-4" /><span>{tx('Toevoegen')}</span>
            </Button>}
            </>}
          </Invoerbalk>
          {eerderSuggesties.length > 0 && (
            <div className={isMobile ? 'flex gap-2 overflow-x-auto [scrollbar-width:none]' : 'flex flex-wrap gap-2'}>
              {eerderSuggesties.map((s) => (
                <Button variant="ghost" size="touch" key={s.id} type="button" onClick={() => kiesEerder(s)}
                  className="shrink-0">
                  {s.naam} · {Number(s.aantal)} {s.eenheid}
                </Button>
              ))}
            </div>
          )}
          {gekozen && gekozen.vormen.length > 1 && (
            <VormKeuze
              vormen={metBlokkade(gekozen.vormen)}
              gekozen={vormId}
              leveranciers={leveranciers}
              onKies={(v) => { if (vormId && v.id !== vormId) setAantal(null); setVormId(v.id); setSoort(v.eenheid); }}
            />
          )}
          {gekozenVorm && <VerpakkingRegel vorm={gekozenVorm} aantal={aantal} />}
        </div>

                {isLoading ? <LaadRijen /> : openZicht.length ? <BordTabel regels={openZicht} {...bordProps} /> : (onbekendZicht.length || winkelZicht.length || internZicht.length) ? null : leegKaart(tx('Niets te bestellen'))}
                {!isLoading && openZicht.length > 0 && <TabelVoet links={`${openZicht.length} ${openZicht.length === 1 ? tx('product') : tx('producten')}`} rechts={openTotaal} />}
                </LijstKaart>
                {!isLoading && onbekendZicht.length > 0 && <LijstKaart kop={<KaartKop icoon={koppelVlag ? Link2 : Truck} titel={koppelVlag ? tx('Nog koppelen') : tx('Leverancier kiezen')} teller={onbekendZicht.length} />}>{koppelVlag && <p className="px-4 py-2 text-sm text-muted-foreground lg:px-6">{tx('Koppel aan een artikel, of maak een nieuw.')}</p>}<BordTabel regels={onbekendZicht} {...bordProps} plat={koppelVlag} /></LijstKaart>}
                {koppelVlag && !isLoading && winkelZicht.length > 0 && <LijstKaart kop={<KaartKop icoon={ShoppingBag} titel={tx('Zelf halen')} teller={winkelZicht.length} />}><p className="px-4 py-2 text-sm text-muted-foreground lg:px-6">{tx('Haal je zelf. Tik op Gehaald als het binnen is.')}</p><ZelfHalenTabel soort="winkel" regels={winkelZicht} leverancier={leverancier} onGehaald={(s) => vinkGeleverd([s.id], s.naam)} onAllesGehaald={(ids) => vinkGeleverd(ids, `${ids.length} ${ids.length === 1 ? tx('regel') : tx('regels')}`)} onBewerk={openBewerk} onVervallen={vervallen} alleenLezen={test} /></LijstKaart>}
                {!isLoading && toonV2Bord && <InternGroepV2 vestiging={vestiging} losse={internZicht.map((s) => ({ id: s.id, naam: s.naam, aantal: Number(s.aantal), eenheid: s.eenheid }))} onLosseWeg={(id) => verwijderen.mutate(id)} />}
                {!isLoading && <InternBestellen vestiging={vestiging} aan={internAan} bestaande={internRegels} losseKaart={internKaart} />}
                {open.length > 0 && <LijstKaart kop={<KaartKop icoon={ClipboardList} titel={tx('Per leverancier')} />}>{leveranciersTabel}</LijstKaart>}
            </div>
      </div>

      <DetailLade open={!!bewerk} onOpenChange={(o) => !o && setBewerk(null)} titel={bewerk?.naam}>
          <div className="space-y-4">
            {bewerk && <Stappen stappen={['Op bord', 'Besteld', 'Geleverd']} huidig={bewerk.status === 'geleverd' ? 2 : bewerk.status === 'besteld' ? 1 : 0} />}
            {bewerk && <RegelInfo info={regelInfo(bewerk)} detail />}
            <div className="space-y-2">
              {bewerkVormId && vormById.get(bewerkVormId)
                ? <Stepper waarde={bewerkAantal} onChange={setBewerkAantal} eenheid={eenheidLabel(vormById.get(bewerkVormId)!.eenheid, bewerkAantal)} />
                : <Stepper waarde={bewerkAantal} onChange={setBewerkAantal} {...(bewerkVormen.length > 0 ? { eenheid: '', uit: true } : {})} />}
              {bewerkVormId && vormById.get(bewerkVormId) && <VerpakkingRegel vorm={vormById.get(bewerkVormId)!} aantal={bewerkAantal} />}
            </div>
            {!koppelModus && (bewerkVormen.length > 1 || (bewerkVormen.length > 0 && !bewerkVormId)) && (
              <VormKeuze
                vormen={bewerkVormen}
                gekozen={bewerkVormId}
                leveranciers={leveranciers}
                onKies={(v) => { if (bewerkVormId && v.id !== bewerkVormId) setBewerkAantal(null); setBewerkVormId(v.id); setBewerkSoort(v.eenheid); }}
              />
            )}
            {!koppelModus && (!bewerk?.artikel_id || bewerkVormen.length === 0) && <SoortKeuze waarde={bewerkSoort} onChange={setBewerkSoort} />}
            {koppelModus && bewerk && <KoppelPaneel
              key={`${bewerk.id}-${koppelTab}`}
              vestiging={vestiging}
              beginNaam={bewerk.naam}
              startTab={koppelTab}
              leveranciers={leveranciers}
              leveranciersKeuze={leverancierKeuze}
              isManager={isManager}
              zoek={zoekBordSuggesties}
              bereidVormen={metBlokkade}
              kanOpslaan={bewerkAantal != null}
              bezig={koppelen.isPending || artikelAanmaken.isPending || wijzig.isPending}
              beginNieuw={{ eenheid: (SOORTEN as readonly string[]).includes(bewerk.eenheid) ? bewerk.eenheid : null }}
              renderVormKeuze={(vormenLijst, gekozenId, onKies) => <VormKeuze vormen={vormenLijst} gekozen={gekozenId} leveranciers={leveranciers} onKies={onKies} />}
              renderSoortKeuze={(waarde, onChange) => <SoortKeuze waarde={waarde} onChange={onChange} />}
              onKoppel={koppelBestaand}
              onAanmaken={maakEnKoppel}
            />}
            {!koppelModus && <Button
              size="touch"
              className="w-full"
              disabled={bewerkAantal == null || (bewerkVormen.length > 0 && !bewerkVormId)}
              onClick={() => {
                if (!bewerk || bewerkAantal == null) return;
                const controleren = !!regelInfo(bewerk)?.eenheid_controleren;
                const eenh = bewerkSoort ?? 'stuks';
                const v = bewerkVormId ? vormById.get(bewerkVormId) : undefined;
                let vorm: { artikel_vorm_id: string | null; leverancier_id: string | null; eenheid_controleren?: boolean } | undefined;
                if (v && v.eenheid === eenh) {
                  if (v.id !== bewerk.artikel_vorm_id || controleren) vorm = controleren ? { artikel_vorm_id: v.id, leverancier_id: v.leverancier_id, eenheid_controleren: false } : { artikel_vorm_id: v.id, leverancier_id: v.leverancier_id };
                } else if (bewerk.artikel_vorm_id || v) {
                  // Eenheid past niet bij de vorm: koppeling met vorm vervalt, artikel en leverancier blijven.
                  vorm = { artikel_vorm_id: null, leverancier_id: v?.leverancier_id ?? bewerk.leverancier_id };
                }
                wijzig.mutate({
                  id: bewerk.id, aantal: bewerkAantal, eenheid: bewerkSoort ?? 'stuks',
                  vorm,
                });
                setBewerk(null);
              }}
            >
              {tx('Opslaan')}
            </Button>}
          </div>
      </DetailLade>
      <BesteldDialoog
        groep={besteldGroep}
        leverdatum={besteldGroep ? leverdagVoor(leverancierIdVan(besteldGroep.regels[0])) : amsterdamVandaag}
        keuzes={besteldGroep ? eerstvolgendeLeverdagen(leverdagVoor(leverancierIdVan(besteldGroep.regels[0])), amsterdamVandaag, plusDagenYmd(amsterdamVandaag, 30), (dag) => isOpen(parseYmd(dag))) : []}
        minDatum={amsterdamVandaag}
        maxDatum={plusDagenYmd(amsterdamVandaag, 30)}
        bezig={markeerBesteldRegels.isPending}
        onSluiten={() => setBesteldGroep(null)}
        onBevestig={rondBestellingAf}
      />
    </SidebarLayout>
  );
}
