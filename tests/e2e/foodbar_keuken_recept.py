import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);ctx=await signed_in_context(browser,viewport={'width':820,'height':1180});page=await ctx.new_page()
  await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
  await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
  await page.goto('http://localhost:8080/kitchen/mep');await page.wait_for_timeout(4000)
  await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click();await page.get_by_role('radio',name='English',exact=True).click();await page.wait_for_timeout(8000)
  await page.get_by_role('button',name='Recipe',exact=True).first.click();await page.wait_for_timeout(7000)
  text=await page.get_by_role('dialog').inner_text();assert '250 ml' in text;assert '20 g' in text;assert '7 °C' in text;assert 'Do not' in text
  assert 'TEST Uluwatu dressing' in text;print('PASS recepttekst ingrediënten/temps/ontkenning gedeeld en vertaald',text)
  await page.get_by_role('dialog').screenshot(path='/tmp/browser/keuken/recipe-en.png')
  await page.keyboard.press('Escape')
  # Open original task editor by exact current translated name.
  row=page.locator('li').filter(has=page.get_by_role('button',name='Recipe',exact=True)).filter(has_text='14:30').first
  await row.locator('button.text-left').click();await page.wait_for_timeout(500)
  await page.get_by_role('button',name='Edit',exact=True).click()
  assert await page.locator('#mep-titel').input_value()=='TEST Dressing voorbereiden'
  print('PASS MEP bewerken origineel ondanks EN')
  await page.keyboard.press('Escape')
  await browser.close()
asyncio.run(main())
