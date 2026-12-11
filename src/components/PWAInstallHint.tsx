import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { useEffect, useState } from 'react';
import { Share, X } from 'lucide-react';

const DISMISS_KEY = 'pwa-install-hint-dismissed';

function isIpadSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // iPadOS 13+ reports as Mac; detect via touch points
  const isIpad =
    /iPad/.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIpad && isSafari;
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  if ((navigator as any).standalone === true) return true;
  return false;
}

export const PWAInstallHint = () => {
  const mt = useMidslandVertaling();

  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    if (!isIpadSafari()) return;
    try {
      if (localStorage.getItem(DISMISS_KEY)) return;
    } catch {
      // ignore
    }
    setShow(true);
  }, []);

  if (!show) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
    setShow(false);
  };

  return (
    <div className="fixed bottom-[calc(1rem+var(--onderbalk)+var(--safe-bottom))] left-1/2 z-50 w-[calc(100%-2rem-var(--safe-left)-var(--safe-right))] max-w-[440px] -translate-x-1/2">
      <div className="bg-card border border-border rounded-2xl shadow-elevated p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
          <Share className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 text-sm text-foreground leading-snug">
          <div className="font-semibold mb-0.5">{mt("Tip voor de iPad")}</div>
          <div className="text-muted-foreground">{mt("\n            Tik op ")}<span className="font-medium text-foreground">{mt("Delen")}</span> →{' '}
            <span className="font-medium text-foreground">{mt("Zet op beginscherm")}</span>{mt(" voor een\n            stabielere sessie (minder vaak opnieuw inloggen).\n          ")}</div>
        </div>
        <button
          onClick={dismiss}
          aria-label={mt("Sluiten")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-muted-foreground hover:bg-muted"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PWAInstallHint;
