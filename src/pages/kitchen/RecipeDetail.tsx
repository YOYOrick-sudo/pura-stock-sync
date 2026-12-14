import { categorieLabel } from '@/lib/receptCategorieen';
import { tx, useTaalVersie } from '@/i18n/tx';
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
import { useKeukenVertaling } from '@/hooks/useKeukenVertaling';
import { KeukenVertalingInfo } from '@/components/kitchen/KeukenVertalingInfo';
import { KeukenVertaalStatus } from '@/components/kitchen/KeukenVertaalStatus';
import { keukenEenheidLabel } from '@/lib/keukenEenheid';
import { keukenOnvertaald } from '@/lib/keukenVertaalWeergave';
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
  useTaalVersie();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useRecipe(id);
  const createPrintJob = useCreatePrintJob();
  const deleteMut = useDeleteRecipe();
  const { data: allergenen } = useReceptAllergenen(id);
  const { data: koppelingen } = useVestigingKoppelingen('recept');
  const { isManager } = useRole();
  const vertaling = useKeukenVertaling('recept', data?.recipe.id, JSON.stringify([data?.recipe.name, data?.recipe.bereiding, data?.ingredients]), true);
  const vertaald = vertaling.actief && vertaling.taal !== 'nl';
  const origineel = (keys: (k: string) => boolean, bron: string) => vertaald ? <KeukenVertalingInfo bron={bron} fields={vertaling.fields.filter((f) => keys(f.key))} fout={vertaling.fout} /> : undefined;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printAantal, setPrintAantal] = useState(1);

  if (isLoading) {
    return (
      <SidebarLayout>
        <p className="py-2 text-center text-sm text-muted-foreground">{tx('Laden…')}</p>
      </SidebarLayout>
    );
  }

  if (!data?.recipe) {
    return (
      <SidebarLayout>
        <p className="py-2 text-center text-sm text-muted-foreground">{tx('Recept niet gevonden.')}</p>
      </SidebarLayout>
    );
  }

  const { recipe, ingredients } = data;

  const onDelete = async () => {
    try {
      await deleteMut.mutateAsync(recipe.id);
      toast.success(tx('Recept verwijderd'));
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
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {tx('Recepten')}
        </button>

        <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="flex items-center gap-1 text-xl font-semibold text-foreground">{toonNaam(vertaling.tekst('recipe.name', recipe.name))}{origineel((k) => k === 'recipe.name', recipe.name)}</p>
            {vertaald && <KeukenVertaalStatus taal={vertaling.taal} bezig={vertaling.bezig} fout={vertaling.fout} onvertaald={keukenOnvertaald(vertaling.fields)} />}
            <div className="flex flex-wrap gap-2">
              {recipe.category && <Badge variant="secondary">{categorieLabel(recipe.category)}</Badge>}
              <Badge variant="outline">{recipe.type === 'halffabricaat' ? tx('Halffabricaat') : tx('Recept')}</Badge>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:shrink-0">
            <Button type="button" variant="outline" size="touch" onClick={() => navigate(`/kitchen/recipes/${recipe.id}/bewerken`)}>
              <SquarePen aria-hidden />
              {tx('Bewerken')}
            </Button>
            <Popover open={printOpen} onOpenChange={setPrintOpen}>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" size="touch" disabled={createPrintJob.isPending}>
                  <Printer aria-hidden />
                  {tx('Printen')}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-56 space-y-4 p-4">
                <p className="text-sm font-semibold text-foreground">{tx('Aantal stickers')}</p>
                <div className="flex items-center justify-center gap-2">
                  <Button type="button" variant="outline" size="touch-icon" aria-label={tx('Minder')} disabled={printAantal <= 1} onClick={() => setPrintAantal((n) => Math.max(1, n - 1))}>
                    <Minus aria-hidden />
                  </Button>
                  <span className="w-12 text-center text-sm font-semibold tabular-nums">{printAantal}</span>
                  <Button type="button" variant="outline" size="touch-icon" aria-label={tx('Meer')} disabled={printAantal >= 20} onClick={() => setPrintAantal((n) => Math.min(20, n + 1))}>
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
                  {printAantal > 1 ? tx('Print {{v0}}', { v0: printAantal }) : tx('Print')}
                </Button>
              </PopoverContent>
            </Popover>
            <Button type="button" variant="ghost" size="touch" className="text-destructive hover:text-destructive" onClick={() => setConfirmOpen(true)}>
              <Trash2 aria-hidden />
              {tx('Verwijderen')}
            </Button>
          </div>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <Card>
              <Sectiekop titel={tx('Ingrediënten')} teller={ingredients.length || undefined} actie={ingredients.length ? origineel((k) => k.startsWith('ingredient.'), ingredients.map((i) => i.naam).join('\n')) : undefined} />
              {ingredients.length === 0 ? (
                <p className="px-4 py-2 text-sm text-muted-foreground lg:px-6">{tx('Geen ingrediënten.')}</p>
              ) : (
                <ul>
                  {ingredients.map((ing) => {
                    const qty = [ing.hoeveelheid, vertaald ? keukenEenheidLabel(ing.eenheid, vertaling.taal) : ing.eenheid].filter((v) => v && v.toString().trim().length > 0).join(' ').trim();
                    return (
                      <li key={ing.id} className="flex min-h-12 items-center justify-between gap-2 border-b border-border px-4 py-2 last:border-b-0 lg:px-6">
                        <span className="text-sm text-foreground">{vertaling.tekst(`ingredient.${ing.id}`, ing.naam)}</span>
                        <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{qty || '—'}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card>
              <Sectiekop titel={tx('Bereiding')} actie={recipe.bereiding ? origineel((k) => k === 'recipe.bereiding', recipe.bereiding) : undefined} />
              {recipe.bereiding ? (
                <p className="whitespace-pre-wrap px-4 py-2 text-sm text-foreground lg:px-6">{vertaling.tekst('recipe.bereiding', recipe.bereiding)}</p>
              ) : (
                <p className="px-4 py-2 text-sm text-muted-foreground lg:px-6">{tx('Geen bereiding.')}</p>
              )}
            </Card>
          </div>

          <div className="space-y-4 lg:sticky lg:top-3">
            <Card>
              <Sectiekop titel={tx('Kenmerken')} />
              <Kenmerk label={tx('Categorie')}>{recipe.category ? categorieLabel(recipe.category) : '—'}</Kenmerk>
              <Kenmerk label={tx('Type')}>{recipe.type === 'halffabricaat' ? tx('Halffabricaat') : tx('Recept')}</Kenmerk>
              <Kenmerk label={tx('THT')}><span className="tabular-nums">{recipe.tht_dagen} d</span></Kenmerk>
              {recipe.porties != null && <Kenmerk label={tx('Porties')}><span className="tabular-nums">{recipe.porties}</span></Kenmerk>}
              {recipe.arbeid_minuten != null && <Kenmerk label={tx('Arbeid')}><span className="tabular-nums">{tx('{{v0}} min', { v0: recipe.arbeid_minuten })}</span></Kenmerk>}
              <Kenmerk label={tx('Vestigingen')}>
                <VestigingToggles
                  soort="recept"
                  id={recipe.id}
                  actieve={koppelingen?.get(recipe.id) ?? LEEG}
                  disabled={!isManager}
                />
              </Kenmerk>
              <Kenmerk label={tx('Allergenen')}>
                <div className="space-y-2">
                  <AllergenenBadges
                    className="justify-end"
                    allergenen={allergenen?.allergenen ?? []}
                    sporen={allergenen?.sporen ?? []}
                    onbekend={allergenen?.onbekende_ingredienten ?? 0}
                  />
                  {allergenen?.allergenen_notitie && (
                    <p className="text-xs text-muted-foreground">{vertaling.tekst('recipe.allergenen_notitie', allergenen.allergenen_notitie)}</p>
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
            <AlertDialogTitle>{tx('Recept verwijderen?')}</AlertDialogTitle>
            <AlertDialogDescription>
              {tx('"{{v0}}" wordt uit de lijst verwijderd. Deze actie kan niet vanuit de app ongedaan gemaakt worden.', { v0: recipe.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMut.isPending}>{tx('Annuleren')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={onDelete}
              disabled={deleteMut.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMut.isPending ? tx('Verwijderen…') : tx('Verwijderen')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarLayout>
  );
}

export { formatIngredient };
