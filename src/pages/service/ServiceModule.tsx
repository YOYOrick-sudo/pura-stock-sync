import { tx, useTaalVersie } from '@/i18n/tx';
import { KitchenLayout } from '@/components/kitchen/KitchenLayout';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ServiceTasks } from '@/components/service/ServiceTasks';
import { ServiceStaff } from '@/components/service/ServiceStaff';

export default function ServiceModule() {
  useTaalVersie();
  return (
    <KitchenLayout title={tx('Bediening')} subtitle={tx('Taken & Medewerkers - Foodbar')}>
      <Tabs defaultValue="tasks" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 bg-card">
          <TabsTrigger value="tasks">{tx('Taken')}</TabsTrigger>
          <TabsTrigger value="staff">{tx('Medewerkers')}</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks">
          <ServiceTasks />
        </TabsContent>

        <TabsContent value="staff">
          <ServiceStaff />
        </TabsContent>
      </Tabs>
    </KitchenLayout>
  );
}