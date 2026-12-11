import { tx, useTaalVersie } from '@/i18n/tx';
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { addDays, format } from 'date-fns';
import { useIsMobile } from '@/hooks/use-mobile';

interface NextActionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (nextActionType: string, nextActionAt: string, notes?: string) => void;
  suggestedDays?: number;
  actionLabel?: string;
}

const ACTION_TYPES = [
  { value: 'call', get label() { return tx('Bellen'); } },
  { value: 'whatsapp', get label() { return tx('WhatsApp sturen'); } },
  { value: 'email', get label() { return tx('E-mail sturen'); } },
  { value: 'interview', get label() { return tx('Interview houden'); } },
  { value: 'trial', get label() { return tx('Proefdienst'); } },
  { value: 'follow_up', get label() { return tx('Opvolgen'); } },
  { value: 'decision', get label() { return tx('Beslissing nemen'); } },
];

export function NextActionModal({ 
  open, 
  onOpenChange, 
  onConfirm, 
  suggestedDays = 3,
  actionLabel,
}: NextActionModalProps) {
  useTaalVersie();
  const isMobile = useIsMobile();
  const [nextActionType, setNextActionType] = useState('follow_up');
  const [nextActionDate, setNextActionDate] = useState('');
  const [nextActionTime, setNextActionTime] = useState('10:00');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open) {
      const suggestedDate = addDays(new Date(), suggestedDays);
      setNextActionDate(format(suggestedDate, 'yyyy-MM-dd'));
      setNotes('');
    }
  }, [open, suggestedDays]);

  const handleConfirm = () => {
    const dateTime = new Date(`${nextActionDate}T${nextActionTime}`);
    onConfirm(
      ACTION_TYPES.find(t => t.value === nextActionType)?.label || nextActionType,
      dateTime.toISOString(),
      notes || undefined
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={isMobile ? 'sm:max-w-md !w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto min-w-0 [&_button]:min-h-11 [&_button]:min-w-11 [&_input]:h-11 [&_input]:min-w-0 [&_input]:text-base [&_textarea]:text-base [&_.grid]:!grid-cols-1' : 'sm:max-w-md'}>
        <DialogHeader>
          <DialogTitle>{tx('Volgende Actie Plannen')}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>{tx('Type actie')}</Label>
            <Select value={nextActionType} onValueChange={setNextActionType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACTION_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{tx('Datum')}</Label>
              <Input
                type="date"
                value={nextActionDate}
                onChange={(e) => setNextActionDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{tx('Tijd')}</Label>
              <Input
                type="time"
                value={nextActionTime}
                onChange={(e) => setNextActionTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{tx('Notities (optioneel)')}</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tx('Voeg eventuele notities toe...')}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tx('Annuleren')}
          </Button>
          <Button onClick={handleConfirm} disabled={!nextActionDate}>
            {tx('Bevestigen')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
