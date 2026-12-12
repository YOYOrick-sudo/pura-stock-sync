import { it, expect } from 'vitest';
import { inKeukenVertaalQueue } from './keukenVertaalQueue';
it('33 items × 3 talen voltooien met maximaal twee gelijktijdige lokale verzoeken',async()=>{
 let actief=0,max=0;
 const uit=await Promise.all(Array.from({length:99},(_,i)=>inKeukenVertaalQueue(async()=>{actief++;max=Math.max(max,actief);await new Promise(r=>setTimeout(r,1));actief--;return i;})));
 expect(uit).toHaveLength(99);expect(max).toBe(2);expect(uit[98]).toBe(98);
});
