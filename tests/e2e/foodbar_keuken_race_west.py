import asyncio,json,re,os,urllib.request
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def lang(page,label):
 await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click();await page.get_by_role('radio',name=label,exact=True).click()
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);ctx=await signed_in_context(browser,viewport={'width':820,'height':1180});page=await ctx.new_page();calls=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:calls.append(r) if 'foodbar-keuken-vertalen' in r.url and r.method=='POST' else None)
  await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
  await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
  gate=asyncio.Event()
  async def delayed(route):
   data=route.request.post_data_json
   if data.get('taal')=='en':
    await gate.wait()
    await route.fulfill(status=200,content_type='application/json',body=json.dumps({'fields':[{'key':'message','bron':'WRONG','text':'LATE EN SHOULD NEVER SHOW','veilig':True,'onzeker':[]}]}))
   else:await route.continue_()
  await ctx.route(re.compile('.*foodbar-keuken-vertalen.*'),delayed)
  await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(2500)
  await lang(page,'English');await page.wait_for_timeout(500);await lang(page,'Español');gate.set();await page.wait_for_timeout(3000)
  assert 'LATE EN SHOULD NEVER SHOW' not in await page.locator('body').inner_text();print('PASS late EN antwoord na ES-wissel verworpen')
  await ctx.unroute(re.compile('.*foodbar-keuken-vertalen.*'))
  # Actual offline transition with loaded data. The source must remain readable.
  await ctx.set_offline(True);await lang(page,'Nederlands');await page.wait_for_timeout(1000)
  assert 'TEST' in await page.locator('body').inner_text();print('PASS offline bron leesbaar')
  await ctx.set_offline(False);await page.wait_for_timeout(4000)
  # Changing department live must mount a clean editor and must not emit an AI call for service.
  before=len(calls)
  await page.evaluate("()=>{localStorage.setItem('foh_device_mode_midsland','bediening');window.dispatchEvent(new Event('taken-apparaat-gewijzigd'))}")
  await page.wait_for_timeout(2500);assert 'TEST Bediening' in await page.locator('textarea').first.input_value();assert len(calls)==before
  print('PASS afdelingwissel geen keukeninhoud/AI in bediening')
  # Select West by app's existing active-location storage (test user has both roles).
  await page.evaluate("uid=>localStorage.setItem('puravida-vestiging:'+uid,'West')",s['user']['id'])
  await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(3000)
  assert 'Overdracht - Bijzonderheden' in await page.locator('body').inner_text()
  await page.goto('http://localhost:8080/taken-bediening');await page.wait_for_timeout(2500)
  assert await page.get_by_role('button',name=re.compile('^Openen')).count()==1
  assert await page.get_by_role('button',name=re.compile('^Sluiten')).count()==1
  assert await page.get_by_role('button',name=re.compile('^Borrel|^Tussen')).count()==0
  assert await page.get_by_role('button',name=re.compile('^Periodiek')).count()==1
  await page.goto('http://localhost:8080/kitchen/mep');await page.wait_for_timeout(2500)
  assert len(calls)==before;print('PASS West oorspronkelijke taken/overdracht en nul AI')
  await page.screenshot(path='/tmp/browser/keuken/west-regression.png')
  assert errors==[];print('PASS geen paginafouten')
  await browser.close()
asyncio.run(main())
