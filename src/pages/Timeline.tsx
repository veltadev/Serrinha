import { useCallback, useEffect, useState } from "react";
import { useProject } from "@/contexts/ProjectContext";
import { useToast } from "@/hooks/use-toast";
import { fetchProjectTasks, Task } from "@/lib/projectTasks";
import GanttChart from "@/components/GanttChart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;

export default function Timeline() {
  const { currentProject } = useProject();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(1);

  const loadTimelineTasks = useCallback(async () => {
    if (!currentProject) return;
    setLoading(true);

    try {
      const { tasks: fetchedTasks, dependencyError } = await fetchProjectTasks(currentProject.id);
      if (dependencyError) {
        toast({
          title: "Loaded with warnings",
          description: dependencyError,
          variant: "destructive"
        });
      }
      setTasks(fetchedTasks);
    } catch (error) {
      toast({
        title: "Unable to load timeline",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [currentProject, toast]);

  useEffect(() => {
    loadTimelineTasks();
  }, [loadTimelineTasks]);

  if (!currentProject) {
    return (
      <div className="p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">No Project Selected</h1>
          <p className="text-muted-foreground">Please select a project to view the timeline.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">{currentProject.name} Timeline</h1>
        <p className="text-muted-foreground">
          Explore the project schedule with zoomable controls and horizontal scrolling contained in this view.
        </p>
      </div>

      <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>Timeline Controls</CardTitle>
          <CardDescription>Adjust zoom to focus on short ranges or view the long-term plan.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <div>
              <p className="font-medium text-foreground">Zoom Level</p>
              <p className="text-muted-foreground text-xs">Scroll horizontally inside the chart to move across dates.</p>
            </div>
            <span className="font-semibold text-foreground">{Math.round(zoom * 100)}%</span>
          </div>
          <Slider
            aria-label="Timeline zoom"
            min={MIN_ZOOM * 100}
            max={MAX_ZOOM * 100}
            step={10}
            value={[zoom * 100]}
            onValueChange={(value) => {
              const nextZoom = (value[0] || 100) / 100;
              setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom)));
            }}
          />
        </CardContent>
      </Card>

      {loading ? (
        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading timeline...
          </CardContent>
        </Card>
      ) : (
        <GanttChart tasks={tasks} zoomLevel={zoom} />
      )}
    </div>
  );
}

