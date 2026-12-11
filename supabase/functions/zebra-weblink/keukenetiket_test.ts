import { buildRecipeLabelZpl, buildStickerZpl } from '../../../src/lib/labelZpl.ts'
import { isKeukenEtiket } from './keukenetiket.ts'

Deno.test('accepteert de gewone etiketten uit de app', () => {
  for (const type of ['bereid', 'ontdooid', 'vrij', 'bain'] as const) {
    for (const naam of ['Soep', 'Crème brûlée', 'Paddenstoel – geroosterde knolselderij', 'Tahini & citroen met pompoenpitten en koriander']) {
      const zpl = buildStickerZpl({ type, naam, datum1: 'wo 09-12', datum2: 'vr 11-12' })
      if (!isKeukenEtiket(zpl)) throw new Error('Afgewezen app-etiket voor ' + type)
    }
  }
  if (!isKeukenEtiket(buildRecipeLabelZpl({ name: 'Wortelsoep' }))) throw new Error('Receptetiket afgewezen')
})

Deno.test('weigert extra etiket, beheeropdrachten, controletekens en gewijzigde lay-out', () => {
  const zpl = buildStickerZpl({ type: 'vrij', naam: 'Soep', datum1: 'wo 09-12' })
  for (const onveilig of [
    zpl + '\n' + zpl, zpl.replace('Soep', 'Soep^PQ5'), zpl.replace('Soep', 'Soep~JA'),
    zpl.replace('Soep', 'Soep\n! U1'), zpl.replace('Soep', 'Soep\u001b'),
    zpl.replace('^XZ', '^PQ2^XZ'), zpl.replace('^PW448', '^PW999'), zpl + '\n',
  ]) {
    if (isKeukenEtiket(onveilig)) throw new Error('Ongeldig etiket geaccepteerd')
  }
})
