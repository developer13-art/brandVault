import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGetProject, getGetProjectQueryKey, useUpdateProject, useProcessProject } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { VideoPreview } from "@/components/video-preview";
import { ArrowLeft, Loader2, Download, Save, Play } from "lucide-react";
import { ProjectUpdateOverlayPosition } from "@workspace/api-client-react";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id, 10);
  
  const { data: project, isLoading } = useGetProject(projectId, {
    query: { enabled: !!projectId, queryKey: getGetProjectQueryKey(projectId) }
  });
  
  const updateProject = useUpdateProject();
  const processProject = useProcessProject();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [position, setPosition] = useState<ProjectUpdateOverlayPosition>("bottom-right");
  const [size, setSize] = useState(20);
  const [opacity, setOpacity] = useState(100);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (project) {
      setTitle(project.title);
      setPosition(project.overlayPosition as ProjectUpdateOverlayPosition);
      setSize(project.overlaySize);
      setOpacity(Math.round(project.overlayOpacity * 100));
    }
  }, [project]);

  if (isLoading || !project) {
    return <div className="p-8">Loading...</div>;
  }

  const handleSave = () => {
    setIsSaving(true);
    updateProject.mutate({
      id: projectId,
      data: {
        title,
        overlayPosition: position,
        overlaySize: size,
        overlayOpacity: opacity / 100
      }
    }, {
      onSuccess: () => {
        toast({ title: "Project saved" });
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
        setIsSaving(false);
      },
      onError: () => {
        toast({ title: "Failed to save project", variant: "destructive" });
        setIsSaving(false);
      }
    });
  };

  const handleProcess = () => {
    processProject.mutate({ id: projectId }, {
      onSuccess: () => {
        toast({ title: "Processing started", description: "Your video is being processed." });
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
      },
      onError: () => {
        toast({ title: "Failed to start processing", variant: "destructive" });
      }
    });
  };

  const isProcessing = project.status === "processing";
  const isCompleted = project.status === "completed";

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-2">
        <Link href="/projects">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{project.title}</h1>
        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold
          ${project.status === 'completed' ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' : 
            project.status === 'processing' ? 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800' :
            project.status === 'failed' ? 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800' :
            'bg-secondary text-secondary-foreground border-border'
          }
        `}>
          {project.status}
        </span>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-4 md:p-6">
              <VideoPreview 
                videoUrl={project.videoPath ? `/api/storage${project.videoPath}` : null}
                badgeUrl={project.badgePath ? `/api/storage${project.badgePath}` : (project as any).badge?.imagePath ? `/api/storage${(project as any).badge.imagePath}` : null}
                position={position}
                size={size}
                opacity={opacity / 100}
                className="w-full shadow-lg"
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-2">
                <Label>Project Title</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} disabled={isProcessing} />
              </div>

              <div className="space-y-3">
                <Label>Overlay Position</Label>
                <Select value={position} onValueChange={(v: any) => setPosition(v)} disabled={isProcessing}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="top-left">Top Left</SelectItem>
                    <SelectItem value="top-right">Top Right</SelectItem>
                    <SelectItem value="bottom-left">Bottom Left</SelectItem>
                    <SelectItem value="bottom-right">Bottom Right</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>Scale ({size}%)</Label>
                </div>
                <Slider 
                  value={[size]} 
                  onValueChange={([v]) => setSize(v)} 
                  min={5} max={100} step={1}
                  disabled={isProcessing}
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>Opacity ({opacity}%)</Label>
                </div>
                <Slider 
                  value={[opacity]} 
                  onValueChange={([v]) => setOpacity(v)} 
                  min={10} max={100} step={1}
                  disabled={isProcessing}
                />
              </div>

              <div className="pt-4 border-t flex flex-col gap-3">
                {!isProcessing && !isCompleted && (
                  <>
                    <Button variant="outline" className="w-full" onClick={handleSave} disabled={isSaving}>
                      {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      Save Configuration
                    </Button>
                    <Button className="w-full" onClick={handleProcess}>
                      <Play className="h-4 w-4 mr-2" /> Start Processing
                    </Button>
                  </>
                )}

                {isProcessing && (
                  <Button disabled className="w-full">
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing Video...
                  </Button>
                )}

                {isCompleted && (
                  <>
                    <Button variant="outline" className="w-full" onClick={handleSave} disabled={isSaving}>
                      {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      Update Config
                    </Button>
                    <Button className="w-full" onClick={handleProcess}>
                      <Play className="h-4 w-4 mr-2" /> Reprocess
                    </Button>
                    {project.outputPath && (
                      <Button variant="secondary" className="w-full" asChild>
                        <a href={`/api/storage${project.outputPath}`} download target="_blank" rel="noreferrer">
                          <Download className="h-4 w-4 mr-2" /> Download Final Video
                        </a>
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
