"""Herhaalbare browsertest (alleen draft-backend): Foodbar keuken/bediening taken + overdracht, NL/EN/ES, West-regressie.
Draai: python3 tests/e2e/foodbar_taken.py [west]  (lovable auth-session voor de Midsland- resp. West-testgebruiker). Alleen eigen records met unieke runmarkering; bestaande rijen blijven onaangeroerd.""" 
import asyncio, json, os, re, sys, urllib.request, urllib.parse, datetime, uuid
E2E_MIDSLAND_BEHEERCODE = os.environ.get('E2E_MIDSLAND_BEHEERCODE')
if not E2E_MIDSLAND_BEHEERCODE:
    raise SystemExit('E2E_MIDSLAND_BEHEERCODE is niet ingesteld; stel deze in voor de normale testinvoer.')

from zoneinfo import ZoneInfo
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context, APP_ORIGIN

API = 'http://127.0.0.1:8001/rest/v1'
KEY = os.environ['SUPABASE_SERVICE_ROLE_KEY']
SHOTS = '/tmp/browser/foodbar'
os.makedirs(SHOTS, exist_ok=True)
STAP = sys.argv[1] if len(sys.argv) > 1 else 'alles'

RUN = 'E2E' + uuid.uuid4().hex[:6].upper()  # unieke markering: alleen eigen records worden aangemaakt en opgeruimd

def rest(method, path, body=None, prefer='return=minimal'):
    assert API.startswith('http://127.0.0.1:8001/'), 'alleen de geïsoleerde conceptbackend'
    req = urllib.request.Request(f'{API}/{path}', method=method, data=json.dumps(body).encode() if body is not None else None,
        headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}', 'Content-Type': 'application/json', 'Prefer': prefer})
    with urllib.request.urlopen(req) as r:
        t = r.read(); return json.loads(t) if t else None

def lees(path):
    return rest('GET', path)

def momentopname():
    """Alle bestaande rijen (niet van deze run) van beide locaties/afdelingen, om na de test te vergelijken."""
    q = lambda tabel, veld: {r['id']: r for r in lees(f'{tabel}?select=*') if RUN not in (r.get(veld) or '')}
    return {'foh_tasks': q('foh_tasks', 'title'), 'foh_daily_templates': q('foh_daily_templates', 'title'), 'handover_memos': q('handover_memos', 'message')}

def opruimen():
    m = urllib.parse.quote(f'*{RUN}*')
    rest('DELETE', f'foh_tasks?title=like.{m}')
    rest('DELETE', f'foh_daily_templates?title=like.{m}')
    rest('DELETE', f'handover_memos?message=like.{m}')

def T(naam):
    return f'{RUN} {naam}'

