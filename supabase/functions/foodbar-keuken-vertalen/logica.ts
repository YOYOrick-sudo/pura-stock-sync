export const PROMPT_VERSIE = 'keuken-v2';
export type TekstVeld = { key: string; text: string };
export type VertaalVeld = { key: string; text: string; onzeker: string[]; veilig: boolean; bron: string };
export function beschermTekst(text: string, namen: string[]) {
  const tokens: string[] = [];
  const zet = (waarde: string) => { const id = tokens.length; tokens.push(waarde); return `⟪P${id}⟫`; };
  let masked = text;
  for (const naam of [...new Set(namen)].filter(Boolean).sort((a,b) => b.length-a.length)) {
    masked = masked.replace(new RegExp(naam.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), () => zet(naam));
  }
  masked = masked.replace(/⟪P\d+⟫|\d+(?:[.,:/]\d+)*(?:\s*(?:°\s?[CF]|kg|gram|g|ml|cl|l|liter|min(?:uten)?|uur|u|GN\s*\d\/\d))?|[½¼¾]/g, waarde => waarde.startsWith('⟪') ? waarde : zet(waarde));
  return { masked, tokens };
}
export function herstelTekst(text: string, bron: string, tokens: string[]): string | null {
  // Exact token multiplicity: no guessed quantities or lost product names.
  for (let i=0;i<tokens.length;i++) {
    if (text.split(`⟪P${i}⟫`).length !== 2) return null;
  }
  let out = text.replace(/⟪P(\d+)⟫/g, (_, n: string) => tokens[Number(n)] ?? '⟪ongeldig⟫');
  if (out.includes('⟪')) return null;
  const getallen = (t: string) => t.match(/\d+(?:[.,:/]\d+)*|[½¼¾]/g) ?? [];
  if (JSON.stringify(getallen(out)) !== JSON.stringify(getallen(bron))) return null;
  const opmaak = (t: string) => t.split('\n').map(l => l.match(/^(\s*(?:[-*•]\s*)?)/)?.[0] ?? '');
  if (JSON.stringify(opmaak(out)) !== JSON.stringify(opmaak(bron))) return null;
  const negatie = /\b(geen|niet|zonder|nooit|no|sin|nunca|not|without|never|non)\b/i;
  if (negatie.test(bron) && !negatie.test(out)) return null;
  return out;
}
export function vertalingSleutelInvoer(velden: TekstVeld[], taal: string) {
  return JSON.stringify({ locatie:'Midsland', afdeling:'keuken', versie:PROMPT_VERSIE, taal, velden });
}
