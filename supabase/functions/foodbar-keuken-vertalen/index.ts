import { bronInDoeltaal } from './lokaleTaal.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { GatewayError } from 'npm:@lovable.dev/ai-gateway@0.2.1';
import { z } from 'npm:zod@3';
import { vertaalMetModel } from './model.ts';
import { CLAUDE_CACHE, ClaudeFout } from './claude.ts';
import { behoudDienstregels, vertalingSleutelInvoer, veiligTijdelijkHerstel, vasteTitel, splitsRegels, voegRegelsSamen, titelEmmers, titelSleutel, type TekstVeld, type VertaalVeld } from './logica.ts';
import titels from './titels.json' with { type: 'json' };
const TITELS=titels as Record<string,string[]>;
type Taal='nl'|'en'|'es';
const OVERDRACHT_CACHE='|overdracht-v5';
const claudeKey = Deno.env.get('FOODBAR_ANTHROPIC_API_KEY')?.trim() || undefined;
const Basis={ taal:z.enum(['nl','en','es']), locatie:z.literal('Midsland'), afdeling:z.literal('keuken') };
const Body=z.union([
  z.object({ kind:z.enum(['taak','planning','recept','receptoptie','interne-regel','interne-aanvraag','interne-artikel','handeling']), id:z.string().uuid(), ...Basis }).strict(),
  z.object({ kind:z.literal('overdracht'), id:z.string().uuid(), ...Basis, afdeling:z.enum(['keuken','bediening']) }).strict(),
  z.object({ kind:z.literal('receptlijst'), ...Basis }).strict(),
]);
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
const sha=async(tekst:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(tekst))),n=>n.toString(16).padStart(2,'0')).join('');
const tekens=(velden:TekstVeld[])=>velden.reduce((n,v)=>n+v.text.length,0);

// Keep reviewed translations available. A failed Lovable claim must not block a new Claude claim.
async function sleutels(invoer: string) {
  const basis = await sha(invoer);
  return { basis, sleutel: claudeKey ? await sha(invoer + CLAUDE_CACHE) : basis };
}

/** Eén modelronde voor een geclaimde sleutel; het resultaat of de mislukking wordt altijd in de cache vastgelegd. */
async function genereer(admin:SupabaseClient,sleutel:string,velden:TekstVeld[],taal:Taal,overdracht=false):Promise<{fields:VertaalVeld[]}|{status:number;body:Record<string,unknown>}> {
  try {
    const fields=await vertaalMetModel(velden,taal,[],overdracht,claudeKey);
    const {error}=await admin.from('foodbar_keuken_vertaling_cache').update({resultaat:fields,status:'klaar',updated_at:new Date().toISOString()}).eq('sleutel',sleutel).eq('status','bezig');
    if(error) return {status:503,body:{error:'cache_unavailable'}};
    console.info('keuken_vertaling_voltooid',{provider:claudeKey?'anthropic':'lovable',taal,velden:fields.length,veilig:fields.every(f=>f.veilig)});
    return {fields};
  } catch(e) {
    const toegangGeweigerd = e instanceof ClaudeFout && e.code === 'claude_access';
    const herstel = e instanceof ClaudeFout ? e.code === 'claude_rate_limit' :
      e instanceof GatewayError && veiligTijdelijkHerstel(e.code,e.outcome);
    const wacht = toegangGeweigerd ? 300_000 : e instanceof ClaudeFout ? Math.max(30, e.wachtSeconden) * 1000 :
      e instanceof GatewayError ? Math.max(30000,(e.retryAfter??30)*1000) : 30000;
    // An explicit key rejection starts no generation. Allow a later retry after key repair,
    // but report the first error immediately. The database limits each claim to two attempts.
    await admin.from('foodbar_keuken_vertaling_cache').update({status:'mislukt',veilig_herstel:herstel||toegangGeweigerd,opnieuw_na:new Date(Date.now()+wacht).toISOString(),updated_at:new Date().toISOString()}).eq('sleutel',sleutel).eq('status','bezig');
    if(e instanceof ClaudeFout) console.warn('keuken_vertaling_fout',{code:e.code});
    else if(e instanceof GatewayError) console.warn('keuken_vertaling_fout',{code:e.code,outcome:e.outcome,ids:e.ids});
    else console.warn('keuken_vertaling_fout',{code:e instanceof Error&&['field_count','field_keys','review_contract','review_failed_after_generation','incomplete_model_response','generation_started_outcome_unknown'].includes(e.message)?e.message:'application_error'});
    return herstel?{status:202,body:{pending:true,queued:true}}:{status:503,body:{error:e instanceof GatewayError?e.code:'translation_failed'}};
  }
}

