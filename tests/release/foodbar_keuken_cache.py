import concurrent.futures,json,os,urllib.request
from pathlib import Path
s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
body={'kind':'taak','id':'73333333-3333-4333-8333-333333333332','taal':'nl','locatie':'Midsland','afdeling':'keuken'}
def call(_):
 req=urllib.request.Request('http://127.0.0.1:8001/functions/v1/foodbar-keuken-vertalen',data=json.dumps(body).encode(),headers={'Content-Type':'application/json','apikey':os.environ['SUPABASE_PUBLISHABLE_KEY'],'Authorization':'Bearer '+s['access_token']})
 with urllib.request.urlopen(req) as r:
  out=json.loads(r.read());assert out['cache'] is True;return out
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as e:
 a,b=list(e.map(call,range(2)));assert a==b
print('PASS gelijktijdige identieke aanvragen lezen hetzelfde cacheantwoord zonder nieuwe generatie')
