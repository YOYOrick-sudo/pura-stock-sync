import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { SidebarLayout } from '@/components/SidebarLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogOut, Users, ChevronRight, Database, ChefHat, Package } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { devError } from "@/lib/devLog";
import { useRole } from '@/hooks/useRole';
import { MtLedenUitnodigen } from '@/components/MtLedenUitnodigen';
import { useIsMobile } from '@/hooks/use-mobile';

export default function Settings() {
  const mt = useMidslandVertaling();

  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { displayLocation } = useUserLocation();
  const { isOwner } = useRole();
  const [userEmail, setUserEmail] = useState<string>('');

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || '');
      }
    };
    fetchUserData();
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast.success(mt("Uitgelogd"));
      navigate('/');
    } catch (error) {
      devError('Logout error:', error);
      toast.error(mt("Uitloggen mislukt"));
    }
  };

  return (
    <SidebarLayout>
      <div className={isMobile ? 'space-y-4 min-w-0 max-w-full [&_.p-6]:p-4 [&_button]:min-h-11 [&_button]:min-w-11 [&_input]:min-h-11 [&_input]:min-w-0 [&_input]:text-base [&_svg]:shrink-0 [&_a>div]:min-h-11 [&_a>div]:gap-2 [&_a>div>div]:min-w-0 [&_a>div>div]:flex-1 [&_a>div>div>div]:min-w-0 [&_a>div>div>div]:flex-1 [&_a>div>div>div>div]:truncate [&_.justify-between]:gap-2 [&_.justify-between>span:last-child]:min-w-0 [&_.justify-between>span:last-child]:truncate' : 'max-w-7xl mx-auto space-y-6'}>

        <div className="grid gap-4 max-w-2xl">
          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4">{mt("Gebruikersinformatie")}</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{mt("Email:")}</span>
                <span className="font-medium">{userEmail}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{mt("Locatie:")}</span>
                <span className="font-medium">{displayLocation}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4">{mt("Beheer")}</h3>
            <Link to="/settings/team">
              <div className="flex items-center justify-between p-3 rounded-polar-md hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium">{mt("Team")}</div>
                    <div className="text-sm text-muted-foreground">{mt("Teamleden uitnodigen en rollen beheren")}</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
            <Link to="/settings/bronnen">
              <div className="flex items-center justify-between p-3 rounded-polar-md hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium">{mt("Bronnen & sync")}</div>
                    <div className="text-sm text-muted-foreground">{mt("Lightspeed & Eitje koppelingen, sync-status en handmatig triggeren")}</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
            <Link to="/settings/mep">
              <div className="flex items-center justify-between p-3 rounded-polar-md hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-3">
                  <ChefHat className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium">{mt("Mise-en-place")}</div>
                    <div className="text-sm text-muted-foreground">{mt("Templates, handelingen en open dagen per vestiging")}</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
            <Link to="/settings/keten">
              <div className="flex items-center justify-between p-3 rounded-polar-md hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-3">
                  <Package className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium">{mt("Voorraadketen")}</div>
                    <div className="text-sm text-muted-foreground">{mt("Artikelen per vestiging, leveranciers, interne leverdagen en methodes")}</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
          </Card>

          {isOwner && <MtLedenUitnodigen />}

          <Card className="p-6">
            <h3 className="font-semibold text-lg mb-4">{mt("Account")}</h3>
            <Button 
              onClick={handleLogout} 
              variant="destructive"
              className="w-full"
            >
              <LogOut className="mr-2 h-4 w-4" />{mt("\n              Uitloggen\n            ")}</Button>
          </Card>
        </div>
      </div>
    </SidebarLayout>
  );
}
