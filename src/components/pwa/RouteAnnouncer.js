"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function RouteAnnouncer() {
  const pathname = usePathname();
  const [message, setMessage] = useState("");
  const first = useRef(true);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const heading = document.querySelector("main h1");
      if (!first.current) {
        setMessage(heading?.textContent || document.title || "Page changed");
      }
      first.current = false;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <div role="status" aria-live="polite" className="sr-only">
      {message}
    </div>
  );
}
