import json,os,urllib.request,time
from pathlib import Path
s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
def call(lang,id='73333333-3333-4333-8333-333333333334',kind='taak'):
 req=urllib.request.Request('http://127.0.0.1:8001/functions/v1/foodbar-keuken-vertalen',data=json.dumps({'kind':kind,'id':id,'taal':lang,'locatie':'Midsland','afdeling':'keuken'}).encode(),headers={'Content-Type':'application/json','apikey':os.environ['SUPABASE_PUBLISHABLE_KEY'],'Authorization':'Bearer '+s['access_token']})
 with urllib.request.urlopen(req,timeout=300) as r:return r.status,json.loads(r.read())
for lang in ['nl','en','es']:
 status,data=call(lang)
 assert status==200
 print('ACTUAL GATEWAY',lang,'CACHE',data.get('cache'),'MODEL',data.get('model'),flush=True)
 print(json.dumps(data,ensure_ascii=False),flush=True)
 if lang=='nl':assert data.get('model') is False
 else:
  f=next(f for f in data['fields'] if f['key']=='notitie')
  if not f['veilig']:
   assert f['text']==f['bron'] and f['onzeker'];continue
  assert '2 hours' in f['text'] if lang=='en' else '2 horas' in f['text']
  assert 'onion' in f['text'] if lang=='en' else 'cebolla' in f['text']
  assert 'milk' in f['text'] if lang=='en' else 'leche' in f['text']
  assert 'peanut' in f['text'] if lang=='en' else ('cacahuete' in f['text'] or 'maní' in f['text'])
  assert f['onzeker']
print('PASS actual generics/hour/negation/ambiguity gateway',flush=True)
