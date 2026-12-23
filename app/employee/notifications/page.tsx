"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Inbox, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  useMarkAllMyNotificationsRead,
  useMarkMyNotificationRead,
  useMyNotifications,
} from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDateTime } from "@/lib/hrm-format";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  StatCard,
} from "@/components/hrm/ui";
import { cn } from "@/lib/utils";

type Filter = "all" | "unread";

function EmployeeNotificationsPageContent() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const { data, isLoading, isError, error, refetch, isFetching } =
    useMyNotifications(100);
  const markOne = useMarkMyNotificationRead();
  const markAll = useMarkAllMyNotificationsRead();

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unread_count ?? 0;
  const visible =
    filter === "unread" ? notifications.filter((n) => !n.read_at) : notifications;

  const openNotification = (id: string, readAt: string | null, link: string | null) => {
    if (!readAt) {
      markOne.mutate(id, {
        onError: (err) => toast.error(getApiErrorMessage(err)),
      });
    }
    if (link && link.startsWith("/")) {
      router.push(link);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        description="Leave decisions, shift exchange updates, payslips and other HR alerts sent to your account and email."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
            </button>
            {unreadCount > 0 ? (
              <button
                type="button"
                disabled={markAll.isPending}
                onClick={() =>
                  markAll.mutate(undefined, {
                    onSuccess: () => toast.success("All notifications marked as read."),
                    onError: (err) => toast.error(getApiErrorMessage(err)),
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
              >
                <CheckCheck className="size-4" />
                {markAll.isPending ? "Marking..." : "Mark all read"}
              </button>
            ) : null}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard
          label="Total notifications"
          value={notifications.length}
          sub="Latest 100 shown"
          icon={Bell}
        />
        <StatCard
          label="Unread"
          value={unreadCount}
          sub={unreadCount > 0 ? "Awaiting your attention" : "You are all caught up"}
          icon={Inbox}
          tone={unreadCount > 0 ? "warning" : "success"}
        />
        <StatCard
          label="Read"
          value={notifications.length - unreadCount}
          sub="Already reviewed"
          icon={CheckCheck}
          tone="info"
        />
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap gap-1 rounded-xl border border-ink/10 bg-nav/40 p-1">
          {(
            [
              { id: "all", label: "All", count: notifications.length },
              { id: "unread", label: "Unread", count: unreadCount },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                filter === item.id
                  ? "bg-ink text-white"
                  : "text-muted hover:bg-white hover:text-ink"
              }`}
            >
              {item.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  filter === item.id ? "bg-white/20 text-white" : "bg-white text-muted"
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ErrorBanner
              message={getApiErrorMessage(error, "Unable to load notifications.")}
            />
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
            >
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <p className="py-12 text-center text-xs text-muted">Loading notifications...</p>
        ) : visible.length === 0 ? (
          <EmptyState
            title={filter === "unread" ? "No unread notifications" : "No notifications yet"}
            description={
              filter === "unread"
                ? "You have read every notification."
                : "HR alerts and updates will appear here."
            }
            icon={Bell}
          />
        ) : (
          <ul className="space-y-2.5">
            {visible.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openNotification(n.id, n.read_at, n.link)}
                  disabled={markOne.isPending}
                  className={cn(
                    "block w-full cursor-pointer rounded-xl border p-4 text-left transition-colors",
                    n.read_at
                      ? "border-ink/8 bg-white hover:bg-nav/50"
                      : "border-sky-200 bg-sky-50/60 hover:bg-sky-50",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          n.read_at ? "bg-transparent" : "bg-sky-500",
                        )}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">{n.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{n.body}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone={n.read_at ? "neutral" : "info"}>
                        {n.read_at ? "Read" : "Unread"}
                      </Badge>
                      <span className="text-[10px] text-muted">
                        {formatDateTime(n.created_at)}
                      </span>
                    </div>
                  </div>
                  {n.link ? (
                    <p className="mt-2 pl-[18px] text-[11px] font-medium text-ink">
                      Open related page →
                    </p>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function EmployeeNotificationsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeeNotificationsPageContent />
    </Suspense>
  );
}
