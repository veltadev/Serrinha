import { useState, useEffect } from "react";
import { useProject } from "@/contexts/ProjectContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Calendar, 
  User, 
  Flag, 
  MoreHorizontal,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Circle
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  owner?: string;
  status: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE';
  start_date?: string;
  due_date?: string;
  completion_date?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category?: string;
  created_at: string;
  updated_at: string;
}

const statusColumns = [
  { id: "BACKLOG", title: "Backlog", icon: Circle, color: "status-backlog" },
  { id: "TODO", title: "To Do", icon: Clock, color: "status-todo" },
  { id: "IN_PROGRESS", title: "In Progress", icon: Clock, color: "status-progress" },
  { id: "BLOCKED", title: "Blocked", icon: AlertTriangle, color: "status-blocked" },
  { id: "DONE", title: "Done", icon: CheckCircle2, color: "status-done" }
];

const getStatusColor = (status: string) => {
  switch (status) {
    case "DONE":
      return "bg-status-done text-foreground";
    case "IN_PROGRESS":
      return "bg-status-progress text-foreground";
    case "BLOCKED":
      return "bg-status-blocked text-foreground";
    case "TODO":
      return "bg-status-todo text-foreground";
    default:
      return "bg-status-backlog text-foreground";
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "CRITICAL":
      return "bg-priority-critical text-foreground";
    case "HIGH":
      return "bg-priority-high text-foreground";
    case "MEDIUM":
      return "bg-priority-medium text-foreground";
    default:
      return "bg-priority-low text-foreground";
  }
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case "Licensing":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "Renovation":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "Water":
      return "bg-cyan-100 text-cyan-800 border-cyan-200";
    case "Operations":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export default function Tasks() {
  const { currentProject } = useProject();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    owner: "",
    priority: "MEDIUM" as const,
    category: "",
    start_date: "",
    due_date: ""
  });

  const loadTasks = async () => {
    if (!currentProject) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('project_id', currentProject.id)
      .order('created_at', { ascending: false });

    if (error) {
      toast({
        title: "Error loading tasks",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setTasks(data || []);
    setLoading(false);
  };

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !formData.title.trim()) return;

    const { data, error } = await supabase
      .from('tasks')
      .insert([{
        project_id: currentProject.id,
        title: formData.title,
        description: formData.description || null,
        owner: formData.owner || null,
        priority: formData.priority,
        category: formData.category || null,
        start_date: formData.start_date || null,
        due_date: formData.due_date || null,
        status: 'TODO'
      }])
      .select()
      .single();

    if (error) {
      toast({
        title: "Error creating task",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setTasks([data, ...tasks]);
    setIsDialogOpen(false);
    setFormData({
      title: "",
      description: "",
      owner: "",
      priority: "MEDIUM",
      category: "",
      start_date: "",
      due_date: ""
    });

    toast({
      title: "Task created",
      description: "Task added successfully"
    });
  };

  const updateTaskStatus = async (taskId: string, newStatus: Task['status']) => {
    const { error } = await supabase
      .from('tasks')
      .update({ status: newStatus })
      .eq('id', taskId);

    if (error) {
      toast({
        title: "Error updating task",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setTasks(tasks.map(task => 
      task.id === taskId ? { ...task, status: newStatus } : task
    ));
  };

  useEffect(() => {
    loadTasks();
  }, [currentProject]);

  const getTasksByStatus = (status: string) => {
    return tasks.filter(task => task.status === status);
  };

  if (!currentProject) {
    return (
      <div className="p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">No Project Selected</h1>
          <p className="text-muted-foreground">Please select a project to view tasks.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Task Management</h1>
          <p className="text-muted-foreground">
            Track and manage all project tasks across different categories
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-soft">
              <Plus className="mr-2 h-4 w-4" />
              Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create New Task</DialogTitle>
              <DialogDescription>
                Add a new task to your project. Fill in the details below.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={createTask} className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Task Title</Label>
                <Input 
                  id="title" 
                  placeholder="e.g., Submit licensing application"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description" 
                  placeholder="Describe the task in detail..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    placeholder="e.g., Licensing, Renovation"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select 
                    value={formData.priority} 
                    onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="CRITICAL">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="owner">Owner</Label>
                  <Input 
                    id="owner" 
                    placeholder="Task owner"
                    value={formData.owner}
                    onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="dueDate">Due Date</Label>
                  <Input 
                    id="dueDate" 
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input 
                  id="startDate" 
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Create Task
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Task Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {statusColumns.map((column) => {
          const Icon = column.icon;
          const count = getTasksByStatus(column.id).length;
          return (
            <Card key={column.id} className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-sm">{column.title}</span>
                </div>
                <div className="text-2xl font-bold mt-2">{count}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 min-h-[600px]">
        {statusColumns.map((column) => {
          const Icon = column.icon;
          const columnTasks = getTasksByStatus(column.id);
          
          return (
            <div key={column.id} className="space-y-4">
              <div className="flex items-center space-x-2 sticky top-0 bg-background/80 backdrop-blur-sm p-2 rounded-lg border border-border">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold text-sm">{column.title}</h3>
                <Badge variant="secondary" className="ml-auto">
                  {columnTasks.length}
                </Badge>
              </div>
              
              <div className="space-y-3">
                {columnTasks.map((task) => (
                  <Card key={task.id} className="shadow-soft border-border bg-card/90 backdrop-blur-sm hover:shadow-strong transition-all cursor-pointer">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <h4 className="font-medium text-sm leading-tight">{task.title}</h4>
                        <Select
                          value={task.status}
                          onValueChange={(value: any) => updateTaskStatus(task.id, value)}
                        >
                          <SelectTrigger className="h-6 w-20 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {statusColumns.map((status) => (
                              <SelectItem key={status.id} value={status.id}>
                                {status.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {task.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {task.description}
                        </p>
                      )}
                      
                      <div className="flex flex-wrap gap-1">
                        {task.category && (
                          <Badge className={getCategoryColor(task.category)} variant="outline">
                            {task.category}
                          </Badge>
                        )}
                        <Badge className={getPriorityColor(task.priority)} variant="secondary">
                          {task.priority}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <User className="h-3 w-3" />
                          <span>{task.owner || "Unassigned"}</span>
                        </div>
                        {task.due_date && (
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>{new Date(task.due_date).toLocaleDateString()}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}