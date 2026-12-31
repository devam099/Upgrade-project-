import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isInstallPromptEvent(e: Event): e is BeforeInstallPromptEvent {
  return "prompt" in e && typeof e.prompt === "function";
}

export function InstallAppButton({ variant = "sidebar" }: { variant?: "sidebar" | "topbar" }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator && navigator.standalone === true);
    if (standalone) {
      setInstalled(true);
      return;
    }

    function onBeforeInstall(e: Event) {
      e.preventDefault();
      if (isInstallPromptEvent(e)) {
        setDeferredPrompt(e);
      }
    }

    function onInstalled() {
      setInstalled(true);
      setDeferredPrompt(null);
      toast.success("Upgrade installed on your device!");
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setHelpOpen(true);
  }

  return (
    <>
      {variant === "topbar" ? (
        <Button
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
          onClick={() => void handleInstall()}
        >
          <Download size={14} />
          Install App
        </Button>
      ) : (
        <button
          type="button"
          className="nav-item w-full text-left"
          onClick={() => void handleInstall()}
        >
          <Download size={18} />
          <span>Install App</span>
        </button>
      )}

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone size={18} className="text-success" />
              Install Upgrade on your device
            </DialogTitle>
            <DialogDescription>
              Use Upgrade like a native app with offline support and no browser bar.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div className="rounded-lg border border-border bg-card p-3.5">
              <p className="font-semibold mb-1">Android / Desktop (Chrome or Edge)</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tap the <strong>Install</strong> icon in the address bar (or open browser menu{" "}
                <strong>⋮ → Install app / Add to Home screen</strong>).
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-3.5">
              <p className="font-semibold mb-1">iPhone / iPad (Safari)</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tap the <strong>Share</strong> button at the bottom of Safari, then select{" "}
                <strong>Add to Home Screen</strong>.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
