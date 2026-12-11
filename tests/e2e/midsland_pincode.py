import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
ROOT=Path('/tmp/browser/midsland-release')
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
   page=await ctx.new_page();await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(1200)
   await page.get_by_role('radio',name=lang,exact=True).first.click()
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
   await page.screenshot(path=str(ROOT/('pincode-'+lang+'-dialog.png')))
   await page.get_by_role('dialog').get_by_role('button',name={'nl':'Annuleren','en':'Cancel','es':'Cancelar'}[lang],exact=True).click()
   for route in ['/personeel/wonen','/personeel/collegas','/personeel/settings']:
    await page.goto('http://localhost:8080'+route);await page.wait_for_timeout(700);results.append([lang,route,'opened'])
   results.append([lang,'authorized keypad, tabs, refresh, new colleague dialog',True])
   await page.screenshot(path=str(ROOT/('pincode-'+lang+'-unlocked.png')))
   await ctx.close()
  await browser.close()
 (ROOT/'pincode-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('PASS',len(results),'checks')
asyncio.run(main())
