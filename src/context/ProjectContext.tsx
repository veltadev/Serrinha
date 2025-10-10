import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export type DbProject = {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
};

export type DbTask = {
  id: string;
  project_id: string;
  title: string;
  description?: string | null;
  status: "Backlog" | "To Do" | "In Progress" | "Blocked" | "Done";
  priority: "Low" | "Medium" | "High" | "Critical";
  category?: string | null;
  owner?: string | null;
  due_date?: string | null; // ISO
  start_date?: string | null; // ISO
  created_at: string;
};

// Map UI-friendly priority values to DB enum values and back
function toDbPriority(priority: DbTask["priority"]): string {
  switch (priority) {
    case "Low":
      return "low";
    case "Medium":
      return "medium";
    case "High":
      return "high";
    case "Critical":
      return "critical";
    default:
      return "low";
  }
}

function fromDbPriority(priority: string): DbTask["priority"] {
  switch ((priority || "").toLowerCase()) {
    case "low":
      return "Low";
    case "medium":
      return "Medium";
    case "high":
      return "High";
    case "critical":
      return "Critical";
    default:
      return "Low";
  }
}

interface ProjectContextValue {
  loading: boolean;
  error?: string;
  projects: DbProject[];
  currentProjectId?: string;
  setCurrentProjectId: (id?: string) => void;
  createProject: (data: { name: string; description?: string }) => Promise<DbProject | undefined>;
  updateProject: (id: string, data: { name: string; description?: string | null }) => Promise<DbProject | undefined>;
  tasks: DbTask[];
  refreshTasks: () => Promise<void>;
  createTask: (data: Omit<DbTask, "id" | "created_at">) => Promise<DbTask | undefined>;
  supabaseReady: boolean;
}

const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

const CURRENT_PROJECT_KEY = "ftp.currentProjectId.v1";

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [projects, setProjects] = useState<DbProject[]>([]);
  const [currentProjectId, setCurrentProjectIdState] = useState<string | undefined>(() => {
    return localStorage.getItem(CURRENT_PROJECT_KEY) ?? undefined;
  });
  const [tasks, setTasks] = useState<DbTask[]>([]);

  const setCurrentProjectId = useCallback((id?: string) => {
    setCurrentProjectIdState(id);
    if (id) localStorage.setItem(CURRENT_PROJECT_KEY, id);
    else localStorage.removeItem(CURRENT_PROJECT_KEY);
  }, []);

  const loadProjects = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setProjects([]);
      return;
    }
    const { data, error } = await supabase
      .from("projects")
      .select("id,name,description,created_at")
      .order("created_at", { ascending: true });
    if (error) throw error;
    setProjects(data);
    if (!currentProjectId && (data?.length ?? 0) > 0) {
      setCurrentProjectId(data![0].id);
    }
  }, [currentProjectId, setCurrentProjectId]);

  const refreshTasks = useCallback(async () => {
    if (!currentProjectId || !isSupabaseConfigured) {
      setTasks([]);
      return;
    }
    const { data, error } = await supabase
      .from("tasks")
      .select("id,project_id,title,description,status,priority,category,owner,due_date,start_date,created_at")
      .eq("project_id", currentProjectId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    const normalized = (data ?? []).map((t) => ({
      ...t,
      priority: fromDbPriority((t as any).priority) as DbTask["priority"],
    }));
    setTasks(normalized as DbTask[]);
  }, [currentProjectId]);

  const createProject = useCallback(async (data: { name: string; description?: string }) => {
    if (!isSupabaseConfigured) return undefined;
    const { data: inserted, error } = await supabase
      .from("projects")
      .insert({ name: data.name, description: data.description ?? null })
      .select("id,name,description,created_at")
      .single();
    if (error) throw error;
    setProjects((prev) => [...prev, inserted]);
    setCurrentProjectId(inserted.id);
    return inserted;
  }, [setCurrentProjectId]);

  const updateProject = useCallback(async (id: string, data: { name: string; description?: string | null }) => {
    if (!isSupabaseConfigured) return undefined;
    const { data: updated, error } = await supabase
      .from("projects")
      .update({ name: data.name, description: data.description ?? null })
      .eq("id", id)
      .select("id,name,description,created_at")
      .single();
    if (error) throw error;
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
    return updated;
  }, []);

  const createTask = useCallback(async (data: Omit<DbTask, "id" | "created_at">) => {
    if (!isSupabaseConfigured) return undefined;
    const { data: inserted, error } = await supabase
      .from("tasks")
      .insert({
        project_id: data.project_id,
        title: data.title,
        description: data.description ?? null,
        status: data.status,
        priority: toDbPriority(data.priority),
        category: data.category ?? null,
        owner: data.owner ?? null,
        due_date: data.due_date ?? null,
        start_date: data.start_date ?? null,
      })
      .select("id,project_id,title,description,status,priority,category,owner,due_date,start_date,created_at")
      .single();
    if (error) throw error;
    const normalized = {
      ...(inserted as any),
      priority: fromDbPriority((inserted as any).priority),
    } as DbTask;
    setTasks((prev) => [...prev, normalized]);
    return normalized;
  }, []);

  // initial load
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        await loadProjects();
      } catch (e: any) {
        if (mounted) setError(e?.message ?? "Failed to load projects");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadProjects]);

  // load tasks when project changes
  useEffect(() => {
    (async () => {
      try {
        await refreshTasks();
      } catch (e: any) {
        setError(e?.message ?? "Failed to load tasks");
      }
    })();
  }, [currentProjectId, refreshTasks]);

  // realtime for projects list
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const ch = supabase
      .channel("projects-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "projects" },
        () => {
          loadProjects().catch(() => {});
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadProjects]);

  // realtime for current project's tasks
  useEffect(() => {
    if (!currentProjectId || !isSupabaseConfigured) return;
    const ch = supabase
      .channel(`tasks-changes-${currentProjectId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `project_id=eq.${currentProjectId}` },
        () => {
          refreshTasks().catch(() => {});
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [currentProjectId, refreshTasks]);

  const value = useMemo<ProjectContextValue>(() => ({
    loading,
    error,
    projects,
    currentProjectId,
    setCurrentProjectId,
    createProject,
    updateProject,
    tasks,
    refreshTasks,
    createTask,
    supabaseReady: isSupabaseConfigured,
  }), [loading, error, projects, currentProjectId, setCurrentProjectId, createProject, updateProject, tasks, refreshTasks, createTask]);

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProjects() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProjects must be used within ProjectProvider");
  return ctx;
}


