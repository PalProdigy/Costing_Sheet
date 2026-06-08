"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGetEntries, apiDeleteEntry, apiGetParams } from "@/src/lib/api";

// ── Types ──────────────────────────────────────────────────────────────────────

interface BomItem {
  sl: number;
  description: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
}

interface SavedEntry {
  id: number;
  savedAt: string;
  poRefNo: string;
  poPlaceDate: string;
  oemRefNo: string;
  disti: string;
  principle: string;
  acManager: string;
  type: string;
  product: string;
  invoiceNo: string;
  clientName: string;
  saleValue: number;
  bomOemName: string;
  bomSolutionName: string;
  bomItems: BomItem[];
  buyValueUSD: number;
  promoCommitment: number;
  promoDisti: number;
  amcService: number;
  installation: number;
  buyValueTaka: number;
  vatAmount: number;
  taxAmount: number;
  aitAmount: number;
  saleWithoutAllTax: number;
  aitForPurchases: number;
  netSaleValue: number;
  netCost: number;
  netMargin: number;
  netMarginPct: number;
}

interface StoredData {
  params: {
    taxRate: number;
    aitRate: number;
    vatRate: number;
    usdToTk: number;
    targetTopLine: number;
    targetBottomLine: number;
  };
  entries: SavedEntry[];
}

const STORAGE_KEY = "nhq_costing_sheet";

// ── Utilities ──────────────────────────────────────────────────────────────────

function fmt(n: number | undefined | null, decimals = 2) {
  return (n ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 10_000_000) return `${sign}${fmt(abs / 10_000_000, 2)} Cr`;
  if (abs >= 100_000) return `${sign}${fmt(abs / 100_000, 2)} L`;
  return `${sign}${fmt(abs, 0)}`;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-BD", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

// ── KPI Card ───────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  badgeColor,
  children,
}: {
  label: string;
  value: string;
  sub?: string;
  badgeColor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm px-5 py-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
          {label}
        </span>
        <div
          className={`w-7 h-7 rounded-xl ${badgeColor} flex items-center justify-center`}
        >
          {children}
        </div>
      </div>
      <div>
        <div className="text-2xl font-black text-slate-800 tabular-nums leading-tight">
          {value}
        </div>
        {sub && <div className="text-[10px] text-slate-400 mt-1">{sub}</div>}
      </div>
    </div>
  );
}

// ── Margin Bar ─────────────────────────────────────────────────────────────────

