/** Conservative phrase-level lexical checks; unknown semantics need independent model review. */
export const normaal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const woorden: Record<string, string[]> = {
 pinda:['pinda','pindas','pindakaas','pindasaus','peanut','peanuts','cacahuete','cacahuetes','mani'],
 melk:['melk','melkchocolade','melkpoeder','milk','leche','zuivel','dairy','lacteos'],
 noten:['noten','nuts','frutos secos'], gluten:['gluten'], ei:['ei','eieren','eiersalade','eigeel','egg','eggs','huevo','huevos'],
 soja:['soja','soya','sojasaus','soyasaus','soy','sojamelk'], sesam:['sesam','sesamzaad','sesamolie','sesame','sesamo'], vis:['vis','vissoep','visburger','visfilet','vissaus','visbouillon','fish','pescado'],
 ui:['ui','uien','lenteui','lenteuitjes','onion','onions','scallion','scallions','cebolla','cebollas','cebolleta','cebolletas'],
 paksoi:['paksoi','pak choi','pak choy','bok choi','bok choy','pakchoi'],
 chineseKool:['chinese kool','chinese cabbage','napa cabbage','col china','repollo chino'],
 selderij:['selderij','bleekselderij','bleekseldrij','knolselderij','celery','celeriac','apio','apionabo'], tahini:['tahini'], kokos:['kokosmelk','coconut milk','leche de coco'],
 toevoegen:['toevoegen','voeg','add','anadir','anade','anadas','anada','anadan','agregar','agrega','agregues','agregue','agreguen'], verwarmen:['verwarmen','verwarm','opwarmen','verhitten','verhit','heat','reheat','calentar','calienta','calientes','calienten','recalentar'],
 koelen:['koel','koelen','afkoelen','cool','chill','enfriar','enfria','enfries','enfrie','refrigerar','refrigeres','refrigere'],
 bewaren:['bewaren','bewaar','store','keep','conservar','conserves','conserve','guardar','guardes','guarde','almacenar','almacenes','almacene'], gebruiken:['gebruiken','gebruik','use','usar','uses','utilizar','utilices','utilice'],
};
function heeft(s: string, woorden: string[]) {
 return woorden.some(w => new RegExp(`(?:^|[^a-z])${w}(?:$|[^a-z])`).test(s));
}
const negatief=(s:string)=>heeft(s,['geen','niet','zonder','nooit','niets','niks','niemand','no','sin','nunca','nada','nadie','not','without','never','nothing','nobody','dont']) || /don['’]t/.test(s);
export const frases=(s:string)=>s.split(/\n|;|(?<!\d)[.!?](?:\s|$)/).map(normaal).map(s=>s.replace(/coconut milk|leche de coco/g,'kokosmelk').replace(/soya? milk|leche de soja/g,'sojamelk').replace(/almond milk|leche de almendras?/g,'amandelmelk').replace(/oat milk|leche de avena/g,'havermelk').replace(/rice milk|leche de arroz/g,'rijstmelk').replace(/\bwarm\s+(?:te\s+)?maken\b/g,'opwarmen').replace(/\bmaak\b([^.]*?)\bwarm\b/g,'opwarmen$1').replace(/\bwarm\b([^.]*?)\bop\b/g,'opwarmen$1').trim()).filter(Boolean);
export function eenheidsParen(s:string):string[] {
 const units:Record<string,string>={uur:'hour',uren:'hour',hour:'hour',hours:'hour',hora:'hour',horas:'hour',u:'hour',min:'minute',minuut:'minute',minuten:'minute',minute:'minute',minutes:'minute',minuto:'minute',minutos:'minute',gram:'g',grams:'g',gramo:'g',gramos:'g',g:'g',kg:'kg',kilogram:'kg',kilograms:'kg',kilogramos:'kg',ml:'ml',milliliter:'ml',milliliters:'ml',mililitros:'ml',cl:'cl',l:'l',liter:'l',liters:'l',litro:'l',litros:'l',c:'c',f:'f'};
 return [...normaal(s).matchAll(/(\d+(?:[.,]\d+)?|[½¼¾])\s*(?:°\s*)?(kilogramos|kilograms|kilogram|milliliters|milliliter|mililitros|minuten|minutes|minutos|minuut|minute|minuto|gramos|grams|gramo|gram|hours|horas|hour|hora|uren|uur|liters|litros|liter|litro|kg|ml|cl|min|g|l|u|c|f)\b/g)].map(m=>`${m[1].replace(',','.')}:${units[m[2]]}`);
}
export function betekenisFouten(bron:string, doel:string):string[] {
 const fouten:string[]=[]; const a=frases(bron), b=frases(doel);
 if(a.length!==b.length) return ['instructies'];
 if(JSON.stringify(eenheidsParen(bron))!==JSON.stringify(eenheidsParen(doel))) fouten.push('hoeveelheid/eenheid');
 for(let i=0;i<a.length;i++) {
  if(JSON.stringify(eenheidsParen(a[i]))!==JSON.stringify(eenheidsParen(b[i]))) fouten.push(`hoeveelheid/eenheid ${i+1}`);
  if(negatief(a[i])!==negatief(b[i])) fouten.push(`verbod ${i+1}`);
  for(const [k,v] of Object.entries(woorden)) {
   // Operational verb equivalence is essential on prohibitions, ingredients on every phrase.
   const actie=['toevoegen','verwarmen','koelen','bewaren','gebruiken'].includes(k);
   if((!actie||negatief(a[i])||negatief(b[i]))&&heeft(a[i],v)!==heeft(b[i],v)) fouten.push(`${k} ${i+1}`);
  }
  const claims=['allergen free','allergenvrij','libre de alergenos','safe to eat','veilig om te eten','seguro para comer'];
  if(heeft(b[i],claims)&&!negatief(b[i])&&!heeft(a[i],claims)) fouten.push(`nieuwe veiligheidsclaim ${i+1}`);
 }
 return [...new Set(fouten)];
}
