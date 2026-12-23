import { afterEach, describe, expect, it, vi } from 'vitest';
import { vraagClaude } from './claude.ts';
import { vertaalMetModel } from './model.ts';

const gateway = vi.hoisted(() => vi.fn());
vi.mock('npm:@lovable.dev/ai-gateway@0.2.1', () => ({ streamResponse: gateway }));
vi.mock('npm:zod@3', async () => ({ z: (await import('zod')).z }));

const apiKey = 'fixture-only';
const bron = [{ key: 'step.private-id', text: 'Geen pinda toevoegen.' }];
const vertaling = (text: string, uncertain: string[] = []) => ({ key: 'v0', text, safe: true, uncertain });
const antwoord = (fields: object[], stop_reason = 'end_turn') =>
  Response.json({ stop_reason, content: [{ type: 'text', text: JSON.stringify({ fields }) }] });
const call = (send: typeof fetch) => vraagClaude(apiKey, 'test', '[]', {}, send);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('rechtstreekse keukenvertaling met Claude', () => {
  it.each([['en', 'Do not add peanuts.'], ['es', 'No añadir cacahuetes.']] as const)(
    'vertaalt en controleert afzonderlijk in %s, zonder interne id of gateway', async (taal, text) => {
      const send = vi.fn()
        .mockResolvedValueOnce(antwoord([vertaling(text)]))
        .mockResolvedValueOnce(antwoord([{ key: 'v0', safe: true, reasons: [] }]));
      vi.stubGlobal('fetch', send);
      const fields = await vertaalMetModel(bron, taal, [], true, apiKey);
      expect(fields).toEqual([{ key: bron[0].key, bron: bron[0].text, veilig: true, text, onzeker: [] }]);
      expect(send).toHaveBeenCalledTimes(2);
      for (const [url, options] of send.mock.calls) {
        expect(url).toBe('https://api.anthropic.com/v1/messages');
        expect(options.headers['x-api-key']).toBe(apiKey);
        expect(options.redirect).toBe('error');
        expect(options.body).not.toContain('private-id');
        expect(options.body).not.toContain(apiKey);
        const body = JSON.parse(options.body);
        expect(body.output_config.format.type).toBe('json_schema');
        expect(body.messages).toHaveLength(1);
      }
      const review = JSON.parse(send.mock.calls[1][1].body);
      expect(JSON.parse(review.messages[0].content)).toEqual([{ key: 'v0', source: bron[0].text, translation: text }]);
      expect(gateway).not.toHaveBeenCalled();
    });

  it.each([
    ['en', 'for', 'Cool the soup for ⟪P0⟫ hours.'],
    ['es', 'durante', 'Enfría la sopa durante ⟪P0⟫ horas.'],
  ] as const)('maakt tijdsduur expliciet in %s en controleert het herstelde aantal', async (taal, woord, text) => {
    const source = 'Koel de soep 2 uur.';
    const send = vi.fn()
      .mockResolvedValueOnce(antwoord([vertaling(text)]))
      .mockResolvedValueOnce(antwoord([{ key: 'v0', safe: true, reasons: [] }]));
    vi.stubGlobal('fetch', send);
    const [veld] = await vertaalMetModel([{ key: 'message', text: source }], taal, [], true, apiKey);
    const heen = JSON.parse(send.mock.calls[0][1].body);
    expect(heen.system).toContain('"' + woord + '" before the duration');
    expect(heen.system).toContain('deadlines');
    expect(JSON.parse(heen.messages[0].content)[0].text).toBe('Koel de soep ⟪P0⟫ uur.');
    const translation = text.replace('⟪P0⟫', '2');
    expect(veld).toMatchObject({ veilig: true, text: translation });
    const controle = JSON.parse(send.mock.calls[1][1].body);
    expect(JSON.parse(controle.messages[0].content)).toEqual([{ key: 'v0', source, translation }]);
  });

  it('controleert de brontaal per regel bij gemengde overdracht naar Nederlands', async () => {
    const regels = [
      { key: 'message#0', text: 'Let the dough rest for 30 minutes.' },
      { key: 'message#1', text: 'No añadir cacahuetes.' },
    ];
    const send = vi.fn()
      .mockResolvedValueOnce(antwoord([
        vertaling('Laat het deeg ⟪P0⟫ minuten rusten.'),
        { ...vertaling("Voeg geen pinda's toe."), key: 'v1' },
      ]))
      .mockResolvedValueOnce(antwoord(['v0','v1'].map(key => ({ key, safe: true, reasons: [] }))));
    vi.stubGlobal('fetch', send);
    const uit = await vertaalMetModel(regels, 'nl', [], true, apiKey);
    expect(uit.map(v => v.text)).toEqual(['Laat het deeg 30 minuten rusten.', "Voeg geen pinda's toe."]);
    expect(uit.every(v => v.veilig)).toBe(true);
    const [vertaler, controle] = send.mock.calls.map(([, opties]) => JSON.parse(opties.body));
    for (const opdracht of [vertaler, controle]) {
      expect(opdracht.system).toContain('source language independently for EACH field');
    }
    expect(controle.system).toContain('each translation is in Dutch');
    expect(JSON.parse(controle.messages[0].content).map((v: { source: string }) => v.source))
      .toEqual(regels.map(v => v.text));
  });

  it('houdt de vorm van losse dienstnotities aan en laat de onafhankelijke controle de hele regel zien', async () => {
    const regels = [
      { key: 'message#0', text: '-lampen aan :)' },
      { key: 'message#1', text: ' •  Water bij tafel 3, niet te veel maar ook niet te weinig ;)' },
      { key: 'message#2', text: '-18 °C' },
    ];
    const send = vi.fn()
      .mockResolvedValueOnce(antwoord([
        vertaling('Encender las luces :)'),
        { ...vertaling('Agua en la mesa ⟪P0⟫, no demasiada pero no muy poca ;)'), key: 'v1' },
        { ...vertaling('-⟪P0⟫ °C'), key: 'v2' },
      ]))
      .mockResolvedValueOnce(antwoord(['v0','v1','v2'].map(key => ({ key, safe:true, reasons:[] }))));
    vi.stubGlobal('fetch', send);
    const uit = await vertaalMetModel(regels, 'es', [], true, apiKey);
    const [vertaal,controle] = send.mock.calls.map(([, opties]) => JSON.parse(opties.body));
    const input=JSON.parse(vertaal.messages[0].content);
    expect(input.map((i:{text:string})=>i.text)).toEqual(['lampen aan :)','Water bij tafel ⟪P0⟫, niet te veel maar ook niet te weinig ;)','-⟪P0⟫ °C']);
    expect(input.every((i:{target_language:string})=>i.target_language==='Spanish')).toBe(true);
    expect(uit.every(v=>v.veilig)).toBe(true);
    expect(uit[0].text).toBe('-Encender las luces :)');
    expect(uit[1].text).toMatch(/^ •  Agua en la mesa 3/);
    expect(uit[2].text).toBe('-18 °C');
    expect(JSON.parse(controle.messages[0].content)[0]).toEqual({key:'v0',source:regels[0].text,translation:uit[0].text});
  });

  it('controleert ook bij een typefout de ongewijzigde notitie, beide ontkenningen en het tafelnummer', async()=>{
    const text='Planten checknop water, niet te veel maar ook niet te weinig ;) tafel 2';
    const send=vi.fn().mockResolvedValueOnce(antwoord([vertaling('Revisar el agua de las plantas, no demasiada pero no demasiado poca ;) mesa ⟪P0⟫')]))
      .mockResolvedValueOnce(antwoord([{key:'v0',safe:true,reasons:[]}]));
    vi.stubGlobal('fetch',send);
    const [veld]=await vertaalMetModel([{key:'message',text}],'es',[],true,apiKey);
    expect(veld).toMatchObject({bron:text,veilig:true});
    const [vertaler,controle]=send.mock.calls.map(([,opties])=>JSON.parse(JSON.parse(opties.body).messages[0].content)[0]);
    expect(vertaler.text).toContain('check op water');
    expect(controle.source).toBe(text);
    expect(controle.translation).toContain('mesa 2');
  });

  it('leest korte lichtinstructies als actie en controleert het origineel inclusief de lijstmarkering', async () => {
    const bronregel='- gezellig de lantaarns aan en ook kerstlampjes :)';
    const zin='Turn on the lanterns and the Christmas lights for a cosy atmosphere :)';
    const send = vi.fn()
      .mockResolvedValueOnce(antwoord([vertaling(zin)]))
      .mockResolvedValueOnce(antwoord([{key:'v0',safe:true,reasons:[]}]));
    vi.stubGlobal('fetch',send);
    const [uit]=await vertaalMetModel([{key:'message',text:bronregel}],'en',[],true,apiKey);
    const [invoer,controle]=send.mock.calls.map(([,opties])=>JSON.parse(JSON.parse(opties.body).messages[0].content)[0]);
    expect(invoer.text).toBe('Zet voor een gezellige sfeer de lantaarns aan en ook kerstlampjes :)');
    expect(controle).toEqual({key:'v0',source:bronregel,translation:'- '+zin});
    expect(uit).toMatchObject({bron:bronregel,text:'- '+zin,veilig:true});
  });

  it('een informele overdracht behoudt de bron als de betekeniscontrole de taak afkeurt', async () => {
    const send=vi.fn().mockResolvedValueOnce(antwoord([vertaling('Turn off the oven')]))
      .mockResolvedValueOnce(antwoord([{key:'v0',safe:false,reasons:['Opposite action']}]));
    vi.stubGlobal('fetch',send);
    const [veld]=await vertaalMetModel([{key:'message',text:'-oven aan'}],'en',[],true,apiKey);
    expect(veld).toMatchObject({veilig:false,text:'-oven aan'});
  });

  it('gebruikt de bestaande route als de aparte sleutel nog niet is geplaatst', async () => {
    const send = vi.fn();
    vi.stubGlobal('fetch', send);
    gateway.mockResolvedValueOnce([
      { type: 'response.output_text.delta', delta: JSON.stringify({ fields: [{ ...vertaling(bron[0].text), key: bron[0].key }] }) },
      { type: 'response.completed' },
    ]);
    gateway.mockResolvedValueOnce([
      { type: 'response.output_text.delta', delta: JSON.stringify({ fields: [{ key: bron[0].key, safe: true, reasons: [] }] }) },
      { type: 'response.completed' },
    ]);
    expect((await vertaalMetModel(bron, 'nl', [], true))[0].veilig).toBe(true);
    expect(gateway).toHaveBeenCalledTimes(2);
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ['Géén pinda toevoegen.', 'Add peanuts.', []],
    ['No añadir cacahuetes.', 'Add peanuts.', []],
    ['No añadir cacahuetes.', 'Do not add milk.', []],
    ['2 kg ui', '3 kg onion', []],
    ['Koel de soep 2 uur.', 'Cool the soup for ⟪P0⟫ minutes.', []],
    ['Koel bewaren.', 'Keep cool.', ['onduidelijk']],
    ['Snij de tomaten', '', []],
  ] as const)('toont alleen de bron bij onzekerheid of verlies van betekenis: %s', async (source, text, notes) => {
    const send = vi.fn().mockResolvedValueOnce(antwoord([vertaling(text, [...notes])]));
    vi.stubGlobal('fetch', send);
    const velden = await vertaalMetModel([{ key: 'message', text: source }], 'en', [], true, apiKey);
    expect(velden[0]).toMatchObject({ veilig: false, text: source });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('weigert de kandidaat als de onafhankelijke controle een probleem ziet', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(antwoord([vertaling('Do not add peanuts.')]))
      .mockResolvedValueOnce(antwoord([{ key: 'v0', safe: false, reasons: ['onduidelijk'] }])));
    expect((await vertaalMetModel(bron, 'en', [], true, apiKey))[0]).toMatchObject({ veilig: false, text: bron[0].text });
  });

  it('staakt de opdracht bij een mislukte controle, zonder uitwijk of herhaling', async () => {
    const send = vi.fn()
      .mockResolvedValueOnce(antwoord([vertaling('Do not add peanuts.')]))
      .mockResolvedValueOnce(new Response('', { status: 429 }));
    vi.stubGlobal('fetch', send);
    await expect(vertaalMetModel(bron, 'en', [], true, apiKey)).rejects.toThrow('review_failed_after_generation');
    expect(send).toHaveBeenCalledTimes(2);
    expect(gateway).not.toHaveBeenCalled();
  });

  it.each(['refusal', 'max_tokens', 'pause_turn'])('accepteert geen onvolledig antwoord (%s)', async reason => {
    await expect(call(async () => antwoord([], reason))).rejects.toThrow('claude_incomplete');
  });

  it.each([401, 403, 429, 500, 529])('lekt geen fouttekst of sleutel voor HTTP %i', async status => {
    const send = vi.fn().mockResolvedValueOnce(new Response('private response', { status, headers: { 'retry-after': '90' } }));
    await expect(call(send)).rejects.toMatchObject({
      wachtSeconden: status === 429 ? 90 : 0,
      message: status === 429 ? 'claude_rate_limit' : status < 404 ? 'claude_access' : 'claude_unavailable',
    });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('stuurt geen lege sleutel en probeert na een netwerkfout niet opnieuw', async () => {
    const send = vi.fn().mockRejectedValue(new Error('private response'));
    await expect(vraagClaude(' ', '', '', {}, send)).rejects.toThrow('claude_access');
    expect(send).not.toHaveBeenCalled();
    await expect(call(send)).rejects.toThrow('claude_unavailable');
    expect(send).toHaveBeenCalledTimes(1);
  });
});

it('controleert ook een gekopieerde bronregel op doeltaal', async () => {
  const send = vi.fn()
    .mockResolvedValueOnce(antwoord([vertaling(bron[0].text)]))
    .mockResolvedValueOnce(antwoord([{ key: 'v0', safe: false, reasons: ['wrong language'] }]));
  vi.stubGlobal('fetch', send);
  expect((await vertaalMetModel(bron, 'es', [], true, apiKey))[0]).toMatchObject({ veilig: false, text: bron[0].text });
  expect(send).toHaveBeenCalledTimes(2);
});

it('weigert meerdere antwoorden met dezelfde sleutel', async () => {
  const dubbel = vertaling('Do not add peanuts.');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(antwoord([dubbel, dubbel])));
  await expect(vertaalMetModel([...bron, { key: 'message', text: 'Koel bewaren.' }], 'en', [], true, apiKey))
    .rejects.toThrow('field_keys');
});

it.each([
  ['en', 'Check ⟪P0⟫ kg of stock if needed, no bok choy or Chinese cabbage'],
  ['es', 'Si hace falta, comprueba ⟪P0⟫ kg de existencias, sin pak choi ni col china'],
] as const)('herstelt nummer, hoeveelheid en spaties vóór de onafhankelijke controle (%s)', async (taal,text) => {
  const source=' 3.  Check evt 2.5 kg voorraad, geen paksoi en Chinese kool ';
  const send=vi.fn().mockResolvedValueOnce(antwoord([vertaling(text)]))
    .mockResolvedValueOnce(antwoord([{key:'v0',safe:true,reasons:[]}]));
  vi.stubGlobal('fetch',send);
  const [regel]=await vertaalMetModel([{key:'message#2', text:source}],taal,[],true,apiKey);
  const [vraag,audit]=send.mock.calls.map(([,init])=>JSON.parse(JSON.parse(init.body).messages[0].content)[0]);
  expect(vraag.text).toBe('Check eventueel ⟪P0⟫ kg voorraad, geen paksoi en Chinese kool');
  expect(regel.veilig).toBe(true);
  expect(regel.text).toBe(' 3.  '+text.replace('⟪P0⟫','2.5')+' ');
  expect(audit).toMatchObject({source,translation:regel.text});
});

it('een onvertaalde instructie wordt ook via de gateway inhoudelijk gecontroleerd',async()=>{
  for (const fields of [[{ ...vertaling(bron[0].text),key:bron[0].key }],[{ key:bron[0].key, safe:false, reasons:['wrong language'] }]]) {
    gateway.mockResolvedValueOnce([{type:'response.output_text.delta',delta:JSON.stringify({fields})},{type:'response.completed'}]);
  }
  expect((await vertaalMetModel(bron,'es',[],true))[0].veilig).toBe(false);
  expect(gateway).toHaveBeenCalledTimes(2);
});
