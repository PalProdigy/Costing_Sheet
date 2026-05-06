"use client";

import Image from "next/image";
import { useState } from "react";

interface Params {
  taxRate: number;
  vatRate: number;
  usdToTk: number;
  targetTopLine: number;
  targetBottomLine: number;
}

interface Row {
  id: number;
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
  bom: string;
  buyValueUSD: number;
  promoCommitment: number;
  promoDisti: number;
  amcService: number;
  installation: number;
}

interface Derived {
  buyValueTaka: number;
  vatAmount: number;
  aitAmount: number;
  saleWithoutVatAit: number;
  aitForPurchases: number;
  netSaleValue: number;
  netCost: number;
  netMargin: number;
  netMarginPct: number;
}

function derive(row: Row, p: Params): Derived {
  const buyValueTaka = row.buyValueUSD * p.usdToTk;
  const vatAmount = row.saleValue * p.vatRate;
  const aitAmount = row.saleValue * p.taxRate;
  const saleWithoutVatAit = row.saleValue - vatAmount - aitAmount;
  const aitForPurchases = buyValueTaka * p.taxRate;
  const netSaleValue = saleWithoutVatAit - aitForPurchases;
  const netCost =
    buyValueTaka +
    row.promoCommitment +
    row.promoDisti +
    row.amcService +
    row.installation;
  const netMargin = netSaleValue - netCost;
  const netMarginPct =
    netSaleValue !== 0 ? (netMargin / netSaleValue) * 100 : 0;
  return {
    buyValueTaka,
    vatAmount,
    aitAmount,
    saleWithoutVatAit,
    aitForPurchases,
    netSaleValue,
    netCost,
    netMargin,
    netMarginPct,
  };
}

