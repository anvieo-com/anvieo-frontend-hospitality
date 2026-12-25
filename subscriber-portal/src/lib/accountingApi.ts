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
        errMessage = typeof errorData.detail === "string" ? errorData.detail : JSON.stringify(errorData.detail);
      }
    } catch (_) { }
    throw new Error(errMessage);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return res.json();
}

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
  listJournals: (startDate?: string, endDate?: string) => {
    let url = "/journals";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any[]>(url);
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
  getTrialBalance: (asOfDate?: string) => {
    const url = asOfDate ? `/reports/trial-balance?as_of_date=${asOfDate}` : "/reports/trial-balance";
    return request<any>(url);
  },
  getBalanceSheet: (asOfDate?: string) => {
    const url = asOfDate ? `/reports/balance-sheet?as_of_date=${asOfDate}` : "/reports/balance-sheet";
    return request<any>(url);
  },
  getIncomeStatement: (startDate?: string, endDate?: string) => {
    let url = "/reports/income-statement";
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },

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
    const url = warehouseId ? `/inventory/items/${itemId}/stock-card?warehouse_id=${warehouseId}` : `/inventory/items/${itemId}/stock-card`;
    return request<any[]>(url);
  },
  createStockTransfer: (data: any) => request<any>("/inventory/transfers", { method: "POST", body: JSON.stringify(data) }),
  createStockAdjustment: (data: any) => request<any>("/inventory/adjustments", { method: "POST", body: JSON.stringify(data) }),

  // Purchasing & AP
  createPurchaseOrder: (data: any) => request<any>("/purchases/orders", { method: "POST", body: JSON.stringify(data) }),
  createPurchaseReceipt: (data: any) => request<any>("/purchases/receipts", { method: "POST", body: JSON.stringify(data) }),
  createPurchaseInvoice: (data: any) => request<any>("/purchases/invoices", { method: "POST", body: JSON.stringify(data) }),
  createPurchasePayment: (data: any) => request<any>("/purchases/payments", { method: "POST", body: JSON.stringify(data) }),
  createPurchaseReturn: (data: any) => request<any>("/purchases/returns", { method: "POST", body: JSON.stringify(data) }),
  getAgingAP: () => request<any[]>("/purchases/aging-ap"),

  // Sales & AR
  createSalesOrder: (data: any) => request<any>("/sales/orders", { method: "POST", body: JSON.stringify(data) }),
  createDeliveryOrder: (data: any) => request<any>("/sales/deliveries", { method: "POST", body: JSON.stringify(data) }),
  createSalesInvoice: (data: any) => request<any>("/sales/invoices", { method: "POST", body: JSON.stringify(data) }),
  createSalesReceipt: (data: any) => request<any>("/sales/receipts", { method: "POST", body: JSON.stringify(data) }),
  createSalesReturn: (data: any) => request<any>("/sales/returns", { method: "POST", body: JSON.stringify(data) }),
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
    const url = deprecDate ? `/assets/depreciate-all?depreciation_date=${deprecDate}` : "/assets/depreciate-all";
    return request<any>(url, { method: "POST" });
  },
  disposeAsset: (id: string, data: any) => request<any>(`/assets/${id}/dispose`, { method: "POST", body: JSON.stringify(data) }),

  // Period Closing & Locking
  listPeriods: () => request<any[]>("/period/periods"),
  listFiscalYears: () => request<any[]>("/period/years"),
  closeMonth: (data: any) => request<any>("/period/close-month", { method: "POST", body: JSON.stringify(data) }),
  closeYear: (data: any) => request<any>("/period/close-year", { method: "POST", body: JSON.stringify(data) }),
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
    let url = "/reports/efaktur-export";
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
    const url = asOfDate ? `/consolidation/groups/${groupId}/reports/balance-sheet?as_of_date=${asOfDate}` : `/consolidation/groups/${groupId}/reports/balance-sheet`;
    return request<any>(url);
  },
  getConsolidatedIncomeStatement: (groupId: string, startDate?: string, endDate?: string) => {
    let url = `/consolidation/groups/${groupId}/reports/income-statement`;
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return request<any>(url);
  },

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
  buildAssembly: (bomId: string, data: any) => request<any>(`/manufacturing/boms/${bomId}/assemble`, { method: "POST", body: JSON.stringify(data) }),

  // Budgets & Variance
  getBudgetVariance: (fiscalYear: number, month?: number | "") => {
    const monthQuery = month ? `&month=${month}` : "";
    return request<any>(`/budgets/variance?fiscal_year=${fiscalYear}${monthQuery}`);
  },

  // Payroll & PPh 21
  listPayrollEmployees: () => request<any[]>("/payroll/employees"),
  createPayrollEmployee: (data: any) => request<any>("/payroll/employees", { method: "POST", body: JSON.stringify(data) }),
  runPayroll: (data: any) => request<any>("/payroll/runs", { method: "POST", body: JSON.stringify(data) }),
  postPayrollJournal: (runId: string) => request<any>(`/payroll/runs/${runId}/post`, { method: "POST" }),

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
