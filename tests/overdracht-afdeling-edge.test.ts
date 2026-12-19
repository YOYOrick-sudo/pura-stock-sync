import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('npm:@supabase/supabase-js@2/cors',()=>({corsHeaders:{}}));
vi.mock('npm:@supabase/supabase-js@2',async()=>await import('@supabase/supabase-js'));
vi.mock('npm:zod@3',async()=>({z:(await import('zod')).z}));
vi.mock('npm:@lovable.dev/ai-gateway@0.2.1',()=>({GatewayError:class extends Error{}}));
const vertaal=vi.hoisted(()=>vi.fn());
vi.mock('../supabase/functions/foodbar-keuken-vertalen/model.ts',()=>({vertaalMetModel:vertaal}));

const server='https://overdracht.invalid';
const id='af2b9ee4-9900-4bfc-b911-84070acf52c5';
const keuken='00712979-4547-4e31-b10e-7e76436039bc';
const bericht='Zet ook de lantaarns aan.';
let serve:(req:Request)=>Promise<Response>;
let recht:boolean, sleutels:string[];
const vraag=async (extra={})=>{
  const resp=await serve(new Request(server,{method:'POST',headers:{Authorization:'Bearer fixture'},
    body:JSON.stringify({locatie:'Midsland',afdeling:'bediening',id,kind:'overdracht',taal:'es',...extra})}));
  return {code:resp.status,body:await resp.json()};
};
beforeEach(async()=>{
  vi.resetModules();
  recht=true; sleutels=[];
  vertaal.mockImplementation((velden:{key:string;text:string}[],taal:string)=>velden.map(v=>({
    key:v.key,bron:v.text,text:taal==='es'?'Enciende también los faroles.':'Turn on the lanterns too.',veilig:true,onzeker:[],
  })));
  vi.stubGlobal('Deno',{env:{get:(k:string)=>k==='SUPABASE_URL'?server:k.includes('ANTHROPIC')?undefined:'test'},serve:(fn:typeof serve)=>{serve=fn}});
  vi.stubGlobal('fetch',async (input:string, init:RequestInit={})=>{
    const url=new URL(input);
    if(url.origin!==server) throw Error('Onverwacht netwerk');
    const q=url.searchParams;
    switch(url.pathname.split('/').pop()){
      case 'user':return Response.json({id:'iPad',role:'authenticated'});
      case 'heeft_vestiging':return Response.json(recht && JSON.parse(String(init.body))._loc==='Midsland');
      case 'handover_memos': {
        const afd=q.get('afdeling');
        const klopt=q.get('location')==='eq.Midsland' && (afd==='eq.bediening' && q.get('id')==='eq.'+id ||
          afd==='eq.keuken' && q.get('id')==='eq.'+keuken);
        return Response.json(klopt?[{message:bericht}]:[]);
      }
      case 'foodbar_keuken_vertaling_claim_v3':
        sleutels.push(JSON.parse(String(init.body))._sleutel);
        return Response.json('nieuw');
      case 'foodbar_keuken_vertaling_cache':if(init.method==='PATCH')return Response.json([]);break;
    }
    throw Error('Onverwachte bron');
  });
  await import('../supabase/functions/foodbar-keuken-vertalen/index');
});
afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks()});

it('vertaalt de bediening naar ES en EN en houdt de keuken apart, ook bij identieke tekst',async()=>{
  expect((await vraag()).body.fields[0]).toMatchObject({bron:bericht,text:'Enciende también los faroles.'});
  expect((await vraag({taal:'en'})).body.fields[0].text).toBe('Turn on the lanterns too.');
  expect((await vraag({afdeling:'keuken',id:keuken})).code).toBe(200);
  expect((await vraag({taal:'nl'})).body.fields[0].text).toBe(bericht);
  expect(new Set(sleutels).size).toBe(3);
  expect(vertaal).toHaveBeenCalledTimes(3);
});
it('blokkeert vreemde bron, verkeerde afdeling, vrije tekst, West en ontbrekende rechten',async()=>{
  expect((await vraag({id:keuken})).code).toBe(404);
  expect((await vraag({afdeling:'keuken'})).code).toBe(404);
  for(const extra of [{kind:'taak'},{afdeling:'bar'},{message:'vrij'},{locatie:'West'}]) {
    expect((await vraag(extra)).code).toBe(400);
  }
  recht=false;
  expect((await vraag()).code).toBe(403);
  expect(sleutels).toHaveLength(0);
  expect(vertaal).not.toHaveBeenCalled();
});
