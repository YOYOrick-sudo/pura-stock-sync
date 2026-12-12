import { describe, it, expect } from 'vitest';
import { herstelTekst } from './logica.ts';
const check=(bron:string,res:string)=>herstelTekst(res,bron,[]);
describe('beperkingen per instructie (acceptatiecorrecties)',()=>{
  it.each([
    ['Géén pinda toevoegen.', 'Add peanuts.'],
    ['Geen pinda toevoegen. Vis niet invriezen.', 'Add peanuts. Do not freeze the fish.'],
    ['Zonder melk, met kaas.', 'With milk, without cheese.'],
    ['Geen noten toevoegen.', 'Do not add dairy.'],
    ['Kan sporen van pinda bevatten.', 'Contains peanuts.'],
    ['Houd minimaal warm.', 'Keep at most warm.'],
    ['Geen pinda toevoegen.', 'Do not add nuts.'],
    ['Sin cacahuetes ni leche.', 'With peanuts and milk.'],
  ])('bron bij verloren of omgekeerde beperking: %s',(bron,res)=>expect(check(bron,res)).toBeNull());
  it.each([
    ['Geen pinda toevoegen. Vis niet invriezen.', 'Do not add peanuts. Do not freeze the fish.'],
    ['Géén pinda toevoegen.', 'No añadir cacahuetes.'],
    ['Geen pinda en geen ei.', 'Sin cacahuetes y sin huevo.'],
    ['Zonder melk, met kaas.', 'Sin leche, con queso.'],
    ['Geen noten toevoegen.', 'No añadir frutos secos.'],
    ['Kan sporen van pinda bevatten.', 'Puede contener trazas de cacahuetes.'],
    ['Voeg kokosmelk toe.', 'Add coconut milk.'],
    ['Voeg sojamelk toe.', 'Añadir leche de soja.'],
  ])('accepteert juiste vertaling: %s',(bron,res)=>expect(check(bron,res)).toBe(res));
});
