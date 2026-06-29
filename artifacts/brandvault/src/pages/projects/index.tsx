import { useListProjects, getListProjectsQueryKey, useDeleteProject } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Video, MoreHorizontal, Download, Trash2, Edit } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function ProjectsPage() {
  const { data: projects, isLoading } = useListProjects({
    query: { queryKey: getListProjectsQueryKey() }
  });
  const deleteProject = useDeleteProject();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    if (confirm("Are you sure you want to delete this project?")) {
      deleteProject.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          toast({ title: "Project deleted" });
        }
      });
    }
  };

  if (isLoading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">Projects</h1>
          <p className="text-muted-foreground">Manage your branded videos.</p>
        </div>
        <Link href="/projects/new">
          <Button>New Project</Button>
        </Link>
      </div>

      {!projects?.length ? (
        <Card className="border-dashed">
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Video className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Create your first project to start branding your videos.
            </p>
            <Link href="/projects/new">
              <Button>Create Project</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4">
          {projects.map(project => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="hover-elevate cursor-pointer transition-colors hover:bg-muted/30 group">
                <div className="flex items-center justify-between p-4 sm:p-6">
                  <div className="flex items-center gap-6">
                    <div className="h-16 w-24 bg-black rounded-md flex items-center justify-center overflow-hidden relative border border-border">
                      {project.videoPath ? (
                        <video src={`/api/storage${project.videoPath}`} className="w-full h-full object-cover opacity-50" />
                      ) : (
                        <Video className="h-6 w-6 text-muted-foreground" />
                      )}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Video className="h-6 w-6 text-white/70" />
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{project.title}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold
                          ${project.status === 'completed' ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' : 
                            project.status === 'processing' ? 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800' :
                            project.status === 'failed' ? 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800' :
                            'bg-secondary text-secondary-foreground border-border'
                          }
                        `}>
                          {project.status}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(project.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {project.status === 'completed' && project.outputPath && (
                      <Button variant="outline" size="sm" className="hidden sm:flex" asChild onClick={(e) => e.stopPropagation()}>
                        <a href={`/api/storage${project.outputPath}`} download target="_blank" rel="noreferrer">
                          <Download className="h-4 w-4 mr-2" /> Download
                        </a>
                      </Button>
                    )}
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenuItem asChild>
                          <Link href={`/projects/${project.id}`}>
                            <Edit className="h-4 w-4 mr-2" /> Edit
                          </Link>
                        </DropdownMenuItem>
                        {project.status === 'completed' && project.outputPath && (
                          <DropdownMenuItem asChild>
                            <a href={`/api/storage${project.outputPath}`} download target="_blank" rel="noreferrer">
                              <Download className="h-4 w-4 mr-2" /> Download
                            </a>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={(e) => handleDelete(project.id, e as any)} className="text-destructive">
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
