"use client";

import React, { useEffect, useState } from "react";

// ── Types ──────────────────────────────────────────────────────────────────────

interface Params {
  taxRate: number;
  aitRate: number;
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
  taxAmount: number;
  aitAmount: number;
  saleWithoutAllTax: number;
  aitForPurchases: number;
  netSaleValue: number;
  netCost: number;
  netMargin: number;
  netMarginPct: number;
}

// ── Calculation ────────────────────────────────────────────────────────────────

function derive(row: Row, p: Params): Derived {
  const buyValueTaka    = row.buyValueUSD * p.usdToTk;
  const vatAmount       = row.saleValue * p.vatRate;          // VAT on sale
  const taxAmount       = row.saleValue * p.taxRate;          // Income tax on sale
  const aitAmount       = row.saleValue * p.aitRate;          // AIT deducted from sale by buyer
  // Net after removing VAT + Income Tax + AIT from the sale price
  const saleWithoutAllTax = row.saleValue - vatAmount - taxAmount - aitAmount;
  const aitForPurchases = buyValueTaka * p.aitRate;           // AIT paid on the purchase side
  const netSaleValue    = saleWithoutAllTax - aitForPurchases;
  const netCost         =
    buyValueTaka +
    row.promoCommitment +
    row.promoDisti +
    row.amcService +
    row.installation;
  const netMargin    = netSaleValue - netCost;
  const netMarginPct = netSaleValue !== 0 ? (netMargin / netSaleValue) * 100 : 0;
  return {
    buyValueTaka,
    vatAmount,
    taxAmount,
    aitAmount,
    saleWithoutAllTax,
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
  aitRate: 0.03,
  vatRate: 0.1,
  usdToTk: 135,
  targetTopLine: 0,
  targetBottomLine: 0,
};

const STORAGE_KEY = "nhq_costing_sheet";

// ── Sub-components ─────────────────────────────────────────────────────────────

function InputField({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  accent = "blue",
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  accent?: string;
}) {
  const ring: Record<string, string> = {
    blue:   "focus:border-blue-400   focus:ring-blue-100",
    teal:   "focus:border-teal-400   focus:ring-teal-100",
    amber:  "focus:border-amber-400  focus:ring-amber-100",
    orange: "focus:border-orange-400 focus:ring-orange-100",
    slate:  "focus:border-slate-400  focus:ring-slate-100",
  };
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        value={value === 0 && type === "number" ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition-all focus:ring-2 ${ring[accent] ?? ring.blue} placeholder:text-slate-300`}
      />
    </div>
  );
}

function CalcChip({
  label,
  value,
  variant = "sky",
}: {
  label: string;
  value: string;
  variant?: "sky" | "orange" | "emerald" | "red" | "amber";
}) {
  const styles = {
    sky:     "bg-sky-50   border-sky-200   text-sky-700",
    orange:  "bg-orange-50  border-orange-200  text-orange-700",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
    red:     "bg-red-50   border-red-200   text-red-600",
    amber:   "bg-amber-50  border-amber-200  text-amber-700",
  };
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        {label}
      </label>
      <div
        className={`rounded-lg border px-3 py-2 text-xs font-bold text-right tabular-nums ${styles[variant]}`}
      >
        {value}
      </div>
    </div>
  );
}

function SectionLabel({
  color,
  children,
}: {
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className={`w-1 h-4 rounded-full ${color}`} />
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
        {children}
      </span>
    </div>
  );
}

// ── Row Card ───────────────────────────────────────────────────────────────────

function RowCard({
  row,
  idx,
  params,
  onUpdate,
  onDelete,
  canDelete,
}: {
  row: Row;
  idx: number;
  params: Params;
  onUpdate: <K extends keyof Row>(key: K, value: Row[K]) => void;
  onDelete: () => void;
  canDelete: boolean;
}) {
  const d = derive(row, params);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      {/* Card header */}
      <div className="flex items-center justify-between px-5 py-3 bg-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-6 h-6 rounded-full bg-white/10 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
            {idx + 1}
          </span>
          <span className="text-xs font-semibold text-white/80 tracking-wide truncate">
            {row.clientName || row.product || "New Entry"}
          </span>
          {row.type && (
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white/60 uppercase tracking-wider shrink-0">
              {row.type}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
              d.netMarginPct < 0
                ? "bg-red-500/20 text-red-300"
                : "bg-emerald-500/20 text-emerald-300"
            }`}
          >
            {fmt(d.netMarginPct)}% margin
          </span>
          {canDelete && (
            <button
              onClick={onDelete}
              className="w-6 h-6 rounded-full bg-white/10 text-white/50 hover:bg-red-500 hover:text-white transition-all text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Deal Information */}
        <div>
          <SectionLabel color="bg-slate-500">Deal Information</SectionLabel>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <InputField label="PO Ref No"     value={row.poRefNo}    onChange={(v) => onUpdate("poRefNo", v)}    placeholder="PO-2024-001" />
            <InputField label="PO Place Date" value={row.poPlaceDate} onChange={(v) => onUpdate("poPlaceDate", v)} type="date" />
            <InputField label="OEM Ref No"    value={row.oemRefNo}   onChange={(v) => onUpdate("oemRefNo", v)}   placeholder="OEM-001" />
            <InputField label="Distributor"   value={row.disti}      onChange={(v) => onUpdate("disti", v)}      placeholder="Distributor" />
            <InputField label="Principle"     value={row.principle}  onChange={(v) => onUpdate("principle", v)}  placeholder="Principle" />
            <InputField label="A/C Manager"   value={row.acManager}  onChange={(v) => onUpdate("acManager", v)}  placeholder="Manager name" />
            <InputField label="Type"          value={row.type}       onChange={(v) => onUpdate("type", v)}       placeholder="e.g. Hardware" />
            <InputField label="Product"       value={row.product}    onChange={(v) => onUpdate("product", v)}    placeholder="Product description" />
            <InputField label="Invoice No"    value={row.invoiceNo}  onChange={(v) => onUpdate("invoiceNo", v)}  placeholder="INV-001" />
            <InputField label="Client Name"   value={row.clientName} onChange={(v) => onUpdate("clientName", v)} placeholder="Client / Company" />
          </div>
        </div>

        {/* Revenue & Purchase */}
        <div>
          <SectionLabel color="bg-teal-500">Revenue &amp; Purchase</SectionLabel>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <InputField label="Sale Value (TK)"  value={row.saleValue}   onChange={(v) => onUpdate("saleValue", Number(v))}   type="number" placeholder="0.00" accent="teal" />
            <InputField label="BOM Reference"    value={row.bom}         onChange={(v) => onUpdate("bom", v)}                 placeholder="BOM ref" />
            <InputField label="Buy Value (US$)"  value={row.buyValueUSD} onChange={(v) => onUpdate("buyValueUSD", Number(v))} type="number" placeholder="0.00" accent="amber" />
            <CalcChip label="Buy Value (TK)"           value={fmt(d.buyValueTaka)}      variant="sky" />
            <CalcChip label="VAT (TK)"                 value={fmt(d.vatAmount)}          variant="sky" />
            <CalcChip label="Tax / Income Tax (TK)"    value={fmt(d.taxAmount)}          variant="sky" />
            <CalcChip label="AIT on Sale (TK)"         value={fmt(d.aitAmount)}          variant="sky" />
            <CalcChip label="AIT for Purchases (TK)"   value={fmt(d.aitForPurchases)}    variant="sky" />
            <CalcChip label="Net Sale Value"           value={fmt(d.netSaleValue)}       variant="sky" />
          </div>
        </div>

        {/* Operating Expenses */}
        <div>
          <SectionLabel color="bg-orange-500">Operating Expenses (TK)</SectionLabel>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <InputField label="Promotional Commitment"      value={row.promoCommitment} onChange={(v) => onUpdate("promoCommitment", Number(v))} type="number" placeholder="0.00" accent="orange" />
            <InputField label="Promotional Disti"          value={row.promoDisti}      onChange={(v) => onUpdate("promoDisti", Number(v))}      type="number" placeholder="0.00" accent="orange" />
            <InputField label="AMC / Manage Resource Svc"  value={row.amcService}      onChange={(v) => onUpdate("amcService", Number(v))}      type="number" placeholder="0.00" accent="orange" />
            <InputField label="Installation"               value={row.installation}    onChange={(v) => onUpdate("installation", Number(v))}    type="number" placeholder="0.00" accent="orange" />
          </div>
        </div>

        {/* Profitability */}
        <div>
          <SectionLabel color="bg-emerald-500">Profitability</SectionLabel>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <CalcChip label="Sale w/o VAT, Tax & AIT" value={fmt(d.saleWithoutAllTax)} variant="sky" />
            <CalcChip label="Net Cost (TK)"           value={fmt(d.netCost)}           variant="orange" />
            <CalcChip
              label="Net Margin (TK)"
              value={fmt(d.netMargin)}
              variant={d.netMargin < 0 ? "red" : "emerald"}
            />
            <CalcChip
              label="Net Margin %"
              value={`${fmt(d.netMarginPct)}%`}
              variant={d.netMarginPct < 0 ? "red" : "emerald"}
            />
            <CalcChip
              label="Net Sale Value"
              value={fmt(d.netSaleValue)}
              variant="sky"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function CostingSheet() {
  const [params, setParams]   = useState<Params>(DEFAULT_PARAMS);
  const [rows, setRows]       = useState<Row[]>([emptyRow(1)]);
  const [nextId, setNextId]   = useState(2);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt]   = useState<string | null>(null);

  // Load persisted data on first mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const { params: p, rows: r, nextId: n } = JSON.parse(raw) as {
        params: Params;
        rows: Row[];
        nextId: number;
      };
      if (p) setParams(p);
      if (r?.length) setRows(r);
      if (n) setNextId(n);
    } catch {
      // ignore corrupted data
    }
  }, []);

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
      saleValue:    acc.saleValue    + rows[i].saleValue,
      netSaleValue: acc.netSaleValue + d.netSaleValue,
      netCost:      acc.netCost      + d.netCost,
      netMargin:    acc.netMargin    + d.netMargin,
    }),
    { saleValue: 0, netSaleValue: 0, netCost: 0, netMargin: 0 },
  );

  const totalNetMarginPct =
    totals.netSaleValue !== 0
      ? (totals.netMargin / totals.netSaleValue) * 100
      : 0;

  const topLineVariance    = totals.saleValue - params.targetTopLine;
  const bottomLineVariance = totals.netMargin - params.targetBottomLine;

  async function handleSave() {
    setIsSaving(true);
    try {
      const payload = {
        savedAt: new Date().toISOString(),
        parameters: params,
        rows: rows.map((row) => ({ ...row, ...derive(row, params) })),
      };

      // Persist to localStorage (replace this block with your API call later)
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ params, rows, nextId }),
      );
      setSavedAt(new Date().toLocaleTimeString());

      // ── Uncomment and adapt when your API is ready ──────────────────────
      // const res = await fetch("/api/costing-sheet", {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify(payload),
      // });
      // if (!res.ok) throw new Error("Save failed");
      // ────────────────────────────────────────────────────────────────────

      console.log("Payload ready for DB:", payload);
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setIsSaving(false);
    }
  }

  const paramInput =
    "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-right text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 bg-white transition-all";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-3 space-y-4">

        {/* ── Page Header ── */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-700 tracking-tight uppercase">
            Costing Sheet
          </h1>
          <div className="flex items-center gap-3">
            {savedAt && (
              <span className="text-[11px] text-slate-400">
                Saved at {savedAt}
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 text-white text-sm px-5 py-2 rounded-xl font-semibold transition-all shadow-sm"
            >
              {isSaving ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                    <path d="M4 3a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h2v-5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v5h2a1 1 0 0 0 1-1V7.414a1 1 0 0 0-.293-.707l-3.414-3.414A1 1 0 0 0 13.586 3H13v3a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3H4Z" />
                    <path d="M9 3h2v2H9V3Zm0 9h2v4H9v-4Z" />
                  </svg>
                  Save
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Parameters + Targets ── */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm px-5 py-4 space-y-4">
          {/* Rates */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-1 h-4 rounded-full bg-blue-500" />
              <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Parameters
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Tax / Income Tax (%)", val: params.taxRate * 100, set: (v: number) => updateParam("taxRate", v / 100) },
                { label: "AIT (%)",               val: params.aitRate * 100, set: (v: number) => updateParam("aitRate", v / 100) },
                { label: "VAT (%)",               val: params.vatRate * 100, set: (v: number) => updateParam("vatRate", v / 100) },
                { label: "USD → TK",              val: params.usdToTk,       set: (v: number) => updateParam("usdToTk", v) },
              ].map(({ label, val, set }) => (
                <div key={label}>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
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

          {/* Targets */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-1 h-4 rounded-full bg-emerald-500" />
              <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Targets (TK)
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Top Line Target",    val: params.targetTopLine,    set: (v: number) => updateParam("targetTopLine", v) },
                { label: "Bottom Line Target", val: params.targetBottomLine, set: (v: number) => updateParam("targetBottomLine", v) },
              ].map(({ label, val, set }) => (
                <div key={label}>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                    {label}
                  </label>
                  <input
                    type="number"
                    className={`${paramInput} focus:ring-emerald-400 focus:border-emerald-400`}
                    value={val}
                    onChange={(e) => set(Number(e.target.value))}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Summary Bar ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              label: "Total Sale Value",
              value: fmt(totals.saleValue),
              sub: params.targetTopLine > 0
                ? `${topLineVariance >= 0 ? "+" : ""}${fmt(topLineVariance)} vs target`
                : null,
              color: "border-teal-200 bg-teal-50 text-teal-700",
              subColor: topLineVariance >= 0 ? "text-emerald-600" : "text-red-500",
            },
            {
              label: "Net Sale Value",
              value: fmt(totals.netSaleValue),
              sub: null,
              color: "border-sky-200 bg-sky-50 text-sky-700",
              subColor: "",
            },
            {
              label: "Total Net Cost",
              value: fmt(totals.netCost),
              sub: null,
              color: "border-orange-200 bg-orange-50 text-orange-700",
              subColor: "",
            },
            {
              label: "Net Margin",
              value: `${fmt(totals.netMargin)} (${fmt(totalNetMarginPct)}%)`,
              sub: params.targetBottomLine > 0
                ? `${bottomLineVariance >= 0 ? "+" : ""}${fmt(bottomLineVariance)} vs target`
                : null,
              color: totals.netMargin < 0
                ? "border-red-200 bg-red-50 text-red-600"
                : "border-emerald-200 bg-emerald-50 text-emerald-700",
              subColor: bottomLineVariance >= 0 ? "text-emerald-600" : "text-red-500",
            },
          ].map(({ label, value, sub, color, subColor }) => (
            <div key={label} className={`rounded-xl border px-4 py-3 ${color}`}>
              <div className="text-[9px] font-bold uppercase tracking-widest opacity-60 mb-1">
                {label}
              </div>
              <div className="text-sm font-black tabular-nums">{value}</div>
              {sub && (
                <div className={`text-[10px] font-semibold mt-0.5 ${subColor}`}>
                  {sub}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* ── Row Cards ── */}
        <div className="space-y-4">
          {rows.map((row, idx) => (
            <RowCard
              key={row.id}
              row={row}
              idx={idx}
              params={params}
              onUpdate={(key, value) => updateRow(row.id, key, value)}
              onDelete={() => deleteRow(row.id)}
              canDelete={rows.length > 1}
            />
          ))}
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center gap-3 pb-6">
          <button
            onClick={addRow}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-sm px-5 py-2.5 rounded-xl font-semibold transition-all shadow-sm"
          >
            <span className="text-base leading-none font-bold">+</span>
            New Row
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 text-white text-sm px-5 py-2.5 rounded-xl font-semibold transition-all shadow-sm"
          >
            {isSaving ? "Saving…" : "Save"}
          </button>
        </div>

      </div>
    </div>
  );
}
