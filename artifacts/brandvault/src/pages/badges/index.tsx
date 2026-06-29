import { useListBadges, getListBadgesQueryKey, useCreateBadge, useDeleteBadge } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Image as ImageIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { requestUploadUrl, uploadToUrl } from "@/lib/upload";
import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

export default function BadgesPage() {
  const { data: badges, isLoading } = useListBadges({
    query: { queryKey: getListBadgesQueryKey() }
  });
  const deleteBadge = useDeleteBadge();
  const createBadge = useCreateBadge();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [name, setName] = useState("");
  const [type, setType] = useState<"logo" | "watermark" | "badge" | "custom">("logo");
  const [file, setFile] = useState<File | null>(null);

  const handleDelete = (id: number) => {
    if (confirm("Delete this badge?")) {
      deleteBadge.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBadgesQueryKey() });
          toast({ title: "Badge deleted" });
        }
      });
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !name) return;

    try {
      setUploading(true);
      const { uploadURL, objectPath } = await requestUploadUrl(file.name, file.size, file.type);
      await uploadToUrl(uploadURL, file, setProgress);
      
      createBadge.mutate({
        data: {
          name,
          badgeType: type,
          imagePath: objectPath
        }
      }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBadgesQueryKey() });
          setOpen(false);
          setFile(null);
          setName("");
          setProgress(0);
          toast({ title: "Badge uploaded successfully" });
        }
      });
    } catch (err) {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">Asset Library</h1>
          <p className="text-muted-foreground">Manage your logos, watermarks, and badges.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Upload Asset</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload New Asset</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Primary Logo (White)" />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v: any) => setType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="logo">Logo</SelectItem>
                    <SelectItem value="watermark">Watermark</SelectItem>
                    <SelectItem value="badge">Badge</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Image File (PNG with transparency recommended)</Label>
                <Input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setFile(f);
                      if (!name) setName(f.name.split('.')[0]);
                    }
                  }}
                  required
                />
              </div>
              
              {uploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Uploading...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={uploading}>Cancel</Button>
                <Button type="submit" disabled={!file || !name || uploading}>Upload</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div>Loading...</div>
      ) : !badges?.length ? (
        <Card className="border-dashed">
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <ImageIcon className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No assets yet</h3>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Upload logos or watermarks to use them in your projects.
            </p>
            <Button onClick={() => setOpen(true)}>Upload Asset</Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {badges.map(badge => (
            <Card key={badge.id} className="overflow-hidden group flex flex-col">
              <div className="aspect-square bg-black/5 dark:bg-white/5 relative p-6 flex items-center justify-center checkered-bg">
                <img 
                  src={`/api/storage${badge.imagePath}`} 
                  alt={badge.name}
                  className="max-w-full max-h-full object-contain drop-shadow-md" 
                />
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="destructive" size="icon" className="h-8 w-8 rounded-full" onClick={() => handleDelete(badge.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <CardContent className="p-4 flex-1 flex flex-col justify-center border-t border-border">
                <h3 className="font-semibold text-sm truncate" title={badge.name}>{badge.name}</h3>
                <p className="text-xs text-muted-foreground capitalize mt-1">{badge.badgeType}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
