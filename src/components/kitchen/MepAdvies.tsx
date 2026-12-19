import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { addDays, format, parseISO } from 'date-fns';
import { ChartNoAxesCombined, ChevronDown, ChevronUp, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MepInklapKop } from './MepInklapKop';
import { datumLocale, taalTag } from '@/i18n/datum';
import { supabase } from '@/integrations/supabase/client';
import { useMepRecepten, type MepTaak } from '@/hooks/useMepTaken';
import { alGepland, recept } from '../../../supabase/functions/_shared/mepRecept';
import type { Product, RegelAdvies } from '../../../supabase/functions/_shared/mepAdvies';

type Advies = RegelAdvies & {genegeerd?:boolean};
type Stand = {
  status:'ok'; id:string; dag:string; tijd:string; slot:number; gepland?:boolean;
  adviezen:{datum:string;regels:Advies[]}[];
};
type Bericht = Stand | {status:'wachten'|'gestopt'|'verouderd'};
type Actie = {id:string;datum:string;product:Product;actie:'toevoegen'|'negeren'|'herstellen';aantal:number;eenheid:'g'|'ml'};

async function haal(actie?:Actie):Promise<Bericht> {
  const {data,error}=await supabase.functions.invoke<Bericht>('mep-advies',{
    body:{vestiging:'Midsland',afdeling:'keuken',actie:'lees',...actie},
  });
  if (error || !data?.status || (actie && data.status!=='ok')) throw new Error('mep-advies');
  return data;
}

