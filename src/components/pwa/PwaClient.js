"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";

export default function PwaClient({ user }) {
  const [online, setOnline] = useState(true);
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [installEvent, setInstallEvent] = useState(null);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [iosHint, setIosHint] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    window.queueMicrotask(() => {
      setOnline(navigator.onLine);
      if (sessionStorage.getItem("pwa-install-dismissed") === "true") {
        setInstallDismissed(true);
      }
    });
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (ios && window.matchMedia("(display-mode: standalone)").matches === false) {
      window.queueMicrotask(() => setIosHint(true));
    }
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    const onInstall = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    window.addEventListener("beforeinstallprompt", onInstall);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", onInstall);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => registration.unregister());
      });
      if ("caches" in window) {
        caches.keys().then((keys) => {
          keys.filter((key) => key.startsWith("igh-")).forEach((key) => caches.delete(key));
        });
      }
      return;
    }
    navigator.serviceWorker.register("/sw.js").then((registration) => {
      if (registration.waiting) setWaitingWorker(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            setWaitingWorker(worker);
          }
        });
      });
    });
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (user?.id) {
      const previous = localStorage.getItem("pwa-user-id");
      if (previous && previous !== user.id) {
        navigator.serviceWorker.ready.then((registration) => {
          registration.active?.postMessage({ type: "CLEAR_USER_CACHES" });
        });
      }
      localStorage.setItem("pwa-user-id", user.id);
      navigator.serviceWorker.ready.then((registration) => {
        registration.active?.postMessage({ type: "SET_USER_STATE", signedIn: true });
      });
    }
    else {
      localStorage.removeItem("pwa-user-id");
      navigator.serviceWorker.ready.then((registration) => {
        registration.active?.postMessage({ type: "SET_USER_STATE", signedIn: false });
        registration.active?.postMessage({ type: "CLEAR_USER_CACHES" });
      });
    }
  }, [user?.id]);

  useEffect(() => {
    if (!waitingWorker) return;
    toast("New version available.", "info");
  }, [waitingWorker, toast]);

  async function refreshWorker() {
    waitingWorker?.postMessage({ type: "SKIP_WAITING" });
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
  }

  async function installApp() {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  }

  function dismissInstall() {
    setInstallDismissed(true);
    sessionStorage.setItem("pwa-install-dismissed", "true");
  }

  return (
    <>
      {!online ? (
        <div role="status" className="bg-warning text-accent-contrast fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom)+0.5rem)] z-[85] rounded-sm px-3 py-2 text-xs shadow lg:bottom-4">
          Offline. Showing saved content.
        </div>
      ) : null}
      {waitingWorker ? (
        <button type="button" onClick={refreshWorker} className="bg-accent text-accent-contrast fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom)+0.5rem)] left-4 z-[85] h-10 rounded-sm px-4 text-xs shadow lg:bottom-4">
          Refresh new version
        </button>
      ) : null}
      {installEvent && !installDismissed && window.matchMedia("(display-mode: standalone)").matches === false ? (
        <div className="bg-surface border-border text-text fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom)+0.5rem)] z-[85] flex items-center gap-1 rounded-sm border p-1 shadow-sm lg:bottom-4">
          <button type="button" onClick={installApp} className="hover:bg-surface-2 h-8 rounded-sm px-3 text-xs font-medium">
            Install app
          </button>
          <button type="button" onClick={dismissInstall} aria-label="Dismiss install prompt" className="text-muted hover:text-text flex h-8 w-8 items-center justify-center rounded-sm text-sm">
            ×
          </button>
        </div>
      ) : null}
      {iosHint ? (
        <button type="button" onClick={() => setIosHint(false)} className="bg-surface border-border text-text fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom)+0.5rem)] z-[85] max-w-[280px] rounded-sm border px-4 py-3 text-left text-xs shadow-sm lg:bottom-4">
          On iPhone or iPad: tap Share, then Add to Home Screen.
        </button>
      ) : null}
    </>
  );
}
