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
 it.each([['Vissoep','Fish soup'],['Vissoep','Sopa de pescado'],['Visburger','Fish burger'],['Pindakaas','Peanut butter'],['Pindakaas','Mantequilla de cacahuete'],['Melkchocolade','Chocolate con leche'],['Melkchocolade','Milk chocolate'],['Amandelmelk','Almond milk'],['Sesamzaad','Sesame seed'],['Sojasaus','Salsa de soja'],['Eiersalade','Egg salad'],['Notenbrood','Nut bread'],['bleekselderij','Celery'],['bleekselderij','Apio'],['Géén pinda toevoegen.','No añadas cacahuetes.'],['Niet bewaren.','No lo guardes.']])('accepteert gelijkwaardige samenstelling/vervoeging %s → %s',(bron,doel)=>expect(herstelTekst(doel,bron,[])).toBe(doel));
 it.each([['Vissoep','Soup'],['Vissoep','Sopa de marisco'],['Pindakaas','Nut butter'],['Pindakaas','Butter'],['Notenbrood','Peanut bread'],['Melkchocolade','Chocolate'],['Melkchocolade','Chocolate con leche de coco'],['Sesamzaad','Seeds'],['Sojasaus','Sauce'],['bleekselderij','Leek'],['Géén pinda toevoegen.','Añade cacahuetes.'],['Géén pinda toevoegen.','No añadas frutos secos.'],['Géén pinda toevoegen.','No añadas leche.'],['Geen noten toevoegen.','No añadas cacahuetes.'],['Géén pinda toevoegen.','No uses cacahuetes.']])('weigert weggelaten of verwisseld allergeen/verbod %s → %s (veilige bron)',(bron,doel)=>expect(herstelTekst(doel,bron,[])).toBe(null));
 it('weigert nog steeds gewijzigde hoeveelheid of eenheid',()=>{expect(herstelTekst('Fish soup 3 kg','Vissoep 2 kg',[])).toBe(null);expect(betekenisFouten('Vissoep 2 uur koelen.','Cool fish soup 2 minutes.')).toContain('hoeveelheid/eenheid');});
 const selderij='Voeg gesneden ( niet te fijn )bleekseldrij toe.';
 it.each([[selderij,'Add sliced ( not too fine ) celery.'],[selderij,'Añade apio cortado ( no demasiado fino ).'],[selderij,'Agrega apio cortado ( no demasiado fino ).'],['bleekseldrij','Celery'],['bleekselderij','Apio'],['voeg gesneden ( niet te fijn )bleekseldrij, paprika, winterwortel, kikkererwten en tomaatblokjes toe','add sliced ( not too fine ) celery, bell pepper, winter carrot, chickpeas and diced tomatoes']])('accepteert bleekselderij/bleekseldrij als selderij: %s → %s',(bron,doel)=>expect(herstelTekst(doel,bron,[])).toBe(doel));
 it.each([[selderij,'Add sliced ( not too fine ) vegetables.'],[selderij,'Add sliced ( not too fine ) leek.'],[selderij,'Añade puerro cortado ( no demasiado fino ).'],[selderij,'Add finely sliced celery.'],[selderij,'Añade apio cortado fino.'],[selderij,'Do not use sliced celery.'],['bleekseldrij','Leek'],['bleekselderij','Puerro'],['Paprika','Celery']])('weigert selderij weggelaten/vervangen of ontkenning verloren: %s → %s',(bron,doel)=>expect(herstelTekst(doel,bron,[])).toBe(null));
});
import { splitsRegels, voegRegelsSamen } from './logica';
describe('overdracht: per regel, ontkennende voornaamwoorden en taalherkenning',()=>{
 const en="Please don't cut anything besides the MEP. So only MEP and nothing extra";
 it.each([[en,'Snijd alsjeblieft niets behalve de MEP. Dus alleen MEP en niets extra'],[en,'Por favor, no cortes nada aparte de la MEP. Así que solo MEP y nada extra'],['Snijd niets extra.','Do not cut anything extra.'],['Snijd niets extra.','No cortes nada extra.'],["Also don't heat anything extra from the bain marie",'Warm ook niets extra op uit de bain-marie'],["Also don't heat anything extra from the bain marie",'Tampoco calientes nada extra del baño maría'],['Ook niets extra warm maken van de bain-marie',"Also don't heat anything extra from the bain-marie"],['Ook niets extra warm maken van de bain-marie','Tampoco calientes nada extra del baño maría'],['Maak niets extra warm.','Do not heat anything extra.'],['Niemand mag de vriezer open laten.','Nobody may leave the freezer open.'],['Geen pinda in de saus, niets met noten erbij.','No peanut in the sauce, nothing with nuts alongside.']])('accepteert gelijkwaardige ontkenning %s → %s',(bron,doel)=>expect(herstelTekst(doel,bron,[])).toBe(doel));
 it.each([[en,'Snijd alsjeblieft alles behalve de MEP. Dus alleen MEP en iets extra'],[en,'Snijd alsjeblieft niets behalve de MEP. Dus alleen MEP en iets extra'],['Snijd niets extra.','Cut something extra.'],['Snijd iets extra.','No cortes nada extra.'],["Also don't heat anything extra from the bain marie",'Verwarm ook iets extra uit de bain-marie'],["Also don't heat anything extra from the bain marie",'Bewaar ook niets extra in de bain-marie'],['Geen pinda in de saus, niets met noten erbij.','No nuts in the sauce, nothing with peanut alongside.'],['Ook niets extra warm maken van de bain-marie','Also heat something extra from the bain-marie'],['Ook niets extra warm maken van de bain-marie',"Also don't store anything extra in the bain-marie"],['Geen pinda in de saus.','Nothing in the sauce.'],['Niet opwarmen, 2 uur koelen.','No calentar, enfriar 3 horas.']])('weigert verloren of verschoven ontkenning/allergeen %s → %s',(bron,doel)=>expect(herstelTekst(doel,bron,[])).toBe(null));
 it('één onzekere regel houdt alleen die regel op de bron en bewaart lege regels',()=>{
  const bron={key:'message',text:'Hallo team!\n\nGeen pinda toevoegen.\nKoel 2 uur.'};
  const regels=splitsRegels(bron);
  expect(regels.map(r=>r.key)).toEqual(['message#0','message#2','message#3']);
  const uit=voegRegelsSamen([bron],[{key:'message#0',bron:'Hallo team!',text:'Hello team!',veilig:true,onzeker:[]},{key:'message#2',bron:'Geen pinda toevoegen.',text:'Geen pinda toevoegen.',veilig:false,onzeker:['betekenis niet bevestigd']},{key:'message#3',bron:'Koel 2 uur.',text:'Cool 2 hours.',veilig:true,onzeker:[]}])[0];
  expect(uit.text).toBe('Hello team!\n\nGeen pinda toevoegen.\nCool 2 hours.');expect(uit.deels).toBe(1);expect(uit.veilig).toBe(true);
 });
 it('vertaling van een eerdere versie wordt nooit op een gewijzigde bron gezet',()=>expect(voegRegelsSamen([{key:'message',text:'Nieuw\nbericht'}],[{key:'message#0',bron:'Oud',text:'Old',veilig:true,onzeker:[]}])[0]).toMatchObject({text:'Nieuw\nbericht',veilig:false}));
 it('Engelse overdracht zonder keukenwoord gaat bij Nederlands scherm naar vertaling',()=>expect(bronInDoeltaal([{key:'message#0',text:'Hello, please call me tomorrow'}],'nl',true)).toBe(null));
 it('Nederlandse overdracht blijft bij Nederlands scherm de bron, zonder model',()=>expect(bronInDoeltaal([{key:'message#0',text:'Hallo, bel me morgen graag even'}],'nl',true)?.[0].text).toBe('Hallo, bel me morgen graag even'));
 it('Spaanse overdracht blijft bij Spaans scherm de bron en gaat bij Engels naar vertaling',()=>{const v=[{key:'message#0',text:'Hola, llámame mañana por favor'}];expect(bronInDoeltaal(v,'es',true)?.[0].veilig).toBe(true);expect(bronInDoeltaal(v,'en',true)).toBe(null);});
 it.each(['Limpiar cocina','Wash dishes','Clean tables','Boil water'])('onbekende buitenlandse overdracht "%s" gaat bij Nederlands scherm naar de vertaalroute',t=>expect(bronInDoeltaal([{key:'message',text:t}],'nl',true)).toBe(null));
 it('overdracht zonder herkenbare taal gaat in elke schermtaal naar de vertaalroute',()=>{for(const taal of ['nl','en','es'] as const) expect(bronInDoeltaal([{key:'message',text:'Terras vegen'}],taal,true)).toBe(null);});
 it('één onbekende regel tussen Nederlandse regels stuurt de overdracht naar de vertaalroute',()=>expect(bronInDoeltaal([{key:'message#0',text:'Bel me morgen graag even'},{key:'message#1',text:'Limpiar cocina'}],'nl',true)).toBe(null));
 it('gemengde regel (Nederlands en Engels) gaat naar de vertaalroute',()=>expect(bronInDoeltaal([{key:'message',text:'Het terras is klaar, please check the fridge'}],'nl',true)).toBe(null));
 it('alle regels ondubbelzinnig Nederlands: lokaal, tekst ongewijzigd; cijferregels tellen niet mee',()=>{const v=[{key:'message#0',text:'Bel me morgen graag even'},{key:'message#1',text:'12:30'},{key:'message#2',text:'Géén pinda toevoegen voor tafel 4'}];expect(bronInDoeltaal(v,'nl',true)?.map(x=>x.text)).toEqual(v.map(x=>x.text));});
 it('ongesplitst veld met regeleinden wordt per regel beoordeeld',()=>{expect(bronInDoeltaal([{key:'message',text:'Bel me morgen graag even\nWash dishes'}],'nl',true)).toBe(null);expect(bronInDoeltaal([{key:'message',text:'Please call me tomorrow\n\nAdd the milk'}],'en',true)?.[0].veilig).toBe(true);});
 it('Spaanse MEP-notitie gaat op een NL-scherm ook naar de vertaler',()=>expect(bronInDoeltaal([{key:'notitie',text:'Limpiar cocina'}],'nl')).toBe(null));
 it('Engelse notitie bij een Nederlandse taak gaat naar de vertaler',()=>expect(bronInDoeltaal([{key:'titel',text:'Melk'},{key:'notes',text:'Hello, please call me tomorrow'}],'nl')).toBe(null));
});

