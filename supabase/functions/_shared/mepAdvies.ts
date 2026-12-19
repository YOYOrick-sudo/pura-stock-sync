// Midsland, winterkaart. Alle porties zijn voor het bereide product.
// Beperk expliciet tot de proefperiode. Gebruik nooit prijzen of een heel recept per verkoop.
export const START = '2026-12-19';
export const EINDE = '2027-01-02'; // exclusief, Europe/Amsterdam
export const LOCATIE = 'Midsland';
export const producten = {
  bloemkool:'g', aubergine:'g', broccoli:'g', tempeh:'g', spelt:'g',
  tahini:'ml', labneh:'ml', pindasaus:'g', hummus:'g', dukkah:'g', pitjes:'g',
} as const;
export type Product = keyof typeof producten;
type Porties = Partial<Record<Product, number>>;
type Gerecht = { naam: string; van: number; tot: number; porties: Porties; geschat?: Product[] };
const diner = (naam:string, porties:Porties, geschat?:Product[]):Gerecht => ({naam,van:16,tot:22,porties,geschat});
const dag = (naam:string, porties:Porties, geschat?:Product[]):Gerecht => ({naam,van:10,tot:16,porties,geschat});
const burger = (naam:string):Gerecht => ({naam,van:11,tot:22,porties:{labneh:7.5}});
export const kaart:Record<string,Gerecht> = {
  // G28 noemt H57. De huidige dressing H293 en de dukkah zijn proefwaarden.
  '4705081': diner('geroosterde Bloemkool',{bloemkool:200, tahini:70, dukkah:10},['tahini','dukkah']),
  // G1092 noemt harissa-hummus. Niet zonder bevestiging bij gewone hummus tellen.
  '1059431': diner('geroosterde Aubergine',{aubergine:200,labneh:50,dukkah:10,pitjes:30}),
  '4705084': diner('Loaded Labneh',{labneh:100,pitjes:20},['labneh','pitjes']),
  '2084809': diner('Loaded hummus',{hummus:100},['hummus']),
  '1071041': diner('Saté Spicy Tahoe',{pindasaus:80},['pindasaus']),
  // G1083 noemt rauwe broccoli zonder maat. Proef met bereide groente zoals in G1129/G1128.
  '2766647': diner('Duck Dive - KLEIN',{broccoli:80},['broccoli']),
  '2766649': diner('Duck Dive - GROOT',{broccoli:100},['broccoli']),
  '3278388': diner('Kids Bitterbal Bowl',{broccoli:50},['broccoli']),
  '3278252': diner('Uluwatu - KLEIN',{tempeh:80,spelt:100,pindasaus:80}),
  '3278962': diner('Uluwatu - GROOT',{tempeh:150,spelt:180,pindasaus:80},['tempeh','spelt','pindasaus']),
  '3278381': burger('Lamsburger'),
  '3370275': burger('Lamsburger + ZA friet'),
  '5091613': dag('Turkse pita',{labneh:30},['labneh']),
  // Geen losse geroosterde groenten in het totaal totdat de taco is gecontroleerd.
  '3232776': dag('Libanese Taco',{pitjes:8},['pitjes']),
  '3278352': dag('Banana pancakes',{pitjes:8},['pitjes']),
};
const alternatieven = new Set(['4636989','4705311','4864452','4636996','4636949','4636956','5448903']);
const ids = Object.keys(producten) as Product[];
const normaliseer = (s:string) => s.trim().replace(/\s+/g,' ').toLowerCase();
const isGerecht = (id:string,naam:string) => Object.prototype.hasOwnProperty.call(kaart,id) && normaliseer(naam)===normaliseer(kaart[id].naam);
const klok = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function lokaal(d:Date) {
  const waarde=klok.format(d);
  const dag=waarde.slice(0,10);
  const slot=Number(waarde.slice(-5,-3))*2+Math.floor(Number(waarde.slice(-2))/30);
  return {dag,slot};
}
export function proefActief(loc:string, nu:Date) {
  if (loc!==LOCATIE) return false;
  const {dag}=lokaal(nu);
  return dag>=START && dag<EINDE;
}
export function verschuif(dag:string, delta:number) {
  return new Date(Date.parse(dag+'T12:00:00Z')+delta*86400000).toISOString().slice(0,10);
}
const weekdag = (d:string) => new Date(d+'T12:00:00Z').getUTCDay();
export type Regel = {product_id:string;naam:string;aantal:number;besteld?:string};
type Bon = {ophaaldag?:string; timestamp:string; creatie_ts?:string|null; items?:Regel[]; bonSleutel?:string};
export type Verkoop = {dag:string; slot:number; knop:string; aantal:number; bron:'regel'|'bon'|'onbekend'};
export type Historie = {datum:string; lightspeed_product_id:string; productnaam:string; aantal:number};
export type Keuze = 'weinig'|'goed'|'veel';
export type RegelAdvies = {
  id:Product; eenheid:'g'|'ml'; verbruik:number; laatste:number; verwacht:number; schatting:boolean;
};
export type Blok = {datum:string; regels:RegelAdvies[]};
export type ProefStand = {
  dag:string; slot:number; tijd:string; soort:'actueel'|'historie'; verkoop:Verkoop[];
  afgezonderd:number; correcties:number; adviezen:Blok[]; dagen:number;
  reacties:Record<string,{keuze:Keuze; tijd:string}>;
};

