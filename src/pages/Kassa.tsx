import { taalTag } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { LogOut, Info, CheckCircle2, Wallet, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import logoGreen from '@/assets/pura-vida-logo-official.png';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { devError } from "@/lib/devLog";
import { withTimeout, getUserIdMetTimeout } from "@/lib/withTimeout";
import { zorgVoorSessie } from "@/lib/appWake";
import { DagBeoordelingDialog } from '@/components/kassa/DagBeoordelingDialog';
import { isCashOmzetGeldig } from '@/lib/kassaCashOmzet';

// Always get week number reliably using ISO 8601
const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
};

// Fixed starting balance that should always remain in the register
const BEGINSALDO_VERDELING = {
  '20': 2,    // 2 × €20 = €40
  '10': 5,    // 5 × €10 = €50
  '5': 5,     // 5 × €5 = €25
  '2': 10,    // 10 × €2 = €20
  '1': 10,    // 10 × €1 = €10
  '0.50': 10, // 10 × €0,50 = €5
  '0.20': 20, // 20 × €0,20 = €4
  '0.10': 20, // 20 × €0,10 = €2
  '0.05': 20, // 20 × €0,05 = €1
};

const Kassa = () => {
  useTaalVersie();
  const navigate = useNavigate();
  const weekNumber = getWeekNumber(new Date());
  const DOELSALDO = 157;
  const { userLocation } = useUserLocation();
  const [showInstructionsDialog, setShowInstructionsDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showBeoordeling, setShowBeoordeling] = useState(false);
  const [naam, setNaam] = useState('');
  const [canSubmit, setCanSubmit] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [beginsaldoExpanded, setBeginsaldoExpanded] = useState(false);

  const [counts, setCounts] = useState({
    '500': '' as number | '',
    '200': '' as number | '',
    '100': '' as number | '',
    '50': '' as number | '',
    '20': '' as number | '',
    '10': '' as number | '',
    '5': '' as number | '',
    '2': '' as number | '',
    '1': '' as number | '',
    '0.50': '' as number | '',
    '0.20': '' as number | '',
    '0.10': '' as number | '',
    '0.05': '' as number | '',
  });

  const [cashOmzet, setCashOmzet] = useState<number | ''>('');
  const [opmerkingen, setOpmerkingen] = useState('');
  
  // Validation states
  const [errors, setErrors] = useState({
    naam: '',
    opmerkingen: '',
    cashOmzet: ''
  });

  // Check throttling status
  useEffect(() => {
    if (!userLocation) return;
    
    const checkSubmitAvailability = () => {
      const key = `kassatelling_last_submit_${userLocation}_sluit`;
      const lastSubmit = localStorage.getItem(key);
      
      if (lastSubmit) {
        const elapsed = Date.now() - parseInt(lastSubmit);
        const remaining = (10 * 60 * 1000) - elapsed;
        
        if (remaining > 0) {
          setCanSubmit(false);
          setTimeRemaining(Math.ceil(remaining / 1000));
        } else {
          setCanSubmit(true);
          setTimeRemaining(0);
        }
      }
    };
    
    checkSubmitAvailability();
    const interval = setInterval(checkSubmitAvailability, 1000);
    
    return () => clearInterval(interval);
  }, [userLocation]);

  const updateCount = (denomination: string, value: number | '') => {
    setCounts(prev => ({
      ...prev,
      [denomination]: value
    }));
  };

  const calculateTotal = () => {
    return Object.entries(counts).reduce((sum, [denom, count]) => {
      const numCount = count === '' ? 0 : count;
      return sum + (parseFloat(denom) * numCount);
    }, 0);
  };

  const total = calculateTotal();
  const afdracht = Math.max(0, total - DOELSALDO);
  const numCashOmzet = cashOmzet === '' ? 0 : cashOmzet;
  const kasverschil = (total - DOELSALDO) - numCashOmzet;

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast.success(tx('Uitgelogd'));
      navigate('/');
    } catch (error) {
      devError('Logout error:', error);
      toast.error(tx('Uitloggen mislukt'));
    }
  };

  const validateForm = () => {
    const newErrors = { naam: '', opmerkingen: '', cashOmzet: '' };
    let isValid = true;

    if (!naam || naam.trim().length < 2) {
      newErrors.naam = 'Vul je naam in (minimaal 2 letters)';
      isValid = false;
    }

    // Opmerkingen zijn bewust optioneel: alleen naam en cash-omzet zijn verplicht.


    if (!isCashOmzetGeldig(cashOmzet, userLocation)) {
      newErrors.cashOmzet = 'Vul een geldige omzet in';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!validateForm()) {
      toast.error(tx('Vul alle verplichte velden in'));
      return;
    }

    // Check throttling
    if (!canSubmit) {
      const mins = Math.floor(timeRemaining / 60);
      const secs = timeRemaining % 60;
      toast.error(tx('Je kunt pas over {{v0}}m {{v1}}s opnieuw indienen', { v0: mins, v1: secs }));
      return;
    }
    if (!userLocation) {
      toast.error(tx('Vestiging nog niet geladen — wacht even en probeer opnieuw'));
      return;
    }
    setIsSubmitting(true);
    try {
      await zorgVoorSessie();
      const userId = await getUserIdMetTimeout(supabase);
      if (!userId) {
        toast.error(tx('Niet ingelogd — log opnieuw in'));
        return;
      }

      const { error } = await withTimeout(supabase.from('kassa_afdrachten').insert({
        created_by: userId,
        location: userLocation,
        type: 'sluit',
        week_number: weekNumber,
        date: new Date().toISOString().slice(0, 10),
        naam: naam.trim(),
        kassa_lade_denominations: counts,
        kassa_lade_total: total,
        wisselkas_denominations: {},
        wisselkas_total: 0,
        total: total,
        opmerkingen: opmerkingen.trim() || null,
        extra: {
          cashOmzetLightspeed: numCashOmzet,
          doelsaldo: DOELSALDO,
          afdracht: afdracht,
          kasverschil: kasverschil,
        },
      }));

      if (error) throw error;

      // Save timestamp and disable submit
      const key = `kassatelling_last_submit_${userLocation}_sluit`;
      localStorage.setItem(key, Date.now().toString());
      setCanSubmit(false);
      setTimeRemaining(10 * 60);

      // Clear backup
      localStorage.removeItem(`kassatelling_backup_${userLocation}_sluit`);

      setShowSuccessDialog(true);
    } catch (error: any) {
      devError('Fout bij opslaan kassa-afdracht:', error);
      try {
        localStorage.setItem(
          `kassatelling_backup_${userLocation}_sluit`,
          JSON.stringify({ counts, cashOmzet, naam, opmerkingen, ts: Date.now() })
        );
      } catch {}
      toast.error(tx('Je telling is niet verstuurd — hij is op deze iPad bewaard. Probeer het zo nog eens.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Main Content */}
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-6">
          {/* Denomination table */}
          <div style={{
            backgroundColor: 'hsl(var(--card))',
            borderRadius: '20px',
            border: '1px solid hsl(var(--border))',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
          }}>
            <div style={{ backgroundColor: 'hsl(var(--card))', padding: '12px 16px', borderBottom: '1px solid hsl(var(--border))' }}>
              <h2 style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 600, color: 'hsl(var(--foreground))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {tx('Kassa Lade')}
              </h2>
            </div>
            <div style={{ overflowX: 'auto', backgroundColor: 'hsl(var(--card))', padding: '16px' }}>
              <table style={{ width: '100%', fontFamily: 'Inter, sans-serif' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600, color: 'hsl(var(--muted-foreground))', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{tx('Bedrag')}</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 600, color: 'hsl(var(--muted-foreground))', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{tx('Aantal')}</th>
                  </tr>
                </thead>
                <tbody>
                  {['500', '200', '100', '50', '20', '10', '5', '2', '1', '0.50', '0.20', '0.10', '0.05'].map((denom, index) => (
                    <tr key={denom} style={{ borderBottom: '1px solid hsl(var(--border) / 0.5)' }}>
                      <td style={{ padding: '6px 12px', color: 'hsl(var(--foreground))', fontFamily: 'monospace', fontSize: '14px', borderRight: '1px solid hsl(var(--border))' }}>€{denom.replace('.', ',')}</td>
                      <td style={{ padding: '6px 12px', textAlign: 'center' }}>
                        <input 
                          type="number" 
                          value={counts[denom as keyof typeof counts]} 
                          onChange={(e) => updateCount(denom, e.target.value === '' ? '' : parseInt(e.target.value))}
                          min={0} 
                          style={{
                            width: '80px',
                            minHeight: '44px',
                            padding: '6px 8px',
                            textAlign: 'center',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '16px',
                            backgroundColor: 'hsl(var(--card))',
                            fontFamily: 'monospace',
                            fontSize: '14px',
                            color: 'hsl(var(--foreground))',
                            outline: 'none',
                          }}
                          onFocus={(e) => e.target.style.borderColor = 'hsl(var(--primary))'}
                          onBlur={(e) => e.target.style.borderColor = 'hsl(var(--border))'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ backgroundColor: 'hsl(var(--card))', padding: '12px 16px', borderTop: '1px solid hsl(var(--border))' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, color: 'hsl(var(--foreground))', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{tx('Totaal')}</span>
                <span style={{ fontSize: '24px', fontFamily: 'Inter, sans-serif', fontWeight: 700, color: 'hsl(var(--primary))' }}>€{calculateTotal().toFixed(2).replace('.', ',')}</span>
              </div>
            </div>
          </div>

          {/* Right side: Summary card */}
          <div className="flex flex-col gap-4 xl:sticky xl:top-6">
            {/* Beginsaldo Reference - Collapsible */}
            <Collapsible open={beginsaldoExpanded} onOpenChange={setBeginsaldoExpanded}>
              <div style={{
                backgroundColor: 'hsl(var(--card))',
                borderRadius: '20px',
                border: '1px solid hsl(var(--border))',
                overflow: 'hidden',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
              }}>
                
                {/* Clickable header met icon en pijltje */}
                <CollapsibleTrigger style={{ width: '100%', padding: '12px 16px', backgroundColor: 'hsl(var(--card))', cursor: 'pointer', border: 'none', transition: 'background-color 0.15s' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--muted))'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--card))'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Wallet style={{ width: '16px', height: '16px', color: 'hsl(var(--primary))' }} />
                      <span style={{ fontSize: '12px', fontFamily: 'Inter, sans-serif', fontWeight: 600, color: 'hsl(var(--foreground))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {tx('Beginsaldo (blijft in kassa)')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '18px', fontFamily: 'Inter, sans-serif', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                        €{Object.entries(BEGINSALDO_VERDELING).reduce((sum, [denom, count]) => sum + (parseFloat(denom) * count), 0).toFixed(2).replace('.', ',')}
                      </span>
                      <ChevronDown 
                        style={{ width: '16px', height: '16px', color: 'hsl(var(--primary))', transition: 'transform 0.2s', transform: beginsaldoExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} 
                      />
                    </div>
                  </div>
                </CollapsibleTrigger>
                
                {/* Uitklapbare content met denominaties */}
                <CollapsibleContent>
                  <div style={{ padding: '12px 16px', backgroundColor: 'hsl(var(--card))', borderTop: '1px solid hsl(var(--border))' }}>
                    {Object.entries(BEGINSALDO_VERDELING)
                      .sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]))
                      .map(([denom, count]) => (
                      <div key={denom} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid hsl(var(--border) / 0.5)' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '13px', color: 'hsl(var(--foreground))' }}>€{denom.replace('.', ',')} × {count}</span>
                        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', color: 'hsl(var(--muted-foreground))' }}>
                          €{(parseFloat(denom) * count).toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', marginTop: '8px', borderTop: '1px solid hsl(var(--border))' }}>
                      <span style={{ fontSize: '12px', fontFamily: 'Inter, sans-serif', fontWeight: 600, color: 'hsl(var(--foreground))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{tx('Totaal')}</span>
                      <span style={{ fontSize: '18px', fontFamily: 'Inter, sans-serif', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                        €{Object.entries(BEGINSALDO_VERDELING).reduce((sum, [denom, count]) => sum + (parseFloat(denom) * count), 0).toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* Summary card */}
            <div style={{
              backgroundColor: 'hsl(var(--card))',
              borderRadius: '20px',
              border: '1px solid hsl(var(--border))',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
              padding: '16px'
            }}>
              {/* Totaal - meest prominent */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
                <span style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>
                  {tx('Totaal')}
                </span>
                <span style={{ fontSize: '30px', fontFamily: 'Inter, sans-serif', fontWeight: 700, color: 'hsl(var(--primary))' }}>
                  €{total.toFixed(2).replace('.', ',')}
                </span>
              </div>

              <div style={{ borderTop: '1px solid hsl(var(--border) / 0.7)', margin: '8px 0' }}></div>

              {/* Cash omzet - compacter */}
              <div style={{ padding: '4px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                  <span style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>
                    {tx('Cash omzet (Lightspeed)')}
                  </span>
                  <input 
                    type="number" 
                    value={cashOmzet} 
                    onChange={(e) => {
                      setCashOmzet(e.target.value === '' ? '' : parseFloat(e.target.value));
                      if (errors.cashOmzet) setErrors(prev => ({ ...prev, cashOmzet: '' }));
                    }}
                    min={0}
                    style={{
                      width: '96px',
                      padding: '6px 8px',
                      textAlign: 'right',
                      fontSize: '18px',
                      fontFamily: 'Inter, sans-serif',
                      fontWeight: 700,
                      color: 'hsl(var(--foreground))',
                      border: errors.cashOmzet ? '1px solid hsl(var(--destructive))' : '1px solid hsl(var(--border))',
                      borderRadius: '16px',
                      backgroundColor: 'hsl(var(--card))',
                      outline: 'none',
                      transition: 'border-color 0.15s'
                    }}
                    onFocus={(e) => !errors.cashOmzet && (e.target.style.borderColor = 'hsl(var(--primary))')}
                    onBlur={(e) => !errors.cashOmzet && (e.target.style.borderColor = 'hsl(var(--border))')}
                  />
                </div>
                {errors.cashOmzet && (
                  <p style={{ fontSize: '12px', color: 'hsl(var(--destructive))', marginTop: '4px', textAlign: 'right', fontFamily: 'Inter, sans-serif' }}>{errors.cashOmzet}</p>
                )}
              </div>

              <div style={{ borderTop: '1px solid hsl(var(--border) / 0.7)', margin: '8px 0' }}></div>

              {/* Naam medewerker */}
              <div style={{ padding: '4px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                  <span style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>
                    {tx('Naam medewerker')}
                  </span>
                  <input 
                    type="text" 
                    value={naam} 
                    onChange={(e) => {
                      setNaam(e.target.value);
                      if (errors.naam) setErrors(prev => ({ ...prev, naam: '' }));
                    }}
                    placeholder={tx('Vul je naam in')}
                    style={{
                      width: '192px',
                      padding: '6px 8px',
                      textAlign: 'right',
                      fontSize: '14px',
                      fontFamily: 'Inter, sans-serif',
                      color: 'hsl(var(--foreground))',
                      border: errors.naam ? '1px solid hsl(var(--destructive))' : '1px solid hsl(var(--border))',
                      borderRadius: '16px',
                      backgroundColor: 'hsl(var(--card))',
                      outline: 'none',
                      transition: 'border-color 0.15s'
                    }}
                    onFocus={(e) => !errors.naam && (e.target.style.borderColor = 'hsl(var(--primary))')}
                    onBlur={(e) => !errors.naam && (e.target.style.borderColor = 'hsl(var(--border))')}
                  />
                </div>
                {errors.naam && (
                  <p style={{ fontSize: '12px', color: 'hsl(var(--destructive))', marginTop: '4px', textAlign: 'right', fontFamily: 'Inter, sans-serif' }}>{errors.naam}</p>
                )}
              </div>

              <div style={{ borderTop: '1px solid hsl(var(--border) / 0.7)', margin: '8px 0' }}></div>

              {/* Afdracht - compacter met kleinere uitleg */}
              <div style={{ padding: '4px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>
                    {tx('Afdracht / Envelop')}
                  </span>
                  <span style={{
                    fontSize: '24px',
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: 700,
                    color: afdracht > 0 ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))'
                  }}>
                    €{afdracht.toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <p style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', marginTop: '4px', fontFamily: 'Inter, sans-serif' }}>
                  {total >= DOELSALDO 
                    ? tx('Leg €{{v0}} in de envelop, laat €{{v1}} in de lade.', { v0: afdracht.toFixed(2).replace('.', ','), v1: DOELSALDO.toFixed(2).replace('.', ',') })
                    : tx('Aanvullen uit wisselkassa: €{{v0}} om de lade op €{{v1}} te brengen.', { v0: (DOELSALDO - total).toFixed(2).replace('.', ','), v1: DOELSALDO.toFixed(2).replace('.', ',') })
                  }
                </p>
              </div>

              <div style={{ borderTop: '1px solid hsl(var(--border) / 0.7)', margin: '8px 0' }}></div>

              {/* Kasverschil - prominente kleurcodering */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
                <span style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: 500, color: 'hsl(var(--muted-foreground))' }}>
                  {tx('Kasverschil')}
                </span>
                <span style={{
                  fontSize: '24px',
                  fontFamily: 'Inter, sans-serif',
                  fontWeight: 700,
                  color: kasverschil > 0 ? 'hsl(var(--success))' : kasverschil < 0 ? 'hsl(var(--destructive))' : 'hsl(var(--foreground))'
                }}>
                  €{kasverschil.toFixed(2).replace('.', ',')}
                </span>
              </div>

              <div style={{ borderTop: '1px solid hsl(var(--border) / 0.7)', margin: '8px 0' }}></div>

              {/* Opmerkingen - compacter label */}
              <div style={{ padding: '4px 0' }}>
                <label htmlFor="opmerkingen" style={{ display: 'block', fontSize: '14px', fontFamily: 'Inter, sans-serif', fontWeight: 500, color: 'hsl(var(--muted-foreground))', marginBottom: '6px' }}>
                  {tx('Opmerkingen (optioneel)')}

                </label>
                <textarea
                  id="opmerkingen"
                  value={opmerkingen}
                  onChange={(e) => {
                    setOpmerkingen(e.target.value);
                    if (errors.opmerkingen) setErrors(prev => ({ ...prev, opmerkingen: '' }));
                  }}
                  placeholder={tx('Voeg hier eventuele opmerkingen toe...')}
                  style={{
                    width: '100%',
                    minHeight: '80px',
                    padding: '8px 12px',
                    fontFamily: 'monospace',
                    fontSize: '14px',
                    color: 'hsl(var(--foreground))',
                    border: errors.opmerkingen ? '1px solid hsl(var(--destructive))' : '1px solid hsl(var(--border))',
                    borderRadius: '16px',
                    backgroundColor: 'hsl(var(--card))',
                    outline: 'none',
                    resize: 'vertical',
                    transition: 'border-color 0.15s',
                    whiteSpace: 'pre-wrap'
                  }}
                  onFocus={(e) => !errors.opmerkingen && (e.target.style.borderColor = 'hsl(var(--primary))')}
                  onBlur={(e) => !errors.opmerkingen && (e.target.style.borderColor = 'hsl(var(--border))')}
                />
                {errors.opmerkingen && (
                  <p style={{ fontSize: '12px', color: 'hsl(var(--destructive))', marginTop: '4px', fontFamily: 'Inter, sans-serif' }}>{errors.opmerkingen}</p>
                )}
              </div>

              {/* Verzenden button */}
              <div style={{ marginTop: '16px' }}>
                {!canSubmit && timeRemaining > 0 && (
                  <p style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', marginBottom: '8px', textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
                    {tx('Je kunt over {{v0}}m {{v1}}s opnieuw indienen', { v0: Math.floor(timeRemaining / 60), v1: timeRemaining % 60 })}
                  </p>
                )}
                <button 
                  onClick={handleSubmit}
                  disabled={isSubmitting || !canSubmit || !naam || naam.length < 2 || cashOmzet === ''}
                  style={{
                    width: '100%',
                    padding: '20px',
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: 600,
                    fontSize: '18px',
                    backgroundColor: (!canSubmit || !naam || naam.length < 2 || cashOmzet === '') ? 'hsl(var(--muted-foreground))' : 'hsl(var(--primary))',
                    color: 'hsl(var(--primary-foreground))',
                    border: 'none',
                    borderRadius: '20px',
                    cursor: (!canSubmit || !naam || naam.length < 2 || cashOmzet === '') ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                  }}
                  onMouseEnter={(e) => {
                    if (!(!canSubmit || !naam || naam.length < 2 || cashOmzet === '')) {
                      e.currentTarget.style.backgroundColor = 'hsl(var(--primary-hover))';
                      e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.15)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!(!canSubmit || !naam || naam.length < 2 || cashOmzet === '')) {
                      e.currentTarget.style.backgroundColor = 'hsl(var(--primary))';
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.1)';
                    } else {
                      e.currentTarget.style.backgroundColor = 'hsl(var(--muted-foreground))';
                    }
                  }}
                >
                  {isSubmitting ? tx('Bezig met versturen…') : !canSubmit ? tx('Wacht alsjeblieft...') : tx('Verzenden')}
                </button>
                
                <button
                  onClick={() => setShowInstructionsDialog(true)}
                  style={{
                    width: '100%',
                    marginTop: '8px',
                    padding: '10px 20px',
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: 500,
                    fontSize: '14px',
                    backgroundColor: 'hsl(var(--card))',
                    color: 'hsl(var(--primary))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '20px',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'hsl(var(--muted))';
                    e.currentTarget.style.borderColor = 'hsl(var(--primary))';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'hsl(var(--card))';
                    e.currentTarget.style.borderColor = 'hsl(var(--border))';
                  }}
                >
                  <Info style={{ width: '16px', height: '16px' }} />
                  {tx('Instructies')}
                </button>
              </div>
            </div>
        </div>
        </div>
      </div>

      {/* Success Dialog */}
      <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <AlertDialogContent className="bg-card">
          <div className="text-center">
            <CheckCircle2 className="w-16 h-16 text-primary mx-auto mb-4" />
            
            <AlertDialogTitle className="text-2xl font-bold text-foreground">
              {tx('Kassatelling Verzonden!')}
            </AlertDialogTitle>
            
            <AlertDialogDescription className="text-foreground/70 mt-4">
              {tx('Verzonden door {{v0}}', { v0: naam })}<br/>
              {new Date().toLocaleString(taalTag())}
            </AlertDialogDescription>
            
            <AlertDialogAction
              onClick={() => {
                setShowSuccessDialog(false);
                setShowBeoordeling(true);
              }}
              className="mt-6 bg-primary hover:bg-primary/90"
            >
              {tx('Verder')}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dagbeoordeling na sluiting */}
      <DagBeoordelingDialog
        open={showBeoordeling}
        location={userLocation ?? ''}
        date={new Date().toISOString().slice(0, 10)}
        onClose={() => {
          setShowBeoordeling(false);
          navigate('/dashboard');
        }}
      />

      {/* Instructies Dialog */}
      <Dialog open={showInstructionsDialog} onOpenChange={setShowInstructionsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground">
              {tx('Instructies Kassatelling Avond')}
            </DialogTitle>
          </DialogHeader>
          
          <div className="mt-4">
            <ol className="space-y-4">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">1</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Print dagomzet')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('Print omzet uit in Lightspeed. Check open en niet-gefinancierde tafels → verplaats naar tafel 100 of 101.')}</p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">2</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Finaliseer betalingen')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('Betaalde maar niet-gefinaliseerde tafels handmatig afronden.')}</p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">3</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Vul naam in')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('Vul je naam in bij "Naam medewerker".')}</p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">4</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Noteer cash omzet')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('Voer het cash bedrag uit Lightspeed in.')}</p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">5</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Tel de kassa')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('Vul alle denominaties in de velden in.')}</p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">6</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Controleer kassalade')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('De kassalade moet altijd €157 bevatten. Vul indien nodig aan vanuit de wisselkassa.')}</p>
                  <p className="text-xs text-amber-600/80 mt-1 font-medium">{tx('💡 Belangrijk voor zowel Foodbar als Daily')}</p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">7</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Noteer bijzonderheden')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('Vermeld tekorten, plussen of andere afwijkingen.')}</p>
                  <p className="text-xs text-red-600/80 mt-1 font-medium">{tx('⚠️ Altijd melden bij verschillen!')}</p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">8</span>
                <div>
                  <span className="font-medium text-foreground">{tx('Verzend')}</span>
                  <p className="text-sm text-foreground/70 mt-1">{tx('Klik op "Verzenden" om de kassatelling te versturen.')}</p>
                </div>
              </li>
            </ol>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Kassa;
