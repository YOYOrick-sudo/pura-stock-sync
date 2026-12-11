import { tx, useTaalVersie } from '@/i18n/tx';
import { useState, type ReactNode } from 'react';
import { ArrowLeftRight, CalendarClock, ClipboardList, Minus, Plus, Refrigerator, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RijMenu } from '@/components/pura/lijst';
import { segmentTabsKlasse } from '@/components/pura/patronen';
import {
  Afvinkrij, Dialoog, Formulierveld, LegeStaatBlok, Lijstrij, Paginakop, Sectiekop, Statusbadge, Telrij, Werkkaart,
} from '@/components/pura/canoniek';

/** Klassenaam van het voorbeeldthema. Nooit op :root zetten. */
export const PURA_THEME_V3 = 'pura-theme-v3';

export type VoorbeeldToon = 'beide' | 'nieuw' | 'huidig';

const TOKENS: { naam: string; shadcn: string; huidig: string; voorstel: string }[] = [
  { naam: 'background', shadcn: '#ffffff', huidig: '45 8% 95% · #F5F4F2', get voorstel() { return tx('0 0% 100% · #ffffff'); } },
  { naam: 'card', shadcn: '#ffffff', huidig: '40 5% 98%', get voorstel() { return tx('0 0% 100% · #ffffff'); } },
  { naam: 'foreground', shadcn: '#0a0a0a', huidig: '220 26% 14% · #1F2937', voorstel: '0 0% 3.9% · #0a0a0a' },
  { naam: 'muted', shadcn: '#f5f5f5', huidig: '40 5% 95%', voorstel: '0 0% 96.1% · #f5f5f5' },
  { naam: 'muted-foreground', shadcn: '#737373', huidig: '220 9% 46% · #6B7280', voorstel: '0 0% 45.1% · #737373' },
  { naam: 'border', get shadcn() { return tx('1px #e5e5e5'); }, get huidig() { return tx('40 6% 88%, vaak 1.5px'); }, get voorstel() { return tx('0 0% 89.8% · #e5e5e5, 1px'); } },
  { naam: 'input', shadcn: '#e5e5e5', huidig: '40 6% 82%', get voorstel() { return tx('0 0% 89.8% · gelijk aan border'); } },
  { naam: 'ring', shadcn: '#a1a1a1', huidig: 'primary groen', voorstel: '0 0% 63.1% · #a1a1a1' },
  { naam: 'secondary / accent', shadcn: '#f5f5f5', get huidig() { return tx('163 30% 95% · groene tint'); }, voorstel: '0 0% 96.1% · #f5f5f5' },
  { naam: 'primary', shadcn: '#000000', huidig: '163 65% 26% · #1B7867', get voorstel() { return tx('ongewijzigd #1B7867, één knop'); } },
  { naam: 'schaduw kaart', get shadcn() { return tx('0 1px 2px rgb(0 0 0 / 0.05)'); }, get huidig() { return tx('shadow-soft, iets dikker'); }, get voorstel() { return tx('0 1px 2px rgb(0 0 0 / 0.05)'); } },
  { naam: 'radius', get shadcn() { return tx('10px, kaart 14px'); }, get huidig() { return tx('kaart 16, dialoog 24'); }, voorstel: 'schaal blijft 8 / 12 / 16 / 24' },
  { naam: 'badge', get shadcn() { return tx('20px, 12/500, pill, px 8'); }, get huidig() { return tx('pill, semibold, px 10'); }, get voorstel() { return tx('pill, 500, px 8'); } },
  { naam: 'rij / knop', get shadcn() { return tx('rij ~40, knop 32–36'); }, get huidig() { return tx('rij 48, knop 44'); }, get voorstel() { return tx('rij 48, herhaalde knop h-9, … is 32px'); } },
];

function Menu({ naam, thema, acties }: { naam: string; thema?: boolean; acties: { label: string; onClick: () => void; gevaar?: boolean }[] }) {
  return (
    <span className="js-rijactie inline-flex">
      <RijMenu naam={naam} className={thema ? PURA_THEME_V3 : undefined} acties={acties} />
    </span>
  );
}

