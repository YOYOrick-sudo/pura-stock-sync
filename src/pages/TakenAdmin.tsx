import { toegestaneTakenFases } from '@/lib/keukenFases';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
// /taken/admin — overzicht van alle takenlijsten met sidebar zichtbaar.
// West werkt allround: één kaart per fase (geen Bediening/Keuken splitsing).
// Onderdelen worden per lijst beheerd op /taken/beheer.
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SidebarLayout } from '@/components/SidebarLayout';
import { useIsMobile } from '@/hooks/use-mobile';
import { useFoodbarTekst } from '@/hooks/useFoodbarTekst';
import { hoortBijMidslandApparaat } from '@/lib/takenApparaat';
import { kopGroepen, kantTellers, kantLabel, keukenTaal } from '@/lib/keukenKopGroepen';

type Phase = 'open' | 'tussen' | 'borrel' | 'sluit';
type Department = 'voorkant' | 'achterkant';

interface ListCard {
  key: string;
  phase: Phase;
  department?: Department;
  title: string;
  taskCount: number;
  categoryCount: number;
  /** Vaste keukenlijst: aantal koppen en taken per kant (alleen weergave). */
  kanten?: { kant: string; aantal: number }[];
  uitKop?: boolean;
}

const PHASE_LABEL: Record<Phase, string> = {
  open: 'Openen',
  tussen: 'Tussen',
  borrel: 'Borrel',
  sluit: 'Sluiten',
};

