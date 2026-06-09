"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  apiSaveEntry,
  apiUpdateEntry,
  apiGetSingleEntries,
  apiGetParams,
  apiSaveParams,
  type EntryPayload,
} from "@/src/lib/api";

// ── Types ──────────────────────────────────────────────────────────────────────

interface Params {
  taxRate: number;
  aitRate: number;
  vatRate: number;
  usdToTk: number;
  
}

interface BOMItem {
  sl: number;
  description: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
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
  BOM: string;
  BOMOemName: string;
  BOMSolutionName: string;
  BOMItems: BOMItem[];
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

// ── Calculations ───────────────────────────────────────────────────────────────

function derive(row: Row, p: Params): Derived {
  const buyValueTaka = row.buyValueUSD * p.usdToTk;
  const vatAmount = row.saleValue * p.vatRate;
  const taxAmount = row.saleValue * p.taxRate;
  const aitAmount = row.saleValue * p.aitRate;
  const saleWithoutAllTax = row.saleValue - vatAmount - aitAmount;
  const aitForPurchases = buyValueTaka * p.aitRate;
  const netSaleValue = saleWithoutAllTax - taxAmount;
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

function fmt(n: number | undefined | null, decimals = 2) {
  return (n ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function BOMTotal(items: BOMItem[]) {
  return items.reduce((s, i) => s + i.totalPrice, 0);
}

const emptyBOMItem = (sl: number): BOMItem => ({
  sl,
  description: "",
  qty: 1,
  unitPrice: 0,
  totalPrice: 0,
});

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
  BOM: "",
  BOMOemName: "",
  BOMSolutionName: "",
  BOMItems: [],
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
  
};

const STORAGE_KEY = "nhq_costing_sheet";

// ── Shared sub-components ──────────────────────────────────────────────────────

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
    blue: "focus:border-blue-400   focus:ring-blue-100",
    teal: "focus:border-teal-400   focus:ring-teal-100",
    amber: "focus:border-amber-400  focus:ring-amber-100",
    orange: "focus:border-orange-400 focus:ring-orange-100",
    slate: "focus:border-slate-400  focus:ring-slate-100",
  };
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        value={value === 0 && type === "number" ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition-all focus:ring-2 ${ring[accent] ?? ring.blue} placeholder:text-slate-400`}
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
    sky: "bg-sky-50   border-sky-200   text-sky-700",
    orange: "bg-orange-50  border-orange-200  text-orange-700",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
    red: "bg-red-50   border-red-200   text-red-600",
    amber: "bg-amber-50  border-amber-200  text-amber-700",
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
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-800">
        {children}
      </span>
    </div>
  );
}

// ── BOM Modal ──────────────────────────────────────────────────────────────────

function BOMModal({
  initial,
  onConfirm,
  onClose,
}: {
  initial: {
    BOM: string;
    BOMOemName: string;
    BOMSolutionName: string;
    BOMItems: BOMItem[];
  };
  onConfirm: (
    BOM: string,
    items: BOMItem[],
    oemName: string,
    solutionName: string,
  ) => void;
  onClose: () => void;
}) {
  const [fileName, setFileName] = useState(initial.BOM);
  const [oemName, setOemName] = useState(initial.BOMOemName);
  const [solutionName, setSolutionName] = useState(initial.BOMSolutionName);
  const safeInitial = normalizeBOMItems(initial.BOMItems);
  const [items, setItems] = useState<BOMItem[]>(
    safeInitial.length ? safeInitial : [emptyBOMItem(1)],
  );
  const [isDragging, setIsDragging] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const nextSl = items.length ? Math.max(0, ...items.map((i) => i.sl)) + 1 : 1;

  const parseFile = useCallback(async (file: File) => {
    setParseError(null);
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "buffer" });
      const sheetName =
        wb.SheetNames.find((n) => n.toLowerCase() === "BOM") ??
        wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];
      const raw = XLSX.utils.sheet_to_json<(string | number)[]>(ws, {
        header: 1,
        defval: "",
      });

      let headerIdx = -1;
      for (let i = 0; i < raw.length; i++) {
        const row = raw[i].map((c) => String(c).toLowerCase().trim());
        if (
          row.some((c) => c.includes("description") || c.includes("desc")) &&
          row.some((c) => c.includes("qty") || c.includes("quantity"))
        ) {
          headerIdx = i;
          break;
        }
      }

      if (headerIdx === -1) {
        setParseError(
          `No header row found in sheet "${sheetName}". Fill manually.`,
        );
        setFileName(file.name);
        return;
      }

      const headers = raw[headerIdx].map((c) => String(c).toLowerCase().trim());
      const col = (kw: string) => headers.findIndex((h) => h.includes(kw));
      const iDesc = col("desc");
      const iQty = col("qty");
      const iUnit = col("unit");
      const iTotal = col("total");

      const parsed: BOMItem[] = [];
      for (let r = headerIdx + 1; r < raw.length; r++) {
        const cells = raw[r];
        const desc = String(cells[iDesc] ?? "").trim();
        if (!desc) continue;
        const qty = Number(cells[iQty] ?? 0) || 0;
        const unit = Number(cells[iUnit] ?? 0) || 0;
        const total =
          iTotal >= 0 && Number(cells[iTotal])
            ? Number(cells[iTotal])
            : qty * unit;
        parsed.push({
          sl: parsed.length + 1,
          description: desc,
          qty,
          unitPrice: unit,
          totalPrice: total,
        });
      }

      if (!parsed.length) {
        setParseError(`Sheet "${sheetName}" had no data rows.`);
        setFileName(file.name);
        return;
      }
      setItems(parsed);
      setFileName(file.name);
    } catch {
      setParseError(
        "Could not read this file. Make sure it is a valid .xlsx file.",
      );
    }
  }, []);

  function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    parseFile(files[0]);
  }

  function updateItem(sl: number, patch: Partial<BOMItem>) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.sl !== sl) return item;
        const updated = { ...item, ...patch };
        if ("qty" in patch || "unitPrice" in patch) {
          updated.totalPrice = updated.qty * updated.unitPrice;
        }
        return updated;
      }),
    );
  }

  function addItem() {
    setItems((prev) => [...prev, emptyBOMItem(nextSl)]);
  }

  function removeItem(sl: number) {
    setItems((prev) => prev.filter((i) => i.sl !== sl));
  }

  const grandTotal = BOMTotal(items);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-2 bg-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="w-5 h-5 text-white/70"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" />
              <path d="M14 2v6h6M9 13h6M9 17h4" />
            </svg>
            <div>
              <h2 className="text-sm font-bold text-white">
                Bill of Materials (BOM)
              </h2>
              {fileName && (
                <p className="text-[10px] text-white/50 truncate max-w-xs">
                  {fileName}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-all ${
                isDragging
                  ? "bg-blue-500 text-white"
                  : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
              }`}
            >
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-3.5 h-3.5"
              >
                <path d="M9.25 13.25a.75.75 0 0 0 1.5 0V4.636l2.955 3.129a.75.75 0 0 0 1.09-1.03l-4.25-4.5a.75.75 0 0 0-1.09 0l-4.25 4.5a.75.75 0 1 0 1.09 1.03L9.25 4.636v8.614Z" />
                <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
              </svg>
              Import from Excel
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <button
              onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-full bg-white/10 text-white/60 hover:bg-red-500 hover:text-white transition-all text-sm font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
          {parseError && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5">
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-4 h-4 text-amber-500 shrink-0 mt-0.5"
              >
                <path
                  fillRule="evenodd"
                  d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-xs text-amber-700">{parseError}</p>
            </div>
          )}

