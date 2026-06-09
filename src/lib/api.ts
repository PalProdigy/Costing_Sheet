const backendUrl = "http://localhost:8080";

export interface BomItem {
  sl: number;
  description: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
}

export interface EntryPayload {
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
  taxRate: number;
  aitRate: number;
  vatRate: number;
  usdToTk: number;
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

export async function apiGetEntries(): Promise<EntryPayload[]> {
  const res = await fetch(`${backendUrl}/entries`);
  if (!res.ok) throw new Error(`GET /entries failed: ${res.status}`);
  return res.json() as Promise<EntryPayload[]>;
}
export async function apiGetSingleEntries(id:number): Promise<EntryPayload[]> {
  const res = await fetch(`${backendUrl}/entries/${id}`);
  if (!res.ok) throw new Error(`GET /entries failed: ${res.status}`);
  return res.json() as Promise<EntryPayload[]>;
}

export async function apiSaveEntry(entry: EntryPayload): Promise<EntryPayload> {
  console.log("Saving entry to backend", entry);
  const res = await fetch(`${backendUrl}/entries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`POST /entries failed: ${res.status} - ${text}`);
  }
  return res.json() as Promise<EntryPayload>;
}
export async function apiUpdateEntry(entry: EntryPayload, id:number): Promise<EntryPayload> {
  const res = await fetch(`${backendUrl}/entries/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PUT /entries failed: ${res.status} - ${text}`);
  }
  return res.json() as Promise<EntryPayload>;
}

export async function apiDeleteEntry(id: number): Promise<void> {
  const res = await fetch(`${backendUrl}/entries/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`DELETE /entries/${id} failed: ${res.status}`);
}

export interface ParamsPayload {
  taxRate: number;
  aitRate: number;
  vatRate: number;
  usdToTk: number;
}

export async function apiGetParams(): Promise<ParamsPayload> {
  const res = await fetch(`${backendUrl}/parameters`);
  if (!res.ok) throw new Error(`GET /parameters failed: ${res.status}`);
  return res.json() as Promise<ParamsPayload>;
}

export async function apiSaveParams(params: ParamsPayload): Promise<ParamsPayload> {
  console.log("Saving params to backend", params);
  const res = await fetch(`${backendUrl}/parameters`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PUT /parameters failed: ${res.status} - ${text}`);
  }
  return res.json() as Promise<ParamsPayload>;
}
