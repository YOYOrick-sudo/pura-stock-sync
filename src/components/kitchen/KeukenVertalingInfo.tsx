import { Info, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTranslation } from 'react-i18next';
import type { KeukenVertaalVeld } from '@/hooks/useKeukenVertaling';
export function KeukenVertalingInfo({bron,fields,fout=false,alleenWaarschuwing=false}:{bron:string;fields:KeukenVertaalVeld[];fout?:boolean;alleenWaarschuwing?:boolean}) {
  const {i18n}=useTranslation(); const taal=i18n.language;
  const origineel=taal==='es'?'Original':taal==='en'?'Original':'Origineel';
  const waarschuwing=fout||fields.some(f=>!f.veilig||f.onzeker.length>0||(f.deels??0)>0);
  if (alleenWaarschuwing && !waarschuwing) return null;
  const melding=taal==='es'?'Traducción incierta: consulta el original.':taal==='en'?'Translation uncertain: check the original.':'Vertaling onzeker: bekijk het origineel.';
  return <Popover><PopoverTrigger asChild><Button variant="ghost" size="touch-icon" aria-label={origineel} className={waarschuwing?'text-warning':'text-muted-foreground'}>{waarschuwing?<AlertTriangle className="h-4 w-4"/>:<Info className="h-4 w-4"/>}</Button></PopoverTrigger><PopoverContent className="max-h-96 overflow-y-auto"><p className="font-medium">{origineel}</p>{waarschuwing&&<p className="text-warning">{melding}</p>}<p className="whitespace-pre-wrap break-words">{bron}</p>{fields.flatMap(f=>f.onzeker).map((s,i)=><p key={i} className="text-warning">{s}</p>)}</PopoverContent></Popover>;
}
