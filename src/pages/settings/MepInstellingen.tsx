import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronRight, Search } from 'lucide-react';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { useHalffabricaatOverzicht } from '@/hooks/useMepTaken';
import { useVestigingKoppelingen } from '@/hooks/useVestigingKoppeling';
import { VestigingToggles } from '@/components/kitchen/VestigingKoppeling';
import { OpendagenTab } from '@/pages/kitchen/MepBeheer';
import { VoorraadCheckBeheer } from '@/components/kitchen/VoorraadCheckBeheer';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useMepHandelingenBeheer } from '@/hooks/useMepPlanning';
import { toast } from 'sonner';
import { useIsMobile } from '@/hooks/use-mobile';

function HandelingenTab({ location }: { location: string }) {
  const mt = useMidslandVertaling();

  const { handelingen, loading, opslaan } = useMepHandelingenBeheer(location);
  const [nieuw, setNieuw] = useState('');

  const voegToe = async () => {
    const naam = nieuw.trim();
    if (naam.length < 2) return;
    try {
      await opslaan.mutateAsync({ naam });
      setNieuw('');
      toast.success(`${naam} toegevoegd`);
    } catch (e: any) {
      toast.error('Toevoegen mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  const wissel = async (h: { id: string; naam: string; actief: boolean }) => {
    try {
      await opslaan.mutateAsync({ id: h.id, naam: h.naam, actief: !h.actief });
    } catch (e: any) {
      toast.error('Opslaan mislukt: ' + (e?.message ?? 'onbekende fout'));
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <p className="text-sm text-muted-foreground">{mt("\n          Handelingen gelden voor élk item op de MEP-lijst: recepten én vrije items zoals lente-ui\n          of zout. Je kiest de handeling bij het toevoegen of achteraf op de taak.\n        ")}</p>
        <div className="flex gap-2">
          <Input
            value={nieuw}
            onChange={(e) => setNieuw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                voegToe();
              }
            }}
            placeholder={mt("Nieuwe handeling, bijv. Marineren")}
            className="h-11"
          />
          <Button className="h-11" onClick={voegToe} disabled={opslaan.isPending}>{mt("\n            Toevoegen\n          ")}</Button>
        </div>
      </Card>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{mt("Laden…")}</p>
      ) : (
        <Card className="divide-y divide-border/60 overflow-hidden">
          {handelingen.map((h: any) => (
            <div key={h.id} className="flex items-center gap-3 p-4 min-h-[60px]">
              <span className="flex-1 text-[15px] font-medium">{h.naam}</span>
              <Label htmlFor={`h-${h.id}`} className="text-sm text-muted-foreground">
                {h.actief ? mt("Actief") : mt("Uit")}
              </Label>
              <Switch
                id={`h-${h.id}`}
                checked={h.actief}
                onCheckedChange={() => wissel(h)}
              />
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function HalffabricatenTab() {
  const mt = useMidslandVertaling();

  const { data: methodes = [], isLoading } = useHalffabricaatOverzicht();
  const { data: koppelingen } = useVestigingKoppelingen('recept');
  const [zoek, setZoek] = useState('');

  const perRecept = useMemo(() => {
    const q = zoek.trim().toLowerCase();
    const map = new Map<string, { naam: string; categorie: string; rijen: typeof methodes }>();
    for (const m of methodes) {
      if (q && !m.recept_naam.toLowerCase().includes(q) && !m.type.toLowerCase().includes(q)) continue;
      if (!map.has(m.recept_id)) {
        map.set(m.recept_id, { naam: m.recept_naam, categorie: m.categorie, rijen: [] });
      }
      map.get(m.recept_id)!.rijen.push(m);
    }
    return [...map.entries()].sort((a, b) => a[1].naam.localeCompare(b[1].naam, 'nl'));
  }, [methodes, zoek]);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={zoek}
            onChange={(e) => setZoek(e.target.value)}
            placeholder={mt("Zoek halffabricaat of handeling")}
            className="pl-9 h-11"
          />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{mt("\n          Halffabricaten zijn bedrijfsbreed. Met de schakelaars bepaal je per keuken of ze in de\n          MEP-bibliotheek verschijnen. Handelingen zelf beheer je op het recept.\n        ")}</p>
      </Card>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{mt("Laden…")}</p>
      ) : perRecept.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">{mt("\n          Nog geen halffabricaten. Voeg een handeling toe op een recept om hem hier te zien.\n        ")}</Card>
      ) : (
        <Card className="divide-y divide-border/60 overflow-hidden">
          {perRecept.map(([receptId, r]) => (
            <div key={receptId} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={`/kitchen/recipes/${receptId}`}
                    className="inline-flex items-center gap-1 text-[15px] font-medium hover:text-primary"
                  >
                    {r.naam}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                  <p className="text-xs text-muted-foreground">{r.categorie}</p>
                </div>
                <VestigingToggles
                  soort="recept"
                  id={receptId}
                  actieve={koppelingen?.get(receptId) ?? new Set<string>()}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {r.rijen.map((m) => (
                  <Badge key={m.id} variant="secondary" className="font-normal">
                    {m.type} · 1 {m.visuele_eenheid} = {m.output_hoeveelheid} {m.output_eenheid}
                    {m.houdbaarheid ? ` · ${m.houdbaarheid} dg` : ''}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

export default function MepInstellingen() {
  const mt = useMidslandVertaling();

  const isMobile = useIsMobile();
  const { userLocation } = useUserLocation();

  return (
    <SidebarLayout>
      <div className={isMobile ? 'page-stack min-w-0 max-w-full [&_button]:min-h-11 [&_button]:min-w-11 [&_input]:min-h-11 [&_input]:min-w-0 [&_input]:text-base [&_.flex-1]:min-w-0 [&_.flex-1]:truncate [&_.justify-between]:flex-wrap [&_.justify-between]:gap-2 [&_svg]:shrink-0' : 'page-stack max-w-5xl'}>
        <p className="text-sm text-muted-foreground">{mt("\n          Halffabricaten en keukendagen voor ")}{userLocation}
        </p>

        <Tabs defaultValue="halffabricaten">
          <div className={isMobile ? 'min-w-0 max-w-full overflow-x-auto pb-1 md:mx-0 md:px-0' : '-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0'}>
          <TabsList className={isMobile ? 'h-auto min-w-max justify-start flex-nowrap [&>button]:shrink-0 [&>button]:whitespace-nowrap' : 'h-11 min-w-max justify-start'}>
            <TabsTrigger value="halffabricaten">{mt("Halffabricaten")}</TabsTrigger>
            <TabsTrigger value="handelingen">{mt("Handelingen")}</TabsTrigger>
            <TabsTrigger value="voorraadcheck">{mt("Voorraad-check")}</TabsTrigger>
            <TabsTrigger value="dagen">{mt("Openingsdagen")}</TabsTrigger>
          </TabsList>
          </div>
          <TabsContent value="halffabricaten" className="mt-4">
            <HalffabricatenTab />
          </TabsContent>
          <TabsContent value="handelingen" className="mt-4">
            <HandelingenTab location={userLocation ?? ''} />
          </TabsContent>
          <TabsContent value="voorraadcheck" className="mt-4">
            <VoorraadCheckBeheer location={userLocation ?? ''} />
          </TabsContent>
          <TabsContent value="dagen" className="mt-4">
            <OpendagenTab location={userLocation} />
          </TabsContent>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}
