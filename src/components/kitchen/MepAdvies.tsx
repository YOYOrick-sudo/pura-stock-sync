import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { format, parseISO } from 'date-fns';
import { ChartNoAxesCombined, Check, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MepInklapKop } from './MepInklapKop';
import { cn } from '@/lib/utils';
import { datumLocale, taalTag } from '@/i18n/datum';
import { supabase } from '@/integrations/supabase/client';
import type { MepTaak } from '@/hooks/useMepTaken';
import { useMepHoeveelheid } from '@/hooks/useMepHoeveelheid';
import type { Keuze, Product, RegelAdvies } from '../../../supabase/functions/_shared/mepAdvies';

type Advies = RegelAdvies & {keuze: Keuze | null};
type Stand = {
  status:'ok'; vergeleken?:number; id:string; dag:string; tijd:string; slot:number;
  bron:'regel'|'bon'|'gemengd'|'onbekend'|'geen'; beperkt:boolean;
  adviezen:{datum:string;regels:Advies[]}[];
};
type Bericht = Stand | {status:'wachten'|'gestopt'|'verouderd'};
type Reactie = {id:string;datum:string;product:Product;keuze:Keuze};
const bronnen = {regel:'bronRegel',bon:'bronBon',gemengd:'bronGemengd',onbekend:'bronOnbekend',geen:'bronGeen'};
const keuzes:Keuze[]=['weinig','goed','veel'];
// Alleen de bedoelde bereiding op de MEP tonen. Geen benaderende titelmatches of
// omzetting van stuks, bakken en recepten naar een onbevestigd aantal grammen.
const recept:Record<Product,string>={
  "bloemkool": "220f76e8-1a53-4455-ac46-ffc606ea256a",
  "broccoli": "41436501-4cea-4c0d-b5c9-48c5aa1ccf78",
  "labneh": "29be21bb-18ff-4987-b85c-b6d1b5c006bd",
  "tahini": "8ef7da0e-0b24-4512-acd9-2a2e9f8ae43b",
  "dukkah": "d6a8dbc3-042d-4987-968c-f66662de9ed5",
  "tempeh": "f690a6c9-84c8-48b6-bd24-9f92ff766830",
  "aubergine": "251e329c-ba15-4142-92dc-989231e3b882",
  "spelt": "c1ed4657-a3fc-4743-9412-884be5afd02b",
  "pindasaus": "3b757f7b-42c5-4aeb-bf78-dd758353c8c4",
  "pitjes": "98bae0c4-9d60-4d86-8be0-e2b38e645278",
  "hummus": "84c2812f-85ad-43c7-9b3c-7f45f5418b9a"
};

async function haal(reactie?:Reactie):Promise<Bericht> {
  const {data,error}=await supabase.functions.invoke<Bericht>('mep-advies',{
    body:{vestiging:'Midsland',afdeling:'keuken',actie:reactie?'beoordeel':'lees',...reactie},
  });
  if (error || !data?.status || (reactie && data.status!=='ok')) throw new Error('mep-advies');
  return data;
}
const slotTijd=(n:number)=>String(Math.floor(n/2)).padStart(2,'0')+(n%2?':30':':00');
const klok=(iso:string)=>new Intl.DateTimeFormat('nl-NL',{timeZone:'Europe/Amsterdam',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso));
const labelDag=(dag:string)=>format(parseISO(dag),'EEE d MMM',{locale:datumLocale()});

