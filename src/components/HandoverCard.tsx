import { useKeukenVertaling } from '@/hooks/useKeukenVertaling';
import { KeukenVertalingInfo } from '@/components/kitchen/KeukenVertalingInfo';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Clock, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { overdrachtAfdeling } from '@/lib/takenApparaat';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { useFoodbarTekst } from '@/hooks/useFoodbarTekst';
import { foodbarDatumTijd } from '@/i18n/takenFoodbar';
import { OverdrachtVertaalStatus } from '@/components/kitchen/OverdrachtVertaalStatus';
import { overdrachtStatus } from '@/lib/overdrachtVertaling';

/** Pas na een korte wachttijd waar; voorkomt een flits van 'Vertalen…' bij een Nederlands scherm. */
function useVertraagd(aan: boolean, ms: number) {
  const [verstreken, setVerstreken] = useState(false);
  useEffect(() => {
    if (!aan) { setVerstreken(false); return; }
    const t = setTimeout(() => setVerstreken(true), ms);
    return () => clearTimeout(t);
  }, [aan, ms]);
  return aan && verstreken;
}

type SaveState = 'idle' | 'saving' | 'saved';

export const HandoverCard = () => {
  const { userLocation } = useUserLocation();
  const afdeling = overdrachtAfdeling(userLocation, useTakenApparaat());
  return <HandoverCardInhoud key={userLocation === 'Midsland' ? `${userLocation}:${afdeling}` : 'west'}/>;
};

