import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Banknote } from 'lucide-react';
import { toast } from 'sonner';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { getLocationDisplayName } from '@/lib/utils';
import { devError } from '@/lib/devLog';

/**
 * Knop + popup om een nieuwe wisselkassa aan te vragen.
 * Stuurt een e-mail naar Helga en logt de aanvraag in wisselkassa_aanvragen.
 * Wordt gebruikt op het kassatelblad en in kas-controle.
 */
export function WisselkassaAanvraagButton() {
  const mt = useMidslandVertaling();

  const { userLocation } = useUserLocation();
  const displayLocation = getLocationDisplayName(userLocation);
  const [open, setOpen] = useState(false);
  const [naam, setNaam] = useState('');
  const [sending, setSending] = useState(false);

  const openDialog = () => {
    setNaam('');
    setOpen(true);
  };

  const verstuur = async () => {
    if (!userLocation) {
      toast.error(mt("Geen vestiging bekend. Probeer opnieuw in te loggen."));
      return;
    }

    const trimmedNaam = naam.trim();
    if (trimmedNaam.length < 2) {
      toast.error(mt("Vul je naam in zodat Helga weet wie de aanvraag doet."));
      return;
    }

    setSending(true);
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 15000)
    );

    try {
      const aanvrager = trimmedNaam;

      const tijdstip = new Date().toLocaleString('nl-NL', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });

      const werk = (async () => {
        const { error } = await supabase.functions.invoke('wisselkassa-aanvraag', {
          body: {
            vestiging: displayLocation || userLocation,
            aanvrager,
            tijdstip,
          },
        });
        if (error) throw error;
      })();

      await Promise.race([werk, timeout]);

      toast.success(mt("Aanvraag verstuurd."));
      setOpen(false);
    } catch (e: any) {
      devError(e);
      if (e?.message === 'timeout') {
        toast.error(mt("Versturen duurde te lang — probeer het opnieuw."));
      } else {
        toast.error(mt("Versturen mislukt. Probeer het opnieuw."));
      }
    } finally {
      setSending(false);
    }
  };


  return (
    <>
      <Button
        variant="outline"
        onClick={openDialog}
        style={{ minHeight: 44 }}
      >
        <Banknote className="h-4 w-4 mr-2" />{mt("\n        Nieuwe wisselkassa\n      ")}</Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent style={{ maxWidth: 420 }}>
          <DialogHeader>
            <DialogTitle>{mt("Nieuwe wisselkassa aanvragen")}</DialogTitle>
          </DialogHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{mt("Vestiging")}</label>
              <div
                style={{
                  width: '100%', marginTop: 4, padding: '10px 12px', minHeight: 44,
                  border: '1px solid hsl(var(--border))', borderRadius: 14,
                  background: 'hsl(var(--muted))', color: 'hsl(var(--foreground))', fontSize: 14,
                  display: 'flex', alignItems: 'center',
                }}
              >
                {displayLocation || 'Onbekend'}
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{mt("Jouw naam")}</label>
              <Input
                value={naam}
                onChange={e => setNaam(e.target.value)}
                placeholder={mt("Bijv. Sanne")}
                autoFocus
                style={{ marginTop: 4, borderRadius: 14, minHeight: 44 }}
              />
            </div>

            <Button
              onClick={verstuur}
              disabled={sending || naam.trim().length < 2}
              style={{ minHeight: 44 }}
            >
              {sending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{mt("\n              Aanvraag versturen\n            ")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
