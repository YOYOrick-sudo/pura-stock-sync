import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);ctx=await signed_in_context(browser,viewport={'width':820,'height':1180});page=await ctx.new_page()
  await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
  await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
  await page.goto('http://localhost:8080/taken-bediening');await page.wait_for_timeout(4000)
  for before,after in [('keuken','Bediening'),('bediening','Keuken')]:
   await page.get_by_role('button',name='Takenlijst van deze iPad instellen',exact=True).click()
   source=Path('/dev-server/src/components/foh/FohTasks.tsx').read_text()
   code=re.search(r'open=\{midslandCodeOpen\}[\s\S]*?password="([^"\n]+)"',source).group(1)
   await page.get_by_placeholder('Voer wachtwoord in').fill(code)
   await page.get_by_role('button',name='Bevestigen',exact=True).click()
   await page.get_by_role('dialog').get_by_role('button',name=after,exact=True).click();await page.wait_for_timeout(3000)
   text=await page.locator('main').inner_text()
   if after=='Keuken':
    assert 'Periodiek' not in text
    assert await page.get_by_role('button',name=re.compile('^Borrel')).count()==0
    assert 'TEST bediening Borrel' not in text
   else:
    assert 'Periodiek' in text
    assert await page.get_by_role('button',name=re.compile('^Borrel')).count()==1
   print('PASS normale afdelingswissel via bestaande beheervraag naar',after)
  await page.screenshot(path='/tmp/browser/keuken/switch-normal.png')
  await browser.close()
asyncio.run(main())