// Behoud de volledige bedrijfsdag die Lightspeed aanlevert. Een bon die later
// bijgewerkt is, mag de eerdere verkoop niet naar een andere dag verplaatsen.
function plaats(iso:string|undefined|null, dag:string) {
  if (!iso || !Number.isFinite(Date.parse(iso))) return null;
  const t=lokaal(new Date(iso));
  const werkdag=t.slot<12 ? verschuif(t.dag,-1) : t.dag;
  return werkdag===dag ? t.slot : null;
}
export function perHalfuur(bonnen:Bon[], vanaf:string, tot:string) {
  const groepen = new Map<string,Verkoop>();
  const gezien = new Set<string>();
  const regels: Array<Verkoop & {bon:number}> = [];
  let afgezonderd=0, correcties=0;
  for (const [nr,bon] of bonnen.entries()) {
    const dag=bon.ophaaldag;
    if (!dag || dag<vanaf || dag>tot) continue;
    if (bon.bonSleutel) {
      const key=dag+'/'+bon.bonSleutel;
      if (gezien.has(key)) continue;
      gezien.add(key);
    }
    for (const r of bon.items??[]) {
      const knop=r.product_id;
      if (!isGerecht(knop,r.naam)) {
        if (alternatieven.has(knop) || Object.prototype.hasOwnProperty.call(kaart,knop)) afgezonderd++;
        continue;
      }
      if (!Number.isSafeInteger(r.aantal)) {correcties++;continue;}
      if (!r.aantal) continue;
      const regel=plaats(r.besteld,dag);
      const tijd=regel ?? plaats(bon.timestamp,dag) ?? plaats(bon.creatie_ts,dag);
      const bron=regel!==null?'regel':tijd!==null?'bon':'onbekend';
      const slot=tijd??-1;
      regels.push({dag,slot,knop,bron,aantal:r.aantal,bon:nr});
    }
  }
  // Een negatieve regel is een correctie, geen extra portie. Eerst binnen
  // dezelfde bon, dan pas over bonnen heen voor hetzelfde gerecht en dezelfde
  // werkdag. Bij meerdere mogelijke tijdvakken blijft alleen het dagtotaal zeker.
  const minregels=regels.filter(r=>r.aantal<0);
  correcties+=minregels.length;
  for (const zelfdeBon of [true,false]) {
    for (const min of minregels) {
      if (!min.aantal) continue;
      const groep=regels.filter(r=>r.aantal>0 && r.dag===min.dag && r.knop===min.knop &&
        (!zelfdeBon || r.bon===min.bon));
      for (const r of groep) {
        if (r.slot!==min.slot || min.slot<0) continue;
        const n=Math.min(r.aantal,-min.aantal);
        r.aantal-=n;
        min.aantal+=n;
        if (!min.aantal) break;
      }
      if (!min.aantal) continue;
      const over=groep.filter(r=>r.aantal>0);
      const onzeker=new Set(over.map(r=>r.slot)).size>1;
      for (const r of over) {
        const n=Math.min(r.aantal,-min.aantal);
        r.aantal-=n;
        min.aantal+=n;
        if (onzeker) {r.slot=-1;r.bron='onbekend';}
      }
    }
  }
  for (const {dag,slot,knop,bron,aantal} of regels) {
    if (aantal<=0) continue;
    const k=[dag,slot,knop,bron].join('/');
    const v:Verkoop=groepen.get(k)??{dag,slot,knop,bron,aantal:0};
    v.aantal+=aantal;
    groepen.set(k,v);
  }
  return {verkoop:[...groepen.values()],afgezonderd,correcties};
}

