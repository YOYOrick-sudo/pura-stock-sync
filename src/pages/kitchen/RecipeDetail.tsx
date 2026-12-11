import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ChevronLeft, Minus, Plus, Printer, SquarePen, Trash2 } from 'lucide-react';
import { useRecipe, useDeleteRecipe } from '@/hooks/useRecipes';
import { useCreatePrintJob } from '@/hooks/usePrintJobs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from 'sonner';
import { AllergenenBadges } from '@/components/kitchen/AllergenenBadges';
import { useReceptAllergenen } from '@/hooks/useAllergenen';
import { MethodesKaart } from '@/components/kitchen/MethodesKaart';
import { VestigingToggles } from '@/components/kitchen/VestigingKoppeling';
import { useVestigingKoppelingen } from '@/hooks/useVestigingKoppeling';
import { useRole } from '@/hooks/useRole';
import { Sectiekop } from '@/components/pura/canoniek';
import { toonNaam } from '@/lib/receptCategorieen';

const LEEG = new Set<string>();

function formatIngredient(hoeveelheid?: string | null, eenheid?: string | null, naam?: string) {
  return `${hoeveelheid ?? ''} ${eenheid ?? ''} ${naam ?? ''}`.replace(/\s+/g, ' ').trim();
}

function Kenmerk({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-2 border-b border-border px-4 py-2 last:border-b-0 lg:px-6">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="min-w-0 text-right text-sm text-foreground">{children}</div>
    </div>
  );
}

