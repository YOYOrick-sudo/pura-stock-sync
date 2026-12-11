"""Herhaalbare racetest (alleen draft-backend): een laat antwoord voor de vorige Foodbar-afdeling mag de lijst
van de nieuwe afdeling nooit overschrijven. Beide richtingen, daglijst en periodiek.
Draai: python3 tests/e2e/foodbar_race.py (lovable auth-session voor de Midsland-testgebruiker)."""
import asyncio, re, sys, urllib.parse
sys.argv = [sys.argv[0], 'helpers']
_src = open(__file__.replace('foodbar_race.py', 'foodbar_taken.py')).read().split('async def main():')[0]
exec(_src)  # RUN, T, fixtures, opruimen, momentopname, ok, zichtbaar, FOUTEN

async def richting(browser, van, naar):
    houd = {'keuken': 'department.eq.keuken', 'bediening': 'department.eq.voorkant'}[van]
    ctx = await signed_in_context(browser, viewport={'width': 820, 'height': 1180}, has_touch=True)
    await ctx.add_init_script("try{ const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.endsWith('-auth-token')); if(k&&!localStorage.getItem('puravida-auth')) localStorage.setItem('puravida-auth', localStorage.getItem(k)); if(!sessionStorage.getItem('t')){ localStorage.setItem('app-taal','nl'); localStorage.setItem('foh_device_mode_midsland','%s'); sessionStorage.setItem('t','1'); } }catch(e){}" % van)
    vastgehouden = []; dag_vasthouden = {'aan': False}
    async def tegenhouden(route):
        url = urllib.parse.unquote(route.request.url)
        periodiek = 'phase=is.null' in url
        if route.request.method == 'GET' and '/foh_tasks' in url and houd in url and (periodiek or dag_vasthouden['aan']):
            vastgehouden.append(route); return
        await route.fallback()
    await ctx.route(re.compile(r'.*/rest/v1/foh_tasks.*'), tegenhouden)
    page = await ctx.new_page()
    await page.goto(f'{APP_ORIGIN}/taken-bediening')
    try:
        await expect(page.get_by_role('button', name='Takenlijst van deze iPad instellen')).to_be_visible(timeout=20000)
    except Exception:
        print((await page.locator('body').aria_snapshot())[:1500]); raise
    # daglijst: een verversing (terug uit achtergrond) voor de oude afdeling tegenhouden
    dag_vasthouden['aan'] = True
    await page.evaluate("document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus'))")
    for _ in range(40):
        if len(vastgehouden) >= 2: break
        await page.wait_for_timeout(250)
    ok(len(vastgehouden) >= 2, f'{van}→{naar}: {van}-verzoek wordt tegengehouden ({len(vastgehouden)})')
    await page.get_by_role('button', name='Takenlijst van deze iPad instellen').click()
    await page.locator('input[type=password]').first.fill(E2E_MIDSLAND_BEHEERCODE)
    await page.get_by_role('button', name='Bevestigen').click()
    await page.get_by_role('dialog').get_by_role('button', name=naar.capitalize(), exact=True).click()
    eigen_dag, eigen_per = (T('Keuken dagtaak'), T('Keuken periodiek')) if naar == 'keuken' else (T('Bediening dagtaak'), T('Bediening periodiek'))
    oud_dag, oud_per = (T('Keuken dagtaak'), T('Keuken periodiek')) if van == 'keuken' else (T('Bediening dagtaak'), T('Bediening periodiek'))
    await expect(page.get_by_text(eigen_dag, exact=True)).to_be_visible(timeout=15000)
    ok(True, f'{van}→{naar}: eigen dagtaak zichtbaar vóór vrijgeven')
    # periodiek-tab: openen; dan oude antwoorden laat vrijgeven
    await page.get_by_role('button', name=re.compile(r'^Periodiek')).first.click()
    await expect(page.get_by_text(eigen_per, exact=True)).to_be_visible(timeout=15000)
    ok(not await zichtbaar(page, oud_per), f'{van}→{naar}: geen oude periodieke taak vóór vrijgeven')
    n = len(vastgehouden)
    klaar = []
    page.on('requestfinished', lambda r: klaar.append(r) if houd in urllib.parse.unquote(r.url) else None)
    for r in vastgehouden:
        await r.fallback()  # naar de draft-backend; continue_ omzeilt die
    await page.wait_for_timeout(3000)
    await page.wait_for_timeout(0)
    ok(n >= 2 and len(klaar) >= n, f'{van}→{naar}: {len(klaar)}/{n} oude verzoeken echt laat beantwoord (dag + periodiek)')
    ok(await zichtbaar(page, eigen_per) and not await zichtbaar(page, oud_per), f'{van}→{naar}: periodiek blijft eigen afdeling na laat antwoord')
    await page.get_by_role('button', name=re.compile(r'^Openen')).first.click(); await page.wait_for_timeout(800)
    ok(await zichtbaar(page, eigen_dag) and not await zichtbaar(page, oud_dag), f'{van}→{naar}: daglijst blijft eigen afdeling na laat antwoord')
    await page.screenshot(path=f'{SHOTS}/race-{van}-{naar}.png')
    await ctx.close()

async def main():
    voor = momentopname(); fixtures()
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch()
            await richting(browser, 'keuken', 'bediening')
            await richting(browser, 'bediening', 'keuken')
            await browser.close()
    finally:
        opruimen(); na = momentopname()
        for tabel in voor: ok(all(i in na[tabel] for i in voor[tabel]), f'{tabel}: bestaande rijen behouden')

asyncio.run(main())
print('\nFOUTEN:', len(FOUTEN)); [print(' -', f) for f in FOUTEN]
