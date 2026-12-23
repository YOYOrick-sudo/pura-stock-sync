import { behoudtBeperkingen } from './keukenBetekenis.ts';
import { betekenisFouten } from './veiligheid.ts';
export const PROMPT_VERSIE = 'keuken-v9';
export type TekstVeld = { key: string; text: string };
export type VertaalVeld = { key: string; text: string; onzeker: string[]; veilig: boolean; bron: string; deels?: number };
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

/** Vaste titels: sleutel is de genormaliseerde Nederlandse naam; waarde is [en, es]. */
export const titelSleutel=(naam:string)=>naam.trim().toLowerCase().replace(/\s+/g,' ');
export function vasteTitel(naam:string,taal:string,tabel:Record<string,string[]>):string|null {
 const rij=tabel[titelSleutel(naam)]; const t=taal==='en'?rij?.[0]:taal==='es'?rij?.[1]:undefined;
 return t&&t.trim()?t:null;
}
/** Eén veld per regel, zodat één onzekere regel niet de hele bereiding terugzet naar de bron. */
export function splitsRegels(veld:TekstVeld):TekstVeld[] {
 const regels=veld.text.split('\n');
 if(regels.filter(r=>r.trim()).length<2) return [veld];
 return regels.flatMap((r,i)=>r.trim()?[{key:`${veld.key}#${i}`,text:r}]:[]);
}
// Bij nieuwe versies van de Engelse overdracht kan een oudere regel bruikbaar blijven.
// Alleen de eerdere, zelfstandig goedgekeurde vertaling van een ongewijzigde andere
// regel is herbruikbaar. Een afgekeurde kandidaat mag nooit zelf worden vrijgegeven.
export function behoudDienstregels(bron:TekstVeld[],nieuw:VertaalVeld[],oud:VertaalVeld[]):VertaalVeld[] {
 if(!Array.isArray(oud)||oud.length!==bron.length||nieuw.length!==bron.length) return nieuw;
 if(!bron.every((b,i)=>[oud[i],nieuw[i]].every(v=>v?.key===b.key && v.bron===b.text))) return nieuw;
 return nieuw.map((v,i)=>{
   const vorig=oud[i];
   if(v.veilig || /\bgezellig\b/i.test(v.bron) || vorig.veilig!==true || vorig.deels ||
      !Array.isArray(vorig.onzeker) || vorig.onzeker.length || typeof vorig.text!=='string' ||
      !vorig.text.trim() || vorig.text===v.bron) return v;
   return herstelTekst(vorig.text,v.bron,[])===vorig.text ? vorig : v;
 });
}

/** Zet regelvelden terug op het bronveld; een regel zonder veilige vertaling blijft letterlijk de bron. */
export function voegRegelsSamen(bron:TekstVeld[],vertaald:VertaalVeld[]):VertaalVeld[] {
 return bron.map(veld=>{
  const heel=vertaald.find(v=>v.key===veld.key);
  if(heel) return heel.bron===veld.text?heel:{key:veld.key,bron:veld.text,text:veld.text,veilig:false,onzeker:['bron gewijzigd']};
  const delen=new Map(vertaald.filter(v=>v.key.startsWith(veld.key+'#')).map(v=>[v.key,v]));
  const regels=veld.text.split('\n'); let open=0; let gelukt=0;
  const uit=regels.map((regel,i)=>{
   if(!regel.trim()) return regel;
   const deel=delen.get(`${veld.key}#${i}`);
   if(deel&&deel.veilig&&deel.bron===regel){gelukt++;return deel.text;}
   open++;return regel;
  });
  const onzeker=[...new Set([...delen.values()].flatMap(d=>d.onzeker))];
  return gelukt>0?{key:veld.key,bron:veld.text,text:uit.join('\n'),veilig:true,onzeker,deels:open}:{key:veld.key,bron:veld.text,text:veld.text,veilig:false,onzeker:onzeker.length?onzeker:['niet vertaald']};
 });
}
/** Nieuwe titels gebundeld per beginletter (max per bundel, daarna een vervolgbundel), zodat één nieuw recept alleen zijn eigen letter raakt. */
export function titelEmmers(namen:string[],max=40):TekstVeld[][] {
 const uniek=[...new Map(namen.filter(n=>n.trim()).map(n=>[titelSleutel(n),n.trim()])).entries()].sort((a,b)=>a[0]<b[0]?-1:1);
 const emmers=new Map<string,string[]>();
 for(const [sleutel,naam] of uniek){const e=emmers.get(sleutel.charAt(0))??[];e.push(naam);emmers.set(sleutel.charAt(0),e);}
 // Meer dan max namen met dezelfde letter: vervolgbundels, nooit stil afkappen.
 return [...emmers.values()].flatMap(e=>Array.from({length:Math.ceil(e.length/max)},(_,b)=>e.slice(b*max,(b+1)*max))).map(e=>e.map((text,i)=>({key:`n${i}`,text})));
}
