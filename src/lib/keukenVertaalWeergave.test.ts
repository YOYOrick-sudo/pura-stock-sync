import { describe, it, expect } from 'vitest';
import { keukenWeergaveTekst } from './keukenVertaalWeergave';
const velden=[{key:'message',bron:'Niet verwarmen',text:'Do not heat',veilig:true,onzeker:[]}];
describe('brongebonden keukenweergave',()=>{
  it('vertaalt de actuele opgeslagen bron',()=>expect(keukenWeergaveTekst(velden,'message','Niet verwarmen')).toBe('Do not heat'));
  it('laat laat antwoord voor gewijzigde bron niet door',()=>expect(keukenWeergaveTekst(velden,'message','Wel verwarmen')).toBe('Wel verwarmen'));
  it('toont bron bij offline/storing of ontbrekend antwoord',()=>expect(keukenWeergaveTekst([],'message','Niet verwarmen')).toBe('Niet verwarmen'));
  it('toont onveilige output nooit',()=>expect(keukenWeergaveTekst([{...velden[0],veilig:false}],'message','Niet verwarmen')).toBe('Niet verwarmen'));
});
