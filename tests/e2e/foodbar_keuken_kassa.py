import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  for viewport in [{'width':820,'height':1180},{'width':390,'height':844}]:
   ctx=await signed_in_context(browser,viewport=viewport);page=await ctx.new_page();cash=[];errors=[]
   page.on('request',lambda r:cash.append(r.url) if re.search(r'/rest/v1/(kassa_|dag_beleving|rpc/.*kas)',r.url) else None)
   page.on('pageerror',lambda e:errors.append(str(e)))
   await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
   await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','bediening')}",s)
   await page.goto('http://localhost:8080/taken-bediening');await page.wait_for_timeout(2500)
   if viewport['width']<744:
    await page.get_by_role('button',name='Meer',exact=True).click();await expect(page.get_by_role('button',name='Kassatelling',exact=True)).to_be_visible();await page.keyboard.press('Escape')
   else:
    await page.get_by_role('button',name='Sidebar uitklappen',exact=True).click();await expect(page.get_by_text('Kassatelling',exact=True)).to_be_visible()
   for after in ['Keuken','Bediening']:
    if viewport['width']>=744:await page.get_by_role('button',name='Takenlijst van deze iPad instellen',exact=True).click()
    else:
     await page.get_by_role('button',name='Opties Taken',exact=True).click();await page.get_by_role('menuitem',name=re.compile('Deze iPad:')).click()
    code=re.search(r'open=\{midslandCodeOpen\}[\s\S]*?password="([^"\n]+)"',Path('/dev-server/src/components/foh/FohTasks.tsx').read_text()).group(1)
    await page.get_by_placeholder('Voer wachtwoord in').fill(code);await page.get_by_role('button',name='Bevestigen',exact=True).click();await page.get_by_role('dialog').get_by_role('button',name=after,exact=True).click();await page.wait_for_timeout(1500)
    if viewport['width']<744:
     await page.get_by_role('button',name='Meer',exact=True).click();n=await page.get_by_role('button',name='Kassatelling',exact=True).count();assert (n==0)==(after=='Keuken');await page.keyboard.press('Escape')
    else:assert (await page.get_by_text('Kassatelling',exact=True).count()==0)==(after=='Keuken')
    if after=='Keuken':
     for url in ['/kassatelling','/kas-controle']:
      cash.clear();await page.goto('http://localhost:8080'+url);await page.wait_for_timeout(2200);assert page.url.endswith('/dashboard');assert not cash,cash
     await page.goto('http://localhost:8080/taken-bediening');await page.wait_for_timeout(1500)
    print('PASS normal device switch/menu/cash prevention',viewport,after,flush=True)
   await page.goto('http://localhost:8080/kassatelling');await page.wait_for_timeout(1500);assert page.url.endswith('/kassatelling')
   await page.evaluate("s=>localStorage.setItem('puravida-vestiging:'+s.user.id,'West')",s);await page.goto('http://localhost:8080/kas-controle');await page.wait_for_timeout(2500);assert page.url.endswith('/kas-controle')
   assert not errors,errors;await page.screenshot(path='/tmp/browser/keuken-review/kassa-'+str(viewport['width'])+'.png');await ctx.close()
  await browser.close()
asyncio.run(main())
