// A conservative cross-check for the food restrictions encountered in kitchen notes.
// Compare each instruction separately so a negation about fish cannot mask one lost about peanuts.
const allergeenTermen: Record<string, RegExp> = {
  pinda: /\b(pinda(?:s|kaas)?|peanuts?|cacahuetes?|cacahuates?|mani(?:es)?)\b/g,
  noten: /\b(noten|nuts?|tree nuts?|frutos? secos?|nueces|nuez)\b/g,
  amandel: /\b(amandel(?:en)?|almonds?|almendras?)\b/g,
  melk: /\b(melk|milk|leche)\b/g,
  zuivel: /\b(zuivel|dairy|lacteos?)\b/g,
  gluten: /\bgluten\b/g,
  tarwe: /\b(tarwe|wheat|trigo)\b/g,
  ei: /\b(ei|eieren|eggs?|huevos?)\b/g,
  soja: /\b(soja|soy|soya)\b/g,
  vis: /\b(vis|fish|pescados?)\b/g,
  garnaal: /\b(garnaal|garnalen|shrimps?|prawns?|gambas?|camarones?)\b/g,
  schaaldier: /\b(schaaldieren|crustaceans?|crustaceos?)\b/g,
  weekdier: /\b(weekdieren|mollus[ck]s?|moluscos?)\b/g,
  selderij: /\b(selderij|celery|apio)\b/g,
  mosterd: /\b(mosterd|mustard|mostaza)\b/g,
  sesam: /\b(sesam|sesame|sesamo|ajonjoli)\b/g,
  lupine: /\b(lupine|lupins?|altramuz|altramuces)\b/g,
  sulfiet: /\b(sulfiet(?:en)?|sulphites?|sulfites?|sulfitos?)\b/g,
};

function normaliseer(tekst: string) {
  return tekst.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’']/g, '')
    // Plant drinks translate to compounds in Dutch and to phrases with 'milk' in EN/ES.
    // Their names are not evidence that dairy is present.
    .replace(/\b(kokosmelk|coconut milk|leche de coco|havermelk|oat milk|leche de avena|rijstmelk|rice milk|leche de arroz)\b/g, 'plantdrink')
    .replace(/\b(sojamelk|soy(?:a)? milk|leche de so[jy]a)\b/g, 'soja plantdrink')
    .replace(/\b(amandelmelk|almond milk|leche de almendras?)\b/g, 'amandel plantdrink')
    // Nederlandse samenstellingen: het allergeen blijft een eigen woord, zodat de vertaling ('fish soup', 'nut bread') ermee overeenkomt.
    .replace(/\bvis(soep|bouillon|filet|burger|saus)\b/g, 'vis $1')
    .replace(/\bpinda(saus)\b/g, 'pinda $1')
    .replace(/\bnoten(brood|bar|mix|tapenade)\b/g, 'noten $1')
    .replace(/\bsesam(zaad|zaadjes|olie)\b/g, 'sesam $1')
    .replace(/\bso[jy]a(saus)\b/g, 'soja $1')
    .replace(/\b(?:eier|ei)(salade|geel)\b/g, 'ei $1')
    .replace(/\b(?:bleek|knol)selderij\b|\bbleekseldrij\b|\bceleriac\b|\bapionabo\b/g, 'selderij')
    .replace(/\b(melkpoeder|melkchocolade)\b/g, 'melk')
    .replace(/\b(geen|zonder|no|sin|without)\s+(toegevoegde|added|anadid[oa]s?)\b/g, '$1')
    .replace(/\b(gluten|melk|lactose|noten|pinda|zuivel|suiker|ei)[- ]?vrij(e)?\b/g, 'zonder $1')
    .replace(/\bglutenvrij\b/g, 'zonder gluten')
    .replace(/\b([a-z]+)[- ]free\b/g, 'without $1')
    // Spaans ontkent dubbel ('no cortes nada' = 'snijd niets'): binnen één zinsdeel telt dat als één ontkenning.
    .replace(/\b(no|nunca|jamas)\b((?:\s+(?!y\b|e\b|o\b|pero\b)[a-z]+){0,4}?)\s+(?:nada|nadie|nunca|jamas)\b/g, '$1$2');
}
function instructieSignaturen(tekst: string, splitsEn: boolean) {
  const delen = normaliseer(tekst)
    .replace(/(\d)[.,](?=\d)/g, '$1_')
    .split(splitsEn ? /[.!?;,:\n]+|\b(?:maar|but|pero|en|and|y)\b/ : /[.!?;,:\n]+|\b(?:maar|but|pero|and|y)\b/);
  return delen.flatMap(deel => {
    const ontkenningen = deel.match(/\b(?:geen|niet|zonder|nooit|niets|niks|niemand|no|nunca|jamas|nada|nadie|sin|not|dont|never|nothing|nobody|without|avoid|vermijd|evitar|evite|prohibido|prohibited|verboden|cannot|cant|mustnt|mag niet)\b/g)?.length ?? 0;
    const allergenen = Object.entries(allergeenTermen).filter(([,patroon]) => deel.match(patroon)).map(([naam]) => naam);
    const sporen = allergenen.length > 0 && /\b(sporen|traces?|trazas?)\b/.test(deel);
    const mogelijkeAanwezigheid = allergenen.length > 0 && /\b(kan|kunnen|mogelijk|may|might|puede|pueden|posible)\b/.test(deel);
    const minimum = /\b(minimaal|minstens|ten minste|minimum|at least|al menos|como minimo|minimo)\b/.test(deel);
    const maximum = /\b(maximaal|hoogstens|ten hoogste|maximum|at most|como maximo|maximo)\b/.test(deel);
    return ontkenningen || allergenen.length || minimum || maximum
      ? [{ontkenningen, allergenen, sporen, mogelijkeAanwezigheid, minimum, maximum}]
      : [];
  });
}
export function behoudtBeperkingen(bron: string, vertaald: string) {
  // 'en' joins Dutch clauses but is a preposition in Spanish. Compare both parses.
  const bronvarianten = [true, false].map(splitsEn => JSON.stringify(instructieSignaturen(bron, splitsEn)));
  return [true, false].some(splitsEn => bronvarianten.includes(JSON.stringify(instructieSignaturen(vertaald, splitsEn))));
}
