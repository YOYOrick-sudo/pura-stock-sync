import { describe, it, expect } from 'vitest';
import { kaart, lokaal, vergelijk, startRaming, metDagadvies, perHalfuur, prognose, proefActief, tijdSoort, verschuif } from '../../supabase/functions/_shared/mepAdvies';
import type { ProefStand, Historie, Verkoop } from '../../supabase/functions/_shared/mepAdvies';

const dag='2026-12-19';
const dagen=Array.from({length:14},(_,i)=>verschuif(dag,-i-1));
const item=(knop:string,aantal:number,besteld?:string)=>({product_id:knop,naam:kaart[knop]?.naam??'anders',aantal,besteld});
const bon={ophaaldag:dag,timestamp:dag+'T19:11:00+01:00',bonSleutel:'test'};
const maak=(verkoop:Verkoop[]=[],slot=39):ProefStand=>({
  dag, slot,tijd:dag+'T19:30:00+01:00',verkoop,reacties:{},adviezen:[],dagen:14,
  soort:'actueel',afgezonderd:0,correcties:0,
});
const historie:Historie[]=dagen.map(datum=>({datum,lightspeed_product_id:'4705081',productnaam:'geroosterde Bloemkool',aantal:3}));
function verbruik(v:Verkoop[]){
  return Object.fromEntries(prognose(dag,maak(v),[],dagen,[]).regels.map(r=>[r.id,r.verbruik]));
}

