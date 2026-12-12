import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await signed_in_context(b,viewport={'width':820,'height':1180});page=await c.new_page();await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session'];await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
  await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(1000)
  # This legacy kitchen shell has no language picker; use normal shared Dashboard picker then return.
  await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(1500);await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click();await page.get_by_role('radio',name='English',exact=True).click()
  await page.goto('http://localhost:8080/kitchen/mep/oud');await page.wait_for_timeout(1500);await page.get_by_role('tab').nth(1).click();await page.wait_for_timeout(5000)
  print(await page.locator('body').inner_text(),flush=True)
  await page.get_by_role('button',name='Recipe',exact=True).first.click();await page.wait_for_timeout(1500);text=await page.get_by_role('dialog').inner_text();assert '250 ml' in text;assert '2 hours' in text;assert 'peanut' in text;await page.get_by_role('dialog').screenshot(path='/tmp/browser/keuken-review/planning-recipe.png');await page.keyboard.press('Escape');print('PASS MepPlanning recipe/method/notes',flush=True)
  await page.locator('button[title*="person"],button[title*="persoon"]').click();await page.wait_for_timeout(500);await page.get_by_role('button',name='Recipe',exact=True).first.click();await page.wait_for_timeout(500);assert '2 hours' in await page.get_by_role('dialog').inner_text();await page.keyboard.press('Escape');print('PASS MepPerPersoon recipe/method',flush=True)
  await page.goto('http://localhost:8080/dashboard');await page.wait_for_timeout(1000);await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click();await page.get_by_role('radio',name='Español',exact=True).click();await page.goto('http://localhost:8080/kitchen/mep/oud');await page.wait_for_timeout(1000);await page.get_by_role('tab').nth(1).click();await page.wait_for_timeout(5000);await page.get_by_role('button',name='Receta',exact=True).first.click();await page.wait_for_timeout(1000);text=await page.get_by_role('dialog').inner_text();assert '2 horas' in text;assert 'leche' in text;print('PASS planning ES ingredients/hour',flush=True);await b.close()
asyncio.run(main())
