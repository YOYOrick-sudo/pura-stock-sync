import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Package, Calculator, LogOut, CheckSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import WaveBackground from "@/components/WaveBackground";
import logoGreen from "@/assets/pura-vida-logo-official.png";
import { useUserLocation } from "@/contexts/UserLocationContext";
import { devError } from "@/lib/devLog";
const HomeHub = () => {
  const mt = useMidslandVertaling();

  const navigate = useNavigate();
  const { userLocation } = useUserLocation();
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
  return <div className="min-h-screen bg-background flex items-center justify-center p-4 relative">
      <WaveBackground />
      
      {/* Logout button */}
      <Button onClick={handleLogout} variant="ghost" size="default" className="absolute top-4 right-4 text-foreground/70 hover:text-foreground z-10">
        <LogOut className="h-6 w-6" />
      </Button>

      <Card className="p-5 space-y-4 bg-card/80 backdrop-blur-sm shadow-md max-w-sm md:max-w-md w-full animate-fade-in">
        {/* Logo */}
        <div className="flex justify-center mb-4">
          <img src={logoGreen} alt={mt("Pura Vida")} className="h-20" />
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-center text-foreground mb-6">{mt("\n          Dashboard\n        ")}</h2>
        
        {/* Buttons */}
        <div className="flex flex-col gap-3 w-full">
          {/* FOH Taken tile - EERSTE en voor ALLE users */}
          <Button size="default" className="h-16 text-base font-semibold" onClick={() => navigate('/foh')}>
            <CheckSquare className="mr-3 h-7 w-7" />{mt("\n            Bediening Taken\n          ")}</Button>
          
          {/* Kassatelling tile - TWEEDE optie */}
          <Button size="default" variant="secondary" className="h-16 text-base" onClick={() => navigate('/kassa')}>
            <Calculator className="mr-3 h-7 w-7" />{mt("\n            Kassatelling\n          ")}</Button>

          {/* Voorraad tile - alleen West, DERDE optie */}
          {userLocation === 'West' && <Button size="default" variant="outline" className="h-16 text-base" onClick={() => navigate('/voorraad')}>
              <Package className="mr-3 h-7 w-7" />{mt("\n              Voorraadregistratie\n            ")}</Button>}
        </div>
      </Card>
    </div>;
};
export default HomeHub;