def fixtures():
    vandaag = datetime.datetime.now(ZoneInfo('Europe/Amsterdam')).date().isoformat()
    rijen = [
        ('Midsland', T('Keuken dagtaak'), T('Kitchen daily task'), 'open', 'keuken', 'Deel 1'),
        ('Midsland', T('Bediening dagtaak'), None, 'open', 'voorkant', 'Deel 1'),
        ('Midsland', T('Achterkant dagtaak'), None, 'open', 'achterkant', 'Deel 1'),
        ('Midsland', T('Onbekend dagtaak'), None, 'open', 'samen', 'Deel 1'),
        ('Midsland', T('Keuken periodiek'), T('Kitchen periodic'), None, 'keuken', 'Algemeen'),
        ('Midsland', T('Bediening periodiek'), None, None, 'voorkant', 'Algemeen'),
        ('Midsland', T('Achterkant periodiek'), None, None, 'achterkant', 'Algemeen'),
        ('West', T('West bediening'), None, 'open', 'bediening', 'Algemeen'),
        ('West', T('West keuken'), None, 'open', 'keuken', 'Algemeen'),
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
        ok(await zichtbaar(page, T('West bediening')), 'West: bedieningstaak zichtbaar')
        await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
        ok(await page.get_by_text('Overdracht - Bijzonderheden').count() > 0, 'West: overdrachtkop ongewijzigd in EN')
        await page.screenshot(path=f'{SHOTS}/6-west-dashboard.png')
        await browser.close()

async def main():
    voor = momentopname()
    fixtures()
    try:
        if STAP == 'west':
            await west()
        else:
            await midsland()
    finally:
        opruimen()
        na = momentopname()
        for tabel in voor:
            weg = [i for i in voor[tabel] if i not in na[tabel]]
            ok(not weg, f'{tabel}: alle {len(voor[tabel])} bestaande rijen behouden')
        ok(not lees(f"foh_tasks?title=like.{urllib.parse.quote('*'+RUN+'*')}&select=id") and not lees(f"handover_memos?message=like.{urllib.parse.quote('*'+RUN+'*')}&select=id"), f'eigen fixtures {RUN} opgeruimd')

async def midsland():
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
        ok(await zichtbaar(page, T('Bediening dagtaak')), 'bediening ziet voorkant-dagtaak')
        ok(not await zichtbaar(page, T('Achterkant dagtaak')), 'bediening ziet achterkant-dagtaak niet')
        ok(not await zichtbaar(page, T('Onbekend dagtaak')), 'bediening ziet onbekende afdeling niet')
        ok(not await zichtbaar(page, T('Keuken dagtaak')), 'bediening ziet geen keukendagtaak')
        ok(await page.get_by_text('Taken bediening').count() > 0, 'kop "Taken bediening" op bediening-iPad')
        await taken(periodiek=True)
        ok(await zichtbaar(page, T('Bediening periodiek')), 'bediening ziet eigen periodieke taak')
        ok(not await zichtbaar(page, T('Keuken periodiek')), 'bediening ziet geen keuken-periodiek')
        ok(not await zichtbaar(page, T('Achterkant periodiek')), 'bediening ziet achterkant-periodiek niet')
        # Dashboardtegel telt alleen eigen afdeling (bestaande + eigen fixtures, exact zoals de database)
        await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1200)
        def telling(filter_):
            return len(lees(f'foh_tasks?location=eq.Midsland&completed=eq.false&archived=eq.false&or=({filter_})&select=id'))
        verwacht_b = telling('department.is.null,department.eq.voorkant')
        tegel = page.get_by_text('Openstaande taken bediening', exact=True)
        ok(await tegel.count() > 0, 'dashboardtegel heet "Openstaande taken bediening"')
        tekst = await tegel.locator('xpath=ancestor::*[self::div or self::button][2]').inner_text() if await tegel.count() else ''
        ok(str(verwacht_b) in re.findall(r'\d+', tekst), f'tegeltelling bediening = {verwacht_b} ({tekst!r})')

        # 2. Wissel naar keuken via app (beheercode)
        await taken()
        await page.get_by_role('button', name='Takenlijst van deze iPad instellen').click()
        await page.wait_for_timeout(400)
        await page.locator('input[type=password]').first.fill(E2E_MIDSLAND_BEHEERCODE)
        await page.locator('input[type=password]').first.press('Enter')
        await page.wait_for_timeout(1200)
        ok(await page.get_by_role('dialog').get_by_role('button', name='Keuken', exact=True).count() == 1, 'Enter opent de keuze')
        ok(await page.evaluate("localStorage.getItem('foh_device_mode_midsland')") == 'bediening', 'Enter kiest zelf geen afdeling')
        await page.keyboard.press('Enter'); await page.wait_for_timeout(500)
        ok(await page.evaluate("localStorage.getItem('foh_device_mode_midsland')") == 'bediening' and await page.get_by_role('dialog').count() > 0, 'tweede Enter kiest nog steeds niets')
        await page.keyboard.press('Escape'); await page.wait_for_timeout(500)
        await page.get_by_role('button', name='Takenlijst van deze iPad instellen').click(); await page.wait_for_timeout(400)
        await page.locator('input[type=password]').first.fill(E2E_MIDSLAND_BEHEERCODE)
        await page.get_by_role('button', name='Bevestigen').click()
        await page.wait_for_timeout(1000)
        ok(await page.evaluate("localStorage.getItem('foh_device_mode_midsland')") == 'bediening', 'knop Bevestigen kiest zelf geen afdeling')
        await page.screenshot(path=f'{SHOTS}/2-keuze.png')
        await page.get_by_role('dialog').get_by_role('button', name='Keuken', exact=True).click()
        await page.wait_for_timeout(2000)
        await page.screenshot(path=f'{SHOTS}/2-keuken.png')
        ok(await zichtbaar(page, T('Keuken dagtaak')), 'keuken ziet keukendagtaak na wissel')
        ok(await page.evaluate("localStorage.getItem('foh_device_mode_midsland')") == 'keuken', 'afdeling pas na eigen keuze Keuken')
        ok(not any([await zichtbaar(page, T(x)) for x in ['Bediening dagtaak', 'Achterkant dagtaak', 'Onbekend dagtaak']]), 'keuken ziet geen bedienings-, achterkant- of onbekende taken')
        ok(await page.get_by_text('Taken keuken').count() > 0, 'kop "Taken keuken" na wissel')
        await page.get_by_role('button', name=__import__('re').compile(r'^Periodiek')).first.click(); await page.wait_for_timeout(800)
        ok(await zichtbaar(page, T('Keuken periodiek')) and not await zichtbaar(page, T('Bediening periodiek')), 'periodiek direct na wissel: alleen keuken')
        await taken(periodiek=True)
        ok(await zichtbaar(page, T('Keuken periodiek')) and not await zichtbaar(page, T('Bediening periodiek')) and not await zichtbaar(page, T('Achterkant periodiek')), 'periodiek na verversen: alleen keuken')
        await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1200)
        verwacht_k = telling('department.eq.keuken')
        tegel = page.get_by_text('Openstaande taken keuken', exact=True)
        tekst = await tegel.locator('xpath=ancestor::*[self::div or self::button][2]').inner_text() if await tegel.count() else ''
        ok(await tegel.count() > 0 and str(verwacht_k) in re.findall(r'\d+', tekst), f'tegel keuken met telling {verwacht_k} ({tekst!r})')
        # Beheer zonder dept-parameter op de keuken-iPad
        await page.goto(f'{APP_ORIGIN}/taken/beheer?location=Midsland&phase=open'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{SHOTS}/3-beheer-zonder-dept.png', full_page=True)
        await page.get_by_text('Taak in Deel 1').click()
        await page.get_by_placeholder('Nieuwe taak...').fill(T('Beheer zonder dept'))
        await page.get_by_placeholder('Nieuwe taak...').press('Enter'); await page.wait_for_timeout(1500)
        zd = lees(f"foh_daily_templates?title=eq.{urllib.parse.quote(T('Beheer zonder dept'))}&select=department")
        ok(len(zd) == 1 and zd[0]['department'] == 'keuken', f'beheer zonder dept op keuken-iPad bewaart als keuken ({zd})')

        # 3. Beheer: vaste keukentaak
        await page.goto(f'{APP_ORIGIN}/taken/admin'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{SHOTS}/3-admin.png')
        await page.get_by_text('Openen', exact=True).first.click()
        await page.wait_for_timeout(1500)
        ok('dept=keuken' in page.url, f'beheer opent met dept=keuken ({page.url.split("?")[-1]})')
        await page.screenshot(path=f'{SHOTS}/3-beheer.png', full_page=True)
        await page.get_by_text('Taak in Deel 1').click()
        await page.get_by_placeholder('Nieuwe taak...').fill(T('Vaste keukentaak'))
        await page.get_by_placeholder('Nieuwe taak...').press('Enter')
        await page.wait_for_timeout(1500)
        tpl = json.loads(urllib.request.urlopen(urllib.request.Request(f"{API}/foh_daily_templates?title=eq.{urllib.parse.quote(T('Vaste keukentaak'))}&select=department,location,is_active", headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}'})).read())
        ok(len(tpl) == 1 and tpl[0]['department'] == 'keuken', f'vaste taak opgeslagen als keuken ({tpl})')
        await page.reload(); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{SHOTS}/3-beheer-na.png')
        ok(await page.evaluate("n => [...document.querySelectorAll('input,textarea')].some(i=>i.value===n) || document.body.innerText.includes(n)", T('Vaste keukentaak')), 'vaste keukentaak zichtbaar na verversen beheer')
        # Daggeneratie: verplaats de vlag zodat de vangnet-generatie draait
        await page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fohGeneratieGedaan_')).forEach(k=>localStorage.removeItem(k))")
        await taken(); await page.wait_for_timeout(2500); await taken()
        gen = json.loads(urllib.request.urlopen(urllib.request.Request(f"{API}/foh_tasks?title=eq.{urllib.parse.quote(T('Vaste keukentaak'))}&select=department", headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}'})).read())
        ok(len(gen) >= 1 and all(g['department'] == 'keuken' for g in gen), f'daggeneratie houdt keuken ({gen})')
        ok(await zichtbaar(page, T('Vaste keukentaak')), 'vaste keukentaak op keuken-daglijst')
        await page.evaluate("localStorage.setItem('foh_device_mode_midsland','bediening')")
        await taken()
        ok(not await zichtbaar(page, T('Vaste keukentaak')) and await zichtbaar(page, T('Bediening dagtaak')), 'bediening ziet vaste keukentaak niet')

        # 4. Overdracht: twee aparte teksten
        async def overdracht(modus, tekst=None):
            await page.evaluate(f"localStorage.setItem('foh_device_mode_midsland','{modus}')")
            await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
            vak = page.locator('textarea').first
            if tekst is not None:
                await vak.click(); await vak.fill(tekst); await page.wait_for_timeout(2500)
                await page.locator('body').click(position={'x': 5, 'y': 5}); await page.wait_for_timeout(1000)
            return await vak.input_value()
        await overdracht('keuken', T('keuken: bouillon staat in koelcel 2'))
        await overdracht('bediening', T('bediening: tafel 4 gereserveerd 19:00'))
        k = await overdracht('keuken'); b = await overdracht('bediening')
        ok(k == T('keuken: bouillon staat in koelcel 2'), f'keukenoverdracht blijft eigen tekst na heropenen ({k!r})')
        ok(b == T('bediening: tafel 4 gereserveerd 19:00'), f'bedieningsoverdracht blijft eigen tekst ({b!r})')
        await page.reload(); await page.wait_for_timeout(1500)
        ok(await page.locator('textarea').first.input_value() == b, 'bediening na verversen gelijk')
        ok(await page.get_by_text('Overdracht bediening').count() > 0, 'kop Overdracht bediening')
        # niet-opgeslagen concept: typen zonder blur, verversen, terug
        await overdracht('keuken')
        vak = page.locator('textarea').first
        await vak.click(); await vak.press('End'); await vak.type(' + concept')
        await page.evaluate("location.reload()"); await page.wait_for_timeout(2000)
        kc = await page.locator('textarea').first.input_value()
        ok(kc == T('keuken: bouillon staat in koelcel 2 + concept'), f'keuken na verversen met concept ({kc!r})')
        b2 = await overdracht('bediening')
        ok(b2 == T('bediening: tafel 4 gereserveerd 19:00'), f'concept keuken lekt niet naar bediening ({b2!r})')
        db = json.loads(urllib.request.urlopen(urllib.request.Request(f"{API}/handover_memos?location=eq.Midsland&message=like.{urllib.parse.quote('*'+RUN+'*')}&select=afdeling,message&order=created_at.desc", headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}'})).read())
        ok(any(r['afdeling']=='keuken' and 'bouillon' in r['message'] for r in db) and not any(r['afdeling']=='keuken' and 'tafel 4' in r['message'] for r in db), 'database: berichten per afdeling gescheiden')

        # 5. Taal wisselen vanuit de app
        for taal, kop, ovk, knop, periodiek in [('en', 'Kitchen tasks', 'Kitchen handover', 'Kitchen', 'Periodic'), ('es', 'Tareas de cocina', 'Relevo de cocina', 'Cocina', 'Periódicas')]:
            await page.evaluate("localStorage.setItem('foh_device_mode_midsland','keuken')")
            await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1200)
            if await page.get_by_role('radio', name=taal).count() == 0:
                await page.get_by_role('button', name=__import__('re').compile('zijbalk|sidebar|menu', __import__('re').I)).last.click(); await page.wait_for_timeout(500)
            await page.get_by_role('radio', name=taal, exact=True).first.click(); await page.wait_for_timeout(800)
            ok(await page.get_by_text(ovk).count() > 0, f'{taal}: overdrachtkop {ovk}')
            ok(await page.locator('textarea').first.input_value() == T('keuken: bouillon staat in koelcel 2') or (await page.locator('textarea').first.input_value()).startswith(T('keuken')), f'{taal}: ingetikt bericht blijft onvertaald')
            await page.screenshot(path=f'{SHOTS}/5-{taal}-dashboard.png')
            await page.goto(f'{APP_ORIGIN}/taken-bediening'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
            ok(await page.get_by_text(kop).count() > 0, f'{taal}: paginakop {kop}')
            ok(await page.get_by_role('button').filter(has_text=__import__('re').compile(f'^{knop}$')).count() > 0, f'{taal}: iPad-knop {knop}')
            if taal == 'en':
                ok(await zichtbaar(page, T('Kitchen daily task')), 'en: automatische Engelse taaknaam getoond')
            else:
                ok(await zichtbaar(page, T('Keuken dagtaak')), 'es: taaknaam zonder Spaanse vertaling blijft origineel')
            await page.screenshot(path=f'{SHOTS}/5-{taal}-taken.png')
            await page.get_by_role('button', name=__import__('re').compile('^' + periodiek)).first.click(); await page.wait_for_timeout(800)
            await page.screenshot(path=f'{SHOTS}/5-{taal}-periodiek.png')
            ok(await page.get_by_text('Today' if taal == 'en' else 'Hoy', exact=True).count() > 0, f'{taal}: periodieke dagkop vertaald')
            # bijbehorende bedieningslabels in dezelfde taal
            await page.evaluate("localStorage.setItem('foh_device_mode_midsland','bediening')")
            await page.goto(f'{APP_ORIGIN}/taken-bediening'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1500)
            bk = {'en': 'Front of house tasks', 'es': 'Tareas de sala'}[taal]
            ok(await page.get_by_text(bk).count() > 0, f'{taal}: bedieningskop {bk}')
            await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1200)
            tb = {'en': 'Open front of house tasks', 'es': 'Tareas de sala pendientes'}[taal]
            ok(await page.get_by_text(tb, exact=True).count() > 0, f'{taal}: dashboardtegel {tb}')
            # mobiel: onderbalk en Meer-menu
            await page.set_viewport_size({'width': 390, 'height': 844})
            for modus, lab in [('keuken', {'en': 'Kitchen tasks', 'es': 'Tareas de cocina'}[taal]), ('bediening', bk)]:
                await page.evaluate(f"localStorage.setItem('foh_device_mode_midsland','{modus}')")
                await page.goto(f'{APP_ORIGIN}/dashboard'); await page.wait_for_load_state('networkidle'); await page.wait_for_timeout(1200)
                balk = page.get_by_role('navigation', name='Hoofdmenu')
                in_balk = await balk.get_by_role('button', name=lab, exact=True).count() > 0
                if not in_balk:
                    await balk.get_by_role('button', name='Meer').click(); await page.wait_for_timeout(600)
                    in_balk = await page.get_by_role('navigation', name='Meer navigatie').get_by_role('button', name=lab, exact=True).count() > 0
                ok(in_balk, f'{taal}: mobiel menu toont {lab} ({modus})')
                await page.screenshot(path=f'{SHOTS}/7-mobiel-{taal}-{modus}.png')
            await page.set_viewport_size({'width': 820, 'height': 1180})
        await page.evaluate("localStorage.setItem('app-taal','nl')")

        # 6. West-regressie (andere gebruiker/context)
        print('console-fouten:', fouten_console[:5])
        await browser.close()

asyncio.run(main())
print('\nFOUTEN:', len(FOUTEN)); [print(' -', f) for f in FOUTEN]
