// Vaste labels voor MEP-handelingen in de Midsland-keuken. Alleen weergave: de opgeslagen bronwaarde (bv. "Rijgen") blijft ongewijzigd.
const VAST: Record<string, { nl: string; en: string; es: string }> = {
  Bereiden: { nl: 'Bereiden', en: 'Prepare', es: 'Preparar' },
  Vacumeren: { nl: 'Vacumeren', en: 'Vacuum seal', es: 'Envasar al vacío' },
  Snijden: { nl: 'Snijden', en: 'Cut', es: 'Cortar' },
  Roosteren: { nl: 'Roosteren', en: 'Roast', es: 'Asar' },
  Aanvullen: { nl: 'Aanvullen', en: 'Top up', es: 'Reponer' },
  Ontdooien: { nl: 'Ontdooien', en: 'Defrost', es: 'Descongelar' },
  Rijgen: { nl: 'Rijgen', en: 'Thread onto skewers', es: 'Ensartar en brochetas' },
  Uithalen: { nl: 'Uithalen', en: 'Take out', es: 'Sacar' },
};

/** Vast label voor een handeling, of null als deze handeling geen vaste vertaling heeft (dan geldt de bestaande weergave). */
export function vasteHandelingLabel(naam: string | null | undefined, taal: string | undefined): string | null {
  const v = naam ? VAST[naam.trim()] : undefined;
  if (!v) return null;
  return taal === 'en' ? v.en : taal === 'es' ? v.es : v.nl;
}