export function MepAdvies({dag,avond,taken,taakFout}:{dag:string;avond:boolean;taken?:MepTaak[];taakFout?:boolean}) {
  const {t}=useTranslation(undefined,{keyPrefix:'mepProef'});
  const [open,setOpen]=useState(false);
  const [bekeken,setBekeken]=useState<{datum:string;avond:boolean}|null>(null);
  const [alle,setAlle]=useState(false);
  const opties=useMepRecepten('Midsland');
  const qc=useQueryClient();
  const key=['mep-advies','Midsland','keuken',dag];
  const q=useQuery({
    queryKey:key,queryFn:()=>haal(),gcTime:0,retry:1,staleTime:15_000,
    refetchOnWindowFocus:'always',refetchOnReconnect:'always',
    refetchInterval:query=>{
      if (query.state.data?.status==='gestopt') return false;
      if (query.state.data?.status!=='ok' || query.state.error) return 60_000;
      if (Date.now()-Date.parse(query.state.data.tijd)>=30*60_000) return 60_000;
      const halfuur=1_800_000;
      return Math.min(open?120_000:halfuur,halfuur-Date.now()%halfuur+20_000);
    },
  });
  const morgen=format(addDays(parseISO(dag),1),'yyyy-MM-dd');
  const datumNaam=(d:string)=>d===dag?t('vandaag'):d===morgen?t('morgen'):format(parseISO(d),'EEE d MMM',{locale:datumLocale()});
  const verversTaken=()=>qc.invalidateQueries({queryKey:['mep-taken','Midsland']});
  const wijzig=useMutation({
    mutationFn:(r:Actie)=>haal(r),retry:false,
    onMutate:async()=>{await qc.cancelQueries({queryKey:key});},
    onSuccess:async(nieuw,r)=>{
      if (nieuw.status!=='ok') return;
      qc.setQueryData<Bericht>(key,oud=>oud?.status==='ok' && oud.id===r.id ? nieuw : oud);
      if (r.actie==='toevoegen') {
        toast.success(t(nieuw.gepland?'bestaat':'toegevoegd',{naam:t(r.product),dag:datumNaam(r.datum)}));
        await Promise.all([verversTaken(),qc.invalidateQueries({queryKey:['mep-taken-bereik','Midsland']}),
          qc.invalidateQueries({queryKey:['mep-favorieten','Midsland']})]);
      } else if (r.actie==='negeren') {
        toast(t('genegeerd',{naam:t(r.product)}),{action:{label:t('herstel'),onClick:()=>wijzig.mutate({...r,actie:'herstellen'})}});
      }
    },
    onError:()=>{toast.error(t('fout'));void q.refetch();void verversTaken();},
  });
  const data=q.data;
  if (data?.status==='gestopt') return null;
  const actueel=data?.status==='ok' && data.dag===dag && !q.isError && Date.now()-Date.parse(data.tijd)<=45*60_000 ? data : null;
  // Alleen open diensten met vraag. Geen acties voor een reeds afgelopen dag.
  const blokken=actueel?.adviezen.filter(b=>b.datum>dag || (b.datum===dag && actueel.slot<46))??[];
  const blok=(bekeken?.avond===avond?blokken.find(b=>b.datum===bekeken.datum):undefined)
    ??(avond?blokken.find(b=>b.datum>dag):undefined)??blokken[0];
  const regels=blok?.regels.filter(r=>{
    if (r.genegeerd || r.verwacht<=0 || !taken) return false;
    const optie=opties.data?.find(o=>o.recept_id===recept[r.id]);
    return optie && !taken.some(taak=>taak.vestiging==='Midsland' && taak.taak_datum===blok.datum &&
      taak.status!=='geannuleerd' && alGepland(taak,r.id,optie.recept_naam));
  })??[];
  const getal=new Intl.NumberFormat(taalTag(),{maximumFractionDigits:1});
  const fout=taakFout||q.isError||opties.isError?'offline':q.isPending||opties.isPending||!taken?'laden':
    data?.status==='verouderd'||data?.status==='ok'?'verouderd':'wachten';
  return (
    <Card data-testid="mep-advies" className="overflow-hidden border-primary/25">
      <MepInklapKop icoon={ChartNoAxesCombined} open={open} nieuw={false}
        onWissel={()=>{setOpen(v=>!v);if(!open && q.isStale)void q.refetch();}}
        titel={t('titel')} teller={regels.length||undefined}/>
      {open && (!actueel || !opties.data || opties.isError || !taken ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 text-sm text-muted-foreground">
          <span role="status">{t(fout)}</span>
          {fout!=='laden' && <Button type="button" size="touch" variant="outline" disabled={q.isFetching}
            onClick={()=>{void q.refetch();void opties.refetch();void verversTaken();}}>{t('opnieuw')}</Button>}
        </div>
      ):(
        <div className="px-3 pb-2 sm:px-4">
          {blok && <div className="mb-1 flex flex-wrap items-center gap-1">
            {blokken.map(b=><Button type="button" size="touch" key={b.datum} variant={b.datum===blok.datum?'secondary':'ghost'}
              aria-pressed={b.datum===blok.datum} onClick={()=>{setBekeken({datum:b.datum,avond});setAlle(false);}}>
              {datumNaam(b.datum)}
            </Button>)}
          </div>}
          {!regels.length && <p role="status" className="py-2 text-sm text-muted-foreground">{t('leeg')}</p>}
          {blok && <ul className="divide-y divide-border">
            {regels.slice(0,alle?regels.length:4).map(r=>{
              const naam=t(r.id);
              const bezig=wijzig.isPending && wijzig.variables.product===r.id && wijzig.variables.datum===blok.datum;
              const kies=(actie:'toevoegen'|'negeren')=>{
                if(!wijzig.isPending) wijzig.mutate({actie,id:actueel.id,datum:blok.datum,product:r.id,aantal:r.verwacht,eenheid:r.eenheid});
              };
              return <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-1">
                <div className="flex min-w-0 flex-[1_1_13rem] items-baseline justify-between gap-2 text-[15px]">
                  <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{naam}</span>
                  <span className="shrink-0 font-semibold tabular-nums">≈ {getal.format(r.verwacht)} {r.eenheid}</span>
                </div>
                <div role="group" aria-label={naam} aria-busy={bezig} className="ml-auto flex items-center gap-1">
                  <Button type="button" size="touch" variant="secondary" disabled={wijzig.isPending}
                    className="gap-1 px-3 text-sm" onClick={()=>kies('toevoegen')}>
                    {bezig && wijzig.variables.actie==='toevoegen'?<Loader2 aria-hidden className="animate-spin"/>:<Plus aria-hidden/>}{t('toevoegen')}
                  </Button>
                  <Button type="button" size="touch" variant="ghost" disabled={wijzig.isPending}
                    className="px-3 text-sm text-muted-foreground" onClick={()=>kies('negeren')}>{t('negeren')}</Button>
                </div>
              </li>;
            })}
          </ul>}
          {regels.length>4 && <Button type="button" className="w-full" variant="ghost" size="touch" aria-expanded={alle} onClick={()=>setAlle(v=>!v)}>
            {alle?<ChevronUp aria-hidden/>:<ChevronDown aria-hidden/>}
            {alle?t('minder'):t('overig',{aantal:regels.length-4})}
          </Button>}
        </div>
      ))}
    </Card>
  );
}
