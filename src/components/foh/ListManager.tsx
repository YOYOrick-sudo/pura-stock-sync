import { tx } from '@/i18n/tx';
// Lijst beheren — ChatGPT-achtig gepolijst beheerscherm voor takenlijsten.
// Vervangt de oude "Admin Panel" templates-tab + losse Template Editor.
//
// Eén scherm met:
//  • Header: titel "Lijst beheren" + sublabel (fase · locatie)
//  • Template selector + "+ Nieuwe lijst"
//  • Taken gegroepeerd per categorie (zelfde volgorde als live lijst)
//  • Inline edit met optimistic updates + debounced autosave (500ms)
//  • Wekelijks/Dagelijks toggle met dag-chips
//  • Drag-and-drop volgorde binnen categorie
//  • Categorie hernoemen / verwijderen / reorder (West)
//  • Sync naar vandaag bij elke wijziging
//
// Geen kleurvlakken, dunne lijnen, veel witruimte, alles in Inter.
// ============================================================================

import { useUserLocation } from '@/contexts/UserLocationContext';
import { useFoodbarTekst } from '@/hooks/useFoodbarTekst';
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Plus,
  Trash2,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Pencil,
  X,
  Check,
  MoreHorizontal,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import { vervallenSpaanseVelden } from '@/lib/keukenChecklist';
import { vertaalTaken, magAutoVertalenVoor, onthoudAuto } from '@/lib/taakVertaling';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  
  closestCorners,
  pointerWithin,
  rectIntersection,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  CollisionDetection,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Department } from '@/lib/foh-category-order';
import { useIsMobile } from '@/hooks/use-mobile';
import { RijMenu } from '@/components/pura';
import { kopGroepen, kantTellers, herordenBinnenGroep, kies, keukenTaal, leesKantKeuze, bewaarKantKeuze } from '@/lib/keukenKopGroepen';
import { KeukenKopBalk, KeukenKantKeuze, KeukenKopNavigatie, zichtbareKant } from '@/components/foh/KeukenPdfLijst';

// ============================================================================
// Types
// ============================================================================
interface TemplateTask {
  id: string;
  location: string;
  phase: string;
  department: string;
  title: string;
  category: string;
  priority: number;
  estimated_minutes: number | null;
  sort_order: number | null;
  description: string | null;
  title_en: string | null;
  description_en: string | null;
  title_es?: string | null;
  description_es?: string | null;
  repeat_type: string | null;
  day_of_week: number | null;
  template_name: string;
  is_active: boolean;
  kop?: string | null;
  kop_en?: string | null;
  kop_es?: string | null;
  kant?: string | null;
}

/** Eén groep op het beheerscherm. `category` is de sleutel; bij weergave=true is het een kop-groep en nooit een opslagwaarde. */
type LijstGroep = { category: string; tasks: TemplateTask[]; weergave?: boolean; kant?: string | null; label?: string };

const DEPT_LABELS: Partial<Record<Department, string>> = {
  voorkant: 'Bediening',
  achterkant: 'Keuken',
  bediening: 'Bediening',
  keuken: 'Keuken',
  samen: 'Samen / Laatste loodjes',
};

interface ListManagerProps {
  open: boolean;
  onClose: () => void;
  location: string;
  phase: 'open' | 'tussen' | 'borrel' | 'sluit';
  department: Department;
  availableCategories: string[];
  isWest: boolean;
  // West-only: reorder/rename/delete categorieën (gedelegeerd naar FohTasks)
  westCategoryRows?: { category: string; sort_order: number | null }[];
  onMoveCategory?: (category: string, direction: -1 | 1) => void;
  onRenameCategory?: (oldName: string) => void;
  onDeleteCategory?: (category: string) => void;
  /** 'dialog' = modal popup (legacy); 'page' = volledig scherm; 'embedded' = naakte body zonder shell/header (voor stapelen) */
  variant?: 'dialog' | 'page' | 'embedded';
  /** Optionele subkop boven de body. Alleen voor variant='embedded'. */
  embeddedSubheading?: string;
}

const DAY_LABELS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];

// ============================================================================
// Helpers
// ============================================================================
function getAmsterdamDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function phaseLabel(phase: string) {
  if (phase === 'open') return 'Openen';
  if (phase === 'tussen') return 'Tussen';
  if (phase === 'borrel') return 'Borrel';
  return 'Sluiten';
}

function locationLabel(loc: string) {
  if (loc === 'West') return 'Daily';
  if (loc === 'Midsland') return 'Foodbar';
  return loc;
}

// ============================================================================
// Sortable task row
// ============================================================================
interface SortableRowProps {
  mobileLayout?: boolean;
  task: TemplateTask;
  onUpdate: (id: string, patch: Partial<TemplateTask>) => void;
  onDelete: (id: string) => void;
  categoryOptions: string[];
}

