import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStatus } from '@/contexts/AuthContext';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { useReceptOpslag } from '@/hooks/useReceptOpslag';
import { legeRegel, type ReceptBron } from '@/lib/receptWijziging';
import { useNavigate, useParams } from 'react-router-dom';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, Check, AlertTriangle, Loader2, Sparkles } from 'lucide-react';
import {
  Ingredient,
  useCreateRecipe,
  useRecipe,
  useUpdateRecipe,
} from '@/hooks/useRecipes';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { IngredientCombobox } from '@/components/kitchen/IngredientCombobox';
import { AllergenenBadges } from '@/components/kitchen/AllergenenBadges';
import { AllergenenEditDialog } from '@/components/kitchen/AllergenenEditDialog';
import {
  useIngredientAllergenen,
  useSuggestAllergenen,
  useConfirmIngredientAllergenen,
  type IngredientAllergenen,
} from '@/hooks/useAllergenen';
import type { AllergeenCode } from '@/lib/allergenen';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';




type RecipeType = 'gerecht' | 'halffabricaat';

const EENHEDEN = ['g', 'kg', 'ml', 'l', 'stuks', 'el', 'tl', 'teentje', 'plak', 'blaadje'] as const;
const NO_UNIT = '__none__';

export default function RecipeForm() {
  useTaalVersie();
  const { id } = useParams();
  const { session } = useAuthStatus();
  const { userLocation, loading } = useUserLocation();
  const modus = useTakenApparaat();
  const { data: bron, isLoading, isError, refetch } = useRecipe(id);
  const automatisch = !!id && isMidslandKeuken(userLocation, modus);

  if (id && (loading || isLoading || !bron?.recipe || bron.recipe.id !== id)) {
    return (
      <SidebarLayout>
        {loading || isLoading ? tx('Laden…') : (
          <div className="space-y-3">
            <p>{isError ? tx('Geen verbinding') : tx('Recept niet gevonden.')}</p>
            <Button onClick={() => void refetch()}>{tx('Opnieuw proberen')}</Button>
          </div>
        )}
      </SidebarLayout>
    );
  }
  return <ReceptEditor key={[id, session?.user.id, userLocation, modus].join(':')}
    bron={bron} gebruiker={automatisch ? session?.user.id : undefined} />;
}

