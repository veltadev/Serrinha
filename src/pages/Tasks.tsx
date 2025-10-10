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
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Circle,
  LayoutGrid,
  GanttChartSquare,
  Trash2,
  Pencil,
  Check,
  ChevronsUpDown,
  Link as LinkIcon
} from "lucide-react";
import { cn } from "@/lib/utils";
import GanttChart from "@/components/GanttChart";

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
  depends_on?: string; // ID of the task this one depends on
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
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editCategoryOpen, setEditCategoryOpen] = useState(false);
  const [dependencyOpen, setDependencyOpen] = useState(false);
  const [editDependencyOpen, setEditDependencyOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    owner: "",
    priority: "MEDIUM" as const,
    category: "",
    start_date: "",
    due_date: "",
    depends_on: ""
  });

  // Get unique categories from all tasks
  const categories = Array.from(new Set(tasks.map(t => t.category).filter(Boolean))) as string[];
  
  // Get available tasks for dependencies (exclude current task when editing)
  const availableTasksForDependency = tasks.filter(t => 
    editingTask ? t.id !== editingTask.id : true
  );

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
        depends_on: formData.depends_on || null,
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
      due_date: "",
      depends_on: ""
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

  const updateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;

    const { data, error } = await supabase
      .from('tasks')
      .update({
        title: formData.title,
        description: formData.description || null,
        owner: formData.owner || null,
        priority: formData.priority,
        category: formData.category || null,
        start_date: formData.start_date || null,
        due_date: formData.due_date || null,
        depends_on: formData.depends_on || null,
      })
      .eq('id', editingTask.id)
      .select()
      .single();

    if (error) {
      toast({
        title: "Error updating task",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setTasks(tasks.map(task => task.id === editingTask.id ? data : task));
    setIsEditDialogOpen(false);
    setEditingTask(null);
    setFormData({
      title: "",
      description: "",
      owner: "",
      priority: "MEDIUM",
      category: "",
      start_date: "",
      due_date: "",
      depends_on: ""
    });

    toast({
      title: "Task updated",
      description: "Task updated successfully"
    });
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    if (error) {
      toast({
        title: "Error deleting task",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    setTasks(tasks.filter(task => task.id !== taskId));
    setIsEditDialogOpen(false);
    setEditingTask(null);

    toast({
      title: "Task deleted",
      description: "Task deleted successfully"
    });
  };

  const openEditDialog = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || "",
      owner: task.owner || "",
      priority: task.priority,
      category: task.category || "",
      start_date: task.start_date || "",
      due_date: task.due_date || "",
      depends_on: task.depends_on || ""
    });
    setIsEditDialogOpen(true);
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
                  <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={categoryOpen}
                        className="justify-between w-full"
                      >
                        {formData.category || "Select or create category"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput 
                          placeholder="Search or type new category..." 
                          value={formData.category}
                          onValueChange={(value) => setFormData({ ...formData, category: value })}
                        />
                        <CommandList>
                          <CommandEmpty>
                            <div className="p-2">
                              <p className="text-sm text-muted-foreground mb-2">No category found.</p>
                              <Button
                                size="sm"
                                className="w-full"
                                onClick={() => {
                                  setCategoryOpen(false);
                                }}
                              >
                                Create "{formData.category}"
                              </Button>
                            </div>
                          </CommandEmpty>
                          <CommandGroup>
                            {categories.map((category) => (
                              <CommandItem
                                key={category}
                                value={category}
                                onSelect={() => {
                                  setFormData({ ...formData, category });
                                  setCategoryOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.category === category ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {category}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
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
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input 
                    id="startDate" 
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Depends On Task</Label>
                  <Popover open={dependencyOpen} onOpenChange={setDependencyOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={dependencyOpen}
                        className="justify-between w-full"
                      >
                        {formData.depends_on 
                          ? tasks.find(t => t.id === formData.depends_on)?.title 
                          : "No dependency"}
                        <LinkIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search tasks..." />
                        <CommandList>
                          <CommandEmpty>No tasks found.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="none"
                              onSelect={() => {
                                setFormData({ ...formData, depends_on: "" });
                                setDependencyOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  !formData.depends_on ? "opacity-100" : "opacity-0"
                                )}
                              />
                              No dependency
                            </CommandItem>
                            {availableTasksForDependency.map((task) => (
                              <CommandItem
                                key={task.id}
                                value={task.title}
                                onSelect={() => {
                                  setFormData({ ...formData, depends_on: task.id });
                                  setDependencyOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.depends_on === task.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span>{task.title}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {task.category && `${task.category} • `}
                                    {task.status}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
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

        {/* Edit Task Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Edit Task</DialogTitle>
              <DialogDescription>
                Update the task details below.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={updateTask} className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-title">Task Title</Label>
                <Input 
                  id="edit-title" 
                  placeholder="e.g., Submit licensing application"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea 
                  id="edit-description" 
                  placeholder="Describe the task in detail..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Category</Label>
                  <Popover open={editCategoryOpen} onOpenChange={setEditCategoryOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={editCategoryOpen}
                        className="justify-between w-full"
                      >
                        {formData.category || "Select or create category"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput 
                          placeholder="Search or type new category..." 
                          value={formData.category}
                          onValueChange={(value) => setFormData({ ...formData, category: value })}
                        />
                        <CommandList>
                          <CommandEmpty>
                            <div className="p-2">
                              <p className="text-sm text-muted-foreground mb-2">No category found.</p>
                              <Button
                                size="sm"
                                className="w-full"
                                onClick={() => {
                                  setEditCategoryOpen(false);
                                }}
                              >
                                Create "{formData.category}"
                              </Button>
                            </div>
                          </CommandEmpty>
                          <CommandGroup>
                            {categories.map((category) => (
                              <CommandItem
                                key={category}
                                value={category}
                                onSelect={() => {
                                  setFormData({ ...formData, category });
                                  setEditCategoryOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.category === category ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {category}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-priority">Priority</Label>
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
                  <Label htmlFor="edit-owner">Owner</Label>
                  <Input 
                    id="edit-owner" 
                    placeholder="Task owner"
                    value={formData.owner}
                    onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-dueDate">Due Date</Label>
                  <Input 
                    id="edit-dueDate" 
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-startDate">Start Date</Label>
                  <Input 
                    id="edit-startDate" 
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Depends On Task</Label>
                  <Popover open={editDependencyOpen} onOpenChange={setEditDependencyOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={editDependencyOpen}
                        className="justify-between w-full"
                      >
                        {formData.depends_on 
                          ? tasks.find(t => t.id === formData.depends_on)?.title 
                          : "No dependency"}
                        <LinkIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search tasks..." />
                        <CommandList>
                          <CommandEmpty>No tasks found.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="none"
                              onSelect={() => {
                                setFormData({ ...formData, depends_on: "" });
                                setEditDependencyOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  !formData.depends_on ? "opacity-100" : "opacity-0"
                                )}
                              />
                              No dependency
                            </CommandItem>
                            {availableTasksForDependency.map((task) => (
                              <CommandItem
                                key={task.id}
                                value={task.title}
                                onSelect={() => {
                                  setFormData({ ...formData, depends_on: task.id });
                                  setEditDependencyOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.depends_on === task.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span>{task.title}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {task.category && `${task.category} • `}
                                    {task.status}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              <div className="flex justify-between pt-4">
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="sm"
                  onClick={() => {
                    setIsEditDialogOpen(false);
                    setIsDeleteDialogOpen(true);
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Task
                </Button>
                <div className="flex space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    Update Task
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the task "{editingTask?.title}".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => editingTask && deleteTask(editingTask.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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

      {/* View Tabs - Kanban and Gantt */}
      <Tabs defaultValue="kanban" className="space-y-6">
        <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
          <TabsTrigger value="kanban" className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4" />
            Kanban Board
          </TabsTrigger>
          <TabsTrigger value="gantt" className="flex items-center gap-2">
            <GanttChartSquare className="h-4 w-4" />
            Gantt Chart
          </TabsTrigger>
        </TabsList>

        {/* Kanban Board View */}
        <TabsContent value="kanban" className="mt-6">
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
                      <Card 
                        key={task.id} 
                        className="shadow-soft border-border bg-card/90 backdrop-blur-sm hover:shadow-strong transition-all cursor-pointer group"
                        onClick={() => openEditDialog(task)}
                      >
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2 flex-1">
                              <h4 className="font-medium text-sm leading-tight">{task.title}</h4>
                              <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <Select
                              value={task.status}
                              onValueChange={(value: any) => updateTaskStatus(task.id, value)}
                              onClick={(e) => e.stopPropagation()}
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
                            {task.depends_on && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                <LinkIcon className="h-3 w-3 mr-1" />
                                Depends on: {tasks.find(t => t.id === task.depends_on)?.title?.substring(0, 15) || 'Task'}
                                {(tasks.find(t => t.id === task.depends_on)?.title?.length || 0) > 15 && '...'}
                              </Badge>
                            )}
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
        </TabsContent>

        {/* Gantt Chart View */}
        <TabsContent value="gantt" className="mt-6">
          <GanttChart tasks={tasks} onTaskClick={openEditDialog} />
        </TabsContent>
      </Tabs>
    </div>
  );
}