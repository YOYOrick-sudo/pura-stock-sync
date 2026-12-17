import type { KeukenVertaalVeld } from '@/lib/keukenVertaalWeergave';

export type OverdrachtStatus = { soort: 'bezig' | 'fout' | 'deels' | 'bron'; aantal: number } | null;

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
