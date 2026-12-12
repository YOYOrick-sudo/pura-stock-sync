import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { kasGeblokkeerd } from '@/lib/keukenKassa';
/** Never mount cash readers until the location is resolved and this device permits them. */
export function KeukenKassaGuard({ children }: { children: ReactNode }) {
  const { userLocation, loading } = useUserLocation();
  const modus = useTakenApparaat();
  if (loading || !userLocation) return null;
  if (kasGeblokkeerd(userLocation, modus)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
