import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
import os
ROOT=Path('/tmp/browser/midsland-final');ROOT.mkdir(parents=True,exist_ok=True);UID=os.environ['E2E_USER_ID']
async def main():
 checks=[]
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True)
  for lang in ['nl','en','es']:
   c=await signed_in_context(b,viewport={'width':820,'height':1180});await c.add_init_script("if(location.origin==='http://localhost:8080'){const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.endsWith('-auth-token'));if(k)localStorage.setItem('puravida-auth',localStorage.getItem(k));localStorage.setItem('puravida-vestiging:%s','Midsland');}"%UID)
   async def empty(route):
    assert route.request.method=='GET','Unexpected maintenance write';await route.fulfill(status=200,content_type='application/json',body='[]')
   await c.route('**/rest/v1/maintenance_*',empty)
   page=await c.new_page();await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(900)
   await page.get_by_role('button',name='Sidebar uitklappen',exact=True).click();await page.get_by_role('radio',name={'nl':'Nederlands','en':'English','es':'Español'}[lang],exact=True).click()
   await page.goto('http://localhost:8080/onderhoud');button=page.get_by_role('button',name={'nl':'Nieuwe melding','en':'Report an issue','es':'Nueva incidencia'}[lang],exact=True);await expect(button).to_be_visible();await button.click();await page.wait_for_timeout(500)
   print(lang,(await page.locator('body').inner_text())[-950:]);await page.screenshot(path=str(ROOT/('maintenance-'+lang+'.png')));checks.append(lang)
   await c.close()
  await b.close()
 print('PASS',len(checks),'maintenance forms opened; no writes')
asyncio.run(main())