describe('keukentaal en losse uitsluitingen', () => {
  it.each(['Check de voorraad', 'Check evt de koeling', 'Check morgen de MEP'])('leenwoord wordt geen Engelse regel: %s', text => {
    expect(bronInDoeltaal([{key:'message', text}], 'en', true)).toBeNull();
  });
  it('één Engels ingrediënt verbergt geen Nederlandse bereiding', () => {
    expect(bronInDoeltaal([{key:'ingredient.1',text:'Milk'}, {key:'recipe.bereiding',text:'Doe in een bak'}],'en')).toBeNull();
  });
  const bron = '3. Controleer de voorraad, geen paksoi en Chinese kool ';
  it.each(['3. Check stock, no bok choy or Chinese cabbage ', '3. Comprueba las existencias, sin pak choi ni col china '])('beide uitsluitingen blijven staan: %s', doel => {
    expect(herstelTekst(doel,bron,[])).toBe(doel);
  });
  it.each(['3. Check stock, no bok choy', '3. Check stock, bok choy and Chinese cabbage', '3. Comprueba las existencias, sin col china', '3. Check stock, do not add bok choy or Chinese cabbage'])('weigert weglating, omkering of nieuwe handeling: %s', doel=>{
    expect(herstelTekst(doel,bron,[])).toBeNull();
  });
});
