import { describe, expect, it } from 'vitest';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { overgeslagenAntwoord, vertaalStaleTime, zonderAntwoord, type KeukenVertaalAntwoord } from './keukenVertaalOvergeslagen';

const klaar = () => new Promise(r => setTimeout(r, 0));

/** Speelt de hook na: taal wisselt terwijl de eerste aanvraag nog in de wachtrij staat. */
async function snelWisselen(kind: string) {
  const qc = new QueryClient();
  const verstuurd: string[] = [];
  let schermTaal = 'es';
  let laatEsLos: () => void = () => {};
  const opties = (taal: string) => ({
    queryKey: ['keuken-vertaling', kind, 'id', 'bron', taal],
    retry: false as const,
    staleTime: (q: { state: { data?: KeukenVertaalAntwoord } }) => vertaalStaleTime(q.state.data),
    queryFn: async (): Promise<KeukenVertaalAntwoord> => {
      if (taal === 'es' && verstuurd.length === 0 && schermTaal === 'es') await new Promise<void>(r => { laatEsLos = r; });
      if (schermTaal !== taal) return overgeslagenAntwoord();
      verstuurd.push(taal);
      return { fields: [{ key: 'message', bron: 'bron', text: `tekst-${taal}`, veilig: true, onzeker: [] }], pending: false };
    },
  });
  const obs = new QueryObserver<KeukenVertaalAntwoord>(qc, opties('es'));
  const stop = obs.subscribe(() => {});
  await klaar();
  schermTaal = 'en'; obs.setOptions(opties('en'));   // wissel vóórdat ES aan de beurt is
  laatEsLos(); await klaar(); await klaar();
  const naWissel = [...verstuurd];
  schermTaal = 'es'; obs.setOptions(opties('es'));   // terug naar ES
  await klaar(); await klaar();
  const eind = obs.getCurrentResult().data;
  stop();
  return { naWissel, verstuurd, eind };
}

describe('overgeslagen vertaalaanvraag', () => {
  it('overdracht: verouderde aanvraag wordt niet verstuurd en blijft niet als lege vertaling staan', async () => {
    const r = await snelWisselen('overdracht');
    expect(r.naWissel).toEqual(['en']);            // oude ES-aanvraag is nooit alsnog verstuurd
    expect(r.verstuurd).toEqual(['en', 'es']);     // terugschakelen vraagt precies één keer opnieuw
    expect(r.eind?.fields[0].text).toBe('tekst-es');
    expect(r.eind?.overgeslagen).toBeUndefined();
  });

  it.each(['taak','planning','recept','receptoptie','handeling','interne-regel','interne-aanvraag','interne-artikel'])('%s: een overgeslagen aanvraag blokkeert terugschakelen niet', async kind => {
    const r = await snelWisselen(kind);
    expect(r.naWissel).toEqual(['en']);
    expect(r.verstuurd).toEqual(['en', 'es']);
    expect(r.eind?.fields[0].text).toBe('tekst-es');
  });

  it('een geslaagd antwoord blijft 30 minuten geldig; overgeslagen telt als nog geen antwoord', () => {
    expect(vertaalStaleTime({ fields: [], pending: false })).toBe(30 * 60 * 1000);
    expect(vertaalStaleTime(overgeslagenAntwoord())).toBe(0);
    expect(zonderAntwoord(overgeslagenAntwoord())).toBe(true);
    expect(zonderAntwoord(undefined)).toBe(true);
    expect(zonderAntwoord({ fields: [], pending: false })).toBe(false);
  });
});