/** Huidige opbouw: kaart op kaart. Blijft staan zodat het verschil zichtbaar is. */
function HuidigScherm({ id, thema = false }: { id: string; thema?: boolean }) {
  useTaalVersie();
  const [tab, setTab] = useState('bord');
  const [klaar, setKlaar] = useState(true);
  const [wortel, setWortel] = useState(1);
  const [granola, setGranola] = useState(1);
  const [yoghurt, setYoghurt] = useState(6);
  const [hummus, setHummus] = useState(2);
  const [open, setOpen] = useState(false);
  const menu = (naam: string) => (
    <Menu
      naam={naam}
      thema={thema}
      acties={[
        { label: tx('Bewerken'), onClick: () => toast(tx('Bewerken')) },
        { label: tx('Vervallen'), onClick: () => toast(tx('Vervallen')), gevaar: true },
      ]}
    />
  );
  return (
    <div className="space-y-4">
      <Paginakop
        links={(
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className={segmentTabsKlasse}>
              <TabsTrigger value="bord">{tx('Bord')}</TabsTrigger>
              <TabsTrigger value="onderweg">{tx('Onderweg')}</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        actie={<Button type="button" size="touch" onClick={() => toast(tx('Product toevoegen'))}><Plus className="h-4 w-4" />{tx('Product')}</Button>}
      />

      <Werkkaart icoon={ClipboardList} titel={tx('Bestelbord')} teller={2} voet="2 producten">
        <Sectiekop titel={tx('Op het bord')} teller="2" />
        <Lijstrij
          naam={tx('Bloemkool')}
          meta={<span className="inline-flex items-center gap-2"><CalendarClock className="h-4 w-4" aria-hidden />{tx('di 4 nov')}</span>}
          status={<Statusbadge toon="fout" icoon>{tx('2d te laat')}</Statusbadge>}
          actie={menu('Bloemkool')}
        />
        <Lijstrij naam={tx('Tuinkers')} meta={tx('4 bak')} actie={menu('Tuinkers')} />
      </Werkkaart>

      <Werkkaart icoon={ArrowLeftRight} titel={tx('Intern uit Midsland')} teller={2}>
        <Telrij naam={tx('Wortelspread')} meta={tx('3,2 kg per bak')} waarde={wortel} eenheid="bak" onChange={setWortel} actieLabel={tx('Bestellen')} onActie={() => toast(tx('Besteld'))} />
        <Telrij naam={tx('Granola')} meta="—" waarde={granola} eenheid="emmer" onChange={setGranola} actieLabel={tx('Bestellen')} onActie={() => toast(tx('Besteld'))} />
      </Werkkaart>

      <Werkkaart titel={tx('Sluitlijst West')} teller={3}>
        <Sectiekop titel={tx('Sluiten')} teller="1/3" />
        <Afvinkrij naam={tx('Terras klaarzetten')} meta={tx('Buiten')} klaar={klaar} onKlaar={setKlaar} status={klaar ? <Statusbadge toon="goed" icoon>{tx('Klaar')}</Statusbadge> : undefined} />
        <Afvinkrij
          naam={tx('Koelcel')}
          meta={<span className="inline-flex items-center gap-2"><Refrigerator className="h-4 w-4" aria-hidden />{tx('Temperatuur')}</span>}
          status={<Statusbadge toon="let-op" icoon>{tx('Te laat')}</Statusbadge>}
        />
        <Afvinkrij naam={tx('Vloer dweilen')} meta={tx('Zaal')} />
      </Werkkaart>

      <Werkkaart icoon={Refrigerator} titel={tx('Tellen koelcel')} teller={2}>
        <Sectiekop titel={tx('Open producten')} teller="2" />
        <Telrij naam={tx('Yoghurt Grieks')} meta={tx('koelcel')} waarde={yoghurt} eenheid="st" onChange={setYoghurt} />
        <Telrij naam={tx('Hummus')} meta={tx('koelcel')} waarde={hummus} eenheid="bak" onChange={setHummus} />
      </Werkkaart>

      <Werkkaart titel={tx('Onderweg')}>
        <LegeStaatBlok tekst={tx('Niets onderweg.')} actie={<Button type="button" size="touch" variant="outline" onClick={() => setTab('bord')}>{tx('Filter wissen')}</Button>} />
      </Werkkaart>

      <Werkkaart titel={tx('Notitie')}>
        <div className="space-y-4 px-4 py-4 lg:px-6">
          <Formulierveld id={`${id}-notitie`} label={tx('Voor de volgende dienst')} hint={tx('Zichtbaar voor West.')}>
            <Input id={`${id}-notitie`} defaultValue="Wortelspread staat klaar in Midsland." />
          </Formulierveld>
          <div className="flex justify-end">
            <Button type="button" size="touch" variant="outline" onClick={() => setOpen(true)}>{tx('Regel archiveren…')}</Button>
          </div>
        </div>
      </Werkkaart>

      <Dialoog
        className={thema ? PURA_THEME_V3 : undefined}
        open={open}
        onOpenChange={setOpen}
        titel={tx('Regel archiveren?')}
        tekst={tx('De notitie blijft in de historie van West staan.')}
        bevestigen="Archiveren"
        gevaar
        onBevestig={() => { setOpen(false); toast(tx('Gearchiveerd')); }}
      />
    </div>
  );
}

function CompactStapper({ waarde, eenheid, onChange, label }: { waarde: number; eenheid: string; onChange: (n: number) => void; label: string }) {
  useTaalVersie();
  return (
    <div className="inline-flex h-9 items-center rounded-polar-md border border-border bg-background">
      <Button type="button" variant="ghost" size="sm" className="h-9 w-9 px-0" aria-label={tx('Minder {{v0}}', { v0: label })} onClick={() => onChange(Math.max(1, waarde - 1))}>
        <Minus className="h-4 w-4" />
      </Button>
      <span className="flex min-w-[4.5rem] items-center justify-center gap-2 leading-none">
        <span className="text-sm font-medium tabular-nums leading-none">{waarde}</span>
        <span className="text-xs leading-none text-muted-foreground">{eenheid}</span>
      </span>
      <Button type="button" variant="ghost" size="sm" className="h-9 w-9 px-0" aria-label={tx('Meer {{v0}}', { v0: label })} onClick={() => onChange(waarde + 1)}>
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}

function Sectie({ titel, teller, children, lijn = false }: { titel: string; teller?: string; children: ReactNode; lijn?: boolean }) {
  return (
    <section className={lijn ? 'space-y-4 border-t border-border pt-6' : 'space-y-4'}>
      <div className="flex items-baseline gap-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{titel}</h2>
        {teller ? <span className="text-xs tabular-nums text-muted-foreground">{teller}</span> : null}
      </div>
      {children}
    </section>
  );
}

const BORD = [
  { get naam() { return tx('Bloemkool'); }, datum: 'di 4 nov', aantal: '', status: 'laat' as const },
  { get naam() { return tx('Tuinkers'); }, datum: '', get aantal() { return tx('4 bak'); }, status: '' as const },
];

/** Voorstel: hiërarchie van tasks. Eén titel, secties zonder extra kaart, tabel vanaf tablet. */
export function VoorstelScherm({ id }: { id: string }) {
  useTaalVersie();
  const [zoek, setZoek] = useState('');
  const [klaar, setKlaar] = useState(true);
  const [wortel, setWortel] = useState(1);
  const [granola, setGranola] = useState(1);
  const [yoghurt, setYoghurt] = useState(6);
  const [hummus, setHummus] = useState(2);
  const [open, setOpen] = useState(false);
  const q = zoek.trim().toLowerCase();
  const bord = BORD.filter((rij) => !q || rij.naam.toLowerCase().includes(q));
  const menu = (naam: string, archief = false) => (
    <Menu
      naam={naam}
      thema
      acties={[
        { label: tx('Bewerken'), onClick: () => toast(tx('Bewerken')) },
        ...(archief ? [{ label: tx('Archiveren…'), onClick: () => setOpen(true) }] : []),
        { label: tx('Vervallen'), onClick: () => toast(tx('Vervallen')), gevaar: true },
      ]}
    />
  );
  return (
    <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{tx('West')}</h1>
          <p className="text-sm text-muted-foreground">{tx('Vandaag op het bord, intern uit Midsland en sluiten.')}</p>
        </div>
        <Button type="button" size="sm" onClick={() => toast(tx('Product toevoegen'))}><Plus className="h-4 w-4" />{tx('Product')}</Button>
      </div>

      <Sectie titel={tx('Bestelbord')} teller="2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder={tx('Zoeken')} aria-label={tx('Zoeken op het bord')} className="h-9 pl-9" />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => toast(tx('Filter status'))}><Plus className="h-4 w-4" />{tx('Status')}</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast(tx('Filter locatie'))}><Plus className="h-4 w-4" />{tx('Locatie')}</Button>
        </div>
        <div className="hidden overflow-hidden rounded-polar-lg border border-border md:block">
          <div className="grid h-10 grid-cols-[minmax(0,1fr)_7.5rem_8.5rem_2rem] items-center gap-3 border-b border-border px-4 text-xs font-medium text-muted-foreground">
            <span>{tx('Product')}</span><span>{tx('Datum')}</span><span>{tx('Status')}</span><span className="sr-only">{tx('Acties')}</span>
          </div>
          {bord.map((rij) => (
            <div key={rij.naam} className="grid min-h-12 grid-cols-[minmax(0,1fr)_7.5rem_8.5rem_2rem] items-center gap-3 border-b border-border px-4 last:border-0">
              <p className="flex min-w-0 items-baseline gap-2">
                <span className="truncate text-sm font-medium text-foreground">{rij.naam}</span>
                {rij.aantal ? <span className="shrink-0 text-xs text-muted-foreground">{rij.aantal}</span> : null}
              </p>
              <p className="truncate text-sm text-muted-foreground">{rij.datum}</p>
              <div>{rij.status === 'laat' ? <Statusbadge toon="fout" icoon>{tx('2d te laat')}</Statusbadge> : null}</div>
              {menu(rij.naam, rij.naam === 'Bloemkool')}
            </div>
          ))}
          {bord.length === 0 ? <p className="px-4 py-4 text-sm text-muted-foreground">{tx('Niets gevonden.')}</p> : null}
        </div>
        <div className="md:hidden">
          {bord.map((rij) => (
            <div key={rij.naam} className="flex min-h-12 items-center gap-3 border-b border-border py-2 last:border-0">
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium text-foreground">{rij.naam}</span>
                  {rij.status === 'laat' ? <Statusbadge toon="fout" icoon>{tx('2d te laat')}</Statusbadge> : null}
                </div>
                <p className="text-xs text-muted-foreground">{[rij.datum, rij.aantal].filter(Boolean).join(' · ')}</p>
              </div>
              {menu(rij.naam, rij.naam === 'Bloemkool')}
            </div>
          ))}
          {bord.length === 0 ? <p className="py-4 text-sm text-muted-foreground">{tx('Niets gevonden.')}</p> : null}
        </div>
      </Sectie>

      <div className="border-t border-border" />

      <Sectie titel={tx('Intern uit Midsland')} teller="2">
        <div>
          <TelRegel naam={tx('Wortelspread')} meta={tx('3,2 kg per bak')} waarde={wortel} eenheid="bak" onChange={setWortel} />
          <TelRegel naam={tx('Granola')} meta={tx('gewicht nog niet ingesteld')} waarde={granola} eenheid="emmer" onChange={setGranola} />
        </div>
      </Sectie>

      <div className="border-t border-border" />

      <Sectie titel={tx('Sluitlijst West')} teller="1/3">
        <div>
          <Vink naam={tx('{{v0}}-terras', { v0: id })} label={tx('Terras klaarzetten')} meta={tx('Buiten')} klaar={klaar} onKlaar={setKlaar} status={klaar ? <Statusbadge toon="goed" icoon>{tx('Klaar')}</Statusbadge> : undefined} />
          <Vink naam={tx('{{v0}}-koel', { v0: id })} label={tx('Koelcel')} meta={tx('Temperatuur')} status={<Statusbadge toon="let-op" icoon>{tx('Te laat')}</Statusbadge>} />
          <Vink naam={tx('{{v0}}-vloer', { v0: id })} label={tx('Vloer dweilen')} meta={tx('Zaal')} />
        </div>
      </Sectie>

      <div className="border-t border-border" />

      <Sectie titel={tx('Tellen koelcel')} teller="2">
        <div>
          <TelRegel naam={tx('Yoghurt Grieks')} meta={tx('koelcel')} waarde={yoghurt} eenheid="st" onChange={setYoghurt} bestellen={false} />
          <TelRegel naam={tx('Hummus')} meta={tx('koelcel')} waarde={hummus} eenheid="bak" onChange={setHummus} bestellen={false} />
        </div>
      </Sectie>

      <div className="border-t border-border" />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-polar-lg border border-dashed border-border bg-muted px-4 py-3">
        <p className="text-sm text-muted-foreground">{tx('Niets onderweg.')}</p>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setZoek(''); toast(tx('Filter gewist')); }}>{tx('Filter wissen')}</Button>
      </div>

      <Dialoog
        className={PURA_THEME_V3}
        open={open}
        onOpenChange={setOpen}
        titel={tx('Regel archiveren?')}
        tekst={tx('Bloemkool blijft in de historie van West staan.')}
        bevestigen="Archiveren"
        gevaar
        onBevestig={() => { setOpen(false); toast(tx('Gearchiveerd')); }}
      />
    </div>
  );
}

function TelRegel({ naam, meta, waarde, eenheid, onChange, bestellen = true }: { naam: string; meta: string; waarde: number; eenheid: string; onChange: (n: number) => void; bestellen?: boolean }) {
  useTaalVersie();
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-3 border-b border-border py-2 last:border-0">
      <div className="min-w-0 flex-1 basis-full sm:basis-0">
        <p className="truncate text-sm font-medium text-foreground">{naam}</p>
        <p className="text-xs text-muted-foreground">{meta}</p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <CompactStapper waarde={waarde} eenheid={eenheid} label={naam} onChange={onChange} />
        {bestellen ? <Button type="button" variant="outline" size="sm" onClick={() => toast(tx('Besteld'))}>{tx('Bestellen')}</Button> : null}
      </div>
    </div>
  );
}