function TakenAdminInner() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { userLocation } = useUserLocation();
  const isWest = userLocation === 'West';
  const modus = useTakenApparaat();
  const { tf, taal } = useFoodbarTekst(userLocation);
  const isManagedLocation = userLocation === 'West' || userLocation === 'Midsland';

  // Actieve templates per locatie — voor het tellen van taken per fase.
  const { data: templates, isLoading } = useQuery({
    queryKey: ['foh-admin-templates', userLocation],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('foh_daily_templates')
        .select('id, phase, department, template_name, is_active, kop, kant, category, sort_order')
        .eq('location', userLocation)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userLocation,
  });

  // Aantal onderdelen per fase (uit foh_category_order).
  const { data: categoryCountsByPhase } = useQuery({
    queryKey: ['foh-admin-category-counts', userLocation],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('foh_category_order')
        .select('phase, category')
        .eq('location', userLocation);
      if (error) throw error;
      const counts: Record<string, Set<string>> = {};
      for (const r of (data as any[]) || []) {
        const p = r.phase as string | null;
        const c = (r.category || '').trim();
        if (!p || !c) continue;
        (counts[p] ||= new Set<string>()).add(c);
      }
      const out: Record<string, number> = {};
      for (const p of Object.keys(counts)) out[p] = counts[p].size;
      return out;
    },
    enabled: isManagedLocation,
  });

  const cards: ListCard[] = useMemo(() => {
    if (!templates) return [];
    const catCount = (p: Phase) => categoryCountsByPhase?.[p] ?? 0;

    if (isWest) {
      const byPhase = new Map<Phase, number>();
      for (const t of templates as any[]) {
        const phase = t.phase as Phase | null;
        if (!phase) continue;
        byPhase.set(phase, (byPhase.get(phase) ?? 0) + 1);
      }
      const phaseOrder: Phase[] = ['open', 'sluit'];
      return phaseOrder
        .filter(p => byPhase.has(p))
        .map(phase => ({
          key: phase,
          phase,
          title: PHASE_LABEL[phase],
          taskCount: byPhase.get(phase) ?? 0,
          categoryCount: catCount(phase),
        }));
    }

    // Midsland: altijd alle 4 fasen tonen, alleen de afdeling van deze iPad
    const byPhase = new Map<Phase, number>();

    for (const t of templates as any[]) {
      const phase = t.phase as Phase | null;
      if (!phase) continue;
      if (userLocation === 'Midsland' && !hoortBijMidslandApparaat(t.department, modus)) continue;
      byPhase.set(phase, (byPhase.get(phase) ?? 0) + 1);
    }
    const phaseOrder: Phase[] = toegestaneTakenFases(userLocation, modus);
    return phaseOrder.map(phase => {
      // Vaste keukentaken tellen hun echte koppen (per kant), niet de ene opgeslagen category 'Keuken'.
      const groepen = userLocation === 'Midsland' && modus === 'keuken'
        ? kopGroepen((templates as any[]).filter(t => t.phase === phase && hoortBijMidslandApparaat(t.department, modus))).filter(g => g.uitKop)
        : [];
      return {
        key: phase,
        phase,
        title: PHASE_LABEL[phase],
        taskCount: byPhase.get(phase) ?? 0,
        categoryCount: groepen.length || catCount(phase),
        uitKop: groepen.length > 0,
        kanten: kantTellers(groepen),
      };
    });
  }, [modus, templates, isWest, categoryCountsByPhase, userLocation]);

  const openList = (card: ListCard) => {
    const params = new URLSearchParams({
      location: userLocation,
      phase: card.phase,
    });
    if (card.department) params.set('dept', card.department);
    else if (userLocation === 'Midsland' && modus === 'keuken') params.set('dept', 'keuken');
    navigate(`/taken/beheer?${params.toString()}`);
  };

  return (
    <div className={isMobile ? 'page-stack min-w-0 max-w-full !gap-4 !p-0' : undefined} style={{ fontFamily: 'Inter, sans-serif', display: 'flex', flexDirection: 'column', gap: 24, paddingTop: 8 }}>
      <p className="text-sm text-muted-foreground">
        {tf('Kies een lijst om te bewerken — taken en onderdelen per lijst apart.')}
      </p>

      {/* Lijstkaarten */}
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <Loader2 size={24} className="animate-spin" style={{ color: 'hsl(var(--primary))' }} />
        </div>
      ) : cards.length === 0 ? (
        <div style={{
          padding: 24, borderRadius: 16, border: '1px dashed hsl(var(--border))',
          color: 'hsl(var(--muted-foreground))', fontSize: 14,
        }}>
          {tf('Geen actieve lijsten gevonden voor {{x}}.', { x: userLocation })}
        </div>
      ) : (
        <div className={isMobile ? '!grid-cols-1 min-w-0' : undefined} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 14,
        }}>
          {cards.map(card => (
            <button
              key={card.key}
              className={isMobile ? 'min-h-11 min-w-0 !p-4 [&_span]:break-words' : undefined}
              onClick={() => openList(card)}
              style={{
                textAlign: 'left',
                background: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 16,
                padding: 18,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                transition: 'all 150ms ease',
                fontFamily: 'Inter, sans-serif',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'hsl(var(--primary) / 0.5)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'hsl(var(--border))';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.05em', color: 'hsl(var(--muted-foreground))',
              }}>
                {userLocation}
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'hsl(var(--foreground))' }}>
                {tf(card.title)}
              </div>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                marginTop: 4,
              }}>
                <span style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>
                  {tf(card.taskCount === 1 ? '{{n}} taak' : '{{n}} taken', { n: card.taskCount })}
                  {card.uitKop ? (
                    <> · {tf(card.categoryCount === 1 ? '{{n}} categorie' : '{{n}} categorieën', { n: card.categoryCount })}</>
                  ) : isManagedLocation && (
                    <> · {tf(card.categoryCount === 1 ? '{{n}} onderdeel' : '{{n}} onderdelen', { n: card.categoryCount })}</>
                  )}
                  {card.kanten && card.kanten.length > 1 && (
                    <span data-testid="lijstkaart-kanten" style={{ display: 'block', marginTop: 4, color: 'hsl(var(--foreground))', fontWeight: 500 }}>
                      {card.kanten.map(k => `${kantLabel(k.kant, keukenTaal(taal))} ${k.aantal}`).join(' · ')}
                    </span>
                  )}
                </span>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: 13, fontWeight: 500, color: 'hsl(var(--primary))',
                }}>
                  {tf('Beheren')} <ArrowRight size={14} />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TakenAdmin() {
  return (
    <ProtectedRoute>
      <SidebarLayout>
        <TakenAdminInner />
      </SidebarLayout>
    </ProtectedRoute>
  );
}
