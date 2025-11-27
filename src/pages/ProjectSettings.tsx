import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useProject } from "@/contexts/ProjectContext";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ArrowLeft, Settings, Trash2 } from "lucide-react";
import { z } from "zod";

const projectSchema = z.object({
  name: z.string().trim().nonempty({ message: "Project name is required" }).max(100, { message: "Name must be less than 100 characters" }),
  description: z.string().trim().max(500, { message: "Description must be less than 500 characters" }).optional(),
  start_date: z.string().optional(),
  target_date: z.string().optional(),
});

export default function ProjectSettings() {
  const { currentProject, updateProject, deleteProject } = useProject();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: currentProject?.name || "",
    description: currentProject?.description || "",
    start_date: currentProject?.start_date || "",
    target_date: currentProject?.target_date || "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!currentProject) {
    return (
      <div className="p-8">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-foreground">Project Settings</h1>
          <p className="text-muted-foreground">Please select a project to view settings</p>
          <Button onClick={() => navigate("/")}>Go to Projects</Button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      // Validate form data
      const validatedData = projectSchema.parse({
        ...formData,
        description: formData.description || undefined,
        start_date: formData.start_date || undefined,
        target_date: formData.target_date || undefined,
      });

      // Validate date logic
      if (validatedData.start_date && validatedData.target_date) {
        const startDate = new Date(validatedData.start_date);
        const targetDate = new Date(validatedData.target_date);
        
        if (targetDate < startDate) {
          setErrors({ target_date: "Target date must be after start date" });
          setLoading(false);
          return;
        }
      }

      const result = await updateProject(currentProject.id, validatedData);

      if (result) {
        toast({
          title: "Success",
          description: "Project settings updated successfully",
        });
        navigate("/tasks");
      } else {
        toast({
          title: "Error",
          description: "Failed to update project settings",
          variant: "destructive",
        });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        error.issues.forEach((err) => {
          if (err.path) {
            fieldErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(fieldErrors);
      } else {
        toast({
          title: "Error",
          description: "An unexpected error occurred",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handleDelete = async () => {
    if (!currentProject) return;
    setLoading(true);
    try {
      const success = await deleteProject(currentProject.id);
      if (success) {
        toast({
          title: "Project deleted",
          description: "The project and its data have been removed.",
        });
        navigate("/");
      } else {
        toast({
          title: "Unable to delete project",
          description: "Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/tasks")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tasks
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-foreground flex items-center space-x-2">
            <Settings className="h-8 w-8" />
            <span>Project Settings</span>
          </h1>
          <p className="text-muted-foreground">
            Update your project information and timeline
          </p>
        </div>
      </div>

      {/* Settings Form */}
      <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>Project Information</CardTitle>
          <CardDescription>
            Manage your project details, timeline, and description
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Project Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Project Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Enter project name"
                maxLength={100}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Describe your project..."
                rows={4}
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {formData.description.length}/500 characters
              </p>
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description}</p>
              )}
            </div>

            {/* Start Date */}
            <div className="space-y-2">
              <Label htmlFor="start_date">Start Date</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => handleInputChange("start_date", e.target.value)}
              />
              {errors.start_date && (
                <p className="text-sm text-destructive">{errors.start_date}</p>
              )}
            </div>

            {/* Target Date */}
            <div className="space-y-2">
              <Label htmlFor="target_date">Target Completion Date</Label>
              <Input
                id="target_date"
                type="date"
                value={formData.target_date}
                onChange={(e) => handleInputChange("target_date", e.target.value)}
              />
              {errors.target_date && (
                <p className="text-sm text-destructive">{errors.target_date}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col space-y-4">
              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/tasks")}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Updating..." : "Update Project"}
                </Button>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="destructive"
                    className="w-full justify-center"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Project
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Project</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove this project and all related data. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={handleDelete}
                      disabled={loading}
                    >
                      {loading ? "Deleting..." : "Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}