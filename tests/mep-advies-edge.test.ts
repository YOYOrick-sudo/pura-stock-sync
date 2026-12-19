import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {createClient} from '@supabase/supabase-js';
import {mepMoment} from '../supabase/functions/lightspeed-sync/mepProef';
import {verschuif} from '../supabase/functions/_shared/mepAdvies';

vi.mock('npm:@supabase/supabase-js@2',async()=>await import('@supabase/supabase-js'));
const dag='2026-12-19';
const inst=new Date(dag+'T18:30:02+01:00');
const server='https://mep-test.invalid';
const historie=Array.from({length:15},(_,i)=>({datum:verschuif(dag,-i-1),lightspeed_product_id:'4705081',productnaam:'geroosterde Bloemkool',aantal:3}));
let serve:(req:Request)=>Promise<Response>;
let db, toegestaan:boolean, conflict:boolean, mislukt:boolean, writes:number, bezoeken:string[];
const json=(value:unknown)=>Response.json(value);
const call=async(body={},ingelogd=true)=>{
  const response=await serve(new Request(server,{method:'POST',
    headers:ingelogd?{Authorization:'Bearer fixture'}:{},
    body:JSON.stringify({vestiging:'Midsland',afdeling:'keuken',actie:'lees',...body})}));
  return {status:response.status,body:await response.json()};
};
const stem={actie:'beoordeel',id:'run',datum:dag,product:'bloemkool',keuze:'goed'};
beforeEach(async()=>{
  vi.resetModules();
  vi.useFakeTimers({toFake:['Date']});
  vi.setSystemTime(inst);
  toegestaan=true;conflict=false;mislukt=false;writes=0;bezoeken=[];
  vi.stubGlobal('Deno',{env:{get:(k:string)=>k==='SUPABASE_URL'?server:'test'},serve:fn=>{serve=fn}});
  vi.stubGlobal('fetch',async(input:string,init:RequestInit={})=>{
    const url=new URL(input);
    if(url.origin!==server) throw Error('Onverwacht netwerk');
    const key=url.pathname.split('/').pop();
    bezoeken.push(key);
    const q=url.searchParams;
    if(key==='user') return json({id:'iPad',role:'authenticated'});
    if(key==='heeft_vestiging') return json(toegestaan && JSON.parse(String(init.body))._loc==='Midsland');
    if(key==='mep_is_open') return json(true);
    if(key==='mep_volgende_open_dag') return json('2026-12-20');
    if(q.get('vestiging')!=='eq.Midsland') throw Error('Vestiging ontbreekt');
    if(key==='kassa_verkoop_dag') return json(historie);
    if(key==='omzet_uren') return json(historie.map(h=>({werkdag:h.datum})));
    if(key!=='sync_runs') throw Error('Onverwachte tabel');
    if(q.get('details->mep->>soort')==='eq.historie') return json([]);
    if(q.get('bron')!=='eq.lightspeed'||q.get('type')!=='eq.auto'||q.get('status')!=='eq.ok') throw Error('Scope');
    if(init.method==='PATCH'){
      writes++;
      if(mislukt) return new Response('fout',{status:400});
      if(conflict){
        conflict=false;
        db.details.mep.reacties[dag+'/tahini']={keuze:'veel',tijd:inst.toISOString()};
        db.details.mep_rev++;
      }
      if(q.get('details->>mep_rev')!=='eq.'+db.details.mep_rev || q.get('id')!=='eq.run') return json([]);
      db.details=JSON.parse(String(init.body)).details;
      return json({id:'run'});
    }
    if(q.get('periode_tot')!=='eq.'+dag) return json([]);
    return json([db]);
  });
  const admin=createClient(server,'fixture',{auth:{persistSession:false}});
  const m=await mepMoment(admin,'Midsland',[{ophaaldag:dag,timestamp:dag+'T18:10:00+01:00',
    items:[{product_id:'4705081',naam:'geroosterde bloemkool',aantal:3}]}],'2026-12-18',dag,inst);
  db={id:'run',details:{verkoop_rijen:42,mep:m,mep_rev:0}};
  bezoeken=[];
  await import('../supabase/functions/mep-advies/index');
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()});

describe('Afgeschermd MEP-advies',()=>{
  it('weigert uitgelogd, West, bediening en een ontbrekend recht zonder verkoop op te vragen',async()=>{
    expect((await call({},false)).status).toBe(401);
    expect((await call({vestiging:'West'})).status).toBe(403);
    expect((await call({afdeling:'bediening'})).status).toBe(403);
    toegestaan=false;
    expect((await call(stem)).status).toBe(403);
    expect(bezoeken).not.toContain('sync_runs');
    expect(writes).toBe(0);
  });
  it('geeft alleen de keukenraming en de bron terug',async()=>{
    const r=await call();
    expect(r.status).toBe(200);
    expect(r.body.bron).toBe('bon');
    expect(r.body.adviezen.map(b=>b.datum)).toEqual([dag,'2026-12-20']);
    expect(r.body.adviezen[0].regels[0]).toMatchObject({id:'bloemkool',verbruik:600,laatste:600});
    expect(JSON.stringify(r.body)).not.toMatch(/4705081|verkoop|omzet|mep_rev/);
  });
  it('onthoudt elke keuze, bewaart de overige velden en voorkomt dubbeltellen',async()=>{
    for(const keuze of ['weinig','goed','veel']){
      expect((await call({...stem,keuze})).status).toBe(200);
      expect((await call({...stem,keuze})).status).toBe(200);
      expect((await call()).body.adviezen[0].regels[0].keuze).toBe(keuze);
    }
    expect(writes).toBe(3);
    expect(db.details.verkoop_rijen).toBe(42);
    expect(Object.keys(db.details.mep.reacties)).toHaveLength(1);
  });
  it('bewaart andere feedback bij gelijktijdige wijzigingen',async()=>{
    conflict=true;
    const r=await call(stem);
    expect(r.status).toBe(200);
    expect(writes).toBe(2);
    expect(db.details.mep.reacties[dag+'/tahini'].keuze).toBe('veel');
    expect(db.details.mep.reacties[dag+'/bloemkool'].keuze).toBe('goed');
  });
  it('blokkeert een vorige stand en ongeldige invoer',async()=>{
    expect((await call({...stem,id:'oud'})).status).toBe(409);
    expect((await call({...stem,product:'onbekend'})).status).toBe(400);
    expect((await call({...stem,keuze:'overschrijf'})).status).toBe(400);
    expect(writes).toBe(0);
  });
  it('toont een opslagfout en verbergt verouderde ramingen',async()=>{
    mislukt=true;
    expect((await call(stem)).status).toBe(503);
    expect(db.details.mep_rev).toBe(0);
    vi.setSystemTime(new Date(+inst+46*60000));
    expect((await call()).body.status).toBe('verouderd');
    expect((await call(stem)).status).toBe(409);
  });
  it('leest geen bron voor West of na afloop',async()=>{
    const admin=createClient(server,'fixture',{auth:{persistSession:false}});
    expect(await mepMoment(admin,'West',[],dag,dag,inst)).toBeNull();
    vi.setSystemTime(new Date('2027-01-02T00:00:00+01:00'));
    expect(await mepMoment(admin,'Midsland',[],dag,dag,new Date())).toBeNull();
    expect((await call()).body.status).toBe('gestopt');
    expect(bezoeken).not.toContain('sync_runs');
  });
});