/** Titels van alle actieve Midsland-recepten: vaste tabel eerst, nieuwe namen gebundeld en begrensd via dezelfde claim/cache. */
async function receptTitels(auth:SupabaseClient,admin:SupabaseClient,userId:string,taal:Taal) {
  if(taal==='nl') return json({titels:[],pending:false});
  const rijen:{id:string;naam:string}[]=[];
  for(let van=0;van<2000;van+=1000) {
    const {data,error}=await auth.from('recept_locaties').select('recept_id,recipes!inner(name,is_gearchiveerd)').eq('vestiging','Midsland').eq('is_actief',true).eq('recipes.is_gearchiveerd',false).order('recept_id').range(van,van+999);
    if(error) return json({error:'source_not_accessible'},404);
    for(const r of data??[]) {const recept=(Array.isArray(r.recipes)?r.recipes[0]:r.recipes) as {name?:string}|null; if(recept?.name) rijen.push({id:r.recept_id,naam:recept.name});}
    if((data??[]).length<1000) break;
  }
  const nieuw=rijen.filter(r=>!vasteTitel(r.naam,taal,TITELS)).map(r=>r.naam);
  const gevonden=new Map<string,string>(); let pending=false;
  const emmers=await Promise.all(titelEmmers(nieuw).map(async velden=>({
    velden, ...await sleutels(vertalingSleutelInvoer(velden,taal)+'titels')
  })));
  if(emmers.length) {
    const keys = [...new Set(emmers.flatMap(e=>[e.basis, e.sleutel]))];
    const {data:cache,error}=await admin.from('foodbar_keuken_vertaling_cache').select('sleutel,status,resultaat').in('sleutel',keys);
    if(error) return json({error:'cache_unavailable'},503);
    const stand=new Map((cache??[]).map(c=>[c.sleutel,c]));
    let gestart=false;
    for(const emmer of emmers) {
      const oud=stand.get(emmer.basis);
      const rij=oud?.status==='klaar'?oud:stand.get(emmer.sleutel);
      if(rij?.status==='klaar') {for(const f of (rij.resultaat??[]) as VertaalVeld[]) if(f.veilig&&f.text.trim()) gevonden.set(titelSleutel(f.bron),f.text);continue;}
      if(gestart) {pending=true;continue;}
      // Hooguit één nieuwe bundel per verzoek; de volgende komt bij de eerstvolgende controle.
      const {data:claim,error:ce}=await admin.rpc('foodbar_keuken_vertaling_claim_v3',{_sleutel:emmer.sleutel,_user:userId,_tekens:tekens(emmer.velden)});
      if(ce) continue;
      if(claim==='nieuw') {
        gestart=true;pending=true;
        const werk=genereer(admin,emmer.sleutel,emmer.velden,taal);
        const runtime=(globalThis as {EdgeRuntime?:{waitUntil(p:Promise<unknown>):void}}).EdgeRuntime;
        if(runtime) runtime.waitUntil(werk); else await werk;
      } else if(claim==='wachten'||claim==='bezig') pending=true;
    }
  }
  const titelsUit=rijen.flatMap(r=>{const text=vasteTitel(r.naam,taal,TITELS)??gevonden.get(titelSleutel(r.naam));return text?[{id:r.id,bron:r.naam,text}]:[];});
  return json({titels:titelsUit,pending});
}