function ReceptEditor({ bron, gebruiker }: { bron?: ReceptBron; gebruiker?: string }) {
  useTaalVersie();
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const id = bron?.recipe.id;
  const isEdit = Boolean(id);
  const createMut = useCreateRecipe();
  const updateMut = useUpdateRecipe();
  const opslag = useReceptOpslag(bron, gebruiker);
  const { invoer, setInvoer, status: opslagStatus, fout } = opslag;
  const { name, category, type, porties, arbeidMinuten, thtDagen, bereiding, ingredients } = invoer;
  const setIngredients = (wijzig: (rijen: Ingredient[]) => Ingredient[]) =>
    setInvoer(prev => ({ ...prev, ingredients: wijzig(prev.ingredients) }));
  const setCategory = (category: string) => setInvoer(prev => ({ ...prev, category }));
  const actief = useRef(true);
  useEffect(() => {
    actief.current = true;
    return () => { actief.current = false; };
  }, []);
  const [afronden, setAfronden] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [editAllergenenId, setEditAllergenenId] = useState<string | null>(null);

  // Allergenen: live afgeleid uit de gekoppelde ingrediënten
  const { data: allergenenRows = [] } = useIngredientAllergenen();
  const suggestMut = useSuggestAllergenen();
  const confirmMut = useConfirmIngredientAllergenen();

  const allergenenMap = useMemo(
    () => new Map<string, IngredientAllergenen>(allergenenRows.map((a) => [a.id, a])),
    [allergenenRows],
  );

  const afgeleid = useMemo(() => {
    const bevat = new Set<AllergeenCode>();
    const sporen = new Set<AllergeenCode>();
    let onbekend = 0;
    for (const row of ingredients) {
      if (!row.naam.trim()) continue;
      const info = row.ingredient_id ? allergenenMap.get(row.ingredient_id) : undefined;
      if (!info || info.allergenen_status === 'onbekend') {
        onbekend += 1;
        continue;
      }
      (info.allergenen ?? []).forEach((c) => bevat.add(c));
      (info.allergenen_sporen ?? []).forEach((c) => sporen.add(c));
    }
    return { bevat: Array.from(bevat), sporen: Array.from(sporen), onbekend };
  }, [ingredients, allergenenMap]);

  /** Stille AI-pass over ingrediënten die nog geen allergenen-info hebben. */
  const suggestVoor = async (items: { id: string; naam: string }[]) => {
    const todo = items.filter((i) => {
      const info = allergenenMap.get(i.id);
      return !info || info.allergenen_status === 'onbekend';
    });
    if (todo.length === 0) return;
    try {
      await suggestMut.mutateAsync(todo);
    } catch {
      /* stil: ingrediënt blijft 'onbekend' en wordt rood gemarkeerd */
    }
  };


  // Stil op de achtergrond: bij een nieuw recept een categorie voorstellen zodra er een naam is
  // en de gebruiker het veld niet zelf heeft aangeraakt. Geen UI-feedback, faalt stil.
  useEffect(() => {
    if (isEdit) return;
    if (categoryTouched) return;
    if (category.trim().length > 0) return;
    const n = name.trim();
    if (n.length < 3) return;

    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const { data: cats } = await supabase
          .from('recipes')
          .select('category')
          .eq('is_gearchiveerd', false);
        const existing = Array.from(
          new Set((cats ?? []).map((c: any) => c.category).filter((c: any) => c && c.trim().length > 0)),
        );
        const ingr = ingredients.map((i) => i.naam.trim()).filter((s) => s.length > 0);
        const { data, error } = await supabase.functions.invoke('suggest-recipe-category', {
          body: { name: n, ingredients: ingr, existingCategories: existing },
        });
        if (cancelled) return;
        if (!error && data?.category && !categoryTouched && category.trim().length === 0) {
          setCategory(String(data.category));
        }
      } catch {
        /* stil */
      }
    }, 900);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, isEdit, categoryTouched]);



  const addRow = () => {
    const rij = legeRegel((ingredients[ingredients.length - 1]?.sort_order ?? -1) + 1);
    setIngredients(prev => [...prev, rij]);
  };

  const removeRow = (idx: number) => setIngredients(prev => prev.filter((_, i) => i !== idx));

  const move = (idx: number, dir: -1 | 1) => {
    setIngredients(prev => {
      const j = idx + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      next[idx] = { ...prev[j], sort_order: prev[idx].sort_order };
      next[j] = { ...prev[idx], sort_order: prev[j].sort_order };
      return next;
    });
  };

  const updateRow = (idx: number, field: 'naam' | 'hoeveelheid' | 'eenheid', value: string | null) =>
    setIngredients((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));

  const setNaamAndMaster = (regel: Ingredient, naam: string, ingredient_id: string | null) => {
    setIngredients(prev => prev.map(r => r.id === regel.id ? { ...r, naam, ingredient_id } : r));
    if (gebruiker && ingredient_id && ingredient_id !== regel.ingredient_id) {
      void suggestVoor([{ id: ingredient_id, naam }]);
    }
  };

  const onSave = async () => {
    if (!name.trim()) {
      toast.error(tx('Naam is verplicht'));
      return;
    }

    // Detecteer rijen zonder naam maar mét hoeveelheid/eenheid → foutmelding i.p.v. stille drop.
    const incomplete = ingredients.find(
      (i) =>
        i.naam.trim().length === 0 &&
        ((i.hoeveelheid ?? '').trim().length > 0 || (i.eenheid ?? '').toString().trim().length > 0),
    );
    if (incomplete) {
      toast.error(tx('Er staat een rij zonder naam. Vul een naam in of verwijder de rij.'));
      return;
    }

    // Stille AI-pass: ingrediënten zonder allergenen-info alsnog invullen als voorstel.
    await suggestVoor(
      ingredients
        .filter((i) => i.ingredient_id && i.naam.trim())
        .map((i) => ({ id: i.ingredient_id as string, naam: i.naam.trim() })),
    );

    const parsedTht = parseInt(thtDagen, 10);

    const payload = {
      name: name.trim(),
      category: category.trim(),
      type,
      porties: porties.trim() ? parseInt(porties, 10) : null,
      arbeid_minuten: arbeidMinuten.trim() ? parseInt(arbeidMinuten, 10) : null,
      tht_dagen: Number.isFinite(parsedTht) ? Math.min(30, Math.max(1, parsedTht)) : 3,
      bereiding,
      ingredients,
    };

    try {
      if (isEdit && id) {
        await updateMut.mutateAsync({ id, ...payload });
        toast.success(tx('Recept opgeslagen'));
        navigate(`/kitchen/recipes/${id}`);
      } else {
        const newId = await createMut.mutateAsync(payload);
        toast.success(tx('Recept toegevoegd'));
        navigate(`/kitchen/recipes/${newId}`);
      }
    } catch (e: any) {
      toast.error('Opslaan mislukt: ' + (e.message ?? 'onbekende fout'));
    }
  };

  const busy = createMut.isPending || updateMut.isPending;
  const klaar = async () => {
    if (afronden) return;
    setAfronden(true);
    const gelukt = await opslag.opslaan();
    if (!actief.current) return;
    if (gelukt) navigate(`/kitchen/recipes/${id}`, { replace: true });
    else setAfronden(false);
  };
  const conflict = opslagStatus === 'conflict';
  const probleem = conflict || opslagStatus === 'fout' || opslagStatus === 'offline' || fout;
  const melding = conflict ? t('receptOpslag.conflict')
    : fout ? t(`receptOpslag.${fout}`)
    : opslagStatus === 'bewaard' ? tx('Opgeslagen')
    : opslagStatus === 'automatisch' ? t('receptOpslag.automatisch')
    : opslagStatus === 'offline' ? t('receptOpslag.offline')
    : opslagStatus === 'fout' ? tx('Niet opgeslagen — probeer opnieuw')
    : tx('Opslaan…');

  return (
    <SidebarLayout stickyInhoud={!!gebruiker}>
      <div className={isMobile ? 'min-w-0 max-w-full space-y-4 [&>div]:!p-4 [&_input]:min-w-0 [&_input]:text-base [&_textarea]:text-base [&_button]:min-h-11 [&_button]:min-w-11 [&_button]:shrink-0' : 'space-y-4 max-w-4xl'}>
        <Card className="p-5 sm:p-6 bg-card shadow-sm space-y-5">
          <div>
            <Label className="text-sm font-medium">{tx('Naam *')}</Label>
            <Input
              value={name}
              onChange={(e) => setInvoer({ ...invoer, name: e.target.value })}
              placeholder={tx('Bijv. Bananenbrood')}
              className="mt-2 h-11"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label className="text-sm font-medium">{tx('Categorie')}</Label>
              <Input
                value={category}
                onChange={(e) => {
                  setCategoryTouched(true);
                  setCategory(e.target.value);
                }}
                placeholder={tx('Bijv. Groente, Sauzen, Hoofdgerecht')}
                className="mt-2 h-11"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">{tx('Porties')}</Label>
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                value={porties}
                onChange={(e) => setInvoer({ ...invoer, porties: e.target.value })}
                placeholder={tx('Bijv. 4')}
                className="mt-2 h-11"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">{tx('Arbeidstijd (min)')}</Label>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                value={arbeidMinuten}
                onChange={(e) => setInvoer({ ...invoer, arbeidMinuten: e.target.value })}
                placeholder={tx('Bijv. 30')}
                className="mt-2 h-11"
              />
            </div>
            <div>
              <Label className="text-sm font-medium">{tx('Houdbaarheid (dagen)')}</Label>
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={thtDagen}
                onChange={(e) => setInvoer({ ...invoer, thtDagen: e.target.value })}
                placeholder="3"
                className="mt-2 h-11"
              />
            </div>
          </div>


          <div>
            <Label className="text-sm font-medium mb-2 block">{tx('Type')}</Label>
            <div className={isMobile ? 'flex min-w-0 overflow-x-auto rounded-polar-lg bg-muted p-1 [&>button]:flex-1 [&>button]:!px-3' : 'inline-flex rounded-polar-lg bg-muted p-1'}>
              {(['gerecht', 'halffabricaat'] as RecipeType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInvoer({ ...invoer, type: t })}
                  className={`px-5 py-2.5 rounded-polar-md text-sm font-medium min-h-[44px] transition-colors ${
                    type === t ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {t === 'gerecht' ? tx('Gerecht') : tx('Halffabricaat')}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Ingredienten */}
        <Card className="p-5 sm:p-6 bg-card shadow-sm">
          <div className={isMobile ? 'mb-4 flex min-w-0 flex-wrap items-center justify-between gap-2' : 'flex items-center justify-between mb-4'}>
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              {tx('Ingrediënten')}
            </h2>
            <Button onClick={addRow} variant="outline" size={isMobile ? 'touch' : 'sm'} className={isMobile ? 'min-h-11' : 'min-h-[40px]'}>
              <Plus className="h-4 w-4 mr-1" /> {tx('Rij toevoegen')}
            </Button>
          </div>

          <div className="space-y-3">
            {ingredients.map((row, idx) => {
              const info = row.ingredient_id ? allergenenMap.get(row.ingredient_id) : undefined;
              const status = row.naam.trim()
                ? !row.ingredient_id
                  ? 'niet_gekoppeld'
                  : (info?.allergenen_status ?? 'onbekend')
                : null;
              return (
              <div
                key={row.id ?? idx}
                className={isMobile ? 'grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] items-center gap-2 rounded-polar-md border border-border/60 bg-background/40 p-2' : 'flex flex-wrap items-center gap-2 rounded-polar-md border border-border/60 bg-background/40 p-2'}
              >
                <div className={isMobile ? 'col-span-3 min-w-0 space-y-1.5 [&_span]:max-w-full [&_span]:break-words' : 'flex-1 min-w-[160px] space-y-1.5'}>
                  <IngredientCombobox
                    value={row.naam}
                    ingredientId={row.ingredient_id ?? null}
                    onChange={(naam, id) => setNaamAndMaster(row, naam, id)}
                    onCreated={gebruiker ? undefined : (newId, naam) => suggestVoor([{ id: newId, naam }])}
                    placeholder={tx('Ingrediënt')}
                  />
                  {status && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-0.5">
                      {suggestMut.isPending && status === 'onbekend' && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" /> {tx('allergenen opzoeken…')}
                        </span>
                      )}
                      {status === 'bevestigd' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          <Check className="h-3 w-3" />
                          {info?.allergenen?.length ? info.allergenen.join(', ') : tx('geen allergenen')}
                        </span>
                      )}
                      {status === 'ai_voorstel' && (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">
                            <Sparkles className="h-3 w-3" />
                            {tx('{{v0}} · voorstel', { v0: info?.allergenen?.length ? info.allergenen.join(', ') : 'geen allergenen' })}
                          </span>
                          <button
                            type="button"
                            onClick={() => info && confirmMut.mutate(info.id)}
                            className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/20"
                          >
                            {tx('Klopt')}
                          </button>
                          <button
                            type="button"
                            onClick={() => info && setEditAllergenenId(info.id)}
                            className="text-[11px] text-muted-foreground underline underline-offset-2"
                          >
                            {tx('aanpassen')}
                          </button>
                        </>
                      )}
                      {(status === 'onbekend' || status === 'niet_gekoppeld') && !suggestMut.isPending && (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                            <AlertTriangle className="h-3 w-3" />
                            {tx('allergenen onbekend')}
                          </span>
                          {row.ingredient_id && (
                            <button
                              type="button"
                              onClick={() => setEditAllergenenId(row.ingredient_id as string)}
                              className="text-[11px] text-muted-foreground underline underline-offset-2"
                            >
                              {tx('instellen')}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                <Input
                  value={row.hoeveelheid}
                  onChange={(e) => updateRow(idx, 'hoeveelheid', e.target.value)}
                  placeholder={tx('Hoeveelheid')}
                  className={isMobile ? 'h-11 w-full min-w-0 text-base' : 'h-11 w-24'}
                />
                <Select
                  value={row.eenheid && row.eenheid.length > 0 ? row.eenheid : NO_UNIT}
                  onValueChange={(v) => updateRow(idx, 'eenheid', v === NO_UNIT ? null : v)}
                >
                  <SelectTrigger className={isMobile ? 'col-span-2 h-11 w-full min-w-0 [&>span]:truncate' : 'h-11 w-32'}>
                    <SelectValue placeholder={tx('Eenheid')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_UNIT}>—</SelectItem>
                    {EENHEDEN.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className={isMobile ? 'col-span-2 flex gap-2' : 'flex flex-col gap-0.5'}>
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    className={isMobile ? 'flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30' : 'h-6 w-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground disabled:opacity-30'}
                    disabled={idx === 0}
                    aria-label={tx('Omhoog')}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    className={isMobile ? 'flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30' : 'h-6 w-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground disabled:opacity-30'}
                    disabled={idx === ingredients.length - 1}
                    aria-label={tx('Omlaag')}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  className="h-11 w-11 rounded-md hover:bg-destructive/10 flex items-center justify-center text-destructive"
                  aria-label={tx('Verwijderen')}
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
              );
            })}
          </div>

          {/* Allergenen — live afgeleid */}
          <div className="mt-5 pt-4 border-t border-border/60">
            <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tx('Allergenen')}
              </h3>
              <Button
                variant="outline"
                size="sm"
                className="min-h-[36px]"
                disabled={suggestMut.isPending}
                onClick={() =>
                  suggestVoor(
                    ingredients
                      .filter((i) => i.ingredient_id && i.naam.trim())
                      .map((i) => ({ id: i.ingredient_id as string, naam: i.naam.trim() })),
                  )
                }
              >
                {suggestMut.isPending ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-1" />
                )}
                {tx('Ontbrekende aanvullen')}
              </Button>
            </div>
            <AllergenenBadges
              allergenen={afgeleid.bevat}
              sporen={afgeleid.sporen}
              onbekend={afgeleid.onbekend}
            />
          </div>
        </Card>


        {/* Bereiding */}
        <Card className="p-5 sm:p-6 bg-card shadow-sm">
          <Label className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-3 block">
            {tx('Bereiding')}
          </Label>
          <Textarea
            value={bereiding}
            onChange={(e) => setInvoer({ ...invoer, bereiding: e.target.value })}
            placeholder={tx('Beschrijf de bereidingsstappen…\n\nBijv.\n1. Verwarm oven op 180°C\n2. Meng droge ingrediënten\n3. …')}
            rows={12}
            className="text-[15px] leading-relaxed"
          />
        </Card>

        {gebruiker ? (
          <section className="sticky bottom-[calc(0.75rem+var(--onderbalk)+var(--safe-bottom))] z-10 flex min-w-0 items-center justify-between gap-3 rounded-polar-lg border border-border bg-card px-3 py-2 shadow-sm">
            <span role="status" aria-live="polite" className={cn('flex min-w-0 items-center gap-2 text-sm', probleem ? 'text-destructive' : 'text-muted-foreground')}>
              {probleem ? <AlertTriangle className="h-4 w-4 shrink-0" /> :
                opslagStatus === 'bezig' ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> :
                <Check className={cn('h-4 w-4 shrink-0 text-primary', opslagStatus !== 'bewaard' && 'invisible')} />}
              {melding}
            </span>
            {conflict ? (
              <Button variant="outline" size="touch" onClick={() => {
                if (!window.confirm(t('receptOpslag.verwerpen'))) return;
                opslag.verwerp();
                navigate(`/kitchen/recipes/${id}`, { replace: true });
              }}>{t('receptOpslag.herladen')}</Button>
            ) : opslagStatus === 'fout' || opslagStatus === 'offline' ? (
              <Button size="touch" variant="outline" onClick={() => void opslag.opslaan()}>{tx('Opnieuw proberen')}</Button>
            ) : (
              <Button size="touch" disabled={afronden || !!fout} onClick={klaar}>{tx('Klaar')}</Button>
            )}
          </section>
        ) : (
          <div className={isMobile ? 'sticky bottom-[calc(1rem+var(--onderbalk))] z-10 flex min-w-0 justify-end gap-2 rounded-polar-lg border border-border bg-background [&>button]:min-w-0 [&>button]:flex-1' : 'flex flex-col sm:flex-row justify-end gap-3 sticky bottom-[calc(1rem+var(--onderbalk))]'}>
            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate(isEdit && id ? `/kitchen/recipes/${id}` : '/kitchen/recipes')}
              disabled={busy}
              className="min-h-[44px]"
            >
              {tx('Annuleren')}
            </Button>
            <Button size="lg" onClick={onSave} disabled={busy} className="min-h-[44px]">
              <Save className="h-4 w-4 mr-2" />
              {busy ? tx('Opslaan…') : tx('Opslaan')}
            </Button>
          </div>
        )}
      </div>

      <AllergenenEditDialog
        ingredient={editAllergenenId ? allergenenMap.get(editAllergenenId) ?? null : null}
        open={!!editAllergenenId}
        onOpenChange={(v) => !v && setEditAllergenenId(null)}
      />
    </SidebarLayout>

  );
}
