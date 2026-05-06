"use client";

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
    }
  );

  const totalNetMarginPct =
    totals.netSaleValue !== 0
      ? (totals.netMargin / totals.netSaleValue) * 100
      : 0;

  const topLineVariance = totals.saleValue - params.targetTopLine;
  const bottomLineVariance = totals.netMargin - params.targetBottomLine;

  const inputCls =
    "w-full bg-transparent border border-slate-600 rounded px-1 py-0.5 text-xs focus:outline-none focus:border-blue-400 focus:bg-slate-700";
  const numInputCls =
    "w-full bg-transparent border border-slate-600 rounded px-1 py-0.5 text-xs text-right focus:outline-none focus:border-blue-400 focus:bg-slate-700";
  const calcCls = "text-right text-xs text-slate-300 whitespace-nowrap";
  const thCls =
    "px-2 py-2 text-xs font-semibold text-slate-200 bg-slate-700 border border-slate-600 whitespace-nowrap text-center";

  return (
    <div className="min-h-screen bg-white text-slate-100 p-4">
      {/* Title */}
      <div className="text-left mb-4">
        <h1 className="text-2xl font-bold tracking-wide text-gray-800">
          Costing Sheet
        </h1>
      </div>

      {/* Parameters + Targets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Parameters */}
        <div className="bg-amber-50 border border-slate-600 rounded-lg p-4">
          <h2 className="text-sm font-semibold text-slate-800 mb-3 uppercase tracking-wide">
            Parameters
          </h2>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-700 mb-1">
                Tax / AIT (%)
              </label>
              <input
                type="number"
                step="0.01"
                className={numInputCls}
                value={params.taxRate * 100}
                onChange={(e) =>
                  updateParam("taxRate", Number(e.target.value) / 100)
                }
              />
            </div>
            <div>
              <label className="block text-xs text-slate-700 mb-1">
                VAT (%)
              </label>
              <input
                type="number"
                step="0.01"
                className={numInputCls}
                value={params.vatRate * 100}
                onChange={(e) =>
                  updateParam("vatRate", Number(e.target.value) / 100)
                }
              />
            </div>
            <div>
              <label className="block text-xs text-slate-700 mb-1">
                USD → TK
              </label>
              <input
                type="number"
                step="0.01"
                className={numInputCls}
                value={params.usdToTk}
                onChange={(e) =>
                  updateParam("usdToTk", Number(e.target.value))
                }
              />
            </div>
          </div>
        </div>

        {/* Targets */}
        <div className="bg-amber-50 border border-slate-600 rounded-lg p-4">
          <h2 className="text-sm font-semibold text-slate-800 mb-3 uppercase tracking-wide">
            Target
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-700 mb-1">
                Top Line (TK)
              </label>
              <input
                type="number"
                className={numInputCls}
                value={params.targetTopLine}
                onChange={(e) =>
                  updateParam("targetTopLine", Number(e.target.value))
                }
              />
            </div>
            <div>
              <label className="block text-xs text-slate-700 mb-1">
                Bottom Line (TK)
              </label>
              <input
                type="number"
                className={numInputCls}
                value={params.targetBottomLine}
                onChange={(e) =>
                  updateParam("targetBottomLine", Number(e.target.value))
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-600">
        <table className="min-w-max w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className={thCls}>Sl</th>
              <th className={thCls}>PO Ref NO</th>
              <th className={thCls}>PO Place Date</th>
              <th className={thCls}>OEM Ref No</th>
              <th className={thCls}>Disti</th>
              <th className={thCls}>Principle</th>
              <th className={thCls}>A/C Manager</th>
              <th className={thCls}>Type</th>
              <th className={thCls}>Product</th>
              <th className={thCls}>Invoice No</th>
              <th className={thCls}>Client Name</th>
              <th className={thCls}>Sale Value (TK)</th>
              <th className={thCls}>BOM</th>
              <th className={thCls}>Buy Value (US$)</th>
              <th className={`${thCls} bg-slate-600`}>Buy Value (TK)</th>
              <th className={`${thCls} bg-slate-600`}>VAT (TK)</th>
              <th className={`${thCls} bg-slate-600`}>AIT (TK)</th>
              <th className={`${thCls} bg-slate-600`}>Sale w/o VAT & AIT</th>
              <th className={`${thCls} bg-slate-600`}>AIT for Purchases</th>
              <th className={`${thCls} bg-blue-900`}>Net Sale Value</th>
              <th className={thCls}>Promo Commitment</th>
              <th className={thCls}>Promo Disti</th>
              <th className={thCls}>AMC / Service</th>
              <th className={thCls}>Installation</th>
              <th className={`${thCls} bg-slate-600`}>Net Cost</th>
              <th className={`${thCls} bg-green-900`}>Net Margin (TK)</th>
              <th className={`${thCls} bg-green-900`}>Net Margin %</th>
              <th className={thCls}>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const d = allDerived[idx];
              const tdCls =
                "border border-slate-700 px-1 py-0.5 bg-white";
              const calcTd =
                "border border-slate-700 px-2 py-0.5 bg-white";
              return (
                <tr key={row.id} className="hover:bg-white">
                  <td className={`${tdCls} text-center text-slate-400`}>
                    {idx + 1}
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.poRefNo}
                      onChange={(e) =>
                        updateRow(row.id, "poRefNo", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      type="date"
                      className={inputCls}
                      value={row.poPlaceDate}
                      onChange={(e) =>
                        updateRow(row.id, "poPlaceDate", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.oemRefNo}
                      onChange={(e) =>
                        updateRow(row.id, "oemRefNo", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.disti}
                      onChange={(e) =>
                        updateRow(row.id, "disti", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.principle}
                      onChange={(e) =>
                        updateRow(row.id, "principle", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.acManager}
                      onChange={(e) =>
                        updateRow(row.id, "acManager", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.type}
                      onChange={(e) =>
                        updateRow(row.id, "type", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.product}
                      onChange={(e) =>
                        updateRow(row.id, "product", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.invoiceNo}
                      onChange={(e) =>
                        updateRow(row.id, "invoiceNo", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.clientName}
                      onChange={(e) =>
                        updateRow(row.id, "clientName", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      type="number"
                      className={numInputCls}
                      value={row.saleValue || ""}
                      onChange={(e) =>
                        updateRow(row.id, "saleValue", Number(e.target.value))
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      className={inputCls}
                      value={row.bom}
                      onChange={(e) =>
                        updateRow(row.id, "bom", e.target.value)
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      type="number"
                      className={numInputCls}
                      value={row.buyValueUSD || ""}
                      onChange={(e) =>
                        updateRow(
                          row.id,
                          "buyValueUSD",
                          Number(e.target.value)
                        )
                      }
                    />
                  </td>
                  {/* Calculated */}
                  <td className={`${calcTd} ${calcCls} bg-white`}>
                    {fmt(d.buyValueTaka)}
                  </td>
                  <td className={`${calcTd} ${calcCls} bg-white`}>
                    {fmt(d.vatAmount)}
                  </td>
                  <td className={`${calcTd} ${calcCls} bg-white`}>
                    {fmt(d.aitAmount)}
                  </td>
                  <td className={`${calcTd} ${calcCls} bg-white`}>
                    {fmt(d.saleWithoutVatAit)}
                  </td>
                  <td className={`${calcTd} ${calcCls} bg-white`}>
                    {fmt(d.aitForPurchases)}
                  </td>
                  <td className={`${calcTd} ${calcCls} bg-white`}>
                    {fmt(d.netSaleValue)}
                  </td>
                  {/* Editable cost inputs */}
                  <td className={tdCls}>
                    <input
                      type="number"
                      className={numInputCls}
                      value={row.promoCommitment || ""}
                      onChange={(e) =>
                        updateRow(
                          row.id,
                          "promoCommitment",
                          Number(e.target.value)
                        )
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      type="number"
                      className={numInputCls}
                      value={row.promoDisti || ""}
                      onChange={(e) =>
                        updateRow(
                          row.id,
                          "promoDisti",
                          Number(e.target.value)
                        )
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      type="number"
                      className={numInputCls}
                      value={row.amcService || ""}
                      onChange={(e) =>
                        updateRow(
                          row.id,
                          "amcService",
                          Number(e.target.value)
                        )
                      }
                    />
                  </td>
                  <td className={tdCls}>
                    <input
                      type="number"
                      className={numInputCls}
                      value={row.installation || ""}
                      onChange={(e) =>
                        updateRow(
                          row.id,
                          "installation",
                          Number(e.target.value)
                        )
                      }
                    />
                  </td>
                  {/* Calculated */}
                  <td className={`${calcTd} ${calcCls} bg-white`}>
                    {fmt(d.netCost)}
                  </td>
                  <td
                    className={`${calcTd} ${calcCls} bg-green-950 ${
                      d.netMargin < 0 ? "text-red-400" : "text-green-300"
                    }`}
                  >
                    {fmt(d.netMargin)}
                  </td>
                  <td
                    className={`${calcTd} ${calcCls} bg-green-950 ${
                      d.netMarginPct < 0 ? "text-red-400" : "text-green-300"
                    }`}
                  >
                    {fmt(d.netMarginPct)}%
                  </td>
                  <td className={`${tdCls} text-center`}>
                    <button
                      onClick={() => deleteRow(row.id)}
                      disabled={rows.length === 1}
                      className="text-red-400 hover:text-red-300 disabled:opacity-30 disabled:cursor-not-allowed px-1"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Totals */}
          <tfoot>
            <tr className="bg-white font-semibold">
              <td
                colSpan={11}
                className="border border-slate-600 px-2 py-1 text-xs text-right text-slate-300"
              >
                TOTAL
              </td>
              <td className="border border-slate-600 px-2 py-1 text-xs text-right text-white">
                {fmt(totals.saleValue)}
              </td>
              <td className="border border-slate-600" />
              <td className="border border-slate-600" />
              <td className="border border-slate-600 px-2 py-1 text-xs text-right">
                {fmt(totals.buyValueTaka)}
              </td>
              <td className="border border-slate-600 px-2 py-1 text-xs text-right">
                {fmt(totals.vatAmount)}
              </td>
              <td className="border border-slate-600 px-2 py-1 text-xs text-right">
                {fmt(totals.aitAmount)}
              </td>
              <td className="border border-slate-600 px-2 py-1 text-xs text-right">
                {fmt(totals.saleWithoutVatAit)}
              </td>
              <td className="border border-slate-600 px-2 py-1 text-xs text-right">
                {fmt(totals.aitForPurchases)}
              </td>
              <td className="border border-slate-600 px-2 py-1 text-xs text-right text-blue-300">
                {fmt(totals.netSaleValue)}
              </td>
              <td className="border border-slate-600" />
              <td className="border border-slate-600" />
              <td className="border border-slate-600" />
              <td className="border border-slate-600" />
              <td className="border border-slate-600 px-2 py-1 text-xs text-right">
                {fmt(totals.netCost)}
              </td>
              <td
                className={`border border-slate-600 px-2 py-1 text-xs text-right ${
                  totals.netMargin < 0 ? "text-red-400" : "text-green-300"
                }`}
              >
                {fmt(totals.netMargin)}
              </td>
              <td
                className={`border border-slate-600 px-2 py-1 text-xs text-right ${
                  totalNetMarginPct < 0 ? "text-red-400" : "text-green-300"
                }`}
              >
                {fmt(totalNetMarginPct)}%
              </td>
              <td className="border border-slate-600" />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Add Row */}
      <div className="mt-3 flex justify-start">
        <button
          onClick={addRow}
          className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-1.5 rounded font-medium transition-colors"
        >
          + Add Row
        </button>
      </div>

      {/* Summary: Top Line / Bottom Line */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-600 rounded-lg p-4">
          <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
            Top Line (Revenue)
          </h3>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-400">Actual</span>
            <span className="text-white font-medium">
              {fmt(totals.saleValue)} TK
            </span>
          </div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-400">Target</span>
            <span className="text-slate-300">
              {fmt(params.targetTopLine)} TK
            </span>
          </div>
          <div className="border-t border-slate-600 mt-2 pt-2 flex justify-between text-sm">
            <span className="text-slate-400">Variance</span>
            <span
              className={
                topLineVariance >= 0 ? "text-green-400" : "text-red-400"
              }
            >
              {topLineVariance >= 0 ? "+" : ""}
              {fmt(topLineVariance)} TK
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-600 rounded-lg p-4">
          <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
            Bottom Line (Net Margin)
          </h3>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-400">Actual</span>
            <span
              className={`font-medium ${
                totals.netMargin < 0 ? "text-red-400" : "text-green-400"
              }`}
            >
              {fmt(totals.netMargin)} TK
            </span>
          </div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-400">Target</span>
            <span className="text-slate-300">
              {fmt(params.targetBottomLine)} TK
            </span>
          </div>
          <div className="border-t border-slate-600 mt-2 pt-2 flex justify-between text-sm">
            <span className="text-slate-400">Variance</span>
            <span
              className={
                bottomLineVariance >= 0 ? "text-green-400" : "text-red-400"
              }
            >
              {bottomLineVariance >= 0 ? "+" : ""}
              {fmt(bottomLineVariance)} TK
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