function SortableRow({ task, onUpdate, onDelete, categoryOptions, mobileLayout = false }: SortableRowProps) {
  const { userLocation: rijLocatie } = useUserLocation();
  const { tf } = useFoodbarTekst(rijLocatie);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const [title, setTitle] = useState(task.title);
  const [titleEn, setTitleEn] = useState(task.title_en || '');
  const [hovered, setHovered] = useState(false);
  const [showRepeat, setShowRepeat] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep input in sync if external value changes
  useEffect(() => {
    setTitle(task.title);
    setTitleEn(task.title_en || '');
  }, [task.title, task.title_en]);

  const commitTitle = (next: string) => {
    if (next.trim() === task.title) return;
    onUpdate(task.id, { title: next.trim() });
  };

  const onTitleChange = (val: string) => {
    setTitle(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (val.trim() && val.trim() !== task.title) {
        onUpdate(task.id, { title: val.trim() });
      }
    }, 600);
  };

  const isWeekly = task.repeat_type === 'weekly';
  const daysActive: number[] = isWeekly && task.day_of_week !== null ? [task.day_of_week] : [];

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className={mobileLayout ? 'min-w-0 !grid-cols-[44px_minmax(0,1fr)_44px] !gap-2 !px-0 [&>button]:!h-11 [&>button]:!w-11 [&>input]:min-w-0 [&>input]:!h-11 [&>input]:!text-base [&>input:nth-child(3)]:col-start-2 [&>input:nth-child(3)]:col-span-2 [&>button:nth-child(4)]:col-span-2 [&>button:nth-child(4)]:!w-auto [&>button:nth-child(4)]:justify-self-start' : undefined}
        style={{
          display: 'grid',
          gridTemplateColumns: '32px minmax(150px, 1fr) minmax(150px, 1fr) auto auto auto',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 8px',
          borderRadius: '10px',
          backgroundColor: isDragging
            ? 'hsl(var(--primary) / 0.08)'
            : hovered
              ? 'hsl(var(--muted) / 0.4)'
              : 'transparent',
          transition: 'background-color 120ms ease',
        }}
      >
        {/* Drag handle — altijd zichtbaar, ruim aanraakvlak */}
        <button
          {...attributes}
          {...listeners}
          aria-label={tf('Verslepen')}
          style={{
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            cursor: 'grab',
            color: 'hsl(var(--muted-foreground))',
            opacity: 0.55,
            transition: 'opacity 120ms ease, background 120ms ease',
            padding: 0,
            touchAction: 'none',
            borderRadius: 8,
            flexShrink: 0,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.opacity = '1';
            e.currentTarget.style.background = 'hsl(var(--muted) / 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = '0.55';
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <GripVertical size={18} />
        </button>

        {/* Title input */}
        <Input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onBlur={() => commitTitle(title)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            fontSize: '15px',
            fontWeight: 400,
            color: 'hsl(var(--foreground))',
            padding: '4px 8px',
            height: 'auto',
            fontFamily: 'Inter, sans-serif',
            boxShadow: 'none',
          }}
        />

        <Input
          value={titleEn}
          onChange={(e) => setTitleEn(e.target.value)}
          onBlur={() => {
            const next = titleEn.trim();
            if (next !== (task.title_en || '')) onUpdate(task.id, { title_en: next || null });
          }}
          placeholder={tf('Engelse taaknaam (optioneel)')}
          aria-label={tx("Engelse taaknaam voor {{v0}}", { v0: task.title })}
          style={{
            flex: 1,
            border: 'none',
            background: 'hsl(var(--muted) / 0.45)',
            fontSize: '14px',
            color: 'hsl(var(--foreground))',
            padding: '6px 10px',
            minHeight: '44px',
            borderRadius: '10px',
            fontFamily: 'Inter, sans-serif',
            boxShadow: 'none',
          }}
        />

        {/* Repeat indicator / picker */}
        <Popover open={showRepeat} onOpenChange={setShowRepeat}>
          <PopoverTrigger asChild>
            <button
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                border: '1px solid hsl(var(--border))',
                background: 'transparent',
                fontSize: '12px',
                fontWeight: 500,
                color: isWeekly ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))',
                cursor: 'pointer',
                fontFamily: 'Inter, sans-serif',
                whiteSpace: 'nowrap',
                opacity: hovered || isWeekly ? 1 : 0.5,
                transition: 'opacity 120ms ease',
              }}
            >
              {isWeekly && task.day_of_week !== null ? DAY_LABELS[task.day_of_week] : tx("dagelijks")}
            </button>
          </PopoverTrigger>
          <PopoverContent
            className={mobileLayout ? '[&_button]:min-h-11 [&_button]:min-w-11' : undefined}
            align="end"
            style={{ width: 240, padding: 12, fontFamily: 'Inter, sans-serif' }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {tf('Herhaling')}
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              <button
                onClick={() => {
                  onUpdate(task.id, { repeat_type: 'daily', day_of_week: null });
                  setShowRepeat(false);
                }}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  borderRadius: 8,
                  border: '1px solid hsl(var(--border))',
                  background: !isWeekly ? 'hsl(var(--primary) / 0.1)' : 'transparent',
                  color: !isWeekly ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                  fontWeight: !isWeekly ? 600 : 500,
                  fontSize: 13,
                  cursor: 'pointer',
                  fontFamily: 'Inter, sans-serif',
                }}
              >
                {tf('Dagelijks')}
              </button>
              <button
                onClick={() => {
                  if (!isWeekly) {
                    onUpdate(task.id, { repeat_type: 'weekly', day_of_week: 1 });
                  }
                }}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  borderRadius: 8,
                  border: '1px solid hsl(var(--border))',
                  background: isWeekly ? 'hsl(var(--primary) / 0.1)' : 'transparent',
                  color: isWeekly ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                  fontWeight: isWeekly ? 600 : 500,
                  fontSize: 13,
                  cursor: 'pointer',
                  fontFamily: 'Inter, sans-serif',
                }}
              >
                {tf('Wekelijks')}
              </button>
            </div>
            {isWeekly && (
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const active = daysActive.includes(d);
                  return (
                    <button
                      key={d}
                      onClick={() => onUpdate(task.id, { day_of_week: d })}
                      style={{
                        flex: 1,
                        minWidth: 28,
                        padding: '6px 0',
                        borderRadius: 8,
                        border: `1px solid ${active ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                        background: active ? 'hsl(var(--primary) / 0.1)' : 'transparent',
                        color: active ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                        fontWeight: active ? 600 : 500,
                        fontSize: 12,
                        cursor: 'pointer',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      {DAY_LABELS[d]}
                    </button>
                  );
                })}
              </div>
            )}
          </PopoverContent>
        </Popover>

        {/* Delete */}
        <button
          className={mobileLayout ? '!hidden' : undefined}
          onClick={() => onDelete(task.id)}
          aria-label={tf('Verwijderen')}
          style={{
            width: 28,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            color: 'hsl(var(--muted-foreground))',
            opacity: hovered ? 0.85 : 0,
            transition: 'opacity 120ms ease, color 120ms ease, background 120ms ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'hsl(var(--destructive))';
            e.currentTarget.style.background = 'hsl(var(--destructive) / 0.08)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'hsl(var(--muted-foreground))';
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <Trash2 size={14} />
        </button>
        {mobileLayout && <div className="col-start-3 row-start-1"><RijMenu naam={task.title} acties={[{ label: 'Verwijderen', gevaar: true, onClick: () => onDelete(task.id) }]} /></div>}
      </div>
    </div>
  );
}

// ============================================================================
// Droppable category container (voor cross-category drag-and-drop)
// ============================================================================
function DroppableCategory({
  category,
  children,
}: {
  category: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `cat:${category}` });
  return (
    <div
      ref={setNodeRef}
      style={{
        border: isOver ? '1px solid hsl(var(--primary))' : '1px solid hsl(var(--border))',
        borderRadius: 14,
        padding: 6,
        background: isOver ? 'hsl(var(--primary) / 0.06)' : 'hsl(var(--background))',
        transition: 'background 150ms ease, border-color 150ms ease',
        minHeight: 44,
      }}
    >
      {children}
    </div>
  );
}

// ============================================================================
// Shell wrapper — at module scope zodat de identity stabiel is en de subtree
// (met inputs, focus, iOS-toetsenbord) niet remount bij elke render van de
// parent. Vroeger was dit een inline `const Shell = (...)` in ListManager,
// waardoor typen in inputs het toetsenbord op iPad liet verdwijnen.
// ============================================================================
function ShellWrapper({
  isPage,
  isEmbedded,
  embeddedSubheading,
  open,
  onClose,
  children,
}: {
  isPage: boolean;
  isEmbedded: boolean;
  embeddedSubheading?: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (isEmbedded) {
    return (
      <div style={{ fontFamily: 'Inter, sans-serif', display: 'flex', flexDirection: 'column' }}>
        {embeddedSubheading && (
          <div style={{
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            letterSpacing: '0.05em', color: 'hsl(var(--muted-foreground))',
            padding: '0 24px 8px',
          }}>
            {embeddedSubheading}
          </div>
        )}
        {children}
      </div>
    );
  }
  if (isPage) {
    return (
      <div
        style={{
          background: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: 20,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'Inter, sans-serif',
          minHeight: 'calc(100vh - 140px)',
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    );
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        style={{
          backgroundColor: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: '20px',
          fontFamily: 'Inter, sans-serif',
          maxWidth: '720px',
          width: 'calc(100vw - 32px)',
          maxHeight: '90vh',
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Main component
// ============================================================================

export function ListManager({
  open,
  onClose,
  location,
  phase,
  department,
  availableCategories,
  isWest,
  westCategoryRows,
  onMoveCategory,
  onRenameCategory,
  onDeleteCategory,
  variant = 'dialog',
  embeddedSubheading,
}: ListManagerProps) {
  const isMobile = useIsMobile();
  const { tf, taal: schermTaal } = useFoodbarTekst(location);
  // Vaste Midsland-keukentaken: groeperen op kant → kop (alleen weergave; category blijft zoals opgeslagen).
  const keukenWeergave = location === 'Midsland' && department === 'keuken';
  const lijstTaal = keukenTaal(schermTaal);
  const [kantKeuze, setKantKeuze] = useState<string>(() => leesKantKeuze());
  const mobileLayout = isMobile && variant === 'page';
  const queryClient = useQueryClient();
  const [selectedTemplateName, setSelectedTemplateName] = useState<string | null>(null);
  const [addingTaskInCategory, setAddingTaskInCategory] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newListDialogOpen, setNewListDialogOpen] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [savingPing, setSavingPing] = useState(false);

  // Fetch all templates voor deze (location, phase, department)
  const { data: rawTemplates = [], isLoading } = useQuery({
    queryKey: ['list-manager-templates', location, phase, department],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('foh_daily_templates')
        .select('*')
        .eq('location', location)
        .eq('phase', phase)
        .eq('department', department)
        .in('repeat_type', ['daily', 'weekly'])
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data || []) as TemplateTask[];
    },
    enabled: open,
  });

  // Groep templates op naam
  const templateNames = useMemo(() => {
    const map = new Map<string, { name: string; isActive: boolean; count: number }>();
    for (const t of rawTemplates) {
      const cur = map.get(t.template_name);
      if (!cur) {
        map.set(t.template_name, { name: t.template_name, isActive: t.is_active, count: 1 });
      } else {
        cur.count += 1;
        if (t.is_active) cur.isActive = true;
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.isActive && !b.isActive) return -1;
      if (!a.isActive && b.isActive) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [rawTemplates]);

  // Default: kies actieve template
  useEffect(() => {
    if (!selectedTemplateName && templateNames.length > 0) {
      const active = templateNames.find((t) => t.isActive);
      setSelectedTemplateName(active?.name || templateNames[0].name);
    }
  }, [templateNames, selectedTemplateName]);

  const currentTasks = useMemo(
    () => rawTemplates.filter((t) => t.template_name === selectedTemplateName),
    [rawTemplates, selectedTemplateName],
  );
  // Nog helemaal geen lijst voor deze afdeling (bv. eerste vaste Foodbar-keukentaak): die eerste lijst is meteen actief,
  // anders verschijnt de taak nooit op de daglijst.
  const isCurrentActive = currentTasks.some((t) => t.is_active) || rawTemplates.length === 0;

  // Group by category, respecting availableCategories order
  const tasksByCategory = useMemo<LijstGroep[]>(() => {
    if (keukenWeergave) {
      return kopGroepen(currentTasks, availableCategories).map((g) => ({
        category: g.sleutel,
        tasks: g.taken,
        weergave: g.uitKop,
        kant: g.kant,
        label: g.uitKop && g.rij ? kies(lijstTaal, g.rij.kop, g.rij.kop_en, g.rij.kop_es) : undefined,
      }));
    }
    const groups = new Map<string, TemplateTask[]>();
    for (const cat of availableCategories) groups.set(cat, []);
    for (const t of currentTasks) {
      const cat = t.category || 'Algemeen';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(t);
    }
    // sort each group
    for (const arr of groups.values()) {
      arr.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    }
    // remove empty if not in availableCategories
    const result: { category: string; tasks: TemplateTask[] }[] = [];
    for (const [cat, arr] of groups) {
      if (arr.length === 0 && !availableCategories.includes(cat)) continue;
      result.push({ category: cat, tasks: arr });
    }
    return result;
  }, [currentTasks, availableCategories, keukenWeergave, lijstTaal]);

  const kanten = useMemo(
    () => (keukenWeergave ? kantTellers(tasksByCategory.filter((g) => g.weergave).map((g) => ({ sleutel: g.category, kant: g.kant ?? null, uitKop: true, category: null, rij: null, taken: g.tasks }))) : []),
    [keukenWeergave, tasksByCategory],
  );
  const actieveKant = zichtbareKant(kanten.map((k) => k.kant), kantKeuze);
  const zichtbareGroepen = tasksByCategory.filter((g) => !g.kant || g.kant === actieveKant);
  const groepAnker = (g: LijstGroep) => `beheer-kop-${tasksByCategory.indexOf(g)}`;

  // ==========================================================================
  // Sync helpers
  // ==========================================================================
  const flashSaved = () => {
    setSavingPing(true);
    setTimeout(() => setSavingPing(false), 800);
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['list-manager-templates'] });
    queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
    queryClient.invalidateQueries({ queryKey: ['foh-weekly-templates'] });
    queryClient.invalidateQueries({ queryKey: ['foh-template-dates'] });
    queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
    queryClient.invalidateQueries({ queryKey: ['foh-category-order'] });
    queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
  };

  // Sync wijziging naar vandaag (alleen als template actief is)
  const syncToToday = async (templateId: string, patch: Partial<TemplateTask>) => {
    if (!isCurrentActive) return;
    const todayNL = getAmsterdamDateString();
    const updateFields: Record<string, unknown> = {};
    if (patch.title !== undefined) updateFields.title = patch.title;
    if (patch.category !== undefined) updateFields.category = patch.category;
    if (patch.sort_order !== undefined) updateFields.sort_order = patch.sort_order;
    if (patch.description !== undefined) updateFields.description = patch.description;
    if (patch.title_en !== undefined) updateFields.title_en = patch.title_en;
    if (patch.description_en !== undefined) updateFields.description_en = patch.description_en;
    if (patch.title_es !== undefined) updateFields.title_es = patch.title_es;
    if (patch.description_es !== undefined) updateFields.description_es = patch.description_es;
    if (patch.estimated_minutes !== undefined) updateFields.estimated_minutes = patch.estimated_minutes;
    if (Object.keys(updateFields).length === 0) return;

    await supabase
      .from('foh_tasks')
      .update(updateFields as never)
      .eq('template_id', templateId)
      .eq('due_date', todayNL)
      .eq('archived', false);
  };

  // ==========================================================================
  // Mutations
  // ==========================================================================
  const updateTask = useCallback(
    async (id: string, wijziging: Partial<TemplateTask>) => {
      const origineel = queryClient.getQueryData<TemplateTask[]>(['list-manager-templates', location, phase, department])?.find(t => t.id === id);
      const patch = { ...vervallenSpaanseVelden(location, department, origineel, wijziging), ...wijziging };
      // Optimistic update
      queryClient.setQueryData<TemplateTask[]>(
        ['list-manager-templates', location, phase, department],
        (prev) => (prev || []).map((t) => (t.id === id ? { ...t, ...patch } : t)),
      );

      const { error } = await supabase
        .from('foh_daily_templates')
        .update(patch)
        .eq('id', id);
      if (error) {
        toast.error(tf('Opslaan mislukt'));
        invalidateAll();
        return;
      }
      await syncToToday(id, patch);
      flashSaved();
      if (patch.title !== undefined || patch.description !== undefined) {
        const huidig = (queryClient.getQueryData<TemplateTask[]>(['list-manager-templates', location, phase, department]) || []).find((t) => t.id === id);
        if (huidig && huidig.title && magAutoVertalenVoor(id, huidig.title_en)) {
          void vertaalTaken([{ title: huidig.title, description: huidig.description }]).then((r) => {
            const v = r?.[0];
            if (!v?.title_en) return;
            onthoudAuto(id, v.title_en);
            const enPatch: Partial<TemplateTask> = { title_en: v.title_en };
            if (!(huidig.description_en ?? '').trim()) enPatch.description_en = v.description_en;
            void updateTaskRef.current?.(id, enPatch);
          });
        }
      }
      // Geen invalidate hier — optimistic state is al correct, voorkomt flicker
      queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-weekly-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
    },
    [location, phase, department, isCurrentActive, queryClient],
  );
  const updateTaskRef = useRef(updateTask);
  updateTaskRef.current = updateTask;

  const [vertalenBezig, setVertalenBezig] = useState(false);
  const vulVertalingenAan = async () => {
    const zonder = currentTasks.filter((t) => t.title && !(t.title_en ?? '').trim()).slice(0, 40);
    if (zonder.length === 0) {
      toast.success(tf('Alle taken hebben al een vertaling'));
      return;
    }
    setVertalenBezig(true);
    const r = await vertaalTaken(zonder.map((t) => ({ title: t.title, description: t.description })));
    setVertalenBezig(false);
    if (!r) {
      toast.error(tf('Vertalen lukte niet, probeer het zo opnieuw'));
      return;
    }
    for (let i = 0; i < zonder.length; i++) {
      const v = r[i];
      if (!v?.title_en) continue;
      onthoudAuto(zonder[i].id, v.title_en);
      const p: Partial<TemplateTask> = { title_en: v.title_en };
      if (!(zonder[i].description_en ?? '').trim() && v.description_en) p.description_en = v.description_en;
      await updateTask(zonder[i].id, p);
    }
    toast.success(tf(zonder.length === 1 ? '{{n}} taak vertaald' : '{{n}} taken vertaald', { n: zonder.length }));
  };

  const deleteTask = async (id: string) => {
    const task = currentTasks.find((t) => t.id === id);
    if (!task) return;
    if (!window.confirm(`"${task.title}" verwijderen?`)) return;

    // Optimistic
    queryClient.setQueryData<TemplateTask[]>(
      ['list-manager-templates', location, phase, department],
      (prev) => (prev || []).filter((t) => t.id !== id),
    );

    // Archiveer eventuele live taak van vandaag
    const todayNL = getAmsterdamDateString();
    await supabase
      .from('foh_tasks')
      .update({ archived: true })
      .eq('template_id', id)
      .eq('due_date', todayNL)
      .eq('archived', false);

    const { error } = await supabase.from('foh_daily_templates').delete().eq('id', id);
    if (error) {
      toast.error(tf('Verwijderen mislukt'));
      invalidateAll();
      return;
    }
    flashSaved();
    invalidateAll();
  };

  const addTaskInCategory = async (category: string) => {
    const title = newTaskTitle.trim();
    if (!title) {
      toast.error(tf('Vul een taaknaam in'));
      return;
    }
    const sample = currentTasks[0];
    const maxSort = Math.max(0, ...currentTasks.filter((t) => t.category === category).map((t) => t.sort_order ?? 0));
    const newTemplateName = selectedTemplateName || sample?.template_name || 'Standaard';

    const { data: inserted, error } = await supabase
      .from('foh_daily_templates')
      .insert({
        location,
        phase,
        department,
        title,
        category,
        priority: 2,
        repeat_type: 'daily',
        template_name: newTemplateName,
        is_active: isCurrentActive,
        sort_order: maxSort + 10,
      })
      .select('*')
      .single();

    if (error || !inserted) {
      toast.error(tf('Toevoegen mislukt'));
      return;
    }

    // Als template actief is, gelijk taak voor vandaag aanmaken
    if (isCurrentActive) {
      const todayNL = getAmsterdamDateString();
      await supabase.from('foh_tasks').insert({
        location,
        phase,
        department,
        title,
        category,
        priority: 2,
        template_id: inserted.id,
        sort_order: maxSort + 10,
        due_date: todayNL,
        completed: false,
        archived: false,
      });
    }

    void vertaalTaken([{ title }]).then((r) => {
      const v = r?.[0];
      if (!v?.title_en) return;
      onthoudAuto(inserted.id, v.title_en);
      void updateTaskRef.current?.(inserted.id, { title_en: v.title_en });
    });

    setNewTaskTitle('');
    setAddingTaskInCategory(null);
    flashSaved();
    invalidateAll();
  };

  // Cross-category drag: sleep een taak naar een andere positie binnen dezelfde
  // categorie, of naar een andere categorie. Bij verplaatsing wijzigt de categorie
  // automatisch en wordt sort_order opnieuw bepaald voor beide categorieën.
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const activeTask = currentTasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    // Kop-groepen zijn alleen weergave: volgorde wijzigen kan binnen dezelfde groep, zonder category, kop of kant te schrijven.
    const groepVan = (id: string) => tasksByCategory.find((g) => g.tasks.some((t) => t.id === id));
    const bronGroep = groepVan(activeId);
    const doelGroep = overId.startsWith('cat:') ? tasksByCategory.find((g) => g.category === overId.slice(4)) : groepVan(overId);
    if (bronGroep?.weergave || doelGroep?.weergave) {
      if (!bronGroep || bronGroep !== doelGroep) {
        toast.info(tf('Verplaatsen kan alleen binnen dezelfde categorie.'));
        return;
      }
      const wijzigingen = herordenBinnenGroep(bronGroep.tasks, activeId, overId.startsWith('cat:') ? null : overId);
      if (wijzigingen.length === 0) return;
      const nieuw = new Map(wijzigingen.map((u) => [u.id, u.sort_order]));
      queryClient.setQueryData<TemplateTask[]>(
        ['list-manager-templates', location, phase, department],
        (prev) => prev?.map((t) => (nieuw.has(t.id) ? { ...t, sort_order: nieuw.get(t.id)! } : t)),
      );
      try {
        for (const u of wijzigingen) {
          const { error } = await supabase.from('foh_daily_templates').update({ sort_order: u.sort_order }).eq('id', u.id);
          if (error) throw error;
          await syncToToday(u.id, { sort_order: u.sort_order });
        }
        flashSaved();
        queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
        queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
      } catch {
        toast.error(tf('Opslaan mislukt'));
        invalidateAll();
      }
      return;
    }

    // Build huidige groepering (gerespecteerde volgorde uit tasksByCategory)
    const catTasksMap = new Map<string, TemplateTask[]>();
    for (const { category, tasks } of tasksByCategory) {
      catTasksMap.set(category, [...tasks]);
    }

    let targetCategory: string;
    let targetIndex: number;

    if (overId.startsWith('cat:')) {
      // Drop op lege categorie of onderkant van een categorie-container
      targetCategory = overId.slice(4);
      if (!catTasksMap.has(targetCategory)) catTasksMap.set(targetCategory, []);
      targetIndex = (catTasksMap.get(targetCategory) ?? []).filter((t) => t.id !== activeId).length;
    } else {
      const overTask = currentTasks.find((t) => t.id === overId);
      if (!overTask) return;
      targetCategory = overTask.category || 'Algemeen';
      const arr = catTasksMap.get(targetCategory) ?? [];
      targetIndex = arr.findIndex((t) => t.id === overId);
      if (targetIndex < 0) targetIndex = arr.length;
    }

    const sourceCategory = activeTask.category || 'Algemeen';

    // Verwijder uit bron
    const sourceArr = (catTasksMap.get(sourceCategory) ?? []).filter((t) => t.id !== activeId);
    catTasksMap.set(sourceCategory, sourceArr);

    // Voeg toe in target
    const targetArr = (catTasksMap.get(targetCategory) ?? []).filter((t) => t.id !== activeId);
    targetArr.splice(targetIndex, 0, { ...activeTask, category: targetCategory });
    catTasksMap.set(targetCategory, targetArr);

    // Bouw updates voor beide (mogelijk dezelfde) categorieën
    const touched = new Set<string>([sourceCategory, targetCategory]);
    const updates: { id: string; category: string; sort_order: number }[] = [];
    for (const cat of touched) {
      const arr = catTasksMap.get(cat) ?? [];
      arr.forEach((t, i) => {
        updates.push({ id: t.id, category: cat, sort_order: (i + 1) * 10 });
      });
    }

    // Optimistic
    const updMap = new Map(updates.map((u) => [u.id, u]));
    queryClient.setQueryData<TemplateTask[]>(
      ['list-manager-templates', location, phase, department],
      (prev) => {
        if (!prev) return prev;
        return prev.map((t) => {
          const u = updMap.get(t.id);
          return u ? { ...t, category: u.category, sort_order: u.sort_order } : t;
        });
      },
    );

    // Persist
    try {
      for (const u of updates) {
        const { error } = await supabase
          .from('foh_daily_templates')
          .update({ category: u.category, sort_order: u.sort_order })
          .eq('id', u.id);
        if (error) throw error;
        await syncToToday(u.id, { category: u.category, sort_order: u.sort_order });
      }
      flashSaved();
      queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
    } catch {
      toast.error(tf('Opslaan mislukt'));
      invalidateAll();
    }
  };

  const handleActivateTemplate = async (templateName: string) => {
    const todayNL = getAmsterdamDateString();
    // Deactiveer andere
    await supabase
      .from('foh_daily_templates')
      .update({ is_active: false })
      .eq('location', location)
      .eq('phase', phase)
      .eq('department', department)
      .neq('template_name', templateName);
    // Activeer gekozen
    await supabase
      .from('foh_daily_templates')
      .update({ is_active: true })
      .eq('location', location)
      .eq('phase', phase)
      .eq('department', department)
      .eq('template_name', templateName);

    // Verwijder vandaag's onvoltooide taken van inactieve templates
    const { data: inactive } = await supabase
      .from('foh_daily_templates')
      .select('id')
      .eq('location', location)
      .eq('phase', phase)
      .eq('department', department)
      .eq('is_active', false);
    const inactiveIds = (inactive || []).map((t: { id: string }) => t.id);
    if (inactiveIds.length > 0) {
      await supabase
        .from('foh_tasks')
        .delete()
        .eq('due_date', todayNL)
        .eq('archived', false)
        .eq('completed', false)
        .in('template_id', inactiveIds);
    }
    toast.success(tf('Lijst "{{x}}" actief', { x: templateName }));
    invalidateAll();
  };

  const handleCreateList = async () => {
    const name = newListName.trim();
    if (!name) {
      toast.error(tf('Naam is verplicht'));
      return;
    }
    const exists = templateNames.some((t) => t.name === name);
    if (exists) {
      toast.error(tf('Naam bestaat al'));
      return;
    }
    const { error } = await supabase.from('foh_daily_templates').insert({
      location,
      phase,
      department,
      title: 'Nieuwe taak',
      category: availableCategories[0] || 'Algemeen',
      priority: 2,
      repeat_type: 'daily',
      template_name: name,
      is_active: false,
      sort_order: 10,
    });
    if (error) {
      toast.error(tf('Aanmaken mislukt'));
      return;
    }
    setNewListName('');
    setNewListDialogOpen(false);
    setSelectedTemplateName(name);
    invalidateAll();
  };

  const handleCreateCategory = async () => {
    const cat = newCategoryName.trim();
    if (!cat) return;
    if (availableCategories.includes(cat)) {
      toast.error(tf('Categorie bestaat al'));
      return;
    }
    if (isWest) {
      const nextSort = (westCategoryRows && westCategoryRows.length > 0
        ? Math.max(...westCategoryRows.map((r) => r.sort_order ?? 0))
        : 0) + 10;
      await supabase
        .from('foh_category_order')
        .upsert(
          { location, department, phase, category: cat, sort_order: nextSort },
          { onConflict: 'location,department,phase,category' },
        );
    }
    setNewCategoryName('');
    setShowNewCategory(false);
    invalidateAll();
  };

  // ==========================================================================
  // Render
  // ==========================================================================
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  // Custom collision: pointer-eerst (zo voelt slepen "natuurlijker"), met rectIntersection fallback
  const collisionDetectionStrategy: CollisionDetection = (args) => {
    const pointer = pointerWithin(args);
    if (pointer.length > 0) return pointer;
    const intersecting = rectIntersection(args);
    if (intersecting.length > 0) return intersecting;
    return closestCorners(args);
  };

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const activeDragTask = activeDragId
    ? currentTasks.find((t) => t.id === activeDragId) || null
    : null;

  const isPage = variant === 'page';
  const isEmbedded = variant === 'embedded';


  const headerNode = (
    <div
      className={mobileLayout ? '!px-3 !py-3 [&>button]:min-h-11 [&>button]:min-w-11 [&_h1]:hidden' : undefined}
      style={{
        padding: isPage ? '16px 32px' : '20px 24px 12px',
        borderBottom: '1px solid hsl(var(--border))',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        background: isPage ? 'hsl(var(--card))' : undefined,
        flexShrink: 0,
      }}
    >
      {isPage && (
        <button
          onClick={onClose}
          aria-label={tf('Terug')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 12px 8px 8px',
            background: 'transparent',
            border: '1px solid hsl(var(--border))',
            borderRadius: 10,
            cursor: 'pointer',
            color: 'hsl(var(--foreground))',
            fontSize: 13,
            fontWeight: 500,
            fontFamily: 'Inter, sans-serif',
            transition: 'background 120ms ease',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'hsl(var(--muted) / 0.6)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <ArrowLeft size={16} />
          {tf('Terug')}
        </button>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        {isPage ? (
          <h1
            style={{
              margin: 0,
              fontFamily: 'Inter, sans-serif',
              fontSize: 20,
              fontWeight: 600,
              color: 'hsl(var(--foreground))',
              letterSpacing: '-0.01em',
            }}
          >
            {tf('Lijst beheren')}
          </h1>
        ) : (
          <DialogTitle
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 20,
              fontWeight: 600,
              color: 'hsl(var(--foreground))',
              letterSpacing: '-0.01em',
            }}
          >
            {tf('Lijst beheren')}
          </DialogTitle>
        )}
        <div style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>
          {tf(phaseLabel(phase))} · {locationLabel(location)}
          {isWest && ` · ${tf(DEPT_LABELS[department] ?? 'Bediening')}`}
          {savingPing && (
            <span style={{ marginLeft: 10, fontSize: 12, color: 'hsl(var(--primary))', opacity: 0.9 }}>
              {tf('Opgeslagen')}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  // Voor de page-variant gebruiken we DialogHeader niet (geen Radix wrapper); we renderen
  // 'headerNode' direct. Voor dialog-variant verpakken we 'm met DialogHeader voor a11y.
  const headerWrapped = isEmbedded ? null : (isPage ? headerNode : (
    <DialogHeader style={{ padding: 0, display: 'block' }}>
      {headerNode}
    </DialogHeader>
  ));

  return (
    <>
    <ShellWrapper isPage={isPage} isEmbedded={isEmbedded} embeddedSubheading={embeddedSubheading} open={open} onClose={onClose}>

        {headerWrapped}


        {/* Body */}
        <div className={mobileLayout ? 'min-w-0 max-w-full !p-3 [&_button]:min-h-11 [&_button]:min-w-11 [&_input]:min-w-0 [&_input]:min-h-11 [&_input]:!text-base' : undefined} style={{ flex: 1, overflowY: 'auto', padding: '16px 24px 24px' }}>
          {/* Template selector */}
          {templateNames.length > 0 && (
            <div className={mobileLayout ? 'min-w-0 flex-wrap [&>button[role=combobox]]:min-w-0 [&>button[role=combobox]]:!h-11 [&>button[role=combobox]]:basis-full [&>button[role=combobox]>span]:truncate' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
              <Select
                value={selectedTemplateName || ''}
                onValueChange={(v) => setSelectedTemplateName(v)}
              >
                <SelectTrigger
                  style={{
                    flex: 1,
                    borderRadius: 12,
                    height: 40,
                    fontFamily: 'Inter, sans-serif',
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {templateNames.map((t) => (
                    <SelectItem key={t.name} value={t.name}>
                      {t.name} {t.isActive ? tx("· actief") : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!isCurrentActive && selectedTemplateName && (
                <Button
                  size="sm"
                  onClick={() => handleActivateTemplate(selectedTemplateName)}
                  style={{
                    backgroundColor: 'hsl(var(--primary))',
                    color: 'hsl(var(--primary-foreground))',
                    borderRadius: 12,
                    height: 40,
                    fontSize: 13,
                    fontFamily: 'Inter, sans-serif',
                  }}
                >
                  <Check size={14} style={{ marginRight: 4 }} /> {tx("Activeren")}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setNewListDialogOpen(true)}
                style={{ borderRadius: 12, height: 40, fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                aria-label={tf('Nieuwe lijst')}
              >
                <Plus size={14} />
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={vertalenBezig}
                onClick={vulVertalingenAan}
                style={{ borderRadius: 12, height: 40, fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                aria-label={tf('Ontbrekende vertalingen aanvullen')}
                title={tf('Ontbrekende Engelse vertalingen aanvullen')}
              >
                {vertalenBezig ? <Loader2 size={14} className="animate-spin" /> : tx("EN")}
              </Button>
            </div>
          )}

          {isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
              <Loader2 size={20} className="animate-spin" style={{ color: 'hsl(var(--primary))' }} />
            </div>
          ) : tasksByCategory.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: 14 }}>
              {tf('Geen taken in deze lijst. Voeg er één toe via de knoppen hieronder.')}
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={collisionDetectionStrategy}
              onDragStart={(e: DragStartEvent) => setActiveDragId(String(e.active.id))}
              onDragCancel={() => setActiveDragId(null)}
              onDragEnd={(e) => {
                setActiveDragId(null);
                handleDragEnd(e);
              }}
            >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {keukenWeergave && (kanten.length > 1 || zichtbareGroepen.filter((g) => g.weergave).length > 1) && (
                <div className="space-y-4">
                  {actieveKant && kanten.length > 1 && (
                    <KeukenKantKeuze
                      taal={lijstTaal}
                      actief={actieveKant}
                      kanten={kanten.map((k) => ({ kant: k.kant, stand: tf(k.aantal === 1 ? '{{n}} taak' : '{{n}} taken', { n: k.aantal }) }))}
                      onKies={(k) => { setKantKeuze(k); bewaarKantKeuze(k); }}
                    />
                  )}
                  <KeukenKopNavigatie
                    taal={lijstTaal}
                    items={zichtbareGroepen.filter((g) => g.weergave).map((g) => ({ id: groepAnker(g), titel: g.label ?? g.category, stand: String(g.tasks.length) }))}
                  />
                </div>
              )}
              {zichtbareGroepen.map((groep) => {
                const { category, tasks } = groep;
                const catRowIdx = westCategoryRows?.findIndex((r) => r.category === category) ?? -1;
                const canMoveUp = isWest && catRowIdx > 0;
                const canMoveDown = isWest && catRowIdx >= 0 && catRowIdx < (westCategoryRows?.length ?? 0) - 1;
                return (
                  <div key={category}>
                    {/* Category header */}
                    {groep.weergave ? (
                      <KeukenKopBalk id={groepAnker(groep)} titel={groep.label ?? category} totaal={tasks.length} />
                    ) : (
                    <div
                      className={mobileLayout ? 'min-w-0 [&>div]:min-w-0 [&>div]:break-words' : undefined}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 8,
                        paddingLeft: 8,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          color: 'hsl(var(--muted-foreground))',
                          flex: 1,
                        }}
                      >
                        {keukenWeergave ? `${tf('Eigen extra taken')} · ${category}` : category}
                      </div>
                      {isWest && onMoveCategory && (
                        mobileLayout ? <RijMenu naam={category} acties={[
                          ...(canMoveUp ? [{ label: tf('Categorie omhoog'), onClick: () => onMoveCategory(category, -1) }] : []),
                          ...(canMoveDown ? [{ label: tf('Categorie omlaag'), onClick: () => onMoveCategory(category, 1) }] : []),
                          ...(onRenameCategory ? [{ label: 'Hernoem', onClick: () => onRenameCategory(category) }] : []),
                          ...(onDeleteCategory && tasks.length === 0 ? [{ label: tf('Verwijder categorie'), gevaar: true, onClick: () => onDeleteCategory(category) }] : []),
                        ]} /> :
                        <>
                          <button
                            onClick={() => onMoveCategory(category, -1)}
                            disabled={!canMoveUp}
                            aria-label={tf('Categorie omhoog')}
                            style={{
                              width: 32,
                              height: 32,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: 'transparent',
                              border: 'none',
                              borderRadius: 8,
                              cursor: canMoveUp ? 'pointer' : 'default',
                              opacity: canMoveUp ? 0.7 : 0.25,
                              color: 'hsl(var(--muted-foreground))',
                              transition: 'background-color 120ms',
                            }}
                            onMouseEnter={(e) => { if (canMoveUp) e.currentTarget.style.background = 'hsl(var(--muted) / 0.6)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                          >
                            <ChevronUp size={16} />
                          </button>
                          <button
                            onClick={() => onMoveCategory(category, 1)}
                            disabled={!canMoveDown}
                            aria-label={tf('Categorie omlaag')}
                            style={{
                              width: 32,
                              height: 32,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: 'transparent',
                              border: 'none',
                              borderRadius: 8,
                              cursor: canMoveDown ? 'pointer' : 'default',
                              opacity: canMoveDown ? 0.7 : 0.25,
                              color: 'hsl(var(--muted-foreground))',
                              transition: 'background-color 120ms',
                            }}
                            onMouseEnter={(e) => { if (canMoveDown) e.currentTarget.style.background = 'hsl(var(--muted) / 0.6)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                          >
                            <ChevronDown size={16} />
                          </button>
                          {onRenameCategory && (
                            <button
                              onClick={() => onRenameCategory(category)}
                              aria-label={tf('Hernoem')}
                              style={{
                                width: 24,
                                height: 24,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'transparent',
                                border: 'none',
                                borderRadius: 6,
                                cursor: 'pointer',
                                opacity: 0.6,
                                color: 'hsl(var(--muted-foreground))',
                              }}
                            >
                              <Pencil size={13} />
                            </button>
                          )}
                          {onDeleteCategory && tasks.length === 0 && (
                            <button
                              onClick={() => onDeleteCategory(category)}
                              aria-label={tf('Verwijder categorie')}
                              style={{
                                width: 24,
                                height: 24,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'transparent',
                                border: 'none',
                                borderRadius: 6,
                                cursor: 'pointer',
                                opacity: 0.6,
                                color: 'hsl(var(--destructive))',
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    )}

                    {/* Tasks */}
                    <DroppableCategory category={category}>
                      <SortableContext
                        items={tasks.map((t) => t.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {tasks.map((task) => (
                          <SortableRow
                            mobileLayout={mobileLayout}
                            key={task.id}
                            task={task}
                            onUpdate={updateTask}
                            onDelete={deleteTask}
                            categoryOptions={availableCategories}
                          />
                        ))}
                      </SortableContext>


                      {tasks.length === 0 && (
                        <div style={{ padding: '12px 16px', fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>
                          {tf('Nog geen taken in deze categorie.')}
                        </div>
                      )}

                      {/* Add task in category — kop-groepen zijn alleen weergave, eigen taken gaan in een echte categorie */}
                      {groep.weergave ? null : addingTaskInCategory === category ? (
                        <div className={mobileLayout ? 'min-w-0 flex-wrap [&>input]:basis-full' : undefined} style={{ display: 'flex', gap: 6, padding: 6 }}>
                          <Input
                            autoFocus
                            value={newTaskTitle}
                            onChange={(e) => setNewTaskTitle(e.target.value)}
                            placeholder={tf('Nieuwe taak...')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') addTaskInCategory(category);
                              if (e.key === 'Escape') {
                                setAddingTaskInCategory(null);
                                setNewTaskTitle('');
                              }
                            }}
                            style={{
                              flex: 1,
                              borderRadius: 10,
                              height: 36,
                              fontSize: 14,
                              fontFamily: 'Inter, sans-serif',
                            }}
                          />
                          <Button
                            size="sm"
                            onClick={() => addTaskInCategory(category)}
                            style={{
                              backgroundColor: 'hsl(var(--primary))',
                              color: 'hsl(var(--primary-foreground))',
                              borderRadius: 10,
                              height: 36,
                              fontFamily: 'Inter, sans-serif',
                              fontSize: 13,
                            }}
                          >
                            {tf('Toevoegen')}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setAddingTaskInCategory(null);
                              setNewTaskTitle('');
                            }}
                            style={{ borderRadius: 10, height: 36 }}
                          >
                            <X size={14} />
                          </Button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setAddingTaskInCategory(category);
                            setNewTaskTitle('');
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '10px 12px',
                            background: 'transparent',
                            border: 'none',
                            borderRadius: 10,
                            color: 'hsl(var(--muted-foreground))',
                            fontSize: 13,
                            fontFamily: 'Inter, sans-serif',
                            cursor: 'pointer',
                            width: '100%',
                            textAlign: 'left',
                            transition: 'color 120ms ease, background 120ms ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = 'hsl(var(--foreground))';
                            e.currentTarget.style.background = 'hsl(var(--muted) / 0.4)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = 'hsl(var(--muted-foreground))';
                            e.currentTarget.style.background = 'transparent';
                          }}
                        >
                          <Plus size={14} /> {tf('Taak in {{x}}', { x: category })}
                        </button>
                      )}
                    </DroppableCategory>
                  </div>

                );
              })}

              {/* + Nieuwe categorie (West) */}
              {isWest && (
                <div style={{ paddingLeft: 8 }}>
                  {showNewCategory ? (
                    <div className={mobileLayout ? 'min-w-0 flex-wrap [&>input]:basis-full' : undefined} style={{ display: 'flex', gap: 6 }}>
                      <Input
                        autoFocus
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder={tf('Naam categorie...')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCreateCategory();
                          if (e.key === 'Escape') {
                            setShowNewCategory(false);
                            setNewCategoryName('');
                          }
                        }}
                        style={{
                          flex: 1,
                          borderRadius: 10,
                          height: 36,
                          fontSize: 14,
                          fontFamily: 'Inter, sans-serif',
                        }}
                      />
                      <Button
                        size="sm"
                        onClick={handleCreateCategory}
                        style={{
                          backgroundColor: 'hsl(var(--primary))',
                          color: 'hsl(var(--primary-foreground))',
                          borderRadius: 10,
                          height: 36,
                          fontFamily: 'Inter, sans-serif',
                          fontSize: 13,
                        }}
                      >
                        {tf('Aanmaken')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setShowNewCategory(false);
                          setNewCategoryName('');
                        }}
                        style={{ borderRadius: 10, height: 36 }}
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowNewCategory(true)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 0',
                        background: 'transparent',
                        border: 'none',
                        color: 'hsl(var(--muted-foreground))',
                        fontSize: 13,
                        fontWeight: 500,
                        fontFamily: 'Inter, sans-serif',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={14} /> {tf('Nieuwe categorie')}
                    </button>
                  )}
                </div>
              )}
            </div>
            <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
              {activeDragTask ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--primary) / 0.5)',
                    boxShadow: '0 12px 32px -8px hsl(var(--foreground) / 0.18)',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: 15,
                    color: 'hsl(var(--foreground))',
                    maxWidth: 520,
                  }}
                >
                  <GripVertical size={18} style={{ color: 'hsl(var(--muted-foreground))' }} />
                  <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {activeDragTask.title}
                  </span>
                </div>
              ) : null}
            </DragOverlay>
            </DndContext>
          )}
        </div>

        {/* Footer — alleen in dialog-variant (page heeft 'Terug' in de header) */}
        {!isPage && (
          <div
            style={{
              padding: '12px 24px',
              borderTop: '1px solid hsl(var(--border))',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <Button
              variant="ghost"
              onClick={onClose}
              style={{
                borderRadius: 12,
                fontFamily: 'Inter, sans-serif',
                fontSize: 13,
                color: 'hsl(var(--muted-foreground))',
              }}
            >
              {tf('Sluiten')}
            </Button>
          </div>
        )}
      </ShellWrapper>


      {/* Nieuwe lijst dialog */}
      <Dialog open={newListDialogOpen} onOpenChange={setNewListDialogOpen}>
        <DialogContent
          className={mobileLayout ? 'min-w-0 [&_button]:min-h-11 [&_input]:min-h-11 [&_input]:text-base' : undefined}
          style={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            borderRadius: 20,
            fontFamily: 'Inter, sans-serif',
            maxWidth: 420,
          }}
        >
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, fontWeight: 600 }}>
              {tf('Nieuwe lijst')}
            </DialogTitle>
          </DialogHeader>
          <div style={{ padding: '12px 0' }}>
            <Input
              autoFocus
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder={tf('Bijv. Zomer Sluitlijst')}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateList();
              }}
              style={{ borderRadius: 12, height: 40, fontFamily: 'Inter, sans-serif' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button
              variant="ghost"
              onClick={() => {
                setNewListDialogOpen(false);
                setNewListName('');
              }}
              style={{ borderRadius: 12, fontFamily: 'Inter, sans-serif' }}
            >
              {tf('Annuleren')}
            </Button>
            <Button
              onClick={handleCreateList}
              style={{
                backgroundColor: 'hsl(var(--primary))',
                color: 'hsl(var(--primary-foreground))',
                borderRadius: 12,
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tf('Aanmaken')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