const HandoverCardInhoud = () => {
  const { userLocation } = useUserLocation();
  const afdeling = overdrachtAfdeling(userLocation, useTakenApparaat());
  const { tf, taal } = useFoodbarTekst(userLocation);
  const vertaalOpslagmelding = useRef(tf);
  useLayoutEffect(() => { vertaalOpslagmelding.current = tf; }, [tf]);
  const draftKey = `handover-draft-${userLocation || 'unknown'}${afdeling === 'keuken' ? '-keuken' : ''}`;
  const [isFocused, setIsFocused] = useState(false);
  const [memoText, setMemoText] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const queryClient = useQueryClient();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const savedTextRef = useRef<string>('');
  const memoTextRef = useRef<string>('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getDraft = () => {
    try { return localStorage.getItem(draftKey); } catch { return null; }
  };
  const setDraft = (value: string | null) => {
    try {
      if (value === null) localStorage.removeItem(draftKey);
      else localStorage.setItem(draftKey, value);
    } catch { /* localStorage niet beschikbaar: geen concept */ }
  };

  const { data: latestMemo, isLoading } = useQuery({
    queryKey: ['handover-memo', userLocation, afdeling],
    queryFn: async () => {
      let query = supabase.from('handover_memos').select('*').eq('location', userLocation);
      if (userLocation === 'Midsland') query = query.eq('afdeling', afdeling);
      const { data, error } = await query.order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!userLocation,
  });

  // Alleen de opgeslagen, actuele versie gaat naar de vertaling: niet tijdens typen en niet elke tussenversie
  // die een andere iPad kort na elkaar opslaat. De eerste keer direct, daarna na een korte rust.
  const serverId = latestMemo?.id as string | undefined;
  const serverTekst = latestMemo?.message ?? '';
  const [vertaalBron, setVertaalBron] = useState<{ id: string; message: string } | null>(null);
  const eersteBron = useRef(true);
  useEffect(() => {
    if (!serverId || !serverTekst) { setVertaalBron(null); return; }
    if (isFocused) return;
    const t = setTimeout(() => { eersteBron.current = false; setVertaalBron({ id: serverId, message: serverTekst }); }, eersteBron.current ? 0 : 2000);
    return () => clearTimeout(t);
  }, [serverId, serverTekst, isFocused]);
  const bronActueel = !!vertaalBron && vertaalBron.id === serverId && vertaalBron.message === serverTekst;
  const magVertalen = bronActueel && !isFocused && memoText === serverTekst;
  const vertaling = useKeukenVertaling('overdracht', magVertalen ? serverId : undefined, magVertalen ? serverTekst : '', true);
  const wachtOpVertaling = vertaling.actief && !!serverTekst && (!bronActueel || vertaling.wachtend);
  const traagNl = useVertraagd(vertaling.actief && bronActueel && vertaling.wachtend, 1500);
  const status = overdrachtStatus({
    bezig: vertaling.taal === 'nl' ? traagNl : wachtOpVertaling,
    fout: bronActueel && vertaling.fout,
    velden: bronActueel ? vertaling.fields : [],
    bron: serverTekst,
  });
  const [bronBewerken, setBronBewerken] = useState(false);
  useEffect(() => { if (!isFocused) setBronBewerken(false); }, [afdeling, userLocation, vertaling.taal, isFocused]);
  useEffect(() => { memoTextRef.current = memoText; }, [memoText]);
  useEffect(() => { savedTextRef.current = (latestMemo?.message || '').trim(); }, [latestMemo?.message]);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [memoText, latestMemo?.message, bronBewerken]);

  useEffect(() => {
    if (!userLocation) return;
    const channel = supabase
      .channel(`handover-memos-changes-${afdeling}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'handover_memos', filter: `location=eq.${userLocation}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['handover-memo', userLocation, afdeling] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userLocation, queryClient, afdeling]);

  // Kernopslag: alleen schrijven als de tekst echt afwijkt van de laatst bewaarde versie
  const saveNow = useCallback(async (value?: string) => {
    if (!userLocation) return;
    const text = (value ?? memoTextRef.current).trim();
    if (text === savedTextRef.current) return;
    setSaveState('saving');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaveState('idle'); return; }
    const { error } = await supabase
      .from('handover_memos')
      .insert({ location: userLocation, ...(userLocation === 'Midsland' ? { afdeling } : {}), message: text, created_by: user.id });
    if (error) {
      setSaveState('idle');
      toast.error(vertaalOpslagmelding.current('Kon overdracht niet opslaan'));
      return;
    }
    savedTextRef.current = text;
    setDraft(null);
    setSaveState('saved');
    queryClient.invalidateQueries({ queryKey: ['handover-memo', userLocation, afdeling] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLocation, queryClient, draftKey, afdeling]);

  // Automatisch opslaan na een korte pauze in het typen
  useEffect(() => {
    if (!isFocused || !userLocation) return;
    if (memoText.trim() === savedTextRef.current) return;
    setSaveState('idle');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { void saveNow(); }, 1500);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [memoText, isFocused, userLocation, saveNow]);

  // Opslaan bij wegklikken / app naar achtergrond
  useEffect(() => {
    const flush = () => { void saveNow(); };
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, [saveNow]);

  // Concept bewaren bij elke toetsaanslag zolang het afwijkt van de server-versie
  useEffect(() => {
    if (!isFocused || !userLocation) return;
    if (memoText.trim() !== savedTextRef.current) setDraft(memoText);
    else setDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memoText, isFocused, userLocation]);

  // Herstel een niet-opgeslagen concept zodra de server-versie bekend is
  const draftCheckedRef = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading || !userLocation) return;
    // Per afdeling: keuken- en bedieningsconcept worden apart hersteld.
    if (draftCheckedRef.current === draftKey) return;
    draftCheckedRef.current = draftKey;
    const draft = getDraft();
    if (draft !== null && draft.trim() !== (latestMemo?.message || '').trim()) {
      setMemoText(draft);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, userLocation, latestMemo?.message, draftKey]);

  // Serverversie overnemen zolang hier niemand aan het typen is
  useEffect(() => {
    if (isFocused) return;
    // Een niet-opgeslagen concept van deze afdeling gaat voor op de serverversie.
    const concept = userLocation === 'Midsland' ? getDraft() : null;
    const server = latestMemo?.message || '';
    setMemoText(concept !== null && concept.trim() !== server.trim() ? concept : server);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestMemo?.message, isFocused, draftKey]);

  const cardClasses = "bg-card border border-border/60 rounded-[20px] shadow-[var(--shadow-card)]";

  if (isLoading) {
    return (
      <div className={`${cardClasses} p-5 min-h-[100px]`}>
        <div className="animate-pulse">
          <div className="h-4 bg-muted rounded w-1/4 mb-2"></div>
          <div className="h-6 bg-muted rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  const handleWissen = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setMemoText('');
    setDraft(null);
    void saveNow('');
    textareaRef.current?.focus();
  };

  return (
    <div className={`${cardClasses} p-5 flex flex-col gap-3 min-h-[100px]`}>
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <ClipboardList size={18} className="text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              {userLocation === 'Midsland' ? tf(afdeling === 'keuken' ? 'Overdracht keuken' : 'Overdracht bediening') : 'Overdracht - Bijzonderheden'}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground pl-[26px]">
            {tf('Voor de volgende dienst')}
          </p>
        </div>
      </div>

      {vertaling.actief && !isFocused && !bronBewerken && !!serverTekst && memoText === serverTekst ? <div className="flex flex-col gap-2"><div className="flex items-start gap-2">
        <p className="flex-1 whitespace-pre-wrap break-words">{vertaling.tekst('message', serverTekst)}</p>
        <KeukenVertalingInfo bron={serverTekst} fields={bronActueel ? vertaling.fields : []} fout={bronActueel && vertaling.fout}/>
        <Button variant="outline" size="touch" onClick={() => {setBronBewerken(true); setTimeout(()=>textareaRef.current?.focus(),0);}}>{vertaling.taal==='es'?'Editar':vertaling.taal==='en'?'Edit':'Bewerken'}</Button>
      </div>
        <OverdrachtVertaalStatus taal={vertaling.taal} status={status} onOpnieuw={vertaling.opnieuw}/>
      </div> : <div className="relative">
        <Textarea
          ref={textareaRef}
          value={memoText}
          onChange={(e) => setMemoText(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            void saveNow();
            setIsFocused(false);
            setBronBewerken(false);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              (e.target as HTMLTextAreaElement).blur();
            }
          }}
          placeholder={tf('Noteer hier belangrijke informatie voor de volgende shift:\n• Speciale afspraken of afhalingen\n• Bijzonderheden van vandaag\n• Aandachtspunten voor straks')}
          rows={3}
          className="resize-none overflow-hidden pr-12"
          style={{ whiteSpace: 'pre-wrap' }}
        />
        {isFocused && memoText.trim().length > 0 && (
          <button
            type="button"
            aria-label={tf('Overdracht wissen')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleWissen}
            className="absolute top-1 right-1 h-11 w-11 flex items-center justify-center rounded-[14px] text-muted-foreground/70 hover:text-foreground hover:bg-muted transition-colors"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>}

      <div className="flex items-center justify-between min-h-[20px]">
        {latestMemo?.message ? (
          <div className="flex items-center gap-1.5">
            <Clock size={14} className="text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              {taal === 'nl'
                ? `Laatst bijgewerkt: ${new Date(latestMemo.updated_at).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                : tf('Laatst bijgewerkt: {{x}}', { x: foodbarDatumTijd(new Date(latestMemo.updated_at), taal) })}
            </p>
          </div>
        ) : <span />}
        {saveState !== 'idle' && (
          <p className="text-xs text-muted-foreground ml-auto">
            {tf(saveState === 'saving' ? 'Opslaan…' : 'Opgeslagen')}
          </p>
        )}
      </div>
    </div>
  );
};
