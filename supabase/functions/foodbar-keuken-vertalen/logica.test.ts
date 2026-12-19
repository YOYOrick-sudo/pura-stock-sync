import { describe, it, expect } from 'vitest';
import { behoudDienstregels, beschermTekst, herstelTekst, vertalingSleutelInvoer } from './logica';
describe('keukenvertaling beschermt de operatie', () => {
  it('houdt ½ GN 1/4, temperatuur, hoeveelheid en tijden exact',()=>{
    const bron='• ½ GN 1/4: koel 2 kg tot 7 °C om 14:30.';const p=beschermTekst(bron,[]);
    expect(herstelTekst(p.masked.replace('koel','cool').replace('tot','to').replace('om','at'),bron,p.tokens)).toBe('• ½ GN 1/4: cool 2 kg to 7 °C at 14:30.');
  });
  it('beschermt herhaalde productnamen zonder token-corruptie',()=>{
    const bron='Uluwatu: Uluwatu 2 kg';const p=beschermTekst(bron,['Uluwatu']);
    expect(herstelTekst(p.masked,bron,p.tokens)).toBe(bron);
  });
  it('weigert gewijzigde of dubbele hoeveelheden',()=>{
    const p=beschermTekst('2 kg koel bewaren',[]);
    expect(herstelTekst('3 kg keep cold','2 kg koel bewaren',p.tokens)).toBe(null);
    expect(herstelTekst(p.masked+p.masked,'2 kg koel bewaren',p.tokens)).toBe(null);
  });
  it('weigert verloren allergenenontkenning',()=>expect(herstelTekst('Add nuts','Geen noten toevoegen',[])).toBe(null));
  it('houdt ES→NL ontkenning en bullets',()=>expect(herstelTekst('• Geen noten toevoegen.\n• Koel bewaren.','• No añadir frutos secos.\n• Conservar en frío.',[])).toBe('• Geen noten toevoegen.\n• Koel bewaren.'));
  it('weigert verdwenen opmaak',()=>expect(herstelTekst('Cool. Do not heat.','• Koelen.\n• Niet verwarmen.',[])).toBe(null));
  it('dedupliceert identieke bron/doeltaal, niet gewijzigde bron of taal',()=>{
    const v=[{key:'message',text:'Koel bewaren'}];
    expect(vertalingSleutelInvoer(v,'en')).toBe(vertalingSleutelInvoer(v,'en'));
    expect(vertalingSleutelInvoer(v,'en')).not.toBe(vertalingSleutelInvoer(v,'es'));
    expect(vertalingSleutelInvoer(v,'en')).not.toBe(vertalingSleutelInvoer([{key:'message',text:'Niet koelen'}],'en'));
  });
});

describe('ongewijzigde regels bij een herziene Engelse overdracht',()=>{
  const bron=[{key:'message#0',text:'- Gezellig de lantaarns aan'}, {key:'message#1',text:'- Controleer de planten bij tafel 3'}];
  const oud=bron.map(b=>({key:b.key,bron:b.text,text:'- Check the plants by table 3',veilig:true,onzeker:[]}));
  const nieuw=bron.map(b=>({key:b.key,bron:b.text,text:b.text,veilig:false,onzeker:['twijfel']}));
  it('hergebruikt alleen dezelfde gecontroleerde regel en laat onzekere verlichting met rust',()=>{
    const r=behoudDienstregels(bron,nieuw,oud);
    expect(r[0]).toBe(nieuw[0]);
    expect(r[1]).toBe(oud[1]);
    expect(behoudDienstregels(bron,oud,nieuw)).toEqual(oud);
  });
  it('gebruikt geen ander bericht, gewijzigde volgorde, onzekerheid of verkeerd getal',()=>{
    for(const vorig of [
      [oud[1],oud[0]], [oud[0]], [{...oud[0],bron:'Andere opdracht'},oud[1]],
      [oud[0],{...oud[1],veilig:false}], [oud[0],{...oud[1],onzeker:['check']}],
      [oud[0],{...oud[1],text:'- Check the plants by table 9'}],
    ])expect(behoudDienstregels(bron,nieuw,vorig)).toEqual(nieuw);
  });
  it('weigert ook een oudere tekst met een ontbrekende ontkenning',()=>{
    const b={key:'message',text:'Geen pinda toevoegen.'};
    const v={key:b.key,bron:b.text,text:b.text,veilig:false,onzeker:['onzeker']};
    expect(behoudDienstregels([b],[v],[{...v,veilig:true,text:'Add peanuts.',onzeker:[]}])).toEqual([v]);
  });
});
