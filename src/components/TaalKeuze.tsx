import { useEffect, useLayoutEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import * as RadioGroup from '@radix-ui/react-radio-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { TAAL_SLEUTEL, opgeslagenTaal } from '@/i18n';
import { moetTerugNaarNl, TALEN, VOERTAAL, type Taal } from '@/lib/taalTerugval';

let laatsteActiviteit = Date.now();
const oorspronkelijkeHtmlTaal = typeof document === 'undefined' ? '' : document.documentElement.lang;

/** Zet de taal na 5 minuten zonder aanraken terug naar Nederlands. Eén keer in de app gemonteerd. */
export function TaalTerugval() {
  const { i18n } = useTranslation();
  const { userLocation } = useUserLocation();
  const isMidsland = userLocation === 'Midsland';

  useLayoutEffect(() => {
    const taal = isMidsland ? opgeslagenTaal() : VOERTAAL;
    if (i18n.language !== taal) void i18n.changeLanguage(taal);
  }, [isMidsland, i18n]);

  useLayoutEffect(() => {
    document.documentElement.lang = isMidsland ? i18n.language : oorspronkelijkeHtmlTaal;
  }, [isMidsland, i18n.language]);

  useEffect(() => {
    if (!isMidsland) return;
    const actief = () => { laatsteActiviteit = Date.now(); };
    const controleer = () => {
      if (moetTerugNaarNl(i18n.language, laatsteActiviteit, Date.now())) kiesTaal(i18n, VOERTAAL);
    };
    window.addEventListener('pointerdown', actief, { passive: true });
    window.addEventListener('keydown', actief);
    const id = window.setInterval(controleer, 15_000);
    document.addEventListener('visibilitychange', controleer);
    controleer();
    return () => {
      window.removeEventListener('pointerdown', actief);
      window.removeEventListener('keydown', actief);
      document.removeEventListener('visibilitychange', controleer);
      window.clearInterval(id);
    };
  }, [isMidsland, i18n]);
  return null;
}

function kiesTaal(i18n: { changeLanguage: (t: string) => unknown }, taal: Taal) {
  laatsteActiviteit = Date.now();
  try { localStorage.setItem(TAAL_SLEUTEL, taal); } catch { /* opslag niet beschikbaar */ }
  void i18n.changeLanguage(taal);
}

const TAALNAMEN: Record<Taal, string> = { nl: 'Nederlands', en: 'English', es: 'Español' };

export function TaalKeuze({ compact = false }: { compact?: boolean }) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const label = t('algemeen.taal');
  const opties = (
    <RadioGroup.Root
      aria-label={label}
      value={i18n.language}
      onValueChange={taal => {
        if (TALEN.some(optie => optie === taal)) {
          kiesTaal(i18n, taal as Taal);
          setOpen(false);
        }
      }}
      className="flex flex-wrap gap-1"
    >
      {TALEN.map(taal => (
        <RadioGroup.Item key={taal} value={taal} lang={taal} className={cn(
          'inline-flex min-h-11 items-center justify-center rounded-lg px-2 text-xs font-medium focus-visible:ring-2 focus-visible:ring-ring',
          i18n.language === taal ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60',
        )}>
          {TAALNAMEN[taal]}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
  if (!compact) return opties;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label={label} title={label}>
          <Languages aria-hidden="true" className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="right" align="end" className="w-auto max-w-[90vw] p-2" aria-label={label}>
        {opties}
      </PopoverContent>
    </Popover>
  );
}
