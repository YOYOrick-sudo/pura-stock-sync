import { useRef } from 'react';
import { inKeukenVertaalQueue } from '@/lib/keukenVertaalQueue';
import { controleerOverdracht, herhaalOverdracht } from '@/lib/overdrachtVertaling';
import { keukenWeergaveTekst, type KeukenVertaalVeld, type KeukenBronSoort } from '@/lib/keukenVertaalWeergave';
export type { KeukenVertaalVeld } from '@/lib/keukenVertaalWeergave';
import { useQuery } from '@tanstack/react-query';
import { overgeslagenAntwoord, vertaalStaleTime, zonderAntwoord, type KeukenVertaalAntwoord } from '@/lib/keukenVertaalOvergeslagen';
import { useTranslation } from 'react-i18next';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { supabase } from '@/integrations/supabase/client';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { overdrachtAfdeling } from '@/lib/takenApparaat';
import { vasteHandelingLabel } from '@/lib/mepHandelingLabel';
export function useKeukenVertaling(kind:KeukenBronSoort, id:string|undefined, bronVersie: string, voorrang = false) {
  const {userLocation}=useUserLocation(); const modus=useTakenApparaat(); const {i18n}=useTranslation();
  const taal=i18n.language==='en'?'en':i18n.language==='es'?'es':'nl';
  // Beide afdelingen hebben een eigen overdracht. Andere bronnen blijven uitsluitend voor de keuken.
  const actief=kind==='overdracht' ? userLocation==='Midsland' : isMidslandKeuken(userLocation,modus);
  const afdeling=kind==='overdracht' ? overdrachtAfdeling(userLocation,modus) : 'keuken';
  const huidig=useRef({actief,taal,bronVersie,afdeling,id});huidig.current={actief,taal,bronVersie,afdeling,id};
  const begonnen=useRef({sleutel:'',tijd:Date.now()});
  const wachtSleutel=JSON.stringify([userLocation,modus,kind,id,bronVersie,taal]);
  if(begonnen.current.sleutel!==wachtSleutel) begonnen.current={sleutel:wachtSleutel,tijd:Date.now()};
  const query=useQuery<KeukenVertaalAntwoord>({
    queryKey:['keuken-vertaling',userLocation,modus,kind,id,bronVersie,taal],
    enabled:actief&&!!id&&!!bronVersie,
    staleTime:q=>vertaalStaleTime(q.state.data), gcTime:60*60*1000,
    retry:kind==='overdracht' ? herhaalOverdracht : false,
    refetchOnWindowFocus:q=>kind==='overdracht' && q.state.status==='error' &&
      Date.now()-q.state.errorUpdatedAt>30_000 ? 'always' : false,
    refetchOnReconnect:q=>kind==='overdracht' && q.state.status==='error' ? 'always' : false,
    queryFn:async()=>inKeukenVertaalQueue(async()=>{
      if(!huidig.current.actief||huidig.current.taal!==taal||huidig.current.bronVersie!==bronVersie||
         huidig.current.afdeling!==afdeling||huidig.current.id!==id) return overgeslagenAntwoord(kind);
      const {data,error}=await supabase.functions.invoke('foodbar-keuken-vertalen',{body:{kind,id,taal,locatie:'Midsland',afdeling}});
      if(error) throw error;
      if(data?.pending) return {fields:(Array.isArray(data.fields)?data.fields:[]) as KeukenVertaalVeld[],pending:true};
      if(!Array.isArray(data?.fields)) throw new Error('translation_contract');
      if(kind==='overdracht') controleerOverdracht(data.fields,bronVersie);
      return {fields:data.fields as KeukenVertaalVeld[],pending:false};
    }, voorrang),
    // Reads the same claim while another iPad owns it; never starts a second inference.
    refetchInterval:q=>q.state.data?.pending&&(kind!=='overdracht'||q.state.status!=='error')&&Date.now()-begonnen.current.tijd<15*60_000?15000:false,
  });
  const fields=actief?query.data?.fields??[]:[];
  // Vaste labels (bv. Rijgen) gaan vóór de automatische vertaling; de bronwaarde zelf blijft ongewijzigd.
  const tekst=(key:string,bron:string)=>(actief&&(kind==='handeling'||key==='handeling')?vasteHandelingLabel(bron,taal):null)??keukenWeergaveTekst(fields,key,bron);
  // bezig: eerste aanvraag loopt of een andere iPad vertaalt dezelfde bron; tot dan staat het origineel er.
  const bezig=actief&&taal!=='nl'&&!!id&&((query.isFetching&&zonderAntwoord(query.data))||!!query.data?.pending);
  // wachtend: zelfde als bezig maar ook bij Nederlands scherm (een overdracht kan in een andere taal geschreven zijn).
  const wachtend=actief&&!!id&&((query.isFetching&&zonderAntwoord(query.data))||!!query.data?.pending);
  return {actief,taal,tekst,fields,isLoading:query.isFetching,bezig,wachtend,fout:query.isError&&!query.isFetching,opnieuw:()=>{void query.refetch();}};
}
