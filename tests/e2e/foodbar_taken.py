"""Herhaalbare browsertest (alleen draft-backend): Foodbar keuken/bediening taken + overdracht, NL/EN/ES, West-regressie.
Draai: python3 tests/e2e/foodbar_taken.py  (vereist lovable auth-session voor de Midsland-testgebruiker)."""
import asyncio, json, os, sys, urllib.request, datetime
from zoneinfo import ZoneInfo
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context, APP_ORIGIN

API = 'http://127.0.0.1:8001/rest/v1'
KEY = os.environ['SUPABASE_SERVICE_ROLE_KEY']
SHOTS = '/tmp/browser/foodbar'
os.makedirs(SHOTS, exist_ok=True)
STAP = sys.argv[1] if len(sys.argv) > 1 else 'alles'

def rest(method, path, body=None):
    req = urllib.request.Request(f'{API}/{path}', method=method, data=json.dumps(body).encode() if body is not None else None,
        headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}', 'Content-Type': 'application/json', 'Prefer': 'return=minimal'})
    with urllib.request.urlopen(req) as r:
        t = r.read(); return json.loads(t) if t else None

def fixtures():
    rest('DELETE', 'foh_tasks?title=like.TEST*')
    rest('DELETE', 'foh_daily_templates?title=like.TEST*')
    rest('DELETE', 'handover_memos?location=eq.Midsland')
    vandaag = datetime.datetime.now(ZoneInfo('Europe/Amsterdam')).date().isoformat()
    rijen = [
        ('Midsland', 'TEST Keuken dagtaak', 'TEST Kitchen daily task', 'open', 'keuken', 'Deel 1'),
        ('Midsland', 'TEST Bediening dagtaak', None, 'open', 'voorkant', 'Deel 1'),
        ('Midsland', 'TEST Achterkant dagtaak', None, 'open', 'achterkant', 'Deel 1'),
        ('Midsland', 'TEST Keuken periodiek', 'TEST Kitchen periodic', None, 'keuken', 'Algemeen'),
        ('Midsland', 'TEST Bediening periodiek', None, None, 'voorkant', 'Algemeen'),
        ('West', 'TEST West bediening', None, 'open', 'bediening', 'Algemeen'),
        ('West', 'TEST West keuken', None, 'open', 'keuken', 'Algemeen'),
    ]
    rest('POST', 'foh_tasks', [dict(location=l, title=t, title_en=e, due_date=vandaag, phase=p, department=d, category=c, sort_order=10)
                               for l, t, e, p, d, c in rijen])

FOUTEN = []
def ok(cond, msg):
    print(('OK   ' if cond else 'FOUT ') + msg)
    if not cond: FOUTEN.append(msg)

async def zichtbaar(page, tekst):
    return await page.get_by_text(tekst, exact=True).count() > 0