Deno.serve(async req=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST') return json({error:'method'},405);
  const url=Deno.env.get('SUPABASE_URL');const anon=Deno.env.get('SUPABASE_ANON_KEY');const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!anon||!service) return json({error:'configuration'},500);
  const admin=createClient(url,service,{auth:{persistSession:false}});
  try {
    const auth=createClient(url,anon,{global:{headers:{Authorization:req.headers.get('Authorization')??''}},auth:{persistSession:false}});
    const {data:user,error:authError}=await auth.auth.getUser();
    if(authError||!user.user) return json({error:'unauthorized'},401);
    const {data:locatieRecht,error:rechtError}=await auth.rpc('heeft_vestiging',{_user_id:user.user.id,_loc:'Midsland'});
    if(rechtError||!locatieRecht) return json({error:'forbidden'},403);
    const parsed=Body.safeParse(await req.json().catch(()=>null));
    if(!parsed.success) return json({error:'invalid_input'},400);
    const {kind,taal}=parsed.data;
    if(parsed.data.kind==='receptlijst') return await receptTitels(auth,admin,user.user.id,taal);
    const id=parsed.data.id;
    const velden:TekstVeld[]=[]; const vast:VertaalVeld[]=[];
    const voeg=(key:string,text:unknown)=>{if(typeof text==='string'&&text.trim()) velden.push({key,text});};
    // Recepttitel (ook als MEP-taaktitel): vaste vertaling uit de servertabel; alleen onbekende titels gaan naar het model.
    const voegNaam=(key:string,naam:unknown)=>{
      if(typeof naam!=='string'||!naam.trim()) return;
      const titel=vasteTitel(naam,taal,TITELS);
      if(titel) vast.push({key,bron:naam,text:titel,veilig:true,onzeker:[]}); else voeg(key,naam);
    };
    let recipeId:string|null=null; let methodeId:string|null=null;
    if(kind==='overdracht') {
      const {data,error}=await auth.from('handover_memos').select('message').eq('id',id).eq('location','Midsland').eq('afdeling',parsed.data.afdeling).maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voeg('message',data.message);
    } else if(kind==='taak') {
      const {data,error}=await auth.from('mep_taken').select('titel,handeling,notitie,recept_id,methode_id').eq('id',id).eq('vestiging','Midsland').maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voegNaam('titel',data.titel);voeg('handeling',data.handeling);voeg('notitie',data.notitie);recipeId=data.recept_id;methodeId=data.methode_id;
    } else if(kind==='planning') {
      const {data,error}=await auth.from('mep_planning').select('titel,handeling,notes,recipe_id').eq('id',id).eq('location','Midsland').maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voegNaam('titel',data.titel);voeg('handeling',data.handeling);voeg('notes',data.notes);recipeId=data.recipe_id;
    } else if(kind==='recept'||kind==='receptoptie') {
      const {data,error}=await auth.from('recept_locaties').select('recept_id').eq('recept_id',id).eq('vestiging','Midsland').eq('is_actief',true).maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      recipeId=id;
    } else if(kind==='handeling') {
      const {data,error}=await auth.from('mep_handelingen').select('naam').eq('id',id).eq('vestiging','Midsland').eq('actief',true).maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voeg('naam',data.naam);
    } else {
      // Exactly the caller-scoped MEP projections used on the Midsland iPad.
      const resultaat=kind==='interne-regel'
        ? await auth.rpc('interne_mep_lijst',{p_vestiging:'Midsland'})
        : kind==='interne-aanvraag'
          ? await auth.rpc('interne_v2_lezen',{p_vestiging:'Midsland',p_kant:'mep'})
          : await auth.rpc('interne_v2_producten_lijst',{p_vestiging:'Midsland'});
      const idVeld=kind==='interne-regel'?'bestelling_id':kind==='interne-artikel'?'product_id':'id';
      const bron=Array.isArray(resultaat.data)&&resultaat.data.find((rij:Record<string,unknown>)=>rij[idVeld]===id);
      if(resultaat.error||!bron) return json({error:'source_not_accessible'},404);
      voeg('naam',bron.naam||bron.vrije_naam);voeg('vrije_naam',bron.vrije_naam);voeg('notitie',bron.notitie);
    }
    if(recipeId&&kind==='receptoptie') {
      const {data:recipe,error}=await auth.from('recipes').select('name').eq('id',recipeId).maybeSingle();
      const {data:methodes,error:me}=await auth.from('halffabricaat_methodes').select('id,type').eq('recept_id',recipeId).order('sort_order');
      if(error||me) return json({error:'source_not_accessible'},404);
      if(recipe) voegNaam('recipe.name',recipe.name);
      for(const m of methodes??[]) voeg(`method.${m.id}.type`,m.type);
    } else if(recipeId) {
      const {data:recipe,error}=await auth.from('recipes').select('name,description,bereiding,allergenen_notitie').eq('id',recipeId).maybeSingle();
      if(error) return json({error:'source_not_accessible'},404);
      // Interne herkomstverwijzingen (bron:…) zijn geen keukentekst en gaan niet naar het model.
      if(recipe) {voegNaam('recipe.name',recipe.name);if(!/^bron:/i.test((recipe.description??'').trim())) voeg('recipe.description',recipe.description);voeg('recipe.bereiding',recipe.bereiding);voeg('recipe.allergenen_notitie',recipe.allergenen_notitie);}
      const {data:steps,error:se}=await auth.from('recipe_steps').select('id,instruction').eq('recipe_id',recipeId).order('step_number');
      const {data:ingredients,error:ie}=await auth.from('recept_ingredienten').select('id,naam').eq('recept_id',recipeId).order('sort_order');
      if(se||ie) return json({error:'source_not_accessible'},404);
      for(const step of steps??[]) voeg(`step.${step.id}`,step.instruction);
      for(const ingredient of ingredients??[]) voeg(`ingredient.${ingredient.id}`,ingredient.naam);
    }
    if((kind==='planning'||kind==='recept')&&recipeId) {
      const {data,error}=await auth.from('halffabricaat_methodes').select('id,instructie,type').eq('recept_id',recipeId).order('sort_order');
      if(error) return json({error:'source_not_accessible'},404);
      for(const m of data??[]) {voeg(`method.${m.id}.instructie`,m.instructie);voeg(`method.${m.id}.type`,m.type);}
    }
    if(methodeId&&recipeId) {
      const {data,error}=await auth.from('halffabricaat_methodes').select('instructie,type').eq('id',methodeId).eq('recept_id',recipeId).maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voeg('method.instructie',data.instructie);voeg('method.type',data.type);
    }
    if(velden.length===0) return json({fields:vast,cache:true});
    // Recepttekst en overdracht gaan per regel naar het model: één onzekere regel houdt alleen zichzelf op de bron.
    const modelVelden=velden.flatMap(v=>/^(message$|recipe\.(bereiding|description|allergenen_notitie)|step\.|method\.)/.test(v.key)?splitsRegels(v):[v]);
    const uit=(fields:VertaalVeld[])=>[...vast,...voegRegelsSamen(velden,fields)];
    if(modelVelden.length>150||modelVelden.some(v=>v.text.length>12000)||tekens(modelVelden)>24000) return json({error:'source_too_large',fields:vast},413);
    const lokaal=bronInDoeltaal(modelVelden,taal,kind==='overdracht');
    if(lokaal) return json({fields:uit(lokaal),cache:true,model:false});
    // Overdracht heeft een eigen cacheversie, zodat een herziene controle alleen de overdracht opnieuw beoordeelt.
    const versie = taal==='en' ? '|overdracht-v6' : OVERDRACHT_CACHE;
    const afdelingCache = parsed.data.afdeling==='bediening' ? '|bediening' : '';
    const invoer=vertalingSleutelInvoer(modelVelden,taal);
    const {basis,sleutel}=await sleutels(invoer+(kind==='overdracht'?versie+afdelingCache:''));
    // Zelfde provider, volledige bron, taal en afdeling. Geen extra modelaanroep.
    const toon=async (fields:VertaalVeld[])=>{
      if(kind!=='overdracht'||taal!=='en'||!claudeKey||!fields.some(v=>!v.veilig)) return uit(fields);
      const vorige=await sleutels(invoer+OVERDRACHT_CACHE+afdelingCache);
      const {data}=await admin.from('foodbar_keuken_vertaling_cache').select('resultaat')
        .eq('sleutel',vorige.sleutel).eq('status','klaar').maybeSingle();
      return uit(data?.resultaat ? behoudDienstregels(modelVelden,fields,data.resultaat) : fields);
    };
    if (basis !== sleutel) {
      const {data:oud,error}=await admin.from('foodbar_keuken_vertaling_cache').select('resultaat')
        .eq('sleutel',basis).eq('status','klaar').maybeSingle();
      if(error) return json({error:'cache_unavailable',fields:vast},503);
      if(oud) return json({fields:uit(oud.resultaat as VertaalVeld[]),cache:true});
    }
    const {data:claim,error:ce}=await admin.rpc('foodbar_keuken_vertaling_claim_v3',{_sleutel:sleutel,_user:user.user.id,_tekens:tekens(modelVelden)});
    if(ce) return json({error:'cache_unavailable',fields:vast},503);
    if(claim==='klaar') {
      const {data,error}=await admin.from('foodbar_keuken_vertaling_cache').select('resultaat').eq('sleutel',sleutel).single();
      return error ? json({error:'cache_unavailable',fields:vast},503) : json({fields:await toon(data.resultaat as VertaalVeld[]),cache:true});
    }
    if(claim==='wachten') return json({pending:true,queued:true,fields:vast},202);
    if(claim==='limiet') return json({error:'translation_budget',fields:vast},429);
    if(claim==='bezig') {
      const {data}=await admin.from('foodbar_keuken_vertaling_cache').select('created_at').eq('sleutel',sleutel).maybeSingle();
      if(!data||Date.now()-Date.parse(data.created_at)>300000) return json({error:'uncertain_outcome',fields:vast},503);
      return json({pending:true,fields:vast},202);
    }
    if(claim==='mislukt') return json({error:'previous_uncertain_outcome',fields:vast},503);
    const resultaat=await genereer(admin,sleutel,modelVelden,taal,kind==='overdracht');
    return 'fields' in resultaat ? json({fields:await toon(resultaat.fields),cache:false}) : json({...resultaat.body,fields:vast},resultaat.status);
  } catch {return json({error:'internal'},500);}
});
