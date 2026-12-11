import { memo, useEffect, useRef, useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { useFoodbarTekst } from '@/hooks/useFoodbarTekst';

interface AdminPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  password?: string;
}

function AdminPasswordDialogBase({ open, onOpenChange, onSuccess, password = '0000' }: AdminPasswordDialogProps) {
  const [value, setValue] = useState('');
  const { userLocation } = useUserLocation();
  const { tf } = useFoodbarTekst(userLocation);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setValue('');
      return;
    }
    // Defer focus tot na opening-animatie zodat opening soepel blijft
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    return () => clearTimeout(t);
  }, [open]);

  const submit = useCallback(() => {
    if (value === password) {
      onOpenChange(false);
      setValue('');
      onSuccess();
      toast.success(tf('Admin panel geopend'));
    } else {
      toast.error(tf('Onjuist wachtwoord'));
    }
  }, [value, password, onOpenChange, onSuccess, tf]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={{
        backgroundColor: 'hsl(var(--card))',
        border: '1px solid hsl(var(--border))',
        borderRadius: '20px',
        fontFamily: 'Inter, sans-serif',
      }}>
        <DialogHeader>
          <DialogTitle style={{ fontFamily: 'Inter, sans-serif', color: 'hsl(var(--foreground))' }}>
            {tf('Admin Toegang')}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {tf('Voer het wachtwoord in om toegang te krijgen.')}
          </DialogDescription>
        </DialogHeader>
        <div style={{ padding: '16px 0' }}>
          <Input
            ref={inputRef}
            type="password"
            placeholder={tf('Voer wachtwoord in')}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            style={{
              borderRadius: '16px',
              fontFamily: 'Inter, sans-serif',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(); }
            }}
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              setValue('');
            }}
            style={{
              borderRadius: '20px',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {tf('Annuleren')}
          </Button>
          <Button
            onClick={submit}
            style={{
              backgroundColor: 'hsl(var(--primary))',
              color: 'hsl(var(--primary-foreground))',
              borderRadius: '20px',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {tf('Bevestigen')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export const AdminPasswordDialog = memo(AdminPasswordDialogBase);
