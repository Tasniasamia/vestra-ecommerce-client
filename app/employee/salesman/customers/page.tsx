"use client";

import { Suspense, useState, type FormEvent } from "react";
import {
  Copy,
  Link2,
  Loader2,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  PageLoader,
  inputClass,
} from "@/components/hrm/ui";
import { PeriodFilter, InlineNotice } from "@/components/salesman/SalesmanShared";
import {
  useAssistedRegisterCustomer,
  useSalesmanCustomers,
  useSalesmanMe,
} from "@/hooks/api/use-salesman";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDateTime } from "@/lib/payments";

function CustomersContent() {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });

  const meQuery = useSalesmanMe();
  const { data, isLoading, isError, error, refetch, isFetching } =
    useSalesmanCustomers({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(period.from ? { from: period.from } : {}),
      ...(period.to ? { to: period.to } : {}),
    });
  const assisted = useAssistedRegisterCustomer();

  const customers = data?.customers ?? [];
  const referralPath = meQuery.data?.referral_link_path ?? null;
  const referralCode = meQuery.data?.referral_code ?? null;

  const copyReferral = async () => {
    if (!referralPath) return;
    const url = `${window.location.origin}${referralPath}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Referral link copied.");
    } catch {
      toast.error(`Copy failed. Share this link manually: ${url}`);
    }
  };

  const submitAssisted = (e: FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.email.trim() || form.password.length < 8) {
      toast.error("Full name, email and a password of at least 8 characters are required.");
      return;
    }
    assisted.mutate(
      {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      },
      {
        onSuccess: (res) => {
          toast.success(
            `${res.user.full_name} registered. A verification OTP was emailed to ${res.user.email}; the onboarding counts once verified.`,
          );
          setForm({ full_name: "", email: "", phone: "", password: "" });
          setModalOpen(false);
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Could not register the customer."));
        },
      },
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Customers"
        description="Customers you onboarded via your referral link or assisted registration. Only verified attributions count toward your onboarding metrics."
        actions={
          <>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
            >
              <RefreshCw className={isFetching ? "size-3.5 animate-spin" : "size-3.5"} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-ink/90"
            >
              <UserPlus className="size-3.5" /> Register customer
            </button>
          </>
        }
      />

      <Card title="Referral link" description="Share this link with new customers to register themselves.">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-ink/10 bg-nav/50 px-3 py-2.5">
            <Link2 className="size-4 shrink-0 text-muted" />
            <span className="truncate text-xs font-medium text-ink">
              {referralPath ?? "No referral link available yet."}
            </span>
          </div>
          {referralCode ? (
            <span className="inline-flex items-center rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold tracking-wider text-white">
              {referralCode}
            </span>
          ) : null}
          {referralPath ? (
            <button
              type="button"
              onClick={copyReferral}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav"
            >
              <Copy className="size-3.5" /> Copy link
            </button>
          ) : null}
        </div>
      </Card>

      <Card
        title="Onboarded customers"
        description="Existing customers can never be re-attributed; assisted registration rejects emails that already have an account."
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <label className="block flex-1 sm:max-w-xs">
            <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
              Search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, email or phone..."
              className={`${inputClass} py-1.5 text-xs`}
            />
          </label>
          <PeriodFilter from={period.from} to={period.to} onChange={setPeriod} />
        </div>

        {isError ? (
          <ErrorBanner
            message={getApiErrorMessage(error, "Unable to load your customers.")}
          />
        ) : isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted">
            <Loader2 className="size-4 animate-spin" /> Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <EmptyState
            title="No customers found"
            description="Share your referral link or register a walk-in customer to start tracking follow-ups."
            icon={Users}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Contact</th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-3 py-2.5">Attributed</th>
                  <th className="px-3 py-2.5">Verification</th>
                  <th className="px-3 py-2.5">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="px-3 py-3">
                      <p className="m-0 font-medium text-ink">
                        {c.customer_name || "Customer"}
                      </p>
                      <p className="m-0 mt-0.5 text-[11px] text-muted">
                        {c.customer_email}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-xs text-ink">
                      {c.customer_phone || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={c.attribution_method === "referral_link" ? "info" : "neutral"}>
                        {c.attribution_method === "referral_link"
                          ? "Referral link"
                          : "Assisted registration"}
                      </Badge>
                      {c.referral_code ? (
                        <p className="m-0 mt-1 text-[11px] text-muted">{c.referral_code}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted">
                      {formatDateTime(c.attributed_at)}
                    </td>
                    <td className="px-3 py-3">
                      {c.verified_at ? (
                        <div>
                          <Badge tone="success">Verified</Badge>
                          <p className="m-0 mt-1 text-[11px] text-muted">
                            {formatDateTime(c.verified_at)}
                          </p>
                        </div>
                      ) : (
                        <Badge tone="warning">Pending OTP verification</Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted">
                      {formatDateTime(c.customer_registered_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Assisted customer registration"
        description="Create an account for a brand-new customer in person. They will receive a normal registration OTP by email; the attribution is confirmed once they verify it."
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="assisted-register-form"
              disabled={assisted.isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-ink/90 disabled:opacity-60"
            >
              {assisted.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              {assisted.isPending ? "Registering..." : "Register customer"}
            </button>
          </>
        }
      >
        <form id="assisted-register-form" onSubmit={submitAssisted} className="space-y-4">
          <InlineNotice tone="warning">
            Use this only for brand-new customers. If the email already belongs to any account
            (verified or unverified), the registration is rejected so existing customers are
            never re-attributed.
          </InlineNotice>
          <Field label="Full name" required>
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
              placeholder="Customer full name"
              required
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" required>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="customer@example.com"
                required
                className={inputClass}
              />
            </Field>
            <Field label="Phone" hint="Optional">
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+8801..."
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Temporary password" required hint="At least 8 characters, shared with the customer.">
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
              autoComplete="new-password"
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}

export default function SalesmanCustomersPage() {
  return (
    <PermissionGate moduleKey="salesman">
      <Suspense fallback={<PageLoader label="Loading customers..." />}>
        <CustomersContent />
      </Suspense>
    </PermissionGate>
  );
}