// Laatste acht verkoopdagen (2/3) en laatste vier gelijke weekdagen (1/3).
// Ook nul verkopen op een OPEN dag tellen mee. Gesloten dagen leveren geen nulmeting op.
export function prognose(doel:string, stand:ProefStand, historie:Historie[], openDagen:string[], profiel:Verkoop[]):Blok {
  const vandaag=doel===stand.dag;
  const dagen=[...new Set(openDagen.filter(d=>d<stand.dag))].sort().reverse();
  const recent=dagen.slice(0,8), gelijk=dagen.filter(d=>weekdag(d)===weekdag(doel)).slice(0,4);
  const huidige=stand.verkoop.filter(v=>v.dag===stand.dag);
  const geteld:Record<string,number>={};
  const afgelopen:Record<string,number>={};
  for (const v of huidige) {
    geteld[v.knop]=(geteld[v.knop]??0)+v.aantal;
    if (stand.slot>0 && v.slot===stand.slot-1) afgelopen[v.knop]=(afgelopen[v.knop]??0)+v.aantal;
  }
  const basis:Record<string,number>={}, rest:Record<string,number>={};
  for (const [knop,g] of Object.entries(kaart)) {
    const reeks=historie.filter(h=>h.lightspeed_product_id===knop && isGerecht(knop,h.productnaam)
      && +h.aantal>0 && Number.isSafeInteger(+h.aantal));
    const gem=(set:string[])=>reeks.reduce((n,h)=>n+(set.includes(h.datum)?+h.aantal:0),0)/Math.max(set.length,1);
    basis[knop]=gelijk.length>=2 ? (2*gem(recent)+gem(gelijk))/3 : gem(recent);
    // Vier denkbeeldige verkopen verdeeld over de service dempen kleine steekproeven.
    // Laatste volledige momentopname per historische dag. Nooit meerdere peilingen optellen.
    const curve=Math.min(1,Math.max(0,(g.tot*2-stand.slot)/((g.tot-g.van)*2)));
    const eerder=profiel.filter(v=>v.knop===knop && v.slot>=12 && v.dag<stand.dag && dagen.includes(v.dag));
    const alle=eerder.reduce((s,v)=>s+v.aantal,0);
    const later=eerder.reduce((s,v)=>s+(v.slot>=stand.slot?v.aantal:0),0);
    rest[knop]=!vandaag ? 1 : stand.slot>=46 ? 0 : (4*curve+later)/(4+alle);
  }
  // Beperkte bijstelling op basis van het actuele tempo op dezelfde kaart.
  // Een drukke lunch is op zichzelf geen reden om meer voor het diner te maken.
  function tempo(g:Gerecht) {
    if (!vandaag || stand.slot<g.van*2) return 1;
    const groep=Object.keys(kaart).filter(k=>kaart[k].van===g.van);
    const verkocht=groep.reduce((n,k)=>n+(geteld[k]??0),0);
    const normaal=groep.reduce((n,k)=>n+basis[k]*(1-rest[k]),0);
    return Math.max(.65,Math.min(1.5,(verkocht+5)/(normaal+5)));
  }
  const regels=ids.map(id=>{
    let verbruik=0, laatste=0, verwacht=0, schatting=false;
    for (const [knop,g] of Object.entries(kaart)) {
      const portie=g.porties[id];
      if (!portie) continue;
      const nodig=basis[knop]*rest[knop]*tempo(g);
      verwacht+=portie*nodig;
      if (vandaag) {
        verbruik+=portie*(geteld[knop]??0);
        laatste+=portie*(afgelopen[knop]??0);
      }
      if ((nodig || (vandaag && geteld[knop])) && g.geschat?.includes(id)) schatting=true;
    }
    // Rond pas de som af. Kleine garneringen blijven in grammen zichtbaar.
    const stap=verwacht>=100?10:verwacht>=10?5:1;
    return {id,eenheid:producten[id],verbruik,laatste,verwacht:Math.round(verwacht/stap)*stap,schatting};
  }).filter(r=>r.verwacht>0 || r.verbruik>0).sort((a,b)=>b.verwacht-a.verwacht);
  return {datum:doel,regels};
}

export function tijdSoort(stand:ProefStand) {
  const nu=stand.verkoop.filter(r=>r.dag===stand.dag);
  if (!nu.length) return 'geen';
  if (nu.some(r=>r.bron==='onbekend')) return 'onbekend';
  if (nu.every(r=>r.bron==='regel')) return 'regel';
  return nu.some(r=>r.bron==='regel')?'gemengd':'bon';
}
