"""Echte gatewaytest met synthetische MEP, jargon/typefouten/ontkenningen; alleen lokale draft."""
import json,os,urllib.request
from pathlib import Path
s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
base='http://127.0.0.1:8001'
def call(body):
 req=urllib.request.Request(base+'/functions/v1/foodbar-keuken-vertalen',data=json.dumps(body).encode(),headers={'Content-Type':'application/json','apikey':os.environ['SUPABASE_PUBLISHABLE_KEY'],'Authorization':'Bearer '+s['access_token']})
 try:
  with urllib.request.urlopen(req,timeout=120) as r:return r.status,json.loads(r.read())
 except urllib.error.HTTPError as e:return e.code,json.loads(e.read())
for ident,language in [('73333333-3333-4333-8333-333333333331','en'),('73333333-3333-4333-8333-333333333331','es'),('73333333-3333-4333-8333-333333333332','nl'),('73333333-3333-4333-8333-333333333333','en'),('73333333-3333-4333-8333-333333333333','es')]:
 status,out=call({'kind':'taak','id':ident,'taal':language,'locatie':'Midsland','afdeling':'keuken'})
 print('SYNTHETIC',language,'HTTP',status,'CACHE',out.get('cache'))
 for f in out.get('fields',[]):print(f['key'],f['text'],'SAFE',f['veilig'],'UNCERTAIN',f['onzeker'])
 assert status==200
 assert all(f['veilig'] for f in out['fields'])
 if language=='nl':assert 'No añadir' not in str(out) or any('Geen' in f['text'] for f in out['fields'])
status,out=call({'kind':'overdracht','id':'75555555-5555-4555-8555-555555555552','taal':'en','locatie':'Midsland','afdeling':'keuken'})
assert status==404;print('SERVICE_SOURCE_BLOCKED',status)
status,out=call({'kind':'taak','id':'73333333-3333-4333-8333-333333333331','taal':'en','locatie':'West','afdeling':'keuken'})
assert status==400;print('WEST_REQUEST_BLOCKED',status)
