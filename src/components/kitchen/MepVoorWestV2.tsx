import { useTranslation } from 'react-i18next';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { KeukenBronTekst, KeukenBronOptie } from './KeukenBronTekst';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useState } from 'react';
import { MepInklapKop, useAutoInklap } from '@/components/kitchen/MepInklapKop';
import { Warehouse } from 'lucide-react';
import { toast } from 'sonner';
import { useFase2VlagAan } from '@/hooks/useOntvangstV2';
import { KaartKop, Bevestig, InklapGroep, LijstKaart } from '@/components/pura/patronen';
import { StatusBadge } from '@/components/pura/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AantalStapper } from '@/components/kitchen/AantalStapper';
import { foutTekst } from '@/hooks/useInterneLevering';
import {
  useInterneV2Aanvragen, useInterneV2Annuleren, useInterneV2Inplannen, useInterneV2Klaarzetten, useInterneV2Koppelen,
  useInterneV2Meegegeven, useInterneV2Producten,
} from '@/hooks/useInterneLeveringV2';
import {
  aantalRegel, annuleerMelding, annuleerTekst, INTERNE_LEVERING_V2, leverdagTekst, magAnnuleren, mepRegels, meldingInplannenOpTest, meldingUitInplanFout,
  MEP_TITEL, nogMeeTeGeven, nogTeAnnuleren, nogTeVerdelen, statusWeergave, uitvoeringGeblokkeerd, v2MepZichtbaar,
  vandaagAmsterdam, type Aanvraag,
} from '@/lib/interneLeveringV2';

type Modus = 'mep' | 'voorraad' | 'koppel' | null;

