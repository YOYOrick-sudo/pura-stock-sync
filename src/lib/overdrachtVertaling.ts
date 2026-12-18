import type { KeukenVertaalVeld } from '@/lib/keukenVertaalWeergave';

export type OverdrachtStatus = { soort: 'bezig' | 'fout' | 'deels' | 'bron'; aantal: number } | null;

/** Een leeg antwoord of een antwoord van een andere iPad-versie mag niet 30 minuten als klaar gelden. */
export function controleerOverdracht(velden: KeukenVertaalVeld[], bron: string) {
  const veld = velden.find(v => v?.key === 'message' && v.bron === bron);
  if (!veld || typeof veld.veilig !== 'boolean' || typeof veld.text !== 'string' ||
      !veld.text.trim() || !Array.isArray(veld.onzeker)) {
    throw new Error('overdracht_antwoord_ontbreekt');
  }
}

/** Alleen de bestaande serverclaim opnieuw opvragen. Geen extra poging bij een expliciete serverfout. */
export function herhaalOverdracht(poging: number, fout: Error): boolean {
  return poging === 0 && (fout.name === 'FunctionsFetchError' ||
    fout.name === 'FunctionsRelayError' || fout.message === 'overdracht_antwoord_ontbreekt');
}

/** Lokale melding bij de keukenoverdracht: laden, mislukt, deels of geheel op de oorspronkelijke tekst gebleven. */
export function overdrachtStatus({ bezig, fout, velden, bron }: { bezig: boolean; fout: boolean; velden: KeukenVertaalVeld[]; bron: string }): OverdrachtStatus {
  if (fout) return { soort: 'fout', aantal: 0 };
  if (bezig) return { soort: 'bezig', aantal: 0 };
  // Alleen een antwoord voor precies deze opgeslagen tekst telt; een ouder antwoord zegt niets.
  const veld = velden.find(f => f.key === 'message' && f.bron === bron);
  if (!veld) return null;
  if (!veld.veilig) return { soort: 'bron', aantal: 0 };
  return (veld.deels ?? 0) > 0 ? { soort: 'deels', aantal: veld.deels ?? 0 } : null;
}
