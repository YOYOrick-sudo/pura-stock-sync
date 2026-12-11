import asyncio,json,re,os
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
uid=os.environ['E2E_USER_ID']
pin=re.search(r'const PIN_CODE = "([0-9]+)"',Path('src/pages/personeel/PersoneelLayout.tsx').read_text()).group(1)
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);checks=0
  for loc in ['Midsland','West']:
   for lang in ['nl','en','es']:
    c=await signed_in_context(b,viewport={'width':820,'height':1180});await c.add_init_script("if(location.origin==='http://localhost:8080'){const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.endsWith('-auth-token'));if(k)localStorage.setItem('puravida-auth',localStorage.getItem(k));localStorage.setItem('puravida-vestiging:%s','%s');localStorage.setItem('app-taal','%s');}"%(uid,loc,lang))
    state={'capacity':1}
    async def fixture(route):
     assert route.request.method=='GET'
     table=route.request.url.split('/rest/v1/')[1].split('?')[0]
     data=[{'id':'00000000-0000-4000-8000-000000000092','name':'Fictieve capaciteit','capacity':state['capacity'],'color':'#16A34A','facilities':[],'sort_order':0}] if table=='personeel_housing' else []
     await route.fulfill(status=200,content_type='application/json',body=json.dumps(data))
    await c.route('**/rest/v1/personeel_*',fixture)
    page=await c.new_page();await page.goto('http://localhost:8080/personeel')
    for digit in pin:await page.get_by_role('button',name=digit,exact=True).click()
    for n in [1,2]:
     state['capacity']=n;await page.goto('http://localhost:8080/personeel/wonen/00000000-0000-4000-8000-000000000092');await page.reload()
     suffix= 'personen' if loc=='West' else {'nl':['persoon','personen'],'en':['person','people'],'es':['persona','personas']}[lang][n-1]
     await expect(page.get_by_text(f'{n} {suffix}',exact=True)).to_be_visible();checks+=1;print('PASS',loc,lang,n,suffix)
    await c.close()
  await b.close();print('PASS',checks,'capacity checks')
asyncio.run(main())
