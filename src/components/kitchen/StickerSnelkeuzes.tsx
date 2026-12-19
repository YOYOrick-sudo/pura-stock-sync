import { useRef, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n/tx';

export const PER_PAGINA = 6;

/** Eén pagina blijft even breed als het vak, ook bij draaien van de iPad. */
export function StickerSnelkeuzes({ knoppen }: { knoppen: ReactElement[] }) {
  const { t } = useTranslation();
  const viewport = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const aantal = Math.ceil(knoppen.length / PER_PAGINA);
  const pagina = Math.min(index, aantal - 1);

  function gaNaar(doel: number) {
    const vak = viewport.current;
    if (!vak) return;
    vak.scrollTo({
      left: doel * vak.clientWidth,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }

  return (
    <div role="group" aria-label={t('printen.snelkeuzes')}>
      <div className="-mt-1 mb-1 flex flex-wrap items-center justify-between gap-1">
        <div className="text-xs text-muted-foreground">
          <div className="font-semibold uppercase tracking-wide">{t('printen.snelkeuzes')}</div>
          <div className="flex items-center gap-1"><Sparkles className="h-3 w-3" />{tx('meest geprint')}</div>
        </div>
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" size="touch-icon" className="bg-muted/60" disabled={pagina === 0}
            aria-label={t('mep.vorigeSnelkeuzes')} onClick={() => gaNaar(pagina - 1)}>
            <ChevronLeft />
          </Button>
          <span aria-live="polite" aria-atomic="true" className="min-w-12 text-center text-xs tabular-nums text-muted-foreground">
            {pagina + 1} / {aantal}
          </span>
          <Button type="button" variant="outline" size="touch-icon" className="bg-muted/60" disabled={pagina === aantal - 1}
            aria-label={t('mep.volgendeSnelkeuzes')} onClick={() => gaNaar(pagina + 1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div
        ref={viewport}
        className="-mx-1 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [container-type:inline-size] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={({ currentTarget: vak }) => {
          if (vak.clientWidth) setIndex(Math.max(0, Math.min(aantal - 1, Math.round(vak.scrollLeft / vak.clientWidth))));
        }}
      >
        {Array.from({ length: aantal }, (_, i) => (
          <div key={i} className="grid w-full min-w-0 shrink-0 snap-start grid-cols-2 grid-rows-3 gap-2 px-1 [@container(min-width:25rem)]:grid-cols-3 [@container(min-width:25rem)]:grid-rows-2">
            {knoppen.slice(i * PER_PAGINA, (i + 1) * PER_PAGINA)}
          </div>
        ))}
      </div>
    </div>
  );
}
