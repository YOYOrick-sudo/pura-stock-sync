import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { KaartKop } from '@/components/pura/patronen';
import { cn } from '@/lib/utils';
import { moetOpenklappen } from '@/lib/mepInklap';

const sleutelVan = (naam: string) => `mep-inklap-gezien:${naam}`;

function leesGezien(naam: string): number | null {
  try {
    const w = localStorage.getItem(sleutelVan(naam));
    return w == null ? null : Number(w);
  } catch {
    return null;
  }
}

function bewaarGezien(naam: string, aantal: number) {
  try { localStorage.setItem(sleutelVan(naam), String(aantal)); } catch { /* opslag niet beschikbaar */ }
}

/** Standaard ingeklapt; klapt vanzelf open zodra er een nieuwe open aanvraag bijkomt. */
export function useAutoInklap(naam: string, aantal: number, aan = true) {
  const [open, setOpen] = useState(() => aan && moetOpenklappen(leesGezien(naam), aantal));
  const [nieuw, setNieuw] = useState(open);
  useEffect(() => {
    if (!aan) return;
    const gezien = leesGezien(naam);
    if (moetOpenklappen(gezien, aantal)) {
      setOpen(true);
      setNieuw(true);
    } else if (gezien != null && aantal < gezien) {
      bewaarGezien(naam, aantal);
    }
  }, [naam, aantal, aan]);
  const wissel = () => {
    setOpen((o) => {
      if (o) bewaarGezien(naam, aantal);
      return !o;
    });
    setNieuw(false);
  };
  return { open, nieuw, wissel };
}

export function MepInklapKop({ icoon, titel, teller, open, nieuw, onWissel }: {
  icoon?: LucideIcon; titel: ReactNode; teller?: number; open: boolean; nieuw: boolean; onWissel: () => void;
}) {
  useTaalVersie();
  return (
    <button type="button" onClick={onWissel} aria-expanded={open} className="block w-full min-h-11 text-left">
      <KaartKop
        icoon={icoon}
        titel={titel}
        teller={teller}
        rechts={<>
          {nieuw && <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-label={tx('Nieuw')} />}
          <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform duration-200', open && 'rotate-180')} />
        </>}
      />
    </button>
  );
}
