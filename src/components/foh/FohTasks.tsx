import { TaalKeuze } from '@/components/TaalKeuze';
import { keukenChecklistTekst, takenlijstTaal, vervallenSpaanseVelden } from '@/lib/keukenChecklist';
import { KeukenPdfLijst } from '@/components/foh/KeukenPdfLijst';
import { isMidslandKeuken, toegestaneTakenFases, automatischeKeukenFase } from '@/lib/keukenFases';
import { tx, useTaalVersie } from '@/i18n/tx';
import { AFVAL_CATEGORIE, afvalCategorieLabel, afvalLaatst, afvalTaakTekst } from '@/lib/afvalTaak';
import { useState, useEffect, useRef, Fragment, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, Check, ChevronsUpDown, Trash2, Info, Pencil, Settings, Shield, X, GripVertical, BookTemplate, ChevronDown, ChevronUp, ChevronRight, Sparkles, Camera, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { toZonedTime } from 'date-fns-tz';
import type { FohTask, FohEmployee, FohTaskWithEmployee, PhaseType } from '@/types/foh';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { useIsTablet, useIsMobile } from '@/hooks/use-mobile';

import { PolarColors } from '@/components/polar/colors';
import { DndContext, closestCenter, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminPasswordDialog } from './AdminPasswordDialog';
import { RepeatBadge } from './RepeatBadge';
import { ListManager } from './ListManager';
import { SluitRondeWest } from './SluitRondeWest';
import { BainMarieOpen, BainMarieSluit, OpzetkoelingSluit } from './BainMarie';
import { SectieBalk } from './SectieBalk';
import { getOrderedCategories, WEST_SECTIONS, type Department } from '@/lib/foh-category-order';
import { useFoodbarTekst } from '@/hooks/useFoodbarTekst';
import { vertaalFoodbar, foodbarDagkop, foodbarKorteDatum } from '@/i18n/takenFoodbar';
import { midslandAfdelingFilter, afdelingVoorApparaat, bewaarTakenApparaat, leesTakenApparaat, type TakenApparaat } from '@/lib/takenApparaat';
import { devLog, devError } from "@/lib/devLog";
import { RijMenu } from '@/components/pura';

// Phase time windows (minutes-based)
const PHASE_WINDOWS = [
  { phase: 'open' as const, label: 'Open', startMin: 8 * 60 + 30, endMin: 10 * 60 + 30 },
  { phase: 'tussen' as const, label: 'Tussen', startMin: 12 * 60, endMin: 18 * 60 },
  { phase: 'sluit' as const, label: 'Sluit', startMin: 20 * 60, endMin: 24 * 60 + 60 },
] as const;

// Category order for display
const CATEGORY_ORDER = ['Deel 1', 'Deel 2', 'Deel 3', 'Bar', 'Keuken', 'Zaal', 'Terras', 'Sanitair', 'Entree', 'Voorraad', 'Algemeen'] as const;

// Get available categories based on location and phase
const getAvailableCategoriesForPhase = (location: string, phase: string): string[] => {
  // Midsland - open
  if (location === 'Midsland' && phase === 'open') {
    return ['Deel 1', 'Deel 2', 'Deel 3'];
  }
  
  // Midsland - tussen
  if (location === 'Midsland' && phase === 'tussen') {
    return ['Binnen', 'Deel 1 - Bar Prep Check', 'Deel 2 - Bijvullen', 'Hygiëne', 'Overdracht', 'Terras'];
  }
  
  // Midsland - borrel-prep (één losse lijst)
  if (location === 'Midsland' && phase === 'borrel') {
    return ['Borrel'];
  }
  
  // Midsland - sluit
  if (location === 'Midsland' && phase === 'sluit') {
    return ['BAR', 'BIJVULLEN (FIFO)', 'BINNEN', 'HYGIENE', 'LAATSTE LOODJES', 'TERRAS'];
  }
  
  // Fallback voor andere locaties/fases
  return [...CATEGORY_ORDER];
};

// ===== CATEGORY PICKER (with inline "new subcategory" creation) =====
interface CategoryPickerProps {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  allowCreate?: boolean;
  triggerStyle?: React.CSSProperties;
}
function CategoryPicker({ value, onChange, options, allowCreate = true, triggerStyle }: CategoryPickerProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const merged = value && !options.includes(value) ? [value, ...options] : options;

  const commit = () => {
    const v = draft.trim();
    if (v) {
      onChange(v);
      setAdding(false);
      setDraft('');
    }
  };

  if (adding) {
    return (
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <Input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={tx("Nieuwe subcategorie...")}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit(); }
            if (e.key === 'Escape') { setAdding(false); setDraft(''); }
          }}
          style={{ borderRadius: '12px', fontSize: '12px', height: 32, fontFamily: 'Inter, sans-serif', ...triggerStyle }}
        />
        <button
          type="button"
          onClick={commit}
          style={{
            border: '1px solid hsl(var(--primary))',
            background: 'hsl(var(--primary))',
            color: 'hsl(var(--primary-foreground))',
            borderRadius: 8, padding: '4px 10px', fontSize: 12, cursor: 'pointer',
          }}
        >OK</button>
        <button
          type="button"
          onClick={() => { setAdding(false); setDraft(''); }}
          style={{
            border: '1px solid hsl(var(--border))',
            background: 'hsl(var(--card))',
            color: 'hsl(var(--muted-foreground))',
            borderRadius: 8, padding: '4px 8px', fontSize: 12, cursor: 'pointer',
          }}
        >✕</button>
      </div>
    );
  }

  return (
    <Select
      value={value}
      onValueChange={(v) => {
        if (v === '__new__') {
          setAdding(true);
        } else {
          onChange(v);
        }
      }}
    >
      <SelectTrigger style={{ borderRadius: '12px', fontFamily: 'Inter, sans-serif', ...triggerStyle }}>
        <SelectValue placeholder={tx("Selecteer...")} />
      </SelectTrigger>
      <SelectContent>
        {merged.map(c => (
          <SelectItem key={c} value={c}>{c}</SelectItem>
        ))}
        {allowCreate && (
          <SelectItem value="__new__" style={{ color: 'hsl(var(--primary))', fontWeight: 600 }}>
            {tx("+ Nieuwe subcategorie...")}
          </SelectItem>
        )}
      </SelectContent>
    </Select>
  );
}

// ===== SORTABLE TASK ITEM COMPONENT =====
interface SortableTaskItemProps {
  task: FohTaskWithEmployee;
  language?: 'nl' | 'en' | 'es';
  isEditMode: boolean;
  onTitleChange: (id: string, title: string) => void;
  onDescriptionChange?: (id: string, description: string) => void;
  onEstimatedMinutesChange?: (id: string, minutes: number | null) => void;
  onCategoryChange?: (id: string, category: string) => void;
  categoryOptions?: string[];
  onDelete: (id: string) => void;
  toggleTask?: (id: string, completed: boolean) => void;
  isDeleted: boolean;
  showAdminTools?: boolean;
  taskPadding?: string;
  taskNumber?: number;
  isNew?: boolean;
  repeatDays?: (number | null)[];
}

