import { taalTag } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, Check, ClipboardList, Plus, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  RouteArtikel,
  useRouteArtikelen,
  useSaveTelregel,
  useStartTelronde,
  useTelregels,
  useTelronde,
  vandaagNL,
} from '@/hooks/useBestelronde';
import {
  bestellijstTekst,
  DashboardRoute,
  ROUTE_STATUS_LABEL,
  useBesteldMarkeren,
  useConceptOrder,
  useInkoopVersturen,
  useInternVersturen,
  useIsBeheerder,
  useRegelAantal,
  useRegelVerwijderen,
  useRouteDashboard,
  useTellingAfronden,
  useTellingHeropenen,
  useVoorstelDraaien,
} from '@/hooks/useVoorraadModule';

import { ExtraBestellenDialog } from '@/components/voorraad/ExtraBestellenDialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { telwoord } from '@/lib/hoeveelheid';

const STATUS_KLEUR: Record<string, string> = {
  te_tellen: 'bg-muted text-muted-foreground',
  telling_open: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
  niets_nodig: 'bg-muted text-muted-foreground',
  concept: 'bg-primary/10 text-primary',
  onderweg: 'bg-primary/10 text-primary',
};

export default function VoorraadBestellen() {
  useTaalVersie();
  const isMobile = useIsMobile();
  const { userLocation } = useUserLocation();
  const navigate = useNavigate();
  const datum = vandaagNL();
  const [routeKey, setRouteKey] = useState<string | null>(null);
  const [extraOpen, setExtraOpen] = useState(false);

  const { data: routes = [], isLoading, refetch } = useRouteDashboard(userLocation ?? undefined, datum);
  const voorstel = useVoorstelDraaien();
  const gedraaid = useRef(false);

  // Voorstel één keer per bezoek bijwerken; de cron doet dit ook, dit is de vangnet-run.
  useEffect(() => {
    if (!userLocation || gedraaid.current) return;
    gedraaid.current = true;
    voorstel.mutateAsync({ vestiging: userLocation, datum }).catch(() => {
      /* stil: de lijst blijft bruikbaar, cron draait later opnieuw */
    });
  }, [userLocation, datum]);

  const route = routes.find((r) => r.key === routeKey) ?? null;

  if (!userLocation) {
    return (
      <SidebarLayout>
        <div className="p-6 text-muted-foreground">{tx('Vestiging onbekend.')}</div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className={isMobile ? 'page-stack min-w-0 max-w-full !p-0 pb-24' : 'page-stack max-w-5xl pb-24'}>
        <div className={isMobile ? 'flex min-w-0 items-center gap-2' : 'flex items-center gap-3'}>
          {route && (
            <Button variant="ghost" size={isMobile ? 'touch-icon' : 'icon'} onClick={() => setRouteKey(null)} aria-label={tx('Terug')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div className={isMobile ? 'min-w-0 flex-1' : 'flex-1'}>
            {route && <h2 className={isMobile ? 'truncate font-semibold text-foreground' : 'text-lg font-semibold text-foreground'}>{route.naam}</h2>}
            <p className="text-sm text-muted-foreground">
              {userLocation} ·{' '}
              {new Date(`${datum}T12:00:00`).toLocaleDateString(taalTag(), {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
          </div>
          {!route && (
            <Button variant="outline" className="h-11" onClick={() => setExtraOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              {tx('Extra')}
            </Button>
          )}
        </div>

        {!route && (
          <>
            {isLoading && <Card className="p-4 text-sm">{tx('Laden…')}</Card>}
            {!isLoading && routes.length === 0 && (
              <Card className="p-4 text-sm text-muted-foreground">
                {tx('Nog geen routes ingesteld. Voeg leveranciers en besteldagen toe via Instellingen → Voorraadketen.')}
              </Card>
            )}

            {routes.some((r) => r.vandaag) && (
              <h2 className="text-sm font-medium text-muted-foreground pt-2">{tx('Vandaag aan de beurt')}</h2>
            )}
            <div className="space-y-2">
              {routes
                .filter((r) => r.vandaag)
                .map((r) => (
                  <RouteKaart key={r.key} route={r} onClick={() => setRouteKey(r.key)} />
                ))}
            </div>

            {routes.some((r) => !r.vandaag) && (
              <h2 className="text-sm font-medium text-muted-foreground pt-4">{tx('Overige routes')}</h2>
            )}
            <div className="space-y-2">
              {routes
                .filter((r) => !r.vandaag)
                .map((r) => (
                  <RouteKaart key={r.key} route={r} onClick={() => setRouteKey(r.key)} />
                ))}
            </div>
          </>
        )}

        {route && (
          <RouteDetail
            route={route}
            vestiging={userLocation}
            datum={datum}
            onVernieuw={() => refetch()}
            onNaarOnderweg={() => navigate('/voorraad/onderweg')}
          />
        )}
      </div>

      <ExtraBestellenDialog
        open={extraOpen}
        onOpenChange={setExtraOpen}
        vestiging={userLocation}
        routes={routes}
      />
    </SidebarLayout>
  );
}

function RouteKaart({ route, onClick }: { route: DashboardRoute; onClick: () => void }) {
  useTaalVersie();
  const isMobile = useIsMobile();
  return (
    <button onClick={onClick} className="w-full text-left">
      <Card className={isMobile ? 'flex min-h-12 min-w-0 items-center gap-2 p-3 hover:bg-muted/40' : 'p-4 flex items-center gap-3 hover:bg-muted/40 min-h-[72px]'}>
        {route.type === 'leverancier' ? (
          <Truck className="h-5 w-5 text-muted-foreground shrink-0" />
        ) : (
          <ClipboardList className="h-5 w-5 text-muted-foreground shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">{route.naam}</div>
          <div className={isMobile ? 'truncate text-xs text-muted-foreground' : 'text-xs text-muted-foreground'}>
            {telwoord(route.artikelen, 'artikel', 'artikelen')}
            {route.deadline ? tx('· deadline {{v0}}', { v0: route.deadline.slice(0, 5) }) : ''}
            {route.conceptRegels > 0 ? tx('· {{v0}} op het voorstel', { v0: route.conceptRegels }) : ''}
            {route.onderweg > 0 ? tx('· {{v0}} onderweg', { v0: route.onderweg }) : ''}
          </div>
        </div>
        <Badge className={`${STATUS_KLEUR[route.status]} border-0${isMobile ? ' shrink-0 whitespace-nowrap' : ''}`}>{ROUTE_STATUS_LABEL[route.status]}</Badge>
      </Card>
    </button>
  );
}

function RouteDetail({
  route,
  vestiging,
  datum,
  onVernieuw,
  onNaarOnderweg,
}: {
  route: DashboardRoute;
  vestiging: string;
  datum: string;
  onVernieuw: () => void;
  onNaarOnderweg: () => void;
}) {
  useTaalVersie();
  const isMobile = useIsMobile();
  const { data: telronde } = useTelronde(vestiging, route as any, datum);
  const { data: artikelen = [], isLoading } = useRouteArtikelen(vestiging, route as any);
  const { data: regels } = useTelregels(telronde?.id);
  const { data: concept } = useConceptOrder(route, vestiging);
  const { data: isBeheerder } = useIsBeheerder();
  const startRonde = useStartTelronde();
  const saveRegel = useSaveTelregel();
  const voorstel = useVoorstelDraaien();
  const wijzigAantal = useRegelAantal();
  const verwijderRegel = useRegelVerwijderen();
  const internVersturen = useInternVersturen();
  const afronden = useTellingAfronden();
  const heropenen = useTellingHeropenen();
  const inkoopVersturen = useInkoopVersturen();
  const besteldMarkeren = useBesteldMarkeren();

  const geteld = regels ? regels.size : 0;
  const voortgang = artikelen.length ? Math.round((geteld / artikelen.length) * 100) : 0;
  const nietGeteld = useMemo(
    () => artikelen.filter((a) => !regels?.has(a.artikel_id)).map((a) => a.naam),
    [artikelen, regels],
  );
  const afgerond = telronde?.status === 'afgerond';
  const dicht = route.rondeDicht;
  const [gekopieerd, setGekopieerd] = useState(false);


  const opslaan = async (artikel: RouteArtikel, waarde: string) => {
    // Na een geplaatste bestelling is de ronde definitief dicht: tellen start een nieuwe ronde.
    let rondeId = afgerond && dicht ? undefined : telronde?.id;
    if (!rondeId) {
      try {
        const nieuw = await startRonde.mutateAsync({ vestiging, route: route as any, datum });
        rondeId = nieuw.id;
      } catch (e: any) {
        toast.error(tx('Tellen starten mislukt'), { description: e.message });
        return;
      }
    }

    const aantal = Number(waarde.replace(',', '.'));
    if (!Number.isFinite(aantal)) return;
    try {
      await saveRegel.mutateAsync({ telrondeId: rondeId!, artikel, aantal });
      onVernieuw();
    } catch (e: any) {
      toast.error(tx('Opslaan mislukt'), { description: e.message });
    }
  };

  const klaarMetTellen = async () => {
    if (!telronde?.id) {
      toast.error(tx('Er is nog niets geteld'));
      return;
    }
    try {
      await afronden.mutateAsync({ telrondeId: telronde.id, vestiging, datum });
      toast.success(tx('Telling afgerond — bekijk het voorstel'));
      onVernieuw();
    } catch (e: any) {
      toast.error(tx('Afronden mislukt'), { description: e.message });
    }
  };

  return (
    <div className={isMobile ? 'min-w-0 space-y-4 [&_button]:min-h-11 [&_button]:min-w-11 [&_button]:whitespace-normal' : 'space-y-4'}>
      <Card className="p-4 space-y-2">
        <div className={isMobile ? 'flex min-w-0 flex-wrap items-center justify-between gap-2 text-sm' : 'flex items-center justify-between text-sm'}>
          <span>
            {tx('{{v0}} van {{v1}} geteld', { v0: geteld, v1: artikelen.length })}
          </span>
          <Badge className={`${STATUS_KLEUR[route.status]} border-0`}>{ROUTE_STATUS_LABEL[route.status]}</Badge>
        </div>
        <Progress value={voortgang} />
        <p className="text-xs text-muted-foreground">
          {afgerond
            ? dicht
              ? tx('Deze ronde is besteld en daarmee klaar. Nieuw tellen start een nieuwe ronde.')
              : tx('Telling afgerond. Hieronder staat het voorstel.')
            : tx('Vul in wat er nog staat. Klaar? Rond de telling onderaan af.')}
        </p>
        {afgerond && !dicht && (
          <Button
            variant="outline"
            className="w-full h-12"
            disabled={heropenen.isPending}
            onClick={() =>
              heropenen
                .mutateAsync(telronde.id)
                .then(() => onVernieuw())
                .catch((e) => toast.error(tx('Verder tellen mislukt'), { description: e.message }))
            }
          >
            {tx('Verder tellen')}
          </Button>
        )}
      </Card>


      {isLoading && <Card className="p-4 text-sm">{tx('Laden…')}</Card>}
      {!isLoading && artikelen.length === 0 && (
        <Card className="p-4 text-sm text-muted-foreground">
          {tx('Geen artikelen op deze route. Koppel ze via Instellingen → Voorraadketen.')}
        </Card>
      )}

      <div className="space-y-2">
        {artikelen.map((a) => {
          const regel = regels?.get(a.artikel_id);
          return (
            <Card key={a.artikel_id} className={isMobile ? 'flex min-h-12 min-w-0 items-center gap-2 p-3' : 'p-3 flex items-center gap-3'}>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{a.naam}</div>
                <div className="text-xs text-muted-foreground">
                  {tx('Bestelgrens {{v0}} · aanvullen tot {{v1}} {{v2}}', { v0: a.min_voorraad, v1: a.max_voorraad, v2: a.basis_eenheid_code })}
                </div>
                {a.conversie_ontbreekt && (
                  <div className={isMobile ? 'mt-1 flex items-center gap-1 break-words text-xs text-amber-600' : 'flex items-center gap-1 text-xs text-amber-600 mt-1'}>
                    <AlertTriangle className={isMobile ? 'h-4 w-4 shrink-0' : 'h-4 w-4'} />
                    {tx('Omrekening ontbreekt — staat op de fixlijst')}
                  </div>
                )}
              </div>
              <div className={isMobile ? 'flex shrink-0 items-center gap-1' : 'flex items-center gap-2'}>
                <Input
                  type="number"
                  inputMode="decimal"
                  defaultValue={regel?.geteld_aantal ?? ''}
                  disabled={afgerond && !dicht}

                  onBlur={(e) => e.target.value !== '' && opslaan(a, e.target.value)}
                  className={isMobile ? 'h-11 w-16 text-right text-base tabular-nums' : 'w-24 h-12 text-lg text-right'}
                />
                <span className={isMobile ? 'w-8 break-words text-xs text-muted-foreground' : 'w-12 text-sm text-muted-foreground'}>{a.tel_eenheid_code}</span>
                {regel && <Check className={isMobile ? 'h-4 w-4 shrink-0 text-primary' : 'h-5 w-5 text-primary'} />}
              </div>
            </Card>
          );
        })}
      </div>

      {!afgerond && artikelen.length > 0 && (
        <Button
          size="lg"
          className="w-full h-14"
          disabled={afronden.isPending || geteld === 0}
          onClick={klaarMetTellen}
        >
          {tx('Klaar met tellen')}
        </Button>
      )}
      {!afgerond && geteld > 0 && nietGeteld.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          {tx('{{v0}} nog niet geteld — die blijven straks als "niet geteld" staan.', { v0: telwoord(nietGeteld.length, 'artikel', 'artikelen') })}
        </p>
      )}

      {afgerond && (
      <Card className="p-4 space-y-3">

        <div className={isMobile ? 'flex flex-wrap items-center justify-between gap-2' : 'flex items-center justify-between'}>
          <h2 className="font-semibold">{tx('Wat wordt besteld')}</h2>
          {concept?.leverdatum && (
            <span className="text-sm text-muted-foreground">
              {tx('levering {{v0}}', { v0: new Date(`${concept.leverdatum}T12:00:00`).toLocaleDateString(taalTag(), {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              }) })}
            </span>
          )}
        </div>

        {!concept && (
          <p className="text-sm text-muted-foreground">
            {tx('Nog niets nodig op deze route — alles zit boven de bestelgrens.')}
          </p>
        )}

        {concept?.regels.map((r) => (
          <div key={r.id} className={isMobile ? 'flex min-h-12 min-w-0 items-center gap-2 border-b border-border py-2 last:border-0' : 'flex items-center gap-3 border-b border-border last:border-0 py-2'}>
            <div className="flex-1 min-w-0">
              <div className="truncate">{r.omschrijving}</div>
              <div className="text-xs text-muted-foreground">
                {r.bron === 'handmatig' ? tx('Handmatig toegevoegd') : tx('Voorstel')}
                {r.handmatig_aangepast && r.bron !== 'handmatig' ? tx('· aangepast') : ''}
              </div>
            </div>
            <Input
              type="number"
              inputMode="decimal"
              defaultValue={r.aantal}
              className={isMobile ? 'h-11 w-16 shrink-0 text-right text-base tabular-nums' : 'w-24 h-12 text-lg text-right'}
              onBlur={(e) => {
                const waarde = Number(e.target.value.replace(',', '.'));
                if (!Number.isFinite(waarde) || waarde === r.aantal) return;
                wijzigAantal
                  .mutateAsync({ type: concept.type, regelId: r.id, aantal: waarde })
                  .catch((err) => toast.error(tx('Aanpassen mislukt'), { description: err.message }));
              }}
            />
            <span className={isMobile ? 'w-8 shrink-0 break-words text-xs text-muted-foreground' : 'w-12 text-sm text-muted-foreground'}>{r.eenheid}</span>
            {isBeheerder && (
              <Button
                variant="ghost"
                size={isMobile ? 'touch' : 'sm'}
                className={isMobile ? 'shrink-0 px-2' : undefined}
                onClick={() =>
                  verwijderRegel
                    .mutateAsync({ type: concept.type, regelId: r.id })
                    .catch((err) => toast.error(tx('Verwijderen mislukt'), { description: err.message }))
                }
              >
                {tx('Weg')}
              </Button>
            )}
          </div>
        ))}

        {concept && nietGeteld.length > 0 && (
          <div className="rounded-polar bg-amber-50 dark:bg-amber-950/30 p-3 text-xs">
            <span className="font-medium">{tx('Nog niet geteld ({{v0}}):', { v0: nietGeteld.length })} </span>
            {nietGeteld.join(', ')}
          </div>
        )}

        {concept && concept.type === 'intern' && (
          <Button
            size="lg"
            className="w-full h-14"
            disabled={internVersturen.isPending || concept.regels.length === 0}
            onClick={() =>
              internVersturen
                .mutateAsync(concept.id)
                .then(() => {
                  toast.success('Aanvraag verstuurd naar ' + concept.titel);
                  onVernieuw();
                  onNaarOnderweg();
                })
                .catch((e) => toast.error(tx('Versturen mislukt'), { description: e.message }))
            }
          >
            {tx('Stuur naar {{v0}}', { v0: concept.titel })}
          </Button>
        )}

        {concept && concept.type === 'inkoop' && (route.kanaal === 'portal' || route.kanaal === 'mail') && (
          <div className="space-y-2">
            {!gekopieerd ? (
              <Button
                size="lg"
                className="w-full h-14"
                disabled={concept.regels.length === 0}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(bestellijstTekst(concept, vestiging));
                    setGekopieerd(true);
                    toast.success(tx('Bestellijst gekopieerd — plak hem in de portal of de mail'));
                  } catch {
                    toast.error(tx('Kopiëren mislukt — selecteer de lijst handmatig'));
                  }
                }}
              >
                {tx('Kopieer bestellijst')}
              </Button>
            ) : (
              <Button
                size="lg"
                className="w-full h-14"
                disabled={besteldMarkeren.isPending}
                onClick={() =>
                  besteldMarkeren
                    .mutateAsync(concept.id)
                    .then(() => {
                      toast.success(tx('Genoteerd als besteld'));
                      onVernieuw();
                      onNaarOnderweg();
                    })
                    .catch((e) => toast.error(tx('Markeren mislukt'), { description: e.message }))
                }
              >
                {tx('Gemarkeerd als besteld')}
              </Button>
            )}
          </div>
        )}

        {concept && concept.type === 'inkoop' && route.kanaal === 'api' && (
          <div className="space-y-2">
            <Button
              size="lg"
              className="w-full h-14"
              disabled={!isBeheerder || inkoopVersturen.isPending || concept.regels.length === 0}
              onClick={() =>
                inkoopVersturen
                  .mutateAsync(concept.id)
                  .then(() => {
                    toast.success('Bestelling verstuurd naar ' + concept.titel);
                    onVernieuw();
                    onNaarOnderweg();
                  })
                  .catch((e) => toast.error(tx('Versturen mislukt'), { description: e.message }))
              }
            >
              {tx('Verstuur naar {{v0}}', { v0: concept.titel })}
            </Button>
            {!isBeheerder && (
              <p className="text-xs text-muted-foreground text-center">{tx('Een manager verstuurt deze bestelling.')}</p>
            )}
          </div>
        )}

        {concept && concept.type === 'inkoop' && !['portal', 'mail', 'api'].includes(route.kanaal ?? '') && (
          <div className="text-sm text-muted-foreground">
            {tx('Er staat nog geen bestelkanaal bij deze leverancier. Stel dat in via Instellingen → Voorraadketen.')}
          </div>
        )}
      </Card>
      )}
    </div>
  );

}
