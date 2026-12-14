import { tx, useTaalVersie } from '@/i18n/tx';
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ZoekVeld } from '@/components/pura/lijst';
import { LegeStaatBlok } from '@/components/pura/canoniek';
import { VestigingToggles } from '@/components/kitchen/VestigingKoppeling';
import { useMijnVestiging, useVestigingKoppelingen, type Vestiging } from '@/hooks/useVestigingKoppeling';
import { useRole } from '@/hooks/useRole';
import { useRecipes, type Recipe } from '@/hooks/useRecipes';
import { useKeukenReceptTitels } from '@/hooks/useKeukenReceptTitels';
import { receptTitelVersie } from '@/lib/receptTitelVersie';
import { KeukenVertaalStatus } from '@/components/kitchen/KeukenVertaalStatus';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import {
  categorieKeuzes,
  categorieLabel,
  icoonVoorCategorie,
  resultaatTekst,
  pastBijZoekterm,
  sorteerOpNaam,
  toonNaam,
  filterOpSoort,
  thtAfwijking,
  beginLetter,
  type ReceptSoort,
  type CategorieKeuze,
} from '@/lib/receptCategorieen';

const LEEG = new Set<string>();
// Kolommen: naam | categorie? | ingrediënten | THT | vestigingen?
const KOLOMMEN = {
  alles: 'lg:grid-cols-[minmax(0,1fr)_10.5rem_3.5rem_3.5rem_5.5rem]',
  zonderVestiging: 'lg:grid-cols-[minmax(0,1fr)_10.5rem_3.5rem_3.5rem]',
  zonderCategorie: 'lg:grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_5.5rem]',
  kaal: 'lg:grid-cols-[minmax(0,1fr)_3.5rem_3.5rem]',
} as const;
function kolommen(categorie: boolean, vestiging: boolean) {
  if (categorie && vestiging) return KOLOMMEN.alles;
  if (categorie) return KOLOMMEN.zonderVestiging;
  if (vestiging) return KOLOMMEN.zonderCategorie;
  return KOLOMMEN.kaal;
}

const SOORT_KEUZES: { label: string; value: ReceptSoort }[] = [
  { label: 'recepten.soortRecept', value: 'recept' },
  { label: 'recepten.soortBasis', value: 'basis' },
];

const VESTIGING_KEUZES: { label: string; value: Vestiging | null }[] = [
  { label: 'recepten.alle', value: null },
  { get label() { return tx('West'); }, value: 'West' },
  { get label() { return tx('Midsland'); }, value: 'Midsland' },
];

function CategorieKnop({
  keuze,
  actief,
  onKies,
}: {
  keuze: CategorieKeuze;
  actief: boolean;
  onKies: () => void;
}) {
  const Icoon = keuze.icoon;
  return (
    <button
      type="button"
      aria-current={actief ? 'true' : undefined}
      onClick={onKies}
      className={cn(
        'flex w-full items-start gap-2 rounded-polar-sm border-l-2 px-2 py-2 text-left text-sm',
        actief ? 'border-primary bg-primary/10 text-primary' : 'border-transparent text-foreground hover:bg-muted',
      )}
    >
      <Icoon className={cn('mt-0.5 h-4 w-4 shrink-0', actief ? 'text-primary' : 'text-muted-foreground')} aria-hidden />
      <span className="min-w-0 flex-1 leading-tight">{keuze.label}</span>
      <span className="shrink-0 text-xs tabular-nums leading-tight text-muted-foreground">{keuze.aantal}</span>
    </button>
  );
}

function CategorieIcoon({ category }: { category: string }) {
  const Icoon = icoonVoorCategorie(category);
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-polar-sm bg-muted">
      <Icoon className="h-4 w-4 text-muted-foreground" aria-hidden />
      <span className="sr-only">{categorieLabel(category)}</span>
    </span>
  );
}

function IngredientenCel({ aantal }: { aantal: number }) {
  useTaalVersie();
  if (aantal <= 0) return <span aria-hidden />;
  return <span className="block text-right text-xs tabular-nums text-muted-foreground" title={tx('{{v0}} ingrediënten', { v0: aantal })}>{aantal}</span>;
}

