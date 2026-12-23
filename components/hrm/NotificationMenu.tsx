"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import {
  useHrmNotifications,
  useMarkAllHrmNotificationsRead,
  useMarkHrmNotificationRead,
} from "@/hooks/api/use-hrm";
import { formatDateTime } from "@/lib/hrm-format";
import { getApiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

export function NotificationMenu({ dark = false }: { dark?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data, isLoading } = useHrmNotifications(25);
  const markOne = useMarkHrmNotificationRead();
  const markAll = useMarkAllHrmNotificationsRead();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const notifications = data?.notifications ?? [];
  const unread = data?.unread_count ?? 0;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ""}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors",
          dark ? "text-white/80 hover:bg-white/10" : "text-ink hover:bg-nav",
        )}
      >
        <Bell className="size-[18px]" />
        {unread > 0 ? (
          <span className="absolute top-0.5 right-0.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-semibold leading-4 text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl border border-ink/10 bg-white shadow-[0_16px_50px_rgba(24,34,45,0.18)]">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-nav/60 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">Notifications</p>
              <p className="text-[11px] text-muted">
                {unread > 0 ? `${unread} unread` : "You are all caught up"}
              </p>
            </div>
            {unread > 0 ? (
              <button
                type="button"
                disabled={markAll.isPending}
                onClick={() =>
                  markAll.mutate(undefined, {
                    onError: (err) => toast.error(getApiErrorMessage(err)),
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink hover:bg-white disabled:opacity-60"
              >
                <CheckCheck className="size-3.5" />
                Mark all read
              </button>
            ) : null}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {isLoading ? (
              <p className="px-4 py-6 text-center text-xs text-muted">Loading notifications...</p>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.read_at) {
                          markOne.mutate(n.id, {
                            onError: (err) => toast.error(getApiErrorMessage(err)),
                          });
                        }
                        if (n.link) {
                          setOpen(false);
                          router.push(n.link);
                        }
                      }}
                      className={cn(
                        "block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-nav/60",
                        !n.read_at && "bg-sky-50/50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-ink">{n.title}</p>
                        {!n.read_at ? (
                          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-sky-500" />
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{n.body}</p>
                      <p className="mt-1 text-[10px] text-muted/80">{formatDateTime(n.created_at)}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
