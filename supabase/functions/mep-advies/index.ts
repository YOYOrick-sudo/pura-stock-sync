import { createClient } from 'npm:@supabase/supabase-js@2';
import { LOCATIE, lokaal, proefActief, tijdSoort, START, verschuif } from '../_shared/mepAdvies.ts';
import type { Keuze, ProefStand } from '../_shared/mepAdvies.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Cache-Control': 'private, no-store',
};
function antwoord(data:unknown,status=200) {
  return Response.json(data,{headers:cors,status});
}
function overzicht(id:string, stand:ProefStand) {
  // Alleen keukenhoeveelheden. De ruwe producttotalen en overige syncgegevens blijven op de server.
  return {
    status:'ok', id, dag:stand.dag, tijd:stand.tijd, slot:stand.slot, bron:tijdSoort(stand),
    vergeleken:stand.vergelijking?.dagen??0, beperkt:stand.correcties>0 || stand.afgezonderd>0, dagen:stand.dagen,
    adviezen:stand.adviezen.map(blok=>({
      datum:blok.datum,
      regels:blok.regels.map(r=>({...r,keuze:stand.reacties[blok.datum+'/'+r.id]?.keuze??null})),
    })),
  };
}

Deno.serve(async req=>{
  if (req.method==='OPTIONS') return new Response('ok',{headers:cors});
  if (req.method!=='POST') return antwoord({error:'method'},405);
  const authorization=req.headers.get('Authorization');
  if (!authorization) return antwoord({error:'unauthorized'},401);
  try {
    const url=Deno.env.get('SUPABASE_URL')!;
    const auth=createClient(url,Deno.env.get('SUPABASE_ANON_KEY')!,{
      global:{headers:{Authorization:authorization}},auth:{persistSession:false},
    });
    const {data:identiteit,error:authFout}=await auth.auth.getUser();
    if (authFout || !identiteit.user) return antwoord({error:'unauthorized'},401);
    const input=await req.json().catch(()=>null);
    if (input?.vestiging!==LOCATIE || input?.afdeling!=='keuken') return antwoord({error:'forbidden'},403);
    const recht=await auth.rpc('heeft_vestiging',{_user_id:identiteit.user.id,_loc:LOCATIE});
    if (recht.error || recht.data!==true) return antwoord({error:'forbidden'},403);
    const nu=new Date();
    if (!proefActief(LOCATIE,nu)) return antwoord({status:'gestopt'});
    const {dag}=lokaal(nu);
    const schrijf=input.actie==='beoordeel';
    if (input.actie!=='lees' && !schrijf) return antwoord({error:'actie'},400);
    if (schrijf && (!['weinig','goed','veel'].includes(input.keuze) ||
      typeof input.id!=='string' || typeof input.product!=='string' || typeof input.datum!=='string')) {
      return antwoord({error:'invoer'},400);
    }
    const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
    // Eén keukenreactie per werkdag en halfproduct, ook na een halfuurupdate. Vergelijk bij elke
    // wijziging de versie zodat twee iPads geen andere beoordelingen overschrijven.
    for (let poging=0;poging<3;poging++) {
      const {data:run,error}=await admin.from('sync_runs').select('id,details,klaar_op')
        .eq('bron','lightspeed').eq('vestiging',LOCATIE).eq('type','auto').eq('status','ok')
        .eq('periode_tot',dag).order('klaar_op',{ascending:false}).limit(1).maybeSingle();
      if (error) throw Error('bron');
      const stand:ProefStand|undefined=run?.details?.mep;
      if (!run || !stand || stand.soort!=='actueel' || stand.dag!==dag || !stand.adviezen.length) {
        return antwoord({status:'wachten'},schrijf?409:200);
      }
      const leeftijd=nu.getTime()-Date.parse(stand.tijd);
      if (!Number.isFinite(leeftijd) || leeftijd<0 || leeftijd>45*60_000) {
        return antwoord({status:'verouderd',tijd:stand.tijd},schrijf?409:200);
      }
      // Schrijf in het eerste geslaagde meetmoment van die dag. De hoeveelheden komen
      // altijd uit de laatste geldige peiling. Oudere versies blijven tijdens uitrol leesbaar.
      const gisteren=verschuif(dag,-1);
      const ankers=stand.versie===2
        ? await admin.from('sync_runs').select('id,details').eq('bron','lightspeed').eq('vestiging',LOCATIE)
          .eq('type','auto').eq('status','ok').eq('details->mep->>anker','true')
          .in('periode_tot',gisteren>=START?[gisteren,dag]:[dag]).order('klaar_op',{ascending:true}).limit(4)
        : {data:[run],error:null};
      if (ankers.error) throw Error('anker');
      const nuRij=ankers.data?.find(r=>r.details.mep.dag===dag);
      const vorigeRij=ankers.data?.find(r=>r.details.mep.dag===gisteren);
      if (!nuRij) throw Error('anker_ontbreekt');
      const gedeeld={...stand,reacties:{...vorigeRij?.details.mep.reacties,...nuRij.details.mep.reacties}};
      if (!schrijf) return antwoord(overzicht(run.id,gedeeld));
      if (input.id!==run.id) return antwoord({error:'vernieuw'},409);
      const blok=stand.adviezen.find(b=>b.datum===input.datum);
      if (!blok?.regels.some(r=>r.id===input.product && (stand.versie===2 || r.verwacht>0))) return antwoord({error:'onbekend'},400);
      const sleutel=blok.datum+'/'+input.product;
      const keuze:Keuze=input.keuze;
      const doel=blok.datum===gisteren?vorigeRij:nuRij;
      if (!doel) return antwoord({error:'vernieuw'},409);
      const opslag:ProefStand=doel.details.mep;
      if (opslag.reacties[sleutel]?.keuze===keuze) return antwoord(overzicht(run.id,gedeeld));
      const rev=doel.details.mep_rev;
      if (!Number.isSafeInteger(rev)) throw Error('versie');
      const stem={keuze,tijd:nu.toISOString()};
      const bijgewerkt={...opslag,reacties:{...opslag.reacties,[sleutel]:stem}};
      const {data:result,error:fout}=await admin.from('sync_runs')
        .update({details:{...doel.details,mep:bijgewerkt,mep_rev:rev+1}})
        .eq('id',doel.id).eq('vestiging',LOCATIE).eq('bron','lightspeed').eq('type','auto')
        .eq('status','ok').eq('details->>mep_rev',String(rev)).select('id').maybeSingle();
      if (fout) throw Error('opslaan');
      if (result?.id===doel.id) {
        gedeeld.reacties[sleutel]=stem;
        return antwoord(overzicht(run.id,gedeeld));
      }
    }
    return antwoord({error:'vernieuw'},409);
  } catch {
    return antwoord({error:'niet_beschikbaar'},503);
  }
});
