/** Formatting and small client-safe helpers shared by HRM pages. */

export function cleanParams<T extends object>(params: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    out[key] = value;
  }
  return out;
}

export function formatMoney(
  value: string | number | null | undefined,
  currency = "BDT",
): string {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: currency || "BDT",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency || "BDT"} ${amount.toFixed(2)}`;
  }
}

function parseDateOnly(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value?: string | null, fallback = "—"): string {
  if (!value) return fallback;
  const d = parseDateOnly(value);
  if (!d) return fallback;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value?: string | null, fallback = "—"): string {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(value?: string | null, fallback = "—"): string {
  if (!value) return fallback;
  if (/^\d{2}:\d{2}/.test(value)) return value.slice(0, 5);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function formatDuration(minutes?: number | null, fallback = "—"): string {
  if (minutes === null || minutes === undefined) return fallback;
  const m = Math.max(0, Math.round(Number(minutes)));
  if (!Number.isFinite(m)) return fallback;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${rem}m`;
}

/** Format a duration expressed in seconds as e.g. "2h 14m" or "45s". */
export function formatSecondsDuration(seconds?: number | null, fallback = "—"): string {
  if (seconds === null || seconds === undefined) return fallback;
  const s = Math.max(0, Math.round(Number(seconds)));
  if (!Number.isFinite(s)) return fallback;
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem === 0 ? `${m}m` : `${m}m ${rem}s`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM === 0 ? `${h}h` : `${h}h ${remM}m`;
}

export function formatDays(value: string | number | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
}

/** Today's date in Asia/Dhaka formatted as YYYY-MM-DD. */
export function todayDhakaDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function shiftDate(date: string, days: number): string {
  const d = parseDateOnly(date);
  if (!d) return date;
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function monthStart(date = todayDhakaDate()): string {
  return `${date.slice(0, 8)}01`;
}

export function currentYear(): number {
  return Number(todayDhakaDate().slice(0, 4));
}

export function monthLabel(year: number, month: number): string {
  return new Date(year, Math.max(0, month - 1), 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
}

/** Convert a datetime-local input value to an ISO timestamp. */
export function localDateTimeToIso(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toISOString();
}

/** Convert an ISO timestamp to a local datetime-local input value. */
export function isoToLocalDateTime(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function makeIdempotencyKey(prefix = "hrm"): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch {
    // ignore and fall back below
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Format working day numbers (0=Sun..6=Sat) as "Mon, Tue, ...". */
export function formatWorkingDays(
  days?: number[] | null,
  fallback = "Not configured",
): string {
  if (!days || days.length === 0) return fallback;
  return Array.from(new Set(days))
    .sort((a, b) => a - b)
    .map((d) => WEEKDAY_SHORT[d] ?? String(d))
    .join(", ");
}

/** Format a late/worked duration from exact seconds, e.g. "25m 23s". */
export function formatExactDuration(
  seconds?: number | null,
  fallback = "—",
): string {
  if (seconds === null || seconds === undefined) return fallback;
  const s = Math.max(0, Math.floor(Number(seconds)));
  if (!Number.isFinite(s)) return fallback;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return `${m}m ${String(rem).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h}h ${String(remM).padStart(2, "0")}m ${String(rem).padStart(2, "0")}s`;
}

export function humanize(value?: string | null): string {
  if (!value) return "—";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
