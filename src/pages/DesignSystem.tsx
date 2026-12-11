import { tx, useTaalVersie } from '@/i18n/tx';
import { useState } from 'react';
import { Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MatenSectie, PatronenCompleet, TekstToon } from '@/pages/design-system/Uitbreiding';
import { BasisVoorbeelden } from '@/pages/design-system/PatronenVoorbeelden';
import { Canoniek } from '@/pages/design-system/Canoniek';
import { ShadcnVergelijking } from '@/pages/design-system/ShadcnVoorbeeld';
import { Controle, NieuweBlokken, Recepten, Regels, StartKeuze } from '@/pages/design-system/Regelboek';
import { useIsMobile } from '@/hooks/use-mobile';

const SECTIES = [
  { id: 'start', get label() { return tx('Start'); }, get titel() { return tx('Start'); }, get uitleg() { return tx('Welk type pagina bouw je?'); } },
  { id: 'canoniek', get label() { return tx('Canoniek'); }, get titel() { return tx('Canoniek'); }, get uitleg() { return tx('Tien patronen. Zelfde hoogte, dezelfde afstand, dezelfde kleurrol.'); } },
  { id: 'shadcn-voorbeeld', get label() { return tx('Shadcn'); }, get titel() { return tx('Shadcn-voorbeeld'); }, get uitleg() { return tx('Hetzelfde West-scherm, huidig thema naast een lokaal voorstel. Nog niet app-breed.'); } },
  { id: 'recepten', get label() { return tx('Recepten'); }, get titel() { return tx('Paginarecepten'); }, get uitleg() { return tx('Vier vaste opbouwen. Elke nieuwe module volgt er één.'); } },
  { id: 'basis', get label() { return tx('Basis'); }, get titel() { return tx('Basis'); }, get uitleg() { return tx('Tekstniveaus, afstand en statuskleur'); } },
  { id: 'maten', get label() { return tx('Maten'); }, get titel() { return tx('Maten'); }, get uitleg() { return tx('Hoogte, afronding en iconen zoals ze in de app staan'); } },
  { id: 'blokken', get label() { return tx('Bouwblokken'); }, get titel() { return tx('Bouwblokken'); }, get uitleg() { return tx('Elk blok met wanneer je het gebruikt'); } },
  { id: 'regels', get label() { return tx('Regels'); }, get titel() { return tx('Regels'); }, get uitleg() { return tx('Achttien regels, elk met goed en fout'); } },
  { id: 'toon', get label() { return tx('Tekst en toon'); }, get titel() { return tx('Tekst en toon'); }, get uitleg() { return tx('Kort, vriendelijk, nuchter'); } },
  { id: 'controle', get label() { return tx('Controlelijst'); }, get titel() { return tx('Controlelijst'); }, get uitleg() { return tx('Loop dit na vóór oplevering'); } },
];

function Inhoud({ id }: { id: string }) {
  useTaalVersie();
  switch (id) {
    case 'start': return <StartKeuze />;
    case 'canoniek': return <Canoniek />;
    case 'shadcn-voorbeeld': return (
      <div className="space-y-4">
        <ShadcnVergelijking />
        <Button variant="outline" size="touch" asChild><a href="/design-system/voorbeeld">{tx('Open de hele pagina')}</a></Button>
      </div>
    );
    case 'recepten': return <Recepten />;
    case 'basis': return <BasisVoorbeelden />;
    case 'maten': return <MatenSectie />;
    case 'blokken': return <div className="space-y-4"><PatronenCompleet /><NieuweBlokken /></div>;
    case 'regels': return <Regels />;
    case 'toon': return <TekstToon />;
    default: return <Controle />;
  }
}

/** Openbare naslag voor iedereen die schermen bouwt. Bron: components/pura. */
export default function DesignSystem() {
  useTaalVersie();
  const isMobile = useIsMobile();
  const [actief, setActief] = useState('start');
  const ga = (id: string) => { setActief(id); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };
  return <div className="min-h-screen bg-background">
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <div className={isMobile ? 'min-w-0 break-words' : undefined}><h1 className="text-lg font-semibold text-foreground">{tx('Pura Vida Design System')}</h1><p className="text-xs text-muted-foreground">{tx('Eén bron voor elke module')}</p></div>
        <Button variant="outline" size="touch" className={isMobile ? 'shrink-0' : undefined} asChild><a href="/dashboard"><Home className="h-4 w-4" />{tx('Naar app')}</a></Button>
      </div>
      <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6 lg:hidden">{SECTIES.map((s) => <Button key={s.id} variant={actief === s.id ? 'secondary' : 'ghost'} size="touch" className="shrink-0" onClick={() => ga(s.id)}>{s.label}</Button>)}</nav>
    </header>
    <div className="mx-auto flex max-w-7xl gap-4 px-4 py-6 sm:px-6">
      <nav className="hidden w-48 shrink-0 lg:block"><div className="sticky top-24 space-y-1">{SECTIES.map((s) => <Button key={s.id} variant={actief === s.id ? 'secondary' : 'ghost'} size="touch" className="w-full justify-start" onClick={() => ga(s.id)}>{s.label}</Button>)}</div></nav>
      <main className="min-w-0 flex-1 space-y-4">{SECTIES.map((s) => <section key={s.id} id={s.id} className="scroll-mt-32 space-y-4">
        <div><h2 className="text-xl font-semibold text-foreground">{s.titel}</h2><p className="text-sm text-muted-foreground">{s.uitleg}</p></div>
        <div className={`rounded-polar-lg border border-border bg-card p-4 sm:p-6 ${isMobile ? 'min-w-0 max-w-full overflow-x-auto [&_button]:min-h-11 [&_button]:min-w-11 [&_input]:min-h-11 [&_input]:text-base [&_[role=tablist]]:min-w-max [&_[role=tablist]]:overflow-x-auto [&_[role=tab]]:shrink-0 [&_[role=tab]]:whitespace-nowrap [&_table]:min-w-80' : ''}`}><Inhoud id={s.id} /></div>
      </section>)}</main>
    </div>
  </div>;
}
