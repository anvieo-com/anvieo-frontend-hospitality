import { cookieHelper } from "./cookieHelper";

const API_BASE = "/api/proxy/finance";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return cookieHelper.get("auth_token") || localStorage.getItem("access_token");
}

export function getStoredTenantId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("active_tenant_id");
}

export function getStoredBranchId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("active_branch_id");
}

export function setSession(token: string, tenantId?: string, branchId?: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("access_token", token);
  if (tenantId) localStorage.setItem("active_tenant_id", tenantId);
  if (branchId) localStorage.setItem("active_branch_id", branchId);
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("access_token");
  localStorage.removeItem("active_tenant_id");
  localStorage.removeItem("active_branch_id");
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const tenantId = getStoredTenantId();
  const branchId = getStoredBranchId();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (tenantId) {
    headers["X-Tenant-Id"] = tenantId;
  }
  if (branchId) {
    headers["X-Branch-Id"] = branchId;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMessage = `Error ${res.status}: ${res.statusText}`;
    try {
      const errorData = await res.json();
      if (errorData.detail) {
        errMessage = typeof errorData.detail === "string" ? errorData.detail
          : Array.isArray(errorData.detail) ? errorData.detail.map((item: { msg?: string }) => item.msg ?? "").filter(Boolean).join(" ")
          : JSON.stringify(errorData.detail);
      }
    } catch (_) { }
    throw new Error(errMessage);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return res.json();
}

export interface BranchIncome {
  branch_id: string | null;
  name: string;
  revenue: string;
  cogs: string;
  operating_expenses: string;
  other: string;
  net_income: string;
}

export interface IncomeByBranch { items: BranchIncome[]; net_income: string }

function toQuery(values: Record<string, string | number>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value !== "") params.set(key, String(value));
  return params.size ? `?${params}` : "";
}

export interface ConsolidationInvitation {
  id: string; group_name: string; parent_name: string; ownership_percentage: string;
  status: "pending" | "accepted" | "declined" | "revoked"; created_at: string;
}

export interface Elimination {
  id: string; elimination_date: string; description: string;
  debit_account_code: string; credit_account_code: string; amount: string;
}

export interface SourcePosting {
  id: string; label: string; source_number: string; source_date: string; partner_name: string | null; memo: string;
  amount: number; status: "pending" | "posted" | "void"; error: string | null; voucher_number: string | null;
}

export interface SourcePostings {
  summary: { source_type: string; label: string; status: SourcePosting["status"]; count: number; amount: number }[];
  items: SourcePosting[];
}

export interface StockReconciliationRow {
  key: string; label: string; account_code: string; account_name: string;
  stock_value: number; ledger_value: number; pending_value: number; difference: number;
}

export interface Currency { code: string; name: string; rate: number | null; rate_date: string | null }
export interface CurrencyRate { id: string; rate_date: string; rate: number; source: string }

export interface ForexPosition {
  account_id: string; account_code: string; account_name: string; currency: string;
  foreign_balance: number; book_value: number; rate: number | null; rate_date: string | null;
  revalued: number | null; difference: number | null; needs_opening: boolean; problem: string | null;
}

export interface IncomeTaxSummary {
  payment_due_date: string; report_due_date: string;
  items: { tax_type: string; label: string; kap: string | null; account_code: string; accrued: number; paid: number; outstanding: number }[];
  payments: { id: string; tax_type: string; label: string; payment_date: string; amount: number; billing_code: string | null; ntpn: string | null; voucher_number: string | null }[];
}

export interface Withholding {
  id: string; direction: "OUT" | "IN"; label: string; withholding_date: string; partner_name: string | null;
  document_number: string | null; base_amount: number; rate: number; tax_amount: number;
  certificate_number: string | null; voucher_number: string | null;
}

export interface CorporateTaxInputs {
  regime: "general" | "final"; use_article_31e: boolean;
  positive_corrections: { label: string; amount: string }[];
  negative_corrections: { label: string; amount: string }[];
  loss_carryforward: string;
}

export interface CorporateTax {
  tax_year: number; start_date: string; end_date: string; status: "draft" | "posted"; inputs: CorporateTaxInputs;
  turnover: number; commercial_income_before_tax: number; positive_total: number; negative_total: number;
  fiscal_income: number; loss_used: number; taxable_income: number; article_31e_applies: boolean;
  discounted_base: number; regular_base: number; tax: number; rate: number;
  credit_withheld: number; credit_installments: number; tax_due: number; installment_next_year: number;
}

