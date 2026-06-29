import { cn } from "@/lib/utils";

interface VideoPreviewProps {
  videoUrl?: string | null;
  badgeUrl?: string | null;
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center";
  size: number;
  opacity: number;
  className?: string;
}

export function VideoPreview({ videoUrl, badgeUrl, position, size, opacity, className }: VideoPreviewProps) {
  
  const getPositionClasses = () => {
    switch (position) {
      case "top-left": return "top-4 left-4";
      case "top-right": return "top-4 right-4";
      case "bottom-left": return "bottom-4 left-4";
      case "bottom-right": return "bottom-4 right-4";
      case "center": return "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2";
      default: return "bottom-4 right-4";
    }
  };

  return (
    <div className={cn("relative bg-black rounded-lg overflow-hidden border border-border aspect-video flex items-center justify-center", className)}>
      {videoUrl ? (
        <video 
          src={videoUrl} 
          className="w-full h-full object-contain" 
          controls 
          autoPlay 
          muted 
          loop 
          playsInline
        />
      ) : (
        <div className="text-muted-foreground text-sm flex flex-col items-center">
          <svg className="w-12 h-12 mb-2 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
          No video uploaded
        </div>
      )}

      {badgeUrl && (
        <div 
          className={cn("absolute pointer-events-none transition-all duration-200", getPositionClasses())}
          style={{ width: `${size}%`, opacity }}
        >
          <img 
            src={badgeUrl} 
            alt="Badge Overlay" 
            className="w-full h-auto object-contain drop-shadow-lg"
          />
        </div>
      )}
    </div>
  );
}
