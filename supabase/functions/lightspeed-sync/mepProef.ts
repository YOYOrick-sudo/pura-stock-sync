import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { kassaKnoppen, lokaal, LOCATIE, START, EINDE, perHalfuur, prognose, proefActief,
  verschuif, eindmeting, vergelijk, startRaming, metDagadvies } from '../_shared/mepAdvies.ts';
import type { ProefStand, Verkoop } from '../_shared/mepAdvies.ts';

// Uitsluitend geaggregeerde productregels, geen bonnummers, medewerkers, bedragen of gastgegevens.
// De bestaande verkoopsync blijft leidend, ook als de losstaande proef niet beschikbaar is.
export async function mepMoment(admin:SupabaseClient, vestiging:string, bonnen:Parameters<typeof perHalfuur>[0],
  van:string, tot:string, nu:Date):Promise<ProefStand|null> {
  const einde=eindmeting(vestiging,nu,tot);
  if (!einde && !proefActief(vestiging,nu)) return null;
  const {dag,slot}=lokaal(nu);
  const moment:ProefStand={versie:2,dag,slot,tijd:nu.toISOString(),soort:einde?'evaluatie':tot===dag?'actueel':'historie',
    ...perHalfuur(bonnen,van,tot),adviezen:[],reacties:{},dagen:0};
  if (moment.soort==='historie') return moment;
  const vanaf=verschuif(dag,-30);
  const signaal=AbortSignal.timeout(4500);
  const [basis,openDagen,vorige,open,volgende,archief]=await Promise.all([
    admin.from('kassa_verkoop_dag').select('datum,lightspeed_product_id,productnaam,aantal')
      .eq('vestiging',LOCATIE).gte('datum',vanaf).lt('datum',dag)
      .in('lightspeed_product_id',kassaKnoppen).abortSignal(signaal),
    admin.from('omzet_uren').select('werkdag').eq('vestiging',LOCATIE)
      .gte('werkdag',vanaf).lt('werkdag',dag).gt('aantal_bonnen',0).eq('is_demo',false).abortSignal(signaal),
    admin.from('sync_runs').select('details').eq('bron','lightspeed').eq('vestiging',LOCATIE)
      .eq('type','auto').eq('status','ok').eq('details->mep->>soort','historie')
      .gte('periode_tot',verschuif(dag,-2)).order('klaar_op',{ascending:false}).limit(1).abortSignal(signaal),
    einde ? {data:false,error:null} : admin.rpc('mep_is_open',{_vestiging:LOCATIE,_datum:dag}).abortSignal(signaal),
    einde ? {data:null,error:null} : admin.rpc('mep_volgende_open_dag',{_vestiging:LOCATIE,_vanaf:dag}).abortSignal(signaal),
    admin.from('sync_runs').select('details').eq('bron','lightspeed').eq('vestiging',LOCATIE)
      .eq('type','auto').eq('status','ok').eq('details->mep->>anker','true')
      .gte('periode_tot',START).order('klaar_op',{ascending:true}).limit(16).abortSignal(signaal),
  ]);
  if (archief.error || basis.error || openDagen.error || vorige.error || open.error || volgende.error) throw Error('mep_bron');
  const dagen=[...new Set<string>((openDagen.data??[]).map(r=>r.werkdag))];
  moment.dagen=dagen.length;
  if (dagen.length<3 || !basis.data?.length) return moment;
  const ankers:ProefStand[]=(archief.data??[]).map(r=>r.details.mep);
  const les=vergelijk(ankers,basis.data,dagen,dag);
  moment.vergelijking=les;
  if (einde) return moment;
  const eerste=ankers.find(a=>a.dag===dag);
  moment.anker=!eerste;
  moment.dagstaat=eerste?.dagstaat??startRaming(moment,basis.data,dagen,les);
  const oud:Verkoop[]=vorige.data?.[0]?.details?.mep?.verkoop??[];
  const profiel=[...oud.filter(v=>v.dag<van),...moment.verkoop.filter(v=>v.dag<dag)];
  if (open.data===true || moment.verkoop.some(v=>v.dag===dag)) {
    moment.adviezen.push(metDagadvies(prognose(dag,moment,basis.data,dagen,profiel,8,les),moment.dagstaat));
  }
  if (volgende.data && volgende.data>dag && volgende.data<EINDE) {
    moment.adviezen.push(prognose(volgende.data,moment,basis.data,dagen,profiel,8,les));
  }
  // Na middernacht mag de late dienst de vorige werkdag nog beoordelen, tot 06.00 uur.
  const gisteren=verschuif(dag,-1);
  const vorigeDag=ankers.find(a=>a.dag===gisteren);
  if (slot<12 && vorigeDag?.dagstaat && dagen.includes(gisteren)) {
    const avond={...moment,dag:gisteren,slot:46};
    moment.adviezen.push(metDagadvies(prognose(gisteren,avond,[],[],[]),vorigeDag.dagstaat));
  }
  return moment;
}
