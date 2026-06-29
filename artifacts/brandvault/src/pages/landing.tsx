import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
  
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground">
      <header className="container mx-auto px-6 py-6 flex items-center justify-between border-b border-border/40">
        <div className="flex items-center gap-2">
          <img src={`${basePath}/logo.svg`} alt="BrandVault" className="h-8 w-auto" />
          <span className="font-bold text-xl tracking-tight">BrandVault</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/sign-in" className="text-sm font-medium hover:text-primary transition-colors">
            Sign In
          </Link>
          <Link href="/sign-up">
            <Button>Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 max-w-4xl mx-auto">
          <div className="inline-flex items-center rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-secondary text-secondary-foreground mb-8">
            The standard for video branding
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter leading-tight mb-8">
            Brand your videos with <span className="text-primary">unreasonable speed.</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl text-balance">
            Stop fighting with heavy video editors just to add a logo. BrandVault is the fast, precise, and professional way to watermark and brand your video content.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/sign-up">
              <Button size="lg" className="h-12 px-8 text-base shadow-lg shadow-primary/20">
                Start Branding Free
              </Button>
            </Link>
          </div>
        </section>

        <section className="bg-secondary/30 border-t border-border py-24">
          <div className="container mx-auto px-6 max-w-5xl">
            <div className="grid md:grid-cols-3 gap-12">
              <div>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-6">
                  <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                </div>
                <h3 className="text-xl font-bold mb-3">Lightning Fast</h3>
                <p className="text-muted-foreground">Upload, position, and process in seconds. Built for high-volume creator workflows.</p>
              </div>
              <div>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-6">
                  <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                </div>
                <h3 className="text-xl font-bold mb-3">Pixel Perfect</h3>
                <p className="text-muted-foreground">Live real-time preview of your overlay. Position exactly where you want it.</p>
              </div>
              <div>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-6">
                  <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                </div>
                <h3 className="text-xl font-bold mb-3">Asset Library</h3>
                <p className="text-muted-foreground">Save your logos, watermarks, and badges for instant access across all projects.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <div className="container mx-auto px-6 flex justify-between items-center">
          <span>© 2025 BrandVault</span>
          <div className="flex gap-4">
            <a href="#" className="hover:text-primary">Terms</a>
            <a href="#" className="hover:text-primary">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
