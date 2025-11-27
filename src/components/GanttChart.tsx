import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  format, 
  eachDayOfInterval, 
  differenceInDays, 
  addDays, 
  isSameDay
} from "date-fns";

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
  phase?: string;
  duration_days?: number;
  depends_on_ids?: string[];
}

interface GanttChartProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
  zoomLevel?: number;
}

const CATEGORY_COLORS = [
  "bg-emerald-500",
  "bg-amber-500",
  "bg-sky-500",
  "bg-purple-500",
  "bg-rose-500",
  "bg-blue-500",
  "bg-lime-500",
  "bg-pink-500",
  "bg-cyan-500",
  "bg-fuchsia-500",
] as const;

const hashCategory = (category: string) => {
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash << 5) - hash + category.charCodeAt(i);
    hash |= 0;
  }
  return hash;
};

const getCategoryColorClass = (category?: string) => {
  if (!category) return "bg-muted";
  const index = Math.abs(hashCategory(category)) % CATEGORY_COLORS.length;
  return CATEGORY_COLORS[index];
};

export default function GanttChart({ tasks, onTaskClick, zoomLevel = 1 }: GanttChartProps) {
  const zoom = Math.min(3, Math.max(0.5, zoomLevel));
  // Filter tasks that have both start and due dates
  const validTasks = useMemo(() => {
    return tasks.filter(task => task.start_date && task.due_date);
  }, [tasks]);

  const sortedTasks = useMemo(() => {
    return [...validTasks].sort((a, b) => {
      const aTime = a.start_date ? new Date(a.start_date).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.start_date ? new Date(b.start_date).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });
  }, [validTasks]);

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

  const dateHeaders = useMemo(() => {
    if (totalDays === 0) return [];
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [startDate, endDate, totalDays]);

const baseCellWidth = 32;
const cellWidth = Math.max(12, Math.min(180, baseCellWidth * zoom));
const binSize = (() => {
  if (cellWidth >= 40) return 1;
  if (cellWidth >= 24) return 3;
  if (cellWidth >= 16) return 5;
  return 15;
})();
const timelineWidth = Math.max(totalDays * cellWidth, 600);
  const leftColumnWidth = 256;
  const minCanvasWidth = leftColumnWidth + timelineWidth;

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

  const today = useMemo(() => new Date(), []);

  const binnedHeaders = useMemo(() => {
    if (!dateHeaders.length) return [];
    const bins: {
      key: string;
      start: Date;
      end: Date;
      span: number;
      label: string;
      highlight: boolean;
    }[] = [];

    for (let i = 0; i < dateHeaders.length; ) {
      const start = dateHeaders[i];
      const span = Math.min(binSize, dateHeaders.length - i);
      const end = dateHeaders[i + span - 1];

      bins.push({
        key: `${start.toISOString()}-${span}`,
        start,
        end,
        span,
        label: format(start, "d"),
        highlight: start <= today && today <= end,
      });

      i += span;
    }

    return bins;
  }, [dateHeaders, binSize, today]);

  const categoryLegend = useMemo(() => {
    const seen = new Set<string>();
    const entries: { label: string; color: string }[] = [];
    sortedTasks.forEach((task) => {
      if (task.category && !seen.has(task.category)) {
        seen.add(task.category);
        entries.push({
          label: task.category,
          color: getCategoryColorClass(task.category),
        });
      }
    });
    return entries;
  }, [sortedTasks]);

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

  return (
    <div className="space-y-4 w-full max-w-full">
      <Card className="shadow-soft border-border overflow-hidden w-full max-w-full">
        <CardContent className="p-0 w-full max-w-full">
          <div className="w-full max-w-full overflow-hidden">
            <div className="w-full max-w-full overflow-x-auto">
              <div
                className="inline-block align-top"
                style={{ minWidth: `${minCanvasWidth}px` }}
              >
                {/* Header with dates */}
                <div className="sticky top-0 z-10 bg-card border-b border-border">
                  <div className="flex">
                    {/* Task names column */}
                    <div className="w-64 flex-shrink-0 bg-muted/50 p-3 border-r border-border">
                      <div className="font-semibold text-sm">Task</div>
                    </div>
                    
                    {/* Date headers */}
                    <div className="flex-1 flex flex-col" style={{ width: `${timelineWidth}px` }}>
                      {/* Month row */}
                      <div className="flex border-b border-border text-[11px] font-semibold">
                        {(() => {
                          if (!dateHeaders.length) return null;
                          const segments: { key: string; label: string; span: number }[] = [];
                          let currentLabel = format(dateHeaders[0], "MMM yyyy");
                          let span = 0;
                          dateHeaders.forEach((date, index) => {
                            const label = format(date, "MMM yyyy");
                            if (label === currentLabel) {
                              span += 1;
                            } else {
                              segments.push({ key: `${currentLabel}-${segments.length}`, label: currentLabel, span });
                              currentLabel = label;
                              span = 1;
                            }
                            if (index === dateHeaders.length - 1) {
                              segments.push({ key: `${currentLabel}-${segments.length}`, label: currentLabel, span });
                            }
                          });
                          return segments.map((segment) => (
                            <div
                              key={segment.key}
                              className="flex items-center justify-center border-r border-border bg-muted/30"
                              style={{ width: `${segment.span * cellWidth}px` }}
                            >
                              {segment.label}
                            </div>
                          ));
                        })()}
                      </div>

                      {/* Day row */}
                      <div className="flex">
                        {binnedHeaders.map((bin) => (
                          <div
                            key={bin.key}
                            className={cn(
                              "flex-shrink-0 p-2 text-center border-r border-border text-xs",
                              bin.highlight && "bg-blue-50 dark:bg-blue-950/20"
                            )}
                            style={{ width: `${bin.span * cellWidth}px` }}
                          >
                            <div
                              className={cn(
                                "font-medium",
                                bin.highlight && "text-blue-600 dark:text-blue-400 text-xs"
                              )}
                            >
                              {bin.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Task rows */}
                <div className="divide-y divide-border">
                  {sortedTasks.map((task) => {
                    const barStyle = getTaskBarStyle(task);
                    const categoryColorClass = getCategoryColorClass(task.category);
                    
                    return (
                      <div key={task.id} className="flex hover:bg-muted/30 transition-colors">
                        {/* Task info */}
                        <div className="w-64 flex-shrink-0 p-3 border-r border-border">
                          <div className="space-y-1">
                            <div className="font-medium text-sm line-clamp-1">{task.title}</div>
                            {task.category && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {task.category}
                              </Badge>
                            )}
                            {task.owner && (
                              <div className="text-xs text-muted-foreground">
                                {task.owner}
                              </div>
                            )}
                            {task.phase && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                {task.phase}
                              </Badge>
                            )}
                            {task.depends_on_ids?.length ? (
                              <div className="flex items-center gap-1 text-xs text-blue-600">
                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                </svg>
                                {task.depends_on_ids.length} linked
                              </div>
                            ) : null}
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
                                "absolute top-1 h-6 rounded-md transition-all cursor-pointer group text-white",
                                categoryColorClass,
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
                                      <span>
                                        {task.duration_days ??
                                          differenceInDays(new Date(task.due_date!), new Date(task.start_date!)) + 1}{" "}
                                        days
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs">
                                      <span className="font-medium">Dates:</span>
                                      <span>
                                        {format(new Date(task.start_date!), 'MMM d')} - {format(new Date(task.due_date!), 'MMM d')}
                                      </span>
                                    </div>
                                    {task.depends_on_ids?.length ? (
                                      <div className="flex flex-col gap-1 text-xs text-blue-600">
                                        <span className="font-medium">Depends on:</span>
                                        {task.depends_on_ids.map((id) => (
                                          <span key={id}>
                                            {findTaskById(id)?.title || 'Unknown task'}
                                          </span>
                                        ))}
                                      </div>
                                    ) : null}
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
          </div>
        </CardContent>
      </Card>

      {categoryLegend.length > 0 && (
        <div className="flex items-center justify-center gap-4 text-sm flex-wrap">
          {categoryLegend.map(({ label, color }) => (
            <div key={label} className="flex items-center gap-2">
              <span className={cn("w-3 h-3 rounded", color)} />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

