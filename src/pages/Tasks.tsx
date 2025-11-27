import { useState, useEffect, useCallback } from "react";
import { useProject } from "@/contexts/ProjectContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Trash2,
  Check,
  ChevronsUpDown,
  Link as LinkIcon
} from "lucide-react";
import { cn } from "@/lib/utils";
import { fetchProjectTasks, normalizeTask, Task } from "@/lib/projectTasks";
import { addDays, differenceInCalendarDays, format } from "date-fns";

type TaskFormState = {
  title: string;
  description: string;
  owner: string;
  category: string;
  phase: string;
  start_date: string;
  due_date: string;
  duration_days: number;
  auto_schedule: boolean;
  depends_on_ids: string[];
};

const createEmptyForm = (): TaskFormState => ({
  title: "",
  description: "",
  owner: "",
  category: "",
  phase: "",
  start_date: "",
  due_date: "",
  duration_days: 1,
  auto_schedule: true,
  depends_on_ids: [],
});

const formatDateInput = (date: Date) => format(date, "yyyy-MM-dd");

const computeDueDateFromDuration = (startDate: string, durationDays: number) => {
  if (!startDate || !durationDays) return "";
  const safeDuration = Math.max(1, durationDays);
  const start = new Date(startDate);
  const end = addDays(start, safeDuration - 1);
  return formatDateInput(end);
};

const computeDurationFromDates = (startDate: string, dueDate: string) => {
  if (!startDate || !dueDate) return 1;
  const diff = differenceInCalendarDays(new Date(dueDate), new Date(startDate));
  return diff >= 0 ? diff + 1 : 1;
};

const computeStartFromDependencies = (dependencyIds: string[], allTasks: Task[]) => {
  if (!dependencyIds.length) return "";

  const dependentTasks = dependencyIds
    .map((id) => allTasks.find((task) => task.id === id))
    .filter((task): task is Task => Boolean(task && task.due_date));

  if (!dependentTasks.length) return "";

  const latestDueDate = dependentTasks.reduce((latest, task) => {
    const dueDate = new Date(task.due_date!);
    return dueDate > latest ? dueDate : latest;
  }, new Date(dependentTasks[0].due_date!));

  return formatDateInput(addDays(latestDueDate, 1));
};

