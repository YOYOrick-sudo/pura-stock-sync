import { normaal } from './veiligheid.ts';
import type { TekstVeld, VertaalVeld } from './logica.ts';
/** No inference for obvious target-language source. Unknown/mixed content is not rewritten. */
export function bronInDoeltaal(velden:TekstVeld[],taal:'nl'|'en'|'es'):VertaalVeld[]|null {
 const t=' '+normaal(velden.map(v=>v.text).join(' '))+' ';
 const signalen={nl:/\b(geen|niet|toevoegen|bewaren|koelen|uur|melk|pinda|ui|controleer|bereiden)\b/,en:/\b(the|do not|add|store|keep|hours|milk|peanuts|onion|prepare|check)\b/,es:/\b(no anadir|anadir|sin|conservar|enfriar|horas|leche|cacahuetes|cebolla|preparar|comprobar)\b/};
 const andere=Object.entries(signalen).some(([k,re])=>k!==taal&&re.test(t));
 if(andere) return null;
 if(taal!=='nl'&&!signalen[taal].test(t)) return null;
 return velden.map(v=>({key:v.key,bron:v.text,text:v.text,veilig:true,onzeker:[]}));
}
