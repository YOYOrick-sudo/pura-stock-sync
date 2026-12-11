import { useKeukenVertaling } from '@/hooks/useKeukenVertaling';
import { KeukenVertalingInfo } from './KeukenVertalingInfo';
/** Read-only output: callers always retain their original record for mutations. */
export function KeukenBronTekst({kind,id,versie,veld,bron,info=false}:{kind:'taak'|'planning';id:string;versie:string;veld:string;bron:string;info?:boolean}) {
  const v=useKeukenVertaling(kind,id,versie);
  return <>{v.tekst(veld,bron)}{info&&v.actief&&<KeukenVertalingInfo bron={bron} fields={v.fields} fout={v.fout}/>}</>;
}