function MarginBar({ pct }: { pct: number }) {
  const clamped = Math.max(-100, Math.min(100, pct));
  const isNeg = clamped < 0;
  const width = Math.abs(clamped);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${isNeg ? "bg-red-400" : "bg-emerald-400"}`}
          style={{ width: `${width}%` }}
        />
      </div>
      <span
        className={`text-xs font-bold tabular-nums min-w-[46px] text-right ${isNeg ? "text-red-600" : "text-emerald-600"}`}
      >
        {fmt(pct, 1)}%
      </span>
    </div>
  );
}

// ── Empty State ────────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-5">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="w-8 h-8 text-slate-400"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
        </svg>
      </div>
      <div className="text-center">
        <h3 className="text-sm font-bold text-slate-700 mb-1">
          No entries yet
        </h3>
        <p className="text-xs text-slate-400 max-w-xs">
          Create your first costing sheet entry. All saved entries will appear
          here with full analytics.
        </p>
      </div>
      <Link
        href="/costing_sheet_form"
        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-sm px-5 py-2.5 rounded-xl font-semibold transition-all shadow-sm"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
          <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
        </svg>
        New Costing Entry
      </Link>
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────────────────

export default function CostingSheetDashboard() {
  const [data, setData] = useState<StoredData | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    async function loadEntries() {
      try {
        const [entries, backendParams] = await Promise.all([
          apiGetEntries(),
          apiGetParams().catch(() => null),
        ]);
        console.log("entries", entries);
        console.log("backendParams", backendParams);
        // Prefer backend params; fall back to localStorage cache
        const localRaw = (() => {
          try {
            return JSON.parse(
              localStorage.getItem(STORAGE_KEY) || "{}",
            ) as StoredData;
          } catch {
            return null;
          }
        })();
        const params = backendParams ?? localRaw?.params ?? {
          taxRate: 0.05,
          aitRate: 0.03,
          vatRate: 0.1,
          usdToTk: 135,
          targetTopLine: 0,
          targetBottomLine: 0,
        };
        setData({ params, entries });
        // Sync backend data into localStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ params, entries }));
      } catch {
        // Backend unavailable — fall back to localStorage
        setLoadError("Could not reach backend. Showing locally cached data.");
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) setData(JSON.parse(raw) as StoredData);
        } catch {
          /* ignore */
        }
      }
    }
    loadEntries();
  }, []);

  async function deleteEntry(id: number) {
    try {
      await apiDeleteEntry(id);
    } catch {
      // If backend delete fails, still remove locally
    }
    setData((prev) => {
      if (!prev) return prev;
      const updated: StoredData = {
        ...prev,
        entries: prev.entries.filter((e) => e.id !== id),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  const entries = data?.entries ?? [];
  const params = data?.params;

  const totalSale = entries.reduce((s, e) => s + e.saleValue, 0);
  const totalNetMargin = entries.reduce((s, e) => s + e.netMargin, 0);
  const avgMarginPct = entries.length
    ? entries.reduce((s, e) => s + e.netMarginPct, 0) / entries.length
    : 0;
  const totalBuyUSD = entries.reduce(
    (s, e) => s + (e.buyValueUSD ?? 0),
    0,
  );
  const totalBuyTK = entries.reduce((s, e) => s + e.buyValueTaka, 0);
  const totalOpEx = entries.reduce(
    (s, e) =>
      s + e.promoCommitment + e.promoDisti + e.amcService + e.installation,
    0,
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-3 space-y-4">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-700 tracking-tight uppercase">
              Dashboard
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {entries.length} total entr{entries.length === 1 ? "y" : "ies"} ·
              Overview
            </p>
          </div>
          <Link
            href="/costing_sheet_form"
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-sm px-5 py-2.5 rounded-xl font-semibold transition-all shadow-sm"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
            </svg>
            New Entry
          </Link>
        </div>

        {/* Backend error banner */}
        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium border bg-amber-50 border-amber-200 text-amber-800">
            <span>{loadError}</span>
            <button
              onClick={() => setLoadError(null)}
              className="shrink-0 text-lg leading-none opacity-50 hover:opacity-100 transition-opacity"
            >
              ✕
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <KpiCard
            label="Total Entries"
            value={String(entries.length)}
            sub="saved costing sheets"
            badgeColor="bg-slate-700"
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-3.5 h-3.5 text-white"
            >
              <path
                fillRule="evenodd"
                d="M4.5 2A1.5 1.5 0 0 0 3 3.5v13A1.5 1.5 0 0 0 4.5 18h11a1.5 1.5 0 0 0 1.5-1.5V7.621a1.5 1.5 0 0 0-.44-1.06l-4.12-4.122A1.5 1.5 0 0 0 11.378 2H4.5Zm5 5a.75.75 0 0 1 .75.75v2.69l.97-.97a.75.75 0 1 1 1.06 1.06l-2.25 2.25a.75.75 0 0 1-1.06 0L6.72 11.53a.75.75 0 1 1 1.06-1.06l.97.97V7.75A.75.75 0 0 1 9.5 7Z"
                clipRule="evenodd"
              />
            </svg>
          </KpiCard>

          <KpiCard
            label="Total Sale Value"
            value={`৳ ${fmtCompact(totalSale)}`}
            sub={`${fmt(totalSale, 0)} TK`}
            badgeColor="bg-teal-600"
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-3.5 h-3.5 text-white"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.732 6.232a2.5 2.5 0 0 1 3.536 0 .75.75 0 1 0 1.06-1.06A4 4 0 0 0 6.5 8v.165c-.321.083-.5.224-.5.585 0 .317.232.523.704.625l.296.07V11.5c-.32.084-.5.224-.5.584 0 .317.232.523.704.626L7.5 12.8V13a.75.75 0 0 0 1.5 0v-.168c.26-.08.487-.196.676-.35a2.5 2.5 0 0 0 .82-3.18A.75.75 0 0 0 9 9.5h-.5v-1.5H9a.75.75 0 0 0 0-1.5h-.5V6a.75.75 0 0 0-1.5 0v.232h.732Z"
                clipRule="evenodd"
              />
            </svg>
          </KpiCard>

          <KpiCard
            label="Total Net Margin"
            value={`৳ ${fmtCompact(totalNetMargin)}`}
            sub={`${fmt(totalNetMargin, 0)} TK`}
            badgeColor={totalNetMargin >= 0 ? "bg-emerald-600" : "bg-red-500"}
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-3.5 h-3.5 text-white"
            >
              <path
                fillRule="evenodd"
                d="M12.577 4.878a.75.75 0 0 1 .919-.53l4.78 1.281a.75.75 0 0 1 .531.919l-1.281 4.78a.75.75 0 0 1-1.449-.387l.81-3.022a19.407 19.407 0 0 0-5.594 5.203.75.75 0 0 1-1.139.093L7 10.06l-4.72 4.72a.75.75 0 0 1-1.06-1.061l5.25-5.25a.75.75 0 0 1 1.06 0l3.074 3.073a20.923 20.923 0 0 1 5.545-4.931l-3.042-.815a.75.75 0 0 1-.53-.918Z"
                clipRule="evenodd"
              />
            </svg>
          </KpiCard>

          <KpiCard
            label="Avg Margin %"
            value={`${fmt(avgMarginPct, 1)}%`}
            sub="across all entries"
            badgeColor={avgMarginPct >= 0 ? "bg-blue-600" : "bg-red-500"}
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-3.5 h-3.5 text-white"
            >
              <path d="M15.5 2A1.5 1.5 0 0 0 14 3.5v13a1.5 1.5 0 0 0 3 0v-13A1.5 1.5 0 0 0 15.5 2ZM9.5 6A1.5 1.5 0 0 0 8 7.5v9a1.5 1.5 0 0 0 3 0v-9A1.5 1.5 0 0 0 9.5 6ZM3.5 10A1.5 1.5 0 0 0 2 11.5v5a1.5 1.5 0 0 0 3 0v-5A1.5 1.5 0 0 0 3.5 10Z" />
            </svg>
          </KpiCard>

          <KpiCard
            label="Total Buy (USD)"
            value={`$ ${fmtCompact(totalBuyUSD)}`}
            sub={`≈ ৳ ${fmtCompact(totalBuyTK)}`}
            badgeColor="bg-amber-500"
          >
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
          </KpiCard>

          <KpiCard
            label="Total Op. Expenses"
            value={`৳ ${fmtCompact(totalOpEx)}`}
            sub={`${fmt(totalOpEx, 0)} TK`}
            badgeColor="bg-orange-500"
          >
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
          </KpiCard>
        </div>

        {/* Entries Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 bg-slate-800">
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-4 h-4 text-white/60"
              >
                <path
                  fillRule="evenodd"
                  d="M.99 5.24A2.25 2.25 0 0 1 3.25 3h13.5A2.25 2.25 0 0 1 19.01 5.24l.527 10.68c.028.583-.46 1.08-1.044 1.08H1.507c-.584 0-1.072-.497-1.044-1.08L.99 5.24Zm1.5.01L2 15.75h16l-.493-10.5H2.489Zm5.761-4.257a.75.75 0 0 1 .99 0L11.24 3H8.76L7.25 1.493Z"
                  clipRule="evenodd"
                />
              </svg>
              <h2 className="text-sm font-bold text-white">All Entries</h2>
              {entries.length > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white/60">
                  {entries.length}
                </span>
              )}
            </div>
            {entries.length > 0 && (
              <p className="text-[10px] text-white/40">
                Click a row to expand details
              </p>
            )}
          </div>

          {entries.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="px-4 py-3 text-center font-semibold text-slate-400 w-10">
                      #
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-500">
                      Client
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-500">
                      Product / Type
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-500">
                      Distributor
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-slate-500">
                      Sale Value (TK)
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-slate-500">
                      Buy (USD)
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-slate-500">
                      Net Margin (TK)
                    </th>
                    <th className="px-4 py-3 font-semibold text-slate-500 min-w-[140px]">
                      Margin %
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-500">
                      Saved
                    </th>
                    <th className="px-4 py-3 w-16" />
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry, idx) => (
                    <React.Fragment key={entry.id}>
                      {/* Main row */}
                      <tr
                        className={`border-b border-slate-100 transition-colors cursor-pointer select-none ${
                          expandedId === entry.id
                            ? "bg-blue-50/50"
                            : idx % 2 === 0
                              ? "bg-white hover:bg-blue-50/30"
                              : "bg-slate-50/50 hover:bg-blue-50/30"
                        }`}
                        onClick={() =>
                          setExpandedId(
                            expandedId === entry.id ? null : entry.id,
                          )
                        }
                      >
                        <td className="px-4 py-3 text-slate-400 font-medium text-center">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">
                            {entry.clientName || "—"}
                          </div>
                          {entry.poRefNo && (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {entry.poRefNo}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-700 font-medium">
                            {entry.product || "—"}
                          </div>
                          {entry.type && (
                            <span className="inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase tracking-wider">
                              {entry.type}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {entry.disti || "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">
                          {fmt(entry.saleValue, 0)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-amber-700 tabular-nums">
                          {fmt(entry.buyValueUSD, 2)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold tabular-nums ${
                            entry.netMargin < 0
                              ? "text-red-600"
                              : "text-emerald-700"
                          }`}
                        >
                          {fmt(entry.netMargin, 0)}
                        </td>
                        <td className="px-4 py-3">
                          <MarginBar pct={entry.netMarginPct} />
                        </td>
                        <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                          {formatDate(entry.savedAt)}
                        </td>

                        <td className="px-3 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Link
                              href={`/costing_sheet_view/${entry.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="w-5 h-5 rounded-full text-slate-600 hover:bg-teal-500 hover:text-white transition-all flex items-center justify-center"
                              title="View details"
                            >
                              <svg
                                viewBox="0 0 16 16"
                                fill="currentColor"
                                className="w-5 h-5"
                              >
                                <path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
                                <path d="M1.38 8a6.998 6.998 0 0 1 13.24 0 6.998 6.998 0 0 1-13.24 0ZM8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3Z" />
                              </svg>
                            </Link>
                            <Link
                              href={`/costing_sheet_form?id=${entry.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="w-5 h-5 rounded-full text-slate-600 hover:bg-blue-500 hover:text-white transition-all flex items-center justify-center"
                              title="Edit entry"
                            >
                              <svg
                                viewBox="0 0 16 16"
                                fill="currentColor"
                                className="w-4 h-4"
                              >
                                <path d="M13.488 2.513a1.75 1.75 0 0 0-2.475 0L2.317 11.21a1.75 1.75 0 0 0-.496 1.212v1.328c0 .414.336.75.75.75h1.328a1.75 1.75 0 0 0 1.212-.497l8.697-8.695a1.75 1.75 0 0 0 0-2.475Zm-1.414 1.06a.25.25 0 0 1 .354 0l.987.988a.25.25 0 0 1 0 .354L12 6.327l-1.342-1.341 1.416-1.413ZM3.378 12.13 9.564 5.944l1.341 1.341-6.186 6.187a.25.25 0 0 1-.173.073H3.25v-1.296a.25.25 0 0 1 .073-.173Z" />
                              </svg>
                            </Link>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteEntry(entry.id);
                              }}
                              className="w-5 h-5 rounded-full text-slate-600 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center"
                              title="Delete entry"
                            >
                              <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
                                <path fillRule="evenodd" d="M5 3.25V4H2.75a.75.75 0 0 0 0 1.5h.3l.815 8.15A1.5 1.5 0 0 0 5.357 15h5.285a1.5 1.5 0 0 0 1.493-1.35l.815-8.15h.3a.75.75 0 0 0 0-1.5H11v-.75A2.25 2.25 0 0 0 8.75 1h-1.5A2.25 2.25 0 0 0 5 3.25Zm2.25-.75a.75.75 0 0 0-.75.75V4h3v-.75a.75.75 0 0 0-.75-.75h-1.5ZM6.05 6a.75.75 0 0 1 .787.713l.275 5.5a.75.75 0 0 1-1.498.075l-.275-5.5A.75.75 0 0 1 6.05 6Zm3.9 0a.75.75 0 0 1 .712.787l-.275 5.5a.75.75 0 0 1-1.498-.075l.275-5.5A.75.75 0 0 1 9.95 6Z" clipRule="evenodd" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded detail row */}
                      {expandedId === entry.id && (
                        <tr>
                          <td
                            colSpan={10}
                            className="px-6 py-4 bg-blue-50/20 border-b border-slate-100"
                          >
                            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                              {(
                                [
                                  ["PO Date", entry.poPlaceDate || "—"],
                                  ["OEM Ref No", entry.oemRefNo || "—"],
                                  ["Principle", entry.principle || "—"],
                                  ["A/C Manager", entry.acManager || "—"],
                                  ["Invoice No", entry.invoiceNo || "—"],
                                  [
                                    "Buy Value (TK)",
                                    `${fmt(entry.buyValueTaka, 0)} TK`,
                                  ],
                                  [
                                    "VAT Amount",
                                    `${fmt(entry.vatAmount, 0)} TK`,
                                  ],
                                  [
                                    "Tax / Income Tax",
                                    `${fmt(entry.taxAmount, 0)} TK`,
                                  ],
                                  [
                                    "AIT on Sale",
                                    `${fmt(entry.aitAmount, 0)} TK`,
                                  ],
                                  [
                                    "AIT for Purchase",
                                    `${fmt(entry.aitForPurchases, 0)} TK`,
                                  ],
                                  [
                                    "Net Sale Value",
                                    `${fmt(entry.netSaleValue, 0)} TK`,
                                  ],
                                  ["Net Cost", `${fmt(entry.netCost, 0)} TK`],
                                ] as [string, string][]
                              ).map(([label, value]) => (
                                <div
                                  key={label}
                                  className="bg-white rounded-xl border border-slate-100 px-3 py-2"
                                >
                                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">
                                    {label}
                                  </div>
                                  <div className="text-xs font-semibold text-slate-700 tabular-nums">
                                    {value}
                                  </div>
                                </div>
                              ))}

                              {entry.bomItems.length > 0 && (
                                <div className="col-span-2 bg-white rounded-xl border border-slate-100 px-3 py-2">
                                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">
                                    BOM
                                  </div>
                                  <div className="text-xs font-semibold text-slate-700">
                                    {entry.bomOemName && (
                                      <span>{entry.bomOemName}</span>
                                    )}
                                    {entry.bomOemName &&
                                      entry.bomSolutionName &&
                                      " · "}
                                    {entry.bomSolutionName && (
                                      <span>{entry.bomSolutionName}</span>
                                    )}
                                    <span className="text-slate-400 ml-1 font-normal">
                                      ({entry.bomItems.length} item
                                      {entry.bomItems.length !== 1 ? "s" : ""})
                                    </span>
                                  </div>
                                </div>
                              )}

                              {(entry.promoCommitment > 0 ||
                                entry.promoDisti > 0 ||
                                entry.amcService > 0 ||
                                entry.installation > 0) && (
                                <div className="col-span-2 sm:col-span-4 bg-white rounded-xl border border-slate-100 px-3 py-2">
                                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
                                    Operating Expenses
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                                    {entry.promoCommitment > 0 && (
                                      <div>
                                        <span className="text-slate-400">
                                          Promo Commit:{" "}
                                        </span>
                                        <span className="font-semibold text-slate-700 tabular-nums">
                                          {fmt(entry.promoCommitment, 0)} TK
                                        </span>
                                      </div>
                                    )}
                                    {entry.promoDisti > 0 && (
                                      <div>
                                        <span className="text-slate-400">
                                          Promo Disti:{" "}
                                        </span>
                                        <span className="font-semibold text-slate-700 tabular-nums">
                                          {fmt(entry.promoDisti, 0)} TK
                                        </span>
                                      </div>
                                    )}
                                    {entry.amcService > 0 && (
                                      <div>
                                        <span className="text-slate-400">
                                          AMC Service:{" "}
                                        </span>
                                        <span className="font-semibold text-slate-700 tabular-nums">
                                          {fmt(entry.amcService, 0)} TK
                                        </span>
                                      </div>
                                    )}
                                    {entry.installation > 0 && (
                                      <div>
                                        <span className="text-slate-400">
                                          Installation:{" "}
                                        </span>
                                        <span className="font-semibold text-slate-700 tabular-nums">
                                          {fmt(entry.installation, 0)} TK
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-800 text-white">
                    <td
                      colSpan={4}
                      className="px-4 py-3 text-xs font-semibold text-right text-white/50"
                    >
                      Totals ({entries.length} entr
                      {entries.length === 1 ? "y" : "ies"})
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-black tabular-nums">
                      {fmt(totalSale, 0)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-black tabular-nums text-amber-300">
                      {fmt(totalBuyUSD, 2)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right text-xs font-black tabular-nums ${
                        totalNetMargin < 0 ? "text-red-400" : "text-emerald-400"
                      }`}
                    >
                      {fmt(totalNetMargin, 0)}
                    </td>
                    <td
                      colSpan={3}
                      className="px-4 py-3 text-[10px] text-white/40"
                    >
                      avg {fmt(avgMarginPct, 1)}% margin
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Active Parameters */}
        {params && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-blue-500" />
                <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  Active Parameters
                </h2>
              </div>
              <Link
                href="/costing_sheet_form"
                className="text-[10px] font-semibold text-blue-500 hover:text-blue-700 transition-colors"
              >
                Edit in Form →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  ["Tax / Income Tax", `${fmt(params.taxRate * 100, 1)}%`],
                  ["AIT", `${fmt(params.aitRate * 100, 1)}%`],
                  ["VAT", `${fmt(params.vatRate * 100, 1)}%`],
                  ["USD → TK", fmt(params.usdToTk, 2)],
                ] as [string, string][]
              ).map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5"
                >
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                    {label}
                  </div>
                  <div className="text-sm font-bold text-slate-700 tabular-nums">
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
