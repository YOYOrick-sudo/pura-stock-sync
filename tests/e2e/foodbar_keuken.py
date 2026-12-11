"""Run after applying db/seed.sql and minting a test session; ONLY isolated draft, no prints."""
import asyncio,json,re,os,urllib.request
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
API='http://127.0.0.1:8001'
def rest(path):
 req=urllib.request.Request(API+'/rest/v1/'+path,headers={'apikey':os.environ['SUPABASE_SERVICE_ROLE_KEY'],'Authorization':'Bearer '+os.environ['SUPABASE_SERVICE_ROLE_KEY']})
 with urllib.request.urlopen(req) as r:return json.loads(r.read())
async def taal(page,label):
 await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click()
 await page.get_by_role('radio',name=label,exact=True).click()
async def mode(page,value):
 await page.evaluate("v=>{localStorage.setItem('foh_device_mode_midsland',v);window.dispatchEvent(new Event('taken-apparaat-gewijzigd'))}",value)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);ctx=await signed_in_context(browser,viewport={'width':820,'height':1180});page=await ctx.new_page()
  errors=[];calls=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:calls.append(r) if 'foodbar-keuken-vertalen' in r.url and r.method=='POST' else None)
  await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
  await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
  await page.goto('http://localhost:8080/taken-bediening');await page.wait_for_timeout(4000)
  for name,record in [('Openen','TEST Keuken openen'),('Tussen','TEST Keuken tussen'),('Sluiten','TEST Keuken sluiten')]:
   await page.get_by_role('button',name=re.compile('^'+name)).click();await expect(page.get_by_text(record,exact=True)).to_be_visible()
  assert await page.get_by_role('button',name=re.compile('^Borrel|^Periodiek')).count()==0;print('PASS keuken drie fases en wisselen')
  await page.get_by_role('button',name='Vorige dag',exact=True).click();await page.wait_for_timeout(1000)
  assert await page.get_by_role('button',name=re.compile('^Borrel|^Periodiek')).count()==0;print('PASS historie drie fases')
  await page.goto('http://localhost:8080/taken/admin');await page.wait_for_timeout(2500)
  text=await page.locator('body').inner_text();assert 'Borrel' not in text;print('PASS beheer geen Borrel')
  await page.goto('http://localhost:8080/taken/beheer?location=Midsland&phase=borrel&dept=keuken');await page.wait_for_timeout(2500)
  assert 'phase=open' in page.url;print('PASS directe verborgen beheerfase hersteld')
  await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(2500)
  await taal(page,'Español');await page.wait_for_timeout(2500)
  button=page.get_by_role('button',name=re.compile('^(Bewerken|Edit|Editar)$'));await button.click()
  area=page.locator('textarea').first; expected=rest('handover_memos?location=eq.Midsland&afdeling=eq.keuken&order=created_at.desc&limit=1')[0]['message'];assert expected==await area.input_value();print('PASS bewerken toont oorspronkelijke bron bij ES-weergave')
  source='• TEST E2E Cocina: enfriar 2 kg hasta 7 °C en 2 horas.\n• No añadir frutos secos; revisar FIFO/THT a las 15:00.'
  await area.fill(source);await area.blur();await page.wait_for_timeout(4000)
  rows=rest('handover_memos?location=eq.Midsland&afdeling=eq.keuken&order=created_at.desc&limit=1');assert rows[0]['message']==source;print('PASS ES-origin opgeslagen ongewijzigd')
  await taal(page,'Nederlands');await page.wait_for_timeout(14000)
  assert 'Geen' in await page.locator('body').inner_text() or 'geen' in await page.locator('body').inner_text();print('PASS ES→NL normale overdracht')
  await page.screenshot(path='/tmp/browser/keuken/es-to-nl.png')
  before=len(calls);await mode(page,'bediening');await page.wait_for_timeout(3000)
  assert 'TEST Bediening' in await page.locator('textarea').first.input_value();assert len(calls)==before;print('PASS bediening eigen overdracht nul AI')
  await page.goto('http://localhost:8080/taken-bediening');await page.wait_for_timeout(2500)
  # FohTasks captures its per-device mode on mount.
  assert await page.get_by_role('button',name=re.compile('^Borrel')).count()==1;assert await page.get_by_role('button',name=re.compile('^Periodiek')).count()==1
  await page.get_by_role('button',name=re.compile('^Borrel')).click();await expect(page.get_by_text('TEST Bediening borrel',exact=True)).to_be_visible();print('PASS bediening Borrel/Periodiek onveranderd')
  await page.goto('http://localhost:8080/kitchen/mep');await page.wait_for_timeout(3000);assert len(calls)==before;print('PASS bediening MEP nul nieuwe AI')
  # Offline/source fallback on a fresh language query, never retry inference.
  await mode(page,'keuken');await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(2000)
  await ctx.route(re.compile('.*foodbar-keuken-vertalen.*'),lambda route:route.fulfill(status=503,content_type='application/json',body='{"error":"unavailable"}'))
  await taal(page,'English');await page.wait_for_timeout(2000)
  assert source.split('\n')[0] in await page.locator('body').inner_text();print('PASS storing toont ES-bron')
  await ctx.unroute(re.compile('.*foodbar-keuken-vertalen.*'))
  assert errors==[];print('PASS geen paginafouten')
  await browser.close()
asyncio.run(main())
