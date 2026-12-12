import { expect,it } from 'vitest';
import { keukenChecklistTekst } from './keukenChecklist';
it('English uses stored snapshot without changing original, Dutch always original',()=>{
 const bron='Keuken afsluiten';expect(keukenChecklistTekst(bron,'en','Close kitchen')).toBe('Close kitchen');expect(keukenChecklistTekst(bron,'nl','Close kitchen')).toBe(bron);
});
it('unknown fixed Spanish content falls back to source without model request',()=>expect(keukenChecklistTekst('ONGEKENDE CHECKLISTTAK','es')).toBe('ONGEKENDE CHECKLISTTAK'));
