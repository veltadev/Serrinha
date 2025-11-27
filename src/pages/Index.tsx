import { useState } from "react";
import { useProject, type Project } from "@/contexts/ProjectContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, FolderOpen, Calendar, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const { projects, currentProject, setCurrentProject, createProject } = useProject();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    start_date: "",
    target_date: ""
  });
  const navigate = useNavigate();

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const project = await createProject(formData);
    if (project) {
      setCurrentProject(project);
      setIsDialogOpen(false);
      setFormData({ name: "", description: "", start_date: "", target_date: "" });
      navigate("/tasks");
    }
  };

  const handleSelectProject = (project: Project) => {
    setCurrentProject(project);
    navigate("/tasks");
  };

  if (currentProject) {
    navigate("/tasks");
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-earth bg-clip-text text-transparent">
            🌿 Serrinha Manager
          </h1>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-border shadow-hero bg-card/60">
          <img
            src="/serrinha-hero.jpg"
            alt="Aerial view of the Serrinha property surrounded by olive groves"
            className="w-full h-[420px] object-cover"
            loading="lazy"
          />
        </div>

        {/* Create Project Section */}
        <div className="text-center">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="shadow-soft">
                <Plus className="mr-2 h-5 w-5" />
                Create New Project
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Create New Project</DialogTitle>
                <DialogDescription>
                  Set up a new Serrinha initiative to start planning tasks on a Gantt chart.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Project Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Serrinha Irrigation Upgrade"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the project goals and scope..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start_date">Start Date</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="target_date">Target Date</Label>
                    <Input
                      id="target_date"
                      type="date"
                      value={formData.target_date}
                      onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Create Project</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Existing Projects */}
        {projects.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-center">Your Projects</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((project) => (
                <Card 
                  key={project.id} 
                  className="shadow-soft border-border bg-card/80 backdrop-blur-sm hover:shadow-strong transition-all cursor-pointer"
                  onClick={() => handleSelectProject(project)}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <FolderOpen className="h-5 w-5" />
                      <span>{project.name}</span>
                    </CardTitle>
                    <CardDescription className="line-clamp-2">
                      {project.description || "No description"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {project.start_date && (
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-2" />
                          Started: {new Date(project.start_date).toLocaleDateString()}
                        </div>
                      )}
                      {project.target_date && (
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Target className="h-4 w-4 mr-2" />
                          Target: {new Date(project.target_date).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {projects.length === 0 && (
          <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
            <CardContent className="text-center py-8">
              <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Projects Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first Serrinha project to start adding tasks and visualizing them on the Gantt chart.
                </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Index;
