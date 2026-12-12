import { behoudtBeperkingen } from './keukenBetekenis.ts';
import { betekenisFouten } from './veiligheid.ts';
export const PROMPT_VERSIE = 'keuken-v6';
export type TekstVeld = { key: string; text: string };
export type VertaalVeld = { key: string; text: string; onzeker: string[]; veilig: boolean; bron: string };
export function beschermTekst(text: string, namen: string[]) {
 const tokens:string[]=[];
 const zet=(waarde:string)=>{const id=tokens.length;tokens.push(waarde);return `⟪P${id}⟫`;};
 let masked=text;
 for(const naam of [...new Set(namen)].filter(Boolean).sort((a,b)=>b.length-a.length)) masked=masked.replace(new RegExp(naam.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'),()=>zet(naam));
 // Only numeric values, not translatable words such as hours or ingredients.
 masked=masked.replace(/⟪P\d+⟫|\d+(?:[.,:/]\d+)*|[½¼¾]/g,v=>v.startsWith('⟪')?v:zet(v));
 return {masked,tokens};
}
export function herstelTekst(text:string,bron:string,tokens:string[]):string|null {
 for(let i=0;i<tokens.length;i++) if(text.split(`⟪P${i}⟫`).length!==2) return null;
 const out=text.replace(/⟪P(\d+)⟫/g,(_,n:string)=>tokens[Number(n)]??'⟪ongeldig⟫');
 if(out.includes('⟪')) return null;
 const getallen=(t:string)=>t.match(/\d+(?:[.,:/]\d+)*|[½¼¾]/g)??[];
 if(JSON.stringify(getallen(out))!==JSON.stringify(getallen(bron))) return null;
 const opmaak=(t:string)=>t.split('\n').map(l=>l.match(/^(\s*(?:[-*•]\s*)?)/)?.[0]??'');
 if(JSON.stringify(opmaak(out))!==JSON.stringify(opmaak(bron))) return null;
 if(!behoudtBeperkingen(bron,out)) return null;
 return betekenisFouten(bron,out).length?null:out;
}
export function vertalingSleutelInvoer(velden:TekstVeld[],taal:string) {
 return JSON.stringify({locatie:'Midsland',afdeling:'keuken',versie:PROMPT_VERSIE,taal,velden});
}
export function veiligTijdelijkHerstel(code:string,outcome:string) {
 return outcome==='not_started' && ['rate_limited','network_error','timeout'].includes(code);
}
