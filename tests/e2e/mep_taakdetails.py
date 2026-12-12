import asyncio,json,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
OUT=Path('/tmp/browser/mep-detail');OUT.mkdir(parents=True,exist_ok=True)
async def language(page,label):
 await page.get_by_role('button',name=re.compile('^(Taal|Language|Idioma)$')).click()
 await page.get_by_role('radio',name=label,exact=True).click()
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  for location,lang,edit,cancel,save in [('West','Nederlands','Bewerken','Annuleren','Opslaan'),('Midsland','Nederlands','Bewerken','Annuleren','Opslaan'),('Midsland','English','Edit','Cancel','Save'),('Midsland','Español','Editar','Cancelar','Guardar')]:
   context=await signed_in_context(browser,viewport={'width':820,'height':1180});page=await context.new_page();errors=[];writes=[];ai=[];prints=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   def request(r):
    if '/mep_taken' in r.url and r.method=='PATCH':writes.append(r.post_data_json)
    if 'foodbar-keuken-vertalen' in r.url and r.method=='POST':ai.append(r)
    if ('print_jobs' in r.url or 'midsland_print_jobs' in r.url) and r.method=='POST':prints.append(r)
   page.on('request',request)
   await page.goto('http://localhost:8080/')
   s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())['session']
   await page.evaluate("s=>{localStorage.setItem('puravida-auth',JSON.stringify(s));localStorage.setItem('puravida-vestiging:'+s.user.id,'"+location+"');localStorage.setItem('foh_device_mode_midsland','keuken')}",s)
   await page.goto('http://localhost:8080/kitchen/mep');await page.wait_for_timeout(2500)
   if location=='Midsland':await language(page,lang)
   await page.wait_for_timeout(1000)
   source='TEST West taakdetail' if location=='West' else 'TEST Taakdetail'
   original='Controleer 2 bakken; geen pinda toevoegen.' if location=='West' else 'Snijd 2 ui. Géén pinda toevoegen.'
   # Match the actual existing row by its deliberately stable test product name, not an editor-only route.
   async def row_button():
    return page.locator('li').filter(has=page.locator('button.text-left').filter(has_text=re.compile('TEST (West taakdetail|Taakdetail|Task detail|Detalle|task detail)',re.I))).first.locator('button.text-left')
   button=await row_button();await expect(button).to_be_visible()
   # Simulate touch browsers that do not focus the tapped row; explicit opener must restore it.
   await button.evaluate("e=>e.addEventListener('mousedown',event=>event.preventDefault())")
   await button.click();dialog=page.get_by_role('dialog')
   await expect(dialog).to_be_visible();await expect(dialog.locator('h2')).to_be_focused()
   assert await dialog.locator('input,textarea').count()==0,'Opening exposes editable inputs'
   text=await dialog.inner_text();assert '14:30' in text;assert ('GN 1/4' if location=='Midsland' else '2 bak') in text
   assert source in text or location=='Midsland'
   # Trap both keyboard directions inside the detail.
   for key in ['Tab']*12+['Shift+Tab']*12:
    await page.keyboard.press(key);assert await dialog.evaluate('(d)=>d.contains(document.activeElement)')
   await dialog.screenshot(path=str(OUT/f'{location}-{lang}-portrait.png'))
   for width,height,orientation in [(1180,820,'landscape'),(390,844,'mobile')]:
    await page.set_viewport_size({'width':width,'height':height});await page.wait_for_timeout(150)
    await expect(dialog.get_by_role('button',name=edit,exact=True)).to_be_in_viewport()
    assert await page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
    await dialog.screenshot(path=str(OUT/f'{location}-{lang}-{orientation}.png'))
   await page.set_viewport_size({'width':820,'height':1180})
   # Edit is deliberate, but does not focus a text field until a deliberate click.
   await dialog.get_by_role('button',name=edit,exact=True).click()
   assert not await page.evaluate("document.activeElement.matches('input,textarea')")
   await expect(page.locator('#mep-titel')).to_have_value(source)
   await page.locator('#mep-notitie').click();await expect(page.locator('#mep-notitie')).to_be_focused()
   await expect(page.locator('#mep-notitie')).to_have_value(original)
   await page.locator('#mep-notitie').fill('TEST niet bewaren')
   await dialog.get_by_role('button',name=cancel,exact=True).click();await expect(dialog).not_to_be_visible()
   assert writes==[],'Cancel saved a change';await expect(button).to_be_focused()
   # Escape, cross and outside dismiss must never save either.
   for dismiss in ['Escape','cross','outside']:
    await button.click();await dialog.get_by_role('button',name=edit,exact=True).click()
    await expect(page.locator('#mep-notitie')).to_have_value(original)
    await page.locator('#mep-notitie').fill('TEST niet bewaren '+dismiss)
    if dismiss=='Escape':await page.keyboard.press('Escape')
    elif dismiss=='cross':await dialog.locator('button').filter(has=page.locator('svg.lucide-x')).click()
    else:await page.mouse.click(5,5)
    await expect(dialog).not_to_be_visible();assert writes==[],dismiss+' saved a change';await expect(button).to_be_focused()
   # Real save, then read it back through the normal UI and restore through the same UI.
   await button.click();await dialog.get_by_role('button',name=edit,exact=True).click()
   changed=original+' TEST bewust opgeslagen.'
   await page.locator('#mep-notitie').fill(changed);await dialog.get_by_role('button',name=save,exact=True).click();await expect(dialog).not_to_be_visible()
   await page.wait_for_timeout(700);assert len(writes)==1
   payload=writes[0];assert payload['titel']==source;assert payload['notitie']==changed;assert payload['deadline']=='14:30:00';assert payload['doel_aantal']==(2 if location=='West' else 0.5);assert payload['doel_eenheid']==('bak' if location=='West' else 'GN 1/4');assert payload['prioriteit']==1
   button=await row_button();await button.click();await dialog.get_by_role('button',name=edit,exact=True).click();await expect(page.locator('#mep-notitie')).to_have_value(changed)
   await page.locator('#mep-notitie').fill(original);await dialog.get_by_role('button',name=save,exact=True).click();await expect(dialog).not_to_be_visible();assert len(writes)==2
   # Week is a genuine alternate entry leading to the same day/detail.
   await page.goto('http://localhost:8080/kitchen/mep/week');await page.wait_for_timeout(1800)
   cards=page.locator('[role=button].cursor-pointer')
   await expect(cards).to_have_count(7)
   day_index=await page.evaluate("(new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Amsterdam'})).getDay()+6)%7")
   await cards.nth(day_index).locator('p').first.click();await expect(page).to_have_url(re.compile('/kitchen/mep\\?datum='))
   button=await row_button();await button.click();await expect(dialog.locator('h2')).to_be_focused()
   await dialog.get_by_role('button',name=edit,exact=True).click()
   await expect(page.locator('#mep-notitie')).to_have_value(original)
   await dialog.get_by_role('button',name=save,exact=True).click();await expect(dialog).not_to_be_visible()
   assert len(writes)==2,'Saving unchanged task wrote a row'
   # Completion entry must keep original task and existing label source, without completing or printing.
   await button.click();complete={'English':'Complete','Español':'Completar'}.get(lang,'Afronden')
   await dialog.get_by_role('button',name=complete,exact=True).click();await expect(dialog.locator('input[type=number]').first).to_have_value('2' if location=='West' else '0.5')
   assert source in await dialog.locator('h2').inner_text()
   assert source in await dialog.locator('input').evaluate_all('(inputs)=>inputs.map(e=>e.value)'),'Label lost original name'
   await dialog.get_by_role('button',name=cancel,exact=True).click();await expect(dialog).not_to_be_visible();assert len(writes)==2
   assert not errors,errors;assert not prints,'Unexpected print write'
   if location=='West':assert not ai,'West made an AI call'
   print('PASS',location,lang,'static focus / trap / deliberate edit / 4 no-write dismissals / source save + readback / 3 viewports; prints=0; AI=',len(ai),flush=True)
   await context.close()
  await browser.close()
asyncio.run(main())