          {/* BOM Details */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm px-3 py-2">
            <SectionLabel color="bg-blue-500">BOM Details</SectionLabel>
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="OEM / Product Name"
                value={oemName}
                onChange={setOemName}
                placeholder="e.g. Cisco, HPE, Dell"
                accent="blue"
              />
              <InputField
                label="Solution Name"
                value={solutionName}
                onChange={setSolutionName}
                placeholder="e.g. Network Refresh Phase 1"
                accent="blue"
              />
            </div>
          </div>

          {/* BOM Items */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm px-3 py-2">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-teal-500" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-700">
                  Items ({items.length})
                </span>
              </div>
              <button
                onClick={addItem}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-xs px-3.5 py-1.5 rounded-lg font-semibold transition-all shadow-sm"
              >
                <span className="text-sm leading-none font-bold">+</span> New
                Row
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="px-3 py-2.5 text-center font-semibold w-10">
                      #
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold">
                      Description
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold w-20">
                      Qty
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold w-32">
                      Unit Price (USD)
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold w-32">
                      Total Price (USD)
                    </th>
                    <th className="px-3 py-2.5 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr
                      key={item.sl}
                      className={`border-b border-slate-100 transition-colors ${idx % 2 === 0 ? "bg-white" : "bg-slate-50"} hover:bg-blue-50/40`}
                    >
                      <td className="px-3 py-2 text-slate-600 font-medium text-center">
                        {idx + 1}
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-slate-800 outline-none transition-all focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400"
                          value={item.description}
                          placeholder="Item description"
                          onChange={(e) =>
                            updateItem(item.sl, { description: e.target.value })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-right text-slate-800 outline-none transition-all focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
                          value={item.qty || ""}
                          onChange={(e) =>
                            updateItem(item.sl, { qty: Number(e.target.value) })
                          }
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-right text-slate-800 outline-none transition-all focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400"
                          value={item.unitPrice || ""}
                          placeholder="0.00"
                          onChange={(e) =>
                            updateItem(item.sl, {
                              unitPrice: Number(e.target.value),
                            })
                          }
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-teal-700 tabular-nums border border-transparent">
                        {fmt(item.totalPrice)}
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          onClick={() => removeItem(item.sl)}
                          disabled={items.length === 1}
                          className="w-5 h-5 rounded-full text-slate-300 hover:bg-red-500 hover:text-white disabled:opacity-25 disabled:cursor-not-allowed transition-all text-[10px] font-bold flex items-center justify-center mx-auto"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-800 text-white">
                    <td
                      colSpan={4}
                      className="px-3 py-2.5 text-xs font-semibold text-right text-white/70"
                    >
                      Grand Total
                    </td>
                    <td className="px-3 py-2.5 text-xs font-black text-right text-emerald-400 tabular-nums">
                      {fmt(grandTotal)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* Modal footer */}
        <div className="flex items-center justify-between px-5 py-1.5 border-t border-slate-200 bg-white shrink-0">
          <div className="text-xs text-slate-500">
            {items.length} item{items.length !== 1 ? "s" : ""} · Total:{" "}
            <span className="font-semibold text-slate-700">
              {fmt(grandTotal)} USD
            </span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 rounded-xl border border-slate-200 hover:border-slate-300 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={() =>
                onConfirm(fileName || "BOM", items, oemName, solutionName)
              }
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-sm px-5 py-2 rounded-xl font-semibold transition-all shadow-sm"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path
                  fillRule="evenodd"
                  d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                  clipRule="evenodd"
                />
              </svg>
              Confirm BOM
            </button>
          </div>
        </div>
      </div>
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
  const [BOMOpen, setBOMOpen] = useState(false);

  const BOMLabel = row.BOM || "Upload / Edit BOM";
  const hasBOM = row.BOMItems.length > 0;

  return (
    <>
      {BOMOpen && (
        <BOMModal
          initial={{
            BOM: row.BOM,
            BOMOemName: row.BOMOemName,
            BOMSolutionName: row.BOMSolutionName,
            BOMItems: row.BOMItems,
          }}
          onConfirm={(fileName, items, oemName, solutionName) => {
            onUpdate("BOM", fileName);
            onUpdate("BOMItems", items);
            onUpdate("BOMOemName", oemName);
            onUpdate("BOMSolutionName", solutionName);
            onUpdate("buyValueUSD", BOMTotal(items));
            setBOMOpen(false);
          }}
          onClose={() => setBOMOpen(false)}
        />
      )}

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
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${d.netMarginPct < 0 ? "bg-red-500/20 text-red-300" : "bg-emerald-500/20 text-emerald-300"}`}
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

        <div className="px-5 py-3 space-y-5">
          {/* Deal Information */}
          <div>
            <SectionLabel color="bg-slate-500">Deal Information</SectionLabel>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <InputField
                label="PO Ref No"
                value={row.poRefNo}
                onChange={(v) => onUpdate("poRefNo", v)}
                placeholder="PO-2024-001"
              />
              <InputField
                label="PO Place Date"
                value={row.poPlaceDate}
                onChange={(v) => onUpdate("poPlaceDate", v)}
                type="date"
              />
              <InputField
                label="OEM Ref No"
                value={row.oemRefNo}
                onChange={(v) => onUpdate("oemRefNo", v)}
                placeholder="OEM-001"
              />
              <InputField
                label="Distributor"
                value={row.disti}
                onChange={(v) => onUpdate("disti", v)}
                placeholder="Distributor"
              />
              <InputField
                label="Principle"
                value={row.principle}
                onChange={(v) => onUpdate("principle", v)}
                placeholder="Principle"
              />
              <InputField
                label="A/C Manager"
                value={row.acManager}
                onChange={(v) => onUpdate("acManager", v)}
                placeholder="Manager name"
              />
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
                  Type
                </label>
                <select
                  value={row.type}
                  onChange={(e) => onUpdate("type", e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition-all focus:ring-2 focus:border-blue-400 focus:ring-blue-100 cursor-pointer"
                >
                  <option value="">Select type…</option>
                  <option value="License">License</option>
                  <option value="Service">Service</option>
                  <option value="Hardware">Hardware</option>
                </select>
              </div>
              <InputField
                label="Product"
                value={row.product}
                onChange={(v) => onUpdate("product", v)}
                placeholder="Product description"
              />
              <InputField
                label="Invoice No"
                value={row.invoiceNo}
                onChange={(v) => onUpdate("invoiceNo", v)}
                placeholder="INV-001"
              />
              <InputField
                label="Client Name"
                value={row.clientName}
                onChange={(v) => onUpdate("clientName", v)}
                placeholder="Client / Company"
              />
            </div>
          </div>

          {/* Revenue & Purchase */}
          <div>
            <SectionLabel color="bg-teal-500">
              Revenue &amp; Purchase
            </SectionLabel>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <InputField
                label="Sale Value (TK)"
                value={row.saleValue}
                onChange={(v) => onUpdate("saleValue", Number(v))}
                type="number"
                placeholder="0.00"
                accent="teal"
              />

              {/* BOM — modal trigger */}
              <div className="flex flex-col gap-1">
                <div className="flex gap-3">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    BOM
                  </label>
                  {/* {hasBOM && (
                    <p className="text-[10px] text-slate-400 tabular-nums">
                      {row.BOMOemName && (
                        <span className="font-medium">{row.BOMOemName}</span>
                      )}
                      {row.BOMOemName && row.BOMSolutionName && " · "}
                      {row.BOMSolutionName && (
                        <span>{row.BOMSolutionName}</span>
                      )}
                      {(row.BOMOemName || row.BOMSolutionName) && " · "}
                      Total: {fmt(BOMTotal(row.BOMItems))} USD
                    </p>
                  )} */}
                </div>
                <button
                  onClick={() => setBOMOpen(true)}
                  className={`w-full rounded-lg border px-3 py-2 text-xs text-left transition-all flex items-center justify-between gap-2 ${
                    hasBOM
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "border-slate-200 bg-white text-slate-400 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
                  }`}
                >
                  <span className="truncate font-medium">{BOMLabel}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    {hasBOM && (
                      <span className="text-[10px] font-bold bg-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded-full">
                        {row.BOMItems.length} items
                      </span>
                    )}
                    <svg
                      viewBox="0 0 16 16"
                      fill="currentColor"
                      className="w-3.5 h-3.5 opacity-60"
                    >
                      <path d="M8.5 3.5a.5.5 0 0 1 1 0v5.793l1.146-1.147a.5.5 0 0 1 .708.708l-2 2a.5.5 0 0 1-.708 0l-2-2a.5.5 0 1 1 .708-.708L8.5 9.293V3.5Z" />
                      <path d="M3 12.5a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5Z" />
                    </svg>
                  </span>
                </button>
              </div>

              <CalcChip
                label="Buy Value (USD$)"
                value={fmt(row.buyValueUSD)}
                variant="amber"
              />
              <CalcChip
                label="Buy Value (TK)"
                value={fmt(d.buyValueTaka)}
                variant="amber"
              />
              <CalcChip
                label="VAT (TK)"
                value={fmt(d.vatAmount)}
                variant="sky"
              />
              <CalcChip
                label="Tax / Income Tax (TK)"
                value={fmt(d.taxAmount)}
                variant="sky"
              />

              <CalcChip
                label="Sale w/o VAT & AIT"
                value={fmt(d.saleWithoutAllTax)}
                variant="sky"
              />

              <CalcChip
                label="AIT for Purchases (TK)"
                value={fmt(d.aitForPurchases)}
                variant="amber"
              />
              <CalcChip
                label="Net Sale Value (TK)"
                value={fmt(d.netSaleValue)}
                variant="sky"
              />
            </div>
          </div>

          {/* Operating Expenses */}
          <div>
            <SectionLabel color="bg-orange-500">
              Operating Expenses (TK)
            </SectionLabel>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <InputField
                label="Promotional Commitment"
                value={row.promoCommitment}
                onChange={(v) => onUpdate("promoCommitment", Number(v))}
                type="number"
                placeholder="0.00"
                accent="orange"
              />
              <InputField
                label="Promotional Disti"
                value={row.promoDisti}
                onChange={(v) => onUpdate("promoDisti", Number(v))}
                type="number"
                placeholder="0.00"
                accent="orange"
              />
              <InputField
                label="AMC / Manage Resource Svc"
                value={row.amcService}
                onChange={(v) => onUpdate("amcService", Number(v))}
                type="number"
                placeholder="0.00"
                accent="orange"
              />
              <InputField
                label="Installation"
                value={row.installation}
                onChange={(v) => onUpdate("installation", Number(v))}
                type="number"
                placeholder="0.00"
                accent="orange"
              />
            </div>
          </div>

          {/* Profitability */}
          <div>
            <SectionLabel color="bg-emerald-500">Profitability</SectionLabel>
            <div className="grid grid-cols-2 sm:grid-cols-3  gap-3">
              <CalcChip
                label="Net Cost (TK)"
                value={fmt(d.netCost)}
                variant="orange"
              />
              <CalcChip
                label="Net Margin (TK)"
                value={fmt(d.netMargin)}
                variant={d.netMargin <= 0 ? "red" : "emerald"}
              />
              <CalcChip
                label="Net Margin %"
                value={`${fmt(d.netMarginPct)}%`}
                variant={d.netMarginPct <= 0 ? "red" : "emerald"}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Edit helpers ──────────────────────────────────────────────────────────────

function normalizeBOMItems(raw: unknown): BOMItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item: Record<string, unknown>, i: number) => {
    const qty = Number(item.qty) || 0;
    const unitPrice = Number(item.unitPrice ?? item.unit_price) || 0;
    const totalPrice =
      Number(item.totalPrice ?? item.total_price) || qty * unitPrice;
    return {
      sl: typeof item.sl === "number" ? item.sl : i + 1,
      description: String(item.description ?? ""),
      qty,
      unitPrice,
      totalPrice,
    };
  });
}

function entryToRow(entry: EntryPayload): Row {
  return {
    id: 1,
    poRefNo: entry.poRefNo ?? "",
    poPlaceDate: entry.poPlaceDate ?? "",
    oemRefNo: entry.oemRefNo ?? "",
    disti: entry.disti ?? "",
    principle: entry.principle ?? "",
    acManager: entry.acManager ?? "",
    type: entry.type ?? "",
    product: entry.product ?? "",
    invoiceNo: entry.invoiceNo ?? "",
    clientName: entry.clientName ?? "",
    saleValue: Number(entry.saleValue) || 0,
    BOM: entry.bomOemName || entry.bomSolutionName || "",
    BOMOemName: entry.bomOemName ?? "",
    BOMSolutionName: entry.bomSolutionName ?? "",
    BOMItems: normalizeBOMItems(entry.bomItems),
    buyValueUSD: Number(entry.buyValueUSD) || 0,
    promoCommitment: Number(entry.promoCommitment) || 0,
    promoDisti: Number(entry.promoDisti) || 0,
    amcService: Number(entry.amcService) || 0,
    installation: Number(entry.installation) || 0,
  };
}

// ── Exchange rate helpers ──────────────────────────────────────────────────────

async function getUsdToBdt(): Promise<{ rate: number; date: string }> {
  const res = await fetch("https://open.er-api.com/v6/latest/USD");
  if (!res.ok) throw new Error(`Exchange rate API error: ${res.status}`);
  const data = await res.json();
  if (data.result !== "success")
    throw new Error("Exchange rate API returned non-success result");
  const rate = data.rates?.BDT as number;

  const date = data.time_last_update_utc as string;
  if (!rate) throw new Error("BDT rate missing from response");
  return { rate, date };
}

async function getDailyRate(): Promise<{ rate: number; date: string }> {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const cached = JSON.parse(localStorage.getItem("usdBdtRate") || "null") as {
      rate: number;
      date: string;
      fetchedFor: string;
    } | null;
    if (cached?.fetchedFor === today) return cached;
  } catch {}
  const fresh = await getUsdToBdt();
  localStorage.setItem(
    "usdBdtRate",
    JSON.stringify({ ...fresh, fetchedFor: today }),
  );
  return fresh;
}

// Main Component

export default function CostingSheet() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const editIdParam = searchParams?.get("id");
  const editId = editIdParam ? Number(editIdParam) : null;
  const isEditMode = editId !== null && !isNaN(editId);
  const fromView = searchParams?.get("from") === "view";

  const [params, setParams] = useState<Params>(DEFAULT_PARAMS);
  const [rows, setRows] = useState<Row[]>([emptyRow(1)]);
  const [nextId, setNextId] = useState(2);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingEntry, setIsLoadingEntry] = useState(isEditMode);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);
  const [rateStatus, setRateStatus] = useState("");

  const editSavedAtRef = useRef<string>("");

  useEffect(() => {
    async function loadParams() {
      try {
        const p = await apiGetParams();
        setParams(p);
        // Keep localStorage in sync as cache
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const stored = raw
            ? (JSON.parse(raw) as { params?: Params; entries?: EntryPayload[] })
            : {};
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ ...stored, params: p }),
          );
        } catch {
          /* ignore */
        }
      } catch {
        // Backend unavailable — fall back to localStorage
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return;
          const { params: p } = JSON.parse(raw) as { params: Params };
          if (p) setParams(p);
        } catch {
          /* ignore */
        }
      }
    }
    loadParams();
  }, []);

  // Load existing entry when in edit mode
  useEffect(() => {
    if (!isEditMode || editId === null) return;
    async function loadEntry() {
      try {
        const result = await apiGetSingleEntries(editId!);
        const entry = Array.isArray(result)
          ? result[0]
          : (result as unknown as EntryPayload);
        if (!entry) throw new Error("Entry not found");
        editSavedAtRef.current = entry.savedAt;
        setRows([entryToRow(entry)]);
      } catch {
        setToast({ type: "error", msg: "Could not load entry for editing." });
      } finally {
        setIsLoadingEntry(false);
      }
    }
    loadEntry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    getDailyRate()
      .then(({ rate, date }) => {
        setParams((p) => ({ ...p, usdToTk: Number(rate) }));
        setRateStatus(
          `Mid-market · 1 USD = ${Number(rate).toFixed(2)} Tk · ${date}`,
        );
      })
      .catch(() => setRateStatus("Rate unavailable — enter manually"));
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

  async function handleSave() {
    setIsSaving(true);
    setToast(null);

    // ── Edit / update mode ────────────────────────────────────────────────────
    if (isEditMode && editId !== null) {
      try {
        const row = rows[0];
        const updatedEntry: EntryPayload = {
          id: editId,
          savedAt: editSavedAtRef.current || new Date().toISOString(),
          poRefNo: row.poRefNo,
          poPlaceDate: row.poPlaceDate,
          oemRefNo: row.oemRefNo,
          disti: row.disti,
          principle: row.principle,
          acManager: row.acManager,
          type: row.type,
          product: row.product,
          invoiceNo: row.invoiceNo,
          clientName: row.clientName,
          saleValue: row.saleValue,
          bomOemName: row.BOMOemName,
          bomSolutionName: row.BOMSolutionName,
          bomItems: row.BOMItems,
          buyValueUSD: row.buyValueUSD,
          promoCommitment: row.promoCommitment,
          promoDisti: row.promoDisti,
          amcService: row.amcService,
          installation: row.installation,
          taxRate: params.taxRate,
          aitRate: params.aitRate,
          vatRate: params.vatRate,
          usdToTk: params.usdToTk,
          ...derive(row, params),
        };

        await Promise.all([
          apiUpdateEntry(updatedEntry, editId),
          apiSaveParams({ taxRate: params.taxRate, aitRate: params.aitRate, vatRate: params.vatRate, usdToTk: params.usdToTk }),
        ]);

        // Sync localStorage cache
        try {
          const stored = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "{}",
          ) as { params?: Params; entries?: EntryPayload[] };
          if (Array.isArray(stored.entries)) {
            stored.entries = stored.entries.map((e) =>
              e.id === editId ? updatedEntry : e,
            );
          }
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ ...stored, params }),
          );
        } catch {
          /* ignore */
        }

        setToast({ type: "success", msg: "Entry updated successfully." });
        const redirectTo = fromView
          ? `/costing_sheet_view/${editId}`
          : "/costing_sheet";
        setTimeout(() => router.push(redirectTo), 900);
      } catch (err) {
        setToast({
          type: "error",
          msg:
            err instanceof Error
              ? err.message
              : "Failed to update. Check that the backend is running.",
        });
      } finally {
        setIsSaving(false);
      }
      return;
    }

    // ── Create / new mode ─────────────────────────────────────────────────────
    try {
      const now = Date.now();
      const newEntries: EntryPayload[] = rows.map((row, i) => ({
        id: now + i,
        savedAt: new Date(now + i).toISOString(),
        poRefNo: row.poRefNo,
        poPlaceDate: row.poPlaceDate,
        oemRefNo: row.oemRefNo,
        disti: row.disti,
        principle: row.principle,
        acManager: row.acManager,
        type: row.type,
        product: row.product,
        invoiceNo: row.invoiceNo,
        clientName: row.clientName,
        saleValue: row.saleValue,
        bomOemName: row.BOMOemName,
        bomSolutionName: row.BOMSolutionName,
        bomItems: row.BOMItems,
        buyValueUSD: row.buyValueUSD,
        promoCommitment: row.promoCommitment,
        promoDisti: row.promoDisti,
        amcService: row.amcService,
        installation: row.installation,
        taxRate: params.taxRate,
        aitRate: params.aitRate,
        vatRate: params.vatRate,
        usdToTk: params.usdToTk,
        ...derive(row, params),
      }));

      await Promise.all([
        ...newEntries.map((entry) => apiSaveEntry(entry)),
        apiSaveParams({ taxRate: params.taxRate, aitRate: params.aitRate, vatRate: params.vatRate, usdToTk: params.usdToTk }),
      ]);

      // Keep localStorage in sync as a cache
      const existing = (() => {
        try {
          return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as {
            params?: Params;
            entries?: EntryPayload[];
          };
        } catch {
          return {} as { params?: Params; entries?: EntryPayload[] };
        }
      })();
      const prevEntries = Array.isArray(existing.entries)
        ? existing.entries
        : [];
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ params, entries: [...prevEntries, ...newEntries] }),
      );

      setToast({
        type: "success",
        msg: `${newEntries.length} entr${newEntries.length === 1 ? "y" : "ies"} saved successfully.`,
      });
      setRows([emptyRow(1)]);
      setNextId(2);
    } catch (err) {
      setToast({
        type: "error",
        msg:
          err instanceof Error
            ? err.message
            : "Failed to save. Check that the backend is running.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  const paramInput =
    "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-right text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 bg-white transition-all";

  if (isLoadingEntry) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading entry…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-2 space-y-2">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-slate-700 tracking-tight uppercase">
              {isEditMode ? "Edit Entry" : "Costing Sheet"}
            </h1>
            {isEditMode && (
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 uppercase tracking-wider">
                Editing #{editId}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {!(isEditMode && fromView) && (
              <Link
                href="/costing_sheet"
                className="group flex items-center gap-2 border border-slate-200 hover:border-slate-300 bg-[#1D293D] hover:bg-slate-700 text-slate-50 hover:text-slate-100 text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-sm"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                >
                  <path
                    fillRule="evenodd"
                    d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z"
                    clipRule="evenodd"
                  />
                </svg>
                Back To Dashboard
              </Link>
            )}
            {isEditMode && fromView && (
              <Link
                href={`/costing_sheet_view/${editId}`}
                className="group flex items-center gap-2 border border-slate-200 hover:border-slate-300 bg-[#1D293D] hover:bg-slate-700 text-slate-50 hover:text-slate-100 text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-sm"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                >
                  <path
                    fillRule="evenodd"
                    d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z"
                    clipRule="evenodd"
                  />
                </svg>
                Back to View
              </Link>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 text-white text-sm px-5 py-2 rounded-xl font-semibold transition-all shadow-sm"
            >
              {isSaving ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  {isEditMode ? "Updating…" : "Saving…"}
                </>
              ) : (
                <>
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="w-4 h-4"
                  >
                    <path d="M4 3a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h2v-5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v5h2a1 1 0 0 0 1-1V7.414a1 1 0 0 0-.293-.707l-3.414-3.414A1 1 0 0 0 13.586 3H13v3a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3H4Z" />
                    <path d="M9 3h2v2H9V3Zm0 9h2v4H9v-4Z" />
                  </svg>
                  {isEditMode ? "Update Entry" : "Save"}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Toast notification */}
        {toast && (
          <div
            className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium border ${
              toast.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <span>{toast.msg}</span>
            <button
              onClick={() => setToast(null)}
              className="shrink-0 text-lg leading-none opacity-50 hover:opacity-100 transition-opacity"
            >
              ✕
            </button>
          </div>
        )}

        {/* Parameters + Targets */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm px-5 py-3 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-1 h-4 rounded-full bg-blue-500" />
              <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Parameters
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  label: "Tax / Income Tax (%)",
                  val: params.taxRate * 100,
                  set: (v: number) =>
                    updateParam("taxRate", (isNaN(v) ? 0 : v) / 100),
                },
                {
                  label: "AIT (%)",
                  val: params.aitRate * 100,
                  set: (v: number) =>
                    updateParam("aitRate", (isNaN(v) ? 0 : v) / 100),
                },
                {
                  label: "VAT (%)",
                  val: params.vatRate * 100,
                  set: (v: number) =>
                    updateParam("vatRate", (isNaN(v) ? 0 : v) / 100),
                },
                {
                  label: "USD → TK",
                  val: params.usdToTk,
                  set: (v: number) => updateParam("usdToTk", isNaN(v) ? 0 : v),
                },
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
            {rateStatus && (
              <p className="text-[9px] text-slate-400 mt-1.5 text-right">
                {rateStatus}
              </p>
            )}
          </div>
        </div>

        {/* Row Cards */}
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

        {/* Actions */}
        <div className="flex items-center gap-3 pb-6">
          {!isEditMode && (
            <button
              onClick={addRow}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-sm px-5 py-2.5 rounded-xl font-semibold transition-all shadow-sm"
            >
              <span className="text-base leading-none font-bold">+</span>
              New Row
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 text-white text-sm px-5 py-2.5 rounded-xl font-semibold transition-all shadow-sm"
          >
            {isSaving
              ? isEditMode
                ? "Updating…"
                : "Saving…"
              : isEditMode
                ? "Update Entry"
                : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
