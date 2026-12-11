import { taalTag } from '@/i18n/datum';
import { tx, useTaalVersie } from '@/i18n/tx';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Plus, CheckSquare } from 'lucide-react';
import { EmptyState } from '@/components/kitchen/EmptyState';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { devError } from "@/lib/devLog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  frequency: string;
  completed: boolean;
  due_date: string;
  assigned_to: any;
}

export function ServiceTasks() {
  useTaalVersie();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    category: 'service',
    frequency: 'daily',
    due_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('kitchen_tasks')
        .select('*')
        .eq('location', 'Midsland')
        .eq('category', 'service')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      devError('Error fetching tasks:', error);
      toast.error(tx('Kon taken niet laden'));
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (taskId: string, currentStatus: boolean) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('kitchen_tasks')
        .update({
          completed: !currentStatus,
          completed_at: !currentStatus ? new Date().toISOString() : null,
          completed_by: !currentStatus ? user.id : null,
        })
        .eq('id', taskId);

      if (error) throw error;
      
      toast.success(!currentStatus ? tx('Taak voltooid!') : tx('Taak heropend'));
      fetchTasks();
    } catch (error) {
      devError('Error toggling task:', error);
      toast.error(tx('Kon taak niet updaten'));
    }
  };

  const taskSchema = z.object({
    title: z.string().trim().min(1, 'Titel is verplicht').max(200, 'Titel mag maximaal 200 tekens zijn'),
    description: z.string().max(500, 'Beschrijving mag maximaal 500 tekens zijn').optional(),
  });

  const createTask = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const validation = taskSchema.safeParse({ 
        title: newTask.title,
        description: newTask.description 
      });
      
      if (!validation.success) {
        toast.error(validation.error.errors[0].message);
        return;
      }

      const { error } = await supabase
        .from('kitchen_tasks')
        .insert({
          ...newTask,
          title: validation.data.title,
          description: validation.data.description || '',
          location: 'Midsland',
          created_by: user.id,
        });

      if (error) throw error;

      toast.success(tx('Taak aangemaakt!'));
      setDialogOpen(false);
      setNewTask({
        title: '',
        description: '',
        category: 'service',
        frequency: 'daily',
        due_date: new Date().toISOString().split('T')[0],
      });
      fetchTasks();
    } catch (error) {
      devError('Error creating task:', error);
      toast.error(tx('Kon taak niet aanmaken'));
    }
  };

  const getCategoryColor = (category: string) => {
    return 'bg-green-100 text-green-600';
  };

  if (loading) {
    return <div className="text-center py-8">{tx('Laden...')}</div>;
  }

  const todayTasks = tasks.filter(
    (task) => task.due_date === new Date().toISOString().split('T')[0]
  );

  const allTasks = tasks;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary-hover">
              <Plus className="h-4 w-4 mr-2" />
              {tx('Nieuwe taak')}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{tx('Nieuwe taak aanmaken')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">{tx('Titel')}</Label>
                <Input
                  id="title"
                  value={newTask.title}
                  onChange={(e) =>
                    setNewTask({ ...newTask, title: e.target.value })
                  }
                  placeholder={tx('Bijv. Tafels dekken')}
                />
              </div>
              <div>
                <Label htmlFor="description">{tx('Beschrijving')}</Label>
                <Textarea
                  id="description"
                  value={newTask.description}
                  onChange={(e) =>
                    setNewTask({ ...newTask, description: e.target.value })
                  }
                  placeholder={tx('Extra details...')}
                />
              </div>
              <div>
                <Label htmlFor="frequency">{tx('Frequentie')}</Label>
                <Select
                  value={newTask.frequency}
                  onValueChange={(value) =>
                    setNewTask({ ...newTask, frequency: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">{tx('Dagelijks')}</SelectItem>
                    <SelectItem value="weekly">{tx('Wekelijks')}</SelectItem>
                    <SelectItem value="monthly">{tx('Maandelijks')}</SelectItem>
                    <SelectItem value="once">{tx('Eenmalig')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="due_date">{tx('Datum')}</Label>
                <Input
                  id="due_date"
                  type="date"
                  value={newTask.due_date}
                  onChange={(e) =>
                    setNewTask({ ...newTask, due_date: e.target.value })
                  }
                />
              </div>
              <Button onClick={createTask} className="w-full">
                {tx('Taak aanmaken')}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="today" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 bg-card">
          <TabsTrigger value="today">{tx('Vandaag')}</TabsTrigger>
          <TabsTrigger value="all">{tx('Alle taken')}</TabsTrigger>
        </TabsList>

        <TabsContent value="today">
          {todayTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={tx('Geen taken vandaag')}
              description={tx('Alle taken zijn voltooid of er zijn geen taken voor vandaag')}
            />
          ) : (
            <div className="space-y-3">
              {todayTasks.map((task) => (
                <Card
                  key={task.id}
                  className={`p-4 bg-card shadow-sm ${
                    task.completed ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={task.completed}
                      className="mt-1"
                      onCheckedChange={() => toggleTask(task.id, task.completed)}
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <h3
                          className={`font-semibold text-foreground ${
                            task.completed ? 'line-through' : ''
                          }`}
                        >
                          {task.title}
                        </h3>
                        <Badge className={getCategoryColor(task.category)}>
                          {tx('Bediening')}
                        </Badge>
                      </div>
                      {task.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {task.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="capitalize">{task.frequency}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="all">
          {allTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={tx('Geen taken')}
              description={tx('Er zijn nog geen taken toegevoegd')}
            />
          ) : (
            <div className="space-y-3">
              {allTasks.map((task) => (
                <Card
                  key={task.id}
                  className={`p-4 bg-card shadow-sm ${
                    task.completed ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={task.completed}
                      className="mt-1"
                      onCheckedChange={() => toggleTask(task.id, task.completed)}
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <h3
                          className={`font-semibold text-foreground ${
                            task.completed ? 'line-through' : ''
                          }`}
                        >
                          {task.title}
                        </h3>
                        <Badge className={getCategoryColor(task.category)}>
                          {tx('Bediening')}
                        </Badge>
                      </div>
                      {task.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {task.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {task.due_date && (
                          <span>
                            📅 {new Date(task.due_date).toLocaleDateString(taalTag())}
                          </span>
                        )}
                        <span className="capitalize">{task.frequency}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}