"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";

export default function PwaClient({ user }) {
  const [online, setOnline] = useState(true);
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [installEvent, setInstallEvent] = useState(null);
  const [iosHint, setIosHint] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    window.queueMicrotask(() => setOnline(navigator.onLine));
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
    if (process.env.NODE_ENV !== "production") return;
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

  return (
    <>
      {!online ? (
        <div role="status" className="bg-warning text-accent-contrast fixed right-4 bottom-20 z-[85] rounded-sm px-3 py-2 text-xs shadow md:bottom-4">
          Offline. Showing saved content.
        </div>
      ) : null}
      {waitingWorker ? (
        <button type="button" onClick={refreshWorker} className="bg-accent text-accent-contrast fixed bottom-20 left-4 z-[85] h-11 rounded-sm px-4 text-sm md:bottom-4">
          Refresh new version
        </button>
      ) : null}
      {installEvent && window.matchMedia("(display-mode: standalone)").matches === false ? (
        <button type="button" onClick={installApp} className="bg-surface border-border text-text fixed right-4 bottom-32 z-[85] h-11 rounded-sm border px-4 text-sm md:bottom-16">
          Install app
        </button>
      ) : null}
      {iosHint ? (
        <button type="button" onClick={() => setIosHint(false)} className="bg-surface border-border text-text fixed right-4 bottom-32 z-[85] max-w-[280px] rounded-sm border px-4 py-3 text-left text-xs md:bottom-16">
          On iPhone or iPad: tap Share, then Add to Home Screen.
        </button>
      ) : null}
    </>
  );
}
