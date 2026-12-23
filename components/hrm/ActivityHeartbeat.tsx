"use client";

import { useEffect, useRef } from "react";
import { sendActivityHeartbeat } from "@/hooks/api/use-hrm";

const HEARTBEAT_INTERVAL_MS = 45_000;
const IDLE_AFTER_MS = 5 * 60_000;
const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
  "pointerdown",
  "pointermove",
  "keydown",
  "scroll",
  "touchstart",
  "focus",
];

/**
 * Reports real user interaction to the backend so "active usage" stays distinct
 * from logged-in session duration. Only sends heartbeats while the tab is visible
 * and the user interacted within the idle window; an idle tab reports inactive.
 */
export function ActivityHeartbeat() {
  const lastInteractionRef = useRef<number>(0);
  const lastReportedActiveRef = useRef<boolean | null>(null);

  useEffect(() => {
    lastInteractionRef.current = Date.now();

    const markInteraction = () => {
      lastInteractionRef.current = Date.now();
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        lastReportedActiveRef.current = false;
        void sendActivityHeartbeat(false).catch(() => undefined);
      } else {
        lastInteractionRef.current = Date.now();
      }
    };

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, markInteraction, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);

    const timer = window.setInterval(() => {
      const visible = document.visibilityState === "visible";
      const recentlyActive =
        visible && Date.now() - lastInteractionRef.current < IDLE_AFTER_MS;
      if (recentlyActive) {
        lastReportedActiveRef.current = true;
        void sendActivityHeartbeat(true).catch(() => undefined);
      } else if (lastReportedActiveRef.current !== false) {
        lastReportedActiveRef.current = false;
        void sendActivityHeartbeat(false).catch(() => undefined);
      }
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, markInteraction);
      }
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
    };
  }, []);

  return null;
}