describe('MEP-proef Foodbar',()=>{
  it('begrensd op veertien Amsterdamse kalenderdagen en één locatie',()=>{
    expect(proefActief('Midsland',new Date('2026-12-18T22:59:59Z'))).toBe(false);
    expect(proefActief('Midsland',new Date('2026-12-18T23:00:00Z'))).toBe(true);
    expect(proefActief('Midsland',new Date('2027-01-01T22:59:59Z'))).toBe(true);
    expect(proefActief('Midsland',new Date('2027-01-01T23:00:00Z'))).toBe(false);
    expect(proefActief('West',new Date(dag))).toBe(false);
  });
  it('houdt de bestelregel aan, markeert bontijd en telt per halfuur zonder dubbelen',()=>{
    const data={...bon,items:[item('4705081',2,dag+'T16:29:59Z'),item('4705081',2,dag+'T16:30:00Z'),item('4705081',1)]};
    const s=perHalfuur([data,data],dag,dag);
    expect(s.verkoop.map(r=>[r.slot,r.aantal,r.bron])).toEqual([[34,2,'regel'],[35,2,'regel'],[38,1,'bon']]);
    expect(tijdSoort(maak(s.verkoop))).toBe('gemengd');
    expect(verbruik(s.verkoop)).toMatchObject({bloemkool:1000,tahini:350,dukkah:50});
    expect(prognose(dag,maak(s.verkoop),[],dagen,[]).regels.find(r=>r.id==='bloemkool')?.laatste).toBe(200);
  });
  it('neemt late boncorrecties op de juiste bedrijfsdag op zonder een tijd te verzinnen',()=>{
    const s=perHalfuur([{...bon,timestamp:'2026-12-21T20:45:00Z',items:[item('1059431',1)]}],dag,dag);
    expect(s.verkoop[0]).toMatchObject({slot:-1,bron:'onbekend',dag});
    expect(tijdSoort(maak(s.verkoop))).toBe('onbekend');
    expect(lokaal(new Date('2026-12-31T23:00:00Z'))).toEqual({dag:'2027-01-01',slot:0});
    expect(perHalfuur([{...bon,timestamp:'2026-12-20T00:02:00+01:00',items:[item('1059431',1)]}],dag,dag).verkoop[0].slot).toBe(0);
  });
  it('telt groot en klein voor elk halfproduct apart en telt sauzen uit verschillende gerechten samen',()=>{
    const s=perHalfuur([{...bon,items:[item('3278252',39),item('3278962',5),item('1071041',1)]}],dag,dag);
    expect(verbruik(s.verkoop)).toEqual({tempeh:3870,spelt:4800,pindasaus:3600});
  });
  it('combineert labneh en telt de burger met friet één keer',()=>{
    const s=perHalfuur([{...bon,items:[item('1059431',5),item('4705084',4),item('3278381',3),item('3370275',2)]}],dag,dag);
    expect(verbruik(s.verkoop).labneh).toBe(687.5);
  });
  it('broccoli per maat en kinderbowl, zonder gewone bitterballen',()=>{
    const s=perHalfuur([{...bon,items:[item('2766647',21),item('2766649',9),item('3278388',1),item('2756704',24)]}],dag,dag);
    expect(verbruik(s.verkoop)).toEqual({broccoli:2630});
  });
  it('zondert hergebruik, extra knoppen, onduidelijke groenten en correcties af',()=>{
    const s=perHalfuur([{...bon,items:[item('3232776',3),item('4705081',-1),item('4636989',2),
      {...item('5091613',2),naam:'Turkse Tosti'},item('4705081',.5)]}],dag,dag);
    expect(verbruik(s.verkoop)).toEqual({pitjes:24});
    expect([s.afgezonderd,s.correcties]).toEqual([2,2]);
  });
  it('rekent bij zes keer Loaded hummus met één correctie netto vijf porties',()=>{
    const vroeg={...bon,items:[item('2084809',2,dag+'T18:35:00+01:00')]};
    const laat={...bon,bonSleutel:'laat',items:[item('2084809',-1),item('2084809',4,dag+'T19:31:00+01:00')]};
    const s=perHalfuur([vroeg,laat,laat],dag,dag);
    expect(s.verkoop.map(r=>[r.slot,r.aantal])).toEqual([[37,2],[39,3]]);
    expect(verbruik(s.verkoop)).toEqual({hummus:500});
    expect(s.correcties).toBe(1);
  });
  it('verrekent een losse retourbon alleen met het juiste product op die werkdag',()=>{
    const retour={...bon,bonSleutel:'terug',items:[item('4705081',-1)]};
    const gisteren={...retour,ophaaldag:dagen[0],items:[item('2084809',-1)]};
    const verkoop={...bon,items:[item('4705081',2),item('2084809',1)]};
    const s=perHalfuur([retour,gisteren,verkoop],dagen[0],dag);
    expect(verbruik(s.verkoop)).toMatchObject({bloemkool:200,hummus:100});
    expect(s.verkoop.every(r=>r.aantal>0 && r.dag===dag)).toBe(true);
  });
  it('behoudt het nettototaal zonder bij twijfel een halfuur te kiezen',()=>{
    const a={...bon,items:[item('4705081',2,dag+'T18:22:00+01:00')]};
    const b={...bon,bonSleutel:'b',items:[item('4705081',3,dag+'T18:35:00+01:00')]};
    const c={...bon,bonSleutel:'c',items:[item('4705081',-2)]};
    const s=perHalfuur([a,b,c],dag,dag);
    expect(s.verkoop).toEqual([{dag,slot:-1,bron:'onbekend',aantal:3,knop:'4705081'}]);
    expect(verbruik(s.verkoop)).toMatchObject({bloemkool:600});
  });
  it('gebruikt geen dagen zonder verkoop als nulmetingen en telt vandaag niet als historie',()=>{
    const r=prognose(dag,maak([],18),[...historie,{...historie[0],datum:dag,aantal:100}],[...dagen,dag],[]);
    expect(r.regels.find(x=>x.id==='bloemkool')?.verwacht).toBe(600);
    expect(prognose(dag,maak([],46),historie,dagen,[]).regels).toHaveLength(0);
  });
  it('past alleen de rest van de service aan op het actuele tempo en het tijdprofiel',()=>{
    const s=perHalfuur([{...bon,items:[item('4705081',6)]}],dag,dag);
    const verwacht=(stand:ProefStand,profiel:Verkoop[]=[],doel=dag)=>prognose(doel,stand,historie,dagen,profiel).regels.find(r=>r.id==='bloemkool')?.verwacht;
    expect(verwacht(maak(s.verkoop))).toBeGreaterThan(verwacht(maak())!);
    expect(verwacht(maak(),[{...s.verkoop[0],slot:41,dag:dagen[0]}])).toBeGreaterThan(verwacht(maak())!);
    expect(verwacht(maak(s.verkoop),[],'2026-12-20')).toBe(600);
  });
});
describe('Dagelijkse vergelijking Midsland',()=>{
  it('laat alleen zeven overeenkomende extra kassa-id’s toe, telt een dubbele bon één keer en markeert porties',()=>{
    const extra={'4636989':'4705081','4705311':'4705084','4864452':'2084809','4636996':'1071041',
      '4636949':'3278252','4636956':'3278962','5448903':'3278352'};
    for (const [k,v] of Object.entries(extra)) {
      const nieuw={...bon,items:[{...item(v,1),product_id:k,naam:kaart[v].naam.toLowerCase()}]};
      const s=perHalfuur([nieuw,nieuw],dag,dag);
      expect(s.verkoop).toHaveLength(1);
      expect(s.verkoop[0].knop).toBe(k);
      expect(verbruik(s.verkoop)).toEqual(kaart[v].porties);
      expect(prognose(dag,maak(s.verkoop),[],dagen,[]).regels.every(r=>r.schatting)).toBe(true);
      expect(perHalfuur([{...nieuw,items:[item(k,1)]}],dag,dag).verkoop).toHaveLength(0);
    }
    const hist=historie.map(r=>({...r,lightspeed_product_id:'4636989'}));
    expect(prognose(dag,maak([],0),hist,dagen,[]).regels[0]).toMatchObject({verwacht:600,schatting:true});
    const regels=prognose(dag,maak([],0),[...hist,...historie],dagen,[]).regels;
    expect(regels[0].verwacht).toBe(1200);
  });
  it('bevriest twee ramingen, houdt nulverkoop zichtbaar en leert alleen van afgeronde open dagen',()=>{
    const hist=historie.map((r,i)=>({...r,aantal:i<4?2:6}));
    const geen=vergelijk([],[],[],dag);
    const r=startRaming(maak(),hist,dagen,geen);
    expect(r.acht.bloemkool).toBeGreaterThan(r.vier.bloemkool);
    expect(r.advies.bloemkool).toBe(r.acht.bloemkool);
    expect(metDagadvies({datum:dag,regels:[]},r).regels[0]).toMatchObject({verwacht:0,dagadvies:r.advies.bloemkool});
    const open=Array.from({length:6},(_,i)=>verschuif(dag,i));
    const ankers=open.map(d=>({...maak(),dag:d,anker:true,dagstaat:r,reacties:{
      [d+'/tahini']:{keuze:'weinig' as const,tijd:d+'T20:30:00Z'},
      [d+'/bloemkool']:{keuze:'veel' as const,tijd:d+'T20:30:00Z'},
    }}));
    const echt=open.map(datum=>({...hist[0],datum}));
    const les=vergelijk([...ankers,...ankers],echt,open.slice(0,5),open[5]);
    expect(les.dagen).toBe(5);
    expect(les.fout.bloemkool.vier).toBeLessThan(les.fout.bloemkool.acht);
    expect(les.stemmen['4705081/tahini']).toEqual({aantal:5,saldo:5});
    expect(les.stemmen['4705081/bloemkool']).toBeUndefined();
    const twee=vergelijk(ankers,echt,open,open[2]);
    expect(startRaming(maak(),hist,dagen,twee)).toEqual(r);
    const geleerd=startRaming(maak(),hist,dagen,les);
    expect(geleerd.advies.bloemkool).toBeLessThan(r.acht.bloemkool);
    expect(geleerd.advies.bloemkool).toBeGreaterThan(r.vier.bloemkool);
    expect(geleerd.advies.tahini).toBeCloseTo(geleerd.advies.bloemkool*.35*1.1,-1);
    expect(geleerd.acht).toEqual(r.acht);
    expect(geleerd.vier).toEqual(r.vier);
    expect(kaart['4705081'].porties.tahini).toBe(70);
  });
});
