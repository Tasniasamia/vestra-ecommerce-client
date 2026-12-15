"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Image as ImageIcon,
  Package,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { useMediaList } from "@/hooks/api/use-media";
import { useUsers } from "@/hooks/api/use-users";

const MONTHLY_REVENUE = [
  { month: "Jan", value: 28 },
  { month: "Feb", value: 42 },
  { month: "Mar", value: 36 },
  { month: "Apr", value: 58 },
  { month: "May", value: 51 },
  { month: "Jun", value: 74 },
  { month: "Jul", value: 68 },
  { month: "Aug", value: 86 },
  { month: "Sep", value: 79 },
  { month: "Oct", value: 92 },
  { month: "Nov", value: 88 },
  { month: "Dec", value: 100 },
];

export default function AdminDashboardPage() {
  const { data: usersData, isLoading: usersLoading } = useUsers({ page: 1, limit: 8 });
  const { data: mediaData, isLoading: mediaLoading } = useMediaList({ page: 1, limit: 6 });

  const users = usersData?.users ?? [];
  const totalUsers = usersData?.pagination.total ?? 0;
  const verifiedUsers = users.filter((u) => u.is_verified).length;
  const adminUsers = users.filter((u) => u.role === "admin").length;
  const totalMedia = mediaData?.pagination.total ?? 0;

  const kpiCards = [
    {
      label: "Delivered Orders",
      value: "0",
      trend: "0%",
      sub: "vs last month",
      icon: ShoppingBag,
      tint: "bg-gradient-to-br from-emerald-50/80 via-white to-white",
      iconBg: "bg-emerald-100/80 text-emerald-700",
    },
    {
      label: "Total Products",
      value: "12",
      trend: "+100%",
      sub: "Active in storefront",
      icon: Package,
      tint: "bg-gradient-to-br from-sky-50/80 via-white to-white",
      iconBg: "bg-sky-100/80 text-sky-700",
    },
    {
      label: "Media Assets",
      value: mediaLoading ? "—" : String(totalMedia),
      trend: "Live",
      sub: "Hosted on Cloudinary",
      icon: ImageIcon,
      tint: "bg-gradient-to-br from-amber-50/80 via-white to-white",
      iconBg: "bg-amber-100/80 text-amber-700",
    },
    {
      label: "Verified Accounts",
      value: usersLoading ? "—" : String(verifiedUsers),
      trend: `${totalUsers > 0 ? Math.round((verifiedUsers / Math.max(1, users.length)) * 100) : 0}%`,
      sub: `${adminUsers} admin account${adminUsers === 1 ? "" : "s"}`,
      icon: ShieldCheck,
      tint: "bg-gradient-to-br from-rose-50/70 via-white to-white",
      iconBg: "bg-rose-100/80 text-rose-700",
    },
    {
      label: "Total Users",
      value: usersLoading ? "—" : String(totalUsers),
      trend: "NeonDB",
      sub: "Registered members",
      icon: Users,
      tint: "bg-gradient-to-br from-indigo-50/70 via-white to-white",
      iconBg: "bg-indigo-100/80 text-indigo-700",
    },
  ];

  const verifiedPct =
    users.length > 0 ? Math.round((verifiedUsers / users.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-xl border border-ink/8 p-5 shadow-[0_6px_24px_rgba(24,34,45,0.04)] transition-shadow hover:shadow-[0_10px_28px_rgba(24,34,45,0.07)] ${card.tint}`}
            >
              <div className="flex items-start justify-between">
                <div
                  className={`inline-flex size-10 items-center justify-center rounded-lg ${card.iconBg}`}
                >
                  <Icon className="size-5" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  <TrendingUp className="size-3" />
                  {card.trend}
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-muted">{card.label}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-ink tabular-nums">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs text-muted">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Analytics Row: Revenue Overview + Order/Account Status */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Revenue Overview Chart Card */}
        <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)] xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Revenue Overview</h2>
              <p className="mt-0.5 text-xs text-muted">
                Monthly storefront performance tracking
              </p>
            </div>
            <span className="rounded-full bg-nav px-3 py-1 text-xs font-medium text-muted">
              FY 2026
            </span>
          </div>

          <div className="mt-6 flex h-52 items-end justify-between gap-2 border-b border-border pb-3 sm:gap-3">
            {MONTHLY_REVENUE.map((item) => (
              <div key={item.month} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="relative flex w-full flex-1 items-end justify-center">
                  <div
                    style={{ height: `${item.value}%` }}
                    className="w-full max-w-[30px] rounded-t-md bg-ink/15 transition-colors duration-200 group-hover:bg-ink"
                  />
                </div>
                <span className="text-[11px] font-medium text-muted">{item.month}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Status Distribution Card */}
        <div className="flex flex-col justify-between rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
          <div>
            <h2 className="text-base font-semibold text-ink">Account & Order Status</h2>
            <p className="mt-0.5 text-xs text-muted">Distribution by verification & status</p>

            <div className="mt-6 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">Verified Users</span>
                  <span className="font-semibold text-ink tabular-nums">{verifiedPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-nav">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${verifiedPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">Admin Accounts</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {users.length > 0 ? Math.round((adminUsers / users.length) * 100) : 0}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-nav">
                  <div
                    className="h-full rounded-full bg-ink transition-all duration-500"
                    style={{
                      width: `${users.length > 0 ? Math.round((adminUsers / users.length) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">Delivered Orders</span>
                  <span className="font-semibold text-ink tabular-nums">0%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-nav">
                  <div className="h-full w-0 rounded-full bg-sky-600" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 rounded-md bg-nav px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-bg"
            >
              Products <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1 rounded-md bg-nav px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-bg"
            >
              All Users <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href="/admin/media"
              className="inline-flex items-center gap-1 rounded-md bg-nav px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-bg"
            >
              Media <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Accounts Table */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">Recent Accounts</h2>
            <p className="mt-0.5 text-xs text-muted">Latest users registered in NeonDB</p>
          </div>
          <Link
            href="/admin/users"
            className="text-xs font-medium text-ink underline underline-offset-4 hover:text-muted"
          >
            View all users
          </Link>
        </div>

        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {usersLoading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-muted">
                    Loading accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-muted">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.slice(0, 6).map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {u.avatar_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={u.avatar_url}
                            alt={u.full_name}
                            className="size-8 rounded-full border border-ink/10 object-cover"
                          />
                        ) : (
                          <div className="flex size-8 items-center justify-center rounded-full bg-nav text-xs font-semibold text-ink">
                            {u.full_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{u.full_name}</p>
                          <p className="truncate text-xs text-muted">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase ${
                          u.role === "admin" ? "bg-ink text-white" : "bg-nav text-ink"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          u.is_verified
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {u.is_verified ? "Verified" : "Unverified"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted tabular-nums">
                      {new Date(u.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
