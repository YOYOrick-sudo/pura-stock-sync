import asyncio,json,re,sys
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
ROOT=Path('/tmp/browser/midsland-release');UID=__import__('os').environ['E2E_USER_ID']
ROUTES=['/dashboard','/taken-bediening','/taken/admin','/taken/beheer?dept=keuken','/kassatelling','/voorraad','/voorraad/onderweg','/voorraad/stand','/settings','/settings/team','/settings/bronnen','/kas-controle','/cijfers','/kitchen/recipes','/kitchen/recipes/nieuw','/kitchen/ingredienten','/kitchen/gerechten','/kitchen/mep','/kitchen/mep/week','/kitchen/mep/oud','/kitchen/mep/beheer','/kitchen/bestelbord','/settings/mep','/settings/keten','/settings/koelwerkbank','/kitchen/snel-printen','/onderhoud','/hr','/hr/applicants/new','/hr/housing','/hr/housing/new','/personeel']
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await signed_in_context(b,viewport={'width':820,'height':1180},has_touch=True)
  await c.add_init_script("""if(location.origin==='http://localhost:8080'){const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.endsWith('-auth-token'));if(k)localStorage.setItem('puravida-auth',localStorage.getItem(k));if(!sessionStorage.getItem('routes-init')){localStorage.setItem('puravida-vestiging:%s','Midsland');localStorage.setItem('sidebar-collapsed','0');localStorage.setItem('app-taal','nl');sessionStorage.setItem('routes-init','1');}}"""%UID)
  page=await c.new_page();results=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  # Do not execute external integration work during route inspection.
  async def block_external(route):
   if '/functions/v1/' in route.request.url:await route.fulfill(status=200,content_type='application/json',body='{}')
   else:await route.fallback()
  await c.route(re.compile(r'.*/functions/v1/.*'),block_external)
  for lang in ['nl','en','es']:
   await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(800);
   if await page.get_by_role('button',name='Sidebar uitklappen',exact=True).count():await page.get_by_role('button',name='Sidebar uitklappen',exact=True).click()
   await page.get_by_role('radio',name={'nl':'Nederlands','en':'English','es':'Español'}[lang],exact=True).first.click()
   for route in ROUTES:
    await page.goto('http://localhost:8080'+route);await page.wait_for_timeout(850)
    text=await page.locator('body').inner_text();inputs=await page.locator('input,textarea').evaluate_all('(els)=>els.map(x=>x.placeholder).filter(Boolean)')
    results.append({'lang':lang,'route':route,'url':page.url,'text':text,'placeholders':inputs})
    if lang=='es' and route in ['/dashboard','/kassatelling','/onderhoud','/kitchen/recipes','/settings/mep']:await page.screenshot(path=str(ROOT/('routes-es-'+route.replace('/','-')+'.png')))
  (ROOT/'routes-results.json').write_text(json.dumps({'results':results,'errors':errors},ensure_ascii=False,indent=2));print('OPENED',len(results),'errors',len(errors))
  for e in errors[:8]:print('ERROR',e[:200])
  await b.close()
asyncio.run(main())
