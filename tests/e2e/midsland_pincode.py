import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
ROOT=Path('/tmp/browser/midsland-final')
ROOT.mkdir(parents=True, exist_ok=True)
import os
UID=os.environ['E2E_USER_ID']
# Read the existing authorized code only at execution; never print or persist it.
source=Path('/dev-server/src/pages/personeel/PersoneelLayout.tsx').read_text()
m=re.search(r'const PIN_CODE = "([0-9]+)"',source)
assert m
pin=m.group(1)
async def main():
 results=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  for lang,error,new,tabs in [('nl','Onjuiste code','Nieuwe collega',['Tijdlijn','Wonen',"Collega\'s",'Beheer']),('en','Incorrect code','New colleague',['Timeline','Housing','Colleagues','Management']),('es','Código incorrecto','Nuevo compañero',['Cronología','Alojamiento','Compañeros','Gestión'])]:
   ctx=await signed_in_context(browser,viewport={'width':820,'height':1180},has_touch=True)
   await ctx.add_init_script("""if(location.origin==='http://localhost:8080'){const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.endsWith('-auth-token'));if(k)localStorage.setItem('puravida-auth',localStorage.getItem(k));if(!sessionStorage.getItem('pin-test-start')){localStorage.setItem('puravida-vestiging:%s','Midsland');localStorage.setItem('sidebar-collapsed','0');localStorage.setItem('app-taal','nl');sessionStorage.setItem('pin-test-start','1');}}"""%UID)
   fixture_id='00000000-0000-4000-8000-000000000091'
   home_id='00000000-0000-4000-8000-000000000092'
   location_id='00000000-0000-4000-8000-000000000093'
   team_id='00000000-0000-4000-8000-000000000094'
   person={'id':fixture_id,'name':'Fictieve collega proef','location_id':location_id,'team_id':team_id,'housing_id':home_id,'room_id':None,'start_date':'2026-01-01','end_date':'2027-12-31','assignments':[{'location_id':location_id,'team_id':team_id}],'deleted_at':None,'housing_not_needed':False,'notes':'Eigen Nederlandse notitie','competence':None,'pay':None}
   home={'id':home_id,'name':'Fictief woonhuis proef','color':'#16A34A','capacity':2,'sort_order':0,'facilities':[],'description':'Eigen woonbeschrijving','notes':'Eigen woonnotitie','address':'Voorbeeldstraat 1','contact_name':'Fictief contact','cost_per_month':None,'rooms':None,'room_size_m2':None}
   from urllib.parse import urlsplit
   async def fixtures(route):
    table=urlsplit(route.request.url).path.split('/')[-1]
    assert route.request.method=='GET', 'Planning test unexpectedly attempted a write'
    payload={'personeel_people_full':[person],'personeel_housing':[home],'personeel_locations':[{'id':location_id,'name':'Foodbar','color':'#16A34A','sort_order':0}],'personeel_teams':[{'id':team_id,'name':'Proefteam','location_id':location_id,'sort_order':0,'function_group':'keuken'}]}.get(table,[])
    await route.fulfill(status=200,content_type='application/json',body=json.dumps(payload))
   await ctx.route('**/rest/v1/personeel_*',fixtures)
   page=await ctx.new_page();await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(1200)
   if await page.get_by_role('button',name='Sidebar uitklappen',exact=True).count(): await page.get_by_role('button',name='Sidebar uitklappen',exact=True).click()
   await page.get_by_role('radio',name={'nl':'Nederlands','en':'English','es':'Español'}[lang],exact=True).first.click()
   await page.goto('http://localhost:8080/personeel');await page.wait_for_timeout(700)
   assert await page.get_by_role('button',name='1',exact=True).count()==1
   wrong='9'*len(pin) if pin!='9'*len(pin) else '8'*len(pin)
   for digit in wrong:await page.get_by_role('button',name=digit,exact=True).click()
   await expect(page.get_by_text(error,exact=True)).to_be_visible();results.append([lang,'wrong code rejected',True])
   await page.screenshot(path=str(ROOT/('pincode-'+lang+'-denied.png')))
   for digit in pin:await page.get_by_role('button',name=digit,exact=True).click()
   await expect(page.get_by_role('button',name=new,exact=True)).to_be_visible(timeout=12000)
   for tab in tabs:await expect(page.get_by_role('link',name=tab,exact=True)).to_be_visible()
   await page.reload();await expect(page.get_by_role('button',name=new,exact=True)).to_be_visible()
   await page.get_by_role('button',name=new,exact=True).click();await expect(page.get_by_role('dialog')).to_be_visible()
   await expect(page.get_by_role('dialog').get_by_role('button',name={'nl':'Sluiten','en':'Close','es':'Cerrar'}[lang],exact=True)).to_be_visible()
   await page.screenshot(path=str(ROOT/('pincode-'+lang+'-dialog.png')))
   await page.get_by_role('dialog').get_by_role('button',name={'nl':'Annuleren','en':'Cancel','es':'Cancelar'}[lang],exact=True).click()
   for tab in tabs:
    await page.get_by_role('link',name=tab,exact=True).click();await page.wait_for_timeout(400);results.append([lang,tab,'clicked'])
   await page.get_by_role('link',name=tabs[1],exact=True).click()
   await page.get_by_role('link').filter(has_text='Fictief woonhuis proef').click()
   await expect(page.get_by_text('Eigen woonbeschrijving',exact=True)).to_be_visible()
   await expect(page.get_by_text({'nl':'Basisinfo','en':'Basic info','es':'Info básica'}[lang],exact=True)).to_be_visible()
   await page.screenshot(path=str(ROOT/('planning-'+lang+'-home.png')))
   results.append([lang,'fictional housing detail and original text',True])
   await page.get_by_role('link',name=tabs[2],exact=True).click()
   row=page.get_by_role('row').filter(has_text='Fictieve collega proef')
   await row.get_by_role('button').click()
   await page.get_by_role('menuitem',name={'nl':'Bewerken','en':'Edit','es':'Editar'}[lang],exact=True).click()
   await expect(page.get_by_role('dialog')).to_be_visible()
   assert await page.get_by_role('dialog').locator('input').first.input_value()=='Fictieve collega proef'
   await page.screenshot(path=str(ROOT/('planning-'+lang+'-colleague.png')))
   await page.get_by_role('dialog').get_by_role('button',name={'nl':'Annuleren','en':'Cancel','es':'Cancelar'}[lang],exact=True).click()
   results.append([lang,'fictional colleague detail opened and cancelled',True])
   results.append([lang,'authorized keypad, tabs, refresh, new colleague dialog',True])
   await page.screenshot(path=str(ROOT/('pincode-'+lang+'-unlocked.png')))
   await ctx.close()
  await browser.close()
 (ROOT/'pincode-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('PASS',len(results),'checks')
asyncio.run(main())
