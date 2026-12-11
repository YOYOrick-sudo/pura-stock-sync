import { tx, useTaalVersie } from '@/i18n/tx';
import { Fragment, useState } from 'react';
import { ClipboardList, Info, LayoutDashboard, ListChecks, Plus, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Afvinkrij } from '@/components/pura/canoniek';
import { GroepRij, KaartKop, LijstKaart, StatusDot, segmentTabsKlasse } from '@/components/pura/patronen';
import { PaginaBalk, RijMenu, RijMeta, StatusLabel, TabelVoet, ZoekVeld } from '@/components/pura/lijst';
import { FormKaart, GenummerdeStap, InstellingRij, KengetalVerdeling, Stappen } from '@/components/pura/blokken';

/* ===================== Start: welk type pagina? ===================== */

const TYPES = [
  { id: 'lijst', icoon: ClipboardList, get naam() { return tx('Lijstpagina'); }, get voorbeeld() { return tx('Bestellijst, Ingrediënten, Sollicitanten'); }, get blokken() { return tx('PaginaBalk · LijstKaart · GroepRij · RijMenu · StatusLabel · TabelVoet · DetailLade'); } },
  { id: 'werk', icoon: ListChecks, get naam() { return tx('Werklijst (afvinken)'); }, get voorbeeld() { return tx('Taken, MEP, Tellen'); }, get blokken() { return tx('Tabs · LijstKaart · vinkje links · InklapGroep "Klaar"'); } },
  { id: 'beheer', icoon: Settings, get naam() { return tx('Instellingen / beheer'); }, get voorbeeld() { return tx('Instellingen, templates, rollen'); }, get blokken() { return tx('InstellingRij · FormKaart · Bevestig'); } },
  { id: 'overzicht', icoon: LayoutDashboard, get naam() { return tx('Overzicht'); }, get voorbeeld() { return tx('Dashboard, Cijfers'); }, get blokken() { return tx('KengetalVerdeling · LijstKaart (max 5 rijen) · link naar module'); } },
];

export function StartKeuze() {
  useTaalVersie();
  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">{tx('Kies eerst welk type pagina je bouwt. Elk type heeft één recept hieronder.')}</p>
    <div className="grid gap-4 sm:grid-cols-2">{TYPES.map(({ id, icoon: I, naam, voorbeeld, blokken }) => <a key={id} href={`#recept-${id}`} className="space-y-2 rounded-polar-md border border-border p-4 transition-colors hover:bg-muted/50">
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground"><I className="h-5 w-5 text-primary" />{naam}</p>
      <p className="text-xs text-muted-foreground">{voorbeeld}</p>
      <p className="text-xs text-foreground">{blokken}</p>
    </a>)}</div>
    <div className="grid gap-4 sm:grid-cols-3">
      {[['Basis', tx('components/ui (shadcn): knop, invoer, tabel, tabs, badge.')], ['Bouwblokken', tx('components/pura: alles op deze pagina. Altijd eerst hier zoeken.')], ['Nooit', tx('Eigen kleuren, rounded-[..], components/polar, eigen H1, hover-only uitleg.')]].map(([t, d]) => <div key={t} className="space-y-1 rounded-polar-md bg-muted/50 p-4"><p className="text-sm font-semibold text-foreground">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>)}
    </div>
  </div>;
}

/* ===================== Recepten ===================== */

function Recept({ id, titel, opbouw, children }: { id: string; titel: string; opbouw: string[]; children: React.ReactNode }) {
  return <div id={`recept-${id}`} className="scroll-mt-24 space-y-3">
    <p className="text-sm font-semibold text-foreground">{titel}</p>
    <ol className="flex flex-wrap gap-2 text-xs text-muted-foreground">{opbouw.map((o, i) => <li key={o} className="rounded-full bg-muted px-2 py-1">{i + 1}. {o}</li>)}</ol>
    <div className="rounded-polar-md bg-background p-4">{children}</div>
  </div>;
}

const rijen = [
  { get lev() { return tx('Bidfood'); }, items: [['Tuinkers', '4', 'bak', '€ 12,40', 0], ['Courgette', '5', 'kg', '€ 9,75', 2]] },
  { get lev() { return tx('Boer & Chef'); }, items: [['Bloemkool', '2', 'stuks', '', 0]] },
] as const;

