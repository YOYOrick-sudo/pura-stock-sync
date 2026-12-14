import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useKeukenVertaling } from '@/hooks/useKeukenVertaling';
import { KeukenVertalingInfo } from './KeukenVertalingInfo';
import { KeukenVertaalStatus } from './KeukenVertaalStatus';
import { keukenEenheidLabel } from '@/lib/keukenEenheid';
import { keukenOnvertaald } from '@/lib/keukenVertaalWeergave';
export function KeukenReceptInMep({taakId,receptId,kind='taak',methodeId}:{taakId:string;receptId:string;kind?:'taak'|'planning';methodeId?:string|null}) {
  const [open,setOpen]=useState(false);
  const bron=useQuery({queryKey:['keuken-recept-bron',receptId,kind,methodeId],enabled:open,staleTime:0,retry:false,queryFn:async()=>{
    const [r,s,i,m]=await Promise.all([
      supabase.from('recipes').select('name,description,bereiding,allergenen_notitie,updated_at').eq('id',receptId).single(),
      supabase.from('recipe_steps').select('id,instruction').eq('recipe_id',receptId).order('step_number'),
      supabase.from('recept_ingredienten').select('id,naam,hoeveelheid,eenheid').eq('recept_id',receptId).order('sort_order'),
      kind==='planning'?supabase.from('halffabricaat_methodes').select('id,instructie,type').eq('recept_id',receptId).order('sort_order'):methodeId?supabase.from('halffabricaat_methodes').select('id,instructie,type').eq('recept_id',receptId).eq('id',methodeId):Promise.resolve({data:[],error:null}),
    ]);
    if(r.error||s.error||i.error||m.error) throw new Error('recept_lezen');
    return [
      {key:'recipe.name',text:r.data.name},
      {key:'recipe.description',text:/^bron:/i.test((r.data.description??'').trim())?'':r.data.description??''},
      {key:'recipe.bereiding',text:r.data.bereiding??''},
      {key:'recipe.allergenen_notitie',text:r.data.allergenen_notitie??''},
      ...(s.data??[]).map(v=>({key:`step.${v.id}`,text:v.instruction})),
      ...(m.data??[]).flatMap(v=>[{key:kind==='taak'?'method.type':`method.${v.id}.type`,text:v.type},{key:kind==='taak'?'method.instructie':`method.${v.id}.instructie`,text:v.instructie??''}]),
      ...(i.data??[]).map(v=>({key:`ingredient.${v.id}`,text:v.naam??'',hoeveelheid:v.hoeveelheid,eenheid:v.eenheid})),
    ].filter(v=>v.text);
  }});
  const v=useKeukenVertaling(kind,open?taakId:undefined,JSON.stringify(bron.data??[]));
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button variant="ghost" size="touch-icon" aria-label={v.taal==='es'?'Receta':v.taal==='en'?'Recipe':'Recept'}><BookOpen className="h-4 w-4"/></Button></PopoverTrigger><PopoverContent className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words">
    {v.actief&&open&&<KeukenVertaalStatus taal={v.taal} bezig={v.bezig||bron.isLoading} fout={v.fout} onvertaald={keukenOnvertaald(v.fields)}/>}
    {bron.isLoading?<p>…</p>:bron.isError?<p>{v.taal==='en'?'Recipe unavailable':v.taal==='es'?'Receta no disponible':'Recept niet beschikbaar'}</p>:bron.data?.map(f=><div key={f.key} className="flex items-start gap-1"><p className="flex-1">{'hoeveelheid' in f && 'eenheid' in f?`${f.hoeveelheid??''} ${v.actief?keukenEenheidLabel(f.eenheid as string|null,v.taal):f.eenheid??''} `:''}{v.tekst(f.key,f.text)}</p><KeukenVertalingInfo bron={f.text} fields={v.fields.filter(x=>x.key===f.key)} fout={v.fout}/></div>)}
  </PopoverContent></Popover>;
}
