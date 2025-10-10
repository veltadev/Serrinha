import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  CheckCircle2, 
  Clock, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle,
  Users,
  Calendar,
  Target
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProject } from "@/contexts/ProjectContext";
import { format } from "date-fns";

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "done":
    case "completed":
    case "on track":
      return "bg-status-done text-foreground";
    case "in_progress":
    case "in progress":
      return "bg-status-progress text-foreground";
    case "blocked":
    case "at risk":
      return "bg-status-blocked text-foreground";
    case "todo":
    case "to do":
    case "planned":
      return "bg-status-todo text-foreground";
    default:
      return "bg-status-backlog text-foreground";
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority.toLowerCase()) {
    case "critical":
      return "bg-priority-critical text-foreground";
    case "high":
      return "bg-priority-high text-foreground";
    case "medium":
      return "bg-priority-medium text-foreground";
    default:
      return "bg-priority-low text-foreground";
  }
};

export default function Dashboard() {
  const { currentProject } = useProject();
  const [tasks, setTasks] = useState<any[]>([]);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [budget, setBudget] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentProject) return;
    
    const fetchData = async () => {
      try {
        const [tasksRes, milestonesRes, budgetRes] = await Promise.all([
          supabase
            .from('tasks')
            .select('*')
            .eq('project_id', currentProject.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('milestones')
            .select('*')
            .eq('project_id', currentProject.id)
            .order('due_date', { ascending: true }),
          supabase
            .from('budget')
            .select('*')
            .eq('project_id', currentProject.id)
        ]);

        setTasks(tasksRes.data || []);
        setMilestones(milestonesRes.data || []);
        setBudget(budgetRes.data || []);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentProject]);

  if (!currentProject) {
    return (
      <div className="p-8">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-foreground">Project Dashboard</h1>
          <p className="text-muted-foreground">Please select a project to view the dashboard</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-foreground">Loading...</h1>
        </div>
      </div>
    );
  }

  // Calculate statistics from real data
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(task => task.status === 'DONE').length;
  const inProgressTasks = tasks.filter(task => task.status === 'IN_PROGRESS').length;
  const blockedTasks = tasks.filter(task => task.status === 'BLOCKED').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalPlanned = budget.reduce((sum, item) => sum + (item.planned_amount || 0), 0);
  const totalActual = budget.reduce((sum, item) => sum + (item.actual_amount || 0), 0);
  const budgetUsageRate = totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100) : 0;

  const upcomingMilestones = milestones.filter(m => m.status !== 'COMPLETED').length;
  
  // Calculate days remaining (if project has target date)
  const daysRemaining = currentProject.target_date 
    ? Math.max(0, Math.ceil((new Date(currentProject.target_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))
    : null;

  // Get recent tasks (last 4)
  const recentTasks = tasks.slice(0, 4);

  // Get upcoming milestones (next 3)
  const nextMilestones = milestones
    .filter(m => m.status !== 'COMPLETED')
    .slice(0, 3);

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">{currentProject.name} Dashboard</h1>
        <p className="text-muted-foreground">
          {currentProject.description || "Overview of your project progress and key metrics"}
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Task Progress</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedTasks}/{totalTasks}</div>
            <p className="text-xs text-muted-foreground">
              {completionRate}% complete
            </p>
            <Progress value={completionRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Usage</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">€{totalActual.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              of €{totalPlanned.toLocaleString()} planned
            </p>
            <Progress value={budgetUsageRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Time Remaining</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{daysRemaining !== null ? daysRemaining : "∞"}</div>
            <p className="text-xs text-muted-foreground">
              {daysRemaining !== null ? "days until target" : "no target date set"}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Milestones</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingMilestones}</div>
            <p className="text-xs text-muted-foreground">
              active milestones
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Tasks */}
        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>Recent Tasks</span>
            </CardTitle>
            <CardDescription>Latest activity across all project areas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentTasks.length > 0 ? recentTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
                <div className="space-y-1">
                  <p className="font-medium text-sm">{task.title}</p>
                  <div className="flex items-center space-x-2">
                    <Badge className={getStatusColor(task.status)} variant="secondary">
                      {task.status.replace('_', ' ')}
                    </Badge>
                    <Badge className={getPriorityColor(task.priority)} variant="secondary">
                      {task.priority}
                    </Badge>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  {task.due_date ? format(new Date(task.due_date), 'MMM dd') : 'No due date'}
                </div>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground text-center py-4">No tasks yet</p>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Milestones */}
        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Target className="h-5 w-5" />
              <span>Upcoming Milestones</span>
            </CardTitle>
            <CardDescription>Key project outcomes to achieve</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {nextMilestones.length > 0 ? nextMilestones.map((milestone) => (
              <div key={milestone.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
                <div className="space-y-1">
                  <p className="font-medium text-sm">{milestone.name}</p>
                  <Badge className={getStatusColor(milestone.status)} variant="secondary">
                    {milestone.status}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {milestone.due_date ? format(new Date(milestone.due_date), 'MMM dd, yyyy') : 'No due date'}
                </div>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground text-center py-4">No milestones yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5" />
            <span>Quick Actions</span>
          </CardTitle>
          <CardDescription>Common tasks to keep your project moving forward</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-gradient-earth text-primary-foreground shadow-soft hover:shadow-strong transition-all cursor-pointer">
              <h4 className="font-semibold">Add New Task</h4>
              <p className="text-sm opacity-90">Create and assign project tasks</p>
            </div>
            <div className="p-4 rounded-lg bg-gradient-field text-primary-foreground shadow-soft hover:shadow-strong transition-all cursor-pointer">
              <h4 className="font-semibold">Update Budget</h4>
              <p className="text-sm opacity-90">Track expenses and costs</p>
            </div>
            <div className="p-4 rounded-lg bg-secondary shadow-soft hover:shadow-strong transition-all cursor-pointer">
              <h4 className="font-semibold text-secondary-foreground">Review Risks</h4>
              <p className="text-sm text-secondary-foreground/80">Assess project risks</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}