function Vink({ naam, label, meta, klaar = false, onKlaar, status }: { naam: string; label: string; meta: string; klaar?: boolean; onKlaar?: (v: boolean) => void; status?: ReactNode }) {
  return (
    <label htmlFor={naam} className="flex min-h-12 items-center gap-3 border-b border-border py-2 last:border-0">
      <Checkbox id={naam} checked={klaar} onCheckedChange={(v) => onKlaar?.(v === true)} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-sm ${klaar ? 'text-muted-foreground line-through' : 'font-medium text-foreground'}`}>{label}</span>
        <span className="text-xs text-muted-foreground">{meta}</span>
      </span>
      {status ? <span className="shrink-0">{status}</span> : null}
    </label>
  );
}

function Kolom({ label, thema, id, kader }: { label: string; thema?: boolean; id: string; kader: boolean }) {
  const volgorde = kader ? (thema ? 'order-1 xl:order-2' : 'order-2 xl:order-1') : '';
  return (
    <div className={`min-w-0 ${volgorde} ${kader ? 'space-y-2' : ''}`}>
      {kader ? <p className="text-xs text-muted-foreground">{label}</p> : null}
      <div className={`${thema ? `${PURA_THEME_V3} js-voorbeeld-nieuw` : ''} ${kader ? 'rounded-polar-lg border border-border bg-background p-4 lg:p-6' : ''}`}>
        {thema ? <VoorstelScherm id={id} /> : <HuidigScherm id={id} />}
      </div>
    </div>
  );
}

/** Zelfde West-scherm in het huidige thema en in .pura-theme-v3. */
export function ShadcnVergelijking({ toon = 'beide', tokens = false }: { toon?: VoorbeeldToon; tokens?: boolean }) {
  useTaalVersie();
  return (
    <div className="space-y-4">
      <div className={`grid items-start gap-4 ${toon === 'beide' ? 'xl:grid-cols-2' : ''}`}>
        {toon !== 'nieuw' && <Kolom label={tx('Huidig')} id="huidig" kader={toon === 'beide'} />}
        {toon !== 'huidig' && <Kolom label={tx('Voorstel')} thema id="nieuw" kader={toon === 'beide'} />}
      </div>
      {tokens && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-foreground">{tx('Voorgestelde tokens')}</p>
          <p className="text-xs text-muted-foreground">{tx('Voor stap 2, app-breed. Nog niet op :root. Gemeten op ui.shadcn.com, 6 nov 2026.')}</p>
          <div className="overflow-hidden rounded-polar-lg border border-border">
            {TOKENS.map((rij) => (
              <div key={rij.naam} className="space-y-2 border-b border-border px-4 py-3 last:border-0 lg:px-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">{rij.naam}</p>
                  <p className="text-xs text-foreground">{rij.voorstel}</p>
                </div>
                <p className="text-xs text-muted-foreground">{tx('Shadcn {{v0}} · Huidig {{v1}}', { v0: rij.shadcn, v1: rij.huidig })}</p>
              </div>
            ))}
          </div>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li>{tx('Bewust anders dan shadcn: rij 48, knop 44, radius 16 en dialoog 24, groen #1B7867 in plaats van zwart, Inter in plaats van Geist.')}</li>
            <li>{tx('Overgenomen: wit vlak, haarlijn 1px, neutral-grijs, bijna geen schaduw, groen alleen op Product.')}</li>
          </ul>
        </div>
      )}
    </div>
  );
}