function fmt(n: number, decimals = 2) {
  return n.toLocaleString("en-BD", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

const emptyRow = (id: number): Row => ({
  id,
  poRefNo: "",
  poPlaceDate: "",
  oemRefNo: "",
  disti: "",
  principle: "",
  acManager: "",
  type: "",
  product: "",
  invoiceNo: "",
  clientName: "",
  saleValue: 0,
  bom: "",
  buyValueUSD: 0,
  promoCommitment: 0,
  promoDisti: 0,
  amcService: 0,
  installation: 0,
});

const DEFAULT_PARAMS: Params = {
  taxRate: 0.05,
  vatRate: 0.1,
  usdToTk: 135,
  targetTopLine: 0,
  targetBottomLine: 0,
};

export default function CostingSheet() {
  const [params, setParams] = useState<Params>(DEFAULT_PARAMS);
  const [rows, setRows] = useState<Row[]>([emptyRow(1)]);
  const [nextId, setNextId] = useState(2);

  function updateParam<K extends keyof Params>(key: K, value: Params[K]) {
    setParams((p) => ({ ...p, [key]: value }));
  }

  function updateRow<K extends keyof Row>(id: number, key: K, value: Row[K]) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  }

  function addRow() {
    setRows((rs) => [...rs, emptyRow(nextId)]);
    setNextId((n) => n + 1);
  }

  function deleteRow(id: number) {
    setRows((rs) => rs.filter((r) => r.id !== id));
  }

  const allDerived = rows.map((r) => derive(r, params));

  const totals = allDerived.reduce(
    (acc, d, i) => ({
      saleValue: acc.saleValue + rows[i].saleValue,
      buyValueTaka: acc.buyValueTaka + d.buyValueTaka,
      vatAmount: acc.vatAmount + d.vatAmount,
      aitAmount: acc.aitAmount + d.aitAmount,
      saleWithoutVatAit: acc.saleWithoutVatAit + d.saleWithoutVatAit,
      aitForPurchases: acc.aitForPurchases + d.aitForPurchases,
      netSaleValue: acc.netSaleValue + d.netSaleValue,
      netCost: acc.netCost + d.netCost,
      netMargin: acc.netMargin + d.netMargin,
    }),
    {
      saleValue: 0,
      buyValueTaka: 0,
      vatAmount: 0,
      aitAmount: 0,
      saleWithoutVatAit: 0,
      aitForPurchases: 0,
      netSaleValue: 0,
      netCost: 0,
      netMargin: 0,
    },
  );

  const totalNetMarginPct =
    totals.netSaleValue !== 0
      ? (totals.netMargin / totals.netSaleValue) * 100
      : 0;

  const topLineVariance = totals.saleValue - params.targetTopLine;
  const bottomLineVariance = totals.netMargin - params.targetBottomLine;

  const fieldInput =
    "w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400";
  const numInput =
    "w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs text-right text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400";
  const paramInput =
    "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-right text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 bg-white";

  /* ── column header helpers ── */
  const th = (extra = "") =>
    `px-3 py-2.5 text-xs font-semibold text-white border border-slate-600 whitespace-nowrap text-center ${extra}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 md:p-6">
      {/* ── Page title ── */}
      <div>
        
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Costing Sheet</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Top &amp; Bottom Line Calculation
          </p>
        </div>
      </div>

      {/* ── Parameters + Targets ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
            Parameters
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {[
              {
                label: "Tax / AIT (%)",
                val: params.taxRate * 100,
                set: (v: number) => updateParam("taxRate", v / 100),
              },
              {
                label: "VAT (%)",
                val: params.vatRate * 100,
                set: (v: number) => updateParam("vatRate", v / 100),
              },
              {
                label: "USD → TK",
                val: params.usdToTk,
                set: (v: number) => updateParam("usdToTk", v),
              },
            ].map(({ label, val, set }) => (
              <div key={label}>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  {label}
                </label>
                <input
                  type="number"
                  step="0.01"
                  className={paramInput}
                  value={val}
                  onChange={(e) => set(Number(e.target.value))}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            Target
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              {
                label: "Top Line (TK)",
                val: params.targetTopLine,
                set: (v: number) => updateParam("targetTopLine", v),
                ring: "focus:ring-teal-400",
              },
              {
                label: "Bottom Line (TK)",
                val: params.targetBottomLine,
                set: (v: number) => updateParam("targetBottomLine", v),
                ring: "focus:ring-emerald-400",
              },
            ].map(({ label, val, set, ring }) => (
              <div key={label}>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  {label}
                </label>
                <input
                  type="number"
                  className={`${paramInput} ${ring}`}
                  value={val}
                  onChange={(e) => set(Number(e.target.value))}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main table ── */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-max w-full border-collapse text-xs">
            <thead>
              {/* Group header row */}
              <tr>
                <th
                  colSpan={11}
                  className="bg-slate-800 text-white text-center text-xs font-bold py-2 border border-slate-700 tracking-wide"
                >
                  Deal Information
                </th>
                <th className="bg-teal-700 text-white text-center text-xs font-bold py-2 border border-slate-700">
                  Revenue
                </th>
                <th
                  colSpan={2}
                  className="bg-amber-700 text-white text-center text-xs font-bold py-2 border border-slate-700"
                >
                  Purchase
                </th>
                <th
                  colSpan={6}
                  className="bg-sky-800 text-white text-center text-xs font-bold py-2 border border-slate-700"
                >
                  Tax Calculations
                </th>
                <th
                  colSpan={5}
                  className="bg-orange-700 text-white text-center text-xs font-bold py-2 border border-slate-700"
                >
                  Operating Expenses
                </th>
                <th
                  colSpan={2}
                  className="bg-emerald-700 text-white text-center text-xs font-bold py-2 border border-slate-700"
                >
                  Profitability
                </th>
                <th className="bg-slate-800 border border-slate-700" />
              </tr>

              {/* Column header row */}
              <tr>
                {/* Deal info */}
                <th className={th("bg-slate-700 w-8")}>Sl</th>
                <th className={th("bg-slate-700")}>PO Ref NO</th>
                <th className={th("bg-slate-700")}>PO Place Date</th>
                <th className={th("bg-slate-700")}>OEM Ref No</th>
                <th className={th("bg-slate-700")}>Disti</th>
                <th className={th("bg-slate-700")}>Principle</th>
                <th className={th("bg-slate-700")}>A/C Manager</th>
                <th className={th("bg-slate-700")}>Type</th>
                <th className={th("bg-slate-700")}>Product</th>
                <th className={th("bg-slate-700")}>Invoice No</th>
                <th className={th("bg-slate-700")}>Client Name</th>
                {/* Revenue */}
                <th className={th("bg-teal-800")}>Sale Value (TK)</th>
                {/* Purchase */}
                <th className={th("bg-amber-800")}>BOM</th>
                <th className={th("bg-amber-800")}>Buy Value (US$)</th>
                {/* Tax */}
                <th className={th("bg-sky-900")}>Buy Value (TK)</th>
                <th className={th("bg-sky-900")}>VAT (TK)</th>
                <th className={th("bg-sky-900")}>AIT (TK)</th>
                <th className={th("bg-sky-900")}>Sale w/o VAT &amp; AIT</th>
                <th className={th("bg-sky-900")}>AIT for Purchases</th>
                <th className={th("bg-sky-900 font-bold")}>Net Sale Value</th>
                {/* Expenses */}
                <th className={th("bg-orange-800")}>Promo Commitment</th>
                <th className={th("bg-orange-800")}>Promo Disti</th>
                <th className={th("bg-orange-800")}>AMC / Service</th>
                <th className={th("bg-orange-800")}>Installation</th>
                <th className={th("bg-orange-800 font-bold")}>Net Cost</th>
                {/* Profitability */}
                <th className={th("bg-emerald-800")}>Net Margin (TK)</th>
                <th className={th("bg-emerald-800")}>Net Margin %</th>
                {/* Action */}
                <th className={th("bg-slate-700")}>Del</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row, idx) => {
                const d = allDerived[idx];
                const stripe = idx % 2 === 0;

                const base = `border border-slate-100 px-1.5 py-1 ${stripe ? "bg-white" : "bg-slate-50"}`;
                const teal = `border border-slate-100 px-1.5 py-1 ${stripe ? "bg-teal-50" : "bg-teal-50/70"}`;
                const amber = `border border-slate-100 px-1.5 py-1 ${stripe ? "bg-amber-50" : "bg-amber-50/70"}`;
                const sky = `border border-slate-100 px-2 py-1 text-right text-slate-700 ${stripe ? "bg-sky-50" : "bg-sky-50/80"}`;
                const netSaleCls = `border border-sky-200 px-2 py-1 text-right font-semibold text-sky-700 ${stripe ? "bg-sky-100" : "bg-sky-100/80"}`;
                const orange = `border border-slate-100 px-1.5 py-1 ${stripe ? "bg-orange-50" : "bg-orange-50/70"}`;
                const netCostCls = `border border-orange-200 px-2 py-1 text-right font-semibold text-orange-700 ${stripe ? "bg-orange-100" : "bg-orange-100/70"}`;
                const profitCls = (neg: boolean) =>
                  `border px-2 py-1 text-right font-semibold whitespace-nowrap ${
                    neg
                      ? "border-red-200 text-red-600 bg-red-50"
                      : "border-emerald-200 text-emerald-700 bg-emerald-50"
                  }`;

                return (
                  <tr
                    key={row.id}
                    className="hover:brightness-95 transition-all"
                  >
                    {/* Sl */}
                    <td
                      className={`${base} text-center text-slate-400 font-medium`}
                    >
                      {idx + 1}
                    </td>
                    {/* Text inputs — deal info */}
                    {(
                      [
                        ["poRefNo", 90],
                        ["poPlaceDate", 130, "date"],
                        ["oemRefNo", 90],
                        ["disti", 80],
                        ["principle", 90],
                        ["acManager", 90],
                        ["type", 70],
                        ["product", 100],
                        ["invoiceNo", 80],
                        ["clientName", 110],
                      ] as [keyof Row, number, string?][]
                    ).map(([key, minW, type]) => (
                      <td key={key} className={base}>
                        <input
                          type={type ?? "text"}
                          className={fieldInput}
                          style={{ minWidth: minW }}
                          value={row[key] as string}
                          onChange={(e) =>
                            updateRow(row.id, key, e.target.value)
                          }
                        />
                      </td>
                    ))}

                    {/* Sale Value */}
                    <td className={teal}>
                      <input
                        type="number"
                        className={`${numInput} border-teal-200 focus:ring-teal-400`}
                        style={{ minWidth: 100 }}
                        value={row.saleValue || ""}
                        onChange={(e) =>
                          updateRow(row.id, "saleValue", Number(e.target.value))
                        }
                      />
                    </td>

                    {/* BOM */}
                    <td className={amber}>
                      <input
                        className={`${fieldInput} border-amber-200 focus:ring-amber-400`}
                        style={{ minWidth: 80 }}
                        value={row.bom}
                        onChange={(e) =>
                          updateRow(row.id, "bom", e.target.value)
                        }
                      />
                    </td>

                    {/* Buy USD */}
                    <td className={amber}>
                      <input
                        type="number"
                        className={`${numInput} border-amber-200 focus:ring-amber-400`}
                        style={{ minWidth: 90 }}
                        value={row.buyValueUSD || ""}
                        onChange={(e) =>
                          updateRow(
                            row.id,
                            "buyValueUSD",
                            Number(e.target.value),
                          )
                        }
                      />
                    </td>

                    {/* Calculated: tax section */}
                    <td className={sky}>{fmt(d.buyValueTaka)}</td>
                    <td className={sky}>{fmt(d.vatAmount)}</td>
                    <td className={sky}>{fmt(d.aitAmount)}</td>
                    <td className={sky}>{fmt(d.saleWithoutVatAit)}</td>
                    <td className={sky}>{fmt(d.aitForPurchases)}</td>
                    <td className={netSaleCls}>{fmt(d.netSaleValue)}</td>

                    {/* Expense inputs */}
                    {(
                      [
                        ["promoCommitment", 100],
                        ["promoDisti", 80],
                        ["amcService", 80],
                        ["installation", 80],
                      ] as [keyof Row, number][]
                    ).map(([key, minW]) => (
                      <td key={key} className={orange}>
                        <input
                          type="number"
                          className={`${numInput} border-orange-200 focus:ring-orange-400`}
                          style={{ minWidth: minW }}
                          value={(row[key] as number) || ""}
                          onChange={(e) =>
                            updateRow(row.id, key, Number(e.target.value))
                          }
                        />
                      </td>
                    ))}

                    {/* Net Cost */}
                    <td className={netCostCls}>{fmt(d.netCost)}</td>

                    {/* Profitability */}
                    <td className={profitCls(d.netMargin < 0)}>
                      {fmt(d.netMargin)}
                    </td>
                    <td className={profitCls(d.netMarginPct < 0)}>
                      {fmt(d.netMarginPct)}%
                    </td>

                    {/* Delete */}
                    <td className={`${base} text-center`}>
                      <button
                        onClick={() => deleteRow(row.id)}
                        disabled={rows.length === 1}
                        className="w-6 h-6 rounded-full bg-red-100 text-red-500 hover:bg-red-500 hover:text-white disabled:opacity-25 disabled:cursor-not-allowed transition-colors text-xs font-bold"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Totals row */}
            <tfoot>
              <tr className="bg-slate-800 text-white font-semibold">
                <td
                  colSpan={11}
                  className="border border-slate-600 px-3 py-2.5 text-xs text-right font-bold tracking-wide"
                >
                  TOTAL
                </td>
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-teal-300 font-bold">
                  {fmt(totals.saleValue)}
                </td>
                <td className="border border-slate-600" />
                <td className="border border-slate-600" />
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-sky-300">
                  {fmt(totals.buyValueTaka)}
                </td>
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-sky-300">
                  {fmt(totals.vatAmount)}
                </td>
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-sky-300">
                  {fmt(totals.aitAmount)}
                </td>
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-sky-300">
                  {fmt(totals.saleWithoutVatAit)}
                </td>
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-sky-300">
                  {fmt(totals.aitForPurchases)}
                </td>
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-sky-200 font-bold">
                  {fmt(totals.netSaleValue)}
                </td>
                <td className="border border-slate-600" />
                <td className="border border-slate-600" />
                <td className="border border-slate-600" />
                <td className="border border-slate-600" />
                <td className="border border-slate-600 px-2 py-2.5 text-xs text-right text-orange-300 font-bold">
                  {fmt(totals.netCost)}
                </td>
                <td
                  className={`border border-slate-600 px-2 py-2.5 text-xs text-right font-bold ${
                    totals.netMargin < 0 ? "text-red-400" : "text-emerald-400"
                  }`}
                >
                  {fmt(totals.netMargin)}
                </td>
                <td
                  className={`border border-slate-600 px-2 py-2.5 text-xs text-right font-bold ${
                    totalNetMarginPct < 0 ? "text-red-400" : "text-emerald-400"
                  }`}
                >
                  {fmt(totalNetMarginPct)}%
                </td>
                <td className="border border-slate-600" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Add Row */}
      <div className="mt-4">
        <button
          onClick={addRow}
          className="bg-slate-800 hover:bg-slate-700 text-white text-sm px-5 py-2 rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2"
        >
          <span className="text-base leading-none">+</span>
          Add Row
        </button>
      </div>

      {/* Summary cards */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Top Line */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block" />
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              Top Line — Revenue
            </h3>
          </div>
          <div className="space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">Actual</span>
              <span className="text-sm font-bold text-slate-800">
                {fmt(totals.saleValue)} TK
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-400">Target</span>
              <span className="text-sm text-slate-600">
                {fmt(params.targetTopLine)} TK
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
              <span className="text-sm font-medium text-slate-500">
                Variance
              </span>
              <span
                className={`text-sm font-bold ${
                  topLineVariance >= 0 ? "text-emerald-600" : "text-red-500"
                }`}
              >
                {topLineVariance >= 0 ? "+" : ""}
                {fmt(topLineVariance)} TK
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Line */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              Bottom Line — Net Margin
            </h3>
          </div>
          <div className="space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-500">Actual</span>
              <span
                className={`text-sm font-bold ${
                  totals.netMargin < 0 ? "text-red-500" : "text-emerald-600"
                }`}
              >
                {fmt(totals.netMargin)} TK
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-400">Target</span>
              <span className="text-sm text-slate-600">
                {fmt(params.targetBottomLine)} TK
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
              <span className="text-sm font-medium text-slate-500">
                Variance
              </span>
              <span
                className={`text-sm font-bold ${
                  bottomLineVariance >= 0 ? "text-emerald-600" : "text-red-500"
                }`}
              >
                {bottomLineVariance >= 0 ? "+" : ""}
                {fmt(bottomLineVariance)} TK
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