function ReceptRij({
  recipe,
  titel,
  vestigingen,
  togglesUit,
  toonCategorie,
  toonVestigingen,
  onOpen,
}: {
  recipe: Recipe;
  /** Getoonde titel; de opgeslagen naam blijft in recipe.name. */
  titel: string;
  vestigingen: Set<string>;
  togglesUit: boolean;
  toonCategorie: boolean;
  toonVestigingen: boolean;
  onOpen: () => void;
}) {
  useTaalVersie();
  const open = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };
  const naam = toonNaam(titel);
  const categorieTekst = categorieLabel(recipe.category);
  const tht = thtAfwijking(recipe.tht_dagen);
  const aantal = recipe.ingredient_count ?? 0;
  const toggles = <VestigingToggles soort="recept" id={recipe.id} actieve={vestigingen} disabled={togglesUit} />;

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={open}
        className={cn('hidden h-11 cursor-pointer items-center gap-2 border-b border-border px-4 hover:bg-muted lg:grid lg:px-6', kolommen(toonCategorie, toonVestigingen))}
      >
        <span className="flex min-w-0 items-center gap-2">
          {!toonCategorie && <CategorieIcoon category={recipe.category} />}
          <span className="truncate text-base font-medium text-foreground" title={naam}>{naam}</span>
        </span>
        {toonCategorie && (
          <span className="flex min-w-0 items-center gap-2 overflow-hidden text-sm text-muted-foreground">
            <CategorieIcoon category={recipe.category} />
            <span className="min-w-0 truncate whitespace-nowrap" title={categorieTekst}>{categorieTekst}</span>
          </span>
        )}
        <IngredientenCel aantal={aantal} />
        <span className="text-right text-sm font-medium tabular-nums text-foreground" title={tht ? tx('Afwijkende houdbaarheid') : undefined}>{tht}</span>
        {toonVestigingen && <span className="flex justify-end">{toggles}</span>}
      </div>
      <div className="flex items-center gap-2 border-b border-border px-4 py-2 last:border-b-0 lg:hidden">
        <div
          role="button"
          tabIndex={0}
          onClick={onOpen}
          onKeyDown={open}
          className="flex min-h-12 min-w-0 flex-1 items-center gap-2 text-left"
        >
          <CategorieIcoon category={recipe.category} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">{naam}</span>
            <span className="block truncate whitespace-nowrap text-xs text-muted-foreground">
              {[
                toonCategorie ? categorieTekst : null,
                aantal > 0 ? (aantal === 1 ? '1 ingr.' : `${aantal} ingr.`) : null,
                tht ? `THT ${tht}` : null,
              ].filter(Boolean).join(' · ')}
            </span>
          </span>
        </div>
        {toonVestigingen && toggles}
      </div>
    </>
  );
}

