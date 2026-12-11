import { tx, useTaalVersie } from '@/i18n/tx';
import { useState, useEffect } from 'react';
import { ThumbsUp, ThumbsDown, RefreshCw, Lightbulb, Utensils, ClipboardCheck, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { devError } from "@/lib/devLog";

interface Suggestion {
  id: string;
  text: string;
  reasoning: string;
}

interface AIWeatherAdvisorProps {
  onRefresh: () => void;
  canRefresh?: boolean;
}

export function AIWeatherAdvisor({ onRefresh, canRefresh = true }: AIWeatherAdvisorProps) {
  useTaalVersie();
  const { userLocation } = useUserLocation();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackStates, setFeedbackStates] = useState<Record<string, { 
    showNote: boolean; 
    note: string;
  }>>({});

  useEffect(() => {
    fetchAdvice();
  }, [userLocation]);

  const fetchAdvice = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('weather-ai-advisor', {
        body: { location: userLocation }
      });
      
      if (error) throw error;
      
      setSuggestions(data.suggestions || []);
      setFeedbackStates({});
    } catch (error) {
      devError('Error fetching advice:', error);
      toast.error(tx('Kon advies niet ophalen'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (suggestionId: string, title: string, description: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error(tx('Je moet ingelogd zijn'));
        return;
      }

      const { error: taskError } = await supabase
        .from('foh_tasks')
        .insert({
          location: userLocation,
          title: title,
          due_date: new Date().toISOString().split('T')[0],
          priority: 2,
          category: 'Weer & AI',
          phase: null,
        });

      if (taskError) throw taskError;

      toast.success(tx('Taak aangemaakt'));
    } catch (error) {
      devError('Error creating task:', error);
      toast.error(tx('Fout bij aanmaken taak'));
    }
  };

  const handleAcceptSuggestion = async (suggestionId: string) => {
    try {
      await supabase
        .from('ai_suggestions')
        .update({ user_feedback: 'accepted' })
        .eq('id', suggestionId);
      
      toast.success(tx('Feedback opgeslagen'));
      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
    } catch (error) {
      devError('Error accepting suggestion:', error);
      toast.error(tx('Fout bij opslaan feedback'));
    }
  };

  const handleRejectSuggestion = async (suggestionId: string) => {
    try {
      const note = feedbackStates[suggestionId]?.note || null;
      
      await supabase
        .from('ai_suggestions')
        .update({ 
          user_feedback: 'rejected',
          feedback_note: note
        })
        .eq('id', suggestionId);
      
      toast.success(tx('Feedback opgeslagen'));
      setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
    } catch (error) {
      devError('Error rejecting suggestion:', error);
      toast.error(tx('Fout bij opslaan feedback'));
    }
  };

  if (loading) {
    return (
      <Card style={{ 
        backgroundColor: 'hsl(var(--muted))',
        border: '1px solid hsl(var(--border))',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)'
      }}>
        <CardHeader className="pb-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <CardTitle style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '18px',
              fontWeight: 600,
              color: 'hsl(var(--foreground))'
            }}>
              {tx('AI Dagadvies')}
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={onRefresh}
              disabled={loading || !canRefresh}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {tx('Ververs')}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm" style={{ color: 'hsl(var(--muted-foreground))' }}>{tx('Advies wordt gegenereerd...')}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card style={{ 
      backgroundColor: 'hsl(var(--muted))',
      border: '1px solid hsl(var(--border))',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)'
    }}>
      <CardHeader className="pb-4">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <CardTitle style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '18px',
            fontWeight: 600,
            color: 'hsl(var(--foreground))'
          }}>
            {tx('AI Dagadvies')}
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {tx('Ververs')}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {suggestions.map((suggestion) => (
            <div 
              key={suggestion.id}
              className="p-4 rounded-polar-md"
              style={{ 
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))'
              }}
            >
              <h4 className="font-semibold text-base mb-2" style={{ color: 'hsl(var(--foreground))' }}>
                {suggestion.text}
              </h4>
              
              <p className="text-sm mb-3" style={{ color: 'hsl(var(--muted-foreground))' }}>
                {suggestion.reasoning}
              </p>
              
              {feedbackStates[suggestion.id]?.showNote && (
                <Textarea
                  placeholder={tx('Waarom niet relevant? (optioneel)')}
                  value={feedbackStates[suggestion.id]?.note || ''}
                  onChange={(e) => setFeedbackStates(prev => ({
                    ...prev,
                    [suggestion.id]: { ...prev[suggestion.id], note: e.target.value }
                  }))}
                  className="mb-3 min-h-[60px]"
                />
              )}
              
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => handleCreateTask(suggestion.id, suggestion.text, suggestion.reasoning)}
                  style={{ backgroundColor: 'hsl(var(--primary))', color: '#FFFFFF' }}
                  className="rounded-polar-md"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  {tx('Maak Taak')}
                </Button>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleAcceptSuggestion(suggestion.id)}
                  className="rounded-polar-md"
                >
                  <ThumbsUp className="h-4 w-4 mr-1" />
                  {tx('Nuttig')}
                </Button>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (feedbackStates[suggestion.id]?.showNote) {
                      handleRejectSuggestion(suggestion.id);
                    } else {
                      setFeedbackStates(prev => ({
                        ...prev,
                        [suggestion.id]: { showNote: true, note: '' }
                      }));
                    }
                  }}
                  className="rounded-polar-md"
                >
                  <ThumbsDown className="h-4 w-4 mr-1" />
                  {feedbackStates[suggestion.id]?.showNote ? tx('Verstuur') : tx('Niet relevant')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
