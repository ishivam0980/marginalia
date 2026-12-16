"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((message, tone = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((items) => [...items, { id, message, tone }]);
    window.setTimeout(() => dismiss(id), 4200);
  }, [dismiss]);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed right-4 bottom-20 z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 md:bottom-6"
      >
        {toasts.map((item) => {
          const Icon =
            item.tone === "success"
              ? CheckCircle2
              : item.tone === "warning"
                ? TriangleAlert
                : Info;
          return (
            <div
              key={item.id}
              className={cn(
                "bg-surface border-border text-text shadow-[0_12px_32px_rgba(0,0,0,.16)] flex items-start gap-3 rounded-md border px-4 py-3",
                item.tone === "danger" && "border-danger"
              )}
            >
              <Icon
                size={18}
                className={item.tone === "success" ? "text-success" : item.tone === "warning" ? "text-warning" : "text-accent"}
                aria-hidden="true"
              />
              <p className="min-w-0 flex-1 text-sm leading-5">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="text-muted hover:text-text flex h-7 w-7 items-center justify-center rounded-sm"
                aria-label="Dismiss notification"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}
