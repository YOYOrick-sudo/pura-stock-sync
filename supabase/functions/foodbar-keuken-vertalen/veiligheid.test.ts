import { describe, expect, it } from 'vitest';
import { betekenisFouten, eenheidsParen } from './veiligheid';
import { beschermTekst, herstelTekst, veiligTijdelijkHerstel } from './logica';
import { bronInDoeltaal } from './lokaleTaal';
describe('review 22d1 concrete veiligheid',()=>{
 it('vertaalt gewone ingrediënten zonder eigennaam-masker',()=>expect(beschermTekst('ui melk pinda 2 uur',['Uluwatu']).masked).toBe('ui melk pinda ⟪P0⟫ uur'));
 it.each(['2 hours','2 horas'])('behoudt betekenis van 2 uur als %s',t=>expect(eenheidsParen(t)).toEqual(eenheidsParen('2 uur')));
 it('weigert uren naar minuten',()=>expect(betekenisFouten('Koel 2 uur.','Cool 2 minutes.')).toContain('hoeveelheid/eenheid'));
 it('weigert géén pinda naar Add peanuts',()=>expect(herstelTekst('Add peanuts.','Géén pinda toevoegen.',[])).toBe(null));
 it('weigert verloren eerste ontkenning ondanks behouden tweede',()=>expect(betekenisFouten('Géén pinda toevoegen. Niet opwarmen.','Add peanuts. Do not heat.')).toContain('verbod 1'));
 it('weigert pinda verwisselen met zuivel',()=>expect(betekenisFouten('Geen pinda toevoegen.','Do not add dairy.')).toContain('pinda 1'));
 it('weigert extra allergenengarantie',()=>expect(betekenisFouten('Geen pinda toevoegen.','Do not add peanuts; allergen free.')).not.toEqual([]));
 it.each(['Do not add peanuts.','No añadir cacahuetes.'])('accepteert specifiek intact verbod %s',t=>expect(betekenisFouten('Géén pinda toevoegen.',t)).toEqual([]));
 it('herstelt numerieke token met vertaalde eenheidswoorden',()=>{const p=beschermTekst('Koel 2 uur.',[]);expect(herstelTekst(p.masked.replace('Koel','Cool').replace('uur','hours'),'Koel 2 uur.',p.tokens)).toBe('Cool 2 hours.');});
 it('Dutch bron vraagt geen runtime AI',()=>expect(bronInDoeltaal([{key:'notitie',text:'Géén pinda toevoegen. Koel 2 uur.'}],'nl')?.[0].text).toBe('Géén pinda toevoegen. Koel 2 uur.'));
 it('ES-bron krijgt wel vertaling naar NL',()=>expect(bronInDoeltaal([{key:'notitie',text:'No añadir cacahuetes. Enfriar 2 horas.'}],'nl')).toBe(null));
 it('herstelt alleen bewezen niet gestarte tijdelijke fout',()=>{expect(veiligTijdelijkHerstel('rate_limited','not_started')).toBe(true);expect(veiligTijdelijkHerstel('network_error','unknown')).toBe(false);expect(veiligTijdelijkHerstel('payment_required','not_started')).toBe(false);});
});
