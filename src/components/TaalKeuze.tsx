import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { TAAL_SLEUTEL } from '@/i18n';
import { moetTerugNaarNl, TALEN, VOERTAAL, type Taal } from '@/lib/taalTerugval';

let laatsteActiviteit = Date.now();

/** Zet de taal na 5 minuten zonder aanraken terug naar Nederlands. Eén keer in de app gemonteerd. */
export function TaalTerugval() {
  const { i18n } = useTranslation();
  useEffect(() => {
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
  }, [i18n]);
  return null;
}

function kiesTaal(i18n: { changeLanguage: (t: string) => unknown }, taal: Taal) {
  laatsteActiviteit = Date.now();
  try { localStorage.setItem(TAAL_SLEUTEL, taal); } catch { /* opslag niet beschikbaar */ }
  void i18n.changeLanguage(taal);
}

export function TaalKeuze() {
  const { i18n, t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t('algemeen.taal')} className="inline-flex items-center gap-0.5 rounded-full border border-border/60 bg-muted/60 p-0.5">
      {TALEN.map((taal) => {
        const actief = i18n.language === taal;
        return (
          <button
            key={taal}
            type="button"
            role="radio"
            aria-checked={actief}
            onClick={() => kiesTaal(i18n, taal)}
            className={cn(
              'flex h-11 min-w-11 items-center justify-center rounded-full px-2 text-xs font-medium uppercase transition-all duration-150',
              actief ? 'bg-card text-foreground shadow-sm ring-1 ring-border/50' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {taal}
          </button>
        );
      })}
    </div>
  );
}