export function Recepten() {
  useTaalVersie();
  const [aan, setAan] = useState(true);
  return <div className="space-y-4">
    <Recept id="lijst" titel={tx('Lijstpagina')} opbouw={[tx('Paginabalk: tabs links, één primaire knop rechts'), tx('Lijstkaart met kop'), tx('Kolomkoppen één keer'), tx('Groepen als tussenrij'), tx('Voetregel met totaal'), 'Rij tikken = lade, rest in …']}>
      <div className="space-y-4">
        <PaginaBalk links={<Tabs defaultValue="a"><TabsList className={segmentTabsKlasse}><TabsTrigger value="a">{tx('Op het bord')} <span className="tabular-nums text-muted-foreground">3</span></TabsTrigger><TabsTrigger value="b">{tx('Onderweg')}</TabsTrigger></TabsList></Tabs>} actie={<Button size="touch" className="gap-1"><Plus className="h-4 w-4" />{tx('Product')}</Button>} />
        <LijstKaart kop={<KaartKop icoon={ClipboardList} titel={tx('Op het bord')} />}>
          <Table className="table-fixed [&_td]:px-2 [&_td]:py-1 [&_th]:h-9 [&_th]:px-2 [&_th]:text-xs">
            <TableHeader><TableRow><TableHead className="w-12 text-center">{tx('Besteld')}</TableHead><TableHead>{tx('Product')}</TableHead><TableHead className="w-20 text-right sm:w-24">{tx('Aantal')}</TableHead><TableHead className="w-0 !px-0 text-right sm:w-28 sm:!px-2"><span className="hidden sm:inline">{tx('Prijs')}</span></TableHead><TableHead className="w-12"><span className="sr-only">{tx('Acties')}</span></TableHead></TableRow></TableHeader>
            <TableBody>{rijen.map((g) => <Fragment key={g.lev}>
              <GroepRij kolommen={5} naam={g.lev} aantal={g.items.length} />
              {g.items.map(([n, a, e, p, laat]) => <TableRow key={n} className="cursor-pointer" onClick={() => toast(tx('{{v0}}: lade opent', { v0: n }))}>
                <TableCell className="!px-0" onClick={(ev) => ev.stopPropagation()}><label className="mx-auto flex h-11 w-11 items-center justify-center"><Checkbox aria-label={tx('{{v0}} besteld', { v0: n })} /></label></TableCell>
                <TableCell><div className="flex min-h-11 flex-col justify-center"><span className="truncate font-medium">{n}</span><RijMeta altijd={laat > 0}>{laat > 0 && <StatusLabel toon="fout">{tx('{{v0}}d te laat', { v0: laat })}</StatusLabel>}<span className="sm:hidden">{p || <StatusDot toon="let-op" label={tx('geen prijs')} />}</span></RijMeta></div></TableCell>
                <TableCell className="text-right tabular-nums"><span className="font-medium">{a}</span> <span className="text-xs text-muted-foreground">{e}</span></TableCell>
                <TableCell className="!px-0 text-right tabular-nums sm:!px-2"><span className="hidden sm:inline">{p || <StatusDot toon="let-op" verborgenLabel="geen prijs" />}</span></TableCell>
                <TableCell className="!px-0" onClick={(ev) => ev.stopPropagation()}><RijMenu naam={n} acties={[{ label: tx('Bewerken'), onClick: () => toast(tx('Bewerken')) }, { label: tx('Vervallen'), onClick: () => toast(tx('Vervallen')), gevaar: true }]} /></TableCell>
              </TableRow>)}
            </Fragment>)}</TableBody>
          </Table>
          <TabelVoet links={tx('3 producten · 1 zonder prijs')} rechts="€ 22,15" />
        </LijstKaart>
      </div>
    </Recept>

    <Recept id="werk" titel={tx('Werklijst (afvinken)')} opbouw={[tx('Tabs per fase'), tx('Kaart per groep'), tx('Vinkje links, naam, één status rechts'), tx('Klaar-regels ingeklapt')]}>
      <LijstKaart kop={<KaartKop icoon={ListChecks} titel={tx('Open')} rechts={<span className="text-sm tabular-nums text-muted-foreground">1/3</span>} />}>
        <Afvinkrij naam={tx('Koffiemachine aanzetten')} meta={tx('Ochtend')} klaar />
        <Afvinkrij naam={tx('Terras klaarzetten')} meta={tx('Buiten')} />
        <Afvinkrij naam={tx('Koelcel temperatuur')} meta={tx('Sluit')} status={<StatusLabel toon="let-op">{tx('Te laat')}</StatusLabel>} />
      </LijstKaart>
    </Recept>

    <Recept id="beheer" titel={tx('Instellingen / beheer')} opbouw={[tx('Kaart per onderwerp'), tx('Tekst links, bediening rechts'), tx('Formulier: label boven veld'), tx('Annuleren + Opslaan rechtsonder')]}>
      <div className="grid gap-4 lg:grid-cols-2">
        <LijstKaart kop={<KaartKop icoon={Settings} titel={tx('Meldingen')} />}>
          <InstellingRij titel={tx('Levering te laat')} uitleg={tx('Melding naar de manager')}><Switch checked={aan} onCheckedChange={setAan} aria-label={tx('Levering te laat')} /></InstellingRij>
          <InstellingRij titel={tx('Dagrapport')} uitleg={tx('Elke ochtend om 07:00')}><Switch aria-label={tx('Dagrapport')} /></InstellingRij>
        </LijstKaart>
        <FormKaart titel={tx('Leverancier')} knoppen={<><Button variant="ghost" size="touch">{tx('Annuleren')}</Button><Button size="touch" onClick={() => toast(tx('Opgeslagen'))}>{tx('Opslaan')}</Button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="r-naam">{tx('Naam')}</Label><Input id="r-naam" defaultValue="Bidfood" className="h-11" /></div>
            <div className="space-y-2"><Label htmlFor="r-dag">{tx('Leverdag')}</Label><Input id="r-dag" defaultValue="Dinsdag" className="h-11" /></div>
          </div>
        </FormKaart>
      </div>
    </Recept>

    <Recept id="overzicht" titel={tx('Overzicht')} opbouw={[tx('Max. 4 kengetallen in een rij'), tx('Elk getal één keer'), tx('Daaronder korte lijsten met link naar de module')]}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KengetalVerdeling label={tx('Open bestellingen')} waarde="€ 184,27" regels={[{ naam: tx('Bidfood'), waarde: '€ 120,10', toon: 'goed' }, { naam: tx('Boer & Chef'), waarde: '€ 64,17', toon: 'goed' }, { naam: tx('Zonder prijs'), waarde: '4', toon: 'let-op' }]} />
        <KengetalVerdeling label={tx('Taken vandaag')} waarde="18/24" regels={[{ naam: tx('Open'), waarde: '12' }, { naam: tx('Sluit'), waarde: '6' }]} />
      </div>
    </Recept>
  </div>;
}

/* ===================== Nieuwe bouwblokken ===================== */

export function NieuweBlokken() {
  useTaalVersie();
  const [zoek, setZoek] = useState('');
  return <div className="grid gap-6 lg:grid-cols-2">
    <Blokje titel={tx('StatusLabel')} wanneer={tx('Eén per rij, altijd met tekst.')}>
      <div className="flex flex-wrap gap-2"><StatusLabel toon="goed">{tx('Op bord')}</StatusLabel><StatusLabel toon="let-op">{tx('Onzeker')}</StatusLabel><StatusLabel toon="fout">{tx('2d te laat')}</StatusLabel><StatusLabel>{tx('Onbekend')}</StatusLabel></div>
    </Blokje>
    <Blokje titel={tx('RijMenu')} wanneer={tx('Alle rij-acties op één plek; gevaar onderaan, rood.')}><RijMenu naam={tx('voorbeeld')} acties={[{ label: tx('Bewerken'), onClick: () => toast(tx('Bewerken')) }, { label: tx('Vervallen'), onClick: () => toast(tx('Vervallen')), gevaar: true }]} /></Blokje>
    <Blokje titel={tx('Stappen')} wanneer={tx('Bovenaan een lade: waar staat dit proces?')}><Stappen stappen={[tx('Op bord'), 'Besteld', 'Geleverd']} huidig={1} /></Blokje>
    <Blokje titel={tx('ZoekVeld')} wanneer={tx('Boven lijsten van 15+ regels.')}><ZoekVeld waarde={zoek} onChange={setZoek} /></Blokje>
    <Blokje titel={tx('GenummerdeStap')} wanneer={tx('Instructies: kassa tellen, sluiten.')}><div className="space-y-3"><GenummerdeStap nummer={1} titel={tx('Tel de munten')}>{tx('Per soort, hoogste eerst.')}</GenummerdeStap><GenummerdeStap nummer={2} titel={tx('Vul het totaal in')} /></div></Blokje>
    <Blokje titel={tx('TabelVoet')} wanneer={tx('Onder elke lijst met bedragen.')}><div className="rounded-polar-md border border-border"><TabelVoet links={tx('12 producten')} rechts="€ 184,27" /></div></Blokje>
  </div>;
}

function Blokje({ titel, wanneer, children }: { titel: string; wanneer: string; children: React.ReactNode }) {
  return <div className="space-y-3"><div><p className="text-sm font-semibold text-foreground">{titel}</p><p className="text-xs text-muted-foreground">{wanneer}</p></div>{children}</div>;
}

/* ===================== Regels ===================== */

type Regel = { groep: string; regel: string; doe: React.ReactNode; niet: React.ReactNode };
export const REGELS: Regel[] = [
  { get groep() { return tx('Opbouw'); }, get regel() { return tx('Paginabalk, dan werkvlak; rechts op groot scherm één overzichtskaart'); }, get doe() { return tx('Tabs links, "+ Product" rechts, daaronder de lijst.'); }, get niet() { return tx('Eigen H1, uitlegblok en drie knoppen bovenaan.'); } },
  { get groep() { return tx('Opbouw'); }, get regel() { return tx('Afstand alleen 8, 12, 16 of 24'); }, get doe() { return tx('gap-2 · gap-3 of p-3 · space-y-4 · px-4 lg:px-6'); }, get niet() { return tx('space-y-5, p-5, gap-1.5 of een losse px-waarde.'); } },
  { get groep() { return tx('Opbouw'); }, get regel() { return tx('Zijmarge in kaarten: 16, vanaf desktop 24; kop, rijen en voet gelijk'); }, get doe() { return tx('Tabel in kaart krijgt kaartRandKlasse.'); }, get niet() { return tx('Tekst of bedragen 8px van de kaartrand.'); } },
  { get groep() { return tx('Opbouw'); }, get regel() { return tx('Eén primaire (groene) knop per pagina, op een vaste plek'); }, get doe() { return <Button size="touch">{tx('Opslaan')}</Button>; }, get niet() { return <div className="flex gap-2"><Button size="touch">{tx('Opslaan')}</Button><Button size="touch">{tx('Delen')}</Button></div>; } },
  { get groep() { return tx('Lijsten'); }, get regel() { return tx('Elke lijst: kaartkop → kolomkoppen één keer → groepsrijen → voetregel'); }, get doe() { return tx('Eén tabel, leveranciers als tussenrij.'); }, get niet() { return tx('Per leverancier een losse tabel met eigen koppen.'); } },
  { get groep() { return tx('Lijsten'); }, get regel() { return tx('Getallen rechts, gelijk breed, eenheid klein erachter'); }, get doe() { return <p className="text-right tabular-nums">12 <span className="text-xs text-muted-foreground">{tx('kg')}</span><br />4 <span className="text-xs text-muted-foreground">{tx('bak')}</span></p>; }, get niet() { return <p>12kg<br />{tx('4 bak')}</p>; } },
  { get groep() { return tx('Lijsten'); }, get regel() { return tx('Telefoon: nooit zijwaarts scrollen; tweede regel draagt verborgen kolommen'); }, get doe() { return tx('Naam, daaronder "di 4 nov".'); }, get niet() { return tx('Datum verdwijnt of tabel schuift opzij.'); } },
  { get groep() { return tx('Lijsten'); }, get regel() { return tx('Laden, leeg en fout altijd zichtbaar'); }, get doe() { return tx('Skelet · "Niets onderweg." · fout + Opnieuw'); }, get niet() { return tx('Lege witte kaart.'); } },
  { get groep() { return tx('Lijsten'); }, get regel() { return tx('Nul-, klaar- en historieregels ingeklapt onderaan'); }, get doe() { return tx('"Geleverd (12)" dicht.'); }, get niet() { return tx('Twaalf grijze regels open.'); } },
  { get groep() { return tx('Acties'); }, get regel() { return tx('Rij tikken = details in de lade; overige acties in …'); }, get doe() { return tx('Tik → lade; … → Vervallen.'); }, get niet() { return tx('Bewerk-, wis- en kopieerknop op elke rij.'); } },
  { get groep() { return tx('Acties'); }, get regel() { return tx('Vinkje links = klaar met deze stap; de kolomkop zegt welke'); }, get doe() { return tx('Kolom "Besteld" / "Binnen".'); }, get niet() { return tx('Naamloze vinkjes met andere betekenis per tabel.'); } },
  { get groep() { return tx('Acties'); }, get regel() { return tx('Knoppen: primair, rand, stil, gevaar — altijd 44px op werkschermen'); }, get doe() { return <Button size="touch" variant="outline">{tx('Alles geleverd')}</Button>; }, get niet() { return <Button size="sm" variant="ghost">{tx('Alles')}</Button>; } },
  { get groep() { return tx('Status'); }, get regel() { return tx('Max. één statuslabel per rij, met tekst'); }, get doe() { return <StatusLabel toon="fout">{tx('2d te laat')}</StatusLabel>; }, niet: <span className="text-destructive">2d ● ●</span> },
  { get groep() { return tx('Status'); }, get regel() { return tx('Groen = goed, oranje = let op, rood = fout; kleur nooit alleen'); }, get doe() { return <StatusLabel toon="let-op">{tx('Onzeker')}</StatusLabel>; }, niet: <span className="inline-block h-2 w-2 rounded-full bg-warning" /> },
  { get groep() { return tx('Status'); }, get regel() { return tx('Een getal staat maar op één plek in beeld'); }, get doe() { return tx('Teller in de tab, niet ook in de kaartkop.'); }, get niet() { return tx('"Op het bord 18" in tab én kaart.'); } },
  { get groep() { return tx('Status'); }, get regel() { return tx('Kengetal: label, groot getal, hooguit drie uitsplitsingen'); }, get doe() { return tx('Open € 184 · 3 regels eronder.'); }, get niet() { return tx('Zes kleine kaarten met elk één getal.'); } },
  { get groep() { return tx('Tekst'); }, get regel() { return tx('Geen uitleg in beeld en geen hover: info-icoon opent op tik'); }, get doe() { return <p className="flex items-center gap-1">{tx('Vandaag')} <Info className="h-4 w-4 text-muted-foreground" /></p>; }, get niet() { return tx('Een alinea boven de lijst of een tooltip die alleen met muis werkt.'); } },
  { get groep() { return tx('Tekst'); }, get regel() { return tx('Tabs altijd met korte tekst, ook op telefoon'); }, get doe() { return tx('Bord · Advies · Tellen · Onderweg'); }, get niet() { return tx('Alleen icoontjes met cijfers.'); } },
  { get groep() { return tx('Tekst'); }, get regel() { return tx('Formulier: label boven veld, Annuleren + Opslaan rechtsonder'); }, get doe() { return tx('Label → veld; knoppen rechtsonder.'); }, get niet() { return tx('Label links naast veld, Opslaan bovenaan.'); } },
];

export function Regels() {
  useTaalVersie();
  const groepen = [...new Set(REGELS.map((r) => r.groep))];
  let nr = 0;
  return <div className="space-y-4">{groepen.map((g) => <div key={g} className="space-y-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g}</p>
    {REGELS.filter((r) => r.groep === g).map((r) => { nr += 1; return <div key={r.regel} className="space-y-2">
      <p className="text-sm font-semibold text-foreground"><span className="mr-2 tabular-nums text-muted-foreground">{nr}.</span>{r.regel}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-2 rounded-polar-md border border-border p-3 text-sm"><StatusDot toon="goed" label={tx('Goed')} /><div>{r.doe}</div></div>
        <div className="space-y-2 rounded-polar-md border border-border p-3 text-sm"><StatusDot toon="fout" label={tx('Fout')} /><div className="text-muted-foreground">{r.niet}</div></div>
      </div>
    </div>; })}
  </div>)}</div>;
}

const CONTROLE = () => [
  tx('Paginatype gekozen en recept gevolgd'),
  tx('Geen eigen H1; titel in de app-header'),
  tx('Eén primaire knop per pagina'),
  tx('Lijsten in een lijstkaart, kolomkoppen één keer'),
  tx('Rij tikken opent lade; rest in …'),
  tx('Max. één statuslabel per rij, met tekst'),
  tx('Elk getal één keer in beeld'),
  tx('Laden, leeg en fout aanwezig'),
  tx('Nul/klaar-regels ingeklapt'),
  tx('Tikdoelen ≥ 44px, geen hover-only'),
  tx('Alleen tokens en components/pura; geen #hex, rounded-[..] of polar'),
  tx('Getest op 390, 834 en 1280 breed zonder zijwaarts scrollen'),
];

export function Controle() {
  return <ul className="grid gap-2 sm:grid-cols-2">{CONTROLE().map((r) => <li key={r}><label className="flex min-h-11 items-center gap-3 rounded-polar-md border border-border px-3 text-sm"><Checkbox />{r}</label></li>)}</ul>;
}

