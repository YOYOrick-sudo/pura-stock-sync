import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
async def lang(page,label):
 await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click();await page.get_by_role('radio',name=label,exact=True).click()
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await signed_in_context(b,viewport={'width':820,'height':1180});page=await c.new_page();errs=[];calls=[];prints=[]
  page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:calls.append(r.url) if 'foodbar-keuken-vertalen' in r.url and r.method=='POST' else None);page.on('request',lambda r:prints.append(r.url) if 'print_jobs' in r.url and r.method=='POST' else None)
  await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session'];await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
  await page.goto('http://localhost:8080/kitchen/mep');await page.wait_for_timeout(4000)
  await lang(page,'English');await page.wait_for_timeout(45000)
  # The independent review rejected "Do not heat" as broader than "Niet opwarmen".
  # This immutable cached result must keep the exact prohibited actions in the source.
  assert await page.get_by_text(re.compile(r'Géén pinda toevoegen\. Niet opwarmen\.')).count()>0
  assert await page.get_by_text(re.compile('Do not add peanut.*Do not heat')).count()==0
  assert await page.get_by_text(re.compile('2 hours')).count()>0
  # Source editing regardless of translated display.
  row=page.locator('li').filter(has=page.get_by_text('TEST Method',exact=True)).first
  if not await row.count():row=page.locator('li').filter(has=page.get_by_text('TEST Methode',exact=True)).first
  await row.locator('button.text-left').click();await page.wait_for_timeout(500);await page.get_by_role('button',name='Edit',exact=True).click();assert await page.locator('#mep-titel').input_value()=='TEST Methode';await page.keyboard.press('Escape')
  await row.get_by_role('button',name='Recipe',exact=True).click();await page.wait_for_timeout(20000);text=await page.get_by_role('dialog').inner_text();assert '250 ml' in text;assert '2 hours' in text;assert 'peanut' in text;await page.get_by_role('dialog').screenshot(path='/tmp/browser/keuken-review/method-en.png');await page.keyboard.press('Escape');print('PASS MepDag >30, generics/time, source editor, recipe/method',flush=True)
  await page.goto('http://localhost:8080/kitchen/mep/week');await page.wait_for_timeout(12000);assert await page.get_by_role('button',name='Recipe',exact=True).count()>0;await page.get_by_role('button',name='Recipe',exact=True).first.click();await page.wait_for_timeout(1500);assert '250 ml' in await page.get_by_role('dialog').inner_text();await page.keyboard.press('Escape');print('PASS MepWeek translated recipe',flush=True)
  assert not errs,errs;assert not prints,prints;await page.screenshot(path='/tmp/browser/keuken-review/mep.png');await b.close()
asyncio.run(main())
