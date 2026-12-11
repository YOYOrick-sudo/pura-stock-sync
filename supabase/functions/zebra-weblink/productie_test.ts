import assert from 'node:assert/strict'
import { buildStickerZpl } from '../../../src/lib/labelZpl.ts'
import { VERWACHT_MAC, VERWACHT_UNIEK_ID, type RawKanaal } from './logica.ts'
import { type KeukenOpslag, verwerkKeukenKanaal } from './productie.ts'

const etiket = buildStickerZpl({ type: 'vrij', naam: 'Soep', datum1: 'wo 09-12' })
type Job = { id: string; zpl: string }

function opstelling(antwoorden: (string | null)[], jobs: Job[] = [{ id: 'm1', zpl: etiket }]) {
  const uit: string[] = []
  const vragen: string[] = []
  const afgerond: [string, boolean, boolean][] = []
  const claims: string[] = []
  let hartslagen = 0
  let open = true

  const opslag: KeukenOpslag = {
    async hartslag() { hartslagen++ },
    async heeftWerk() { return jobs.length > 0 },
    async claim() {
      const job = jobs.shift() ?? null
      if (job) claims.push(job.id)
      return job
    },
    async afronden(id, verzonden, ongeldig) { afgerond.push([id, verzonden, ongeldig]); return true },
  }
  const kanaal: RawKanaal = {
    async vraag(cmd) { vragen.push(cmd); return antwoorden.shift() ?? null },
    stuur(zpl) { uit.push(zpl) },
  }
  return {
    uit, vragen, afgerond, claims, kanaal, opslag,
    hartslagen: () => hartslagen,
    verbreek: () => { open = false },
    draai: () => verwerkKeukenKanaal(opslag, kanaal, () => open),
  }
}

function identiteit() { return ['ZD411', VERWACHT_MAC, VERWACHT_UNIEK_ID] }

Deno.test('gewone keukenetiketten vereisen juiste model-, ethernet- én apparaatidentiteit vóór claim en hartslag', async () => {
  for (const antwoorden of [
    [], [null], ['ZD421'], ['ZD411', null], ['ZD411', 'anders'], ['ZD411', VERWACHT_MAC, null],
    ['ZD411d', VERWACHT_MAC, 'ander-apparaat'], ['ZD411-203dpi DT', VERWACHT_MAC, null],
  ]) {
    const k = opstelling(antwoorden)
    await k.draai()
    assert.deepEqual(k.claims, [])
    assert.deepEqual(k.uit, [])
    assert.equal(k.hartslagen(), 0)
  }
})

Deno.test('echte app-indeling wordt één keer verstuurd en pas na terugmelding op dezelfde socket afgerond', async () => {
  const k = opstelling([...identiteit(), VERWACHT_UNIEK_ID, VERWACHT_UNIEK_ID], [
    { id: 'm1', zpl: etiket },
    { id: 'm2', zpl: etiket },
  ])
  await k.draai()
  assert.equal(k.hartslagen(), 1)
  assert.deepEqual(k.claims, ['m1', 'm2'])
  assert.deepEqual(k.uit, [etiket, etiket])
  assert.deepEqual(k.afgerond, [['m1', true, false], ['m2', true, false]])
  assert.equal(k.vragen.filter((vraag) => vraag.includes('device.unique_id')).length, 3)
})

Deno.test('onzekere verzending wordt niet herhaald en beëindigt de batch', async () => {
  const k = opstelling([...identiteit(), null], [{ id: 'm1', zpl: etiket }, { id: 'm2', zpl: etiket }])
  await k.draai()
  assert.deepEqual(k.uit, [etiket])
  assert.deepEqual(k.claims, ['m1'])
  assert.deepEqual(k.afgerond, [['m1', false, false]])
})

Deno.test('verbinding verloren tijdens claim leidt niet tot verzenden, en bij een verstuurfout is er geen tweede poging', async () => {
  const k = opstelling(identiteit())
  const claim = k.opslag.claim
  k.opslag.claim = async () => { const job = await claim(); k.verbreek(); return job }
  await k.draai()
  assert.deepEqual(k.uit, [])
  assert.deepEqual(k.afgerond, [['m1', false, false]])

  const mislukt = opstelling(identiteit())
  let pogingen = 0
  mislukt.kanaal.stuur = () => { pogingen++; throw new Error('socket gesloten') }
  await mislukt.draai()
  assert.equal(pogingen, 1)
  assert.deepEqual(mislukt.afgerond, [['m1', false, false]])
})

Deno.test('ongeldige inhoud wordt vóór verzending afgewezen, eerstvolgende geldige opdracht kan door', async () => {
  const k = opstelling([...identiteit(), VERWACHT_UNIEK_ID], [
    { id: 'ongeldig', zpl: 'verkeerde indeling' }, { id: 'm1', zpl: etiket },
  ])
  await k.draai()
  assert.deepEqual(k.uit, [etiket])
  assert.deepEqual(k.afgerond, [['ongeldig', false, true], ['m1', true, false]])
})

Deno.test('mislukte registratie na verzenden geeft geen tweede poging en stopt nieuwe claims op dit kanaal', async () => {
  const k = opstelling([...identiteit(), VERWACHT_UNIEK_ID], [{ id: 'm1', zpl: etiket }, { id: 'm2', zpl: etiket }])
  k.opslag.afronden = async () => { throw new Error('database onbereikbaar') }
  await assert.rejects(() => k.draai())
  assert.deepEqual(k.uit, [etiket])
  assert.deepEqual(k.claims, ['m1'])
})