export function MepAdvies({dag,avond,taken}:{dag:string;avond:boolean;taken:MepTaak[]}) {
  const {t}=useTranslation(undefined,{keyPrefix:'mepProef'});
  const [open,setOpen]=useState(false);
  const [bekeken,setBekeken]=useState<{datum:string;avond:boolean}|null>(null);
  const [alle,setAlle]=useState(false);
  const opmaak=useMepHoeveelheid('Midsland');
  const qc=useQueryClient();
  const key=['mep-advies','Midsland','keuken',dag];
  const q=useQuery({
    queryKey:key,queryFn:()=>haal(),gcTime:0,retry:1,staleTime:15_000,
    refetchOnWindowFocus:'always',refetchOnReconnect:'always',
    refetchInterval:query=>{
      // Na de geplande kassa-update even tijd geven om de bonnen op te halen.
      if (query.state.data?.status==='gestopt') return false;
      if (query.state.data?.status!=='ok' || query.state.error) return 60_000;
      if (Date.now()-Date.parse(query.state.data.tijd)>=30*60_000) return 60_000;
      const halfuur=1_800_000;
      return Math.min(open?120_000:halfuur,halfuur-Date.now()%halfuur+20_000);
    },
  });
  const stem=useMutation({
    mutationFn:(r:Reactie)=>haal(r),retry:false,
    onMutate:async()=>{await qc.cancelQueries({queryKey:key});},
    onSuccess:(nieuw,r)=>{
      qc.setQueryData<Bericht>(key,oud=>oud?.status==='ok' && oud.id===r.id ? nieuw : oud);
      toast.success(t('bewaard'),{duration:1400});
    },
    onError:()=>{toast.error(t('fout'));void q.refetch();},
  });
  const data=q.data;
  if (data?.status==='gestopt') return null;
  const actueel=data?.status==='ok' && data.dag===dag && !q.isError && Date.now()-Date.parse(data.tijd)<=45*60_000 ? data : null;
  const blokken=actueel?.adviezen??[];
  const blok=(bekeken?.avond===avond?blokken.find(b=>b.datum===bekeken.datum):undefined)
    ??(avond?blokken.find(b=>b.datum>dag):undefined)??blokken[0];
  const nu=blok?.datum===dag;
  const terug=!!blok && blok.datum<dag;
  const gesloten=terug || (nu && !!actueel && actueel.slot>=46);
  const regels=blok?.regels??[];
  const getal=new Intl.NumberFormat(taalTag(),{maximumFractionDigits:1});
  const fout=q.isError?'offline':q.isPending?'laden':data?.status==='verouderd'||data?.status==='ok'?'verouderd':'wachten';
  return (
    <Card data-testid="mep-advies" className="overflow-hidden border-primary/25">
      <MepInklapKop icoon={ChartNoAxesCombined} open={open} nieuw={false}
        onWissel={()=>{setOpen(v=>!v);if(!open && q.isStale)void q.refetch();}}
        titel={<span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span>{t('titel')}</span>
          <span className="text-xs font-medium text-muted-foreground">{actueel?t('om',{tijd:klok(actueel.tijd)}):t('proef')}</span>
        </span>}/>
      {open && (!actueel || !blok ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 text-sm text-muted-foreground">
          <span role="status">{t(fout)}</span>
          {!q.isPending && <Button type="button" size="touch" variant="outline" disabled={q.isFetching} onClick={()=>void q.refetch()}>{t('opnieuw')}</Button>}
        </div>
      ):(
        <div className="px-3 pb-3 sm:px-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {blokken.length>1 && <div className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
              {blokken.map(b=><Button type="button" size="touch" key={b.datum} variant={b.datum===blok.datum?'secondary':'ghost'}
                aria-pressed={b.datum===blok.datum} onClick={()=>{setBekeken({datum:b.datum,avond});setAlle(false);}}>
                {b.datum<dag?t('gisteren'):b.datum===dag?t('vandaag'):labelDag(b.datum)}
              </Button>)}
            </div>}
            <span className="text-xs font-medium text-muted-foreground">{t('proef')}</span>
          </div>
          <h3 className="font-semibold">{gesloten?t('terugblik',{dag:labelDag(blok.datum)}):nu?t('kopVandaag'):t('kopVolgende',{dag:labelDag(blok.datum)})}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{gesloten?t('beoordeel'):t('info')}</p>
          {nu && !gesloten && regels.some(r=>r.dagadvies!=null) && <p className="mt-1 text-sm">{t('beoordeel')}</p>}
          {nu && <p className="mt-1 text-xs text-muted-foreground">{t(bronnen[actueel.bron])} {actueel.beperkt && t('beperkt')}</p>}
          {!gesloten && !regels.some(r=>r.verwacht>0) && <p className="mt-2 text-sm">{t('afgelopen')}</p>}
          <ul className="mt-2 divide-y divide-border">
            {regels.slice(0,alle?regels.length:3).map(r=>{
              const naam=t(r.id);
              const teTonen=gesloten ? r.dagadvies??r.verwacht : r.verwacht;
              const hoeveelheid=(n:number)=>getal.format(n)+' '+r.eenheid;
              const gepland=gesloten?[]:taken.filter(o=>o.vestiging==='Midsland' && o.taak_datum===blok.datum &&
                (o.status==='open'||o.status==='bezig') && o.recept_id===recept[r.id])
                .map(o=>opmaak.formatteer(o.doel_aantal,o.doel_eenheid)).filter(Boolean);
              const bezig=stem.isPending && stem.variables.product===r.id && stem.variables.datum===blok.datum;
              return <li key={r.id} className="grid items-center gap-2 py-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span className="font-semibold">{naam}</span>
                    <span className="text-lg font-bold tabular-nums text-foreground">≈ {hoeveelheid(teTonen)}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {nu && !gesloten && r.dagadvies!=null && <span className="font-medium text-foreground">{t('dagadvies',{aantal:hoeveelheid(r.dagadvies)})}</span>}
                    {(nu || terug) && <span>{t('verbruik',{aantal:hoeveelheid(r.verbruik)})}</span>}
                    {nu && actueel.slot>0 && actueel.bron!=='onbekend' && <span>{t('halfuur',{van:slotTijd(actueel.slot-1),tot:slotTijd(actueel.slot),aantal:hoeveelheid(r.laatste)})}</span>}
                    {r.schatting && <span>{t('proefwaarde')}</span>}
                  </div>
                  {gepland.length>0 && <p className="mt-1 text-sm font-medium">{t('plan',{aantal:gepland.join(' + ')})}</p>}
                </div>
                {(r.verwacht>0 || r.dagadvies!=null) && <div role="group" aria-label={naam+' · '+t('vraag')} aria-busy={bezig}
                  className="grid grid-cols-3 gap-1.5 lg:w-[24rem]">
                  {keuzes.map(k=>{
                    const gekozen=k===r.keuze;
                    return <Button type="button" key={k} aria-pressed={gekozen}
                      size="touch" variant={gekozen?'default':'outline'} disabled={stem.isPending}
                      className={cn('h-auto min-h-11 whitespace-normal px-1 py-1 text-sm leading-tight',gekozen && 'font-semibold')}
                      onClick={()=>{if(!gekozen && !stem.isPending)stem.mutate({id:actueel.id,datum:blok.datum,product:r.id,keuze:k});}}>
                      {bezig && stem.variables.keuze===k?<Loader2 aria-hidden className="animate-spin"/>:gekozen?<Check aria-hidden/>:null}
                      {t(k)}
                    </Button>;
                  })}
                </div>}
              </li>;
            })}
          </ul>
          {regels.length>3 && <Button type="button" className="w-full" variant="ghost" size="touch" aria-expanded={alle} onClick={()=>setAlle(v=>!v)}>
            {alle?<ChevronUp aria-hidden/>:<ChevronDown aria-hidden/>}
            {alle?t('minder'):t('meer',{aantal:regels.length})}
          </Button>}
          {alle && !!actueel.vergeleken && <p className="mt-2 text-xs text-muted-foreground">{t('vergeleken',{dagen:actueel.vergeleken})}</p>}
        </div>
      ))}
    </Card>
  );
}
