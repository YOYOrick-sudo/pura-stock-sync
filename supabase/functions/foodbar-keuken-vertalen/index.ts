import { bronInDoeltaal } from './lokaleTaal.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { GatewayError } from 'npm:@lovable.dev/ai-gateway@0.2.1';
import { z } from 'npm:zod@3';
import { vertaalMetModel } from './model.ts';
import { vertalingSleutelInvoer, veiligTijdelijkHerstel, type TekstVeld } from './logica.ts';
const Body=z.object({ kind:z.enum(['taak','planning','overdracht','recept','receptoptie','interne-regel','interne-aanvraag','interne-artikel','handeling']), id:z.string().uuid(), taal:z.enum(['nl','en','es']), locatie:z.literal('Midsland'), afdeling:z.literal('keuken') }).strict();
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  if(req.method!=='POST') return json({error:'method'},405);
  let sleutel:string|undefined;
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
    const {kind,id,taal}=parsed.data;
    const velden:TekstVeld[]=[]; const namen:string[]=[];
    const voeg=(key:string,text:unknown)=>{if(typeof text==='string'&&text.trim()) velden.push({key,text});};
    let recipeId:string|null=null; let methodeId:string|null=null;
    if(kind==='overdracht') {
      const {data,error}=await auth.from('handover_memos').select('message').eq('id',id).eq('location','Midsland').eq('afdeling','keuken').maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voeg('message',data.message);
    } else if(kind==='taak') {
      const {data,error}=await auth.from('mep_taken').select('titel,handeling,notitie,recept_id,methode_id').eq('id',id).eq('vestiging','Midsland').maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voeg('titel',data.titel);voeg('handeling',data.handeling);voeg('notitie',data.notitie);recipeId=data.recept_id;methodeId=data.methode_id;
    } else if(kind==='planning') {
      const {data,error}=await auth.from('mep_planning').select('titel,handeling,notes,recipe_id').eq('id',id).eq('location','Midsland').maybeSingle();
      if(error||!data) return json({error:'source_not_accessible'},404);
      voeg('titel',data.titel);voeg('handeling',data.handeling);voeg('notes',data.notes);recipeId=data.recipe_id;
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
      if(recipe) voeg('recipe.name',recipe.name);
      for(const m of methodes??[]) voeg(`method.${m.id}.type`,m.type);
    } else if(recipeId) {
      const {data:recipe,error}=await auth.from('recipes').select('name,description,bereiding,allergenen_notitie').eq('id',recipeId).maybeSingle();
      if(error) return json({error:'source_not_accessible'},404);
      if(recipe) {if(!/^(ui|uien|melk|pinda|pindas|pinda’s|noten|ei|eieren|soja|sesam|kokosmelk|tahini)$/i.test(recipe.name.trim())) namen.push(recipe.name);voeg('recipe.name',recipe.name);voeg('recipe.description',recipe.description);voeg('recipe.bereiding',recipe.bereiding);voeg('recipe.allergenen_notitie',recipe.allergenen_notitie);}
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
    if(velden.length===0) return json({fields:[],cache:true});
    if(velden.length>60||velden.some(v=>v.text.length>12000)||velden.reduce((n,v)=>n+v.text.length,0)>24000) return json({error:'source_too_large'},413);
    const lokaal=bronInDoeltaal(velden,taal);
    if(lokaal) return json({fields:lokaal,cache:true,model:false});
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(vertalingSleutelInvoer(velden,taal)+JSON.stringify(namen)));
    sleutel=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
    const {data:claim,error:ce}=await admin.rpc('foodbar_keuken_vertaling_claim_v3',{_sleutel:sleutel,_user:user.user.id,_tekens:velden.reduce((n,v)=>n+v.text.length,0)});
    if(ce) return json({error:'cache_unavailable'},503);
    if(claim==='klaar') {
      const {data,error}=await admin.from('foodbar_keuken_vertaling_cache').select('resultaat').eq('sleutel',sleutel).single();
      return error ? json({error:'cache_unavailable'},503) : json({fields:data.resultaat,cache:true});
    }
    if(claim==='wachten') return json({pending:true,queued:true},202);
    if(claim==='limiet') return json({error:'translation_budget'},429);
    if(claim==='bezig') {
      const {data}=await admin.from('foodbar_keuken_vertaling_cache').select('created_at').eq('sleutel',sleutel).maybeSingle();
      if(!data||Date.now()-Date.parse(data.created_at)>300000) return json({error:'uncertain_outcome'},503);
      return json({pending:true},202);
    }
    if(claim==='mislukt') return json({error:'previous_uncertain_outcome'},503);
    try {
      const fields=await vertaalMetModel(velden,taal,namen);
      const {error}=await admin.from('foodbar_keuken_vertaling_cache').update({resultaat:fields,status:'klaar',updated_at:new Date().toISOString()}).eq('sleutel',sleutel).eq('status','bezig');
      if(error) return json({error:'cache_unavailable'},503);
      console.info('keuken_vertaling_voltooid',{taal,velden:fields.length,veilig:fields.every(f=>f.veilig)});
      return json({fields,cache:false});
    } catch(e) {
      const herstel=e instanceof GatewayError&&veiligTijdelijkHerstel(e.code,e.outcome);
      const wacht=e instanceof GatewayError?Math.max(30000, (e.retryAfter??30)*1000):30000;
      await admin.from('foodbar_keuken_vertaling_cache').update({status:'mislukt',veilig_herstel:herstel,opnieuw_na:new Date(Date.now()+wacht).toISOString(),updated_at:new Date().toISOString()}).eq('sleutel',sleutel).eq('status','bezig');
      if(e instanceof GatewayError) console.warn('keuken_vertaling_fout',{code:e.code,outcome:e.outcome,ids:e.ids});
      else console.warn('keuken_vertaling_fout',{code:e instanceof Error&&['field_count','field_keys','review_contract','review_failed_after_generation','incomplete_model_response','generation_started_outcome_unknown'].includes(e.message)?e.message:'application_error'});
      return herstel?json({pending:true,queued:true},202):json({error:e instanceof GatewayError?e.code:'translation_failed'},503);
    }
  } catch {return json({error:'internal'},500);}
});
