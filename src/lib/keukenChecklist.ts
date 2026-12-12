import { tx } from '@/i18n/tx';
/** Fixed dictionaries / persisted English snapshot only; never an AI request or source mutation. */
export function keukenChecklistTekst(bron:string,taal:string,engels?:string|null):string {
 if(taal==='en') return engels?.trim()||tx(bron);
 if(taal==='es') return tx(bron);
 return bron;
}
