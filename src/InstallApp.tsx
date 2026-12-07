import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import "./install.css";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let installPrompt: InstallPromptEvent | null = null;
const changedEvent = "projectx-install-state";

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event as InstallPromptEvent;
  window.dispatchEvent(new Event(changedEvent));
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  window.dispatchEvent(new Event(changedEvent));
});

function installed() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
}

export default function InstallApp({ compact = false }: { compact?: boolean }) {
  const [ready, setReady] = useState(Boolean(installPrompt));
  const [isInstalled, setIsInstalled] = useState(installed);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const update = () => {
      setReady(Boolean(installPrompt));
      setIsInstalled(installed());
    };
    window.addEventListener(changedEvent, update);
    return () => window.removeEventListener(changedEvent, update);
  }, []);

  async function install() {
    if (!installPrompt) {
      setShowHelp(true);
      return;
    }
    const event = installPrompt;
    installPrompt = null;
    setReady(false);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === "accepted") setIsInstalled(true);
    } catch {
      setShowHelp(true);
    }
  }

  if (isInstalled) return null;
  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent);
  return (
    <div className={`install-app ${compact ? "compact" : ""}`}>
      <button type="button" className="install-button" onClick={() => void install()} aria-label="Install ProjectX" title="Install ProjectX">
        <Download size={18} />
        {!compact && <span>Install app</span>}
      </button>
      {showHelp && !ready && (
        <div className="install-help" role="status">
          <button type="button" className="install-help-close" onClick={() => setShowHelp(false)} aria-label="Close install instructions"><X size={16} /></button>
          {isAppleMobile
            ? "To install ProjectX, tap Share in your browser, then Add to Home Screen."
            : "To install ProjectX, open your browser menu and choose Install app or Add to Home Screen."}
        </div>
      )}
    </div>
  );
}