export default function Recipes() {
  const taal = useTaalVersie();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [vestiging, setVestiging] = useState<Vestiging | null>(null);
  const [categorieOpen, setCategorieOpen] = useState(false);
  const [soort, setSoort] = useState<ReceptSoort>('recept');

  const { data: alleRecipes = [], isLoading } = useRecipes('', null);
  const { data: mijnVestiging } = useMijnVestiging();
  const { data: koppelingen, isLoading: koppelingenLaden } = useVestigingKoppelingen('recept');
  const { isManager } = useRole();
  const titels = useKeukenReceptTitels(useMemo(() => receptTitelVersie(alleRecipes), [alleRecipes]));
  const titel = titels.titel;

  useEffect(() => {
    if (mijnVestiging === 'West' || mijnVestiging === 'Midsland') {
      setVestiging(mijnVestiging);
    }
  }, [mijnVestiging]);

  const naVestiging = useMemo(() => {
    if (!vestiging) return alleRecipes;
    return alleRecipes.filter((recept) => koppelingen?.get(recept.id)?.has(vestiging));
  }, [alleRecipes, vestiging, koppelingen]);

  const naZoeken = useMemo(
    () => filterOpSoort(naVestiging, soort, search).filter((recept) => pastBijZoekterm(recept, search, titel(recept))),
    [naVestiging, soort, search, titel],
  );

  const keuzes = useMemo(() => categorieKeuzes(naZoeken, category), [naZoeken, category, taal]);
  const gekozen = keuzes.find((keuze) => keuze.naam === category) ?? keuzes[0];

  const recipes = useMemo(() => {
    const binnen = category
      ? naZoeken.filter((recept) => (recept.category ?? '').trim() === category)
      : naZoeken;
    return sorteerOpNaam(binnen, (r) => titel(r), titels.actief ? titels.taal : 'nl');
  }, [naZoeken, category, titel, titels.actief, titels.taal]);

  const kiesCategorie = (naam: string | null) => {
    setCategory(naam);
    setCategorieOpen(false);
  };

  const toonCategorie = !category;
  const toonVestigingen = !vestiging;
  const rijen = useMemo(() => {
    const uit: ({ letter: string } | { recipe: Recipe })[] = [];
    let vorige = '';
    for (const recipe of recipes) {
      const letter = beginLetter(titel(recipe));
      if (letter !== vorige) { uit.push({ letter }); vorige = letter; }
      uit.push({ recipe });
    }
    return uit;
  }, [recipes, titel]);

  const wachtOpVestiging = !!vestiging && koppelingenLaden;
  const GekozenIcoon = gekozen.icoon;

  return (
    <SidebarLayout>
      <div className="flex items-start gap-2">
        <nav aria-label={tx('Categorieën')} className="sticky top-3 hidden max-h-[calc(100dvh-5.5rem)] w-60 shrink-0 flex-col lg:flex">
          <p className="px-2 py-2 text-sm font-semibold text-foreground">{tx('Categorieën')}</p>
          <Card className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 py-2">
            {keuzes.map((keuze) => (
              <CategorieKnop
                key={keuze.naam ?? 'alle'}
                keuze={keuze}
                actief={keuze.naam === category}
                onKies={() => kiesCategorie(keuze.naam)}
              />
            ))}
          </Card>
        </nav>

        <div className="min-w-0 flex-1 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 gap-2">
                <div className="min-w-0 flex-1">
                  <ZoekVeld waarde={search} onChange={setSearch} placeholder={t('recepten.zoek')} />
                </div>
                <Button type="button" size="touch-icon" className="shrink-0 sm:hidden" aria-label={t('recepten.nieuw')} onClick={() => navigate('/kitchen/recipes/nieuw')}>
                  <Plus aria-hidden />
                </Button>
              </div>
              <div role="group" aria-label={tx('Soort')} className="flex h-11 w-full shrink-0 items-center rounded-polar-lg bg-muted p-1 sm:w-auto">
                {SOORT_KEUZES.map((optie) => {
                  const actief = soort === optie.value;
                  return (
                    <button
                      key={optie.value}
                      type="button"
                      aria-pressed={actief}
                      onClick={() => setSoort(optie.value)}
                      className={cn(
                        'h-full flex-1 rounded-polar-md px-3 text-sm font-medium sm:flex-none',
                        actief ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {t(optie.label)}
                    </button>
                  );
                })}
              </div>
              <div role="group" aria-label={t('recepten.vestiging')} className="flex h-11 w-full shrink-0 items-center rounded-polar-lg bg-muted p-1 sm:w-auto">
                {VESTIGING_KEUZES.map((optie) => {
                  const actief = vestiging === optie.value;
                  return (
                    <button
                      key={optie.label.startsWith('recepten.') ? t(optie.label) : optie.label}
                      type="button"
                      aria-pressed={actief}
                      onClick={() => setVestiging(optie.value)}
                      className={cn(
                        'h-full flex-1 rounded-polar-md px-3 text-sm font-medium sm:flex-none',
                        actief ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {optie.label.startsWith('recepten.') ? t(optie.label) : optie.label}
                    </button>
                  );
                })}
              </div>
              <Button type="button" size="touch" className="hidden shrink-0 sm:inline-flex" onClick={() => navigate('/kitchen/recipes/nieuw')}>
                <Plus aria-hidden />
                {tx('Nieuw recept')}
              </Button>
            </div>

            <Sheet open={categorieOpen} onOpenChange={setCategorieOpen}>
              <Button
                type="button"
                variant="outline"
                size="touch"
                className="h-auto min-h-11 w-full justify-between whitespace-normal py-2 lg:hidden"
                onClick={() => setCategorieOpen(true)}
              >
                <span className="flex min-w-0 items-center gap-2 text-left">
                  <GekozenIcoon aria-hidden />
                  <span className="whitespace-normal">{gekozen.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-xs tabular-nums text-muted-foreground">{gekozen.aantal}</span>
                  <ChevronDown aria-hidden />
                </span>
              </Button>
              <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>{t('recepten.categorieen')}</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-2">
                  {keuzes.map((keuze) => (
                    <CategorieKnop
                      key={keuze.naam ?? 'alle'}
                      keuze={keuze}
                      actief={keuze.naam === category}
                      onKies={() => kiesCategorie(keuze.naam)}
                    />
                  ))}
                </div>
              </SheetContent>
            </Sheet>

            <p className="text-sm text-muted-foreground">{resultaatTekst(recipes.length, category)}</p>
            {titels.actief && <KeukenVertaalStatus taal={titels.taal} bezig={titels.bezig} fout={titels.fout} />}
          </div>

          {isLoading || wachtOpVestiging ? (
            <p className="py-2 text-center text-sm text-muted-foreground">{t('mep.laden')}</p>
          ) : recipes.length === 0 ? (
            <LegeStaatBlok tekst={search.trim() || category ? t('recepten.leegKeuze') : t('recepten.leeg')} />
          ) : (
            <Card className="lg:max-h-[calc(100dvh-12rem)] lg:overflow-y-auto">
              <div className={cn('sticky top-0 z-10 hidden h-11 items-center gap-2 border-b border-border bg-card px-4 text-xs text-muted-foreground lg:grid lg:px-6', kolommen(toonCategorie, toonVestigingen))}>
                <span>{t('recepten.naam')}</span>
                {toonCategorie && <span>{t('recepten.categorie')}</span>}
                <span className="text-right">{tx('Ingr.')}</span>
                <span className="text-right">{tx('THT')}</span>
                {toonVestigingen && <span className="text-right">{t('recepten.vestigingen')}</span>}
              </div>
              {rijen.map((rij) =>
                'letter' in rij ? (
                  <div key={`letter-${rij.letter}`} className="border-b border-border bg-muted px-4 py-1 text-xs font-semibold text-muted-foreground lg:sticky lg:top-11 lg:z-[5] lg:px-6">
                    {rij.letter}
                  </div>
                ) : (
                  <ReceptRij
                    key={rij.recipe.id}
                    recipe={rij.recipe}
                    titel={titel(rij.recipe)}
                    vestigingen={koppelingen?.get(rij.recipe.id) ?? LEEG}
                    togglesUit={!isManager}
                    toonCategorie={toonCategorie}
                    toonVestigingen={toonVestigingen}
                    onOpen={() => navigate(`/kitchen/recipes/${rij.recipe.id}`)}
                  />
                ),
              )}
            </Card>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
