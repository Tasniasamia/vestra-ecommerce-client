"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { useState, type FormEvent } from "react";
import { Check, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import {
  useCreateCurrency,
  useCurrencies,
  useDeleteCurrency,
  useSetDefaultCurrency,
  useUpdateCurrency,
} from "@/hooks/api/use-i18n";
import { getApiErrorMessage } from "@/lib/api/client";

function AdminCurrenciesPageContent() {
  const { data: currencies = [], isLoading } = useCurrencies();
  const createCurrency = useCreateCurrency();
  const updateCurrency = useUpdateCurrency();
  const setDefaultCurrency = useSetDefaultCurrency();
  const deleteCurrency = useDeleteCurrency();

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [rateToBdt, setRateToBdt] = useState("");

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    const rate = Number(rateToBdt);
    if (!code.trim() || !name.trim() || !symbol.trim() || !rate || rate <= 0) {
      toast.error("Please fill all currency fields with a valid rate > 0.");
      return;
    }

    createCurrency.mutate(
      {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        symbol: symbol.trim(),
        rate_to_bdt: rate,
        status: "enable",
      },
      {
        onSuccess: () => {
          toast.success(`Currency ${code.trim().toUpperCase()} created.`);
          setCode("");
          setName("");
          setSymbol("");
          setRateToBdt("");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="space-y-6">
      {/* Add Currency Card */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <h1 className="text-xl font-semibold text-ink">Currencies</h1>
        <p className="mt-1 text-xs text-muted">
          Base currency is <strong>BDT</strong>. Set each currency&apos;s exchange rate relative to
          1 unit = X BDT (e.g. 1 USD = 120 BDT).
        </p>

        <form
          onSubmit={handleCreate}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <div>
            <label className={authLabelClass}>Code</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="GBP"
              className={getAuthInputClass()}
            />
          </div>
          <div>
            <label className={authLabelClass}>Currency Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="British Pound"
              className={getAuthInputClass()}
            />
          </div>
          <div>
            <label className={authLabelClass}>Symbol</label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder="£"
              className={getAuthInputClass()}
            />
          </div>
          <div>
            <label className={authLabelClass}>Rate to BDT (1 unit = ? ৳)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={rateToBdt}
              onChange={(e) => setRateToBdt(e.target.value)}
              placeholder="152"
              className={getAuthInputClass()}
            />
          </div>
          <button
            type="submit"
            disabled={createCurrency.isPending}
            className="btn-primary inline-flex h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-md bg-ink px-4 text-sm font-medium text-white disabled:opacity-60"
          >
            <Plus className="size-4" />
            {createCurrency.isPending ? "Adding..." : "Add Currency"}
          </button>
        </form>
      </div>

      {/* Currencies Table */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <h2 className="mb-4 text-base font-semibold text-ink">
          Supported Currencies ({currencies.length})
        </h2>

        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Currency</th>
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3">Rate to BDT</th>
                <th className="px-4 py-3">৳5,000 Preview</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Default</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-muted">
                    Loading currencies...
                  </td>
                </tr>
              ) : (
                currencies.map((cur) => (
                  <tr key={cur.id} className="hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{cur.code}</p>
                      <p className="text-xs text-muted">{cur.name}</p>
                    </td>
                    <td className="px-4 py-3 text-base font-medium text-ink">{cur.symbol}</td>
                    <td className="px-4 py-3 text-xs text-ink tabular-nums">
                      1 {cur.code} = ৳{cur.rate_to_bdt}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-ink tabular-nums">
                      {cur.symbol}
                      {(5000 / Math.max(0.0001, cur.rate_to_bdt)).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={cur.is_default || updateCurrency.isPending}
                        onClick={() =>
                          updateCurrency.mutate(
                            {
                              id: cur.id,
                              payload: { status: cur.status === "enable" ? "disable" : "enable" },
                            },
                            {
                              onSuccess: () => toast.success(`Updated ${cur.code} status.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize disabled:cursor-not-allowed disabled:opacity-60 ${
                          cur.status === "enable"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {cur.status}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {cur.is_default ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-medium text-white">
                          <Check className="size-3" /> Default
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={setDefaultCurrency.isPending}
                          onClick={() =>
                            setDefaultCurrency.mutate(cur.id, {
                              onSuccess: () => toast.success(`${cur.code} is now default.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-ink/15 bg-nav px-2.5 py-0.5 text-[11px] font-medium text-ink hover:bg-bg"
                        >
                          <Star className="size-3" /> Set Default
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={cur.is_default || deleteCurrency.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete currency ${cur.code}?`)) {
                            deleteCurrency.mutate(cur.id, {
                              onSuccess: () => toast.success(`${cur.code} deleted.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            });
                          }
                        }}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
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


export default function AdminCurrenciesPage() {
  return (
    <PermissionGate moduleKey="site_settings">
      <AdminCurrenciesPageContent />
    </PermissionGate>
  );
}
