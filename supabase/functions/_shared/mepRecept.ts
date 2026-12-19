import type { Product } from './mepAdvies.ts';

// Alleen de bedoelde bereiding op de MEP tonen. Geen benaderende titelmatches of
// omzetting van stuks, bakken en recepten naar een onbevestigd aantal grammen.
export const recept:Record<Product,string>={
  "bloemkool": "220f76e8-1a53-4455-ac46-ffc606ea256a",
  "broccoli": "41436501-4cea-4c0d-b5c9-48c5aa1ccf78",
  "labneh": "29be21bb-18ff-4987-b85c-b6d1b5c006bd",
  "tahini": "8ef7da0e-0b24-4512-acd9-2a2e9f8ae43b",
  "dukkah": "d6a8dbc3-042d-4987-968c-f66662de9ed5",
  "tempeh": "f690a6c9-84c8-48b6-bd24-9f92ff766830",
  "aubergine": "251e329c-ba15-4142-92dc-989231e3b882",
  "spelt": "c1ed4657-a3fc-4743-9412-884be5afd02b",
  "pindasaus": "3b757f7b-42c5-4aeb-bf78-dd758353c8c4",
  "pitjes": "98bae0c4-9d60-4d86-8be0-e2b38e645278",
  "hummus": "84c2812f-85ad-43c7-9b3c-7f45f5418b9a"
};

// Gelijke taps op twee iPads komen bij dezelfde primaire sleutel uit.
// Alleen bestemd voor de getoonde Midsland-proef, met een gecontroleerde ISO-datum.
export function adviesTaakId(datum:string,id:Product,volgnummer=0) {
  return recept[id].slice(0,24)+(0x0a17+volgnummer).toString(16).padStart(4,'0')+datum.replace(/-/g,'');
}
export function alGepland(r:{recept_id:string|null;titel:string}, id:Product, naam:string) {
  if (r.recept_id) return r.recept_id===recept[id];
  const norm=(s:string)=>s.toLowerCase().trim().replace(/\s+/g,' ').replace(/\.$/,'');
  return norm(r.titel)===norm(naam);
}
