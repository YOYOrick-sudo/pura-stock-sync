import { tx, useTaalVersie } from '@/i18n/tx';
import { useState } from 'react';
import { Calculator, Check, CheckCircle, ChevronDown, ImageIcon, Info, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { KaartKop, LaadRijen, LijstKaart, TikIcoon } from '@/components/pura';
import { EmptyState } from '@/components/pura/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { KeukenStandRegel, KeukenTelpoolRegel } from '@/hooks/useOntvangstV2';
import { formatTelHoeveelheid, kortDatum, splitsTelpool, telEenheidKort, telInvoer, type TelInfo } from '@/lib/ontvangstV2';

type Rij = KeukenStandRegel & { pool?: KeukenTelpoolRegel };

type Props = {
  regels: KeukenStandRegel[];
  pool?: KeukenTelpoolRegel[];
  telinfo?: Record<string, TelInfo>;
  laden: boolean;
  onOpslaan: (telartikelId: string, aantal: number) => Promise<unknown>;
  bezig: boolean;
};

export function KeukenTelblok({ regels, pool, telinfo, laden, onOpslaan, bezig }: Props) {
  useTaalVersie();
  const [invoer, setInvoer] = useState<Record<string, string>>({});
  const { vandaag, overig } = splitsTelpool(regels, pool);
  const dicht = !!pool?.length && vandaag.length === 0 && overig.every((r) => r.pool?.reden === 'vestiging dicht: schuift door');

  async function opslaan(r: KeukenStandRegel) {
    const aantal = telInvoer(invoer[r.telartikel_id] ?? '');
    if (aantal === null || bezig) return;
    try {
      await onOpslaan(r.telartikel_id, aantal);
      const info = telinfo?.[r.telartikel_id] ?? { tel_label: null, tel_factor: 1, basis_eenheid: r.basis_eenheid };
      toast.success(tx('{{v0}}: {{v1}} geteld', { v0: r.naam, v1: formatTelHoeveelheid(aantal * (info.tel_factor ?? 1), info) ?? aantal }));
      setInvoer((vorig) => ({ ...vorig, [r.telartikel_id]: '' }));
    } catch (fout) {
      const bericht = fout instanceof Error ? fout.message : String(fout);
      toast.error('Niet opgeslagen: ' + bericht);
    }
  }

  const rij = (r: Rij) => {
    const info = telinfo?.[r.telartikel_id] ?? { tel_label: null, tel_factor: 1, basis_eenheid: r.basis_eenheid };
    const kort = telEenheidKort(info.tel_label) ?? r.basis_eenheid;
    return <div key={r.telartikel_id} className="flex min-w-0 flex-wrap items-center gap-2 px-4 py-2 lg:px-6">
    <div className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-3">
      <p className="min-w-0 flex-1 basis-32 line-clamp-2 break-words text-sm font-medium">{r.naam}</p>
      <div className="flex max-w-full flex-wrap items-center gap-3">
      {r.pool?.geteld_vandaag && <Popover>
        <PopoverTrigger asChild>
          <TikIcoon aria-label={tx('geteld vandaag')} className="text-muted-foreground"><CheckCircle /></TikIcoon>
        </PopoverTrigger>
        <PopoverContent className="text-sm">{tx('Vandaag geteld')}</PopoverContent>
      </Popover>}
      {r.pool?.controle && <Popover>
        <PopoverTrigger asChild>
          <TikIcoon className="text-warning" aria-label={tx('Controletelling {{v0}}', { v0: r.naam })}><RefreshCw /></TikIcoon>
        </PopoverTrigger>
        <PopoverContent className="text-sm">{tx('Controletelling: de vorige telling week sterk af van het verwachte verbruik.')}</PopoverContent>
      </Popover>}
      {info.tel_hint && <Popover>
        <PopoverTrigger asChild>
          <TikIcoon aria-label={tx('Hint {{v0}}', { v0: r.naam })} className="w-auto max-w-24">
            <Badge variant="secondary" className="max-w-24 whitespace-nowrap px-1"><span className="truncate">{info.tel_hint}</span></Badge>
          </TikIcoon>
        </PopoverTrigger>
        <PopoverContent className="text-sm">{info.tel_hint}</PopoverContent>
      </Popover>}
      {info.tel_afbeelding && (
        <Dialog>
          <DialogTrigger asChild>
            <TikIcoon className="text-muted-foreground" aria-label={tx('Plaatje {{v0}}', { v0: r.naam })}><ImageIcon /></TikIcoon>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogTitle className="sr-only">{r.naam}</DialogTitle>
            <img src={info.tel_afbeelding} alt={r.naam} className="h-auto w-full" />
          </DialogContent>
        </Dialog>
      )}
      <Popover>
        <PopoverTrigger asChild>
          <TikIcoon className="text-muted-foreground" aria-label={tx('Info {{v0}}', { v0: r.naam })}><Info /></TikIcoon>
        </PopoverTrigger>
        <PopoverContent className="space-y-1 text-sm">
          <p className="font-medium">{r.naam}</p>
          <p>{r.laatste_telling ? tx('laatst geteld {{v0}}', { v0: kortDatum(r.laatste_telling) }) : tx('nog niet geteld')}</p>
          {r.pool?.reden && <p>{r.pool.reden}</p>}
          <p>{tx('tel in: {{v0}}', { v0: r.pool?.tel_label ?? info.tel_label ?? kort ?? 'onbekend' })}</p>
          <p>{tx('Verwachte stand: {{v0}}', { v0: formatTelHoeveelheid(r.stand, info) ?? 'onbekend' })}</p>
          {info.tel_hint && <p>{info.tel_hint}</p>}
        </PopoverContent>
      </Popover>
      </div>
    </div>
    <div className="ml-auto flex shrink-0 items-center gap-3">
        <label htmlFor={`keuken-telling-${r.telartikel_id}`} className="sr-only">{tx('Aantal')}</label>
        <Input id={`keuken-telling-${r.telartikel_id}`} inputMode="decimal" min={0} aria-label={tx('Aantal {{v0}} in {{v1}}', { v0: r.naam, v1: kort ?? '' })} placeholder={tx('Aantal')} value={invoer[r.telartikel_id] ?? ''} disabled={bezig}
          onChange={(e) => setInvoer((vorig) => ({ ...vorig, [r.telartikel_id]: e.target.value }))}
          className="h-11 w-20 shrink-0 px-2 text-base tabular-nums sm:w-24" />
        <span className="shrink-0 whitespace-nowrap text-sm text-muted-foreground">{kort}</span>
        <Button type="button" variant="outline" size="touch-icon" className="shrink-0" aria-label={tx('Opslaan {{v0}}', { v0: r.naam })} disabled={bezig || telInvoer(invoer[r.telartikel_id] ?? '') === null} onClick={() => opslaan(r)}><Check /></Button>
    </div>
  </div>;
  };

  return <LijstKaart kop={<KaartKop titel={dicht ? tx('Vanavond dicht') : tx('Vanavond tellen')} icoon={Calculator} teller={dicht ? undefined : vandaag.length} rechts={dicht ? <Popover>
    <PopoverTrigger asChild><TikIcoon className="text-muted-foreground" aria-label={tx('Info vanavond dicht')}><Info /></TikIcoon></PopoverTrigger>
    <PopoverContent className="text-sm">{tx('Niemand tellen. Wat aan de beurt was schuift door naar de volgende open avond.')}</PopoverContent>
  </Popover> : undefined} />}>
    {laden ? <LaadRijen /> : !regels.length ? <EmptyState icon={Calculator} title={tx('Nog geen telartikelen')} description="" className="border-0 shadow-none" /> : <>
      <div className="divide-y divide-border">{vandaag.map(rij)}</div>
      {overig.length > 0 && <Collapsible className="border-t border-border">
        <CollapsibleTrigger asChild>
          <Button type="button" variant="ghost" size="touch" className="flex w-full items-center justify-between px-4 lg:px-6">
            <span className="truncate whitespace-nowrap">{tx('Ook iets anders tellen ({{v0}})', { v0: overig.length })}</span>
            <ChevronDown className="size-4 text-muted-foreground" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="divide-y divide-border">{overig.map(rij)}</div>
        </CollapsibleContent>
      </Collapsible>}
    </>}
  </LijstKaart>;
}
