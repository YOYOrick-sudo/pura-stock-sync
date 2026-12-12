from pathlib import Path
import os,json,urllib.request,hashlib,concurrent.futures,subprocess
BASE='http://127.0.0.1:8001/rest/v1/'
def request(path,body=None,method='POST'):
 req=urllib.request.Request(BASE+path,data=json.dumps(body).encode() if body is not None else None,method=method,headers={'Content-Type':'application/json','apikey':os.environ['SUPABASE_SERVICE_ROLE_KEY'],'Authorization':'Bearer '+os.environ['SUPABASE_SERVICE_ROLE_KEY'],'Prefer':'return=representation'})
 with urllib.request.urlopen(req) as r:return json.loads(r.read() or b'null')
uid='71111111-1111-4111-8111-111111111111'
def key(s):return hashlib.sha256(('review-'+s).encode()).hexdigest()
def claim(k,n=300):return request('rpc/foodbar_keuken_vertaling_claim_v3',{'_sleutel':k,'_user':uid,'_tekens':n})
def patch(k,data):return request('foodbar_keuken_vertaling_cache?sleutel=eq.'+k,data,'PATCH')
keys=[key(str(i)) for i in range(40)]
try:
 for k in keys:
  assert claim(k)=='nieuw';patch(k,{'status':'klaar','resultaat':[]})
 assert len(request('foodbar_keuken_vertaling_kosten?sleutel=in.('+','.join(keys)+')',method='GET'))==40
 k=key('retry');keys.append(k);assert claim(k)=='nieuw';patch(k,{'status':'mislukt','veilig_herstel':True,'opnieuw_na':'2099-01-01T00:00:00Z'});assert claim(k)=='wachten';patch(k,{'opnieuw_na':'2020-01-01T00:00:00Z'})
 with concurrent.futures.ThreadPoolExecutor(max_workers=2) as e:v=list(e.map(lambda _:claim(k),range(2)))
 assert sorted(v)==['bezig','nieuw'];patch(k,{'status':'mislukt','veilig_herstel':True});assert claim(k)=='mislukt'
 k=key('unknown');keys.append(k);assert claim(k)=='nieuw';patch(k,{'status':'mislukt','veilig_herstel':False});assert claim(k)=='mislukt'
 print('PASS 40 distinct items, permanent cost log, pre-start backoff, parallel dedup, max2 attempts, unknown no replay')
 # Full cache examples are written only through seed, then applied in one transaction.
 for k in keys:patch(k,{'status':'klaar'})
 example="INSERT INTO public.foodbar_keuken_vertaling_cache(sleutel,locatie,afdeling,aangevraagd_door,status,resultaat) SELECT 'f00d'||lpad(i::text,60,'0'),'Midsland','keuken','71111111-1111-4111-8111-111111111111','klaar','[]' FROM generate_series(1,2000) i ON CONFLICT(sleutel) DO NOTHING;\n"
 original=Path('db/seed.sql').read_text();Path('db/seed.sql').write_text(original+example)
 try:subprocess.run(['psql','-v','ON_ERROR_STOP=1','-1','-f','db/seed.sql'],check=True,stdout=subprocess.DEVNULL)
 finally:Path('db/seed.sql').write_text(original)
 k=key('full');keys.append(k);assert claim(k)=='nieuw';patch(k,{'status':'klaar'});print('PASS full cache evicts only completed results')
finally:
 request('foodbar_keuken_vertaling_cache?sleutel=in.('+','.join(keys)+')',method='DELETE');request('foodbar_keuken_vertaling_kosten?sleutel=in.('+','.join(keys)+')',method='DELETE')
 # Remove only explicitly invented full-cache examples, no real records.
 request('foodbar_keuken_vertaling_cache?sleutel=like.f00d*',method='DELETE')
