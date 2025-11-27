import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export interface Task {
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
  phase?: string;
  duration_days: number;
  auto_schedule: boolean;
  depends_on_ids: string[];
  created_at: string;
  updated_at: string;
}

type DbTask = Tables<'tasks'>;

const mapDependencies = (rows: { task_id: string; depends_on_id: string }[]) => {
  const dependencyMap = new Map<string, string[]>();
  rows.forEach((row) => {
    const current = dependencyMap.get(row.task_id) || [];
    current.push(row.depends_on_id);
    dependencyMap.set(row.task_id, current);
  });
  return dependencyMap;
};

export const normalizeTask = (task: DbTask, dependencies: string[] = []): Task => ({
  ...task,
  phase: task.phase ?? undefined,
  duration_days: task.duration_days ?? 1,
  auto_schedule: task.auto_schedule ?? true,
  depends_on_ids: dependencies,
});

export interface TaskFetchResult {
  tasks: Task[];
  dependencyError?: string;
}

export const fetchProjectTasks = async (projectId: string): Promise<TaskFetchResult> => {
  const { data: taskData, error: taskError } = await supabase
    .from('tasks')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (taskError) {
    throw new Error(taskError.message);
  }

  const taskIds = (taskData || []).map((task) => task.id);
  let dependencyError: string | undefined;
  let dependencyMap = new Map<string, string[]>();

  if (taskIds.length) {
    const { data: dependencyData, error: dependencyFetchError } = await supabase
      .from('task_dependencies')
      .select('task_id, depends_on_id')
      .in('task_id', taskIds);

    if (dependencyFetchError) {
      dependencyError = dependencyFetchError.message;
    } else if (dependencyData) {
      dependencyMap = mapDependencies(dependencyData);
    }
  }

  return {
    tasks: (taskData || []).map((task) => normalizeTask(task, dependencyMap.get(task.id) ?? [])),
    dependencyError,
  };
};

