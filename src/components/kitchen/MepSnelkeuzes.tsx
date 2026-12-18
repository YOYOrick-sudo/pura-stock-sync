import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MepFavoriet } from '@/hooks/useMepTaken';
import { KeukenBronTekst } from './KeukenBronTekst';

interface Props {
  favorieten: MepFavoriet[];
  keuken: boolean;
  west: boolean;
  disabled: boolean;
  vast: boolean;
  onKies: (f: MepFavoriet) => void;
}

/** Houd knoppen op hun plek terwijl iemand een taak instelt. */
export function MepSnelkeuzes({ favorieten, keuken, west, disabled, vast, onKies }: Props) {
  const { t } = useTranslation(undefined, { lng: west ? 'nl' : undefined });
  const [lijst, setLijst] = useState(favorieten);
  const viewport = useRef<HTMLDivElement>(null);
  const inhoud = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState(false);
  const [rechts, setRechts] = useState(false);
  const [inBeeld, setInBeeld] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!vast) setLijst(favorieten);
  }, [vast, favorieten]);

  useEffect(() => {
    const vak = viewport.current;
    const rij = inhoud.current;
    if (!vak || !rij) return;
    const meet = () => {
      setLinks(vak.scrollLeft > 2);
      setRechts(vak.scrollLeft + vak.clientWidth < vak.scrollWidth - 2);
    };
    meet();
    vak.addEventListener('scroll', meet, { passive: true });
    const maat = new ResizeObserver(meet);
    maat.observe(vak);
    maat.observe(rij);
    // Vraag geen vertalingen op voor de hele historie bij het openen van de MEP.
    const zicht = keuken && new IntersectionObserver(items => {
      setInBeeld(vorige => {
        const ids = new Set(vorige);
        for (const item of items) {
          const id = (item.target as HTMLElement).dataset.bron;
          if (!id) continue;
          if (item.isIntersecting) ids.add(id);
          else ids.delete(id);
        }
        return ids;
      });
    }, { root: vak, rootMargin: '0px 120px' });
    if (zicht) Array.from(rij.children).forEach(knop => zicht.observe(knop));
    return () => {
      vak.removeEventListener('scroll', meet);
      maat.disconnect();
      if (zicht) zicht.disconnect();
    };
  }, [keuken, lijst]);

  const schuif = (richting: number) => {
    const vak = viewport.current;
    if (vak) vak.scrollBy({
      left: Math.round(vak.clientWidth * 0.85) * richting,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };
  const pijlen = links || rechts;

  return (
    <div role="group" aria-label={t('mep.snelkeuzes')} className="flex min-w-0 items-center gap-1">
      {pijlen && <Button type="button" size="touch-icon" variant="outline" className="shrink-0"
        aria-label={t('mep.vorigeSnelkeuzes')} disabled={!links} onClick={() => schuif(-1)}>
        <ChevronLeft />
      </Button>}
      <div ref={viewport} className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div ref={inhoud} className="flex w-max items-center gap-2 py-0.5">
          {lijst.map(f => {
            const id = keuken && f.bron_id && inBeeld.has(f.bron_id) ? f.bron_id : null;
            const versie = JSON.stringify([f.bron_titel, f.handeling]);
            return (
              <button key={f.sleutel} data-bron={f.bron_id} type="button" disabled={disabled}
                onClick={() => onKies(f)}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-polar-md border border-border/60 bg-card px-3 text-sm font-medium transition-colors hover:bg-primary/5 active:bg-primary/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50">
                <Zap aria-hidden className="h-3.5 w-3.5 shrink-0 text-primary" />
                {id && f.bron_titel ? <KeukenBronTekst kind="taak" id={id} versie={versie} veld="titel" bron={f.bron_titel} /> : f.titel}
                {f.handeling && <span className="text-muted-foreground">· {id
                  ? <KeukenBronTekst kind="taak" id={id} versie={versie} veld="handeling" bron={f.handeling} />
                  : f.handeling}</span>}
              </button>
            );
          })}
        </div>
      </div>
      {pijlen && <Button type="button" size="touch-icon" variant="outline" className="shrink-0"
        aria-label={t('mep.volgendeSnelkeuzes')} disabled={!rechts} onClick={() => schuif(1)}>
        <ChevronRight />
      </Button>}
    </div>
  );
}
