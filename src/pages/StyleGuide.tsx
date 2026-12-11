import { tx, useTaalVersie } from '@/i18n/tx';
import { SidebarLayout } from '@/components/SidebarLayout';
import { PolarAlert, PolarCheckbox, PolarFormCard, PolarFormField, PolarKPICard } from '@/components/polar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useState } from 'react';
import { Copy, Check, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

export default function StyleGuide() {
  useTaalVersie();
  const isMobile = useIsMobile();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [checkboxValue, setCheckboxValue] = useState(false);
  const [radioValue, setRadioValue] = useState('option1');
  const [emailNotifications, setEmailNotifications] = useState(false);
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [smsReminders, setSmsReminders] = useState(false);

  const copyToClipboard = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const ColorBlock = ({ color, name, hex }: { color: string; name: string; hex: string }) => (
    <div style={{ marginBottom: '16px' }}>
      <div style={{ width: '100%', height: '80px', backgroundColor: color, borderRadius: '16px', border: tx('1px solid hsl(var(--border))'), marginBottom: '8px' }} />
      <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))' }}>{name}</div>
      <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', color: 'hsl(var(--muted-foreground))' }}>{hex}</div>
    </div>
  );

  const CodeBlock = ({ code, id }: { code: string; id: string }) => (
    <div style={{ position: 'relative', marginTop: '12px' }}>
      <pre style={{ fontFamily: 'monospace', fontSize: '13px', backgroundColor: 'hsl(var(--foreground))', color: 'hsl(var(--card))', padding: '16px', borderRadius: '16px', overflowX: 'auto' }}>{code}</pre>
      <button onClick={() => copyToClipboard(code, id)} style={{ position: 'absolute', top: '12px', right: '12px', backgroundColor: 'rgba(255, 255, 255, 0.1)', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', color: 'hsl(var(--card))' }}>
        {copiedCode === id ? <Check size={16} /> : <Copy size={16} />}
      </button>
    </div>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className={isMobile ? '!p-4 min-w-0 max-w-full break-words [&_pre]:max-w-full [&_button]:min-h-11 [&_button]:min-w-11 [&_input]:min-h-11 [&_input]:min-w-0 [&_input]:text-base' : undefined} style={{ backgroundColor: 'hsl(var(--card))', border: tx('1px solid hsl(var(--border))'), borderRadius: '16px', padding: '32px', marginBottom: '24px' }}>
      <h2 style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '24px', fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: '24px' }}>{title}</h2>
      {children}
    </div>
  );

  return (
    <SidebarLayout>
      <div className={isMobile ? 'min-w-0 max-w-full' : undefined} style={{ maxWidth: '1200px' }}>
        <h1 className={isMobile ? 'hidden' : undefined} style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '32px', fontWeight: 600, color: 'hsl(var(--foreground))', marginBottom: '8px' }}>{tx('Pura Vida Design System')}</h1>
        <p style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '16px', color: 'hsl(var(--muted-foreground))', marginBottom: '32px' }}>{tx('Complete styling guide voor consistente UI ontwikkeling')}</p>

        <Section title={tx('Kleuren Palet')}>
          <div className={isMobile ? '!grid-cols-1' : undefined} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '24px' }}>
            <ColorBlock color="hsl(var(--card))" name="Cream" hex="hsl(var(--card))" />
            <ColorBlock color="hsl(var(--secondary))" name="Moonlight" hex="hsl(var(--secondary))" />
            <ColorBlock color="hsl(var(--foreground))" name="Midnight" hex="hsl(var(--foreground))" />
            <ColorBlock color="hsl(var(--muted-foreground))" name="Secondary Text" hex="hsl(var(--muted-foreground))" />
            <ColorBlock color="hsl(var(--primary))" name="Pura Vida Sea" hex="hsl(var(--primary))" />
            <ColorBlock color="#22C55E" name="Success" hex="#22C55E" />
            <ColorBlock color="#F59E0B" name="Warning" hex="#F59E0B" />
            <ColorBlock color="#EF4444" name="Error" hex="#EF4444" />
          </div>
          <CodeBlock
            id="colors"
            code={`// Gebruik altijd design system tokens
className="bg-background text-foreground"
className="bg-polar-moonlight text-polar-midnight"
className="border-polar-border"`}
          />
        </Section>

        <Section title={tx('Border Radius Hiërarchie')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('8px - Kleine elementen')}</div>
              <div style={{ width: '200px', height: '40px', backgroundColor: 'hsl(var(--secondary))', borderRadius: '8px', border: tx('1px solid hsl(var(--border))') }} />
              <CodeBlock id="radius-8" code={`className="rounded-polar-sm" // 8px`} />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('16px - Buttons, cards, inputs')}</div>
              <div style={{ width: '200px', height: '40px', backgroundColor: 'hsl(var(--primary))', borderRadius: '16px' }} />
              <CodeBlock id="radius-16" code={`className="rounded-polar-lg" // 16px`} />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('20px - Extra grote containers')}</div>
              <div style={{ width: '200px', height: '60px', backgroundColor: 'hsl(var(--card))', borderRadius: '20px', border: tx('1px solid hsl(var(--border))') }} />
              <CodeBlock id="radius-20" code={`className="rounded-polar-xl" // 20px`} />
            </div>
          </div>
        </Section>

        <Section title={tx('Typography')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <h1 className="polar-h1">{tx('Heading 1 - 24px / 600')}</h1>
              <CodeBlock id="typo-h1" code={`className="polar-h1"`} />
            </div>
            <div>
              <h2 className="polar-title">{tx('Title - 18px / 500')}</h2>
              <CodeBlock id="typo-title" code={`className="polar-title"`} />
            </div>
            <div>
              <p className="polar-body">{tx('Body text - 14px / 400')}</p>
              <CodeBlock id="typo-body" code={`className="polar-body"`} />
            </div>
            <div>
              <p className="polar-secondary">{tx('Secondary text - 14px / 400 (hsl(var(--muted-foreground)))')}</p>
              <CodeBlock id="typo-secondary" code={`className="polar-secondary"`} />
            </div>
          </div>
        </Section>

        <Section title={tx('Buttons (16px radius)')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('Sizes')}</div>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                <Button size="sm">{tx('Small')}</Button>
                <Button>{tx('Medium (default)')}</Button>
                <Button size="lg">{tx('Large')}</Button>
              </div>
              <CodeBlock
                id="button-sizes"
                code={`<Button size="sm">Small</Button>
<Button>Medium</Button>
<Button size="lg">Large</Button>`}
              />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('Variants')}</div>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Button>{tx('Primary')}</Button>
                <Button variant="secondary">{tx('Secondary')}</Button>
                <Button variant="ghost">{tx('Ghost')}</Button>
                <Button variant="outline">{tx('Outline')}</Button>
                <Button variant="destructive">{tx('Destructive')}</Button>
                <Button variant="link">{tx('Link')}</Button>
              </div>
              <CodeBlock
                id="button-variants"
                code={`<Button>Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="outline">Outline</Button>
<Button variant="destructive">Destructive</Button>
<Button variant="link">Link</Button>`}
              />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('Disabled State')}</div>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Button disabled>{tx('Primary Disabled')}</Button>
                <Button variant="secondary" disabled>{tx('Secondary Disabled')}</Button>
              </div>
              <CodeBlock
                id="button-disabled"
                code={`<Button disabled>Disabled</Button>`}
              />
            </div>
          </div>
        </Section>

        <Section title={tx('Cards')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('Standard Card')}</div>
              <div style={{ backgroundColor: 'hsl(var(--card))', border: tx('1px solid hsl(var(--border))'), borderRadius: '16px', padding: '24px', boxShadow: tx('0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)') }}>
                <h3 className="polar-title" style={{ marginBottom: '8px' }}>{tx('Card Title')}</h3>
                <p className="polar-secondary">{tx('Card content goes here')}</p>
              </div>
              <CodeBlock
                id="card-standard"
                code={`<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
  </CardHeader>
  <CardContent>Card content</CardContent>
</Card>`}
              />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('Dashboard Card (Moonlight background)')}</div>
              <div style={{ backgroundColor: 'hsl(var(--secondary))', border: tx('1px solid hsl(var(--border))'), borderRadius: '16px', padding: '24px', boxShadow: tx('0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)') }}>
                <h3 className="polar-title" style={{ marginBottom: '8px' }}>{tx('Dashboard Card')}</h3>
                <p className="polar-secondary">{tx('Used for dashboard KPIs')}</p>
              </div>
              <CodeBlock
                id="card-dashboard"
                code={`<div className="bg-polar-moonlight rounded-polar-lg border border-polar-border p-6">
  <h3 className="polar-title">Dashboard Card</h3>
</div>`}
              />
            </div>
          </div>
        </Section>

        <Section title={tx('Form Elements')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <Label>{tx('Text Input')}</Label>
              <Input placeholder={tx('Enter text...')} className="mt-2" />
              <CodeBlock
                id="form-input"
                code={`<Label>Text Input</Label>
<Input placeholder="Enter text..." />`}
              />
            </div>
            <div>
              <Label>{tx('Textarea')}</Label>
              <Textarea placeholder={tx('Enter longer text...')} className="mt-2" />
              <CodeBlock
                id="form-textarea"
                code={`<Label>Textarea</Label>
<Textarea placeholder="Enter longer text..." />`}
              />
            </div>
            <div>
              <Label>{tx('Checkbox')}</Label>
              <div className="mt-2">
                <PolarCheckbox
                  checked={checkboxValue}
                  onChange={setCheckboxValue}
                  label={tx('I agree to terms')}
                />
              </div>
              <CodeBlock
                id="form-checkbox"
                code={`<PolarCheckbox
  checked={checked}
  onChange={setChecked}
  label="I agree to terms"
/>`}
              />
            </div>
            <div>
              <Label>{tx('Radio Group')}</Label>
              <RadioGroup value={radioValue} onValueChange={setRadioValue} className="mt-2">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="option1" id="option1" />
                  <Label htmlFor="option1">{tx('Option 1')}</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="option2" id="option2" />
                  <Label htmlFor="option2">{tx('Option 2')}</Label>
                </div>
              </RadioGroup>
              <CodeBlock
                id="form-radio"
                code={`<RadioGroup value={value} onValueChange={setValue}>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="option1" id="option1" />
    <Label htmlFor="option1">Option 1</Label>
  </div>
</RadioGroup>`}
              />
            </div>
            <div>
              <Label>{tx('Toggle (Switch)')}</Label>
              <div style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))', marginTop: '8px', marginBottom: '16px' }}>
                {tx('Toggles (switches) are used for binary on/off settings. They provide immediate visual feedback and trigger instant changes.')}
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '4px' }}>{tx('Email Notifications')}</div>
                    <div style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))' }}>{tx('Receive email updates for new reservations')}</div>
                  </div>
                  <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '4px' }}>{tx('Auto-confirm')}</div>
                    <div style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))' }}>{tx('Automatically confirm new reservations')}</div>
                  </div>
                  <Switch checked={autoConfirm} onCheckedChange={setAutoConfirm} />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '4px' }}>{tx('SMS Reminders')}</div>
                    <div style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))' }}>{tx('Send SMS reminders 2 hours before reservation')}</div>
                  </div>
                  <Switch checked={smsReminders} onCheckedChange={setSmsReminders} />
                </div>
              </div>

              <div style={{ marginTop: '32px' }}>
                <div style={{ fontWeight: 600, fontSize: '18px', marginBottom: '16px' }}>{tx('Toggle States')}</div>
                <div className={isMobile ? '!grid-cols-2' : undefined} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
                  <div>
                    <div style={{ fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '8px' }}>{tx('Off')}</div>
                    <Switch checked={false} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '8px' }}>{tx('On')}</div>
                    <Switch checked={true} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '8px' }}>{tx('Disabled (Off)')}</div>
                    <Switch checked={false} disabled />
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '8px' }}>{tx('Disabled (On)')}</div>
                    <Switch checked={true} disabled />
                  </div>
                </div>
              </div>

              <CodeBlock
                id="form-switch"
                code={`<Label>Toggle Setting</Label>
<Switch 
  checked={isEnabled} 
  onCheckedChange={setIsEnabled} 
/>

// Disabled state
<Switch checked={true} disabled />`}
              />
            </div>
          </div>
        </Section>

        <Section title={tx('Status Indicators')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('Badges')}</div>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Badge>{tx('Default')}</Badge>
                <Badge variant="secondary">{tx('Secondary')}</Badge>
                <Badge variant="outline">{tx('Outline')}</Badge>
                <Badge variant="destructive">{tx('Destructive')}</Badge>
              </div>
              <CodeBlock
                id="status-badges"
                code={`<Badge>Default</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="outline">Outline</Badge>
<Badge variant="destructive">Destructive</Badge>`}
              />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('Status Dots')}</div>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#22C55E' }} />
                  <span className="polar-body">{tx('Success')}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#F59E0B' }} />
                  <span className="polar-body">{tx('Warning')}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#EF4444' }} />
                  <span className="polar-body">{tx('Error')}</span>
                </div>
              </div>
              <CodeBlock
                id="status-dots"
                code={`<div className="w-2 h-2 rounded-full bg-green-500" />
<div className="w-2 h-2 rounded-full bg-yellow-500" />
<div className="w-2 h-2 rounded-full bg-red-500" />`}
              />
            </div>
          </div>
        </Section>

        <Section title={tx('Live Polar Components')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('PolarAlert')}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <PolarAlert variant="info">{tx('Dit is een informatieve melding')}</PolarAlert>
                <PolarAlert variant="success">{tx('Actie succesvol voltooid')}</PolarAlert>
                <PolarAlert variant="warning">{tx('Let op: belangrijk bericht')}</PolarAlert>
                <PolarAlert variant="error">{tx('Er is een fout opgetreden')}</PolarAlert>
              </div>
              <CodeBlock
                id="polar-alert"
                code={`<PolarAlert variant="info">Informatieve melding</PolarAlert>
<PolarAlert variant="success">Succesvol</PolarAlert>
<PolarAlert variant="warning">Waarschuwing</PolarAlert>
<PolarAlert variant="error">Foutmelding</PolarAlert>`}
              />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('PolarKPICard')}</div>
              <div style={{ maxWidth: '300px' }}>
                <PolarKPICard
                  title={tx('Totaal Verkoop')}
                  value="€12,345"
                  compact
                  statusColor={{
                    bg: 'hsl(var(--secondary))',
                    text: 'hsl(var(--primary))',
                    icon: <CheckCircle2 size={16} />
                  }}
                  contentText={{
                    primary: tx('+12.5% vs vorige maand'),
                    secondary: tx('Boven target')
                  }}
                />
              </div>
              <CodeBlock
                id="polar-kpi"
                code={`<PolarKPICard
  title="Totaal Verkoop"
  value="€12,345"
  compact
  statusColor={{
    bg: 'hsl(var(--secondary))',
    text: 'hsl(var(--primary))',
    icon: <CheckCircle2 size={16} />
  }}
  contentText={{
    primary: '+12.5% vs vorige maand'
  }}
/>`}
              />
            </div>
            <div>
              <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', fontWeight: 500, color: 'hsl(var(--foreground))', marginBottom: '12px' }}>{tx('PolarFormCard')}</div>
              <PolarFormCard title={tx('Voorbeeld Formulier')}>
                <PolarFormField label={tx('Naam')} description={tx('Invullen van gegevens')} required>
                  <Input placeholder={tx('Voer naam in...')} />
                </PolarFormField>
                <PolarFormField label={tx('Beschrijving')}>
                  <Textarea placeholder={tx('Optionele beschrijving...')} />
                </PolarFormField>
              </PolarFormCard>
              <CodeBlock
                id="polar-form"
                code={`<PolarFormCard title="Formulier">
  <PolarFormField label="Naam" description="Help text" required>
    <Input placeholder="Voer naam in..." />
  </PolarFormField>
</PolarFormCard>`}
              />
            </div>
          </div>
        </Section>

        <Section title={tx('Spacing & Layout')}>
          <div style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', color: 'hsl(var(--foreground))' }}>
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <li>{tx('• Card padding:')} <code style={{ backgroundColor: 'hsl(var(--secondary))', padding: tx('2px 8px'), borderRadius: '4px' }}>32px</code></li>
              <li>{tx('• Section spacing:')} <code style={{ backgroundColor: 'hsl(var(--secondary))', padding: tx('2px 8px'), borderRadius: '4px' }}>24px</code></li>
              <li>{tx('• Element spacing:')} <code style={{ backgroundColor: 'hsl(var(--secondary))', padding: tx('2px 8px'), borderRadius: '4px' }}>16px</code></li>
              <li>{tx('• Small spacing:')} <code style={{ backgroundColor: 'hsl(var(--secondary))', padding: tx('2px 8px'), borderRadius: '4px' }}>8px</code></li>
              <li>{tx('• Page padding:')} <code style={{ backgroundColor: 'hsl(var(--secondary))', padding: tx('2px 8px'), borderRadius: '4px' }}>{tx('32px 48px')}</code></li>
            </ul>
            <CodeBlock
              id="spacing"
              code={`className="p-8"        // 32px padding
className="space-y-6"   // 24px vertical spacing
className="gap-4"       // 16px gap
className="space-x-2"   // 8px horizontal spacing`}
            />
          </div>
        </Section>

        <Section title={tx('Dialogs & Modals')}>
          <p style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', color: 'hsl(var(--muted-foreground))', marginBottom: '16px' }}>
            {tx('Alle dialogs en modals volgen dezelfde Polar styling voor consistentie')}
          </p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Live voorbeeld */}
            <div>
              <h3 className="polar-title" style={{ marginBottom: '12px' }}>{tx('Live Voorbeeld')}</h3>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>{tx('Open Voorbeeld Dialog')}</Button>
                </DialogTrigger>
                <DialogContent className={isMobile ? '!w-[calc(100vw-2rem)] !p-4 max-h-[calc(100dvh-2rem)] overflow-y-auto [&_button]:min-h-11 [&_button]:min-w-11 [&_input]:min-h-11 [&_input]:text-base' : undefined} style={{
                  backgroundColor: 'hsl(var(--card))',
                  borderRadius: '20px',
                  border: tx('1px solid hsl(var(--border))'),
                  padding: '32px',
                  maxWidth: '480px',
                  boxShadow: tx('0 4px 12px rgba(0,0,0,0.08)'),
                }}>
                  <DialogHeader>
                    <DialogTitle style={{
                      fontFamily: tx('Inter, sans-serif'),
                      fontSize: '18px',
                      fontWeight: 600,
                      color: 'hsl(var(--foreground))',
                      marginBottom: '8px',
                    }}>
                      {tx('Dialog Titel')}
                    </DialogTitle>
                    <DialogDescription style={{
                      fontFamily: tx('Inter, sans-serif'),
                      fontSize: '14px',
                      fontWeight: 400,
                      color: 'hsl(var(--muted-foreground))',
                      marginBottom: '24px',
                    }}>
                      {tx('Dit is een beschrijving van de dialog, uitleggen wat de gebruiker kan doen.')}
                    </DialogDescription>
                  </DialogHeader>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <label style={{
                        fontFamily: tx('Inter, sans-serif'),
                        fontSize: '13px',
                        fontWeight: 500,
                        color: 'hsl(var(--foreground))',
                        marginBottom: '8px',
                        display: 'block',
                      }}>
                        {tx('Input Label')}
                      </label>
                      <Input 
                        placeholder={tx('Voer iets in...')}
                        style={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '16px',
                          border: tx('1px solid hsl(var(--border))'),
                          padding: tx('12px 16px'),
                          fontFamily: tx('Inter, sans-serif'),
                          fontSize: '14px',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                      <Button 
                        variant="outline"
                        style={{
                          borderRadius: '20px',
                          fontFamily: tx('Inter, sans-serif'),
                        }}
                      >
                        {tx('Annuleren')}
                      </Button>
                      <Button
                        style={{
                          backgroundColor: 'hsl(var(--primary))',
                          color: '#FFFFFF',
                          borderRadius: '20px',
                          fontFamily: tx('Inter, sans-serif'),
                        }}
                      >
                        {tx('Opslaan')}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Code voorbeeld */}
            <div>
              <h3 className="polar-title" style={{ marginBottom: '12px' }}>{tx('Implementatie')}</h3>
              <CodeBlock
                id="dialog-styling"
                code={`<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent style={{
    backgroundColor: 'hsl(var(--card))',
    borderRadius: '20px',
    border: '1px solid hsl(var(--border))',
    padding: '32px',
    maxWidth: '480px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
  }}>
    <DialogHeader>
      <DialogTitle style={{
        fontFamily: 'Inter, sans-serif',
        fontSize: '18px',
        fontWeight: 600,
        color: 'hsl(var(--foreground))',
        marginBottom: '8px',
      }}>
        Titel
      </DialogTitle>
      <DialogDescription style={{
        fontFamily: 'Inter, sans-serif',
        fontSize: '14px',
        fontWeight: 400,
        color: 'hsl(var(--muted-foreground))',
        marginBottom: '24px',
      }}>
        Beschrijving
      </DialogDescription>
    </DialogHeader>
    {/* Content */}
  </DialogContent>
</Dialog>`}
              />
            </div>

            {/* Specificaties */}
            <div>
              <h3 className="polar-title" style={{ marginBottom: '12px' }}>{tx('Styling Specificaties')}</h3>
              <ul style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', color: 'hsl(var(--foreground))', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li><strong>{tx('Container:')}</strong> {tx('Cream background (hsl(var(--card))), 20px border-radius, subtle border, box-shadow')}</li>
                <li><strong>{tx('Title:')}</strong> {tx('18px, weight 600, Midnight color')}</li>
                <li><strong>{tx('Description:')}</strong> {tx('14px, weight 400, Secondary text color')}</li>
                <li><strong>{tx('Inputs:')}</strong> {tx('White background (contrast!), 16px border-radius, subtle border')}</li>
                <li><strong>{tx('Buttons:')}</strong> {tx('20px border-radius, primary/secondary variants')}</li>
                <li><strong>{tx('Spacing:')}</strong> {tx('32px padding, 24px between sections, 16px between fields')}</li>
              </ul>
            </div>
          </div>
        </Section>

        <Section title={tx('Usage Guidelines')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <h3 className="polar-title" style={{ marginBottom: '12px', color: '#22C55E' }}>{tx('✅ DO')}</h3>
              <ul style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', color: 'hsl(var(--foreground))', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li>{tx('Gebruik Tailwind classes voor styling waar mogelijk')}</li>
                <li>{tx('Gebruik design system tokens (polar-*, bg-background, etc.)')}</li>
                <li>{tx('Volg de border-radius hiërarchie (8px, 16px, 20px)')}</li>
                <li>{tx('Gebruik PolarComponents voor consistentie')}</li>
                <li>{tx('Test componenten in light én dark mode')}</li>
              </ul>
              <CodeBlock
                id="do-example"
                code={`// ✅ GOED
<Button variant="primary">Opslaan</Button>
<div className="rounded-polar-lg bg-polar-moonlight p-6">
  <h3 className="polar-title">Title</h3>
</div>`}
              />
            </div>
            <div>
              <h3 className="polar-title" style={{ marginBottom: '12px', color: '#EF4444' }}>{tx('❌ DON\'T')}</h3>
              <ul style={{ fontFamily: tx('Inter, sans-serif'), fontSize: '14px', color: 'hsl(var(--foreground))', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li>{tx('Gebruik geen random border-radius waardes')}</li>
                <li>{tx('Gebruik geen directe hex colors in componenten')}</li>
                <li>{tx('Gebruik geen inline styles zonder goede reden')}</li>
                <li>{tx('Mix geen verschillende design systems')}</li>
                <li>{tx('Vergeet geen hover/focus states')}</li>
              </ul>
              <CodeBlock
                id="dont-example"
                code={`// ❌ FOUT
<button style={{ borderRadius: '14px', background: '#abc123' }}>
  Random styling
</button>

// ❌ FOUT
<div className="rounded-[15px] bg-[hsl(var(--secondary))]">
  Non-standard values
</div>`}
              />
            </div>
          </div>
        </Section>
      </div>
    </SidebarLayout>
  );
}