function SortableTaskItem({ task, language = 'nl', isEditMode, onTitleChange, onDescriptionChange, onEstimatedMinutesChange, onCategoryChange, categoryOptions, onDelete, toggleTask, isDeleted, showAdminTools = false, taskPadding = '14px 0', taskNumber, isNew = false, repeatDays }: SortableTaskItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [descriptionValue, setDescriptionValue] = useState(task.description || '');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  // Foodbar-afvaltaken: vaste NL/EN/ES-tekst (lijsttaal gaat voor, anders de schermtaal). West blijft ongewijzigd.
  const schermTaal = useTaalVersie();
  const afvalTaal = (task as any).location === 'Midsland' ? (language !== 'nl' ? language : schermTaal) : 'nl';
  const visibleTitle = afvalTaakTekst(task.title, afvalTaal) ?? keukenChecklistTekst(task.title, language, task.title_en, task.title_es);
  const visibleDescription = task.description?(afvalTaakTekst(task.description, afvalTaal) ?? keukenChecklistTekst(task.description, language, task.description_en, task.description_es)):task.description;
  const isMobile = useIsMobile();
  
  // Touch feedback state (tablet only)
  const isTablet = useIsTablet();
  const [ripple, setRipple] = useState<{ x: number; y: number } | null>(null);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : (isDeleted ? 0.3 : 1),
  };

  // Handle row click to toggle task (only when not in edit mode)
  const handleRowClick = (e: React.MouseEvent) => {
    // Don't toggle if clicking on buttons or inputs
    if ((e.target as HTMLElement).closest('button, input, select, textarea')) {
      return;
    }
    if (!isEditMode && toggleTask && !isDeleted) {
      // Trigger ripple effect on tablet
      if (isTablet) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        setRipple({ x, y });
        setTimeout(() => setRipple(null), 400);
      }
      toggleTask(task.id, task.completed);
    }
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div 
        onClick={handleRowClick}
        className={isMobile && !isEditMode ? '!py-2 min-h-12 min-w-0' : undefined}
        style={{
          padding: task.completed
            ? `${taskPadding.split(' ')[0]} ${isMobile ? '8px' : '24px'}`
            : isMobile ? `${taskPadding.split(' ')[0]} 8px` : taskPadding,
          marginLeft: task.completed && !isMobile ? '-24px' : undefined,
          marginRight: task.completed && !isMobile ? '-24px' : undefined,
          opacity: isDeleted ? 0.3 : 1,
          borderBottom: '1px solid hsl(var(--border))',
          cursor: !isEditMode && toggleTask ? 'pointer' : 'default',
          transition: 'background-color 0.15s ease',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: task.completed ? 'hsl(var(--muted) / 0.4)' : 'transparent',
        }}
        onMouseEnter={(e) => {
          if (!isEditMode && toggleTask) {
            e.currentTarget.style.backgroundColor = task.completed
              ? 'hsl(var(--muted) / 0.55)'
              : 'hsl(var(--muted) / 0.4)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = task.completed
            ? 'hsl(var(--muted) / 0.4)'
            : 'transparent';
        }}
        onMouseDown={(e) => {
          if (!isEditMode && toggleTask) {
            e.currentTarget.style.backgroundColor = 'hsl(var(--muted) / 0.7)';
          }
        }}
        onMouseUp={(e) => {
          if (!isEditMode && toggleTask) {
            e.currentTarget.style.backgroundColor = task.completed
              ? 'hsl(var(--muted) / 0.55)'
              : 'hsl(var(--muted) / 0.4)';
          }
        }}

      >
        {/* Ripple effect for tablet */}
        {isTablet && ripple && (
          <span
            className="animate-ripple"
            style={{
              position: 'absolute',
              left: ripple.x - 25,
              top: ripple.y - 25,
              width: 50,
              height: 50,
              borderRadius: '50%',
              backgroundColor: 'hsl(var(--primary) / 0.25)',
              pointerEvents: 'none',
            }}
          />
        )}
        <div style={{
          display: 'flex',
          gap: isMobile ? '6px' : '12px',
          alignItems: isMobile ? 'flex-start' : 'center',
        }}>
          {/* Drag Handle */}
          {isEditMode && !isDeleted && (
            <div 
              {...attributes} 
              {...listeners}
              style={{
                cursor: 'grab',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '24px',
                height: '24px',
                minWidth: '24px',
              }}
            >
              <GripVertical size={18} style={{ color: 'hsl(var(--muted-foreground))', opacity: 0.5 }} />
            </div>
          )}

          {/* Checkbox - compact, whole row is clickable */}
          {!isEditMode && toggleTask && (
            <div style={{
              width: isMobile ? '44px' : '24px',
              height: isMobile ? '44px' : '24px',
              minWidth: isMobile ? '44px' : '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}>
              <span style={{
                width: isMobile ? '26px' : '24px',
                height: isMobile ? '26px' : '24px',
                borderRadius: '6px',
                border: task.completed ? '2px solid hsl(var(--muted-foreground) / 0.3)' : '2px solid hsl(var(--border))',
                backgroundColor: task.completed ? 'hsl(var(--muted-foreground) / 0.15)' : 'hsl(var(--background))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.1s ease',
              }}>
                {task.completed && (
                  <svg width="14" height="12" viewBox="0 0 12 10" fill="none">
                    <path d="M1 5L4.5 8.5L11 1.5" stroke="hsl(var(--muted-foreground))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
            </div>
          )}


          {/* Title - editable in edit mode */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            flex: 1 
          }} className={isMobile ? 'min-w-0 min-h-11' : undefined}>
            {isEditMode ? (
              <Input
                value={task.title}
                onChange={(e) => onTitleChange(task.id, e.target.value)}
                disabled={isDeleted}
                style={{
                  flex: 1,
                  borderRadius: '16px',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '15px',
                  fontWeight: 500,
                  height: '36px',
                  textDecoration: isDeleted ? 'line-through' : 'none',
                }}
              />
            ) : (
              <span style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                textDecoration: toggleTask && task.completed ? 'line-through' : 'none',
                textDecorationColor: toggleTask && task.completed ? 'hsl(var(--muted-foreground) / 0.5)' : undefined,
                color: toggleTask && task.completed ? 'hsl(var(--muted-foreground))' : 'hsl(var(--foreground))',
                opacity: toggleTask && task.completed ? 0.55 : 1,
                fontWeight: 500,
                fontSize: '16px',
                fontFamily: 'Inter, sans-serif',
                transition: 'opacity 0.15s ease, color 0.15s ease',
              }} className={isMobile ? 'min-w-0' : undefined}>
                {taskNumber != null && (
                  <span style={{ color: 'hsl(var(--muted-foreground))', fontWeight: 600, marginRight: '6px', fontSize: '13px', opacity: toggleTask && task.completed ? 0.7 : 1 }}>
                    {taskNumber}.
                  </span>
                )}
                <span style={{ flex: 1 }} className={isMobile ? 'min-w-0 break-words [overflow-wrap:anywhere]' : undefined}>{visibleTitle}</span>
                <RepeatBadge
                  repeatType={(task as any).repeat_type}
                  daysOfWeek={repeatDays && repeatDays.length > 0 ? repeatDays : [(task as any).day_of_week]}
                />
                {isNew && !isEditMode && (
                  <Sparkles size={14} style={{ color: 'hsl(var(--warning))', marginLeft: '6px', flexShrink: 0 }} />
                )}
              </span>

            )}
          </div>

          {/* Time indicator & Action buttons */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexShrink: 0,
          }} className={isMobile && !isEditMode ? 'max-w-24 flex-col' : undefined}>
            {/* Time indicator - editable in edit mode */}
            {isEditMode ? (
              <Select 
                value={task.estimated_minutes?.toString() || 'null'}
                onValueChange={(value) => {
                  if (onEstimatedMinutesChange) {
                    onEstimatedMinutesChange(task.id, value === 'null' ? null : parseInt(value));
                  }
                }}
                disabled={isDeleted}
              >
                <SelectTrigger style={{
                  width: '80px',
                  height: '28px',
                  fontSize: '12px',
                  borderRadius: '12px',
                  fontFamily: 'Inter, sans-serif',
                }}>
                  <SelectValue placeholder={tx("Tijd")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="null">{tx("Geen")}</SelectItem>
                  <SelectItem value="5">~5min</SelectItem>
                  <SelectItem value="10">~10min</SelectItem>
                  <SelectItem value="15">~15min</SelectItem>
                  <SelectItem value="20">~20min</SelectItem>
                  <SelectItem value="30">~30min</SelectItem>
                  <SelectItem value="45">~45min</SelectItem>
                  <SelectItem value="60">~60min</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              task.estimated_minutes && (
                <span style={{
                  fontSize: '11px',
                  fontWeight: 500,
                  color: 'hsl(var(--muted-foreground))',
                  backgroundColor: 'hsl(var(--muted-foreground) / 0.08)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontFamily: 'Inter, sans-serif',
                }}>
                  ~{task.estimated_minutes}min
                </span>
              )
            )}

            {/* Category picker - admin edit mode only */}
            {isEditMode && onCategoryChange && categoryOptions && (
              <div style={{ width: 150 }}>
                <CategoryPicker
                  value={task.category || 'Algemeen'}
                  onChange={(v) => onCategoryChange(task.id, v)}
                  options={categoryOptions}
                  triggerStyle={{ height: 28, fontSize: 12 }}
                />
              </div>
            )}


            {/* Info button - compact */}
            {!isEditMode && (visibleDescription || task.foto_url) && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditingDescription(true);
                }}
                style={{
                  width: isMobile ? '44px' : '26px',
                  height: isMobile ? '44px' : '26px',
                  minWidth: isMobile ? '44px' : '26px',
                  borderRadius: isMobile ? '12px' : '8px',
                  border: '1.5px solid hsl(var(--primary) / 0.3)',
                  backgroundColor: 'hsl(var(--secondary))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                title={tx("Bekijk info")}
              >
                {task.foto_url ? (
                  <Camera size={16} style={{ color: 'hsl(var(--primary))' }} />
                ) : (
                  <Info size={16} style={{ color: 'hsl(var(--primary))' }} />
                )}
              </button>
            )}

            {/* Edit description button - compact */}
            {showAdminTools && !isDeleted && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDescriptionValue(task.description || '');
                  setIsEditingDescription(true);
                }}
                style={{
                  width: '24px',
                  height: '24px',
                  minWidth: '24px',
                  borderRadius: '6px',
                  border: '1px solid hsl(var(--border))',
                  backgroundColor: 'hsl(var(--card))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                title={tx("Bewerk omschrijving")}
              >
                <Pencil size={14} style={{ color: 'hsl(var(--muted-foreground))' }} />
              </button>
            )}

            {/* Delete button - compact */}
            {isEditMode && !isDeleted && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task.id);
                }}
                style={{
                  width: '24px',
                  height: '24px',
                  minWidth: '24px',
                  borderRadius: '6px',
                  border: '1px solid hsl(var(--border))',
                  backgroundColor: 'hsl(var(--card))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                title={tx("Verwijder taak")}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'hsl(var(--destructive) / 0.1)';
                  e.currentTarget.style.borderColor = 'hsl(var(--destructive))';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'hsl(var(--card))';
                  e.currentTarget.style.borderColor = 'hsl(var(--border))';
                }}
              >
                <Trash2 size={14} style={{ color: 'hsl(var(--destructive))' }} />
              </button>
            )}
          </div>
        </div>

        {/* Description edit dialog */}
        {isEditingDescription && (
          <Dialog open={isEditingDescription} onOpenChange={setIsEditingDescription}>
            <DialogContent 
              className={cn('data-[state=open]:duration-300 data-[state=open]:ease-out data-[state=closed]:duration-200', isMobile && 'min-w-0 break-words [overflow-wrap:anywhere] [&_button]:min-h-11 [&_button]:min-w-11 [&_textarea]:text-base [&>div:last-of-type]:gap-2')}
              style={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '20px',
                fontFamily: 'Inter, sans-serif',
              }}>
              <DialogHeader>
                <DialogTitle style={{ fontFamily: 'Inter, sans-serif', color: 'hsl(var(--foreground))' }}>
                  {showAdminTools ? tx("Bewerk Omschrijving") : tx("Taak Informatie")}
                </DialogTitle>
              </DialogHeader>
              <div style={{ padding: '16px 0' }}>
                {!showAdminTools && task.foto_url && (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxOpen(true);
                    }}
                    style={{
                      width: '100%',
                      maxHeight: '220px',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      marginBottom: '16px',
                      cursor: 'pointer',
                      border: '1px solid hsl(var(--border))',
                      backgroundColor: 'hsl(var(--muted))',
                    }}
                  >
                    <img
                      src={task.foto_url}
                      alt={tx("Taak foto")}
                      style={{
                        width: '100%',
                        height: '100%',
                        maxHeight: '220px',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                  </div>
                )}
                {showAdminTools && onDescriptionChange ? (
                  <Textarea
                    value={descriptionValue}
                    onChange={(e) => setDescriptionValue(e.target.value)}
                    placeholder={tx("Omschrijving (optioneel)")}
                    rows={6}
                    style={{
                      borderRadius: '16px',
                      fontFamily: 'Inter, sans-serif',
                      whiteSpace: 'pre-wrap',
                    }}
                  />
                ) : (
                  <div style={{
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '15px',
                    color: 'hsl(var(--foreground))',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.6,
                  }}>
                    {visibleDescription || (language === 'en' ? tx("No instructions available") : tx("Geen omschrijving beschikbaar"))}
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsEditingDescription(false)}
                  style={{
                    borderRadius: '20px',
                    fontFamily: 'Inter, sans-serif',
                  }}
                >
                  {showAdminTools ? tx("Annuleren") : tx("Sluiten")}
                </Button>
                {showAdminTools && onDescriptionChange && (
                  <Button
                    onClick={() => {
                      onDescriptionChange(task.id, descriptionValue);
                      setIsEditingDescription(false);
                      toast.success('Omschrijving bijgewerkt');
                    }}
                    style={{
                      backgroundColor: 'hsl(var(--primary))',
                      color: 'hsl(var(--primary-foreground))',
                      borderRadius: '20px',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    {tx("Opslaan")}
                  </Button>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* Lightbox for task photo */}
        {lightboxOpen && task.foto_url && (
          <div
            onClick={() => setLightboxOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              backgroundColor: 'rgba(0, 0, 0, 0.9)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              cursor: 'zoom-out',
            }}
          >
            <img
              src={task.foto_url}
              alt={tx("Taak foto vergroot")}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                borderRadius: '12px',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ===== HELPER FUNCTIONS =====
const nowInAmsterdamMinutes = (): number => {
  const TIMEZONE = 'Europe/Amsterdam';
  const nowInAmsterdam = toZonedTime(new Date(), TIMEZONE);
  const hours = nowInAmsterdam.getHours();
  const minutes = nowInAmsterdam.getMinutes();
  let totalMinutes = hours * 60 + minutes;
  
  if (hours === 0) {
    totalMinutes += 24 * 60;
  }
  
  return totalMinutes;
};

const getCurrentPhaseByTime = (): PhaseType => {
  const currentMinutes = nowInAmsterdamMinutes();
  
  for (const window of PHASE_WINDOWS) {
    if (currentMinutes >= window.startMin && currentMinutes <= window.endMin) {
      return window.phase;
    }
  }
  
  if (currentMinutes < PHASE_WINDOWS[0].startMin) return 'open';
  if (currentMinutes > PHASE_WINDOWS[0].endMin && currentMinutes < PHASE_WINDOWS[1].startMin) return 'tussen';
  if (currentMinutes > PHASE_WINDOWS[1].endMin && currentMinutes < PHASE_WINDOWS[2].startMin) return 'sluit';
  
  return 'open';
};

// Module-level cache: takenlijst blijft bewaard tussen schermwissels binnen
// dezelfde sessie, zodat terugkeren niet op een leeg laadscherm uitkomt.
const fohTakenCache = new Map<string, FohTaskWithEmployee[]>();
const fohExtraCache = new Map<string, FohTaskWithEmployee[]>();
const fohEmployeesCache = new Map<string, FohEmployee[]>();

const getAmsterdamDateString = (): string => {
  const TIMEZONE = 'Europe/Amsterdam';
  const nowInAmsterdam = toZonedTime(new Date(), TIMEZONE);
  return nowInAmsterdam.toISOString().split('T')[0];
};

const groupTasksByPhase = (tasks: FohTaskWithEmployee[]) => {
  const grouped: Record<PhaseType, FohTaskWithEmployee[]> = {
    open: [],
    tussen: [],
    borrel: [],
    sluit: [],
  };
  
  tasks.forEach(task => {
    if (task.phase && task.phase in grouped) {
      grouped[task.phase].push(task);
    }
  });
  
  return grouped;
};

// Locatie-specifieke fases: West heeft geen tussenlijst
const getPhasesForLocation = (loc: string | null | undefined): PhaseType[] =>
  loc === 'West' ? ['open', 'sluit'] : ['open', 'tussen', 'borrel', 'sluit'];

const getFirstPhaseWithOpenTasks = (
  tasks: FohTaskWithEmployee[],
  location?: string | null,
): PhaseType => {
  const grouped = groupTasksByPhase(tasks);
  const phaseOrder: PhaseType[] = getPhasesForLocation(location);
  
  for (const phase of phaseOrder) {
    const phaseTasks = grouped[phase];
    const hasOpenTasks = phaseTasks.some(task => !task.completed);
    
    if (hasOpenTasks) {
      return phase;
    }
  }
  
  const fallback = getCurrentPhaseByTime();
  return phaseOrder.includes(fallback) ? fallback : 'open';
};

const groupTasksByCategory = (
  tasks: FohTaskWithEmployee[],
  orderedCats?: string[],
) => {
  const grouped: Record<string, FohTaskWithEmployee[]> = {};

  tasks.forEach(task => {
    const category = task.category || 'Algemeen';
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(task);
  });

  const sortFn = (a: FohTaskWithEmployee, b: FohTaskWithEmployee) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.sort_order !== undefined && b.sort_order !== undefined) {
      return a.sort_order - b.sort_order;
    }
    return 0;
  };

  const order = orderedCats && orderedCats.length > 0 ? orderedCats : [...CATEGORY_ORDER];
  const sortedGrouped: Record<string, FohTaskWithEmployee[]> = {};

  order.forEach(cat => {
    if (grouped[cat]) sortedGrouped[cat] = grouped[cat].sort(sortFn);
  });

  // Append any leftover categories (alphabetical) so nothing disappears
  Object.keys(grouped)
    .filter(cat => !sortedGrouped[cat])
    .sort()
    .forEach(cat => {
      sortedGrouped[cat] = grouped[cat].sort(sortFn);
    });

  return sortedGrouped;
};

// Get category progress stats
const getCategoryProgress = (tasks: FohTaskWithEmployee[]) => {
  const completed = tasks.filter(t => t.completed).length;
  const total = tasks.length;
  return { completed, total, allDone: completed === total && total > 0 };
};

const sortTasksInPhase = (tasks: FohTaskWithEmployee[]) => {
  return [...tasks].sort((a, b) => {
    // Completed tasks go to bottom
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    if (a.sort_order !== undefined && b.sort_order !== undefined) {
      return a.sort_order - b.sort_order;
    }
    return 0;
  });
};

const sortExtraTasks = (tasks: FohTaskWithEmployee[]) => {
  return [...tasks].sort((a, b) => {
    const dateCompare = a.due_date.localeCompare(b.due_date);
    if (dateCompare !== 0) return dateCompare;
    return a.priority - b.priority;
  });
};

const getDateLabel = (dateString: string): string => {
  const TIMEZONE = 'Europe/Amsterdam';
  const today = toZonedTime(new Date(), TIMEZONE);
  const todayDateStr = today.toISOString().split('T')[0];
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDateStr = tomorrow.toISOString().split('T')[0];
  
  if (dateString === todayDateStr) return 'Vandaag';
  if (dateString === tomorrowDateStr) return 'Morgen';
  if (dateString < todayDateStr) return 'Overdag';
  return dateString;
};

// Group tasks by day for periodic tasks view
const groupTasksByDay = (tasks: FohTaskWithEmployee[]) => {
  const grouped: Record<string, FohTaskWithEmployee[]> = {};
  tasks.forEach(task => {
    const dateKey = task.due_date;
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(task);
  });
  // Sort by date
  return Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));
};

// Format day header for periodic tasks
const formatDayHeader = (dateString: string, taal: string = 'nl'): string => {
  const TIMEZONE = 'Europe/Amsterdam';
  const today = toZonedTime(new Date(), TIMEZONE);
  const todayDateStr = today.toISOString().split('T')[0];
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDateStr = tomorrow.toISOString().split('T')[0];
  
  if (dateString === todayDateStr) return vertaalFoodbar('Vandaag', taal);
  if (dateString === tomorrowDateStr) return vertaalFoodbar('Morgen', taal);
  
  if (dateString < todayDateStr) {
    // Calculate days overdue
    const dueDate = new Date(dateString + 'T12:00:00');
    const todayDate = new Date(todayDateStr + 'T12:00:00');
    const diffDays = Math.round((todayDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) return vertaalFoodbar('Gisteren — 1 dag overtijd', taal);
    return vertaalFoodbar('{{n}} dagen overtijd', taal, { n: diffDays });
  }
  
  // Format as "Maandag 23 dec"
  const date = new Date(dateString + 'T12:00:00');
  const vertaald = foodbarDagkop(date, taal);
  if (vertaald) return vertaald;
  const days = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'];
  const months = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const dayName = days[date.getDay()];
  const dayNum = date.getDate();
  const monthName = months[date.getMonth()];
  return `${dayName} ${dayNum} ${monthName}`;
};

const getDateLabelColor = (dateString: string): string => {
  const TIMEZONE = 'Europe/Amsterdam';
  const today = toZonedTime(new Date(), TIMEZONE);
  const todayDateStr = today.toISOString().split('T')[0];
  
  if (dateString < todayDateStr) return 'hsl(var(--destructive))';
  if (dateString === todayDateStr) return 'hsl(var(--primary))';
  return 'hsl(var(--muted-foreground))';
};

const getPriorityConfig = (priority: number) => {
  switch (priority) {
    case 1: return { color: 'hsl(var(--destructive))', borderColor: 'hsl(var(--destructive))' }; // High - Red
    case 3: return { color: 'hsl(var(--primary))', borderColor: 'hsl(var(--primary))' }; // Low - Green
    default: return { color: 'hsl(var(--warning))', borderColor: 'hsl(var(--warning))' }; // Normal - Orange/Yellow
  }
};

// ===== MAIN COMPONENT =====
export function FohTasks() {
  const { userLocation } = useUserLocation();
  // Foodbar: schermtekst volgt de app-taal (NL/EN/ES); West blijft exact Nederlands.
  const { tf, taal: foodbarTaal } = useFoodbarTekst(userLocation);
  const isFoodbar = userLocation === 'Midsland';
  const queryClient = useQueryClient();
  const isTablet = useIsTablet();
  const isMobiel = useIsMobile();
  const navigate = useNavigate();
  
  const [mainCategory, setMainCategory] = useState<'dagelijks' | 'periodiek'>('dagelijks');
  const [activePhase, setActivePhase] = useState<PhaseType>('open');
  type ListLanguage = 'nl' | 'en';
  const [listLanguage, setListLanguage] = useState<ListLanguage>(() => {
    if (typeof window === 'undefined') return 'nl';
    return localStorage.getItem('foh-list-language') === 'en' ? 'en' : 'nl';
  });
  useEffect(() => {
    localStorage.setItem('foh-list-language', listLanguage);
  }, [listLanguage]);
  const lijstTaal = takenlijstTaal(userLocation, foodbarTaal, listLanguage);
  const tl = (nl: string, en: string) => (isFoodbar ? tf(nl) : listLanguage === 'en' ? en : nl);
  const [isPhaseManuallySelected, setIsPhaseManuallySelected] = useState(false);

  // West heeft afdelingen: Voorkant (bediening) / Achterkant (keuken) / Samen.
  // Voor andere locaties altijd 'voorkant' zodat bestaande data zichtbaar blijft.
  const westSectionOf = (dept: string | null | undefined): Department =>
    dept === 'keuken' || dept === 'samen' ? dept : 'bediening';

  // Standaardsectie per iPad (lokaal opgeslagen, geldt alleen voor dit apparaat).
  type DeviceMode = 'bediening' | 'keuken';
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('foh_device_mode_west') : null;
    return stored === 'keuken' ? 'keuken' : 'bediening';
  });
  const [deviceModeDialogOpen, setDeviceModeDialogOpen] = useState(false);
  // Foodbar (Midsland): vaste lijst per iPad, alleen te wijzigen met de beheercode.
  const [midslandModus, setMidslandModus] = useState<TakenApparaat>(() => leesTakenApparaat());
  const [midslandCodeOpen, setMidslandCodeOpen] = useState(false);
  const [midslandKeuzeOpen, setMidslandKeuzeOpen] = useState(false);
  useEffect(() => { bewaarTakenApparaat(midslandModus); }, [midslandModus]);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('foh_device_mode_west', deviceMode);
    }
  }, [deviceMode]);

  // Welke tab is nu actief in de West-takenlijst? Start op de vaste keuze van deze iPad.
  // Samen is geen eigen tab meer; die taken staan boven- en onderaan in beide lijsten.
  type VisibleTab = 'bediening' | 'keuken';
  const [visibleTab, setVisibleTab] = useState<VisibleTab>(deviceMode);

  // Operationele afdeling volgt de zichtbare tab; data-operaties gebruiken deze waarde.
  const activeDepartment: Department = userLocation === 'West' ? visibleTab : (afdelingVoorApparaat(userLocation, midslandModus) as Department);
  const effectiveDept: Department = activeDepartment;
  const keukenScope = isMidslandKeuken(userLocation, midslandModus);
  const faseKeuzes = toegestaneTakenFases(userLocation, midslandModus);
  const vorigeKeukenScope = useRef(keukenScope);


  // West heeft geen tussenlijst — reset activePhase als die per ongeluk op 'tussen' staat
  useEffect(() => {
    if (userLocation === 'West' && activePhase === 'tussen') {
      setActivePhase('open');
    }
  }, [userLocation, activePhase]);
  
  // Cache-sleutel: lijst wordt onthouden tussen schermwissels, zodat terugkeren
  // meteen de vorige lijst toont in plaats van een leeg laadscherm.
  const takenCacheKey = `${userLocation}|${getAmsterdamDateString()}${userLocation === 'West' ? '' : `|${activeDepartment}`}`;
  // Periodieke/losse taken: Foodbar per iPad-afdeling apart onthouden.
  const extraCacheKey = `${userLocation || ''}${userLocation === 'Midsland' ? `|${midslandModus}` : ''}`;
  const [dailyTasks, setDailyTasks] = useState<FohTaskWithEmployee[]>(
    () => fohTakenCache.get(takenCacheKey) ?? [],
  );
  const [extraTasks, setExtraTasks] = useState<FohTaskWithEmployee[]>(
    () => fohExtraCache.get(extraCacheKey) ?? [],
  );
  const [employees, setEmployees] = useState<FohEmployee[]>(
    () => fohEmployeesCache.get(userLocation) ?? [],
  );
  const [loading, setLoading] = useState(() => !fohTakenCache.has(takenCacheKey));
  // Welke sleutel (vestiging|datum|afdeling) nu getoond wordt. Een laat antwoord voor een
  // andere sleutel werkt alleen zijn eigen cache bij en raakt de zichtbare lijst niet.
  const dagSleutelRef = useRef('');
  const extraSleutelRef = useRef(extraCacheKey);
  extraSleutelRef.current = extraCacheKey;
  /** Sleutel waar de huidige dailyTasks-rijen bij horen (voor de optimistische cachewrite). */
  const dagRijenSleutelRef = useRef(takenCacheKey);

  useEffect(() => {
    if (vorigeKeukenScope.current !== keukenScope) {
      setIsPhaseManuallySelected(false);
      vorigeKeukenScope.current = keukenScope;
    }
    if (!keukenScope) return;
    if (mainCategory !== 'dagelijks') setMainCategory('dagelijks');
    if (activePhase === 'borrel') setActivePhase('open');
    if (!loading && !isPhaseManuallySelected && dagRijenSleutelRef.current === takenCacheKey) {
      setActivePhase(automatischeKeukenFase(dailyTasks, getCurrentPhaseByTime()));
    }
  }, [keukenScope, mainCategory, activePhase, loading, isPhaseManuallySelected, dailyTasks, takenCacheKey]);

  // ===== DAY NAVIGATOR (7 dagen terug + vandaag) =====
  const todayStr = getAmsterdamDateString();
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const isViewingToday = selectedDate === todayStr;
  const isReadOnly = !isViewingToday;

  // Bij wisselen naar verleden: forceer dagelijks (periodiek/extra heeft geen
  // dag-context). Bij terug naar vandaag laat behouden state met rust.
  useEffect(() => {
    if (isReadOnly && mainCategory !== 'dagelijks') {
      setMainCategory('dagelijks');
    }
  }, [isReadOnly]);

  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    due_date: new Date().toISOString().split('T')[0],
    priority: 2 as 1 | 2 | 3,
    assigned_employee_id: null as string | null,
    category: 'Algemeen' as string,
    estimated_minutes: null as number | null,
    department: 'bediening' as Department,
  });
  
  // Task padding: slightly more on tablet
  const taskPadding = isTablet ? '18px 0' : '14px 0';
  const [employeeInput, setEmployeeInput] = useState('');
  const [employeeOpen, setEmployeeOpen] = useState(false);
  
  // Swipe state for delete functionality
  const [swipedTaskId, setSwipedTaskId] = useState<string | null>(null);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  
  // Admin panel states
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  
  const [adminTab, setAdminTab] = useState<'edit' | 'templates'>('templates');
  
  // Edit mode states (for Tab 1: Huidige Taken Bewerken)
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedTasks, setEditedTasks] = useState<FohTaskWithEmployee[]>([]);
  const [deletedTaskIds, setDeletedTaskIds] = useState<string[]>([]);
  const [newTasks, setNewTasks] = useState<Array<{tempId: string, title: string, category: string}>>([]);
  const [newTaskInput, setNewTaskInput] = useState('');
  
  // Template management states (for Tab 2: Templates Beheren)
  const [selectedTemplateName, setSelectedTemplateName] = useState<string>('');
  const [templateEditorOpen, setTemplateEditorOpen] = useState(false);
  const [listManagerOpen, setListManagerOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any[]>([]);
  const [editingTemplateName, setEditingTemplateName] = useState('');
  const [deletedTemplateTaskIds, setDeletedTemplateTaskIds] = useState<string[]>([]);
  const [newTemplateDialogOpen, setNewTemplateDialogOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateTaskInput, setNewTemplateTaskInput] = useState('');
  
  // Get available categories for current location and phase
  const availableCategories = getAvailableCategoriesForPhase(userLocation, activePhase);
  const [newTemplateTaskCategory, setNewTemplateTaskCategory] = useState(availableCategories[0] || 'Algemeen');
  
  // Fetch templates query
  const { data: templates, isLoading: templatesLoading } = useQuery({
    queryKey: ['foh-templates', userLocation, activePhase, effectiveDept],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('foh_daily_templates')
        .select('*')
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .in('repeat_type', ['daily', 'weekly'])
        .order('template_name')
        .order('sort_order', { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    enabled: adminPanelOpen && adminTab === 'templates',
  });

  // Fetch template created_at dates for "new" indicator
  const { data: templateDates } = useQuery({
    queryKey: ['foh-template-dates', userLocation],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('foh_daily_templates')
        .select('id, created_at')
        .eq('location', userLocation)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!userLocation,
  });

  // Fetch all weekly templates to group repeat-days per (title|phase|department)
  const { data: weeklyTemplates } = useQuery({
    queryKey: ['foh-weekly-templates', userLocation],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('foh_daily_templates')
        .select('title, phase, department, day_of_week')
        .eq('location', userLocation)
        .eq('is_active', true)
        .eq('repeat_type', 'weekly');
      if (error) throw error;
      return data || [];
    },
    enabled: !!userLocation,
  });

  const repeatDaysByKey = (() => {
    const map = new Map<string, number[]>();
    for (const t of weeklyTemplates ?? []) {
      if (typeof (t as any).day_of_week !== 'number') continue;
      const key = `${(t as any).title}|${(t as any).phase}|${(t as any).department ?? 'voorkant'}`;
      const arr = map.get(key) ?? [];
      if (!arr.includes((t as any).day_of_week)) arr.push((t as any).day_of_week);
      map.set(key, arr);
    }
    return map;
  })();

  const getRepeatDaysForTask = (task: { title: string; phase?: string | null; department?: string | null; day_of_week?: number | null; repeat_type?: string | null }): (number | null)[] => {
    if (task.repeat_type !== 'weekly') return [];
    const key = `${task.title}|${task.phase}|${task.department ?? 'voorkant'}`;
    const days = repeatDaysByKey.get(key);
    if (days && days.length > 0) return days;
    return [task.day_of_week ?? null];
  };

  // ===== WEST SUBCATEGORIES — verzameld uit templates + actieve taken per afdeling =====
  const { data: westSubcatsData } = useQuery({
    queryKey: ['foh-west-subcategories', userLocation],
    queryFn: async () => {
      const [tpl, tsk] = await Promise.all([
        supabase.from('foh_daily_templates').select('category, department').eq('location', userLocation),
        supabase.from('foh_tasks').select('category, department').eq('location', userLocation).eq('archived', false),
      ]);
      const out: Partial<Record<Department, Set<string>>> = {};
      for (const r of [...((tpl.data as any[]) || []), ...((tsk.data as any[]) || [])]) {
        const dept = (r.department || 'voorkant') as Department;
        const c = (r.category || '').trim();
        if (!c) continue;
        if (!out[dept]) out[dept] = new Set();
        out[dept]!.add(c);
      }
      const res: Partial<Record<Department, string[]>> = {};
      for (const [k, v] of Object.entries(out)) res[k as Department] = Array.from(v as Set<string>).sort();
      return res;
    },
    enabled: userLocation === 'West' || userLocation === 'Midsland',
  });

  // ===== WEST CATEGORY ORDER — uit foh_category_order tabel (per fase) =====
  const { data: westCategoryOrder } = useQuery({
    queryKey: ['foh-category-order', userLocation, activePhase],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('foh_category_order')
        .select('department, category, category_en, sort_order, phase')
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      const out: Partial<Record<Department, { category: string; category_en: string | null; sort_order: number }[]>> = {};
      for (const r of (data as any[]) || []) {
        const dept = (r.department || 'voorkant') as Department;
        if (!out[dept]) out[dept] = [];
        out[dept]!.push({ category: r.category, category_en: r.category_en, sort_order: r.sort_order });
      }
      return out;
    },
    enabled: userLocation === 'West' || userLocation === 'Midsland',
  });

  // Categorieën beschikbaar voor een (location, dept, phase) combinatie.
  // West: shared helper in src/lib/foh-category-order.ts — zelfde volgorde als /taken/beheer.
  // Midsland: bestaande vaste lijst per fase.
  const getCategoriesForContext = (
    loc: string,
    dept: Department,
    phase: string,
  ): string[] => {
    if (loc === 'West' || loc === 'Midsland') {
      const result = getOrderedCategories(
        westCategoryOrder as any,
        westSubcatsData as any,
        dept,
      );
      if (result.length > 0) return result;
    }
    return getAvailableCategoriesForPhase(loc, phase);
  };


  // Zorg dat een (nieuwe) subcategorie in foh_category_order staat — anders heeft hij geen volgorde.
  const ensureCategoryOrderRow = async (
    loc: string,
    dept: Department,
    phase: string,
    category: string,
  ) => {
    if (loc !== 'West' && loc !== 'Midsland') return;
    const c = (category || '').trim();
    if (!c) return;
    const existing = westCategoryOrder?.[dept] ?? [];
    if (existing.some(r => r.category === c)) return;
    const nextSort = (existing.length > 0 ? Math.max(...existing.map(r => r.sort_order)) : 0) + 10;
    await supabase
      .from('foh_category_order')
      .upsert(
        { location: loc, department: dept, phase, category: c, sort_order: nextSort },
        { onConflict: 'location,department,phase,category' },
      );
  };

  // ===== WEST SUBCATEGORIE BEHEER =====
  const invalidateAfterCategoryChange = () => {
    queryClient.invalidateQueries({ queryKey: ['foh-category-order'] });
    queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
    queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
    queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
  };

  // Combinatie van geordende rijen + niet-geordende categorieën, in dezelfde volgorde
  // als getCategoriesForContext zodat de UI 1-op-1 klopt met de live lijst.
  const getOrderedCategoryRows = (
    dept: Department,
  ): { category: string; sort_order: number | null }[] => {
    const ordered = (westCategoryOrder?.[dept] ?? []).map(r => ({
      category: r.category,
      sort_order: r.sort_order as number | null,
    }));
    const seen = new Set(ordered.map(r => r.category));
    const used = westSubcatsData?.[dept] ?? [];
    for (const c of used.slice().sort()) {
      if (!seen.has(c)) ordered.push({ category: c, sort_order: null });
    }
    return ordered;
  };

  // Herschrijf alle sort_order waarden naar veelvouden van 10 op basis van array-volgorde.
  const persistCategoryOrder = async (
    dept: Department,
    orderedCategories: string[],
  ) => {
    const rows = orderedCategories.map((cat, i) => ({
      location: userLocation,
      department: dept,
      phase: activePhase,
      category: cat,
      sort_order: (i + 1) * 10,
    }));
    const { error } = await supabase
      .from('foh_category_order')
      .upsert(rows, { onConflict: 'location,department,phase,category' });
    if (error) {
      devError('persistCategoryOrder error', error);
      toast.error('Fout bij opslaan volgorde');
      return false;
    }
    return true;
  };

  const [isSavingOrder, setIsSavingOrder] = useState(false);

  const handleMoveCategory = async (
    dept: Department,
    category: string,
    direction: -1 | 1,
  ) => {
    if (isSavingOrder) return;
    const rows = getOrderedCategoryRows(dept);
    const idx = rows.findIndex(r => r.category === category);
    if (idx < 0) return;
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= rows.length) return;
    const list = rows.map(r => r.category);
    [list[idx], list[newIdx]] = [list[newIdx], list[idx]];

    // Optimistische update — UI verspringt direct
    const queryKey = ['foh-category-order', userLocation, activePhase];
    const previous = queryClient.getQueryData(queryKey);
    const nextDeptRows = list.map((cat, i) => ({ category: cat, sort_order: (i + 1) * 10 }));
    queryClient.setQueryData(queryKey, {
      ...(westCategoryOrder ?? {}),
      [dept]: nextDeptRows,
    });

    setIsSavingOrder(true);
    const ok = await persistCategoryOrder(dept, list);
    setIsSavingOrder(false);
    if (ok) {
      invalidateAfterCategoryChange();
    } else {
      // Rollback
      queryClient.setQueryData(queryKey, previous);
    }
  };


  const handleRenameCategory = async (
    dept: Department,
    oldName: string,
  ) => {
    const next = window.prompt(`Nieuwe naam voor "${oldName}":`, oldName);
    if (!next) return;
    const trimmed = next.trim();
    if (!trimmed || trimmed === oldName) return;
    const { error } = await supabase.rpc('foh_rename_category', {
      _location: userLocation,
      _department: dept,
      _phase: activePhase,
      _old: oldName,
      _new: trimmed,
    });
    if (error) {
      devError('rename category', error);
      toast.error('Hernoemen mislukt');
      return;
    }
    toast.success('Subcategorie hernoemd');
    invalidateAfterCategoryChange();
  };

  const handleDeleteCategory = async (
    dept: Department,
    category: string,
  ) => {
    // Veiligheid: alleen verwijderen als er geen taken/templates meer in zitten (voor deze fase)
    const [tpl, tsk] = await Promise.all([
      supabase
        .from('foh_daily_templates')
        .select('id', { count: 'exact', head: true })
        .eq('location', userLocation)
        .eq('department', dept)
        .eq('phase', activePhase)
        .eq('category', category),
      supabase
        .from('foh_tasks')
        .select('id', { count: 'exact', head: true })
        .eq('location', userLocation)
        .eq('department', dept)
        .eq('phase', activePhase)
        .eq('category', category)
        .eq('archived', false),
    ]);
    const tplCount = tpl.count ?? 0;
    const tskCount = tsk.count ?? 0;
    if (tplCount + tskCount > 0) {
      toast.error(
        `Kan niet verwijderen: nog ${tplCount} template-taak(jes) en ${tskCount} actieve taak/taken in "${category}".`,
      );
      return;
    }
    if (!window.confirm(`Subcategorie "${category}" verwijderen?`)) return;
    const { error } = await supabase
      .from('foh_category_order')
      .delete()
      .eq('location', userLocation)
      .eq('department', dept)
      .eq('phase', activePhase)
      .eq('category', category);
    if (error) {
      devError('delete category', error);
      toast.error('Verwijderen mislukt');
      return;
    }
    toast.success('Subcategorie verwijderd');
    invalidateAfterCategoryChange();
  };





  // Map template_id → isNew (created less than 7 days ago)
  const newTemplateIds = new Set<string>();
  if (templateDates) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    for (const t of templateDates) {
      if (new Date(t.created_at) > sevenDaysAgo) {
        newTemplateIds.add(t.id);
      }
    }
  }

  // Group templates by name
  const groupedTemplates = templates?.reduce((acc, template) => {
    const name = template.template_name || 'Standaard';
    if (!acc[name]) {
      acc[name] = {
        name,
        tasks: [],
        isActive: false,
        lastModified: template.created_at,
      };
    }
    acc[name].tasks.push(template);
    if (template.is_active) {
      acc[name].isActive = true;
    }
    return acc;
  }, {} as Record<string, { name: string; tasks: any[]; isActive: boolean; lastModified: string }>);

  // ===== DATA FETCHING =====
  const generateDailyTasks = async () => {
    const todayDate = getAmsterdamDateString();
    
    // Fetch active daily templates (alle afdelingen — generatie voor de hele dag)
    const { data: dailyTemplates } = await supabase
      .from('foh_daily_templates')
      .select('*')
      .eq('location', userLocation)
      .eq('repeat_type', 'daily')
      .eq('is_active', true);
    
    // Fetch active weekly templates for today's day of week
    const amsterdamNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' }));
    const currentDayOfWeek = amsterdamNow.getDay(); // 0=Sun, 3=Wed, etc.
    
    const { data: weeklyTemplates } = await supabase
      .from('foh_daily_templates')
      .select('*')
      .eq('location', userLocation)
      .eq('repeat_type', 'weekly')
      .eq('day_of_week', currentDayOfWeek)
      .eq('is_active', true);
    
    const templates = [...(dailyTemplates || []), ...(weeklyTemplates || [])];
    if (templates.length === 0) return;
    
    // Per-template idempotente check
    const { data: existingTemplateTasks } = await supabase
      .from('foh_tasks')
      .select('template_id')
      .eq('location', userLocation)
      .eq('due_date', todayDate)
      .not('template_id', 'is', null);

    const existingTemplateIds = new Set(
      (existingTemplateTasks || []).map((t: any) => t.template_id)
    );

    const tasksToInsert = templates
      .filter(template => !existingTemplateIds.has(template.id))
      .map(template => ({
        title: template.title,
        title_en: template.title_en,
        due_date: todayDate,
        priority: template.priority,
        phase: template.phase,
        location: userLocation,
        category: template.category,
        template_id: template.id,
        repeat_type: 'daily',
        completed: false,
        archived: false,
        assigned_employee_id: null,
        estimated_minutes: template.estimated_minutes,
        sort_order: template.sort_order,
        description: template.description,
        description_en: template.description_en,
        foto_url: template.foto_url,
        department: (template as any).department ?? (userLocation === 'West' ? 'samen' : 'voorkant'),
        title_es: (template as any).title_es ?? null,
        description_es: (template as any).description_es ?? null,
        kop: (template as any).kop ?? null,
        kop_en: (template as any).kop_en ?? null,
        kop_es: (template as any).kop_es ?? null,
        kant: (template as any).kant ?? null,
        markering: (template as any).markering ?? null,
        bron_sleutel: (template as any).bron_sleutel ?? null,
        ouder_sleutel: (template as any).ouder_sleutel ?? null,
      }));

    if (tasksToInsert.length > 0) {
      const { error } = await supabase.from('foh_tasks').insert(tasksToInsert);
      // 23505 = al aangemaakt door een ander apparaat of de nachtelijke aanmaak.
      if (error && error.code !== '23505') throw error;
    }
  };

  const fetchDailyTasks = async () => {
    const dateToFetch = selectedDate;
    const eigenSleutel = `${userLocation}|${dateToFetch}${userLocation === 'West' ? '' : `|${activeDepartment}`}`;
    const isToday = dateToFetch === getAmsterdamDateString();

    // Voor vandaag: alleen niet-gearchiveerde taken (huidig gedrag).
    // Voor verleden: alle taken (de 04:00 reset archiveert oudere taken).
    let query = supabase
      .from('foh_tasks')
      .select('*, foh_employees(*)')
      .eq('location', userLocation)
      .eq('due_date', dateToFetch)
      .not('phase', 'is', null)
      .order('sort_order', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true });

    // Alleen West heeft afdelingen — voor Midsland blijft 'voorkant' impliciet.
    // Voor West halen we BEIDE afdelingen op en groeperen we in de UI.
    if (userLocation === 'Midsland') {
      query = query.or(midslandAfdelingFilter(midslandModus));
    } else if (userLocation !== 'West') {
      query = query.eq('department', activeDepartment);
    }

    if (isToday) {
      query = query.eq('archived', false);
    }

    const { data, error } = await query;

    const actueel = dagSleutelRef.current === eigenSleutel;
    if (error) {
      devError('Error fetching daily tasks:', error);
      if (actueel) setLoading(false);
      return;
    }

    const rijen = (data || []) as FohTaskWithEmployee[];
    fohTakenCache.set(eigenSleutel, rijen);
    if (!actueel) return; // achterhaald antwoord (andere afdeling/datum/vestiging)
    dagRijenSleutelRef.current = eigenSleutel;
    setDailyTasks(rijen);
    setLoading(false);
  };



  const fetchExtraTasks = async () => {
    const eigenSleutel = extraCacheKey;
    let query = supabase
      .from('foh_tasks')
      .select('*, foh_employees(*)')
      .eq('location', userLocation)
      .eq('archived', false)
      .is('phase', null);
    // Foodbar: keuken- en bediening-iPad hebben elk hun eigen periodieke/losse taken.
    if (userLocation === 'Midsland') query = query.or(midslandAfdelingFilter(midslandModus));
    const { data, error } = await query
      .order('due_date', { ascending: true })
      .order('priority', { ascending: true });
    
    if (error) {
      devError('Error fetching extra tasks:', error);
      return;
    }
    
    const rijen = (data || []) as FohTaskWithEmployee[];
    fohExtraCache.set(eigenSleutel, rijen);
    if (extraSleutelRef.current !== eigenSleutel) return; // achterhaald antwoord
    setExtraTasks(rijen);
  };

  const fetchEmployees = async () => {
    const { data, error } = await supabase
      .from('foh_employees')
      .select('*')
      .eq('location', userLocation)
      .eq('archived', false)
      .order('name', { ascending: true });
    
    if (error) {
      devError('Error fetching employees:', error);
      return;
    }
    
    fohEmployeesCache.set(userLocation || '', data || []);
    setEmployees(data || []);
  };

  const shouldResetTasks = (): boolean => {
    const location = userLocation || 'West';
    const lastReset = localStorage.getItem(`lastTaskReset_${location}`);
    const now = new Date();
    const amsterdamTime = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' }));
    
    if (!lastReset) return true;
    
    const lastResetDate = new Date(lastReset);
    const lastResetAmsterdam = new Date(lastResetDate.toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' }));
    
    const currentHour = amsterdamTime.getHours();
    const lastResetDay = lastResetAmsterdam.toDateString();
    const currentDay = amsterdamTime.toDateString();
    
    if (currentDay !== lastResetDay && currentHour >= 4) {
      return true;
    }
    
    if (currentHour < 4) {
      const yesterday = new Date(amsterdamTime);
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastResetDay === yesterday.toDateString()) {
        return false;
      }
    }
    
    return false;
  };

  const performClientSideReset = async () => {
    const location = userLocation || 'West';
    try {
      devLog(`[${location}] Performing client-side task reset...`);
      
      const todayDate = getAmsterdamDateString();
      
      const { error: archiveError } = await supabase
        .from('foh_tasks')
        .update({ archived: true })
        .eq('location', location)
        .lt('due_date', todayDate)
        .eq('archived', false)
        .not('phase', 'is', null);
      
      if (archiveError) {
        devError('Error archiving old tasks:', archiveError);
        return;
      }
      
      await generateDailyTasks();
      
      localStorage.setItem(`lastTaskReset_${location}`, new Date().toISOString());
      devLog(`[${location}] Client-side reset completed`);
    } catch (error) {
      devError('Error in client-side reset:', error);
    }
  };

  useEffect(() => {
    let afgebroken = false;

    const initializeTasks = async () => {
      // Wacht tot de vestiging bekend is; anders wordt de dagvlag gezet
      // zonder dat er taken voor de juiste vestiging zijn aangemaakt.
      if (!userLocation) return;
      const vandaag = getAmsterdamDateString();
      const viewingToday = selectedDate === vandaag;

      // 1) Eerst tonen: bekende lijst meteen uit de cache, daarna stil verversen.
      const cacheKey = `${userLocation}|${selectedDate}${userLocation === 'West' ? '' : `|${activeDepartment}`}`;
      dagSleutelRef.current = cacheKey;
      const bekend = fohTakenCache.get(cacheKey);
      dagRijenSleutelRef.current = cacheKey;
      if (bekend) {
        setDailyTasks(bekend);
        setLoading(false);
      } else {
        // Nooit rijen van een andere afdeling/datum laten staan.
        setDailyTasks([]);
        setLoading(true);
      }

      // Periodieke taken van de andere afdeling nooit laten staan na een wissel.
      setExtraTasks(fohExtraCache.get(extraCacheKey) ?? []);

      await fetchDailyTasks();
      if (afgebroken) return;

      if (viewingToday) {
        fetchExtraTasks();
        fetchEmployees();

        // 2) Vangnet op de achtergrond: reset + generatie draaien maximaal één
        //    keer per apparaat per dag. De nachtelijke automatische aanmaak
        //    blijft leidend.
        const guardKey = `fohGeneratieGedaan_${userLocation}`;
        if (localStorage.getItem(guardKey) !== vandaag) {
          void (async () => {
            try {
              if (shouldResetTasks()) {
                await performClientSideReset();
              }
              await generateDailyTasks();
              localStorage.setItem(guardKey, vandaag);
              if (!afgebroken) await fetchDailyTasks();
            } catch (error) {
              devError('Achtergrond-generatie takenlijst mislukt:', error);
            }
          })();
        }
      }
    };

    initializeTasks();
    return () => {
      afgebroken = true;
    };
    // Bewust zonder effectiveDept: wisselen tussen Bediening en Keuken is
    // alleen een weergavekeuze, de gegevens zijn al geladen (West).
    // Foodbar laadt per iPad-afdeling, dus daar wel opnieuw laden.
  }, [userLocation, selectedDate, midslandModus]);

  // Optimistische wijzigingen (vinkjes, slepen) ook in de cache bijwerken,
  // zodat terugkeren naar het scherm de actuele stand toont.
  useEffect(() => {
    if (loading) return;
    const sleutel = `${userLocation}|${selectedDate}${userLocation === 'West' ? '' : `|${activeDepartment}`}`;
    if (dagRijenSleutelRef.current !== sleutel) return; // rijen horen bij een andere sleutel
    fohTakenCache.set(sleutel, dailyTasks);
  }, [dailyTasks, userLocation, selectedDate, loading]);

  // Terug uit de achtergrond (iPad-beginscherm): lijst opnieuw ophalen, zodat
  // vinkjes van de andere tablet niet gemist worden. Max één keer per 15 sec.
  useEffect(() => {
    let laatste = 0;
    const opWakker = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - laatste < 15_000) return;
      laatste = Date.now();
      void fetchDailyTasks();
      if (selectedDate === getAmsterdamDateString()) void fetchExtraTasks();
    };
    document.addEventListener('visibilitychange', opWakker);
    window.addEventListener('online', opWakker);
    return () => {
      document.removeEventListener('visibilitychange', opWakker);
      window.removeEventListener('online', opWakker);
    };
  }, [userLocation, selectedDate, effectiveDept]);


  
  // Auto phase-switching disabled to maintain task order consistency

  // ===== TASK ACTIONS =====
  const toggleTask = async (id: string, currentCompleted: boolean) => {
    if (isReadOnly) return; // verleden is alleen-lezen
    const now = new Date().toISOString();
    const nextCompleted = !currentCompleted;

    // Optimistic update — vinkje reageert direct, geen DB-roundtrip wachttijd op iPad.
    const patch = (t: FohTaskWithEmployee) =>
      t.id === id
        ? { ...t, completed: nextCompleted, completed_at: nextCompleted ? now : null }
        : t;
    setDailyTasks(prev => prev.map(patch));
    setExtraTasks(prev => prev.map(patch));

    const { error } = await supabase
      .from('foh_tasks')
      .update({
        completed: nextCompleted,
        completed_at: nextCompleted ? now : null,
      })
      .eq('id', id);

    if (error) {
      // Rollback
      const revert = (t: FohTaskWithEmployee) =>
        t.id === id
          ? { ...t, completed: currentCompleted, completed_at: currentCompleted ? t.completed_at : null }
          : t;
      setDailyTasks(prev => prev.map(revert));
      setExtraTasks(prev => prev.map(revert));
      toast.error(tf('Kon taak niet bijwerken'));
      devError(error);
      return;
    }

    // Achtergrond-refetch zodat andere devices/realtime bijblijven — UI reageert al.
    void fetchDailyTasks();
    void fetchExtraTasks();
  };


  const filteredEmployees = employees.filter(e => 
    e.name.toLowerCase().includes(employeeInput.toLowerCase())
  );
  
  const exactMatch = employees.find(e => 
    e.name.toLowerCase() === employeeInput.toLowerCase()
  );
  
  const shouldShowAddNew = employeeInput.trim().length > 0 && !exactMatch;
  
  const createEmployeeInline = async (name: string) => {
    const { data, error } = await supabase
      .from('foh_employees')
      .insert({ name, location: userLocation })
      .select()
      .single();
    
    if (error) {
      toast.error(tf('Kon medewerker niet aanmaken'));
      devError(error);
      return null;
    }
    
    toast.success(tf('{{x}} toegevoegd!', { x: name }));
    await fetchEmployees();
    return data;
  };
  
  const handleEmployeeSelect = (employeeId: string) => {
    setNewTask({ ...newTask, assigned_employee_id: employeeId });
    setEmployeeOpen(false);
  };
  
  const handleAddNewEmployee = async () => {
    const newEmployee = await createEmployeeInline(employeeInput.trim());
    if (newEmployee) {
      setNewTask({ ...newTask, assigned_employee_id: newEmployee.id });
      setEmployeeOpen(false);
    }
  };

  const canSwitchToPhase = (targetPhase: PhaseType): boolean => {
    return true;
  };

  const createTask = async () => {
    const trimmedTitle = newTask.title.trim();
    if (!trimmedTitle) {
      toast.error(tf('Titel is verplicht'));
      return;
    }
    if (trimmedTitle.length > 200) {
      toast.error(tf('Titel mag maximaal 200 tekens zijn'));
      return;
    }

    const { error } = await supabase
      .from('foh_tasks')
      .insert({
        title: trimmedTitle,
        due_date: newTask.due_date,
        priority: newTask.priority,
        assigned_employee_id: newTask.assigned_employee_id,
        template_id: null,
        location: userLocation,
        category: newTask.category,
        phase: null,
        completed: false,
        archived: false,
        estimated_minutes: newTask.estimated_minutes,
        department: userLocation === 'West' ? newTask.department : activeDepartment,
      });

    if (error) {
      toast.error(tf('Kon taak niet aanmaken'));
      devError(error);
      return;
    }

    toast.success(tf('Taak aangemaakt!'));
    setDialogOpen(false);
    setNewTask({
      title: '',
      due_date: new Date().toISOString().split('T')[0],
      priority: 2,
      assigned_employee_id: null,
      category: 'Algemeen',
      estimated_minutes: null,
      department: 'voorkant',
    });
    setEmployeeInput('');
    fetchExtraTasks();
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase
      .from('foh_tasks')
      .update({ archived: true })
      .eq('id', taskId);

    if (error) {
      devError('Error deleting task:', error);
      toast.error(tf('Fout bij verwijderen taak'));
      return;
    }

    toast.success(tf('Taak verwijderd'));
    setSwipedTaskId(null);
    fetchExtraTasks();
  };

  // ===== DRAG AND DROP =====
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over || active.id === over.id) {
      return;
    }
    
    setEditedTasks((tasks) => {
      const oldIndex = tasks.findIndex((t) => t.id === active.id);
      const newIndex = tasks.findIndex((t) => t.id === over.id);
      
      if (oldIndex === -1 || newIndex === -1) return tasks;
      
      const newTasks = [...tasks];
      const [movedTask] = newTasks.splice(oldIndex, 1);
      newTasks.splice(newIndex, 0, movedTask);
      
      return newTasks.map((task, idx) => ({
        ...task,
        sort_order: (idx + 1) * 10,
      }));
    });
  };

  const handleTemplateDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over || active.id === over.id) {
      return;
    }
    
    setEditingTemplate((tasks) => {
      const oldIndex = tasks.findIndex((t) => t.id === active.id);
      const newIndex = tasks.findIndex((t) => t.id === over.id);
      
      if (oldIndex === -1 || newIndex === -1) return tasks;
      
      const newTasks = [...tasks];
      const [movedTask] = newTasks.splice(oldIndex, 1);
      newTasks.splice(newIndex, 0, movedTask);
      
      return newTasks.map((task, idx) => ({
        ...task,
        sort_order: (idx + 1) * 10,
      }));
    });
  };

  // ===== TAB 1: EDIT CURRENT TASKS =====
  const handleSaveCurrentTasks = async () => {
    try {
      const originelen = new Map(dailyTasks.map(t => [t.id, t] as const));
      for (const task of editedTasks) {
        if (deletedTaskIds.includes(task.id)) continue;
        
        const { error } = await supabase
          .from('foh_tasks')
          .update({
            title: task.title,
            title_en: task.title_en,
            ...vervallenSpaanseVelden(userLocation, task.department, originelen.get(task.id), task),
            sort_order: task.sort_order,
            category: task.category,
            description: task.description,
            description_en: task.description_en,
            foto_url: task.foto_url,
          })
          .eq('id', task.id);
        
        if (error) {
          devError('Error updating task:', error);
          toast.error('Fout bij opslaan');
          return;
        }
      }
      
      if (deletedTaskIds.length > 0) {
        const { error } = await supabase
          .from('foh_tasks')
          .update({ archived: true })
          .in('id', deletedTaskIds);
        
        if (error) {
          devError('Error deleting tasks:', error);
          toast.error('Fout bij verwijderen taken');
          return;
        }
      }
      
      if (newTasks.length > 0) {
        const maxSortOrder = Math.max(...editedTasks.map(t => t.sort_order || 0), 0);
        const tasksToInsert = newTasks.map((task, idx) => ({
          location: userLocation,
          phase: activePhase,
          title: task.title,
          category: task.category,
          due_date: getAmsterdamDateString(),
          priority: 2,
          sort_order: maxSortOrder + (idx + 1) * 10,
          completed: false,
          archived: false,
          department: effectiveDept,
        }));
        
        const { error } = await supabase
          .from('foh_tasks')
          .insert(tasksToInsert);
        
        if (error) {
          devError('Error inserting new tasks:', error);
          toast.error('Fout bij toevoegen taken');
          return;
        }
      }

      // West: registreer nieuwe categorieën in foh_category_order
      if (userLocation === 'West' || userLocation === 'Midsland') {
        const cats = new Set<string>();
        for (const t of editedTasks) {
          if (deletedTaskIds.includes(t.id)) continue;
          if (t.category) cats.add(t.category);
        }
        for (const t of newTasks) {
          if (t.category) cats.add(t.category);
        }
        for (const c of cats) {
          await ensureCategoryOrderRow(userLocation, effectiveDept, activePhase, c);
        }
        queryClient.invalidateQueries({ queryKey: ['foh-category-order'] });
        queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
      }

      await fetchDailyTasks();
      setIsEditMode(false);
      setEditedTasks([]);
      setDeletedTaskIds([]);
      setNewTasks([]);
      setNewTaskInput('');
      toast.success('Wijzigingen opgeslagen');
    } catch (error) {
      devError('Error saving changes:', error);
      toast.error('Fout bij opslaan');
    }
  };

  const handleSaveAsTemplate = async () => {
    try {
      const currentPhaseTasks = getCurrentTasks().filter(t => !t.archived);
      
      if (currentPhaseTasks.length === 0) {
        toast.error('Geen taken om op te slaan als template');
        return;
      }
      
      // Get the current active template name
      const { data: activeTemplates } = await supabase
        .from('foh_daily_templates')
        .select('template_name')
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .eq('is_active', true)
        .limit(1);
      
      const currentTemplateName = activeTemplates?.[0]?.template_name || `Standaard ${activePhase === 'open' ? 'Openlijst' : activePhase === 'tussen' ? 'Tussenlijst' : activePhase === 'borrel' ? 'Borrel lijst' : 'Sluitlijst'}`;
      
      // STAP 1: deactiveer ALLE andere lijsten voor deze (location, phase, department)
      const { error: deactivateOthersError } = await supabase
        .from('foh_daily_templates')
        .update({ is_active: false })
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .neq('template_name', currentTemplateName);
      
      if (deactivateOthersError) {
        devError('Error deactivating other templates:', deactivateOthersError);
        toast.error('Fout bij voorbereiden template');
        return;
      }
      
      // STAP 2: verwijder de oude rijen van deze template-naam (we vervangen ze)
      const { error: deleteError } = await supabase
        .from('foh_daily_templates')
        .delete()
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .eq('template_name', currentTemplateName)
        .eq('repeat_type', 'daily');
      
      if (deleteError) {
        devError('Error deleting old templates:', deleteError);
        toast.error('Fout bij verwijderen oude template');
        return;
      }
      
      const templatesToInsert = currentPhaseTasks.map(task => ({
        location: task.location,
        phase: task.phase,
        title: task.title,
        title_en: task.title_en,
        category: task.category,
        priority: task.priority,
        estimated_minutes: task.estimated_minutes,
        sort_order: task.sort_order,
        description: task.description,
        description_en: task.description_en,
        foto_url: task.foto_url,
        repeat_type: 'daily',
        template_name: currentTemplateName,
        title_es: (task as any).title_es ?? null,
        description_es: (task as any).description_es ?? null,
        kop: (task as any).kop ?? null,
        kop_en: (task as any).kop_en ?? null,
        kop_es: (task as any).kop_es ?? null,
        kant: (task as any).kant ?? null,
        markering: (task as any).markering ?? null,
        bron_sleutel: (task as any).bron_sleutel ?? null,
        ouder_sleutel: (task as any).ouder_sleutel ?? null,
        is_active: true,
        department: effectiveDept,
      }));
      
      const { error: insertError } = await supabase
        .from('foh_daily_templates')
        .insert(templatesToInsert);
      
      if (insertError) {
        devError('Error inserting templates:', insertError);
        toast.error('Fout bij opslaan template');
        return;
      }
      
      toast.success(`Template "${currentTemplateName}" bijgewerkt`);
      queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
      queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
    } catch (error) {
      devError('Error saving template:', error);
      toast.error('Fout bij opslaan template');
    }
  };

  // ===== TAB 2: TEMPLATE MANAGEMENT =====
  const handleMakeTemplateActive = async (templateName: string) => {
    try {
      const todayDate = getAmsterdamDateString();

      // STAP 1: deactiveer alle andere lijsten voor deze (location, phase, department)
      const { error: deactivateError } = await supabase
        .from('foh_daily_templates')
        .update({ is_active: false })
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .neq('template_name', templateName);
      
      if (deactivateError) throw deactivateError;
      
      // STAP 2: activeer de gekozen lijst
      const { error: activateError } = await supabase
        .from('foh_daily_templates')
        .update({ is_active: true })
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .eq('template_name', templateName);
      
      if (activateError) throw activateError;
      
      // STAP 3: verwijder vandaag's onvoltooide TEMPLATE-taken die bij nu-inactieve templates horen
      const { data: inactiveTemplates } = await supabase
        .from('foh_daily_templates')
        .select('id')
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .eq('is_active', false);
      
      const inactiveIds = (inactiveTemplates || []).map(t => t.id);
      if (inactiveIds.length > 0) {
        const { error: deleteOrphansError } = await supabase
          .from('foh_tasks')
          .delete()
          .eq('due_date', todayDate)
          .eq('archived', false)
          .eq('completed', false)
          .in('template_id', inactiveIds);
        
        if (deleteOrphansError) {
          devError('Error removing orphan tasks:', deleteOrphansError);
        }
      }
      
      // STAP 4: genereer ontbrekende taken voor vandaag uit de nieuwe actieve lijst
      await generateDailyTasks();
      await fetchDailyTasks();
      
      toast.success(`Lijst "${templateName}" is nu actief en zichtbaar`);
      queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
      queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['foh-tasks'] });
    } catch (error) {
      devError('Error activating template:', error);
      toast.error('Fout bij activeren template');
    }
  };



  const handleCreateNewTemplate = async () => {
    if (!newTemplateName.trim()) {
      toast.error('Template naam is verplicht');
      return;
    }
    
    try {
      // Check if name already exists
      const { data: existing } = await supabase
        .from('foh_daily_templates')
        .select('id')
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .eq('template_name', newTemplateName.trim())
        .limit(1);
      
      if (existing && existing.length > 0) {
        toast.error('Template naam bestaat al');
        return;
      }
      
      // Create from current daily tasks
      const currentPhaseTasks = getCurrentTasks().filter(t => !t.archived);
      
      if (currentPhaseTasks.length === 0) {
        // Create empty template
        const { error } = await supabase
          .from('foh_daily_templates')
          .insert({
            location: userLocation,
            phase: activePhase,
            title: 'Nieuwe taak',
            category: 'Algemeen',
            priority: 2,
            repeat_type: 'daily',
            template_name: newTemplateName.trim(),
            is_active: false,
            sort_order: 10,
            department: effectiveDept,
          });
        
        if (error) throw error;
      } else {
        // Copy current tasks
        const templatesToInsert = currentPhaseTasks.map(task => ({
          location: task.location,
          phase: task.phase,
          title: task.title,
          title_en: task.title_en,
          ...(isFoodbar ? { title_es: task.title_es, description_es: task.description_es } : {}),
          category: task.category,
          priority: task.priority,
          estimated_minutes: task.estimated_minutes,
          sort_order: task.sort_order,
          description: task.description,
          description_en: task.description_en,
          foto_url: task.foto_url,
          repeat_type: 'daily',
          template_name: newTemplateName.trim(),
          is_active: false,
          department: effectiveDept,
        }));
        
        const { error } = await supabase
          .from('foh_daily_templates')
          .insert(templatesToInsert);
        
        if (error) throw error;
      }
      
      toast.success(`Template "${newTemplateName.trim()}" aangemaakt`);
      setNewTemplateDialogOpen(false);
      setNewTemplateName('');
      queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
      queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
    } catch (error) {
      devError('Error creating template:', error);
      toast.error('Fout bij aanmaken template');
    }
  };

  const handleDeleteTemplate = async (templateName: string) => {
    // Check if it's the active template
    const template = groupedTemplates?.[templateName];
    if (template?.isActive) {
      toast.error('Kan actieve template niet verwijderen');
      return;
    }
    
    try {
      const { error } = await supabase
        .from('foh_daily_templates')
        .delete()
        .eq('location', userLocation)
        .eq('phase', activePhase)
        .eq('department', effectiveDept)
        .eq('template_name', templateName);
      
      if (error) throw error;
      
      toast.success(`Template "${templateName}" verwijderd`);
      queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
      queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
      setSelectedTemplateName('');
    } catch (error) {
      devError('Error deleting template:', error);
      toast.error('Fout bij verwijderen template');
    }
  };

  const handleOpenTemplateEditor = (templateName: string) => {
    const template = groupedTemplates?.[templateName];
    if (template) {
      setEditingTemplate(template.tasks);
      setEditingTemplateName(templateName);
      setDeletedTemplateTaskIds([]);
      setTemplateEditorOpen(true);
    }
  };

  const handleAddTemplateTask = () => {
    if (!newTemplateTaskInput.trim()) {
      toast.error('Vul een taaknaam in');
      return;
    }
    
    const maxSortOrder = Math.max(...editingTemplate.map(t => t.sort_order || 0), 0);
    const tempId = `temp-${Date.now()}`;
    
    const newTask = {
      id: tempId,
      title: newTemplateTaskInput,
      title_en: null,
      category: newTemplateTaskCategory,
      sort_order: maxSortOrder + 10,
      estimated_minutes: null,
      description: null,
      description_en: null,
      foto_url: null,
      phase: editingTemplate[0]?.phase || activePhase,
      location: editingTemplate[0]?.location || userLocation,
      priority: 2,
      repeat_type: 'daily',
      template_name: editingTemplateName,
      is_active: editingTemplate[0]?.is_active ?? false,
      department: (editingTemplate[0] as any)?.department ?? effectiveDept,

      isNew: true,
    };
    
    setEditingTemplate(prev => [...prev, newTask]);
    setNewTemplateTaskInput('');
    toast.success('Taak toegevoegd');
  };

  const handleSaveTemplateEdits = async () => {
    try {
      // NL-datum vandaag (YYYY-MM-DD)
      const todayNL = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Amsterdam',
        year: 'numeric', month: '2-digit', day: '2-digit',
      }).format(new Date());

      // Update existing template tasks
      for (const task of editingTemplate) {
        if (deletedTemplateTaskIds.includes(task.id)) continue;
        if (task.isNew) continue; // Skip new tasks in this loop
        const origineel = groupedTemplates?.[editingTemplateName]?.tasks.find((t: { id: string }) => t.id === task.id);
        const vervallen = vervallenSpaanseVelden(userLocation, task.department, origineel, task);
        
        const { error } = await supabase
          .from('foh_daily_templates')
          .update({
            title: task.title,
            title_en: task.title_en,
            ...vervallen,
            sort_order: task.sort_order,
            category: task.category,
            description: task.description,
            description_en: task.description_en,
            foto_url: task.foto_url,
            estimated_minutes: task.estimated_minutes,
          })
          .eq('id', task.id);
        
        if (error) {
          devError('Error updating template task:', error);
          toast.error('Fout bij opslaan');
          return;
        }

        // Sync direct naar de actieve taak van vandaag, zodat de lijst meteen klopt.
        // Ook afgevinkte taken krijgen alleen tekst/categorie/volgorde updates; de check-status blijft staan.
        const { error: syncError } = await supabase
          .from('foh_tasks')
          .update({
            title: task.title,
            title_en: task.title_en,
            ...vervallen,
            sort_order: task.sort_order,
            category: task.category,
            description: task.description,
            description_en: task.description_en,
            foto_url: task.foto_url,
            estimated_minutes: task.estimated_minutes,
          })
          .eq('template_id', task.id)
          .eq('location', task.location || userLocation)
          .eq('phase', task.phase || activePhase)
          .eq('department', task.department ?? effectiveDept)
          .eq('due_date', todayNL)
          .eq('archived', false);

        if (syncError) {
          devError('Error syncing task to today:', syncError);
        }
      }
      
      // Insert new template tasks
      const newTasks = editingTemplate.filter(t => t.isNew);
      for (const task of newTasks) {
        const { data: inserted, error } = await supabase
          .from('foh_daily_templates')
          .insert({
            location: task.location,
            phase: task.phase,
            title: task.title,
            title_en: task.title_en,
            priority: task.priority,
            category: task.category,
            repeat_type: task.repeat_type,
            template_name: task.template_name,
            is_active: task.is_active,
            estimated_minutes: task.estimated_minutes,
            sort_order: task.sort_order,
            description: task.description,
            description_en: task.description_en,
            foto_url: task.foto_url,
            department: task.department ?? effectiveDept,
          })
          .select('id, is_active')
          .single();
        
        if (error) {
          devError('Error inserting new template task:', error);
          toast.error('Fout bij toevoegen nieuwe taak');
          return;
        }

        // Direct ook taak voor vandaag aanmaken (alleen als template actief is)
        if (inserted && task.is_active) {
          const { error: insertTaskError } = await supabase
            .from('foh_tasks')
            .insert({
              location: task.location,
              phase: task.phase,
              title: task.title,
              title_en: task.title_en,
              priority: task.priority,
              category: task.category,
              template_id: inserted.id,
              estimated_minutes: task.estimated_minutes,
              sort_order: task.sort_order,
              description: task.description,
              description_en: task.description_en,
              foto_url: task.foto_url,
              department: task.department ?? effectiveDept,
              due_date: todayNL,
            });
          if (insertTaskError) {
            devError('Error inserting task for today:', insertTaskError);
          }
        }
      }
      
      // Delete removed tasks
      if (deletedTemplateTaskIds.length > 0) {
        // Vandaag ook direct uit de zichtbare lijst halen; historie blijft via gisteren/archief bewaard.
        const { error: archiveError } = await supabase
          .from('foh_tasks')
          .update({ archived: true })
          .in('template_id', deletedTemplateTaskIds)
          .eq('due_date', todayNL)
          .eq('archived', false);

        if (archiveError) {
          devError('Error archiving tasks for today:', archiveError);
        }

        const { error } = await supabase
          .from('foh_daily_templates')
          .delete()
          .in('id', deletedTemplateTaskIds);
        
        if (error) {
          devError('Error deleting template tasks:', error);
          toast.error('Fout bij verwijderen taken');
          return;
        }
      }


      // Zorg dat alle gebruikte categorieën een volgorde-rij hebben (West).
      const loc = (editingTemplate[0]?.location || userLocation) as string;
      if (loc === 'West') {
        const seen = new Set<string>();
        for (const t of editingTemplate) {
          if (deletedTemplateTaskIds.includes(t.id)) continue;
          const dept = ((t as any).department || effectiveDept) as Department;
          const phase = ((t as any).phase || activePhase) as string;
          const cat = (t.category || '').trim();
          const key = `${dept}::${phase}::${cat}`;
          if (!cat || seen.has(key)) continue;
          seen.add(key);
          await ensureCategoryOrderRow(loc, dept, phase, cat);
        }
      }

      toast.success('Template opgeslagen');
      setTemplateEditorOpen(false);
      setNewTemplateTaskInput('');
      setNewTemplateTaskCategory('Algemeen');
      await fetchDailyTasks();
      queryClient.invalidateQueries({ queryKey: ['foh-templates'] });
      queryClient.invalidateQueries({ queryKey: ['foh-west-subcategories'] });
      queryClient.invalidateQueries({ queryKey: ['foh-category-order'] });
      queryClient.invalidateQueries({ queryKey: ['foh-daily-tasks'] });
    } catch (error) {
      devError('Error saving template edits:', error);
      toast.error('Fout bij opslaan');
    }
  };

  // ===== SWIPE HANDLERS =====
  const handleTouchStart = (e: React.TouchEvent) => {
    if (isReadOnly) return; // verleden is alleen-lezen
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent, taskId: string) => {
    if (isReadOnly) return;
    setTouchEnd(e.targetTouches[0].clientX);
    const diff = touchStart - e.targetTouches[0].clientX;

    
    if (Math.abs(diff) > 10) {
      e.preventDefault();
    }
    
    setSwipeOffset(Math.min(Math.max(diff, 0), 80));
    
    if (diff > 30) {
      setSwipedTaskId(taskId);
    } else if (diff < -10) {
      setSwipedTaskId(null);
      setSwipeOffset(0);
    }
  };

  const handleTouchEnd = () => {
    setTouchStart(0);
    setTouchEnd(0);
    if (!swipedTaskId) {
      setSwipeOffset(0);
    }
  };

  // ===== PROCESS TASKS FOR DISPLAY =====
  const sortedExtraTasks = sortExtraTasks(extraTasks);
  
  const groupedDailyTasks = (() => {
    const grouped = groupTasksByPhase(dailyTasks);
    (Object.keys(grouped) as PhaseType[]).forEach(phase => {
      grouped[phase] = sortTasksInPhase(grouped[phase]);
    });
    return grouped;
  })();

  const getCurrentTasks = () => {
    if (keukenScope || mainCategory === 'dagelijks') {
      return groupedDailyTasks[keukenScope && activePhase === 'borrel' ? 'open' : activePhase];
    } else {
      return sortedExtraTasks;
    }
  };

  const getCurrentSectionStats = () => {
    let tasks: FohTaskWithEmployee[] = [];
    
    if (keukenScope || mainCategory === 'dagelijks') {
      tasks = groupedDailyTasks[keukenScope && activePhase === 'borrel' ? 'open' : activePhase];
    } else {
      tasks = sortedExtraTasks;
    }
    
    const completed = tasks.filter(t => t.completed).length;
    const total = tasks.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    const isComplete = percentage === 100;
    
    return { completed, total, percentage, isComplete };
  };

  const { completed: completedCount, total: totalCount, percentage: progressPercentage, isComplete } = getCurrentSectionStats();

  const getDailyListStats = (phase: PhaseType) => {
    const listTasks = groupedDailyTasks[phase];
    const completed = listTasks.filter(t => t.completed).length;
    const total = listTasks.length;
    return { completed, total };
  };

  // ===== RENDER =====
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <Loader2 style={{ width: '32px', height: '32px', color: 'hsl(var(--primary))' }} className="animate-spin" />
      </div>
    );
  }

  const currentTasks = isEditMode ? editedTasks : getCurrentTasks();
  const groupedCurrentTasks = groupTasksByCategory(currentTasks);

  return (
    <div className={isMobiel ? 'min-w-0 max-w-full [&_button]:min-h-11' : undefined} style={{ minHeight: '100vh', backgroundColor: 'hsl(var(--background))', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{
        backgroundColor: 'hsl(var(--card))',
        borderRadius: isMobiel ? '16px' : '20px',
        border: isMobiel ? 'none' : '1px solid hsl(var(--border))',
        padding: isMobiel ? '14px' : '24px',
        boxShadow: isMobiel ? 'none' : '0 1px 3px hsl(var(--foreground) / 0.06)',
        position: 'relative',
      }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: isMobiel ? '14px' : '20px' }}>

          {/* ===== DAY NAVIGATOR (compact) ===== */}
          {(() => {
            const today = getAmsterdamDateString();
            const dayNamesShort = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
            const monthsShort = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

            const sel = new Date(selectedDate + 'T12:00:00');
            const todayD = new Date(today + 'T12:00:00');
            const diffDays = Math.round((todayD.getTime() - sel.getTime()) / 86400000);
            const canPrev = diffDays < 7;
            const canNext = diffDays > 0;

            const shift = (delta: number) => {
              const d = new Date(sel);
              d.setDate(d.getDate() + delta);
              setSelectedDate(d.toISOString().split('T')[0]);
            };

            const dateLabel = foodbarKorteDatum(sel, foodbarTaal) ?? `${dayNamesShort[sel.getDay()]} ${sel.getDate()} ${monthsShort[sel.getMonth()]}`;
            const isToday = diffDays === 0;

            const arrowBtn = (enabled: boolean, onClick: () => void, glyph: string, label: string) => (
              <button
                onClick={onClick}
                disabled={!enabled}
                aria-label={label}
                style={{
                  width: '44px',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'transparent',
                  color: enabled ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '14px',
                  cursor: enabled ? 'pointer' : 'not-allowed',
                  opacity: enabled ? 1 : 0.35,
                  fontSize: '18px',
                  lineHeight: 1,
                  fontFamily: 'Inter, sans-serif',
                  transition: 'all 0.15s ease',
                }}
              >
                {glyph}
              </button>
            );

            return (
              <div className={isMobiel ? 'flex-wrap [&>div[role=group]]:!ml-auto' : undefined} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                minHeight: '44px',
              }}>
                {arrowBtn(canPrev, () => canPrev && shift(-1), '‹', tf('Vorige dag'))}

                <button
                  onClick={() => !isToday && setSelectedDate(today)}
                  disabled={isToday}
                  title={isToday ? '' : tx("Terug naar vandaag")}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: '44px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '0 8px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderRadius: '14px',
                    cursor: isToday ? 'default' : 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    fontSize: '14px',
                    color: isToday ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))',
                    fontWeight: isToday ? 600 : 500,
                  }}
                >
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {isToday ? `${tf('Vandaag')} · ${dateLabel}` : dateLabel}
                  </span>
                  {!isToday && (
                    <span style={{
                      padding: '2px 8px',
                      fontSize: '11px',
                      fontWeight: 500,
                      color: 'hsl(var(--muted-foreground))',
                      backgroundColor: 'hsl(var(--muted))',
                      borderRadius: '999px',
                      letterSpacing: '0.02em',
                    }}>
                      {tf('alleen lezen')}
                    </span>
                  )}
                </button>

                {arrowBtn(canNext, () => canNext && shift(1), '›', tf('Volgende dag'))}

                {/* Dezelfde taalkeuze als op het dashboard, geen tweede instelling voor de bediening. */}
                {mainCategory === 'dagelijks' && isFoodbar && midslandModus !== 'keuken' && <TaalKeuze compact />}
                {mainCategory === 'dagelijks' && !isFoodbar && (
                  <div
                    role="group"
                    aria-label={tx("Taal van de takenlijst")}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 44px)',
                      padding: '3px',
                      borderRadius: '12px',
                      border: '1px solid hsl(var(--border))',
                      backgroundColor: 'hsl(var(--muted))',
                      marginLeft: 'auto',
                      flexShrink: 0,
                    }}
                  >
                    {(['nl', 'en'] as const).map((language) => {
                      const active = listLanguage === language;
                      return (
                        <Button
                          key={language}
                          type="button"
                          variant="ghost"
                          aria-pressed={active}
                          onClick={() => setListLanguage(language)}
                          className="min-h-11 rounded-[10px] px-0 text-[13px] font-semibold uppercase"
                          style={{
                            backgroundColor: active ? 'hsl(var(--card))' : 'transparent',
                            color: active ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))',
                            boxShadow: active ? '0 1px 2px hsl(var(--foreground) / 0.08)' : 'none',
                          }}
                        >
                          {language}
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}


          {/* Single row with all buttons */}
          <div className={isMobiel ? '!flex flex-nowrap overflow-x-auto [&>button]:shrink-0 [&>button]:whitespace-nowrap [&>button]:!min-h-11' : undefined} style={{
            display: isMobiel ? 'grid' : 'flex',
            gridTemplateColumns: isMobiel ? 'repeat(2, minmax(0, 1fr))' : undefined,
            gap: '8px',
            alignItems: 'stretch',
          }}>

              
              {/* Dagelijks phase buttons */}
              {faseKeuzes.map((phase) => {
                const stats = getDailyListStats(phase);
                const isActive = mainCategory === 'dagelijks' && activePhase === phase;
                const labels: Record<PhaseType, string> = isFoodbar
                  ? { open: tf('Openen'), tussen: tf('Tussen'), borrel: tf('Borrel'), sluit: tf('Sluiten') }
                  : listLanguage === 'en'
                  ? { open: 'Open', tussen: 'Midday', borrel: 'Drinks', sluit: 'Close' }
                  : { open: 'Openen', tussen: 'Tussen', borrel: 'Borrel', sluit: 'Sluiten' };
                
                return (
                  <button
                    key={phase}
                onClick={() => {
                  setMainCategory('dagelijks');
                  setActivePhase(phase);
                  setIsPhaseManuallySelected(true);
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'hsl(var(--muted))';
                  }
                }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'hsl(var(--card))';
                      }
                    }}
                    style={{
                      flex: isMobiel ? undefined : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      fontSize: '15px',
                      fontWeight: 500,
                  padding: isMobiel ? '10px 8px' : '8px 12px',
                  minHeight: isMobiel ? '52px' : '36px',
                  backgroundColor: isActive ? 'hsl(var(--primary))' : 'hsl(var(--card))',
                  color: isActive ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))',
                  border: isActive ? 'none' : '1px solid hsl(var(--border))',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  opacity: 1,
                      transition: 'all 0.15s ease',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    <span>{labels[phase]}</span>
                    <span style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      padding: '1px 7px',
                      borderRadius: '999px',
                      backgroundColor: isActive ? 'hsl(var(--primary-foreground) / 0.25)' : 'hsl(var(--foreground) / 0.04)',
                      color: isActive ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
                      minWidth: '30px',
                    }}>
                      {stats.completed}/{stats.total}
                    </span>
                  </button>
                );
              })}
              
            {/* Visual separator — verborgen in read-only verleden */}
            {!keukenScope && !isReadOnly && !isMobiel && (
              <div style={{
                width: '1px',
                height: '20px',
                backgroundColor: 'hsl(var(--border))',
                margin: '0 8px',
              }} />
            )}

              {/* Periodiek button — verborgen in read-only verleden */}
              {!keukenScope && !isReadOnly && (() => {

                const completed = extraTasks.filter(t => t.completed).length;
                const total = extraTasks.length;
                const isActive = mainCategory === 'periodiek';
                
                return (
                  <button
                    onClick={() => {
                      setMainCategory('periodiek');
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'hsl(var(--muted))';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.backgroundColor = 'hsl(var(--card))';
                      }
                    }}
                    style={{
                      flex: isMobiel ? undefined : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      fontSize: '15px',
                      fontWeight: 500,
                    padding: isMobiel ? '10px 8px' : '8px 12px',
                    minHeight: isMobiel ? '52px' : '36px',
                    backgroundColor: isActive ? 'hsl(var(--primary))' : 'hsl(var(--card))',
                    color: isActive ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))',
                    border: isActive ? 'none' : '1px solid hsl(var(--border))',
                    borderRadius: '10px',
                    cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  >
                    <span>{tf('Periodiek')}</span>
                    <span style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      padding: '1px 7px',
                      borderRadius: '999px',
                      backgroundColor: isActive ? 'hsl(var(--primary-foreground) / 0.25)' : 'hsl(var(--foreground) / 0.04)',
                      color: isActive ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
                      minWidth: '30px',
                    }}>
                      {completed}/{total}
                    </span>
                  </button>
                );
              })()}

            </div>


            <hr style={{ border: 'none', borderTop: '1px solid hsl(var(--border))', margin: 0 }} />

            {/* Snelle ingang: op de telefoon direct de voorraadronde tellen (West). */}
            {userLocation === 'West' && isMobiel && !isReadOnly && (
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem('voorraadronde-start-open-West', '1');
                  } catch {
                    /* stille fallback */
                  }
                  setMainCategory('dagelijks');
                  setActivePhase('sluit');
                  setIsPhaseManuallySelected(true);
                  setVisibleTab('keuken');
                  window.setTimeout(() => {
                    window.dispatchEvent(new Event('voorraadronde-open'));
                  }, 250);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  width: '100%',
                  minHeight: '64px',
                  padding: '10px 12px',
                  borderRadius: '14px',
                  border: '1px solid hsl(var(--primary) / 0.3)',
                  backgroundColor: 'hsl(var(--primary) / 0.08)',
                  color: 'hsl(var(--primary))',
                  fontSize: '15px',
                  fontWeight: 600,
                  fontFamily: 'Inter, sans-serif',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <span style={{ width: 40, height: 40, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: 'hsl(var(--card))' }}>
                    <ClipboardList size={20} />
                  </span>
                  <span style={{ minWidth: 0, textAlign: 'left' }}>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>{tx("Bijvullen")}</span>
                    <span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>
                      {tx("Koelwerkbank en toppings")}
                    </span>
                  </span>
                </span>
                <ChevronRight size={20} style={{ flexShrink: 0 }} />
              </button>
            )}

            {/* West: compacte sectietabs Bediening / Keuken */}
            {userLocation === 'West' && mainCategory === 'dagelijks' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{
                  display: 'flex',
                  flexDirection: isMobiel ? 'column' : 'row',
                  alignItems: isMobiel ? 'stretch' : 'center',
                  gap: '6px',
                }}>
                  <div style={{
                    flex: 1,
                    display: 'flex',
                    backgroundColor: 'hsl(var(--muted))',
                    borderRadius: '10px',
                    padding: '3px',
                    gap: '3px',
                  }} className={isMobiel ? 'min-w-0 overflow-x-auto [&>button]:shrink-0 [&>button]:whitespace-nowrap' : undefined}>
                    {([
                      { key: 'bediening', label: 'Bediening' },
                      { key: 'keuken', label: 'Keuken' },
                    ] as { key: VisibleTab; label: string }[]).map(({ key, label }) => {
                      // Teller per tab: eigen taken + Samen-taken (die in beide lijsten staan).
                      const sectieTaken = currentTasks.filter((t: any) => {
                        const sectie = westSectionOf(t.department);
                        return sectie === key || sectie === 'samen';
                      });
                      const klaar = sectieTaken.filter((t: any) => t.completed).length;
                      const isActive = visibleTab === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setVisibleTab(key)}
                          style={{
                            flex: 1,
                            minHeight: '44px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            padding: '6px 8px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: isActive ? 'hsl(var(--card))' : 'transparent',
                            color: isActive ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                            fontSize: '15px',
                            fontWeight: isActive ? 600 : 500,
                            fontFamily: 'Inter, sans-serif',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            boxShadow: isActive ? '0 1px 2px hsl(var(--foreground) / 0.06)' : 'none',
                          }}
                        >
                          <span>{label}</span>
                          <span style={{
                            fontSize: '13px',
                            fontWeight: 600,
                            padding: '1px 6px',
                            borderRadius: '999px',
                            backgroundColor: isActive ? 'hsl(var(--primary) / 0.12)' : 'hsl(var(--foreground) / 0.05)',
                            color: isActive ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))',
                            minWidth: '30px',
                          }}>
                            {klaar}/{sectieTaken.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Compacte actieknoppen rechts van de tabs */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isMobiel ? 'flex-end' : 'flex-start',
                    gap: '6px',
                    flexShrink: 0,
                  }}>
                    {isMobiel && !isReadOnly && (
                      <RijMenu naam="Taken" acties={[
                        { label: 'Standaardsectie van deze iPad instellen', onClick: () => setDeviceModeDialogOpen(true) },
                        { label: 'Takenbeheer openen', onClick: () => setPasswordDialogOpen(true) },
                      ]} />
                    )}
                    {/* West: lokale standaardsectie is bewust los van het afgeschermde takenbeheer. */}
                    {!isReadOnly && (
                      <button
                        type="button"
                        aria-label={tx("Standaardsectie van deze iPad instellen")}
                        className={isMobiel ? '!hidden' : undefined}
                        onClick={() => setDeviceModeDialogOpen(true)}
                        style={{
                          width: '44px',
                          height: '44px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '10px',
                          border: '1px solid hsl(var(--border))',
                          backgroundColor: 'hsl(var(--muted))',
                          color: 'hsl(var(--foreground))',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'hsl(var(--muted) / 0.7)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'hsl(var(--muted))';
                        }}
                      >
                        <Settings size={16} aria-hidden="true" />
                      </button>
                    )}

                    {/* Admin Button — verborgen in read-only verleden */}
                    {!isReadOnly && (
                      <button
                        onClick={() => setPasswordDialogOpen(true)}
                        aria-label={tx("Takenbeheer openen")}
                        className={isMobiel ? '!hidden' : undefined}
                        style={{
                          width: '44px',
                          height: '44px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '10px',
                          border: '1px solid hsl(var(--border))',
                          backgroundColor: 'hsl(var(--muted))',
                          color: 'hsl(var(--primary))',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'hsl(var(--muted) / 0.7)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'hsl(var(--muted))';
                        }}
                      >
                        <Shield size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Dunne voortgangsbalk + status op één regel */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}>
                  <div style={{
                    flex: 1,
                    height: '4px',
                    backgroundColor: 'hsl(var(--card))',
                    borderRadius: '2px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${progressPercentage}%`,
                      backgroundColor: 'hsl(var(--primary))',
                      transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    }} />
                  </div>
                  <span style={{
                    fontSize: '11px',
                    color: 'hsl(var(--muted-foreground))',
                    fontFamily: 'Inter, sans-serif',
                    whiteSpace: 'nowrap',
                  }}>
                    {completedCount}/{totalCount} {tx("klaar")}
                  </span>
                </div>
              </div>
            )}

            {/* Niet-West of West periodiek: bestaande full-width progress bar + admin + nieuwe taak */}
            {(userLocation !== 'West' || mainCategory === 'periodiek') && (
              <div className={isMobiel ? 'min-w-0 !gap-2' : undefined} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    height: '8px',
                    backgroundColor: 'hsl(var(--card))',
                    borderRadius: '4px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${progressPercentage}%`,
                      backgroundColor: 'hsl(var(--primary))',
                      transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    }} />
                  </div>
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  flexShrink: 0,
                }} className={isMobiel ? '!gap-2' : undefined}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '15px', color: 'hsl(var(--muted-foreground))', fontFamily: 'Inter, sans-serif' }}>
                      {completedCount}/{totalCount}
                    </span>
                    <span style={{
                      fontWeight: 600,
                      color: isComplete ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                      fontSize: '17px',
                      fontFamily: 'Inter, sans-serif',
                    }}>
                      {progressPercentage}%
                    </span>
                  </div>

                  {!isReadOnly && (
                    <button
                      className={isMobiel ? '!hidden' : undefined}
                      onClick={() => setPasswordDialogOpen(true)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '12px 20px',
                        backgroundColor: 'hsl(var(--card))',
                        color: 'hsl(var(--primary))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '20px',
                        fontSize: '15px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        fontFamily: 'Inter, sans-serif',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'hsl(var(--muted))';
                        e.currentTarget.style.borderColor = 'hsl(var(--border))';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'hsl(var(--card))';
                        e.currentTarget.style.borderColor = 'hsl(var(--border))';
                      }}
                    >
                      <Settings size={18} />
                      {tf('Admin')}
                    </button>
                  )}
                  {!isReadOnly && (
                    <Button
                      type="button"
                      variant="outline"
                      size="touch"
                      className={isMobiel ? '!hidden' : undefined}
                      onClick={() => setMidslandCodeOpen(true)}
                      aria-label={tf('Takenlijst van deze iPad instellen')}
                    >
                      {tf(midslandModus === 'keuken' ? 'Keuken' : 'Bediening')}
                    </Button>
                  )}
                  {isMobiel && !isReadOnly && (
                    <RijMenu naam={tf('Taken')} acties={[
                      { label: tf('Admin'), onClick: () => setPasswordDialogOpen(true) },
                      { label: tf('Deze iPad: {{x}}', { x: tf(midslandModus === 'keuken' ? 'Keuken' : 'Bediening') }), onClick: () => setMidslandCodeOpen(true) },
                    ]} />
                  )}

                {/* New Task Button - only for periodiek (verleden heeft geen periodiek) */}
                {!isReadOnly && mainCategory === 'periodiek' && (

                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                      <button
                        style={{
                          width: '48px',
                          height: '48px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'hsl(var(--primary))',
                          color: 'hsl(var(--primary-foreground))',
                          border: '1px solid hsl(var(--primary-foreground) / 0.2)',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          boxShadow: '0 1px 3px hsl(var(--foreground) / 0.1)',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'hsl(var(--primary-hover))';
                          e.currentTarget.style.boxShadow = '0 2px 4px hsl(var(--foreground) / 0.15)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'hsl(var(--primary))';
                          e.currentTarget.style.boxShadow = '0 1px 3px hsl(var(--foreground) / 0.1)';
                        }}
                        onMouseDown={(e) => {
                          e.currentTarget.style.transform = 'scale(0.95)';
                        }}
                        onMouseUp={(e) => {
                          e.currentTarget.style.transform = 'scale(1)';
                        }}
                      >
                        <Plus size={24} />
                      </button>
                    </DialogTrigger>
                    <DialogContent className={isMobiel ? '!w-[calc(100%-2rem)] min-w-0 [&_button]:!min-h-11 [&_input]:!min-h-11 [&_input]:!text-base [&_textarea]:!text-base' : undefined} style={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '20px',
                      fontFamily: 'Inter, sans-serif',
                    }}>
                      <DialogHeader>
                        <DialogTitle style={{ fontFamily: 'Inter, sans-serif', color: 'hsl(var(--foreground))' }}>
                          {tf('Nieuwe Periodieke Taak')}
                        </DialogTitle>
                      </DialogHeader>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px 0' }}>
                        {/* Essential fields - always visible */}
                        <div>
                          <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                            {tf('Titel *')}
                          </Label>
                          <Input
                            value={newTask.title}
                            onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                            placeholder={tf('Bijv. Voorraad tellen')}
                            style={{
                              marginTop: '6px',
                              borderRadius: '16px',
                              fontFamily: 'Inter, sans-serif',
                            }}
                          />
                        </div>

                        <div>
                          <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                            {tf('Vervaldatum *')}
                          </Label>
                          <Input
                            type="date"
                            value={newTask.due_date}
                            onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                            style={{
                              marginTop: '6px',
                              borderRadius: '16px',
                              fontFamily: 'Inter, sans-serif',
                            }}
                          />
                        </div>

                        {/* Toggle for advanced options */}
                        <button
                          type="button"
                          onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            padding: '10px',
                            backgroundColor: 'transparent',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '12px',
                            cursor: 'pointer',
                            fontFamily: 'Inter, sans-serif',
                            fontSize: '13px',
                            fontWeight: 500,
                            color: 'hsl(var(--muted-foreground))',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {showAdvancedOptions ? (
                            <>
                              <ChevronUp size={16} />
                              {tf('Minder opties')}
                            </>
                          ) : (
                            <>
                              <ChevronDown size={16} />
                              {tf('Meer opties')}
                            </>
                          )}
                        </button>

                        {/* Advanced options - hidden by default */}
                        {showAdvancedOptions && (
                          <>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                              <div>
                                <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                                  {tf('Prioriteit')}
                                </Label>
                                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                  {[
                                    { value: 1, label: tf('Hoog'), color: PolarColors.status.error },
                                    { value: 2, label: tf('Normaal'), color: PolarColors.status.pending },
                                    { value: 3, label: tf('Laag'), color: PolarColors.status.success },
                                  ].map(({ value, label, color }) => (
                                    <button
                                      key={value}
                                      onClick={() => setNewTask({ ...newTask, priority: value as 1 | 2 | 3 })}
                                      style={{
                                        flex: 1,
                                        padding: '8px',
                                        borderRadius: '8px',
                                        border: newTask.priority === value ? `2px solid ${color}` : '1px solid hsl(var(--border))',
                                        backgroundColor: newTask.priority === value ? `${color}15` : 'hsl(var(--card))',
                                        color: 'hsl(var(--foreground))',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        fontWeight: 500,
                                        fontFamily: 'Inter, sans-serif',
                                        transition: 'all 0.15s ease',
                                      }}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                                  {tf('Categorie')}
                                </Label>
                                <div style={{ marginTop: '6px' }}>
                                  <CategoryPicker
                                    value={newTask.category}
                                    onChange={(val) => setNewTask({ ...newTask, category: val })}
                                    options={getCategoriesForContext(
                                      userLocation,
                                      (userLocation === 'West' ? (newTask.department as Department) : activeDepartment),
                                      'periodiek',
                                    )}
                                    allowCreate={userLocation === 'West' || userLocation === 'Midsland'}
                                    triggerStyle={{ borderRadius: '16px' }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div>
                              <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                                {tf('Geschatte tijd')}
                              </Label>
                              <Select 
                                value={newTask.estimated_minutes?.toString() || ''} 
                                onValueChange={(val) => setNewTask({ ...newTask, estimated_minutes: val ? parseInt(val) : null })}
                              >
                                <SelectTrigger style={{ marginTop: '6px', borderRadius: '16px', fontFamily: 'Inter, sans-serif' }}>
                                  <SelectValue placeholder={tf('Selecteer...')} />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="5">5 min</SelectItem>
                                  <SelectItem value="10">10 min</SelectItem>
                                  <SelectItem value="15">15 min</SelectItem>
                                  <SelectItem value="20">20 min</SelectItem>
                                  <SelectItem value="30">30 min</SelectItem>
                                  <SelectItem value="45">45 min</SelectItem>
                                  <SelectItem value="60">60 min</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            {userLocation === 'West' && (
                              <div>
                                <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                                  {tx("Afdeling")}
                                </Label>
                                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                  {([
                                    ...WEST_SECTIONS,
                                  ] as { key: Department; label: string }[]).map(({ key, label }) => {
                                    const isActive = newTask.department === key;
                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => setNewTask({ ...newTask, department: key })}
                                        style={{
                                          flex: 1,
                                          padding: '10px 12px',
                                          fontSize: '14px',
                                          fontWeight: 600,
                                          borderRadius: '14px',
                                          cursor: 'pointer',
                                          backgroundColor: isActive ? 'hsl(var(--primary))' : 'hsl(var(--card))',
                                          color: isActive ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))',
                                          border: isActive ? 'none' : '1px solid hsl(var(--border))',
                                          fontFamily: 'Inter, sans-serif',
                                          transition: 'all 0.15s ease',
                                        }}
                                      >
                                        {label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}


                            <div>
                              <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                                {tf('Medewerker')}
                              </Label>
                              <Popover open={employeeOpen} onOpenChange={setEmployeeOpen}>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={employeeOpen}
                                    style={{
                                      width: '100%',
                                      justifyContent: 'space-between',
                                      marginTop: '6px',
                                      borderRadius: '16px',
                                      fontFamily: 'Inter, sans-serif',
                                    }}
                                  >
                                    {newTask.assigned_employee_id
                                      ? employees.find((e) => e.id === newTask.assigned_employee_id)?.name
                                      : tf('Selecteer medewerker...')}
                                    <ChevronsUpDown style={{ marginLeft: '8px', height: '16px', width: '16px', opacity: 0.5 }} />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent style={{ width: '100%', padding: 0, fontFamily: 'Inter, sans-serif' }}>
                                  <Command>
                                    <CommandInput 
                                      placeholder={tf('Zoek medewerker...')} 
                                      value={employeeInput}
                                      onValueChange={setEmployeeInput}
                                    />
                                    <CommandList>
                                      <CommandEmpty>{tf('Geen medewerkers gevonden')}</CommandEmpty>
                                      <CommandGroup>
                                        {filteredEmployees.map((employee) => (
                                          <CommandItem
                                            key={employee.id}
                                            value={employee.name}
                                            onSelect={() => handleEmployeeSelect(employee.id)}
                                          >
                                            <Check
                                              className={cn(
                                                "mr-2 h-4 w-4",
                                                newTask.assigned_employee_id === employee.id ? "opacity-100" : "opacity-0"
                                              )}
                                            />
                                            {employee.name}
                                          </CommandItem>
                                        ))}
                                      </CommandGroup>
                                      {shouldShowAddNew && (
                                        <>
                                          <CommandSeparator />
                                          <CommandGroup>
                                            <CommandItem onSelect={handleAddNewEmployee}>
                                              <Plus style={{ marginRight: '8px', height: '16px', width: '16px' }} />
                                              {tf('Voeg "{{x}}" toe', { x: employeeInput })}
                                            </CommandItem>
                                          </CommandGroup>
                                        </>
                                      )}
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                            </div>
                          </>
                        )}
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setDialogOpen(false);
                            setNewTask({
                              title: '',
                              due_date: new Date().toISOString().split('T')[0],
                              priority: 2,
                              assigned_employee_id: null,
                              category: 'Algemeen',
                              estimated_minutes: null,
                              department: userLocation === 'West' ? 'bediening' : activeDepartment,
                            });
                            setEmployeeInput('');
                          }}
                          style={{
                            borderRadius: '20px',
                            fontFamily: 'Inter, sans-serif',
                          }}
                        >
                          {tf('Annuleren')}
                        </Button>
                        <Button
                          onClick={createTask}
                          style={{
                            backgroundColor: 'hsl(var(--primary))',
                            color: 'hsl(var(--primary-foreground))',
                            borderRadius: '20px',
                            fontFamily: 'Inter, sans-serif',
                          }}
                        >
                          {tf('Toevoegen')}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
                
              </div>
            </div>
            )}

            <hr style={{ border: 'none', borderTop: '1px solid hsl(var(--border))', margin: 0 }} />

            {/* Tasks display */}
            <div>
              {mainCategory === 'dagelijks' && (() => {
                const renderCategoryGroups = (
                  tasksToRender: FohTaskWithEmployee[],
                  keyPrefix: string,
                  dept: Department = 'voorkant',
                  orderedCatsOverride?: string[],
                  insertion?: { match: (task: FohTaskWithEmployee) => boolean; node: ReactNode },
                ) => {
                  const orderedCats =
                    orderedCatsOverride
                      ?? ((userLocation === 'West' || userLocation === 'Midsland')
                        ? getCategoriesForContext(userLocation, dept, activePhase)
                        : undefined);
                  const gegroepeerd = groupTasksByCategory(tasksToRender, orderedCats);
                  // Foodbar: afvaltaken altijd als allerlaatste, na elke andere categorie.
                  const groups = isFoodbar ? afvalLaatst(gegroepeerd) : gegroepeerd;
                  const entries = Object.entries(groups);
                  if (entries.length === 0) {
                    return (
                      <div style={{
                        padding: '16px 4px 24px',
                        color: 'hsl(var(--muted-foreground))',
                        fontSize: '13px',
                        fontStyle: 'italic',
                        fontFamily: 'Inter, sans-serif',
                      }}>
                        {tl('Geen taken', 'No tasks')}
                      </div>
                    );
                  }
                  return entries.map(([category, categoryTasks]) => {
                    const progress = getCategoryProgress(categoryTasks);
                    // Dubbele kop vermijden: West-sectiebalk toont al dezelfde naam (bv. "Keuken").
                    const kopDubbel =
                      userLocation === 'West' &&
                      entries.length === 1 &&
                      category.trim().toLowerCase() === String(dept).trim().toLowerCase();
                    return (
                      <div key={`${keyPrefix}-${category}`} style={{ marginBottom: '24px' }}>
                        <h3 style={{
                          ...(kopDubbel ? { display: 'none' } : {}),
                          fontSize: '13px',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: progress.allDone ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))',
                          marginBottom: '12px',
                          fontFamily: 'Inter, sans-serif',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}>
                          {isFoodbar && category === AFVAL_CATEGORIE
                            ? afvalCategorieLabel(lijstTaal !== 'nl' ? lijstTaal : foodbarTaal)
                            : lijstTaal === 'en'
                            ? westCategoryOrder?.[westSectionOf(categoryTasks[0]?.department)]?.find((row) => row.category === category)?.category_en || tf(category)
                            : tf(category)}
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 500,
                            color: progress.allDone ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))',
                            backgroundColor: progress.allDone ? 'hsl(var(--primary) / 0.1)' : 'hsl(var(--muted-foreground) / 0.1)',
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}>
                            {progress.completed}/{progress.total}
                          </span>
                        </h3>
                        <div style={{ borderBottom: '1px solid hsl(var(--border))', paddingBottom: '16px' }}>
                          {progress.allDone ? (
                            <div style={{
                              padding: '20px',
                              textAlign: 'center',
                              color: 'hsl(var(--primary))',
                              fontSize: '14px',
                              fontWeight: 500,
                              fontFamily: 'Inter, sans-serif',
                              animation: 'fade-in 0.3s ease-out',
                            }}>
                              {tl('Alle taken voltooid!', 'All tasks completed!')}
                            </div>
                          ) : (
                            <SortableContext items={categoryTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                              {(() => {
                                // Eventueel extra blok (bv. bain-marie-stickers) direct na de
                                // laatste passende taak invoegen — nummering en slepen blijven intact.
                                const ankerIndex = insertion
                                  ? categoryTasks.reduce((acc, t, i) => (insertion.match(t) ? i : acc), -1)
                                  : -1;
                                return categoryTasks.map((task, index) => (
                                  <Fragment key={task.id}>
                                    <SortableTaskItem
                                      task={task}
                                      language={lijstTaal}
                                      taskNumber={index + 1}
                                      isEditMode={isEditMode}
                                      onTitleChange={(id, title) => {
                                        setEditedTasks(prev => prev.map(t => t.id === id ? { ...t, title } : t));
                                      }}
                                      onDescriptionChange={(id, description) => {
                                        setEditedTasks(prev => prev.map(t => t.id === id ? { ...t, description } : t));
                                      }}
                                      onEstimatedMinutesChange={(id, minutes) => {
                                        setEditedTasks(prev => prev.map(t => t.id === id ? { ...t, estimated_minutes: minutes } : t));
                                      }}
                                      onDelete={(id) => {
                                        setDeletedTaskIds(prev => [...prev, id]);
                                      }}
                                      toggleTask={!isEditMode ? toggleTask : undefined}
                                      isDeleted={deletedTaskIds.includes(task.id)}
                                      showAdminTools={false}
                                      taskPadding={taskPadding}
                                      isNew={!!task.template_id && newTemplateIds.has(task.template_id)}
                                      repeatDays={getRepeatDaysForTask(task as any)}
                                    />
                                    {index === ankerIndex && insertion!.node}
                                  </Fragment>
                                ));
                              })()}
                            </SortableContext>
                          )}
                        </div>
                      </div>
                    );
                  });
                };

                const renderFlatList = (tasksToRender: FohTaskWithEmployee[], keyPrefix: string) => {
                  if (tasksToRender.length === 0) {
                    return (
                      <div style={{
                        padding: '16px 4px 24px',
                        color: 'hsl(var(--muted-foreground))',
                        fontSize: '13px',
                        fontStyle: 'italic',
                        fontFamily: 'Inter, sans-serif',
                      }}>
                        {tl('Geen taken', 'No tasks')}
                      </div>
                    );
                  }
                  const allDone = tasksToRender.every(t => t.completed);
                  return (
                    <div style={{ borderBottom: '1px solid hsl(var(--border))', paddingBottom: '16px' }}>
                      {allDone ? (
                        <div style={{
                          padding: '20px',
                          textAlign: 'center',
                          color: 'hsl(var(--primary))',
                          fontSize: '14px',
                          fontWeight: 500,
                          fontFamily: 'Inter, sans-serif',
                          animation: 'fade-in 0.3s ease-out',
                        }}>
                          {tl('Alle taken voltooid!', 'All tasks completed!')}
                        </div>
                      ) : (
                        <SortableContext items={tasksToRender.map(t => t.id)} strategy={verticalListSortingStrategy}>
                          {tasksToRender.map((task, index) => (
                            <SortableTaskItem
                              key={task.id}
                              task={task}
                              language={lijstTaal}
                              taskNumber={index + 1}
                              isEditMode={isEditMode}
                              onTitleChange={(id, title) => {
                                setEditedTasks(prev => prev.map(t => t.id === id ? { ...t, title } : t));
                              }}
                              onDescriptionChange={(id, description) => {
                                setEditedTasks(prev => prev.map(t => t.id === id ? { ...t, description } : t));
                              }}
                              onEstimatedMinutesChange={(id, minutes) => {
                                setEditedTasks(prev => prev.map(t => t.id === id ? { ...t, estimated_minutes: minutes } : t));
                              }}
                              onDelete={(id) => {
                                setDeletedTaskIds(prev => [...prev, id]);
                              }}
                              toggleTask={!isEditMode ? toggleTask : undefined}
                              isDeleted={deletedTaskIds.includes(task.id)}
                              showAdminTools={false}
                              taskPadding={taskPadding}
                              isNew={!!task.template_id && newTemplateIds.has(task.template_id)}
                              repeatDays={getRepeatDaysForTask(task as any)}
                            />
                          ))}
                        </SortableContext>
                      )}
                    </div>
                  );
                };

                const renderDepartmentSection = (
                  label: string,
                  dept: Department,
                  flat = false,
                  opts?: {
                    keyPrefix?: string;
                    categoryFilter?: (cat: string) => boolean;
                    hideHeader?: boolean;
                    insertion?: { match: (task: FohTaskWithEmployee) => boolean; node: ReactNode };
                  },
                ) => {
                  const isWestSection = userLocation === 'West';
                  let deptTasks = currentTasks.filter((t: any) =>
                    isWestSection
                      ? westSectionOf(t.department) === dept
                      : (t.department ?? 'voorkant') === dept
                  );
                  if (opts?.categoryFilter) {
                    deptTasks = deptTasks.filter((t: any) => opts.categoryFilter!((t.category ?? '').trim()));
                  }
                  if (isWestSection && deptTasks.length === 0) return null;

                  const completed = deptTasks.filter(t => t.completed).length;
                  const visibleLabel = listLanguage === 'en'
                    ? ({
                        'Samen / Opstarten': 'Together / Setup',
                        'Samen / Start': 'Together / Start',
                        'Samen / Laatste loodjes': 'Together / Final tasks',
                        'Keuken': 'Kitchen',
                        'Bediening': 'Front of house',
                      }[label] ?? label)
                    : label;
                  return (
                    <div key={`${opts?.keyPrefix ?? ''}${dept}`} style={{ marginBottom: '32px' }}>
                      {!opts?.hideHeader && (
                        <SectieBalk
                          titel={visibleLabel}
                          stand={`${completed}/${deptTasks.length}`}
                          afgerond={deptTasks.length > 0 && completed === deptTasks.length}
                        />
                      )}
                      {flat ? renderFlatList(deptTasks, dept) : renderCategoryGroups(deptTasks, dept, dept, undefined, opts?.insertion)}
                    </div>

                  );
                };

                return (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <div>
                      {userLocation === 'West' ? (() => {
                        // Tabs: Bediening / Keuken / Samen. In bewerkmodus alles tonen.
                        const isOpen = activePhase === 'open';
                        const START_CATS = ['binnenkomst'];
                        const isStartCat = (c: string) => START_CATS.includes(c.toLowerCase());

                        if (isEditMode) {
                          const order = WEST_SECTIONS.filter(s => s.key !== 'samen');
                          const samenTop = renderDepartmentSection(
                            isOpen ? 'Samen / Opstarten' : 'Samen / Start',
                            'samen',
                            false,
                            { keyPrefix: 'top-', categoryFilter: isStartCat },
                          );
                          const samenBottom = renderDepartmentSection(
                            'Samen / Laatste loodjes',
                            'samen',
                            false,
                            { keyPrefix: 'bottom-', categoryFilter: (c) => !isStartCat(c) },
                          );
                          const middle = order.map(({ key, label }) => {
                            const section = renderDepartmentSection(label, key, true, { hideHeader: false });
                            return section || null;
                          });
                          const sections = [samenTop, ...middle, samenBottom].filter(Boolean);
                          if (sections.length === 0) {
                            return (
                              <div style={{
                                padding: '16px 4px 24px',
                                color: 'hsl(var(--muted-foreground))',
                                fontSize: '13px',
                                fontStyle: 'italic',
                                fontFamily: 'Inter, sans-serif',
                              }}>
                                {tl('Geen taken', 'No tasks')}
                              </div>
                            );
                          }
                          return sections;
                        }

                        // Bediening- of Keuken-tab: Samen-taken boven- en onderaan,
                        // eigen taken gegroepeerd per categorie daartussen.
                        const samenTop = renderDepartmentSection(
                          isOpen ? 'Samen / Opstarten' : 'Samen / Start',
                          'samen',
                          false,
                          { keyPrefix: 'top-', categoryFilter: isStartCat },
                        );
                        // Bain-marie-stickers staan vast onder Bijvullen in de sluitlijst,
                        // los van de taken — zo verdwijnen ze niet als alles is afgevinkt.
                        const eigen = renderDepartmentSection(
                          visibleTab === 'keuken' ? 'Keuken' : 'Bediening',
                          visibleTab,
                          false,
                          {
                            hideHeader: !(visibleTab === 'keuken' && activePhase === 'sluit' && !isReadOnly),
                          },
                        );
                        const samenBottom = renderDepartmentSection(
                          'Samen / Laatste loodjes',
                          'samen',
                          false,
                          { keyPrefix: 'bottom-', categoryFilter: (c) => !isStartCat(c) },
                        );
                        // De voorraadronde hoort bij de keukentaken van de sluitlijst;
                        // het datum-blok bij de open-lijst.
                        const voorraad =
                          visibleTab === 'keuken' && activePhase === 'sluit' && !isReadOnly ? (
                            <SluitRondeWest key="voorraadronde" vestiging="West" datum={selectedDate} />
                          ) : null;
                        const bainMarie =
                          visibleTab === 'keuken' && !isReadOnly ? (
                            activePhase === 'open' ? (
                              <BainMarieOpen key="bain-open" vestiging="West" datum={selectedDate} />
                            ) : (
                              <BainMarieSluit key="bain-sluit" vestiging="West" datum={selectedDate} />
                            )
                          ) : null;
                        const sections =
                          activePhase === 'open'
                            ? [samenTop, bainMarie, eigen, samenBottom].filter(Boolean)
                              : [
                                samenTop,
                                visibleTab === 'keuken' && !isReadOnly ? (
                                  <OpzetkoelingSluit key="opzetkoeling" vestiging="West" datum={selectedDate} />
                                ) : null,
                                bainMarie,
                                voorraad,
                                eigen,
                                samenBottom,
                              ].filter(Boolean);
                        if (sections.length === 0) {
                          return (
                            <div style={{
                              padding: '16px 4px 24px',
                              color: 'hsl(var(--muted-foreground))',
                              fontSize: '13px',
                              fontStyle: 'italic',
                              fontFamily: 'Inter, sans-serif',
                            }}>
                              {tl('Geen taken', 'No tasks')}
                            </div>
                          );
                        }
                        return sections;
                      })() : userLocation === 'Midsland' && midslandModus === 'keuken' && !isEditMode && currentTasks.some((t: any) => t.bron_sleutel) ? (
                        <>
                          <KeukenPdfLijst taken={currentTasks.filter((t: any) => t.bron_sleutel) as any} taal={lijstTaal === 'en' ? 'en' : lijstTaal === 'es' ? 'es' : 'nl'} onToggle={toggleTask} />
                          {currentTasks.some((t: any) => !t.bron_sleutel) && renderCategoryGroups(currentTasks.filter((t: any) => !t.bron_sleutel), 'eigen')}
                        </>
                      ) : (
                        renderCategoryGroups(currentTasks, 'all')
                      )}




                    </div>
                  </DndContext>
                );
              })()}


              {mainCategory === 'periodiek' && (
                <div>
                  {groupTasksByDay(sortedExtraTasks).map(([dateKey, tasksForDay]) => (
                    <div key={dateKey} style={{ marginBottom: '20px' }}>
                      {/* Day header */}
                      <h3 style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: getDateLabelColor(dateKey),
                        marginBottom: '8px',
                        marginTop: '16px',
                        fontFamily: 'Inter, sans-serif',
                      }}>
                        {formatDayHeader(dateKey, foodbarTaal)}
                      </h3>
                      
                      {/* Tasks for this day */}
                      {tasksForDay.map(task => (
                        <div key={task.id}>
                          <div
                            style={{
                              position: 'relative',
                              transform: swipedTaskId === task.id ? `translateX(-${swipeOffset}px)` : 'none',
                              transition: touchStart === 0 ? 'transform 0.3s ease' : 'none',
                            }}
                            onTouchStart={handleTouchStart}
                            onTouchMove={(e) => handleTouchMove(e, task.id)}
                            onTouchEnd={handleTouchEnd}
                          >
                            <div 
                              onClick={() => toggleTask(task.id, task.completed)}
                              style={{
                                padding: taskPadding,
                                backgroundColor: task.completed ? 'hsl(var(--muted) / 0.4)' : 'transparent',
                                borderBottom: '1px solid hsl(var(--border))',
                                borderLeft: `4px solid ${getPriorityConfig(task.priority).borderColor}`,
                                marginLeft: '-4px',
                                paddingLeft: '12px',
                                cursor: 'pointer',
                                transition: 'background-color 0.15s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = task.completed
                                  ? 'hsl(var(--muted) / 0.55)'
                                  : 'hsl(var(--muted) / 0.4)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = task.completed
                                  ? 'hsl(var(--muted) / 0.4)'
                                  : 'transparent';
                              }}
                            >
                              <div style={{
                                display: 'flex',
                                gap: '12px',
                                alignItems: 'center',
                              }}>
                                {/* Checkbox - compact, row is clickable */}
                                <div style={{
                                  width: '20px',
                                  height: '20px',
                                  minWidth: '20px',
                                  borderRadius: '6px',
                                  border: task.completed ? '2px solid hsl(var(--muted-foreground) / 0.3)' : '2px solid hsl(var(--border))',
                                  backgroundColor: task.completed ? 'hsl(var(--muted-foreground) / 0.15)' : 'hsl(var(--background))',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'all 0.1s ease',
                                  pointerEvents: 'none',
                                }}>
                                  {task.completed && (
                                    <svg width="14" height="12" viewBox="0 0 12 10" fill="none">
                                      <path
                                        d="M1 5L4.5 8.5L11 1.5"
                                        stroke="hsl(var(--muted-foreground))"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  )}
                                </div>



                                <div style={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  gap: '8px',
                                  flex: 1 
                                }}>
                                  <span style={{
                                    flex: 1,
                                    textDecoration: task.completed ? 'line-through' : 'none',
                                    textDecorationColor: task.completed ? 'hsl(var(--muted-foreground) / 0.5)' : undefined,
                                    color: task.completed ? 'hsl(var(--muted-foreground))' : 'hsl(var(--foreground))',
                                    opacity: task.completed ? 0.55 : 1,
                                    fontWeight: 500,
                                    fontSize: '15px',
                                    fontFamily: 'Inter, sans-serif',
                                    transition: 'opacity 0.15s ease, color 0.15s ease',
                                  }}>
                                    {keukenChecklistTekst(task.title, lijstTaal, task.title_en, task.title_es)}
                                  </span>

                                </div>

                                <div style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                }}>

                                  {/* Delete button - compact */}
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteTask(task.id);
                                    }}
                                    style={{
                                      width: '24px',
                                      height: '24px',
                                      minWidth: '24px',
                                      borderRadius: '6px',
                                      border: '1px solid hsl(var(--border))',
                                      backgroundColor: 'hsl(var(--card))',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      padding: 0,
                                      cursor: 'pointer',
                                      transition: 'all 0.15s ease',
                                    }}
                                    title={tf('Verwijder taak')}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.backgroundColor = 'hsl(var(--destructive) / 0.1)';
                                      e.currentTarget.style.borderColor = 'hsl(var(--destructive))';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.backgroundColor = 'hsl(var(--card))';
                                      e.currentTarget.style.borderColor = 'hsl(var(--border))';
                                    }}
                                  >
                                    <Trash2 size={14} style={{ color: 'hsl(var(--destructive))' }} />
                                  </button>
                                </div>
                              </div>
                            </div>

                            {swipedTaskId === task.id && (
                              <div style={{
                                position: 'absolute',
                                right: 0,
                                top: 0,
                                height: '100%',
                                width: '80px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}>
                                <button
                                  onClick={() => {
                                    deleteTask(task.id);
                                  }}
                                  style={{
                                    backgroundColor: 'hsl(var(--destructive))',
                                    color: 'hsl(var(--primary-foreground))',
                                    border: 'none',
                                    padding: '8px 16px',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    fontFamily: 'Inter, sans-serif',
                                  }}
                                >
                                  {tf('Verwijder')}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {/* Edit mode controls */}
              {isEditMode && mainCategory === 'dagelijks' && (
                <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Add new task */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Input
                      value={newTaskInput}
                      onChange={(e) => setNewTaskInput(e.target.value)}
                      placeholder={tx("Nieuwe taak toevoegen...")}
                      style={{
                        flex: 1,
                        borderRadius: '16px',
                        fontFamily: 'Inter, sans-serif',
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newTaskInput.trim()) {
                          setNewTasks(prev => [...prev, {
                            tempId: `temp-${Date.now()}`,
                            title: newTaskInput.trim(),
                            category: 'Algemeen',
                          }]);
                          setNewTaskInput('');
                        }
                      }}
                    />
                    <Button
                      onClick={() => {
                        if (newTaskInput.trim()) {
                          setNewTasks(prev => [...prev, {
                            tempId: `temp-${Date.now()}`,
                            title: newTaskInput.trim(),
                            category: 'Algemeen',
                          }]);
                          setNewTaskInput('');
                        }
                      }}
                      style={{
                        backgroundColor: 'hsl(var(--primary))',
                        color: 'hsl(var(--primary-foreground))',
                        borderRadius: '16px',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      <Plus size={16} />
                    </Button>
                  </div>

                  {/* New tasks preview */}
                  {newTasks.length > 0 && (
                    <div style={{
                      padding: '12px',
                      backgroundColor: 'hsl(var(--muted))',
                      borderRadius: '12px',
                      border: '1px solid hsl(var(--border))',
                    }}>
                      <div style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: 'hsl(var(--muted-foreground))',
                        marginBottom: '8px',
                        fontFamily: 'Inter, sans-serif',
                      }}>
                        Nieuwe taken ({newTasks.length}):
                      </div>
                      {newTasks.map(task => (
                        <div key={task.tempId} style={{
                          padding: '8px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}>
                          <span style={{ fontSize: '14px', color: 'hsl(var(--foreground))', fontFamily: 'Inter, sans-serif' }}>
                            {task.title}
                          </span>
                          <button
                            onClick={() => {
                              setNewTasks(prev => prev.filter(t => t.tempId !== task.tempId));
                            }}
                            style={{
                              padding: '4px',
                              backgroundColor: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              color: 'hsl(var(--destructive))',
                            }}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsEditMode(false);
                        setEditedTasks([]);
                        setDeletedTaskIds([]);
                        setNewTasks([]);
                        setNewTaskInput('');
                      }}
                      style={{
                        flex: 1,
                        borderRadius: '20px',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      {tf('Annuleren')}
                    </Button>
                    <Button
                      onClick={handleSaveCurrentTasks}
                      style={{
                        flex: 1,
                        backgroundColor: 'hsl(var(--primary))',
                        color: 'hsl(var(--primary-foreground))',
                        borderRadius: '20px',
                        fontFamily: 'Inter, sans-serif',
                      }}
                    >
                      {tx("Opslaan")}
                    </Button>
                  </div>

                  <Button
                    variant="outline"
                    onClick={handleSaveAsTemplate}
                    style={{
                      width: '100%',
                      borderRadius: '20px',
                      fontFamily: 'Inter, sans-serif',
                      borderColor: 'hsl(var(--primary))',
                      color: 'hsl(var(--primary))',
                    }}
                  >
                    <BookTemplate size={16} style={{ marginRight: '8px' }} />
                    {tx("Opslaan als template")}
                  </Button>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Password Dialog */}
      <AdminPasswordDialog
        open={passwordDialogOpen}
        onOpenChange={setPasswordDialogOpen}
        password={userLocation === 'West' ? '2020' : '2017'}
        onSuccess={() => navigate('/taken/admin')}
      />
      <AdminPasswordDialog
        open={midslandCodeOpen}
        onOpenChange={setMidslandCodeOpen}
        password="2017"
        onSuccess={() => setMidslandKeuzeOpen(true)}
      />
      <Dialog open={midslandKeuzeOpen} onOpenChange={setMidslandKeuzeOpen}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} style={{ maxWidth: '420px', borderRadius: '24px' }}>
          <DialogHeader>
            <DialogTitle>{tf('Deze iPad instellen')}</DialogTitle>
          </DialogHeader>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {(['bediening', 'keuken'] as TakenApparaat[]).map((key) => (
              <Button
                key={key}
                type="button"
                variant={midslandModus === key ? 'default' : 'outline'}
                size="touch"
                aria-pressed={midslandModus === key}
                onClick={() => {
                  if (key !== midslandModus) { setLoading(true); setDailyTasks([]); }
                  setMidslandModus(key);
                  setMidslandKeuzeOpen(false);
                  toast.success(tf('Deze iPad toont voortaan alleen {{x}}', { x: tf(key === 'keuken' ? 'Keuken' : 'Bediening') }));
                }}
              >
                {tf(key === 'keuken' ? 'Keuken' : 'Bediening')}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Lokale West-iPadvoorkeur — geen admincode nodig, want dit wijzigt geen taken of data. */}
      <Dialog open={deviceModeDialogOpen} onOpenChange={setDeviceModeDialogOpen}>
        <DialogContent className={isMobiel ? '!w-[calc(100%-2rem)] min-w-0 [&_button]:min-h-11' : undefined} style={{
          maxWidth: '420px',
          borderRadius: '24px',
          backgroundColor: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          fontFamily: 'Inter, sans-serif',
        }}>
          <DialogHeader>
            <DialogTitle style={{ color: 'hsl(var(--foreground))', fontFamily: 'Inter, sans-serif' }}>
              {tx("Deze iPad instellen")}
            </DialogTitle>
          </DialogHeader>
          <p style={{ margin: 0, fontSize: '14px', color: 'hsl(var(--muted-foreground))' }}>
            {tx("Welke taken moet deze iPad standaard openen?")}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {([
              { key: 'bediening', label: 'Bediening' },
              { key: 'keuken', label: 'Keuken' },
            ] as { key: DeviceMode; label: string }[]).map(({ key, label }) => {
              const isActive = deviceMode === key;
              return (
                <Button
                  key={key}
                  type="button"
                  variant="outline"
                  aria-pressed={isActive}
                  onClick={() => {
                    setDeviceMode(key);
                    setVisibleTab(key);
                    setDeviceModeDialogOpen(false);
                    toast.success(`Deze iPad opent voortaan op ${label}`);
                  }}
                  style={{
                    minHeight: '56px',
                    borderRadius: '14px',
                    borderColor: isActive ? 'hsl(var(--primary))' : 'hsl(var(--border))',
                    backgroundColor: isActive ? 'hsl(var(--primary) / 0.1)' : 'hsl(var(--card))',
                    color: isActive ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                    fontWeight: isActive ? 700 : 500,
                    fontFamily: 'Inter, sans-serif',
                  }}
                >
                  {isActive && <Check size={18} aria-hidden="true" />}
                  {label}
                </Button>
              );
            })}
          </div>
          <p style={{ margin: 0, fontSize: '12px', color: 'hsl(var(--muted-foreground))' }}>
            {tx("De andere sectie blijft altijd bereikbaar via de knoppen in de takenlijst.")}
          </p>
        </DialogContent>
      </Dialog>


      {/* Admin Panel Dialog */}
      <Dialog open={adminPanelOpen} onOpenChange={setAdminPanelOpen}>
        <DialogContent style={{
          backgroundColor: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: '20px',
          fontFamily: 'Inter, sans-serif',
          maxWidth: '650px',
          maxHeight: '90vh',
          overflow: 'hidden',
        }}>
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Inter, sans-serif', color: 'hsl(var(--foreground))', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Shield size={20} style={{ color: 'hsl(var(--primary))' }} />
              Admin Panel
            </DialogTitle>
          </DialogHeader>

          <div style={{ padding: '16px 0', maxHeight: '60vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <p style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))', fontFamily: 'Inter, sans-serif' }}>
                Beheer templates voor {activePhase === 'open' ? 'Openlijst' : activePhase === 'tussen' ? 'Tussenlijst' : activePhase === 'borrel' ? 'Borrellijst' : 'Sluitlijst'}.
              </p>

              {/* West: Apparaat-modus (per iPad opgeslagen) */}
              {userLocation === 'West' && (
                <div style={{
                  padding: '14px',
                  backgroundColor: 'hsl(var(--muted) / 0.4)',
                  borderRadius: '12px',
                  border: '1px solid hsl(var(--border))',
                }}>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'hsl(var(--muted-foreground))',
                    marginBottom: '4px',
                  }}>
                    {tx("Deze iPad opent standaard op")}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: 'hsl(var(--muted-foreground))',
                    marginBottom: '10px',
                  }}>
                    {tx("Geldt alleen voor deze iPad. Beide secties blijven altijd zichtbaar en aan te tikken.")}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {([
                      { key: 'bediening', label: 'Bediening' },
                      { key: 'keuken', label: 'Keuken' },
                    ] as { key: DeviceMode; label: string }[]).map(({ key, label }) => {
                      const isActive = deviceMode === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => { setDeviceMode(key); setVisibleTab(key); }}
                          style={{
                            flex: 1,
                            minWidth: '100px',
                            padding: '10px 14px',
                            borderRadius: '12px',
                            border: `1.5px solid ${isActive ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                            backgroundColor: isActive ? 'hsl(var(--primary) / 0.1)' : 'hsl(var(--card))',
                            color: isActive ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                            fontWeight: isActive ? 700 : 500,
                            fontSize: '13px',
                            fontFamily: 'Inter, sans-serif',
                            cursor: 'pointer',
                            transition: 'all 150ms',
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Create new template button */}
              <Button
                onClick={() => setNewTemplateDialogOpen(true)}
                style={{
                  backgroundColor: 'hsl(var(--primary))',
                  color: 'hsl(var(--primary-foreground))',
                  borderRadius: '20px',
                  fontFamily: 'Inter, sans-serif',
                }}
              >
                <Plus size={16} style={{ marginRight: '8px' }} />
                {tx("Nieuwe Template")}
              </Button>

              {/* West & Midsland: Subcategorieën beheren */}
              {(userLocation === 'West' || userLocation === 'Midsland') && (
                <div style={{
                  padding: '14px',
                  backgroundColor: 'hsl(var(--muted) / 0.4)',
                  borderRadius: '12px',
                  border: '1px solid hsl(var(--border))',
                }}>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'hsl(var(--muted-foreground))',
                    marginBottom: '10px',
                  }}>
                    {tx("Subcategorieën beheren")}
                  </div>
                  {(userLocation === 'West'
                    ? (['voorkant', 'achterkant'] as const)
                    : (['voorkant'] as const)
                  ).map(dept => {
                    const rows = getOrderedCategoryRows(dept);
                    return (
                      <div key={dept} style={{ marginBottom: '12px' }}>
                        <div style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'hsl(var(--foreground))',
                          marginBottom: '6px',
                        }}>
                          {userLocation === 'Midsland' ? tx("Categorieën") : (dept === 'voorkant' ? tx("Bediening") : tx("Keuken"))}
                        </div>
                        {rows.length === 0 ? (
                          <div style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', fontStyle: 'italic' }}>
                            {tx("Nog geen subcategorieën.")}
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {rows.map((row, idx) => (
                              <div key={row.category} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 10px',
                                backgroundColor: 'hsl(var(--card))',
                                borderRadius: '8px',
                                border: '1px solid hsl(var(--border))',
                              }}>
                                <span style={{
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  color: 'hsl(var(--muted-foreground))',
                                  minWidth: '20px',
                                }}>
                                  {idx + 1}.
                                </span>
                                <span style={{
                                  flex: 1,
                                  fontSize: '13px',
                                  color: 'hsl(var(--foreground))',
                                }}>
                                  {row.category}
                                  {row.sort_order === null && (
                                    <span style={{
                                      marginLeft: '6px',
                                      fontSize: '10px',
                                      color: 'hsl(var(--muted-foreground))',
                                    }}>
                                      (nieuw)
                                    </span>
                                  )}
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleMoveCategory(dept, row.category, -1)}
                                  disabled={idx === 0 || isSavingOrder}
                                  style={{ height: '28px', padding: '0 6px' }}
                                  aria-label={tx("Omhoog")}
                                >
                                  <ChevronUp size={14} />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleMoveCategory(dept, row.category, 1)}
                                  disabled={idx === rows.length - 1 || isSavingOrder}
                                  style={{ height: '28px', padding: '0 6px' }}
                                  aria-label={tx("Omlaag")}
                                >

                                  <ChevronDown size={14} />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleRenameCategory(dept, row.category)}
                                  style={{ height: '28px', padding: '0 6px' }}
                                  aria-label={tx("Hernoemen")}
                                >
                                  <Pencil size={14} />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteCategory(dept, row.category)}
                                  style={{ height: '28px', padding: '0 6px', color: 'hsl(var(--destructive))' }}
                                  aria-label={tx("Verwijderen")}
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <p style={{
                    fontSize: '11px',
                    color: 'hsl(var(--muted-foreground))',
                    marginTop: '6px',
                    lineHeight: 1.4,
                  }}>
                    {tx("Volgorde geldt voor zowel de live takenlijst als de dropdowns. Verwijderen kan alleen als er geen taken meer in zitten.")}
                  </p>
                </div>
              )}


              {/* Template list */}
              {templatesLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '32px' }}>
                  <Loader2 size={24} className="animate-spin" style={{ color: 'hsl(var(--primary))' }} />
                </div>
              ) : groupedTemplates && Object.keys(groupedTemplates).length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {Object.values(groupedTemplates).map(template => (
                    <div key={template.name} style={{
                      padding: '16px',
                      backgroundColor: 'hsl(var(--muted))',
                      borderRadius: '12px',
                      border: template.isActive ? '2px solid hsl(var(--primary))' : '1px solid hsl(var(--border))',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h4 style={{
                              fontSize: '15px',
                              fontWeight: 600,
                              color: 'hsl(var(--foreground))',
                              fontFamily: 'Inter, sans-serif',
                              margin: 0,
                            }}>
                              {template.name}
                            </h4>
                            {template.isActive && (
                              <span style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                padding: '2px 8px',
                                borderRadius: '4px',
                                backgroundColor: 'hsl(var(--primary))',
                                color: 'hsl(var(--primary-foreground))',
                                fontFamily: 'Inter, sans-serif',
                              }}>
                                {tx("ACTIEF")}
                              </span>
                            )}
                          </div>
                          <p style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', fontFamily: 'Inter, sans-serif', margin: '4px 0 0 0' }}>
                            {template.tasks.length} {tx("taken")}
                          </p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {!template.isActive && (
                          <Button
                            size="sm"
                            onClick={() => handleMakeTemplateActive(template.name)}
                            style={{
                              backgroundColor: 'hsl(var(--primary))',
                              color: 'hsl(var(--primary-foreground))',
                              borderRadius: '12px',
                              fontFamily: 'Inter, sans-serif',
                              fontSize: '13px',
                            }}
                          >
                            <Check size={14} style={{ marginRight: '4px' }} />
                            {tx("Maak Actief")}
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            // Volledig scherm flow: navigeer naar dedicated beheer-pagina.
                            setAdminPanelOpen(false);
                            const params = new URLSearchParams({
                              location: userLocation,
                              phase: activePhase,
                              dept: effectiveDept,
                            });
                            navigate(`/taken/beheer?${params.toString()}`);
                          }}
                          style={{
                            borderRadius: '12px',
                            fontFamily: 'Inter, sans-serif',
                            fontSize: '13px',
                          }}
                        >
                          <Pencil size={14} style={{ marginRight: '4px' }} />
                          {tx("Lijst beheren")}
                        </Button>

                        {!template.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (confirm(`Weet je zeker dat je template "${template.name}" wilt verwijderen?`)) {
                                handleDeleteTemplate(template.name);
                              }
                            }}
                            style={{
                              borderRadius: '12px',
                              fontFamily: 'Inter, sans-serif',
                              fontSize: '13px',
                              borderColor: 'hsl(var(--destructive))',
                              color: 'hsl(var(--destructive))',
                            }}
                          >
                            <Trash2 size={14} style={{ marginRight: '4px' }} />
                            {tf('Verwijder')}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{
                  padding: '32px',
                  textAlign: 'center',
                  color: 'hsl(var(--muted-foreground))',
                  fontFamily: 'Inter, sans-serif',
                }}>
                  {tx("Geen templates gevonden")}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAdminPanelOpen(false)}
              style={{
                borderRadius: '20px',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tx("Sluiten")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Template Dialog */}
      <Dialog open={newTemplateDialogOpen} onOpenChange={setNewTemplateDialogOpen}>
        <DialogContent style={{
          backgroundColor: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: '20px',
          fontFamily: 'Inter, sans-serif',
        }}>
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Inter, sans-serif', color: 'hsl(var(--foreground))' }}>
              {tx("Nieuwe Template Aanmaken")}
            </DialogTitle>
          </DialogHeader>
          <div style={{ padding: '16px 0' }}>
            <Label style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>
              {tx("Template Naam *")}
            </Label>
            <Input
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
              placeholder={tx("Bijv. Zomer Openlijst")}
              style={{
                marginTop: '6px',
                borderRadius: '16px',
                fontFamily: 'Inter, sans-serif',
              }}
            />
            <p style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', fontFamily: 'Inter, sans-serif', marginTop: '8px' }}>
              De template wordt aangemaakt op basis van de huidige taken voor {activePhase === 'open' ? tx("Open") : activePhase === 'tussen' ? tx("Tussen") : activePhase === 'borrel' ? tx("Borrel") : tx("Sluit")}.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setNewTemplateDialogOpen(false);
                setNewTemplateName('');
              }}
              style={{
                borderRadius: '20px',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tf('Annuleren')}
            </Button>
            <Button
              onClick={handleCreateNewTemplate}
              style={{
                backgroundColor: 'hsl(var(--primary))',
                color: 'hsl(var(--primary-foreground))',
                borderRadius: '20px',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tx("Aanmaken")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Template Editor Dialog */}
      <Dialog open={templateEditorOpen} onOpenChange={setTemplateEditorOpen}>
        <DialogContent style={{
          backgroundColor: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: '20px',
          fontFamily: 'Inter, sans-serif',
          maxWidth: '650px',
          maxHeight: '90vh',
        }}>
          <DialogHeader>
            <DialogTitle style={{ fontFamily: 'Inter, sans-serif', color: 'hsl(var(--foreground))' }}>
              Bewerk Template: {editingTemplateName}
            </DialogTitle>
          </DialogHeader>

          <div style={{ padding: '16px 0', maxHeight: '60vh', overflowY: 'auto' }}>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleTemplateDragEnd}
            >
              <SortableContext items={editingTemplate.map(t => t.id)} strategy={verticalListSortingStrategy}>
                {editingTemplate.map(task => (
                  <SortableTaskItem
                    key={task.id}
                    task={task as any}
                    language="nl"
                    isEditMode={true}
                    onTitleChange={(id, title) => {
                      setEditingTemplate(prev => prev.map(t => t.id === id ? { ...t, title } : t));
                    }}
                    onDescriptionChange={(id, description) => {
                      setEditingTemplate(prev => prev.map(t => t.id === id ? { ...t, description } : t));
                    }}
                    onEstimatedMinutesChange={(id, minutes) => {
                      setEditingTemplate(prev => prev.map(t => t.id === id ? { ...t, estimated_minutes: minutes } : t));
                    }}
                    onDelete={(id) => {
                      setDeletedTemplateTaskIds(prev => [...prev, id]);
                    }}
                    onCategoryChange={
                      (editingTemplate[0]?.location || userLocation) === 'West'
                        ? (id, category) => {
                            setEditingTemplate(prev => prev.map(t => t.id === id ? { ...t, category } : t));
                          }
                        : undefined
                    }
                    categoryOptions={
                      (editingTemplate[0]?.location || userLocation) === 'West'
                        ? getCategoriesForContext(
                            editingTemplate[0]?.location || userLocation,
                            ((editingTemplate[0] as any)?.department || effectiveDept) as Department,
                            editingTemplate[0]?.phase || activePhase,
                          )
                        : undefined
                    }
                    isDeleted={deletedTemplateTaskIds.includes(task.id)}
                    showAdminTools={true}
                  />
                ))}
              </SortableContext>
            </DndContext>

            {/* Add task section */}
            <div style={{
              padding: '16px',
              borderTop: '1px solid hsl(var(--border) / 0.5)',
              marginTop: '16px',
            }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'hsl(var(--muted-foreground))',
                    marginBottom: '6px',
                    fontFamily: 'Inter, sans-serif',
                  }}>
                    {tx("Nieuwe taak toevoegen")}
                  </label>
                  <Input
                    value={newTemplateTaskInput}
                    onChange={(e) => setNewTemplateTaskInput(e.target.value)}
                    placeholder={tx("Taaknaam...")}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') handleAddTemplateTask();
                    }}
                    style={{
                      borderRadius: '16px',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  />
                </div>
                <div style={{ width: '160px' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'hsl(var(--muted-foreground))',
                    marginBottom: '6px',
                    fontFamily: 'Inter, sans-serif',
                  }}>
                    {tf('Categorie')}
                  </label>
                  <CategoryPicker
                    value={newTemplateTaskCategory}
                    onChange={setNewTemplateTaskCategory}
                    options={getCategoriesForContext(
                      editingTemplate[0]?.location || userLocation,
                      ((editingTemplate[0] as any)?.department || effectiveDept) as Department,
                      editingTemplate[0]?.phase || activePhase,
                    )}
                    allowCreate={(editingTemplate[0]?.location || userLocation) === 'West'}
                    triggerStyle={{ borderRadius: '16px' }}
                  />
                </div>
                <Button
                  onClick={handleAddTemplateTask}
                  style={{
                    backgroundColor: 'hsl(var(--primary))',
                    color: 'hsl(var(--primary-foreground))',
                    borderRadius: '20px',
                    fontFamily: 'Inter, sans-serif',
                    minWidth: '100px',
                  }}
                >
                  <Plus size={16} style={{ marginRight: '4px' }} />
                  {tf('Toevoegen')}
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setTemplateEditorOpen(false);
                setEditingTemplate([]);
                setDeletedTemplateTaskIds([]);
              }}
              style={{
                borderRadius: '20px',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tf('Annuleren')}
            </Button>
            <Button
              onClick={handleSaveTemplateEdits}
              style={{
                backgroundColor: 'hsl(var(--primary))',
                color: 'hsl(var(--primary-foreground))',
                borderRadius: '20px',
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {tx("Opslaan")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== LIJST BEHEREN — nieuwe gepolijste flow ===== */}
      <ListManager
        open={listManagerOpen}
        onClose={() => {
          setListManagerOpen(false);
          // Heropen admin-paneel zodat gebruiker context houdt.
          setAdminPanelOpen(true);
          fetchDailyTasks();
        }}
        location={userLocation}
        phase={activePhase}
        department={effectiveDept}
        availableCategories={getCategoriesForContext(userLocation, effectiveDept, activePhase)}
        isWest={userLocation === 'West' || userLocation === 'Midsland'}
        westCategoryRows={
          (userLocation === 'West' || userLocation === 'Midsland')
            ? (westCategoryOrder?.[effectiveDept] ?? [])
            : []
        }
        onMoveCategory={
          (userLocation === 'West' || userLocation === 'Midsland')
            ? (cat, dir) => handleMoveCategory(effectiveDept, cat, dir)
            : undefined
        }
        onRenameCategory={
          (userLocation === 'West' || userLocation === 'Midsland')
            ? (cat) => handleRenameCategory(effectiveDept, cat)
            : undefined
        }
        onDeleteCategory={
          (userLocation === 'West' || userLocation === 'Midsland')
            ? (cat) => handleDeleteCategory(effectiveDept, cat)
            : undefined
        }
      />
    </div>
  );
}
