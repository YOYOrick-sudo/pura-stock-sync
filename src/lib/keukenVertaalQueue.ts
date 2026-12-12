/** Bound local concurrency; waiting work has not made a server or model request yet. */
const wachtend: Array<() => void> = [];
let actief = 0;
function volgende() { while (actief < 2 && wachtend.length) { const start = wachtend.shift(); if (start) start(); } }
export function inKeukenVertaalQueue<T>(run: () => Promise<T>): Promise<T> {
 return new Promise<T>((resolve,reject)=>{
  wachtend.push(()=>{actief++;void run().then(resolve,reject).finally(()=>{actief--;volgende();});});
  volgende();
 });
}
