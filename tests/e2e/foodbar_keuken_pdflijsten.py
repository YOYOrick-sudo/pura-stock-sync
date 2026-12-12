import asyncio,json,re,subprocess
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
async def lang(page,label):
 await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click();await page.get_by_role('radio',name=label,exact=True).click()
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await signed_in_context(b,viewport={'width':820,'height':1180});page=await c.new_page();errs=[];ai=[]
  page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:ai.append(r.url) if 'vertalen' in r.url or 'translate' in r.url else None)
  await page.goto('http://localhost:8080/');s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
  await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
  await page.goto('http://localhost:8080/taken-bediening')
  rij=page.get_by_test_id('pdf-taak')
  for fase,n in [('Openen',32),('Tussen',33),('Sluiten',82)]:
   await page.get_by_role('button',name=re.compile('^'+fase+' \\d')).click()
   await expect(rij).to_have_count(n,timeout=20000);print('PASS',fase,n,flush=True)
  await expect(page.get_by_test_id('kant-warm')).to_contain_text('Warme kant');await expect(page.get_by_test_id('kant-koud')).to_contain_text('Koude kant')
  warmStop=page.get_by_test_id('kant-warm').locator('[data-sleutel="sluit-warm-041"]');koudStop=page.get_by_test_id('kant-koud').locator('[data-sleutel="sluit-koud-041"]')
  sub=page.locator('[data-sleutel="sluit-warm-010"]')
  await sub.click();await expect(sub).to_have_attribute('aria-pressed','true');await warmStop.click();await expect(warmStop).to_have_attribute('aria-pressed','true')
  await expect(koudStop).to_have_attribute('aria-pressed','false');print('PASS subtaak + ster per kant los',flush=True)
  await lang(page,'English');await expect(page.get_by_test_id('kant-warm')).to_contain_text('Hot side');await expect(sub).to_contain_text('Bottom');await expect(sub).to_have_attribute('aria-pressed','true')
  await lang(page,'Español');await expect(page.get_by_test_id('kant-koud')).to_contain_text('Lado frío');await expect(sub).to_contain_text('Parte inferior');await expect(warmStop).to_have_attribute('aria-pressed','true')
  await lang(page,'Nederlands');print('PASS NL/EN/ES zelfde vinkjes',flush=True)
  await page.reload();await page.get_by_role('button',name=re.compile(r'^Sluiten \d')).click();await expect(sub).to_have_attribute('aria-pressed','true',timeout=20000);print('PASS opnieuw openen',flush=True)
  await page.get_by_role('button',name=re.compile(r'^Openen \d')).click();await expect(page.get_by_text('Wortel-kaneel-vanille muffin',exact=False)).to_be_visible();print('PASS patisserielijst',flush=True)
  await page.get_by_role('button',name=re.compile(r'^Sluiten \d')).click();await sub.click();await warmStop.click();await expect(sub).to_have_attribute('aria-pressed','false')
  verwacht=int(subprocess.run(['psql','-At','-c',"select count(*) from foh_tasks where location='Midsland' and department='keuken' and completed=false and archived=false and phase in ('open','tussen','sluit')"],capture_output=True,text=True).stdout.strip())
  await page.goto('http://localhost:8080/dashboard');kaart=page.get_by_text('Openstaande taken keuken',exact=True).locator('xpath=ancestor::*[contains(.,"%d")][1]'%verwacht)
  await expect(kaart).to_be_visible(timeout=20000);print('PASS dashboard telt alleen drie keukenfases:',verwacht,flush=True)
  # bediening: niets van de pdf-lijsten
  await page.evaluate("()=>localStorage.setItem('foh_device_mode_midsland','bediening')");await page.reload();await page.wait_for_timeout(3000)
  assert await rij.count()==0;print('PASS bediening ziet geen keukenlijst',flush=True)
  assert not errs,errs;assert not ai,ai;print('PASS geen paginafouten, geen AI',flush=True)
asyncio.run(main())