const normalizeTask = (task: DbTask, dependencies: string[] = []): Task => ({
  ...task,
  phase: task.phase ?? undefined,
  duration_days: task.duration_days ?? 1,
  auto_schedule: task.auto_schedule ?? true,
  depends_on_ids: dependencies,
});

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
  const [formData, setFormData] = useState<TaskFormState>(createEmptyForm());

  // Get unique categories from all tasks
  const categories = Array.from(new Set(tasks.map(t => t.category).filter(Boolean))) as string[];
  const phases = Array.from(new Set(tasks.map(t => t.phase).filter(Boolean))) as string[];
  const selectedDependencies = formData.depends_on_ids.map((id) => {
    const found = tasks.find((task) => task.id === id);
    return {
      id,
      title: found?.title || "Unknown task"
    };
  });
  
  // Get available tasks for dependencies (exclude current task when editing)
  const availableTasksForDependency = tasks.filter(t => 
    editingTask ? t.id !== editingTask.id : true
  );

  const resetForm = () => setFormData(createEmptyForm());

  const applyAutoSchedule = (data: TaskFormState): TaskFormState => {
    if (!data.auto_schedule) return data;
    const autoStart = computeStartFromDependencies(data.depends_on_ids, tasks);
    if (!autoStart) return data;
    return {
      ...data,
      start_date: autoStart,
      due_date: computeDueDateFromDuration(autoStart, data.duration_days),
    };
  };

  const handleManualStartChange = (value: string) => {
    setFormData((prev) => {
      const next: TaskFormState = {
        ...prev,
        auto_schedule: false,
        start_date: value,
        due_date: value ? computeDueDateFromDuration(value, prev.duration_days) : "",
      };
      return next;
    });
  };

  const handleManualDueChange = (value: string) => {
    setFormData((prev) => {
      const next: TaskFormState = {
        ...prev,
        auto_schedule: false,
        due_date: value,
      };
      if (value && prev.start_date) {
        next.duration_days = computeDurationFromDates(prev.start_date, value);
      }
      return next;
    });
  };

  const handleDurationChange = (value: number) => {
    setFormData((prev) => {
      const safeDuration = Number.isNaN(value) ? prev.duration_days : Math.max(1, value);
      const next: TaskFormState = {
        ...prev,
        duration_days: safeDuration,
      };

      if (prev.start_date) {
        next.due_date = computeDueDateFromDuration(prev.start_date, safeDuration);
      }

      if (next.auto_schedule) {
        return applyAutoSchedule(next);
      }

      return next;
    });
  };

  const handleDependencyToggle = (dependencyId: string) => {
    setFormData((prev) => {
      const exists = prev.depends_on_ids.includes(dependencyId);
      const updatedDeps = exists
        ? prev.depends_on_ids.filter((id) => id !== dependencyId)
        : [...prev.depends_on_ids, dependencyId];

      let next: TaskFormState = {
        ...prev,
        depends_on_ids: updatedDeps,
      };

      if (next.auto_schedule) {
        next = applyAutoSchedule(next);
      }

      return next;
    });
  };

  const handleAutoScheduleToggle = (checked: boolean) => {
    setFormData((prev) => {
      let next: TaskFormState = {
        ...prev,
        auto_schedule: checked,
      };

      if (checked) {
        next = applyAutoSchedule(next);
      }

      return next;
    });
  };

  const clearDependencies = () => {
    setFormData((prev) => ({
      ...prev,
      depends_on_ids: [],
    }));
  };

  const buildDependencyGraph = (taskList: Task[]) => {
    const graph = new Map<string, string[]>();
    taskList.forEach((task) => {
      task.depends_on_ids.forEach((parentId) => {
        const dependents = graph.get(parentId) || [];
        dependents.push(task.id);
        graph.set(parentId, dependents);
      });
    });
    return graph;
  };

  const updateDependentSchedules = async (sourceTaskId: string) => {
    if (!currentProject) return;
    
    try {
      const { tasks: latestTasks } = await fetchProjectTasks(currentProject.id);
      const taskMap = new Map(latestTasks.map(task => [task.id, task]));
      const dependencyGraph = buildDependencyGraph(latestTasks);
      const queue = [...(dependencyGraph.get(sourceTaskId) || [])];
      const visited = new Set<string>();

      while (queue.length) {
        const currentId = queue.shift()!;
        if (visited.has(currentId)) continue;
        visited.add(currentId);

        const task = taskMap.get(currentId);
        if (task && task.auto_schedule) {
          const autoStart = computeStartFromDependencies(task.depends_on_ids, latestTasks);
          if (autoStart) {
            const autoDue = computeDueDateFromDuration(autoStart, task.duration_days);
            if (task.start_date !== autoStart || task.due_date !== autoDue) {
              const { error } = await supabase
      .from('tasks')
                .update({ start_date: autoStart, due_date: autoDue })
                .eq('id', currentId);

    if (error) {
      toast({
                  title: "Unable to reschedule linked task",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

              task.start_date = autoStart;
              task.due_date = autoDue;
            }
          }
        }

        const nextLevel = dependencyGraph.get(currentId);
        if (nextLevel?.length) {
          queue.push(...nextLevel);
        }
      }

      await loadTasks();
    } catch (error) {
      toast({
        title: "Unable to update linked tasks",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive"
      });
    }
  };

  const syncTaskDependencies = async (taskId: string, dependencyIds: string[]) => {
    const { error: deleteError } = await supabase
      .from('task_dependencies')
      .delete()
      .eq('task_id', taskId);

    if (deleteError) {
      throw deleteError;
    }

    const uniqueDependencies = Array.from(new Set(dependencyIds));
    if (!uniqueDependencies.length) return;

    const { error: insertError } = await supabase
      .from('task_dependencies')
      .insert(
        uniqueDependencies.map(dependsOnId => ({
          task_id: taskId,
          depends_on_id: dependsOnId
        }))
      );

    if (insertError) {
      throw insertError;
    }
  };

  const loadTasks = useCallback(async () => {
    if (!currentProject) return;

    setLoading(true);
    try {
      const { tasks: fetchedTasks, dependencyError } = await fetchProjectTasks(currentProject.id);
      if (dependencyError) {
        toast({
          title: "Partial data loaded",
          description: dependencyError,
          variant: "destructive"
        });
      }
      setTasks(fetchedTasks);
    } catch (error) {
      const description = error instanceof Error ? error.message : "Please try again.";
      toast({
        title: "Error loading tasks",
        description,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [currentProject, toast]);

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !formData.title.trim()) return;

    const payload = {
        project_id: currentProject.id,
      title: formData.title.trim(),
        description: formData.description || null,
        owner: formData.owner || null,
        category: formData.category || null,
      phase: formData.phase || null,
        start_date: formData.start_date || null,
        due_date: formData.due_date || null,
      duration_days: formData.duration_days,
      auto_schedule: formData.auto_schedule,
      status: 'TODO' as const
    };

    const { data, error } = await supabase
      .from('tasks')
      .insert([payload])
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

    try {
      await syncTaskDependencies(data.id, formData.depends_on_ids);
    } catch (dependencyError) {
      const message = dependencyError instanceof Error
        ? dependencyError.message
        : "Failed to link task dependencies.";
      toast({
        title: "Task created with warnings",
        description: message,
        variant: "destructive"
      });
      await loadTasks();
      setIsDialogOpen(false);
      resetForm();
      return;
    }

    setTasks([normalizeTask(data, formData.depends_on_ids), ...tasks]);
    setIsDialogOpen(false);
    resetForm();

    toast({
      title: "Task created",
      description: "Task added successfully"
    });
  };

  const updateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    const targetTaskId = editingTask.id;

    const { data, error } = await supabase
      .from('tasks')
      .update({
        title: formData.title,
        description: formData.description || null,
        owner: formData.owner || null,
        category: formData.category || null,
        phase: formData.phase || null,
        start_date: formData.start_date || null,
        due_date: formData.due_date || null,
        duration_days: formData.duration_days,
        auto_schedule: formData.auto_schedule,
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

    try {
      await syncTaskDependencies(editingTask.id, formData.depends_on_ids);
    } catch (dependencyError) {
      const message = dependencyError instanceof Error
        ? dependencyError.message
        : "Failed to update task dependencies.";
      toast({
        title: "Task updated with warnings",
        description: message,
        variant: "destructive"
      });
      await loadTasks();
    setIsEditDialogOpen(false);
    setEditingTask(null);
      resetForm();
      return;
    }

    setTasks(tasks.map(task => task.id === editingTask.id ? normalizeTask(data, formData.depends_on_ids) : task));
    setIsEditDialogOpen(false);
    setEditingTask(null);
    resetForm();

    await updateDependentSchedules(targetTaskId);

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
    resetForm();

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
      category: task.category || "",
      phase: task.phase || "",
      start_date: task.start_date || "",
      due_date: task.due_date || "",
      duration_days: task.duration_days || 1,
      auto_schedule: task.auto_schedule,
      depends_on_ids: task.depends_on_ids || []
    });
    setIsEditDialogOpen(true);
  };

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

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
          <h1 className="text-3xl font-bold text-foreground">{currentProject.name} Task Planner</h1>
          <p className="text-muted-foreground">
            Capture work items, dependencies, and schedules. View the full Gantt timeline from the Timeline tab.
          </p>
        </div>
        
        <Dialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              resetForm();
            }
          }}
        >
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
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="phase">Phase</Label>
                  <Input
                    id="phase"
                    placeholder="e.g., Concept, Construction..."
                    value={formData.phase}
                    onChange={(e) => setFormData({ ...formData, phase: e.target.value })}
                  />
                  {phases.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>Suggestions:</span>
                      {phases.map((phase) => (
                        <button
                          key={phase}
                          type="button"
                          className={cn(
                            "rounded-full border border-border/70 px-2 py-0.5 text-[10px] uppercase tracking-wide",
                            formData.phase === phase && "bg-secondary/40 text-foreground"
                          )}
                          onClick={() => setFormData({ ...formData, phase })}
                        >
                          {phase}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="owner">Owner</Label>
                  <Input 
                    id="owner" 
                    placeholder="Task owner"
                    value={formData.owner}
                    onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input 
                    id="startDate" 
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => handleManualStartChange(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="duration">Duration (days)</Label>
                  <Input
                    id="duration"
                    type="number"
                    min={1}
                    value={formData.duration_days}
                    onChange={(e) => handleDurationChange(parseInt(e.target.value, 10))}
                  />
              </div>
                <div className="grid gap-2">
                  <Label htmlFor="dueDate">End Date</Label>
                  <Input 
                    id="dueDate" 
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => handleManualDueChange(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-4">
                <div>
                  <p className="font-medium text-sm">Auto-schedule from predecessors</p>
                  <p className="text-xs text-muted-foreground">
                    When enabled, start/end dates follow the latest predecessor.
                  </p>
                </div>
                <Switch
                  id="autoScheduleCreate"
                  checked={formData.auto_schedule}
                  onCheckedChange={handleAutoScheduleToggle}
                  />
                </div>
                <div className="grid gap-2">
                <Label>Predecessor Tasks</Label>
                  <Popover open={dependencyOpen} onOpenChange={setDependencyOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={dependencyOpen}
                        className="justify-between w-full"
                      >
                      {formData.depends_on_ids.length > 0 
                        ? `${formData.depends_on_ids.length} selected`
                        : "No predecessors"}
                        <LinkIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search tasks..." />
                        <CommandList>
                          <CommandEmpty>No tasks found.</CommandEmpty>
                        <CommandGroup heading="Options">
                            <CommandItem
                            value="clear"
                              onSelect={() => {
                              clearDependencies();
                                setDependencyOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                formData.depends_on_ids.length === 0 ? "opacity-100" : "opacity-0"
                                )}
                              />
                            Clear all
                            </CommandItem>
                        </CommandGroup>
                        <CommandGroup heading="Tasks">
                            {availableTasksForDependency.map((task) => (
                              <CommandItem
                                key={task.id}
                                value={task.title}
                              onSelect={() => handleDependencyToggle(task.id)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                  formData.depends_on_ids.includes(task.id) ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span>{task.title}</span>
                                  {task.category && (
                                    <span className="text-xs text-muted-foreground">
                                      {task.category}
                                    </span>
                                  )}
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                {selectedDependencies.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    {selectedDependencies.map((dependency) => (
                      <Badge key={dependency.id} variant="outline">
                        {dependency.title}
                      </Badge>
                    ))}
                </div>
                )}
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
        <Dialog
          open={isEditDialogOpen}
          onOpenChange={(open) => {
            setIsEditDialogOpen(open);
            if (!open) {
              setEditingTask(null);
              setIsDeleteDialogOpen(false);
              resetForm();
            }
          }}
        >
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
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-phase">Phase</Label>
                  <Input
                    id="edit-phase"
                    placeholder="Phase label"
                    value={formData.phase}
                    onChange={(e) => setFormData({ ...formData, phase: e.target.value })}
                  />
                  {phases.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>Suggestions:</span>
                      {phases.map((phase) => (
                        <button
                          key={phase}
                          type="button"
                          className={cn(
                            "rounded-full border border-border/70 px-2 py-0.5 text-[10px] uppercase tracking-wide",
                            formData.phase === phase && "bg-secondary/40 text-foreground"
                          )}
                          onClick={() => setFormData({ ...formData, phase })}
                        >
                          {phase}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-owner">Owner</Label>
                  <Input 
                    id="edit-owner" 
                    placeholder="Task owner"
                    value={formData.owner}
                    onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-startDate">Start Date</Label>
                  <Input 
                    id="edit-startDate" 
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => handleManualStartChange(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-duration">Duration (days)</Label>
                  <Input
                    id="edit-duration"
                    type="number"
                    min={1}
                    value={formData.duration_days}
                    onChange={(e) => handleDurationChange(parseInt(e.target.value, 10))}
                  />
              </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-dueDate">End Date</Label>
                  <Input 
                    id="edit-dueDate" 
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => handleManualDueChange(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-4">
                <div>
                  <p className="font-medium text-sm">Auto-schedule from predecessors</p>
                  <p className="text-xs text-muted-foreground">
                    Toggle off to manually override start or end dates.
                  </p>
                </div>
                <Switch
                  id="autoScheduleEdit"
                  checked={formData.auto_schedule}
                  onCheckedChange={handleAutoScheduleToggle}
                  />
                </div>
                <div className="grid gap-2">
                <Label>Predecessor Tasks</Label>
                  <Popover open={editDependencyOpen} onOpenChange={setEditDependencyOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={editDependencyOpen}
                        className="justify-between w-full"
                      >
                      {formData.depends_on_ids.length > 0 
                        ? `${formData.depends_on_ids.length} selected`
                        : "No predecessors"}
                        <LinkIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0">
                      <Command>
                        <CommandInput placeholder="Search tasks..." />
                        <CommandList>
                          <CommandEmpty>No tasks found.</CommandEmpty>
                        <CommandGroup heading="Options">
                            <CommandItem
                            value="clear"
                              onSelect={() => {
                              clearDependencies();
                                setEditDependencyOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                formData.depends_on_ids.length === 0 ? "opacity-100" : "opacity-0"
                                )}
                              />
                            Clear all
                            </CommandItem>
                        </CommandGroup>
                        <CommandGroup heading="Tasks">
                            {availableTasksForDependency.map((task) => (
                              <CommandItem
                                key={task.id}
                                value={task.title}
                              onSelect={() => handleDependencyToggle(task.id)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                  formData.depends_on_ids.includes(task.id) ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span>{task.title}</span>
                                {task.category && (
                                  <span className="text-xs text-muted-foreground">
                                    {task.category}
                                  </span>
                                )}
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                {selectedDependencies.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    {selectedDependencies.map((dependency) => (
                      <Badge key={dependency.id} variant="outline">
                        {dependency.title}
                      </Badge>
                    ))}
                </div>
                )}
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

      {loading ? (
        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading tasks...
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Task List</CardTitle>
              <CardDescription>
                Click any task to edit details or update scheduling information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No tasks yet. Use “Add Task” to create your first item and include start/due dates so it appears on the Gantt chart.
                </p>
              ) : (
                tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => openEditDialog(task)}
                    className="w-full rounded-xl border border-border bg-card/70 p-4 text-left hover:bg-secondary/40 transition flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="font-medium text-sm text-foreground">{task.title}</p>
                        {task.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">{task.description}</p>
                        )}
                      </div>
                      <div className="text-right text-xs text-muted-foreground">
                        {task.start_date && (
                          <p>Start: {new Date(task.start_date).toLocaleDateString()}</p>
                        )}
                        {task.due_date && (
                          <p>Due: {new Date(task.due_date).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      {task.category && (
                        <Badge variant="outline">
                          {task.category}
                        </Badge>
                      )}
                      {task.phase && (
                        <Badge variant="outline">
                          {task.phase}
                        </Badge>
                      )}
                      {task.owner && <span>Owner: {task.owner}</span>}
                      <span>Duration: {task.duration_days}d</span>
                      {task.depends_on_ids.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                          <span>Depends on:</span>
                          {task.depends_on_ids.map((id) => (
                            <Badge key={id} variant="outline">
                              {tasks.find(t => t.id === id)?.title || "Task"}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

        </>
      )}
    </div>
  );
}