/** Bound local concurrency; waiting work has not made a server or model request yet. */
const wachtend: Array<() => void> = [];
let actief = 0;
function volgende() { while (actief < 2 && wachtend.length) { const start = wachtend.shift(); if (start) start(); } }
/** voorrang: het geopende recept gaat vóór wachtende rijen uit lijsten. */
export function inKeukenVertaalQueue<T>(run: () => Promise<T>, voorrang = false): Promise<T> {
 return new Promise<T>((resolve,reject)=>{
  const start=()=>{actief++;void run().then(resolve,reject).finally(()=>{actief--;volgende();});};
  if(voorrang) wachtend.unshift(start); else wachtend.push(start);
  volgende();
 });
}
