// De browser maakt keukenetiketten met src/lib/labelZpl.ts. Op de raw-verbinding
// accepteren we alleen deze afdrukformaten, omdat de printer ook beheeropdrachten verstaat.
const naamRegel = /^\^FO20,\d{1,3}\^A0N,(26|30|40|56|72),\1\^FB408,2,4,L\^FD([^^~]*)\^FS$/u
const ongeldigeTekst = /[\p{Cc}^~]/u

function veld(regel: string, prefix: string): boolean {
  if (!regel.startsWith(prefix) || !regel.endsWith('^FS')) return false
  return !ongeldigeTekst.test(regel.slice(prefix.length, -3))
}

function naamGeldig(regel: string): boolean {
  const naam = naamRegel.exec(regel)?.[2]
  return naam !== undefined && !ongeldigeTekst.test(naam)
}

export function isKeukenEtiket(zpl: string): boolean {
  if (typeof zpl !== 'string' || zpl.length > 16_384) return false
  const regels = zpl.split('\n')
  if (regels[0] !== '^XA' || regels[1] !== '^CI28' ||
      regels[2] !== '^PW448' || regels[3] !== '^LL256' || regels.at(-1) !== '^XZ') return false

  if (regels.length === 7) {
    return naamGeldig(regels[4]) && veld(regels[5], '^FO20,210^A0N,30,30^FDDatum: ')
  }
  if (regels.length !== 10 || regels[4] !== '^FO0,8^GB448,36,36,B,0^FS' ||
      !naamGeldig(regels[6])) return false

  const kop = /^\^FO0,14\^A0N,26,26\^FB448,1,0,C\^FR\^FD(ONTDOOID|BEREID|BAIN-MARIE)\^FS$/u.exec(regels[5])?.[1]
  if (kop === 'BAIN-MARIE') {
    return veld(regels[7], '^FO20,172^A0N,30,30^FDGeopend: ') &&
      veld(regels[8], '^FO20,208^A0N,36,36^FDT/m: ')
  }
  if (kop !== 'ONTDOOID' && kop !== 'BEREID') return false
  const datumPrefix = kop === 'ONTDOOID' ? 'Uit vriezer: ' : 'Bereid: '
  return veld(regels[7], '^FO20,178^A0N,30,30^FD' + datumPrefix) &&
    veld(regels[8], '^FO20,214^A0N,30,30^FDGebruiken t/m: ')
}