async def west():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await signed_in_context(browser, viewport={'width': 820, 'height': 1180}, has_touch=True)
        await ctx.add_init_script("try{ const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.endsWith('-auth-token')); if(k&&!localStorage.getItem('puravida-auth')) localStorage.setItem('puravida-auth', localStorage.getItem(k)); localStorage.setItem('app-taal','en'); localStorage.setItem('foh-list-language','nl'); }catch(e){}")
        page = await ctx.new_page()
        await page.goto(f'{APP_ORIGIN}/taken-bediening'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(2000)
        await page.screenshot(path=f'{SHOTS}/6-west-en.png')
        ok(await page.get_by_role('button', name=__import__('re').compile('^Openen')).count() > 0, 'West in EN: faseknop blijft "Openen"')
        ok(await page.get_by_text('Bediening', exact=True).count() > 0 and await page.get_by_text('Keuken', exact=True).count() > 0, 'West: tabs Bediening/Keuken ongewijzigd')
        ok(await zichtbaar(page, 'TEST West bediening'), 'West: bedieningstaak zichtbaar')
        await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
        ok(await page.get_by_text('Overdracht - Bijzonderheden').count() > 0, 'West: overdrachtkop ongewijzigd in EN')
        await page.screenshot(path=f'{SHOTS}/6-west-dashboard.png')
        await browser.close()

async def main():
    if STAP == 'west':
        return await west()
    fixtures()
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await signed_in_context(browser, viewport={'width': 820, 'height': 1180}, has_touch=True)
        await ctx.add_init_script("try{ const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.endsWith('-auth-token')); if(k&&!localStorage.getItem('puravida-auth')) localStorage.setItem('puravida-auth', localStorage.getItem(k)); if(!sessionStorage.getItem('t')){ localStorage.setItem('app-taal','nl'); localStorage.setItem('foh_device_mode_midsland','bediening'); sessionStorage.setItem('t','1'); } }catch(e){}")
        page = await ctx.new_page()
        fouten_console = []
        page.on('pageerror', lambda e: fouten_console.append(str(e)))

        async def taken(periodiek=False):
            await page.goto(f'{APP_ORIGIN}/taken-bediening'); await page.wait_for_load_state('networkidle')
            await page.wait_for_timeout(1500)
            if periodiek:
                await page.get_by_role('button', name=__import__('re').compile(r'^(Periodiek|Periodic|Periódicas)')).first.click()
                await page.wait_for_timeout(800)

        # 1. Bediening-iPad
        await taken()
        await page.screenshot(path=f'{SHOTS}/1-bediening.png')
        ok(await zichtbaar(page, 'TEST Bediening dagtaak'), 'bediening ziet voorkant-dagtaak')
        ok(await zichtbaar(page, 'TEST Achterkant dagtaak'), 'bediening ziet achterkant-dagtaak')
        ok(not await zichtbaar(page, 'TEST Keuken dagtaak'), 'bediening ziet geen keukendagtaak')
        ok(await page.get_by_text('Taken bediening').count() > 0, 'kop "Taken bediening" op bediening-iPad')
        await taken(periodiek=True)
        ok(await zichtbaar(page, 'TEST Bediening periodiek'), 'bediening ziet eigen periodieke taak')
        ok(not await zichtbaar(page, 'TEST Keuken periodiek'), 'bediening ziet geen keuken-periodiek')

        # 2. Wissel naar keuken via app (beheercode)
        await taken()
        await page.get_by_role('button', name='Takenlijst van deze iPad instellen').click()
        await page.wait_for_timeout(400)
        await page.locator('input[type=password]').first.fill('2017')
        await page.get_by_role('button', name='Bevestigen').click()
        await page.wait_for_timeout(800)
        await page.screenshot(path=f'{SHOTS}/2-keuze.png')
        await page.get_by_role('dialog').get_by_role('button', name='Keuken', exact=True).click()
        await page.wait_for_timeout(2000)
        await page.screenshot(path=f'{SHOTS}/2-keuken.png')
        ok(await zichtbaar(page, 'TEST Keuken dagtaak'), 'keuken ziet keukendagtaak na wissel')
        ok(not await zichtbaar(page, 'TEST Bediening dagtaak') and not await zichtbaar(page, 'TEST Achterkant dagtaak'), 'keuken ziet geen bedieningstaken na wissel')
        ok(await page.get_by_text('Taken keuken').count() > 0, 'kop "Taken keuken" na wissel')
        await page.get_by_role('button', name=__import__('re').compile(r'^Periodiek')).first.click(); await page.wait_for_timeout(800)
        ok(await zichtbaar(page, 'TEST Keuken periodiek') and not await zichtbaar(page, 'TEST Bediening periodiek'), 'periodiek direct na wissel: alleen keuken')
        await taken(periodiek=True)
        ok(await zichtbaar(page, 'TEST Keuken periodiek') and not await zichtbaar(page, 'TEST Bediening periodiek'), 'periodiek na verversen: alleen keuken')

        # 3. Beheer: vaste keukentaak
        await page.goto(f'{APP_ORIGIN}/taken/admin'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{SHOTS}/3-admin.png')
        await page.get_by_text('Openen', exact=True).first.click()
        await page.wait_for_timeout(1500)
        ok('dept=keuken' in page.url, f'beheer opent met dept=keuken ({page.url.split("?")[-1]})')
        await page.screenshot(path=f'{SHOTS}/3-beheer.png', full_page=True)
        await page.get_by_text('Taak in Deel 1').click()
        await page.get_by_placeholder('Nieuwe taak...').fill('TEST Vaste keukentaak')
        await page.get_by_placeholder('Nieuwe taak...').press('Enter')
        await page.wait_for_timeout(1500)
        tpl = json.loads(urllib.request.urlopen(urllib.request.Request(f"{API}/foh_daily_templates?title=eq.TEST%20Vaste%20keukentaak&select=department,location,is_active", headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}'})).read())
        ok(len(tpl) == 1 and tpl[0]['department'] == 'keuken', f'vaste taak opgeslagen als keuken ({tpl})')
        await page.reload(); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{SHOTS}/3-beheer-na.png')
        ok(await page.evaluate("[...document.querySelectorAll('input,textarea')].some(i=>i.value==='TEST Vaste keukentaak') || document.body.innerText.includes('TEST Vaste keukentaak')"), 'vaste keukentaak zichtbaar na verversen beheer')
        # Daggeneratie: verplaats de vlag zodat de vangnet-generatie draait
        await page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fohGeneratieGedaan_')).forEach(k=>localStorage.removeItem(k))")
        await taken(); await page.wait_for_timeout(2500); await taken()
        gen = json.loads(urllib.request.urlopen(urllib.request.Request(f"{API}/foh_tasks?title=eq.TEST%20Vaste%20keukentaak&select=department", headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}'})).read())
        ok(len(gen) >= 1 and all(g['department'] == 'keuken' for g in gen), f'daggeneratie houdt keuken ({gen})')
        ok(await zichtbaar(page, 'TEST Vaste keukentaak'), 'vaste keukentaak op keuken-daglijst')
        await page.evaluate("localStorage.setItem('foh_device_mode_midsland','bediening')")
        await taken()
        ok(not await zichtbaar(page, 'TEST Vaste keukentaak') and await zichtbaar(page, 'TEST Bediening dagtaak'), 'bediening ziet vaste keukentaak niet')

        # 4. Overdracht: twee aparte teksten
        async def overdracht(modus, tekst=None):
            await page.evaluate(f"localStorage.setItem('foh_device_mode_midsland','{modus}')")
            await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
            vak = page.locator('textarea').first
            if tekst is not None:
                await vak.click(); await vak.fill(tekst); await page.wait_for_timeout(2500)
                await page.locator('body').click(position={'x': 5, 'y': 5}); await page.wait_for_timeout(1000)
            return await vak.input_value()
        await overdracht('keuken', 'TEST keuken: bouillon staat in koelcel 2')
        await overdracht('bediening', 'TEST bediening: tafel 4 gereserveerd 19:00')
        k = await overdracht('keuken'); b = await overdracht('bediening')
        ok(k == 'TEST keuken: bouillon staat in koelcel 2', f'keukenoverdracht blijft eigen tekst na heropenen ({k!r})')
        ok(b == 'TEST bediening: tafel 4 gereserveerd 19:00', f'bedieningsoverdracht blijft eigen tekst ({b!r})')
        await page.reload(); await page.wait_for_timeout(1500)
        ok(await page.locator('textarea').first.input_value() == b, 'bediening na verversen gelijk')
        ok(await page.get_by_text('Overdracht bediening').count() > 0, 'kop Overdracht bediening')
        # niet-opgeslagen concept: typen zonder blur, verversen, terug
        await overdracht('keuken')
        vak = page.locator('textarea').first
        await vak.click(); await vak.press('End'); await vak.type(' + concept')
        await page.evaluate("location.reload()"); await page.wait_for_timeout(2000)
        kc = await page.locator('textarea').first.input_value()
        ok(kc == 'TEST keuken: bouillon staat in koelcel 2 + concept', f'keuken na verversen met concept ({kc!r})')
        b2 = await overdracht('bediening')
        ok(b2 == 'TEST bediening: tafel 4 gereserveerd 19:00', f'concept keuken lekt niet naar bediening ({b2!r})')
        db = json.loads(urllib.request.urlopen(urllib.request.Request(f"{API}/handover_memos?location=eq.Midsland&select=afdeling,message&order=created_at.desc", headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}'})).read())
        ok(any(r['afdeling']=='keuken' and 'bouillon' in r['message'] for r in db) and not any(r['afdeling']=='keuken' and 'tafel 4' in r['message'] for r in db), 'database: berichten per afdeling gescheiden')

        # 5. Taal wisselen vanuit de app
        for taal, kop, ovk, knop, periodiek in [('en', 'Kitchen tasks', 'Kitchen handover', 'Kitchen', 'Periodic'), ('es', 'Tareas de cocina', 'Relevo de cocina', 'Cocina', 'Periódicas')]:
            await page.evaluate("localStorage.setItem('foh_device_mode_midsland','keuken')")
            await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1200)
            if await page.get_by_role('radio', name=taal).count() == 0:
                await page.get_by_role('button', name=__import__('re').compile('zijbalk|sidebar|menu', __import__('re').I)).last.click(); await page.wait_for_timeout(500)
            await page.get_by_role('radio', name=taal, exact=True).first.click(); await page.wait_for_timeout(800)
            ok(await page.get_by_text(ovk).count() > 0, f'{taal}: overdrachtkop {ovk}')
            ok(await page.locator('textarea').first.input_value() == 'TEST keuken: bouillon staat in koelcel 2' or (await page.locator('textarea').first.input_value()).startswith('TEST keuken'), f'{taal}: ingetikt bericht blijft onvertaald')
            await page.screenshot(path=f'{SHOTS}/5-{taal}-dashboard.png')
            await page.goto(f'{APP_ORIGIN}/taken-bediening'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
            ok(await page.get_by_text(kop).count() > 0, f'{taal}: paginakop {kop}')
            ok(await page.get_by_role('button').filter(has_text=__import__('re').compile(f'^{knop}$')).count() > 0, f'{taal}: iPad-knop {knop}')
            if taal == 'en':
                ok(await zichtbaar(page, 'TEST Kitchen daily task'), 'en: automatische Engelse taaknaam getoond')
            else:
                ok(await zichtbaar(page, 'TEST Keuken dagtaak'), 'es: taaknaam zonder Spaanse vertaling blijft origineel')
            await page.screenshot(path=f'{SHOTS}/5-{taal}-taken.png')
            await page.get_by_role('button', name=__import__('re').compile('^' + periodiek)).first.click(); await page.wait_for_timeout(800)
            await page.screenshot(path=f'{SHOTS}/5-{taal}-periodiek.png')
            ok(await page.get_by_text('Today' if taal == 'en' else 'Hoy', exact=True).count() > 0, f'{taal}: periodieke dagkop vertaald')
        await page.get_by_role('radio', name='nl', exact=True).first.click(); await page.wait_for_timeout(500)

        # 6. West-regressie (andere gebruiker/context)
        print('console-fouten:', fouten_console[:5])
        await browser.close()

asyncio.run(main())
print('\nFOUTEN:', len(FOUTEN)); [print(' -', f) for f in FOUTEN]
