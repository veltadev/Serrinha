import { ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useProject } from "@/contexts/ProjectContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { 
  BarChart3, 
  CheckSquare, 
  DollarSign, 
  FileText, 
  Flag, 
  Home, 
  Settings, 
  Sprout, 
  Users,
  ArrowLeft
} from "lucide-react";

const navItems = [
  { to: "/dashboard", icon: Home, label: "Dashboard" },
  { to: "/tasks", icon: CheckSquare, label: "Tasks" },
  { to: "/milestones", icon: Flag, label: "Milestones" },
  { to: "/budget", icon: DollarSign, label: "Budget" },
  { to: "/documents", icon: FileText, label: "Documents" },
  { to: "/contacts", icon: Users, label: "Contacts" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
];

interface LayoutProps {
  children?: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { currentProject, setCurrentProject } = useProject();
  const navigate = useNavigate();

  if (!currentProject) {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-gradient-sky">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm shadow-soft">
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => { setCurrentProject(null); navigate("/"); }}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Projects
            </Button>
            <div className="flex items-center space-x-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-earth text-primary-foreground shadow-soft">
                <Sprout className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-bold text-foreground">{currentProject.name}</h1>
                <p className="text-sm text-muted-foreground">
                  {currentProject.description || "Farm development project"}
                </p>
              </div>
            </div>
          </div>
          
          <Button variant="outline" size="sm" asChild>
            <NavLink to="/settings">
              <Settings className="mr-2 h-4 w-4" />
              Project Settings
            </NavLink>
          </Button>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 border-r border-border bg-card/60 backdrop-blur-sm shadow-soft">
          <nav className="p-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                      "hover:bg-secondary/80 hover:shadow-soft",
                      isActive 
                        ? "bg-primary text-primary-foreground shadow-soft" 
                        : "text-muted-foreground hover:text-foreground"
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
}