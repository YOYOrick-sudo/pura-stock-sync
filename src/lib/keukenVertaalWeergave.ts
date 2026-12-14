export type KeukenBronSoort = 'taak' | 'planning' | 'overdracht' | 'recept' | 'receptoptie' | 'interne-regel' | 'interne-aanvraag' | 'interne-artikel' | 'handeling';

export type KeukenVertaalVeld = {key:string;text:string;onzeker:string[];veilig:boolean;bron:string;deels?:number};
export function keukenWeergaveTekst(velden:KeukenVertaalVeld[],key:string,bron:string):string {
  const veld=velden.find(f=>f.key===key&&f.bron===bron);
  return veld?.veilig ? veld.text : bron;
}

/** Aantal onderdelen dat (deels) op het Nederlandse origineel is blijven staan. */
export function keukenOnvertaald(velden:KeukenVertaalVeld[]):number {
  return velden.reduce((n,f)=>n+(f.veilig?(f.deels??0):1),0);
}
