import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useProject } from "@/contexts/ProjectContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Plus, 
  Calendar, 
  Target, 
  CheckCircle2, 
  AlertTriangle, 
  Clock,
  TrendingUp 
} from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const milestoneSchema = z.object({
  name: z.string().min(1, "Milestone name is required"),
  status: z.enum(["PLANNED", "AT_RISK", "ACHIEVED"]),
  due_date: z.string().optional(),
  notes: z.string().optional(),
});

type MilestoneFormData = z.infer<typeof milestoneSchema>;

interface Milestone {
  id: string;
  name: string;
  status: string;
  due_date?: string;
  notes?: string;
  created_at: string;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "ACHIEVED":
      return "bg-status-done text-foreground";
    case "AT_RISK":
      return "bg-status-blocked text-foreground";
    default:
      return "bg-status-backlog text-foreground";
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case "ACHIEVED":
      return CheckCircle2;
    case "AT_RISK":
      return AlertTriangle;
    default:
      return Clock;
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "ACHIEVED":
      return "Achieved";
    case "AT_RISK":
      return "At Risk";
    default:
      return "Planned";
  }
};

export default function Milestones() {
  const { currentProject } = useProject();
  const { toast } = useToast();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const form = useForm<MilestoneFormData>({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      name: "",
      status: "PLANNED",
      due_date: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (currentProject) {
      loadMilestones();
    }
  }, [currentProject]);

  const loadMilestones = async () => {
    if (!currentProject) return;

    try {
      const { data, error } = await supabase
        .from('milestones')
        .select('*')
        .eq('project_id', currentProject.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMilestones(data || []);
    } catch (error) {
      console.error('Error loading milestones:', error);
      toast({
        title: "Error",
        description: "Failed to load milestones",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: MilestoneFormData) => {
    if (!currentProject) return;

    try {
      const { error } = await supabase.from('milestones').insert([{
        project_id: currentProject.id,
        name: data.name,
        status: data.status,
        due_date: data.due_date || null,
        notes: data.notes || null,
      }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Milestone added successfully",
      });

      form.reset();
      setIsDialogOpen(false);
      loadMilestones();
    } catch (error) {
      console.error('Error creating milestone:', error);
      toast({
        title: "Error",
        description: "Failed to create milestone",
        variant: "destructive",
      });
    }
  };

  if (!currentProject) {
    return <div>Please select a project</div>;
  }

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Project Milestones</h1>
          <p className="text-muted-foreground">
            Track key outcomes and deliverables for your farm development project
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-soft">
              <Plus className="mr-2 h-4 w-4" />
              Add Milestone
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Milestone</DialogTitle>
              <DialogDescription>
                Add a new milestone to track project progress.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Milestone Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter milestone name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="PLANNED">Planned</SelectItem>
                          <SelectItem value="AT_RISK">At Risk</SelectItem>
                          <SelectItem value="ACHIEVED">Achieved</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="due_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Additional notes..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Add Milestone</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Milestone Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Milestones</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{milestones.length}</div>
            <p className="text-xs text-muted-foreground">Project outcomes</p>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">At Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {milestones.filter(m => m.status === "AT_RISK").length}
            </div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Achieved</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {milestones.filter(m => m.status === "ACHIEVED").length}
            </div>
            <p className="text-xs text-muted-foreground">Completed</p>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Planned</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {milestones.filter(m => m.status === "PLANNED").length}
            </div>
            <p className="text-xs text-muted-foreground">Not started</p>
          </CardContent>
        </Card>
      </div>

      {/* Milestone Timeline */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Milestone Timeline</h2>
        
        {isLoading ? (
          <div>Loading...</div>
        ) : milestones.length === 0 ? (
          <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="text-center text-muted-foreground">
                No milestones yet. Add your first milestone to get started.
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {milestones.map((milestone, index) => {
              const StatusIcon = getStatusIcon(milestone.status);
              const isLast = index === milestones.length - 1;
              
              return (
                <div key={milestone.id} className="relative">
                  {/* Timeline line */}
                  {!isLast && (
                    <div className="absolute left-6 top-12 w-0.5 h-32 bg-border"></div>
                  )}
                  
                  <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm ml-16 relative">
                    {/* Timeline dot */}
                    <div className="absolute -left-16 top-6 w-12 h-12 rounded-full bg-card border-2 border-border flex items-center justify-center shadow-soft">
                      <StatusIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <CardTitle className="text-lg">{milestone.name}</CardTitle>
                          <CardDescription>
                            Created: {new Date(milestone.created_at).toLocaleDateString()}
                          </CardDescription>
                        </div>
                        <Badge className={getStatusColor(milestone.status)} variant="secondary">
                          {getStatusLabel(milestone.status)}
                        </Badge>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      {milestone.due_date && (
                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>Due: {new Date(milestone.due_date).toLocaleDateString()}</span>
                        </div>
                      )}
                      
                      {milestone.notes && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium">Notes:</h4>
                          <p className="text-sm text-muted-foreground bg-secondary/30 p-3 rounded-lg">
                            {milestone.notes}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}