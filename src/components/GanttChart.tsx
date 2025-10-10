import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { format, eachDayOfInterval, startOfDay, endOfDay, differenceInDays, addDays, isSameDay } from "date-fns";

interface Task {
  id: string;
  title: string;
  description?: string;
  owner?: string;
  status: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE';
  start_date?: string;
  due_date?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category?: string;
  depends_on?: string;
}

interface GanttChartProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "CRITICAL":
      return "bg-red-500";
    case "HIGH":
      return "bg-orange-500";
    case "MEDIUM":
      return "bg-yellow-500";
    case "LOW":
      return "bg-green-500";
    default:
      return "bg-gray-500";
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "DONE":
      return "bg-green-600";
    case "IN_PROGRESS":
      return "bg-blue-600";
    case "BLOCKED":
      return "bg-red-600";
    case "TODO":
      return "bg-purple-600";
    default:
      return "bg-gray-600";
  }
};

export default function GanttChart({ tasks, onTaskClick }: GanttChartProps) {
  // Filter tasks that have both start and due dates
  const validTasks = useMemo(() => {
    return tasks.filter(task => task.start_date && task.due_date);
  }, [tasks]);

  // Helper function to find task by id
  const findTaskById = (id: string) => tasks.find(t => t.id === id);

  // Calculate the overall timeline
  const { startDate, endDate, totalDays } = useMemo(() => {
    if (validTasks.length === 0) {
      const today = new Date();
      return {
        startDate: today,
        endDate: addDays(today, 30),
        totalDays: 30
      };
    }

    const dates = validTasks.flatMap(task => [
      new Date(task.start_date!),
      new Date(task.due_date!)
    ]);

    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));

    // Add padding
    const paddedStart = addDays(minDate, -3);
    const paddedEnd = addDays(maxDate, 3);

    return {
      startDate: paddedStart,
      endDate: paddedEnd,
      totalDays: differenceInDays(paddedEnd, paddedStart) + 1
    };
  }, [validTasks]);

  // Generate date headers
  const dateHeaders = useMemo(() => {
    if (totalDays === 0) return [];
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [startDate, endDate, totalDays]);

  // Calculate task bar positions
  const getTaskBarStyle = (task: Task) => {
    const taskStart = new Date(task.start_date!);
    const taskEnd = new Date(task.due_date!);
    
    const daysFromStart = differenceInDays(taskStart, startDate);
    const taskDuration = differenceInDays(taskEnd, taskStart) + 1;
    
    const leftPercent = (daysFromStart / totalDays) * 100;
    const widthPercent = (taskDuration / totalDays) * 100;

    return {
      left: `${leftPercent}%`,
      width: `${widthPercent}%`,
    };
  };

  const isToday = (date: Date) => isSameDay(date, new Date());

  if (validTasks.length === 0) {
    return (
      <Card className="shadow-soft border-border">
        <CardContent className="p-12">
          <div className="text-center text-muted-foreground">
            <p className="text-lg font-medium mb-2">No tasks with dates</p>
            <p className="text-sm">Add start and due dates to your tasks to view them in the Gantt chart.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Group tasks by week for better visualization
  const cellWidth = Math.max(40, Math.min(80, 800 / totalDays));

  return (
    <div className="space-y-4">
      <Card className="shadow-soft border-border overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Header with dates */}
              <div className="sticky top-0 z-10 bg-card border-b border-border">
                <div className="flex">
                  {/* Task names column */}
                  <div className="w-64 flex-shrink-0 bg-muted/50 p-3 border-r border-border">
                    <div className="font-semibold text-sm">Task</div>
                  </div>
                  
                  {/* Date headers */}
                  <div className="flex-1 flex">
                    {dateHeaders.map((date, index) => (
                      <div
                        key={index}
                        className={cn(
                          "flex-shrink-0 p-2 text-center border-r border-border text-xs",
                          isToday(date) && "bg-blue-50 dark:bg-blue-950/20"
                        )}
                        style={{ width: `${cellWidth}px` }}
                      >
                        <div className={cn(
                          "font-medium",
                          isToday(date) && "text-blue-600 dark:text-blue-400"
                        )}>
                          {format(date, 'MMM d')}
                        </div>
                        <div className="text-muted-foreground text-[10px]">
                          {format(date, 'EEE')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Task rows */}
              <div className="divide-y divide-border">
                {validTasks.map((task) => {
                  const barStyle = getTaskBarStyle(task);
                  
                  return (
                    <div key={task.id} className="flex hover:bg-muted/30 transition-colors">
                      {/* Task info */}
                      <div className="w-64 flex-shrink-0 p-3 border-r border-border">
                        <div className="space-y-1">
                          <div className="font-medium text-sm line-clamp-1">{task.title}</div>
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={cn("text-[10px] px-1.5 py-0", getStatusColor(task.status), "text-white border-none")}
                            >
                              {task.status}
                            </Badge>
                            {task.category && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {task.category}
                              </Badge>
                            )}
                          </div>
                          {task.owner && (
                            <div className="text-xs text-muted-foreground">
                              {task.owner}
                            </div>
                          )}
                          {task.depends_on && (
                            <div className="flex items-center gap-1 text-xs text-blue-600">
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                              </svg>
                              Linked
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Timeline */}
                      <div className="flex-1 relative p-3">
                        <div className="relative h-8">
                          {/* Today indicator */}
                          {dateHeaders.some(date => isToday(date)) && (
                            <div
                              className="absolute top-0 bottom-0 w-0.5 bg-blue-500 z-10"
                              style={{
                                left: `${(differenceInDays(new Date(), startDate) / totalDays) * 100}%`
                              }}
                            />
                          )}
                          
                          {/* Task bar */}
                          <div
                            className={cn(
                              "absolute top-1 h-6 rounded-md transition-all cursor-pointer group",
                              getPriorityColor(task.priority),
                              "hover:opacity-90 hover:shadow-lg"
                            )}
                            style={barStyle}
                            onClick={() => onTaskClick?.(task)}
                          >
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-white text-xs font-medium px-2 truncate">
                                {task.title}
                              </span>
                            </div>
                            
                            {/* Tooltip on hover */}
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-20">
                              <div className="bg-popover border border-border rounded-lg shadow-lg p-3 w-64">
                                <div className="space-y-2">
                                  <div className="font-semibold text-sm">{task.title}</div>
                                  {task.description && (
                                    <div className="text-xs text-muted-foreground">{task.description}</div>
                                  )}
                                  <div className="flex items-center gap-2 text-xs">
                                    <span className="font-medium">Duration:</span>
                                    <span>{differenceInDays(new Date(task.due_date!), new Date(task.start_date!)) + 1} days</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span className="font-medium">Dates:</span>
                                    <span>
                                      {format(new Date(task.start_date!), 'MMM d')} - {format(new Date(task.due_date!), 'MMM d')}
                                    </span>
                                  </div>
                                  {task.depends_on && (
                                    <div className="flex items-center gap-2 text-xs text-blue-600">
                                      <span className="font-medium">Depends on:</span>
                                      <span>{findTaskById(task.depends_on)?.title || 'Unknown task'}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-medium">Priority:</span>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-red-500" />
              <span className="text-xs text-muted-foreground">Critical</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-orange-500" />
              <span className="text-xs text-muted-foreground">High</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-yellow-500" />
              <span className="text-xs text-muted-foreground">Medium</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-green-500" />
              <span className="text-xs text-muted-foreground">Low</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

