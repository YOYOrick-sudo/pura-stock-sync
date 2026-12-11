import { tx, useTaalVersie } from '@/i18n/tx';
import { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import { Plus } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { PersonModal } from "@/components/personeel/PersonModal";
import { PincodeNumpad } from "@/components/PincodeNumpad";
import { copy } from "@/lib/personeel-copy";

const TABS = [
  { to: "/personeel", get label() { return copy.tijdlijn; }, end: true },
  { to: "/personeel/wonen", get label() { return copy.wonen; } },
  { to: "/personeel/collegas", get label() { return copy.collegas; } },
  { to: "/personeel/settings", get label() { return copy.settings; } },
];

const PIN_CODE = "0000";
const PIN_KEY = "personeel_unlocked";

export default function PersoneelLayout() {
  useTaalVersie();
  const isMobile = useIsMobile();
  const [showNewModal, setShowNewModal] = useState(false);
  const [unlocked, setUnlocked] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(PIN_KEY) === "true"
  );

  const handlePin = (pin: string): boolean => {
    if (pin === PIN_CODE) {
      sessionStorage.setItem(PIN_KEY, "true");
      setUnlocked(true);
      return true;
    }
    return false;
  };

  if (!unlocked) {
    return (
      <SidebarLayout hideHeader>
        <div className="min-h-[70vh] flex items-center justify-center p-4 animate-fade-in">
          <PincodeNumpad title={tx('Planning')} onSubmit={handlePin} />
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout hideHeader>
      <div className={isMobile
        // Telefoon: precies de main-marge terugnemen (px 1rem+safe, pt-2), zodat niets wegvalt.
        ? "min-h-full bg-background -mx-[calc(1rem+var(--safe-left))] -mt-2 min-w-0 overflow-hidden"
        : "min-h-full bg-background -m-6 md:-mx-10 md:-my-8 lg:-mx-16 lg:-my-8 min-w-0 overflow-hidden"}>
        <div className="border-b border-border bg-card">
          <div className={isMobile ? 'px-4 md:px-10 lg:px-16 pt-4 min-w-0' : 'px-6 md:px-10 lg:px-16 pt-4'}>
            <div className={isMobile ? 'flex flex-wrap items-center justify-between mb-3 gap-3' : 'flex items-center justify-between mb-3 gap-3'}>
              <h1 className="text-2xl font-semibold">{copy.module}</h1>
              <Button
                size="sm"
                onClick={() => setShowNewModal(true)}
                className={isMobile ? 'rounded-polar-lg min-h-11 min-w-11' : 'rounded-[14px]'}
              >
                <Plus className="h-4 w-4 mr-2" />
                {copy.nieuweCollega}
              </Button>
            </div>
            <nav className="flex gap-1 overflow-x-auto">
              {TABS.map(t => (
                <NavLink
                  key={t.to}
                  to={t.to}
                  end={t.end}
                  className={({ isActive }) =>
                    `${isMobile ? 'min-h-11 min-w-11 inline-flex items-center shrink-0 ' : ''}px-4 py-2 rounded-t-[12px] text-sm font-medium whitespace-nowrap transition ${
                      isActive
                        ? "bg-background text-foreground border-b-2 border-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  {t.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
        <div className={isMobile ? 'px-4 md:px-10 lg:px-16 py-4 md:py-8 min-w-0 max-w-full' : 'px-6 md:px-10 lg:px-16 py-6 md:py-8 min-w-0'}>
          <Outlet />
        </div>

        {showNewModal && (
          <PersonModal open={showNewModal} onClose={() => setShowNewModal(false)} />
        )}
      </div>
    </SidebarLayout>
  );
}
