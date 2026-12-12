exec(open('/tmp/browser/keuken-review/gateway.py').read().split('for lang in')[0])
import hashlib,subprocess
from urllib.parse import urlencode
# Simulated pre-execution rejection of the exact real-source claim, never a fake successful model response.
base='http://127.0.0.1:8001/rest/v1/'
def admin(path,body=None,method='GET'):
 req=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,method=method,headers={'apikey':os.environ['SUPABASE_SERVICE_ROLE_KEY'],'Authorization':'Bearer '+os.environ['SUPABASE_SERVICE_ROLE_KEY'],'Content-Type':'application/json'})
 with urllib.request.urlopen(req) as r:return json.loads(r.read() or b'null')
uid=s['user']['id'];id='73333333-3333-4333-8333-333333333333'
row=admin('mep_taken?'+urlencode({'id':'eq.'+id,'select':'titel,handeling,notitie'}))[0]
fields=[{'key':k,'text':row[k]} for k in ['titel','handeling','notitie']]
# Native JS JSON hash order, UTF8 and empty proper names match function.
obj={'locatie':'Midsland','afdeling':'keuken','versie':'keuken-v6','taal':'en','velden':fields}
key=hashlib.sha256((json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'[]').encode()).hexdigest()
admin('foodbar_keuken_vertaling_cache?sleutel=eq.'+key,method='DELETE')
admin('foodbar_keuken_vertaling_cache',{'sleutel':key,'locatie':'Midsland','afdeling':'keuken','aangevraagd_door':uid,'status':'mislukt','veilig_herstel':True,'opnieuw_na':'2099-01-01T00:00:00Z','tekst_tekens':sum(len(f['text']) for f in fields)},'POST')
status,data=call('en',id);assert status==202 and data['pending'];print('PASS simulated prestart rejection waits without model call',flush=True)
admin('foodbar_keuken_vertaling_cache?sleutel=eq.'+key,{'opnieuw_na':'2020-01-01T00:00:00Z'},'PATCH')
status,data=call('en',id);assert status==200 and not data['cache'];assert data['fields'];assert all(f['text']==f['bron'] or f['veilig'] for f in data['fields']);print('PASS actual model after simulated proven prestart fault',flush=True)
status,again=call('en',id);assert status==200 and again['cache'];assert data['fields']==again['fields'];assert admin('foodbar_keuken_vertaling_cache?sleutel=eq.'+key+'&select=pogingen')[0]['pogingen']==2;print('PASS cached retry no extra model',flush=True)