export function MepVoorWestV2Kaart({
  regels, producten, gekozenDag, vandaag, vestiging, bezig,
  onInplannen, onKlaarzetten, onMeegeven, onKoppelen, onAnnuleren,
}: {
  regels: Aanvraag[];
  producten: { id: string; naam: string }[];
  gekozenDag: string | null;
  vandaag: string;
  vestiging?: string | null;
  bezig?: boolean;
  onInplannen: (a: Aanvraag, aantal: number, mepDatum: string, leverdag: string) => Promise<unknown>;
  onKlaarzetten: (a: Aanvraag, aantal: number, leverdag: string, meegeven: boolean) => Promise<unknown>;
  onMeegeven: (a: Aanvraag, aantal: number) => Promise<unknown>;
  onKoppelen: (a: Aanvraag, productId: string) => Promise<unknown>;
  onAnnuleren: (a: Aanvraag, aantal: number) => Promise<unknown>;
}) {
  useTaalVersie();
  const open = mepRegels(regels, gekozenDag);
  const isWest = vestiging === 'West';
  const modusIpad = useTakenApparaat();
  const { t } = useTranslation(undefined, { lng: isMidslandKeuken(vestiging, modusIpad) ? undefined : 'nl' });
  const inklap = useAutoInklap(`mep-v2:${vestiging ?? ''}`, open.length, !isWest);
  const afgerond = regels.filter((r) => !open.some((o) => o.id === r.id));
  const nieuw = open.filter((r) => statusWeergave(r, vandaag).nieuw).length;
  const [openId, setOpenId] = useState<string | null>(null);
  const [modus, setModus] = useState<Modus>(null);
  const [aantal, setAantal] = useState(1);
  const [mepDatum, setMepDatum] = useState(gekozenDag && gekozenDag >= vandaag ? gekozenDag : vandaag);
  const [leverdag, setLeverdag] = useState(vandaag);
  const [productId, setProductId] = useState(producten[0]?.id ?? '');
  const [inplanFout, setInplanFout] = useState<string | null>(null);
  const [annuleren, setAnnuleren] = useState<Aanvraag | null>(null);
  const zonderMep = meldingInplannenOpTest(vestiging);
  const kanInplannen = open.some((a) => !uitvoeringGeblokkeerd(a) && nogTeVerdelen(a) > 0);
  const melding = (zonderMep && kanInplannen) ? zonderMep : inplanFout;

  const start = (a: Aanvraag, volgende: Modus) => {
    setOpenId(a.id);
    setModus(volgende);
    setAantal(Math.max(1, volgende === 'mep' || volgende === 'voorraad' ? nogTeVerdelen(a) : nogMeeTeGeven(a)));
    setProductId(producten[0]?.id ?? '');
  };

  const klaar = async (a: Aanvraag, meegeven: boolean) => {
    try {
      await onKlaarzetten(a, aantal, leverdag, meegeven);
      setOpenId(null);
      toast.success(meegeven ? tx('{{v0}} staat klaar en is meegegeven', { v0: a.naam }) : tx('{{v0}} staat klaar', { v0: a.naam }));
    } catch (e) {
      toast.error(foutTekst(e));
    }
  };

  return (
    <LijstKaart kop={isWest
      ? <KaartKop icoon={Warehouse} titel={MEP_TITEL} teller={open.length} />
      : <MepInklapKop icoon={Warehouse} titel={MEP_TITEL} teller={open.length} open={inklap.open} nieuw={inklap.nieuw} onWissel={inklap.wissel} />}>
      {(isWest || inklap.open) && <>
      <p className="px-4 pb-1 pt-3 text-sm text-muted-foreground lg:px-6">
        {tx('Alle open aanvragen, los van de dag die je hierboven koos.{{v0}}', { v0: nieuw > 0 ? ` ${nieuw} nieuw.` : '' })}
      </p>
      {melding && <p role="alert" className="px-4 pb-2 text-sm text-foreground lg:px-6">{melding}</p>}
      {open.length === 0 && <p className="px-4 py-4 text-sm text-muted-foreground lg:px-6">{tx('Geen open aanvragen.')}</p>}
      <div className="divide-y divide-border">
        {open.map((a) => {
          const status = statusWeergave(a, vandaag);
          const geblokkeerd = uitvoeringGeblokkeerd(a);
          const formulier = openId === a.id;
          return (
            <div key={a.id} className="space-y-2 px-4 py-3 lg:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-words font-medium text-foreground"><KeukenBronTekst kind="interne-aanvraag" id={a.id} versie={JSON.stringify([a.naam, a.vrije_naam, a.notitie])} veld="naam" bron={a.naam} /></span>
                <StatusBadge tone={status.toon}>{status.label}</StatusBadge>
                {status.nieuw && <StatusBadge tone="brand">{tx('Nieuw')}</StatusBadge>}
                {status.verstreken && <StatusBadge tone="warning">{tx('Levermoment verstreken')}</StatusBadge>}
              </div>
              <p className="text-sm text-muted-foreground">
                {aantalRegel(a)}
                {a.vrije_naam && a.product_id && <> · {t('mep.aangevraagdAls')} <KeukenBronTekst kind="interne-aanvraag" id={a.id} versie={JSON.stringify([a.naam, a.vrije_naam, a.notitie])} veld="vrije_naam" bron={a.vrije_naam} /></>}
                {a.gewenste_leverdag && ` · ${t('mep.gewenst')} ${leverdagTekst(a.gewenste_leverdag)}`}
                {a.verwachte_leverdag && ` · ${t('mep.verwacht')} ${leverdagTekst(a.verwachte_leverdag)}`}
              </p>
              <div className="flex flex-wrap gap-2">
                {geblokkeerd ? (
                  <Button type="button" size="touch" aria-label={tx('Koppelen {{v0}}', { v0: a.naam })} onClick={() => start(a, 'koppel')}>{tx('Artikel koppelen')}</Button>
                ) : (
                  <>
                    {nogTeVerdelen(a) > 0 && !zonderMep && (
                      <Button type="button" size="touch" aria-label={tx('Inplannen {{v0}}', { v0: a.naam })} onClick={() => start(a, 'mep')}>{tx('Inplannen op MEP')}</Button>
                    )}
                    {nogTeVerdelen(a) > 0 && (
                      <Button type="button" size="touch" variant="outline" aria-label={tx('Klaarzetten {{v0}}', { v0: a.naam })} onClick={() => start(a, 'voorraad')}>{tx('Uit voorraad klaarzetten')}</Button>
                    )}
                    {nogMeeTeGeven(a) > 0 && (
                      <Button type="button" size="touch" variant="outline" aria-label={tx('Meegegeven {{v0}}', { v0: a.naam })} disabled={bezig} onClick={() => {
                        onMeegeven(a, nogMeeTeGeven(a)).then(() => toast.success(tx('{{v0}} meegegeven', { v0: a.naam }))).catch((e) => toast.error(foutTekst(e)));
                      }}>
                        {tx('Meegegeven')}
                      </Button>
                    )}
                  </>
                )}
                {magAnnuleren(a) && (
                  <Button type="button" size="touch" variant="ghost" aria-label={tx('Annuleren {{v0}}', { v0: a.naam })} onClick={() => setAnnuleren(a)}>
                    {tx('Annuleren')}
                  </Button>
                )}
              </div>
              {formulier && modus === 'koppel' && (
                <div className="flex flex-wrap items-center gap-2">
                  {producten.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tx('Maak het artikel eerst intern beschikbaar.')}</p>
                  ) : (
                    <>
                      <select value={productId} onChange={(e) => setProductId(e.target.value)} aria-label={tx('Artikel voor {{v0}}', { v0: a.naam })} className="h-11 min-w-[12rem] flex-1 rounded-polar-lg border border-input bg-background px-2 text-base">
                        {producten.map((p) => <KeukenBronOptie key={p.id} value={p.id} kind="interne-artikel" id={p.id} versie={p.naam} veld="naam" bron={p.naam} />)}
                      </select>
                      <Button type="button" size="touch" aria-label={tx('Bevestig koppeling {{v0}}', { v0: a.naam })} disabled={bezig || !productId} onClick={async () => {
                        try {
                          await onKoppelen(a, productId);
                          setOpenId(null);
                          toast.success(tx('{{v0}} is gekoppeld', { v0: a.naam }));
                        } catch (e) {
                          toast.error(foutTekst(e));
                        }
                      }}>{tx('Koppelen')}</Button>
                    </>
                  )}
                </div>
              )}
              {formulier && (modus === 'mep' || modus === 'voorraad') && (
                <div className="flex flex-wrap items-center gap-2">
                  <AantalStapper waarde={aantal} min={1} max={Math.max(1, nogTeVerdelen(a))} eenheid={a.eenheid} label={tx('Aantal {{v0}} {{v1}}', { v0: modus, v1: a.naam })} onChange={setAantal} />
                  {modus === 'mep' && (
                    <Input type="date" value={mepDatum} min={vandaag} onChange={(e) => { setMepDatum(e.target.value); if (!leverdag || leverdag < e.target.value) setLeverdag(e.target.value); }} aria-label={tx('MEP-dag {{v0}}', { v0: a.naam })} className="h-11 w-[11rem] text-base" />
                  )}
                  <Input type="date" value={leverdag} min={vandaag} onChange={(e) => setLeverdag(e.target.value)} aria-label={tx('Verwachte leverdag {{v0}}', { v0: a.naam })} className="h-11 w-[11rem] text-base" />
                  {modus === 'mep' ? (
                    <Button type="button" size="touch" aria-label={tx('Bevestig inplannen {{v0}}', { v0: a.naam })} disabled={bezig} onClick={async () => {
                      try {
                        await onInplannen(a, aantal, mepDatum, leverdag);
                        setOpenId(null);
                        setInplanFout(null);
                        toast.success(tx('{{v0}} staat op de MEP', { v0: a.naam }));
                      } catch (e) {
                        const netjes = meldingUitInplanFout(e);
                        if (netjes) setInplanFout(netjes);
                        else toast.error(foutTekst(e));
                      }
                    }}>{tx('Inplannen')}</Button>
                  ) : (
                    <>
                      <Button type="button" size="touch" aria-label={tx('Bevestig klaarzetten {{v0}}', { v0: a.naam })} disabled={bezig} onClick={() => klaar(a, false)}>{tx('Klaarzetten')}</Button>
                      <Button type="button" size="touch" variant="outline" aria-label={tx('Klaarzetten en meegeven {{v0}}', { v0: a.naam })} disabled={bezig} onClick={() => klaar(a, true)}>{tx('Klaarzetten en meegeven')}</Button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Bevestig
        open={!!annuleren}
        onOpenChange={(openDialog) => !openDialog && setAnnuleren(null)}
        titel={annuleren ? `${annuleren.naam} annuleren?` : tx('Annuleren')}
        tekst={annuleren ? annuleerTekst(annuleren) : ''}
        actie="Ja, annuleren"
        onBevestig={() => {
          const regel = annuleren;
          setAnnuleren(null);
          if (!regel) return;
          onAnnuleren(regel, nogTeAnnuleren(regel)).then((uit) => {
            toast.success(annuleerMelding(regel.naam, uit));
          }).catch((e) => toast.error(foutTekst(e)));
        }}
      />
      {afgerond.length > 0 && (
        <InklapGroep titel={tx('Afgerond')} aantal={afgerond.length}>
          <div className="divide-y divide-border border-t border-border">
            {afgerond.map((a) => (
              <div key={a.id} className="px-4 py-3 lg:px-6">
                <p className="font-medium text-foreground"><KeukenBronTekst kind="interne-aanvraag" id={a.id} versie={JSON.stringify([a.naam, a.vrije_naam, a.notitie])} veld="naam" bron={a.naam} /></p>
                <p className="text-sm text-muted-foreground">{aantalRegel(a)}</p>
              </div>
            ))}
          </div>
        </InklapGroep>
      )}
    </>}
    </LijstKaart>
  );
}

/** Open aanvragen voor de makende vestiging. De gekozen MEP-dag filtert deze lijst niet. */
export function MepVoorWestV2({ vestiging, gekozenDag }: { vestiging: string; gekozenDag: string | null }) {
  const vlag = useFase2VlagAan(vestiging || null, INTERNE_LEVERING_V2);
  const zichtbaar = v2MepZichtbaar(vestiging, vlag);
  const aanvragen = useInterneV2Aanvragen(zichtbaar ? vestiging : null, 'mep');
  const producten = useInterneV2Producten(zichtbaar ? vestiging : null);
  const inplannen = useInterneV2Inplannen();
  const klaarzetten = useInterneV2Klaarzetten();
  const mee = useInterneV2Meegegeven();
  const koppelen = useInterneV2Koppelen();
  const annuleren = useInterneV2Annuleren();
  if (!zichtbaar || aanvragen.data == null) return null;
  return (
    <MepVoorWestV2Kaart
      regels={aanvragen.data}
      producten={(producten.data ?? []).map((p) => ({ id: p.product_id, naam: p.naam }))}
      gekozenDag={gekozenDag}
      vandaag={vandaagAmsterdam()}
      vestiging={vestiging}
      bezig={inplannen.isPending || klaarzetten.isPending || mee.isPending || koppelen.isPending || annuleren.isPending}
      onInplannen={(a, aantal, mepDatum, leverdag) => inplannen.mutateAsync({ vestiging, id: a.id, aantal, mepDatum, leverdag })}
      onKlaarzetten={(a, aantal, leverdag, meegeven) => klaarzetten.mutateAsync({ vestiging, id: a.id, aantal, leverdag, meegeven })}
      onMeegeven={(a, aantal) => mee.mutateAsync({ vestiging, id: a.id, aantal })}
      onKoppelen={(a, productId) => koppelen.mutateAsync({ vestiging, aanvraagId: a.id, productId })}
      onAnnuleren={(a, aantal) => annuleren.mutateAsync({ vestiging, id: a.id, aantal })}
    />
  );
}
