import { normaal } from './veiligheid.ts';
import type { TekstVeld, VertaalVeld } from './logica.ts';

type Taal = 'nl' | 'en' | 'es';
const talen: Taal[] = ['nl','en','es'];
// “Check” wordt ook midden in een Nederlandse taak gebruikt en bewijst op zichzelf geen Engels.
const keuken = {
  nl: /\b(geen|niet|toevoegen|bewaren|koelen|uur|melk|pinda|ui|controleer|bereiden|snijd?|koelkast|koeling|bijvullen|aanvullen|ontdooien|schoonmaken|evt|ivm|leidend|voorbereiden)\b/,
  en: /\b(the|do not|add|store|keep|hours|milk|peanuts|onion|prepare|wash|chop|clean|fridge|defrost)\b/,
  es: /\b(no anadir|anadir|sin|conservar|enfriar|horas|leche|cacahuetes|cebolla|preparar|comprobar|lavar|limpiar|limpia|corta|cortar|nevera|descongelar)\b/,
};
const notitie = {
  nl: /\b(het|een|je|jij|voor|met|graag|zijn|dit|deze|ook|maar|alleen|morgen|vandaag|succes)\b/,
  en: /\b(and|you|please|with|for|are|have|this|also|only|tomorrow|today|good|dont|nothing|anything)\b/,
  es: /\b(el|los|las|que|por|para|con|una|esta|hay|tambien|solo|manana|hoy|buen|buena|nada)\b/,
};

/** Eén bekend woord mag een anderstalige notitie of een andere regel niet verbergen. */
export function bronInDoeltaal(velden:TekstVeld[],taal:Taal,overdracht=false):VertaalVeld[]|null {
  for (const veld of velden) {
    const vrijeTekst = overdracht || /^(?:notitie|notes)(?:#|$)/.test(veld.key);
    for (const regel of veld.text.split('\n')) {
      const t = normaal(regel);
      if (!/[a-z]/.test(t)) continue;
      const raakt = (k:Taal) => keuken[k].test(t) || (vrijeTekst && notitie[k].test(t));
      if (talen.some(k => k !== taal && raakt(k))) return null;
      // Niet-herkende stamgegevens (bijv. merknamen) blijven standaard Nederlands.
      if ((vrijeTekst || taal !== 'nl') && !raakt(taal)) return null;
    }
  }
  return velden.map(v=>({key:v.key,bron:v.text,text:v.text,veilig:true,onzeker:[]}));
}
