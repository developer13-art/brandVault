import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListBadges, getListBadgesQueryKey, useCreateProject } from "@workspace/api-client-react";
import { requestUploadUrl, uploadToUrl } from "@/lib/upload";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { VideoPreview } from "@/components/video-preview";
import { ArrowRight, ArrowLeft, Upload, Loader2, Image as ImageIcon } from "lucide-react";
import { ProjectInputOverlayPosition } from "@workspace/api-client-react";

export default function NewProjectPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createProject = useCreateProject();
  
  const { data: badges } = useListBadges({
    query: { queryKey: getListBadgesQueryKey() }
  });

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  
  // Video upload
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoPath, setVideoPath] = useState<string | null>(null);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);

  // Badge selection/upload
  const [selectedBadgeId, setSelectedBadgeId] = useState<number | null>(null);
  const [selectedBadgeUrl, setSelectedBadgeUrl] = useState<string | null>(null);
  
  const [customBadgeFile, setCustomBadgeFile] = useState<File | null>(null);
  const [customBadgePreviewUrl, setCustomBadgePreviewUrl] = useState<string | null>(null);
  const [customBadgePath, setCustomBadgePath] = useState<string | null>(null);
  const [badgeUploading, setBadgeUploading] = useState(false);
  const [badgeProgress, setBadgeProgress] = useState(0);

  // Overlay Config
  const [position, setPosition] = useState<ProjectInputOverlayPosition>("bottom-right");
  const [size, setSize] = useState(20);
  const [opacity, setOpacity] = useState(100);

  const [submitting, setSubmitting] = useState(false);

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFile(file);
      setVideoPreviewUrl(URL.createObjectURL(file));
      if (!title) setTitle(file.name.split('.')[0]);
    }
  };

  const handleCustomBadgeSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCustomBadgeFile(file);
      setCustomBadgePreviewUrl(URL.createObjectURL(file));
      setSelectedBadgeId(null);
      setSelectedBadgeUrl(null);
    }
  };

  const handleSelectBadge = (badge: any) => {
    setSelectedBadgeId(badge.id);
    setSelectedBadgeUrl(`/api/storage${badge.imagePath}`);
    setCustomBadgeFile(null);
    setCustomBadgePreviewUrl(null);
  };

  const getEffectiveBadgeUrl = () => {
    return customBadgePreviewUrl || selectedBadgeUrl;
  };

  const handleNextStep = async () => {
    if (step === 1) {
      if (!title) {
        toast({ title: "Please enter a project title", variant: "destructive" });
        return;
      }
      if (!videoFile) {
        toast({ title: "Please select a video file", variant: "destructive" });
        return;
      }
      
      // Upload video if not already uploaded
      if (!videoPath) {
        try {
          setVideoUploading(true);
          const { uploadURL, objectPath } = await requestUploadUrl(videoFile.name, videoFile.size, videoFile.type);
          await uploadToUrl(uploadURL, videoFile, setVideoProgress);
          setVideoPath(objectPath);
        } catch (err) {
          toast({ title: "Video upload failed", variant: "destructive" });
          setVideoUploading(false);
          return;
        }
        setVideoUploading(false);
      }
      setStep(2);
    } else if (step === 2) {
      if (!selectedBadgeId && !customBadgeFile) {
        toast({ title: "Please select or upload a badge", variant: "destructive" });
        return;
      }

      // Upload custom badge if provided and not yet uploaded
      if (customBadgeFile && !customBadgePath) {
        try {
          setBadgeUploading(true);
          const { uploadURL, objectPath } = await requestUploadUrl(customBadgeFile.name, customBadgeFile.size, customBadgeFile.type);
          await uploadToUrl(uploadURL, customBadgeFile, setBadgeProgress);
          setCustomBadgePath(objectPath);
        } catch (err) {
          toast({ title: "Badge upload failed", variant: "destructive" });
          setBadgeUploading(false);
          return;
        }
        setBadgeUploading(false);
      }
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    }
  };

  const handleSubmit = () => {
    setSubmitting(true);
    createProject.mutate({
      data: {
        title,
        videoPath: videoPath!,
        badgePath: customBadgePath || undefined,
        badgeId: selectedBadgeId || undefined,
        overlayPosition: position,
        overlaySize: size,
        overlayOpacity: opacity / 100,
      }
    }, {
      onSuccess: (project) => {
        toast({ title: "Project created successfully" });
        setLocation(`/projects/${project.id}`);
      },
      onError: () => {
        toast({ title: "Failed to create project", variant: "destructive" });
        setSubmitting(false);
      }
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">New Project</h1>
          <p className="text-muted-foreground">Create a new branded video project in 4 easy steps.</p>
        </div>
      </div>

      <div className="flex gap-2 mb-8">
        {[1, 2, 3, 4].map(i => (
          <div 
            key={i} 
            className={`h-2 flex-1 rounded-full ${step >= i ? 'bg-primary' : 'bg-secondary'}`}
          />
        ))}
      </div>

      <Card>
        <CardContent className="p-6 md:p-8">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold mb-1">Step 1: Upload Video</h2>
                <p className="text-sm text-muted-foreground">Give your project a name and select a source video.</p>
              </div>
              
              <div className="space-y-4 max-w-xl">
                <div className="space-y-2">
                  <Label>Project Title</Label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Q3 Marketing Promo" />
                </div>
                
                <div className="space-y-2">
                  <Label>Source Video</Label>
                  {!videoFile ? (
                    <div className="border-2 border-dashed border-border rounded-lg p-12 text-center hover:bg-muted/50 transition-colors relative cursor-pointer">
                      <input 
                        type="file" 
                        accept="video/*" 
                        onChange={handleVideoSelect} 
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
                      <p className="text-sm font-medium">Click to select or drag and drop a video</p>
                      <p className="text-xs text-muted-foreground mt-1">MP4, WebM, or MOV</p>
                    </div>
                  ) : (
                    <div className="bg-muted p-4 rounded-lg flex items-center justify-between border">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="h-10 w-10 bg-primary/10 rounded flex items-center justify-center shrink-0">
                          <VideoPreview videoUrl={videoPreviewUrl} position="center" size={0} opacity={0} className="w-full h-full" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{videoFile.name}</p>
                          <p className="text-xs text-muted-foreground">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => {
                        setVideoFile(null);
                        setVideoPreviewUrl(null);
                        setVideoPath(null);
                      }}>Change</Button>
                    </div>
                  )}
                </div>

                {videoUploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span>Uploading video...</span>
                      <span>{videoProgress}%</span>
                    </div>
                    <Progress value={videoProgress} className="h-2" />
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold mb-1">Step 2: Select Overlay Asset</h2>
                <p className="text-sm text-muted-foreground">Choose a badge from your library or upload a new one.</p>
              </div>

              <div className="space-y-6">
                {badges && badges.length > 0 && (
                  <div className="space-y-3">
                    <Label>From Library</Label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
                      {badges.map(badge => (
                        <div 
                          key={badge.id}
                          className={`aspect-square rounded-lg border-2 p-3 flex flex-col items-center justify-center cursor-pointer transition-all ${selectedBadgeId === badge.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                          onClick={() => handleSelectBadge(badge)}
                        >
                          <img src={`/api/storage${badge.imagePath}`} className="w-full h-full object-contain mb-2 drop-shadow-md" alt={badge.name} />
                          <span className="text-[10px] text-center w-full truncate text-muted-foreground">{badge.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <Label>Or Upload New Asset</Label>
                  {!customBadgeFile ? (
                    <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:bg-muted/50 transition-colors relative cursor-pointer max-w-xl">
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleCustomBadgeSelect} 
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <ImageIcon className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm font-medium">Click to select an image</p>
                      <p className="text-xs text-muted-foreground mt-1">PNG with transparency recommended</p>
                    </div>
                  ) : (
                    <div className="bg-muted p-4 rounded-lg flex items-center justify-between border max-w-xl">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="h-10 w-10 bg-black/5 dark:bg-white/5 rounded flex items-center justify-center shrink-0 p-1">
                          <img src={customBadgePreviewUrl!} alt="Preview" className="w-full h-full object-contain" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{customBadgeFile.name}</p>
                          <p className="text-xs text-muted-foreground">Custom Upload</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => {
                        setCustomBadgeFile(null);
                        setCustomBadgePreviewUrl(null);
                      }}>Clear</Button>
                    </div>
                  )}
                </div>

                {badgeUploading && (
                  <div className="space-y-2 max-w-xl">
                    <div className="flex justify-between text-xs font-medium">
                      <span>Uploading badge...</span>
                      <span>{badgeProgress}%</span>
                    </div>
                    <Progress value={badgeProgress} className="h-2" />
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold mb-1">Step 3: Configure Overlay</h2>
                <p className="text-sm text-muted-foreground">Position, scale, and adjust the opacity of your brand asset.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-3">
                    <Label>Position</Label>
                    <Select value={position} onValueChange={(v: any) => setPosition(v)}>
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
                      <Label>Size ({size}%)</Label>
                    </div>
                    <Slider 
                      value={[size]} 
                      onValueChange={([v]) => setSize(v)} 
                      min={5} max={100} step={1} 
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
                    />
                  </div>
                </div>

                <div>
                  <Label className="mb-3 block">Live Preview</Label>
                  <VideoPreview 
                    videoUrl={videoPreviewUrl}
                    badgeUrl={getEffectiveBadgeUrl()}
                    position={position}
                    size={size}
                    opacity={opacity / 100}
                    className="shadow-md"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="text-center py-8">
                <h2 className="text-2xl font-bold mb-2">Ready to create!</h2>
                <p className="text-muted-foreground max-w-md mx-auto mb-8">
                  Your project "{title}" is fully configured and ready to be processed.
                </p>
                <div className="max-w-md mx-auto">
                  <VideoPreview 
                    videoUrl={videoPreviewUrl}
                    badgeUrl={getEffectiveBadgeUrl()}
                    position={position}
                    size={size}
                    opacity={opacity / 100}
                    className="shadow-xl"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mt-8 pt-6 border-t">
            <Button 
              variant="outline" 
              onClick={() => setStep(step - 1)}
              disabled={step === 1 || videoUploading || badgeUploading || submitting}
            >
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            
            {step < 4 ? (
              <Button onClick={handleNextStep} disabled={videoUploading || badgeUploading}>
                {videoUploading || badgeUploading ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading...</>
                ) : (
                  <>Next Step <ArrowRight className="h-4 w-4 ml-2" /></>
                )}
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...</>
                ) : (
                  "Create Project"
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
