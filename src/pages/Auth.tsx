import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, LogIn, Building2, Store, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import logoOfficial from '@/assets/pura-vida-logo-sea-cropped.png';
import { getLocationDisplayName } from '@/lib/utils';
import { PWAInstallHint } from '@/components/PWAInstallHint';
import { devError } from "@/lib/devLog";
import { withTimeout } from '@/lib/withTimeout';
import { HerstelKnop } from '@/components/auth/HerstelKnop';
import { StartScherm } from '@/components/auth/StartScherm';
import { useAuthStatus } from '@/contexts/AuthContext';

const Auth = () => {
  const mt = useMidslandVertaling();

  const navigate = useNavigate();
  const [cooldown, setCooldown] = useState(0);
  const cooldownTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownTimer.current) window.clearInterval(cooldownTimer.current);
    };
  }, []);

  const startCooldown = (seconds: number) => {
    setCooldown(seconds);
    if (cooldownTimer.current) window.clearInterval(cooldownTimer.current);
    cooldownTimer.current = window.setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          if (cooldownTimer.current) window.clearInterval(cooldownTimer.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [selection, setSelection] = useState<'daily' | 'foodbar' | 'personal'>('daily');
  const [personalEmail, setPersonalEmail] = useState('');

  const mode: 'shared' | 'personal' = selection === 'personal' ? 'personal' : 'shared';
  const location: 'West' | 'Midsland' = selection === 'foodbar' ? 'Midsland' : 'West';

  const getEmailForLocation = (loc: 'West' | 'Midsland') => {
    return loc === 'West'
      ? 'purawestkeuken@puravidafoodbar.nl'
      : 'puramidsland@puravidafoodbar.nl';
  };


  const { status: authStatus, offline: authOffline, opnieuw: authOpnieuw } = useAuthStatus();

  useEffect(() => {
    if (authStatus === 'ingelogd') navigate('/dashboard', { replace: true });
  }, [authStatus, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldown > 0) return;
    if (!password.trim()) { toast.error(mt("Vul het wachtwoord in")); return; }
    if (mode === 'personal' && !personalEmail.trim()) { toast.error(mt("Vul je e-mailadres in")); return; }
    setLoading(true);
    try {
      const emailToUse = mode === 'personal' ? personalEmail.trim() : getEmailForLocation(location);

      // Hard timeout as a safety net: if the client hangs, surface it instead of
      // spinning forever on "Bezig met inloggen".
      const signInPromise = supabase.auth.signInWithPassword({ email: emailToUse, password });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), 12_000)
      );
      const { data, error } = await Promise.race([signInPromise, timeoutPromise]) as Awaited<typeof signInPromise>;

      if (error) {
        const status = (error as any).status;
        const msg = error.message || '';
        if (status === 429 || /rate limit/i.test(msg)) {
          toast.error(mt("Te veel inlogpogingen"), { description: mt("Wacht 30 seconden en probeer opnieuw.") });
          startCooldown(30);
        } else if (msg.includes('Invalid login credentials')) {
          toast.error(mt("Onjuiste inloggegevens"), { description: mt("Controleer je gebruikersnaam en wachtwoord") });
        } else {
          toast.error(mt("Inloggen mislukt"), { description: msg });
        }
        return;
      }

      if (data.session) {
        if (mode === 'shared') {
          // Locatiecontrole mag het inloggen nooit laten hangen: bij een trage
          // of vastgelopen bevraging gaan we gewoon door naar het dashboard.
          let userRole: { location: string | null } | null = null;
          let controleGelukt = true;
          try {
            const res = await withTimeout(
              supabase
                .from('user_roles')
                .select('location')
                .eq('user_id', data.session.user.id)
                .maybeSingle(),
              8000,
            );
            userRole = (res.data as { location: string | null } | null) ?? null;
            if (res.error) controleGelukt = false;
          } catch {
            controleGelukt = false;
          }

          if (controleGelukt && userRole?.location !== location) {
            toast.error(mt("Verkeerde locatie detecteerd"), { description: `Deze account hoort bij ${getLocationDisplayName(userRole?.location || '')}` });
            await supabase.auth.signOut();
            return;
          }
          toast.success(`Welkom bij ${getLocationDisplayName(location)}!`);
        } else {
          toast.success(mt("Welkom terug!"));
        }
        navigate('/dashboard');
      }
    } catch (error) {
      const isTimeout = error instanceof Error && error.message === 'timeout';
      if (import.meta.env.DEV) {
        devError('Login failed:', error instanceof Error ? error.message : 'unknown');
      }
      if (isTimeout) {
        toast.error(mt("Inloggen duurt te lang"), { description: mt("Ververs de pagina en probeer opnieuw.") });
      } else {
        toast.error(mt("Er ging iets mis"), { description: mt("Probeer het opnieuw") });
      }
    } finally {
      setLoading(false);
    }
  };

  // Nog niet zeker of iemand ingelogd is (of net doorgestuurd): rustig
  // startscherm in plaats van een kort zichtbaar inlogformulier.
  if (authStatus !== 'uitgelogd' && !loading) {
    return <StartScherm offline={authOffline} opnieuw={authOpnieuw} />;
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-[calc(1rem+var(--safe-top))] md:p-8 bg-background">
      <div
        className="w-full max-w-[420px] bg-card border border-border/60 rounded-polar-xl overflow-hidden shadow-[var(--shadow-card)]"
      >
        {/* Header */}
        <div className="px-5 md:px-8 pt-10 pb-2">
          <div className="text-center mb-4">
            <img 
              src={logoOfficial} 
              alt={mt("Pura Vida Foodbar")} 
              className="h-16 w-auto mx-auto"
            />
          </div>
          <div className="text-center">
            <div className="text-[12px] text-muted-foreground/80 flex items-center justify-center gap-2">
              <span>{mt("Operationeel Systeem")}</span>
              <span className="text-border">•</span>
              <span>{mt("Pura Vida Foodbar")}</span>
            </div>
          </div>
        </div>

        {/* Login Form */}
        <div className="px-5 md:px-8 pt-6 pb-8">
          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div>
              <label className="text-[11px] font-medium text-foreground/45 block mb-2">{mt("\n                Kies inlogmethode\n              ")}</label>
              <div className="grid grid-cols-3 gap-2 md:gap-3">
                {([
                  { key: 'daily' as const, label: mt("Daily"), icon: Building2 },
                  { key: 'foodbar' as const, label: mt("Foodbar"), icon: Store },
                  { key: 'personal' as const, label: mt("Persoonlijk"), icon: UserRound },
                ]).map(({ key, label, icon: Icon }) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => !loading && setSelection(key)}
                    disabled={loading}
                    className={`flex flex-col items-center justify-center gap-2 min-h-[44px] py-4 px-1 md:py-5 md:px-2 rounded-[16px] transition-all duration-200 active:scale-[0.98]
                      ${selection === key
                        ? 'bg-primary/10 text-primary ring-1 ring-primary/20 shadow-[0_2px_8px_-2px_rgba(22,163,74,0.15)]'
                        : 'bg-card/60 text-muted-foreground border border-border/30 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:text-foreground hover:bg-card/80 hover:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.06)] hover:-translate-y-[1px]'
                      } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-[13px] md:text-[14px] font-semibold">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {mode === 'personal' && (
              <div>
                <label htmlFor="pemail" className="text-[11px] font-medium text-foreground/45 block mb-2">{mt("\n                  E-mail\n                ")}</label>
                <input
                  id="pemail"
                  type="email"
                  value={personalEmail}
                  onChange={(e) => setPersonalEmail(e.target.value)}
                  placeholder="jouw@puravidafoodbar.nl"
                  disabled={loading}
                  autoComplete="email"
                  className="w-full h-12 px-4 text-[15px] text-foreground bg-background border border-border/60 rounded-xl outline-none transition-all focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
                />
              </div>
            )}



            <div>
              <label htmlFor="password" className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80 block mb-2">{mt("\n                Wachtwoord\n              ")}</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mt("Vul je wachtwoord in")}
                disabled={loading}
                autoComplete="current-password"
                autoFocus
                className="w-full h-12 px-4 text-[15px] text-foreground bg-background border border-border/60 rounded-xl outline-none transition-all focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading || cooldown > 0}
              className={`w-full h-12 rounded-xl text-[15px] font-semibold text-primary-foreground flex items-center justify-center gap-2 transition-all
                ${loading || cooldown > 0 ? 'bg-muted-foreground cursor-not-allowed' : 'bg-primary hover:opacity-90 hover:-translate-y-[1px] cursor-pointer'}`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{mt("Bezig met inloggen...")}</span>
                </>
              ) : cooldown > 0 ? (
                <span>{mt("Wacht ")}{cooldown}s…</span>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{mt("Inloggen")}</span>
                </>
              )}
            </button>

          </form>

          <div className="mt-4 pt-3 border-t border-border/40">
            <HerstelKnop />
          </div>
        </div>
      </div>
      <PWAInstallHint />
    </div>
  );

};

export default Auth;
