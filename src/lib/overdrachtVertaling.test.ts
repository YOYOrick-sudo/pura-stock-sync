import { describe, expect, it } from 'vitest';
import { overdrachtStatus } from './overdrachtVertaling';
import { keukenWeergaveTekst, type KeukenVertaalVeld } from './keukenVertaalWeergave';

const veld = (extra: Partial<KeukenVertaalVeld> = {}): KeukenVertaalVeld => ({ key: 'message', bron: 'Geen pinda toevoegen.\nKoel 2 uur.', text: 'Do not add peanuts.\nCool 2 hours.', veilig: true, onzeker: [], ...extra });

describe('status van de vertaalde keukenoverdracht', () => {
  it('fout gaat voor en laden daarna', () => {
    expect(overdrachtStatus({ bezig: true, fout: true, velden: [], bron: 'x' })).toEqual({ soort: 'fout', aantal: 0 });
    expect(overdrachtStatus({ bezig: true, fout: false, velden: [veld()], bron: veld().bron })).toEqual({ soort: 'bezig', aantal: 0 });
  });
  it('volledig vertaald geeft geen melding', () => expect(overdrachtStatus({ bezig: false, fout: false, velden: [veld()], bron: veld().bron })).toBeNull());
  it('meldt hoeveel regels op de oorspronkelijke tekst bleven', () => expect(overdrachtStatus({ bezig: false, fout: false, velden: [veld({ deels: 2 })], bron: veld().bron })).toEqual({ soort: 'deels', aantal: 2 }));
  it('meldt als er geen zekere vertaling is', () => expect(overdrachtStatus({ bezig: false, fout: false, velden: [veld({ veilig: false, text: veld().bron })], bron: veld().bron })).toEqual({ soort: 'bron', aantal: 0 }));
  it('een antwoord voor een eerdere versie telt niet en wordt nooit getoond', () => {
    const oud = veld();
    expect(overdrachtStatus({ bezig: false, fout: false, velden: [oud], bron: 'Nieuwe overdracht' })).toBeNull();
    expect(keukenWeergaveTekst([oud], 'message', 'Nieuwe overdracht')).toBe('Nieuwe overdracht');
  });
  it('een onzekere vertaling toont altijd de oorspronkelijke tekst', () => expect(keukenWeergaveTekst([veld({ veilig: false })], 'message', veld().bron)).toBe(veld().bron));
});
