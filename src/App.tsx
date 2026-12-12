import { KeukenKassaGuard } from '@/components/KeukenKassaGuard';
import { tx, useTaalVersie } from '@/i18n/tx';
import { TaalTerugval } from '@/components/TaalKeuze';
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { RequireManager } from "@/components/RequireManager";
import { RequireOwner } from "@/components/RequireOwner";
import { RequireMtLid } from "@/components/RequireMtLid";
import { UserLocationProvider, useUserLocation } from "@/contexts/UserLocationContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Dashboard from "./pages/Dashboard";
import FohModule from "./pages/foh/FohModule";
import FohAnalytics from "./pages/foh/FohAnalytics";
import TakenBeheer from "./pages/TakenBeheer";
import TakenAdmin from "./pages/TakenAdmin";
import Kassatelling from "./pages/Kassatelling";
import VoorraadBestellen from "./pages/voorraad/Bestellen";
import VoorraadOnderweg from "./pages/voorraad/Onderweg";
import VoorraadStand from "./pages/voorraad/Stand";
import Settings from "./pages/Settings";
import StyleGuide from "./pages/StyleGuide";
import DesignPreview from "./pages/DesignPreview";
import DesignSystem from "./pages/DesignSystem";
import DesignSystemVoorbeeld from "./pages/DesignSystemVoorbeeld";
import KasControle from "./pages/KasControle";
import Recipes from "./pages/kitchen/Recipes";
import Gerechten from "./pages/kitchen/Gerechten";
import RecipeDetail from "./pages/kitchen/RecipeDetail";
import RecipeForm from "./pages/kitchen/RecipeForm";
import Ingredienten from "./pages/kitchen/Ingredienten";
import SnelPrinten from "./pages/kitchen/SnelPrinten";
import MepPlanning from "./pages/kitchen/MepPlanning";
import MepDag from "./pages/kitchen/MepDag";
import MepWeek from "./pages/kitchen/MepWeek";
import MepInstellingen from "./pages/settings/MepInstellingen";
import KetenBeheer from "./pages/settings/KetenBeheer";
import Eilandbezorger from "./pages/cijfers/Eilandbezorger";
import KoelwerkbankIndeling from "./pages/settings/KoelwerkbankIndeling";

import MepBeheer from "./pages/kitchen/MepBeheer";
import Bestelbord from "./pages/kitchen/Bestelbord";
import InterneLeveringV2Voorbeeld from "./pages/kitchen/InterneLeveringV2Voorbeeld";
// HR Module
import { HrInbox, ApplicantDetail, ApplicantForm, HousingPlanner, HousingForm } from "./pages/hr";
// Maintenance Module
import Onderhoud from "./pages/maintenance/Onderhoud";
// Personeel Module
import PersoneelLayout from "./pages/personeel/PersoneelLayout";
import Tijdlijn from "./pages/personeel/Tijdlijn";
import Wonen from "./pages/personeel/Wonen";
import WonenDetail from "./pages/personeel/WonenDetail";
import Collegas from "./pages/personeel/Collegas";
import PersoneelSettings from "./pages/personeel/PersoneelSettings";
import SetPassword from "./pages/auth/SetPassword";
import Team from "./pages/settings/Team";
import Bronnen from "./pages/settings/Bronnen";
import Cijfers from "./pages/Cijfers";
import LightspeedCallback from "./pages/LightspeedCallback";
import MtPunt from "./pages/MtPunt";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { supabase } from "@/integrations/supabase/client";
import { focusManager } from "@tanstack/react-query";
import { abortAlles, herstelOfHerlaad, zorgVoorSessie } from "@/lib/appWake";
import { useEffect } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 15_000),
      refetchOnWindowFocus: true,
      staleTime: 30_000,
    },
    mutations: { retry: 1, retryDelay: 1_000 },
  },
});

