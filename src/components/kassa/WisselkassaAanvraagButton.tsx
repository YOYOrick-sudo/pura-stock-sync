import { taalTag } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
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
  useTaalVersie();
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
      toast.error(tx('Geen vestiging bekend. Probeer opnieuw in te loggen.'));
      return;
    }

    const trimmedNaam = naam.trim();
    if (trimmedNaam.length < 2) {
      toast.error(tx('Vul je naam in zodat Helga weet wie de aanvraag doet.'));
      return;
    }

    setSending(true);
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), 15000)
    );

    try {
      const aanvrager = trimmedNaam;

      const tijdstip = new Date().toLocaleString(taalTag(), {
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

      toast.success(tx('Aanvraag verstuurd.'));
      setOpen(false);
    } catch (e: any) {
      devError(e);
      if (e?.message === 'timeout') {
        toast.error(tx('Versturen duurde te lang — probeer het opnieuw.'));
      } else {
        toast.error(tx('Versturen mislukt. Probeer het opnieuw.'));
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
        <Banknote className="h-4 w-4 mr-2" />
        {tx('Nieuwe wisselkassa')}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent style={{ maxWidth: 420 }}>
          <DialogHeader>
            <DialogTitle>{tx('Nieuwe wisselkassa aanvragen')}</DialogTitle>
          </DialogHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{tx('Vestiging')}</label>
              <div
                style={{
                  width: '100%', marginTop: 4, padding: '10px 12px', minHeight: 44,
                  border: '1px solid hsl(var(--border))', borderRadius: 14,
                  background: 'hsl(var(--muted))', color: 'hsl(var(--foreground))', fontSize: 14,
                  display: 'flex', alignItems: 'center',
                }}
              >
                {displayLocation || tx('Onbekend')}
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>{tx('Jouw naam')}</label>
              <Input
                value={naam}
                onChange={e => setNaam(e.target.value)}
                placeholder={tx('Bijv. Sanne')}
                autoFocus
                style={{ marginTop: 4, borderRadius: 14, minHeight: 44 }}
              />
            </div>

            <Button
              onClick={verstuur}
              disabled={sending || naam.trim().length < 2}
              style={{ minHeight: 44 }}
            >
              {sending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {tx('Aanvraag versturen')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
