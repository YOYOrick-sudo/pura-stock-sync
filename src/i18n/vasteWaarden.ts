import { tx } from './tx';

/**
 * Vaste Nederlandse waarden die als data door de app gaan (vergelijkingen, opslag) en pas bij
 * weergave via tx(waarde) vertaald worden. Deze lijst zorgt dat ze in de vertaalbestanden staan.
 */
export const vasteWeergaveWaarden = () => [
  tx('Leverancier onbekend'), tx('Bediening'), tx('Keuken'), tx('Taken keuken'), tx('Taken Bediening'), tx('Afwas'), tx('Manager'), tx('Allround'),
  tx('Vandaag'), tx('Morgen'), tx('Deze week'), tx('Vorige week'), tx('Deze maand'),
];