/** Haalt data vers op zodra een tablet uit de slaapstand komt of de wifi terug is. */
function useVersHouden() {
  useEffect(() => {
    let laatsteSync = 0;

    const sync = () => {
      const zichtbaar = document.visibilityState === "visible";
      focusManager.setFocused(zichtbaar);

      if (!zichtbaar) {
        // Achtergrond: geen refresh-timers laten tikken op een bevroren tablet
        // en lopende verzoeken afbreken, anders blijven ze straks hangen.
        try { supabase.auth.stopAutoRefresh(); } catch { /* niets */ }
        try { queryClient.cancelQueries(); } catch { /* niets */ }
        abortAlles();
        return;
      }

      // Terug op de voorgrond: sleutel en live-verbinding stil herstellen.
      try { supabase.auth.startAutoRefresh(); } catch { /* niets */ }
      void herstelOfHerlaad().then(() => {
        // Niet vaker dan eens per 30 seconden, en alleen de gegevens van het
        // scherm waar iemand op staat.
        if (Date.now() - laatsteSync < 30_000) return;
        laatsteSync = Date.now();
        queryClient.invalidateQueries({ type: "active" });
      });
    };

    // Warm blijven tijdens dienst: lichte controle zolang het scherm aanstaat.
    const warm = setInterval(() => {
      if (document.visibilityState === "visible") void zorgVoorSessie();
    }, 4 * 60_000);

    document.addEventListener("visibilitychange", sync);
    window.addEventListener("online", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      clearInterval(warm);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("online", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
}


const RequireMepLocation = ({ children }: { children: ReactNode }) => {
  useTaalVersie();
  const { userLocation, loading } = useUserLocation();
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">{tx('Laden...')}</div>
      </div>
    );
  }
  if (userLocation !== 'West' && userLocation !== 'Midsland') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

const App = () => {
  useVersHouden();
  return (
  <ErrorBoundary>
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <UserLocationProvider>
          <ThemeProvider>
            <TooltipProvider>
              <Toaster />
              <TaalTerugval />
              <Sonner />
            <Routes>
            {/* Auth routes */}
            <Route path="/" element={<Auth />} />
            <Route path="/auth/callback" element={<SetPassword />} />
            <Route path="/auth/set-password" element={<SetPassword />} />
            
            {/* Main module routes - all with sidebar */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            /> 
            <Route
              path="/taken-bediening" 
              element={
                <ProtectedRoute>
                  <FohModule />
                </ProtectedRoute>
              } 
            />
            <Route
              path="/taken/beheer"
              element={
                <ProtectedRoute>
                  <TakenBeheer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/taken/admin"
              element={
                <ProtectedRoute>
                  <TakenAdmin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/taken-analyse" 
              element={
                <ProtectedRoute>
                  <FohAnalytics />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/kassatelling"
              element={
                <ProtectedRoute>
                  <KeukenKassaGuard><Kassatelling /></KeukenKassaGuard>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/voorraad" 
              element={
                <ProtectedRoute>
                  <VoorraadBestellen />
                </ProtectedRoute>
              } 
            />
            <Route
              path="/voorraad/onderweg"
              element={
                <ProtectedRoute>
                  <VoorraadOnderweg />
                </ProtectedRoute>
              }
            />
            <Route
              path="/voorraad/stand"
              element={
                <ProtectedRoute>
                  <VoorraadStand />
                </ProtectedRoute>
              }
            />
            <Route path="/bestelronde" element={<Navigate to="/voorraad" replace />} />
            <Route path="/inkooporders" element={<Navigate to="/voorraad/onderweg" replace />} />
            <Route 
              path="/settings" 
              element={
                <ProtectedRoute>
                  <RequireOwner>
                    <Settings />
                  </RequireOwner>
                </ProtectedRoute>
              } 
            />
            <Route
              path="/settings/team"
              element={
                <ProtectedRoute>
                  <RequireOwner>
                    <Team />
                  </RequireOwner>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings/bronnen"
              element={
                <ProtectedRoute>
                  <RequireOwner>
                    <Bronnen />
                  </RequireOwner>
                </ProtectedRoute>
              }
            />
            <Route path="/internal-orders" element={<Navigate to="/voorraad" replace />} />
            <Route path="/midsland-bestellingen" element={<Navigate to="/voorraad/onderweg" replace />} />
            <Route 
              path="/style-guide" 
              element={
                <ProtectedRoute>
                  <StyleGuide />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/design-preview" 
              element={
                <ProtectedRoute>
                  <DesignPreview />
                </ProtectedRoute>
              } 
            />
            {/* Public Design System route - no login needed */}
            <Route path="/design-system" element={<DesignSystem />} />
            <Route path="/design-system/voorbeeld" element={<DesignSystemVoorbeeld />} />

            {/* Kas-controle — alleen managers/owners/admins */}
            <Route
              path="/kas-controle"
              element={
                <ProtectedRoute>
                  <KeukenKassaGuard><RequireManager>
                    <KasControle />
                  </RequireManager></KeukenKassaGuard>
                </ProtectedRoute>
              }
            />

            {/* Cijfers — owner-only (embryo: alleen koppelingen; dashboard volgt) */}
            <Route
              path="/cijfers"
              element={
                <ProtectedRoute>
                  <RequireOwner>
                    <Cijfers />
                  </RequireOwner>
                </ProtectedRoute>
              }
            />
            <Route
              path="/lightspeed/callback"
              element={
                <ProtectedRoute>
                  <RequireOwner>
                    <LightspeedCallback />
                  </RequireOwner>
                </ProtectedRoute>
              }
            />

            {/* Receptenmodule */}
            <Route path="/kitchen/recipes" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
            <Route path="/kitchen/recipes/nieuw" element={<ProtectedRoute><RecipeForm /></ProtectedRoute>} />
            <Route path="/kitchen/recipes/:id" element={<ProtectedRoute><RecipeDetail /></ProtectedRoute>} />
            <Route path="/kitchen/recipes/:id/bewerken" element={<ProtectedRoute><RecipeForm /></ProtectedRoute>} />
            <Route path="/kitchen/ingredienten" element={<ProtectedRoute><Ingredienten /></ProtectedRoute>} />
            <Route path="/kitchen/gerechten" element={<ProtectedRoute><Gerechten /></ProtectedRoute>} />
            <Route path="/kitchen/mep" element={<ProtectedRoute><MepDag /></ProtectedRoute>} />
            <Route path="/kitchen/mep/week" element={<ProtectedRoute><RequireMepLocation><MepWeek /></RequireMepLocation></ProtectedRoute>} />
            <Route path="/kitchen/mep/oud" element={<ProtectedRoute><RequireMepLocation><MepPlanning /></RequireMepLocation></ProtectedRoute>} />
            <Route path="/kitchen/mep/beheer" element={<ProtectedRoute><RequireMepLocation><MepBeheer /></RequireMepLocation></ProtectedRoute>} />
            <Route path="/kitchen/bestelbord" element={<ProtectedRoute><Bestelbord /></ProtectedRoute>} />
            <Route path="/mt-punt" element={<ProtectedRoute><RequireMtLid><MtPunt /></RequireMtLid></ProtectedRoute>} />
            <Route path="/settings/mep" element={<ProtectedRoute><MepInstellingen /></ProtectedRoute>} />
            <Route path="/cijfers/eilandbezorger" element={<ProtectedRoute><RequireManager><Eilandbezorger /></RequireManager></ProtectedRoute>} />
            <Route path="/settings/keten" element={<ProtectedRoute><RequireManager><KetenBeheer /></RequireManager></ProtectedRoute>} />
            <Route path="/settings/koelwerkbank" element={<ProtectedRoute><RequireManager><KoelwerkbankIndeling /></RequireManager></ProtectedRoute>} />

            <Route path="/kitchen/snel-printen" element={<ProtectedRoute><SnelPrinten /></ProtectedRoute>} />


            
            
            {/* Maintenance Module */}
            <Route
              path="/onderhoud"
              element={
                <ProtectedRoute>
                  <Onderhoud />
                </ProtectedRoute>
              }
            />

            {/* HR Module Routes */}
            <Route 
              path="/hr" 
              element={
                <ProtectedRoute>
                  <HrInbox />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/hr/applicants/new" 
              element={
                <ProtectedRoute>
                  <ApplicantForm />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/hr/applicants/:id" 
              element={
                <ProtectedRoute>
                  <ApplicantDetail />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/hr/housing" 
              element={
                <ProtectedRoute>
                  <HousingPlanner />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/hr/housing/new" 
              element={
                <ProtectedRoute>
                  <HousingForm />
                </ProtectedRoute>
              } 
            />
            
            {/* Personeel Module — manager-only */}
            <Route
              path="/personeel"
              element={
                <ProtectedRoute>
                  <RequireManager>
                    <PersoneelLayout />
                  </RequireManager>
                </ProtectedRoute>
              }
            >
              <Route index element={<Tijdlijn />} />
              <Route path="wonen" element={<Wonen />} />
              <Route path="wonen/:id" element={<WonenDetail />} />
              <Route path="collegas" element={<Collegas />} />
              <Route path="settings" element={<PersoneelSettings />} />
            </Route>

            {import.meta.env.DEV && <Route path="/preview/interne-levering-v2" element={<InterneLeveringV2Voorbeeld />} />}
            {/* Catch-all route */}
            <Route path="*" element={<NotFound />} />
            </Routes>
            </TooltipProvider>
          </ThemeProvider>
        </UserLocationProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
  </ErrorBoundary>
  );
};

export default App;
