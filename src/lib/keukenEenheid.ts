/** Leesbare eenheid in de schermtaal; alleen weergave. Hoeveelheid en opgeslagen eenheid blijven origineel. */
const EENHEDEN: Record<string, [en: string, es: string]> = {
  st: ['pc', 'ud'],
  stuk: ['pc', 'ud'],
  stuks: ['pcs', 'uds'],
  el: ['tbsp', 'cda'],
  tl: ['tsp', 'cdta'],
  bos: ['bunch', 'manojo'],
  stengels: ['stalks', 'tallos'],
  zakjes: ['sachets', 'sobres'],
  gr: ['g', 'g'],
  gram: ['g', 'g'],
  liter: ['l', 'l'],
  ltr: ['l', 'l'],
  bak: ['container', 'bandeja'],
  bakje: ['small container', 'bandejita'],
  zak: ['bag', 'bolsa'],
  pakje: ['pack', 'paquete'],
  portie: ['portion', 'ración'],
  batch: ['batch', 'lote'],
  recept: ['recipe', 'receta'],
  bakken: ['containers', 'bandejas'],
  zakken: ['bags', 'bolsas'],
  porties: ['portions', 'raciones'],
};

export function keukenEenheidLabel(eenheid: string | null | undefined, taal: string): string {
  const bron = (eenheid ?? '').trim();
  if (!bron || (taal !== 'en' && taal !== 'es')) return bron;
  const rij = EENHEDEN[bron.toLowerCase()];
  return rij ? rij[taal === 'en' ? 0 : 1] : bron;
}
