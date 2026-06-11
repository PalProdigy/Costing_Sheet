"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiGetSingleEntries, type EntryPayload } from "@/src/lib/api";

function fmt(n: number | undefined | null, decimals = 2) {
  return (n ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-BD", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function InfoTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl bg-white border border-slate-100 px-4 py-3 shadow-sm">
      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
        {label}
      </div>
      <div
        className={`text-sm font-semibold tabular-nums ${accent ?? "text-slate-800"}`}
      >
        {value || "—"}
      </div>
    </div>
  );
}

function SectionHeader({
  title,
  icon,
}: {
  title: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-7 h-7 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <h2 className="text-[11px] font-black uppercase tracking-widest text-slate-600">
        {title}
      </h2>
      <div className="flex-1 h-px bg-slate-100" />
    </div>
  );
}

export default function CostingSheetView() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);

  const [entry, setEntry] = useState<EntryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const result = await apiGetSingleEntries(id);
        const single = Array.isArray(result)
          ? result[0]
          : (result as unknown as EntryPayload);
        if (!single) throw new Error("Entry not found");
        console.log("Loaded entry from backend:", single);
        setEntry(single);
      } catch {
        setError("Could not load entry. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    if (!isNaN(id)) load();
    else {
      setError("Invalid entry ID.");
      setLoading(false);
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading entry…</p>
        </div>
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center mx-auto">
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-5 h-5 text-red-400"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <p className="text-sm font-semibold text-slate-700">
            {error ?? "Entry not found"}
          </p>
          <Link
            href="/costing_sheet"
            className="inline-block text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const marginPositive = entry.netMarginPct >= 0;
  const hasOpEx =
    entry.promoCommitment > 0 ||
    entry.promoDisti > 0 ||
    entry.amcService > 0 ||
    entry.installation > 0;
  const hasBom = entry.bomItems && entry.bomItems.length > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        {/* Back nav */}
        <Link
          href="/costing_sheet"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
            <path
              fillRule="evenodd"
              d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z"
              clipRule="evenodd"
            />
          </svg>
          Back to Dashboard
        </Link>

        {/* Hero header card */}
        <div className="bg-slate-800 rounded-2xl px-6 py-5 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                {entry.type && (
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-white">
                    {entry.type}
                  </span>
                )}
                <span className="text-[10px] text-white/40">
                  Saved {formatDate(entry.savedAt)}
                </span>
              </div>

              <h1 className="text-xl font-black font-semibold text-white/70 leading-tight">
                <span>
                  Client Name:{" "}
                  <span className="text-white font-semibold">
                    {entry.clientName || "Unnamed Client"}
                  </span>
                </span>
              </h1>
              <div className="flex items-center gap-3 flex-wrap text-[11px] text-white/70">
                {entry.poRefNo && (
                  <span>
                    PO:{" "}
                    <span className="text-white font-semibold">
                      {entry.poRefNo}
                    </span>
                  </span>
                )}
                {entry.product && (
                  <span>
                    Product:{" "}
                    <span className="text-white/70 font-semibold">
                      {entry.product}
                    </span>
                  </span>
                )}
                {entry.principle && (
                  <span>
                    Principle:{" "}
                    <span className="text-white/70 font-semibold">
                      {entry.principle}
                    </span>
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/costing_sheet_form?id=${entry.id}&from=view`}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-white/10 text-white/80 hover:bg-white/20 transition-all"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="w-3 h-3"
                >
                  <path d="M13.488 2.513a1.75 1.75 0 0 0-2.475 0L2.317 11.21a1.75 1.75 0 0 0-.496 1.212v1.328c0 .414.336.75.75.75h1.328a1.75 1.75 0 0 0 1.212-.497l8.697-8.695a1.75 1.75 0 0 0 0-2.475Zm-1.414 1.06a.25.25 0 0 1 .354 0l.987.988a.25.25 0 0 1 0 .354L12 6.327l-1.342-1.341 1.416-1.413ZM3.378 12.13 9.564 5.944l1.341 1.341-6.186 6.187a.25.25 0 0 1-.173.073H3.25v-1.296a.25.25 0 0 1 .073-.173Z" />
                </svg>
                Edit
              </Link>
            </div>
          </div>

          {/* KPI strip */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: "Sale Value",
                value: `৳ ${fmt(entry.saleValue, 0)}`,
                sub: "TK",
                color: "text-white",
              },
              {
                label: "Buy Value (USD)",
                value: `$ ${fmt(entry.buyValueUSD ?? entry.buyValueUsd, 2)}`,
                sub: `≈ ৳ ${fmt(entry.buyValueTaka, 0)}`,
                color: "text-amber-300",
              },
              {
                label: "Net Margin",
                value: `৳ ${fmt(entry.netMargin, 0)}`,
                sub: "TK",
                color: marginPositive ? "text-emerald-300" : "text-red-400",
              },
              {
                label: "Net Margin %",
                value: `${fmt(entry.netMarginPct, 2)}%`,
                sub: marginPositive ? "Profitable" : "Loss",
                color: marginPositive ? "text-emerald-300" : "text-red-400",
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white/5 rounded-xl px-4 py-3 border border-white/10"
              >
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">
                  {kpi.label}
                </div>
                <div
                  className={`text-lg font-black tabular-nums leading-tight ${kpi.color}`}
                >
                  {kpi.value}
                </div>
                <div className="text-[10px] text-white/30 mt-0.5">
                  {kpi.sub}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Information */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 px-5 py-4 shadow-sm">
          <SectionHeader
            title="Order Information"
            icon={
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-3.5 h-3.5 text-white"
              >
                <path
                  fillRule="evenodd"
                  d="M4.5 2A1.5 1.5 0 0 0 3 3.5v13A1.5 1.5 0 0 0 4.5 18h11a1.5 1.5 0 0 0 1.5-1.5V7.621a1.5 1.5 0 0 0-.44-1.06l-4.12-4.122A1.5 1.5 0 0 0 11.378 2H4.5Z"
                  clipRule="evenodd"
                />
              </svg>
            }
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <InfoTile label="PO Ref No" value={entry.poRefNo} />
            <InfoTile
              label="PO Place Date"
              value={entry.poPlaceDate ? formatDate(entry.poPlaceDate) : "—"}
            />
            <InfoTile label="OEM Ref No" value={entry.oemRefNo} />
            <InfoTile label="Invoice No" value={entry.invoiceNo} />
            <InfoTile label="Distributor" value={entry.disti} />
            <InfoTile label="Principle" value={entry.principle} />
            <InfoTile label="A/C Manager" value={entry.acManager} />
            <InfoTile label="Product" value={entry.product} />
          </div>
        </div>

        {/* BOM Section */}
        {hasBom && (
          <div className="bg-slate-50 rounded-2xl border border-slate-200 px-5 py-4 shadow-sm">
            <SectionHeader
              title="Bill of Materials"
              icon={
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-3.5 h-3.5 text-white"
                >
                  <path d="M2 4.25A2.25 2.25 0 0 1 4.25 2h11.5A2.25 2.25 0 0 1 18 4.25v11.5A2.25 2.25 0 0 1 15.75 18H4.25A2.25 2.25 0 0 1 2 15.75V4.25ZM4.25 3.5A.75.75 0 0 0 3.5 4.25v.085l8.5 4.953 8.5-4.953v-.085a.75.75 0 0 0-.75-.75H4.25Z" />
                </svg>
              }
            />
            <div className="mb-3 flex items-center gap-3 flex-wrap">
              {entry.bomOemName && (
                <span className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1">
                  OEM: {entry.bomOemName}
                </span>
              )}
              {entry.bomSolutionName && (
                <span className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1">
                  Solution: {entry.bomSolutionName}
                </span>
              )}
              <span className="text-xs text-slate-400">
                {entry.bomItems.length} item
                {entry.bomItems.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="px-4 py-2.5 text-center font-semibold text-white/60 w-10">
                      #
                    </th>
                    <th className="px-4 py-2.5 text-left font-semibold">
                      Description
                    </th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      Qty
                    </th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      Unit Price (USD)
                    </th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      Total Price (USD)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entry.bomItems.map((item, i) => (
                    <tr
                      key={i}
                      className={`border-b border-slate-100 ${i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}`}
                    >
                      <td className="px-4 py-2.5 text-center text-slate-400 font-medium">
                        {item.sl ?? i + 1}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 font-medium">
                        {item.description || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                        {fmt(item.qty, 0)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-amber-700 font-semibold">
                        {fmt(item.unitPriceUsd, 2)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-bold text-slate-800">
                        {fmt(item.totalPriceUsd, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100">
                    <td
                      colSpan={4}
                      className="px-4 py-2.5 text-right text-xs font-semibold text-slate-500"
                    >
                      Total
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-black text-slate-800">
                      {fmt(
                        entry.bomItems.reduce(
                          (s, i) => s + (i.totalPriceUsd ?? 0),
                          0,
                        ),
                        2,
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Financial Breakdown */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 px-5 py-4 shadow-sm">
          <SectionHeader
            title="Financial Breakdown"
            icon={
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-3.5 h-3.5 text-white"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.798 7.45c.512-.67 1.135-.95 1.702-.95s1.19.28 1.702.95a.75.75 0 0 0 1.192-.91C12.637 5.55 11.596 5 10.5 5s-2.137.55-2.894 1.54A5.205 5.205 0 0 0 6.59 8H5.25a.75.75 0 0 0 0 1.5h1.064a5.41 5.41 0 0 0 0 1H5.25a.75.75 0 0 0 0 1.5h1.338c.183.528.442 1.023.778 1.46C8.363 14.45 9.404 15 10.5 15s2.137-.55 2.894-1.54a.75.75 0 0 0-1.192-.91c-.512.67-1.135.95-1.702.95s-1.19-.28-1.702-.95a3.505 3.505 0 0 1-.547-.05H11.25a.75.75 0 0 0 0-1.5H8.09a3.77 3.77 0 0 1 0-1h3.16a.75.75 0 0 0 0-1.5H8.25a3.505 3.505 0 0 1 .548-.05Z"
                  clipRule="evenodd"
                />
              </svg>
            }
          />

          {/* Flow row: Sale → deductions → Net */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
            <InfoTile
              label="Sale Value"
              value={`৳ ${fmt(entry.saleValue, 0)}`}
              accent="text-teal-700"
            />
            <InfoTile
              label="Buy Value (USD)"
              value={`$ ${fmt(entry.buyValueUSD ?? entry.buyValueUsd, 2)}`}
              accent="text-amber-700"
            />
            <InfoTile
              label="Buy Value (TK)"
              value={`৳ ${fmt(entry.buyValueTaka, 0)}`}
              accent="text-amber-700"
            />
            <InfoTile
              label="Sale w/o All Tax"
              value={`৳ ${fmt(entry.saleWithoutAllTax, 0)}`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
            <InfoTile
              label="VAT Amount"
              value={`৳ ${fmt(entry.vatAmount, 0)}`}
              accent="text-orange-700"
            />
            <InfoTile
              label="Tax / Income Tax"
              value={`৳ ${fmt(entry.taxAmount, 0)}`}
              accent="text-orange-700"
            />
            <InfoTile
              label="AIT on Sale"
              value={`৳ ${fmt(entry.aitAmount, 0)}`}
              accent="text-orange-700"
            />
            <InfoTile
              label="AIT for Purchase"
              value={`৳ ${fmt(entry.aitForPurchases, 0)}`}
              accent="text-orange-700"
            />
          </div>

          {/* Net row with highlight */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-teal-50 border border-teal-200 px-4 py-3">
              <div className="text-[10px] font-bold uppercase tracking-widest text-teal-500 mb-1">
                Net Sale Value
              </div>
              <div className="text-lg font-black tabular-nums text-teal-700">{`৳ ${fmt(entry.netSaleValue, 0)}`}</div>
            </div>
            <div className="rounded-xl bg-orange-50 border border-orange-200 px-4 py-3">
              <div className="text-[10px] font-bold uppercase tracking-widest text-orange-500 mb-1">
                Net Cost
              </div>
              <div className="text-lg font-black tabular-nums text-orange-700">{`৳ ${fmt(entry.netCost, 0)}`}</div>
            </div>
            <div
              className={`rounded-xl px-4 py-3 border ${marginPositive ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200"}`}
            >
              <div
                className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${marginPositive ? "text-emerald-500" : "text-red-500"}`}
              >
                Net Margin
              </div>
              <div
                className={`text-lg font-black tabular-nums ${marginPositive ? "text-emerald-700" : "text-red-700"}`}
              >
                {`৳ ${fmt(entry.netMargin, 0)}`}
              </div>
              <div
                className={`text-[11px] font-bold mt-0.5 ${marginPositive ? "text-emerald-600" : "text-red-600"}`}
              >
                {fmt(entry.netMarginPct, 2)}%
              </div>
            </div>
          </div>
        </div>

        {/* Operating Expenses */}
        {hasOpEx && (
          <div className="bg-slate-50 rounded-2xl border border-slate-200 px-5 py-4 shadow-sm">
            <SectionHeader
              title="Operating Expenses"
              icon={
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-3.5 h-3.5 text-white"
                >
                  <path
                    fillRule="evenodd"
                    d="M4 4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2V6h10a2 2 0 0 0-2-2H4Zm2 6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4Zm6 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"
                    clipRule="evenodd"
                  />
                </svg>
              }
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {entry.promoCommitment > 0 && (
                <InfoTile
                  label="Promo Commitment"
                  value={`৳ ${fmt(entry.promoCommitment, 0)}`}
                  accent="text-violet-700"
                />
              )}
              {entry.promoDisti > 0 && (
                <InfoTile
                  label="Promo Disti"
                  value={`৳ ${fmt(entry.promoDisti, 0)}`}
                  accent="text-violet-700"
                />
              )}
              {entry.amcService > 0 && (
                <InfoTile
                  label="AMC Service"
                  value={`৳ ${fmt(entry.amcService, 0)}`}
                  accent="text-violet-700"
                />
              )}
              {entry.installation > 0 && (
                <InfoTile
                  label="Installation"
                  value={`৳ ${fmt(entry.installation, 0)}`}
                  accent="text-violet-700"
                />
              )}
            </div>
            <div className="mt-3 rounded-xl bg-violet-50 border border-violet-200 px-4 py-3">
              <div className="text-[10px] font-bold uppercase tracking-widest text-violet-500 mb-1">
                Total Operating Expenses
              </div>
              <div className="text-lg font-black tabular-nums text-violet-700">
                {`৳ ${fmt(entry.promoCommitment + entry.promoDisti + entry.amcService + entry.installation, 0)}`}
              </div>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-1 pb-4">
          <Link
            href="/costing_sheet"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <svg
              viewBox="0 0 16 16"
              fill="currentColor"
              className="w-3.5 h-3.5"
            >
              <path
                fillRule="evenodd"
                d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z"
                clipRule="evenodd"
              />
            </svg>
            Back to Dashboard
          </Link>
          <Link
            href={`/costing_sheet_form?id=${entry.id}&from=view`}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-xs px-4 py-2 rounded-xl font-semibold transition-all shadow-sm"
          >
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3">
              <path d="M13.488 2.513a1.75 1.75 0 0 0-2.475 0L2.317 11.21a1.75 1.75 0 0 0-.496 1.212v1.328c0 .414.336.75.75.75h1.328a1.75 1.75 0 0 0 1.212-.497l8.697-8.695a1.75 1.75 0 0 0 0-2.475Zm-1.414 1.06a.25.25 0 0 1 .354 0l.987.988a.25.25 0 0 1 0 .354L12 6.327l-1.342-1.341 1.416-1.413ZM3.378 12.13 9.564 5.944l1.341 1.341-6.186 6.187a.25.25 0 0 1-.173.073H3.25v-1.296a.25.25 0 0 1 .073-.173Z" />
            </svg>
            Edit Entry
          </Link>
        </div>
      </div>
    </div>
  );
}
