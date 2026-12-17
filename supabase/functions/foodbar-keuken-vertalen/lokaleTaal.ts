import { normaal } from './veiligheid.ts';
import type { TekstVeld, VertaalVeld } from './logica.ts';
/** No inference for obvious target-language source. Unknown/mixed content is not rewritten. */
/** Gewone overdrachtzinnen bevatten vaak geen keukenwoord; deze signalen gelden alleen voor de overdracht. */
const overdrachtSignalen={nl:/\b(het|een|je|jij|voor|met|graag|zijn|dit|deze|ook|maar|alleen|morgen|vandaag|succes)\b/,en:/\b(and|you|please|with|for|are|have|this|also|only|tomorrow|today|good|dont|nothing|anything)\b/,es:/\b(el|los|las|que|por|para|con|una|esta|hay|tambien|solo|manana|hoy|buen|buena|nada)\b/};
export function bronInDoeltaal(velden:TekstVeld[],taal:'nl'|'en'|'es',overdracht=false):VertaalVeld[]|null {
 const t=' '+normaal(velden.map(v=>v.text).join(' '))+' ';
 const signalen={nl:/\b(geen|niet|toevoegen|bewaren|koelen|uur|melk|pinda|ui|controleer|bereiden)\b/,en:/\b(the|do not|add|store|keep|hours|milk|peanuts|onion|prepare|check)\b/,es:/\b(no anadir|anadir|sin|conservar|enfriar|horas|leche|cacahuetes|cebolla|preparar|comprobar)\b/};
 const raakt=(k:'nl'|'en'|'es')=>signalen[k].test(t)||(overdracht&&overdrachtSignalen[k].test(t));
 if(overdracht) {
  // Overdracht: alleen overslaan als ELKE tekstregel ondubbelzinnig de schermtaal is.
  // Onbekende of gemengde taal gaat naar de beschermde vertaalroute.
  const hits=(r:string,k:'nl'|'en'|'es')=>signalen[k].test(r)||overdrachtSignalen[k].test(r);
  const regels=velden.flatMap(v=>v.text.split('\n')).map(r=>' '+normaal(r)+' ').filter(r=>/[a-z]/.test(r));
  const zeker=regels.every(r=>hits(r,taal)&&!(['nl','en','es'] as const).some(k=>k!==taal&&hits(r,k)));
  if(!zeker) return null;
  return velden.map(v=>({key:v.key,bron:v.text,text:v.text,veilig:true,onzeker:[]}));
 }
 const andere=(['nl','en','es'] as const).some(k=>k!==taal&&raakt(k));
 if(andere) return null;
 if(taal!=='nl'&&!raakt(taal)) return null;
 return velden.map(v=>({key:v.key,bron:v.text,text:v.text,veilig:true,onzeker:[]}));
}