export default function RecipeDetail() {
  const mt = useMidslandVertaling();

  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useRecipe(id);
  const createPrintJob = useCreatePrintJob();
  const deleteMut = useDeleteRecipe();
  const { data: allergenen } = useReceptAllergenen(id);
  const { data: koppelingen } = useVestigingKoppelingen('recept');
  const { isManager } = useRole();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printAantal, setPrintAantal] = useState(1);

  if (isLoading) {
    return (
      <SidebarLayout>
        <p className="py-2 text-center text-sm text-muted-foreground">{mt("Laden…")}</p>
      </SidebarLayout>
    );
  }

  if (!data?.recipe) {
    return (
      <SidebarLayout>
        <p className="py-2 text-center text-sm text-muted-foreground">{mt("Recept niet gevonden.")}</p>
      </SidebarLayout>
    );
  }

  const { recipe, ingredients } = data;

  const onDelete = async () => {
    try {
      await deleteMut.mutateAsync(recipe.id);
      toast.success(mt("Recept verwijderd"));
      navigate('/kitchen/recipes');
    } catch (e: any) {
      toast.error('Verwijderen mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  return (
    <SidebarLayout>
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/kitchen/recipes')}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />{mt("\n          Recepten\n        ")}</button>

        <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-xl font-semibold text-foreground">{toonNaam(recipe.name)}</p>
            <div className="flex flex-wrap gap-2">
              {recipe.category && <Badge variant="secondary">{recipe.category}</Badge>}
              <Badge variant="outline">{recipe.type === 'halffabricaat' ? mt("Halffabricaat") : mt("Recept")}</Badge>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:shrink-0">
            <Button type="button" variant="outline" size="touch" onClick={() => navigate(`/kitchen/recipes/${recipe.id}/bewerken`)}>
              <SquarePen aria-hidden />{mt("\n              Bewerken\n            ")}</Button>
            <Popover open={printOpen} onOpenChange={setPrintOpen}>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" size="touch" disabled={createPrintJob.isPending}>
                  <Printer aria-hidden />{mt("\n                  Printen\n                ")}</Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-56 space-y-4 p-4">
                <p className="text-sm font-semibold text-foreground">{mt("Aantal stickers")}</p>
                <div className="flex items-center justify-center gap-2">
                  <Button type="button" variant="outline" size="touch-icon" aria-label={mt("Minder")} disabled={printAantal <= 1} onClick={() => setPrintAantal((n) => Math.max(1, n - 1))}>
                    <Minus aria-hidden />
                  </Button>
                  <span className="w-12 text-center text-sm font-semibold tabular-nums">{printAantal}</span>
                  <Button type="button" variant="outline" size="touch-icon" aria-label={mt("Meer")} disabled={printAantal >= 20} onClick={() => setPrintAantal((n) => Math.min(20, n + 1))}>
                    <Plus aria-hidden />
                  </Button>
                </div>
                <Button
                  type="button"
                  size="touch"
                  className="w-full"
                  disabled={createPrintJob.isPending}
                  onClick={() => {
                    createPrintJob.mutate({
                      id: recipe.id,
                      name: recipe.name,
                      tht_dagen: recipe.tht_dagen,
                      aantal: printAantal,
                    });
                    setPrintOpen(false);
                    setPrintAantal(1);
                  }}
                >
                  <Printer aria-hidden />
                  {printAantal > 1 ? `Print ${printAantal}` : mt("Print")}
                </Button>
              </PopoverContent>
            </Popover>
            <Button type="button" variant="ghost" size="touch" className="text-destructive hover:text-destructive" onClick={() => setConfirmOpen(true)}>
              <Trash2 aria-hidden />{mt("\n              Verwijderen\n            ")}</Button>
          </div>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <Card>
              <Sectiekop titel={mt("Ingrediënten")} teller={ingredients.length || undefined} />
              {ingredients.length === 0 ? (
                <p className="px-4 py-2 text-sm text-muted-foreground lg:px-6">{mt("Geen ingrediënten.")}</p>
              ) : (
                <ul>
                  {ingredients.map((ing) => {
                    const qty = [ing.hoeveelheid, ing.eenheid].filter((v) => v && v.toString().trim().length > 0).join(' ').trim();
                    return (
                      <li key={ing.id} className="flex min-h-12 items-center justify-between gap-2 border-b border-border px-4 py-2 last:border-b-0 lg:px-6">
                        <span className="text-sm text-foreground">{ing.naam}</span>
                        <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{qty || '—'}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card>
              <Sectiekop titel={mt("Bereiding")} />
              {recipe.bereiding ? (
                <p className="whitespace-pre-wrap px-4 py-2 text-sm text-foreground lg:px-6">{recipe.bereiding}</p>
              ) : (
                <p className="px-4 py-2 text-sm text-muted-foreground lg:px-6">{mt("Geen bereiding.")}</p>
              )}
            </Card>
          </div>

          <div className="space-y-4 lg:sticky lg:top-3">
            <Card>
              <Sectiekop titel={mt("Kenmerken")} />
              <Kenmerk label={mt("Categorie")}>{recipe.category || '—'}</Kenmerk>
              <Kenmerk label={mt("Type")}>{recipe.type === 'halffabricaat' ? mt("Halffabricaat") : mt("Recept")}</Kenmerk>
              <Kenmerk label={mt("THT")}><span className="tabular-nums">{recipe.tht_dagen} d</span></Kenmerk>
              {recipe.porties != null && <Kenmerk label={mt("Porties")}><span className="tabular-nums">{recipe.porties}</span></Kenmerk>}
              {recipe.arbeid_minuten != null && <Kenmerk label={mt("Arbeid")}><span className="tabular-nums">{recipe.arbeid_minuten}{mt(" min")}</span></Kenmerk>}
              <Kenmerk label={mt("Vestigingen")}>
                <VestigingToggles
                  soort="recept"
                  id={recipe.id}
                  actieve={koppelingen?.get(recipe.id) ?? LEEG}
                  disabled={!isManager}
                />
              </Kenmerk>
              <Kenmerk label={mt("Allergenen")}>
                <div className="space-y-2">
                  <AllergenenBadges
                    className="justify-end"
                    allergenen={allergenen?.allergenen ?? []}
                    sporen={allergenen?.sporen ?? []}
                    onbekend={allergenen?.onbekende_ingredienten ?? 0}
                  />
                  {allergenen?.allergenen_notitie && (
                    <p className="text-xs text-muted-foreground">{allergenen.allergenen_notitie}</p>
                  )}
                </div>
              </Kenmerk>
            </Card>

            <MethodesKaart receptId={recipe.id} kanBeheren={isManager} />
          </div>
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{mt("Recept verwijderen?")}</AlertDialogTitle>
            <AlertDialogDescription>
              "{recipe.name}{mt("\" wordt uit de lijst verwijderd. Deze actie kan niet vanuit de app ongedaan gemaakt worden.\n            ")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMut.isPending}>{mt("Annuleren")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={onDelete}
              disabled={deleteMut.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMut.isPending ? mt("Verwijderen…") : mt("Verwijderen")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarLayout>
  );
}

export { formatIngredient };
