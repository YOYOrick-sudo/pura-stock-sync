import { expect,it } from 'vitest';
import { keukenChecklistTekst, takenlijstTaal, vervallenSpaanseVelden } from './keukenChecklist';
it('English uses stored snapshot without changing original, Dutch always original',()=>{
 const bron='Keuken afsluiten';expect(keukenChecklistTekst(bron,'en','Close kitchen')).toBe('Close kitchen');expect(keukenChecklistTekst(bron,'nl','Close kitchen')).toBe(bron);
});
it('unknown fixed Spanish content falls back to source without model request',()=>expect(keukenChecklistTekst('ONGEKENDE CHECKLISTTAK','es')).toBe('ONGEKENDE CHECKLISTTAK'));

it.each(['nl','en','es'])('Midsland volgt %s ondanks een eerder gekozen lijsttaal', taal => {
  for (const lijst of ['nl','en'] as const) {
    expect(takenlijstTaal('Midsland',taal,lijst)).toBe(taal);
    expect(takenlijstTaal('West',taal,lijst)).toBe(lijst);
  }
});
it('toont het juiste veld bij wisselen, ook bij een ontbrekende Spaanse tekst', () => {
  const bron = 'Tafels afnemen';
  const tekst = (taal:string) => keukenChecklistTekst(bron, taal, 'Wipe the tables', 'Limpiar las mesas');
  expect(['es','en','nl','es'].map(tekst)).toEqual(['Limpiar las mesas','Wipe the tables',bron,'Limpiar las mesas']);
  expect(keukenChecklistTekst('EIGEN NOTITIE', 'es', 'Custom note', '   ')).toBe('EIGEN NOTITIE');
});
it('verouderde Spaanse tekst vervalt alleen voor het gewijzigde veld van de bediening', () => {
  const taak = {title:'Tafels', description:'Binnen'};
  const vervallen = (wijziging: Partial<typeof taak>) => vervallenSpaanseVelden('Midsland', 'voorkant', taak, wijziging);
  expect(vervallen(taak)).toEqual({});
  expect(vervallen({title:'Glazen'})).toEqual({title_es:null});
  expect(vervallen({description:'Buiten'})).toEqual({description_es:null});
  expect(vervallen({})).toEqual({});
  expect(vervallenSpaanseVelden('Midsland','keuken',taak,{title:'Anders'})).toEqual({});
  expect(vervallenSpaanseVelden('West','voorkant',taak,{title:'Anders'})).toEqual({});
});