export interface UnbilledReceipt {
  id: string; source_type: string; source_number: string; source_date: string; partner_name: string | null; amount: number;
}

export interface FinanceOrderSummary {
  id: string;
  number: string;
  order_date: string;
  partner_id: string;
  partner_name: string;
  total_amount: string;
  status: string;
  notes: string | null;
  items: FinanceDocumentItem[];
}

export interface FinanceDocumentItem {
  product_id: string;
  sku: string;
  product_name: string;
  qty: string;
  unit_price: string;
  returnable_qty: string | null;
}

export interface FinanceDocument {
  id: string;
  number: string;
  date: string;
  due_date: string | null;
  partner_id: string;
  partner_name: string;
  warehouse_id: string | null;
  source_id: string | null;
  source_number: string | null;
  tax_amount: string;
  total_amount: string;
  remaining_amount: string | null;
  status: string;
  notes: string | null;
  items: FinanceDocumentItem[];
}

export type FinanceDocumentPath =
  | '/purchases/receipts' | '/purchases/invoices' | '/purchases/payments' | '/purchases/returns'
  | '/sales/deliveries' | '/sales/invoices' | '/sales/receipts' | '/sales/returns';

export const api = {
  // Auth & Session
  register: (data: any) => request<any>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: any) => request<any>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  getMe: () => request<any>("/auth/me"),

  // Multi-Company & Tenant Setup
  listCompanies: () => request<any[]>("/companies/my-companies"),
  getCurrentCompany: () => request<any>("/companies/current"),
  onboardBasic: (data: any) => request<any>("/companies/onboard", { method: "POST", body: JSON.stringify(data) }),
  onboardAdvanced: (data: any) => request<any>("/companies/onboard/advanced", { method: "POST", body: JSON.stringify(data) }),
  switchCompany: (tenantId: string) => request<any>("/companies/switch", { method: "POST", body: JSON.stringify({ tenant_id: tenantId }) }),
  getOnboardingStatus: () => request<any>("/companies/onboarding-status"),

  // Chart of Accounts (COA)
  getCoaTree: () => request<any[]>("/accounts/tree"),
  listAccounts: () => request<any[]>("/accounts"),
  createAccount: (data: any) => request<any>("/accounts", { method: "POST", body: JSON.stringify(data) }),
  updateAccount: (id: string, data: any) => request<any>(`/accounts/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteAccount: (id: string) => request<void>(`/accounts/${id}`, { method: "DELETE" }),
  getLinkedAccounts: () => request<any[]>("/accounts/linked/all"),
  updateLinkedAccounts: (mappings: any[]) => request<any>("/accounts/linked/all", { method: "PUT", body: JSON.stringify({ mappings }) }),

  // General Journal & Ledger
  listJournals: async (startDate?: string, endDate?: string) => {
    let url = "/journals";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    const journals = await request<any[]>(url);
    return journals.map(entry => {
      const lines: { debit: string | number; credit: string | number }[] = entry.lines ?? [];
      return {
        ...entry,
        description: entry.memo ?? entry.description ?? "",
        total_debit: entry.total_debit ?? lines.reduce((total, line) => total + Number(line.debit), 0),
        total_credit: entry.total_credit ?? lines.reduce((total, line) => total + Number(line.credit), 0),
      };
    });
  },
  getJournalById: (id: string) => request<any>(`/journals/${id}`),
  createJournal: (data: any) => request<any>("/journals", { method: "POST", body: JSON.stringify(data) }),
  createManualJournal: (data: any) => request<any>("/journals/manual", { method: "POST", body: JSON.stringify(data) }),
  reverseJournal: (id: string, data?: { reversal_date?: string; memo?: string }) =>
    request<any>(`/journals/${id}/reverse`, { method: "POST", body: JSON.stringify(data || {}) }),

  // Cash & Bank
  getCashBankAccounts: () => request<any[]>("/cash-bank/accounts"),
  listCashBankAccounts: () => request<any[]>("/cash-bank/accounts"),
  createCashDeposit: (data: any) => request<any>("/cash-bank/deposit", { method: "POST", body: JSON.stringify(data) }),
  createCashPayment: (data: any) => request<any>("/cash-bank/payment", { method: "POST", body: JSON.stringify(data) }),
  createCashTransfer: (data: any) => request<any>("/cash-bank/transfer", { method: "POST", body: JSON.stringify(data) }),
  reconcileBank: (data: any) => request<any>("/cash-bank/reconciliation", { method: "POST", body: JSON.stringify(data) }),

  // Financial Reports
  getTrialBalance: (asOfDate?: string, startDate?: string) => {
    const params = new URLSearchParams();
    if (asOfDate) params.set("as_of_date", asOfDate);
    if (startDate) params.set("start_date", startDate);
    const url = `/reports/trial-balance?${params}`;
    return request<any>(url);
  },
  getBalanceSheet: (asOfDate?: string) => {
    const url = asOfDate ? `/reports/balance-sheet?as_of_date=${asOfDate}` : "/reports/balance-sheet";
    return request<any>(url);
  },
  getIncomeStatement: (startDate?: string, endDate?: string, branch?: string) => {
    let url = "/reports/income-statement";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (branch) params.append("branch", branch);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },

  getIncomeByBranch: (startDate: string, endDate: string) =>
    request<IncomeByBranch>(`/reports/income-statement/branches${toQuery({ start_date: startDate, end_date: endDate })}`),

  // Partners (Customers & Vendors)
  listPartners: (type?: string) => {
    const url = type ? `/partners?partner_type=${type}` : "/partners";
    return request<any[]>(url);
  },
  createPartner: (data: any) => request<any>("/partners", { method: "POST", body: JSON.stringify(data) }),

  // Inventory & Warehouses
  listProducts: () => request<any[]>("/inventory/items"),
  createProduct: (data: any) => request<any>("/inventory/items", { method: "POST", body: JSON.stringify(data) }),
  listWarehouses: () => request<any[]>("/inventory/warehouses"),
  createWarehouse: (data: any) => request<any>("/inventory/warehouses", { method: "POST", body: JSON.stringify(data) }),
  getStockCard: (itemId: string, warehouseId?: string) => {
    const url = warehouseId ? `/inventory/stock-card/${itemId}?warehouse_id=${warehouseId}` : `/inventory/stock-card/${itemId}`;
    return request<any[]>(url);
  },
  createStockTransfer: (data: any) => request<any>("/inventory/transfers", { method: "POST", body: JSON.stringify(data) }),
  createStockAdjustment: (data: any) => request<any>("/inventory/adjustments", { method: "POST", body: JSON.stringify(data) }),

  // Dokumen pembelian dan penjualan
  listDocuments: (path: FinanceDocumentPath, options: { open_only?: boolean; partner_id?: string } = {}) => {
    const params = new URLSearchParams({ limit: "1000" });
    if (options.open_only) params.set("open_only", "true");
    if (options.partner_id) params.set("partner_id", options.partner_id);
    return request<FinanceDocument[]>(`${path}?${params}`);
  },
  createDocument: (path: FinanceDocumentPath, data: Record<string, unknown>) =>
    request<Record<string, string>>(path, { method: "POST", body: JSON.stringify(data) }),

  // Purchasing & AP
  listPurchaseOrders: () => request<FinanceOrderSummary[]>("/purchases/orders"),
  approvePurchaseOrder: (id: string) => request<{ status: string }>(`/purchases/orders/${id}/approve`, { method: "POST" }),
  createPurchaseOrder: (data: any) => request<any>("/purchases/orders", { method: "POST", body: JSON.stringify(data) }),
  getAgingAP: () => request<any[]>("/purchases/aging-ap"),

  // Sales & AR
  listSalesOrders: () => request<FinanceOrderSummary[]>("/sales/orders"),
  createSalesOrder: (data: any) => request<any>("/sales/orders", { method: "POST", body: JSON.stringify(data) }),
  getAgingAR: () => request<any[]>("/sales/aging-ar"),

  // Retail POS
  createTransferOrder: (data: any) => request<any>("/pos/transfer-orders", { method: "POST", body: JSON.stringify(data) }),
  issueOutSlip: (data: any) => request<any>("/pos/out-slips", { method: "POST", body: JSON.stringify(data) }),
  confirmInSlip: (data: any) => request<any>("/pos/in-slips", { method: "POST", body: JSON.stringify(data) }),
  createMarkdown: (data: any) => request<any>("/pos/markdowns", { method: "POST", body: JSON.stringify(data) }),
  posCheckout: (data: any) => request<any>("/pos/checkout", { method: "POST", body: JSON.stringify(data) }),

  // Fixed Assets
  listAssets: () => request<any[]>("/assets"),
  createAsset: (data: any) => request<any>("/assets", { method: "POST", body: JSON.stringify(data) }),
  getAssetSchedule: (id: string) => request<any[]>(`/assets/${id}/schedule`),
  depreciateAllAssets: (deprecDate?: string) => {
    const url = deprecDate ? `/assets/depreciate-all?deprec_date=${deprecDate}` : "/assets/depreciate-all";
    return request<any>(url, { method: "POST" });
  },
  disposeAsset: (id: string, data: any) => request<any>(`/assets/${id}/dispose`, { method: "POST", body: JSON.stringify(data) }),

  // Period Closing & Locking
  listPeriods: () => request<any[]>("/period/periods"),
  listFiscalYears: () => request<any[]>("/period/years"),
  closeMonth: (data: any) => request<any>("/period/close-month", { method: "POST", body: JSON.stringify(data) }),
  closeYear: (data: any) => request<any>("/period/close-year", { method: "POST", body: JSON.stringify(data) }),
  reopenYear: (data: { fiscal_year_id: string; reason: string }) => request<any>("/period/reopen-year", { method: "POST", body: JSON.stringify(data) }),
  unlockPeriod: (data: any) => request<any>("/period/unlock", { method: "POST", body: JSON.stringify(data) }),

  // Extended Reports
  getCashFlow: (startDate?: string, endDate?: string) => {
    let url = "/reports/cash-flow";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },
  getEquityStatement: (asOfDate?: string) => {
    const url = asOfDate ? `/reports/equity-statement?as_of_date=${asOfDate}` : "/reports/equity-statement";
    return request<any>(url);
  },
  getEFakturExport: (startDate?: string, endDate?: string) => {
    let url = "/reports/tax/efaktur-export";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },

  // Cost Centers & Job Costing
  listDepartments: () => request<any[]>("/departments"),
  createDepartment: (data: any) => request<any>("/departments", { method: "POST", body: JSON.stringify(data) }),
  listProjects: () => request<any[]>("/projects"),
  createProject: (data: any) => request<any>("/projects", { method: "POST", body: JSON.stringify(data) }),
  getDepartmentalIncomeStatement: (startDate?: string, endDate?: string) => {
    let url = "/reports/departmental-income-statement";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },
  getProjectProfitability: (projectId: string) => request<any>(`/reports/project-profitability/${projectId}`),

  // Analytics & Health Meter
  getFinancialHealth: () => request<any>("/analytics/financial-health"),
  getBEPStatus: (startDate?: string, endDate?: string) => {
    let url = "/analytics/bep-status";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },
  getCashForecast30d: () => request<any>("/analytics/cash-forecast-30d"),

  // Corporate Consolidation
  createHoldingGroup: (data: any) => request<any>("/consolidation/groups", { method: "POST", body: JSON.stringify(data) }),
  listHoldingGroups: () => request<any[]>("/consolidation/groups"),
  addHoldingMember: (groupId: string, data: any) => request<any>(`/consolidation/groups/${groupId}/members`, { method: "POST", body: JSON.stringify(data) }),
  getConsolidatedBalanceSheet: (groupId: string, asOfDate?: string) => {
    const params = new URLSearchParams({ group_id: groupId });
    if (asOfDate) params.set("as_of_date", asOfDate);
    const url = `/consolidation/reports/balance-sheet?${params}`;
    return request<any>(url);
  },
  getConsolidatedIncomeStatement: (groupId: string, startDate?: string, endDate?: string) => {
    let url = "/consolidation/reports/income-statement";
    const params = new URLSearchParams({ group_id: groupId });
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },

  removeHoldingMember: (groupId: string, tenantId: string) => request<void>(`/consolidation/groups/${groupId}/members/${tenantId}`, { method: "DELETE" }),
  listConsolidationInvitations: () => request<ConsolidationInvitation[]>("/consolidation/invitations"),
  decideConsolidationInvitation: (id: string, decision: "accept" | "decline" | "revoke") =>
    request<unknown>(`/consolidation/invitations/${id}/${decision}`, { method: "POST" }),
  listEliminations: (groupId: string) => request<Elimination[]>(`/consolidation/groups/${groupId}/eliminations`),
  createElimination: (groupId: string, data: Omit<Elimination, "id">) =>
    request<unknown>(`/consolidation/groups/${groupId}/eliminations`, { method: "POST", body: JSON.stringify(data) }),
  deleteElimination: (groupId: string, id: string) =>
    request<void>(`/consolidation/groups/${groupId}/eliminations/${id}`, { method: "DELETE" }),

  // Jurnal dari modul operasional
  listSourcePostings: (query: Record<string, string>) => request<SourcePostings>(`/source-postings${toQuery(query)}`),
  retrySourcePostings: (id?: string, postingDate?: string) => request<{ posted: number; failed: { source_number: string; error: string }[] }>(
    `/source-postings/${id ? `${id}/` : ""}retry`, { method: "POST", body: JSON.stringify({ posting_date: postingDate || null }) }),
  getStockReconciliation: () => request<StockReconciliationRow[]>("/source-postings/stock-reconciliation"),
  postStockOpening: (openingDate: string) =>
    request<unknown>("/source-postings/stock-reconciliation/opening", { method: "POST", body: JSON.stringify({ opening_date: openingDate }) }),

  // Kurs & revaluasi valas
  listCurrencies: () => request<Currency[]>("/currencies"),
  listCurrencyRates: (code: string) => request<CurrencyRate[]>(`/currencies/rates${toQuery({ code })}`),
  saveCurrencyRate: (data: { code: string; name?: string; rate_date: string; rate: string }) =>
    request<unknown>("/currencies/rates", { method: "POST", body: JSON.stringify(data) }),
  previewRevaluation: (asOfDate: string) => request<ForexPosition[]>(`/currencies/revaluation${toQuery({ as_of_date: asOfDate })}`),
  postRevaluation: (asOfDate: string) => request<{ gain: string; loss: string; voucher_number: string | null }>(
    "/currencies/revaluation", { method: "POST", body: JSON.stringify({ as_of_date: asOfDate }) }),
  setForeignOpening: (accountId: string, amount: string) =>
    request<unknown>("/currencies/opening-balance", { method: "POST", body: JSON.stringify({ account_id: accountId, amount }) }),

  // Pajak penghasilan
  getIncomeTaxSummary: (month: number, year: number) => request<IncomeTaxSummary>(`/taxes/income/summary${toQuery({ month, year })}`),
  listWithholdings: (month: number, year: number) => request<Withholding[]>(`/taxes/income/withholdings${toQuery({ month, year })}`),
  downloadWithholdings: async (month: number, year: number) => {
    const res = await fetch(`${API_BASE}/taxes/income/withholdings${toQuery({ month, year, format: "csv" })}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    });
    if (!res.ok) throw new Error("Daftar bukti potong gagal diunduh.");
    return res.blob();
  },
  createWithholding: (data: Record<string, unknown>) => request<unknown>("/taxes/income/withholdings", { method: "POST", body: JSON.stringify(data) }),
  setWithholdingCertificate: (id: string, certificateNumber: string) =>
    request<unknown>(`/taxes/income/withholdings/${id}`, { method: "PATCH", body: JSON.stringify({ certificate_number: certificateNumber }) }),
  payIncomeTax: (data: Record<string, unknown>) =>
    request<{ voucher_number: string }>("/taxes/income/payments", { method: "POST", body: JSON.stringify(data) }),
  cancelIncomeTaxPayment: (id: string) => request<unknown>(`/taxes/income/payments/${id}`, { method: "DELETE" }),
  accrueFinalTax: (data: Record<string, unknown>) =>
    request<{ turnover: string; tax_amount: string; posted: string }>("/taxes/income/final-accrual", { method: "POST", body: JSON.stringify(data) }),
  getCorporateTax: (year: number) => request<CorporateTax>(`/taxes/income/annual/${year}`),
  saveCorporateTax: (year: number, data: CorporateTaxInputs) =>
    request<CorporateTax>(`/taxes/income/annual/${year}`, { method: "PUT", body: JSON.stringify(data) }),
  decideCorporateTax: (year: number, action: "post" | "cancel") =>
    request<unknown>(`/taxes/income/annual/${year}/${action}`, { method: "POST" }),

  // Faktur pemasok untuk barang yang diterima di modul Inventory
  listUnbilledInventory: () => request<UnbilledReceipt[]>("/purchases/unbilled-inventory"),
  createInventoryInvoice: (data: Record<string, unknown>) =>
    request<{ invoice_number: string }>("/purchases/invoices/from-inventory", { method: "POST", body: JSON.stringify(data) }),

  // Cryptographic Audit Log
  verifyCryptoChain: () => request<any>("/audit/verify-chain"),
  listAuditLogs: (skip?: number, limit?: number) => {
    let url = "/audit/logs";
    const params = new URLSearchParams();
    if (skip) params.append("skip", skip.toString());
    if (limit) params.append("limit", limit.toString());
    if (params.toString()) url += `?${params.toString()}`;
    return request<any[]>(url);
  },

  // AI Copilot
  queryCopilot: (query: string) => request<any>("/copilot/query", { method: "POST", body: JSON.stringify({ query }) }),
  parseInvoiceOcr: (data: any) => request<any>("/copilot/parse-invoice", { method: "POST", body: JSON.stringify(data) }),
  autoReconcileBank: (data: any) => request<any>("/copilot/auto-reconcile", { method: "POST", body: JSON.stringify(data) }),
  generateDailySummary: (summary_date?: string) => request<any>("/copilot/daily-summary", { method: "POST", body: JSON.stringify({ summary_date }) }),
  sendWhatsAppSummary: (phone?: string, custom_message?: string) => request<any>("/copilot/send-whatsapp-summary", { method: "POST", body: JSON.stringify({ phone, custom_message }) }),

  // Down Payments
  listDownPayments: (dpType?: string) => {
    const url = dpType && dpType !== "ALL" ? `/down-payments?dp_type=${dpType}` : "/down-payments";
    return request<any[]>(url);
  },
  createDownPayment: (data: any) => request<any>("/down-payments", { method: "POST", body: JSON.stringify(data) }),
  applyDownPayment: (id: string, data: any) => request<any>(`/down-payments/${id}/apply`, { method: "POST", body: JSON.stringify(data) }),

  // Manufacturing & BOM
  listBOMs: () => request<any[]>("/manufacturing/boms"),
  createBOM: (data: any) => request<any>("/manufacturing/boms", { method: "POST", body: JSON.stringify(data) }),
  buildAssembly: (data: any) => request<any>("/manufacturing/assemblies", { method: "POST", body: JSON.stringify(data) }),

  // Budgets & Variance
  getBudgetVariance: (fiscalYear: number, month?: number | "") => {
    const monthQuery = month ? `&month=${month}` : "";
    return request<any>(`/budgets/variance?fiscal_year=${fiscalYear}${monthQuery}`);
  },

  // Recurring Journals
  listRecurringJournals: () => request<any[]>("/recurring-journals"),
  processRecurringJournals: (asOfDate?: string) =>
    request<any>(`/recurring-journals/process${asOfDate ? `?as_of_date=${asOfDate}` : ""}`, { method: "POST" }),

  // Taxes & CoreTax
  getFakturKeluaran: (month: number, year: number, format = "json") =>
    request<any>(`/taxes/coretax/faktur-keluaran?month=${month}&year=${year}&format=${format}`),
  getSptMasaPpn: (month: number, year: number) =>
    request<any>(`/taxes/spt-masa-ppn-1111?month=${month}&year=${year}`),

  // Integrations & Webhooks
  listApiKeys: () => request<any[]>("/integrations/api-keys"),
  createApiKey: (data: any) => request<any>("/integrations/api-keys", { method: "POST", body: JSON.stringify(data) }),
  listWebhooks: () => request<any[]>("/integrations/webhooks"),
  createWebhook: (data: any) => request<any>("/integrations/webhooks", { method: "POST", body: JSON.stringify(data) }),
  listAttachments: () => request<any[]>("/attachments"),
};
