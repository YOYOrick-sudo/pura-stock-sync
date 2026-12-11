import { isKeukenEtiket } from './keukenetiket.ts'
import {
  gelijk, isKaleZd411, isZd411d, normMac, type RawKanaal, VERWACHT_MAC, VERWACHT_UNIEK_ID,
} from './logica.ts'

export interface KeukenOpslag {
  heeftWerk(): Promise<boolean>
  hartslag(): Promise<void>
  claim(): Promise<{ id: string; zpl: string } | null>
  afronden(id: string, verzonden: boolean, ongeldig: boolean): Promise<boolean>
}

const VRAAG_ID = '! U1 getvar "device.unique_id"\r\n'
const MAX_PER_KANAAL = 15

/** Eén geauthenticeerd raw-kanaal. Identiteit en later antwoord horen bij dezelfde socket. */
export async function verwerkKeukenKanaal(
  opslag: KeukenOpslag, kanaal: RawKanaal, isOpen: () => boolean,
): Promise<void> {
  const product = await kanaal.vraag('! U1 getvar "device.product_name"\r\n')
  if (!product || !(isKaleZd411(product) || isZd411d(product))) return
  const mac = await kanaal.vraag('! U1 getvar "internal_wired.mac_addr"\r\n')
  if (!mac || normMac(mac) !== VERWACHT_MAC) return
  const uniek = await kanaal.vraag(VRAAG_ID)
  if (!uniek || !gelijk(uniek.trim(), VERWACHT_UNIEK_ID) || !isOpen()) return

  await opslag.hartslag()
  for (let i = 0; i < MAX_PER_KANAAL && isOpen(); i++) {
    // De database claimt atomair uitsluitend Midsland en geeft diagnostiek voorrang.
    const job = await opslag.claim()
    if (!job) return
    if (!isKeukenEtiket(job.zpl)) {
      if (!await opslag.afronden(job.id, false, true)) return
      continue
    }

    let bevestigd = false
    if (isOpen()) {
      try {
        kanaal.stuur(job.zpl)
        // Een antwoord op de volgende SGD-vraag bevestigt verkeer ná het etiket op
        // ditzelfde kanaal. Het is geen sensorbevestiging van een fysiek etiket.
        const antwoord = await kanaal.vraag(VRAAG_ID)
        bevestigd = antwoord !== null && gelijk(antwoord.trim(), VERWACHT_UNIEK_ID)
      } catch {
        // Een verbroken verbinding kan midden in een verzending zijn gevallen.
      }
    }
    const afgerond = await opslag.afronden(job.id, bevestigd, false)
    if (!afgerond || !bevestigd) return
  }
}
