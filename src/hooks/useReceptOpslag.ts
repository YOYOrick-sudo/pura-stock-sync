import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { tx } from '@/i18n/tx';
import { leesReceptOpnieuw, ReceptConflict, schrijfRecept } from '@/lib/bewaarRecept';
import { formulierVan, receptFout, receptWijziging, type ReceptBron, type ReceptFormulier } from '@/lib/receptWijziging';
import { withTimeout } from '@/lib/withTimeout';

type Status = 'automatisch' | 'wacht' | 'bezig' | 'bewaard' | 'offline' | 'fout' | 'conflict' | 'ongeldig';
type Concept = { versie: string; poging?: string; invoer: ReceptFormulier; bekendeRegels: string[] };

function leesConcept(sleutel: string) {
  try {
    const c: Concept = JSON.parse(sessionStorage.getItem(sleutel) ?? 'null');
    if (c?.versie && c.invoer && Array.isArray(c.invoer.ingredients) && Array.isArray(c.bekendeRegels)) return c;
  } catch { /* De browser kan lokale opslag blokkeren. */ }
}

// Formulier is per combinatie van recept, vestiging, apparaatmodus en gebruiker gemount.
// Een herlezing van de server mag de invoer tijdens het typen niet terugzetten.
export function useReceptOpslag(bron: ReceptBron | undefined, gebruiker?: string) {
  const qc = useQueryClient();
  const id = bron?.recipe.id;
  const sleutel = id && gebruiker ? 'recept-concept-v1:' + gebruiker + ':' + id : '';
  const [basis] = useState(() => formulierVan(bron));
  const [hersteld] = useState(() => sleutel ? leesConcept(sleutel) : undefined);
  const [invoer, setInvoer] = useState(hersteld?.invoer ?? basis);
  const [status, setStatus] = useState<Status>('automatisch');
  const staat = useRef({
    basis, invoer, versie: hersteld?.versie ?? bron?.recipe.updated_at,
    bekendeRegels: hersteld?.bekendeRegels ?? basis.ingredients.map(r => r.id),
    poging: hersteld?.poging, herlezen: !!hersteld, conflict: false, actief: false,
    gewijzigd: false, lopend: null as Promise<boolean> | null,
  });

  const concept = useCallback((wissen = false) => {
    const s = staat.current;
    try {
      if (wissen) sessionStorage.removeItem(sleutel);
      else sessionStorage.setItem(sleutel, JSON.stringify({
        versie: s.versie, poging: s.poging, invoer: s.invoer, bekendeRegels: s.bekendeRegels,
      }));
    } catch { /* Opslaan op de server blijft werken in privémodus. */ }
  }, [sleutel]);

  const opslaan = useCallback((): Promise<boolean> => {
    const s = staat.current;
    if (!sleutel || s.conflict) return Promise.resolve(false);
    if (s.lopend) return s.lopend;
    if (!s.gewijzigd) return Promise.resolve(true);

    const voerUit = async () => {
      try {
        if (!navigator.onLine) { setStatus('offline'); return false; }
        setStatus('bezig');
        if (s.herlezen) {
          const vers = await withTimeout(leesReceptOpnieuw(id));
          const versie = vers.recipe.updated_at;
          // Alleen onze eigen, mogelijk gedeeltelijke schrijfactie mag worden hervat.
          if (versie !== s.versie && (!s.poging || Date.parse(versie) !== Date.parse(s.poging))) {
            throw new ReceptConflict();
          }
          // Een regel die deze editor nooit heeft gezien is geen verwijderopdracht.
          if (vers.ingredients.some(r => !s.bekendeRegels.includes(r.id))) throw new ReceptConflict();
          s.basis = formulierVan(vers);
          qc.setQueryData(['recipes', 'detail', id], vers);
          void qc.invalidateQueries({ queryKey: ['recipes', 'list'] });
          void qc.invalidateQueries({ queryKey: ['allergenen'] });
          s.versie = versie;
          s.herlezen = false;
          s.poging = undefined;
          concept();
        }
        // Eén schrijver. Een tweede tik tijdens een lopend verzoek gebruikt de nieuwste invoer.
        while (true) {
          const moment = s.invoer;
          if (receptFout(moment, s.basis)) { setStatus('ongeldig'); return false; }
          const delta = receptWijziging(s.basis, moment);
          if (!delta) break;
          s.bekendeRegels = [...s.basis.ingredients.map(r => r.id), ...delta.nieuw.map(r => r.id)];
          s.poging = new Date(Math.max(Date.now(), Date.parse(s.versie) + 1)).toISOString();
          concept();
          s.versie = await schrijfRecept(id, gebruiker, s.versie, s.poging, delta);
          s.poging = undefined;
          s.basis = moment;
          s.bekendeRegels = moment.ingredients.map(r => r.id);
          void qc.invalidateQueries({ queryKey: ['recipes'] });
          if (delta.nieuw.length || delta.gewijzigd.length || delta.verwijderd.length) {
            void qc.invalidateQueries({ queryKey: ['allergenen'] });
            void qc.invalidateQueries({ queryKey: ['recept-regel-count', id] });
            void qc.invalidateQueries({ queryKey: ['keten', 'recept-regels'] });
          }
          if (s.invoer === moment) break;
          concept();
        }
        s.gewijzigd = false;
        concept(true);
        setStatus('bewaard');
        return true;
      } catch (e) {
        s.conflict = e instanceof ReceptConflict;
        s.herlezen = true;
        setStatus(s.conflict ? 'conflict' : navigator.onLine ? 'fout' : 'offline');
        if (!s.actief) toast.error(tx('Niet opgeslagen — probeer opnieuw'));
        return false;
      }
    };
    s.lopend = voerUit().finally(() => { s.lopend = null; });
    return s.lopend;
  }, [sleutel, gebruiker, id, concept, qc]);

  useLayoutEffect(() => {
    if (!sleutel) return;
    const s = staat.current;
    s.invoer = invoer;
    const fout = receptFout(invoer, s.basis);
    const wasGewijzigd = s.gewijzigd;
    s.gewijzigd = !!(s.lopend || s.herlezen || fout || receptWijziging(s.basis, invoer));
    if (!s.gewijzigd) {
      if (wasGewijzigd) { concept(true); setStatus('bewaard'); }
      return;
    }
    concept();
    if (s.conflict) return;
    if (fout) { setStatus('ongeldig'); return; }
    if (!navigator.onLine) { setStatus('offline'); return; }
    if (s.lopend) return;
    setStatus('wacht');
    const timer = setTimeout(() => { void opslaan(); }, 900);
    return () => clearTimeout(timer);
  }, [invoer, sleutel, opslaan, concept]);

  useLayoutEffect(() => {
    if (!sleutel) return;
    const s = staat.current;
    s.actief = true;
    const spoel = () => { if (s.gewijzigd && !receptFout(s.invoer, s.basis)) void opslaan(); };
    const waarschuw = (e: BeforeUnloadEvent) => {
      if (!s.gewijzigd) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', waarschuw);
    window.addEventListener('online', spoel);
    window.addEventListener('pagehide', spoel);
    document.addEventListener('visibilitychange', spoel);
    return () => {
      s.actief = false;
      window.removeEventListener('beforeunload', waarschuw);
      window.removeEventListener('online', spoel);
      window.removeEventListener('pagehide', spoel);
      document.removeEventListener('visibilitychange', spoel);
      spoel();
    };
  }, [sleutel, opslaan]);

  const verwerp = () => {
    staat.current.gewijzigd = false;
    concept(true);
    void qc.invalidateQueries({ queryKey: ['recipes', 'detail', id] });
  };

  return { invoer, setInvoer, status, fout: receptFout(invoer, staat.current.basis), opslaan, verwerp };
}
