import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  for lang,translation,edit in [('English','Cut 2 onion. Do not add peanuts.','Edit'),('Español','Corta 2 cebolla. No añadir cacahuete.','Editar')]:
   context=await signed_in_context(browser,viewport={'width':820,'height':1180});page=await context.new_page();await page.goto('http://localhost:8080/')
   s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
   await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'Midsland');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
   await page.goto('http://localhost:8080/kitchen/mep');await page.wait_for_timeout(2500)
   await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click();await page.get_by_role('radio',name=lang,exact=True).click()
   row=page.locator('li').filter(has_text=re.compile('TEST (Taakdetail|Task details|Detalle de la tarea)')).first
   await expect(row).to_contain_text(translation,timeout=90000)
   await row.locator('button.text-left').click();dialog=page.get_by_role('dialog');await expect(dialog).to_contain_text(translation)
   await dialog.screenshot(path='/tmp/browser/mep-detail/verified-model-'+lang+'.png')
   await dialog.get_by_role('button',name=edit,exact=True).click();await expect(page.locator('#mep-notitie')).to_have_value('Snijd 2 ui. Géén pinda toevoegen.')
   for viewport in [{'width':1180,'height':820},{'width':390,'height':844}]:
    await page.set_viewport_size(viewport)
    await page.locator('#mep-notitie').click();await expect(page.locator('#mep-notitie')).to_be_focused()
    await dialog.screenshot(path='/tmp/browser/mep-detail/editor-'+lang+'-'+str(viewport['width'])+'.png')
    assert await page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
   await page.keyboard.press('Escape');print('PASS actual model translation visible in detail; source in editor; mobile/landscape deliberate text focus:',lang,flush=True)
   await context.close()
  await browser.close()
asyncio.run(main())
