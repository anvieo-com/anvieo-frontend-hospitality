'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2, RefreshCw, Plus, Edit2, Trash2, CheckCircle,
  AlertCircle, AlertTriangle, X, Search, FileText, Check,
  CreditCard, DollarSign, ArrowRightLeft, Printer, Users,
  Phone, Mail, MapPin, Receipt, ShieldAlert, Sparkles, Filter,
  ChevronRight, ArrowUpDown, ChevronLeft, Calendar, UserCheck
} from 'lucide-react';
import { api } from '@/lib/api';
import { hotelContactLine, hotelTitle } from '@/lib/hotelIdentity';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Types & Interfaces ──────────────────────────────────────────────
interface CityLedgerTypeItem {
  id: string;
  alias: string;
  name: string;
  description?: string;
  is_active: boolean;
}

interface CityLedgerAccountItem {
  id: string;
  alias: string;
  account_code: string;
  account_name: string;
  city_ledger_type_id: string;
  type_alias: string;
  type_name: string;
  contact_person: string;
  contact_first_name: string;
  contact_last_name: string;
  email: string;
  phone: string;
  fax: string;
  address: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  credit_limit: number;
  opening_balance: number;
  current_balance: number;
  payment_term_days: number;
  tax_id_number: string;
  reg_no: string;
  reg_no_1: string;
  reg_no_2: string;
  card_no: string;
  hotel_rep_id?: string | null;
  sales_agent: string;
  notes: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface CityLedgerPostingItem {
  id: string;
  account_id: string;
  folio_number: string;
  posting_date: string;
  guest_name: string;
  amount: number;
  paid_amount: number;
  open_balance: number;
  status: 'UNPAID' | 'PARTIAL' | 'SETTLED';
  description: string;
}

interface InvoiceStatementData {
  invoice_number: string;
  statement_date: string;
  payment_due_date: string;
  property: {
    name: string;
    address: string;
    phone: string;
    email: string;
    npwp: string;
    payment_accounts: string;
  };
  client: {
    account_code: string;
    account_name: string;
    account_type: string;
    contact_person: string;
    address: string;
    city: string;
    phone: string;
    email: string;
    tax_id: string;
  };
  financial_summary: {
    opening_balance: number;
    credit_limit: number;
    total_billed: number;
    total_paid: number;
    current_outstanding: number;
    currency: string;
  };
  line_items: Array<{
    folio_number: string;
    date: string;
    guest_name: string;
    description: string;
    amount: number;
    paid: number;
    open: number;
    status: string;
  }>;
}

const PAGE_SIZE = 15;

export default function CityLedgerAccountsPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Data States
  const [accounts, setAccounts] = useState<CityLedgerAccountItem[]>([]);
  const [types, setTypes] = useState<CityLedgerTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Search Criteria Filter States
  const [filterCompanyName, setFilterCompanyName] = useState('');
  const [filterContactPerson, setFilterContactPerson] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterAccountType, setFilterAccountType] = useState('ALL');
  const [filterHotelRep, setFilterHotelRep] = useState('ALL');
  const [filterInactive, setFilterInactive] = useState(false);

  // Selection & Pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal 1: Account Entry (New / Edit)
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [accountFormData, setAccountFormData] = useState({
    alias: '',
    account_name: '',
    contact_first_name: '',
    contact_last_name: '',
    address_line1: '',
    address_line2: '',
    city: 'Jakarta',
    postal_code: '',
    state: 'DKI Jakarta',
    country: 'Indonesia',
    phone: '',
    fax: '',
    email: '',
    credit_limit: 50000000,
    opening_balance: 0,
    create_business_source: true,
    reg_no: '',
    reg_no_1: '',
    reg_no_2: '',
    card_no: '',
    city_ledger_type_id: '',
    sales_agent: 'Rian Pratama (Corporate Sales)',
    notes: '',
    is_active: true
  });
  const [savingAccount, setSavingAccount] = useState(false);

  // Modal 2: Payment Posting & AR Settlement
  const [showPostingModal, setShowPostingModal] = useState(false);
  const [activeAccountForPosting, setActiveAccountForPosting] = useState<CityLedgerAccountItem | null>(null);
  const [postings, setPostings] = useState<CityLedgerPostingItem[]>([]);
  const [loadingPostings, setLoadingPostings] = useState(false);
  const [selectedPostingId, setSelectedPostingId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  // Modal 3: Invoicing / Statement of Account Preview
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [statementData, setStatementData] = useState<InvoiceStatementData | null>(null);
  const [loadingStatement, setLoadingStatement] = useState(false);

  // Modal 4: Merge Profile (Consolidation)
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [mergeMasterId, setMergeMasterId] = useState<string>('');
  const [mergeSecondaryId, setMergeSecondaryId] = useState<string>('');
  const [consolidating, setConsolidating] = useState(false);

  // Toast Helper
  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // Rupiah Formatter
  const formatRupiah = (val: number | string | undefined | null) => {
    const num = typeof val === 'string' ? parseFloat(val) : (val ?? 0);
    if (isNaN(num)) return 'Rp 0';
    return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
  };

  // Fetch Types
  const fetchTypes = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/city-ledger-types');
      if (Array.isArray(res)) {
        setTypes(res);
      } else if (res && Array.isArray(res.data)) {
        setTypes(res.data);
      }
    } catch (err) {
      console.error('Error fetching city ledger types:', err);
    }
  }, []);

  // Fetch Accounts
  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ limit: '100' });
      if (filterAccountType !== 'ALL') q.set('type_id', filterAccountType);
      if (filterCompanyName.trim()) q.set('company', filterCompanyName.trim());
      if (filterContactPerson.trim()) q.set('contact', filterContactPerson.trim());
      if (filterCity.trim()) q.set('city', filterCity.trim());
      if (filterPhone.trim()) q.set('phone', filterPhone.trim());
      if (filterHotelRep !== 'ALL') q.set('hotel_rep', filterHotelRep);
      if (filterInactive) q.set('inactive', 'true');

      const res = await api.get(`/city-ledger/accounts?${q.toString()}`);
      if (Array.isArray(res)) {
        setAccounts(res);
      } else if (res && Array.isArray(res.data)) {
        setAccounts(res.data);
      } else {
        setAccounts([]);
      }
    } catch (err: any) {
      console.error('Error fetching accounts:', err);
      showToast(err?.message || 'Gagal memuat daftar akun City Ledger.', false);
    } finally {
      setLoading(false);
    }
  }, [filterAccountType, filterCompanyName, filterContactPerson, filterCity, filterPhone, filterHotelRep, filterInactive]);

  // Initial Load
  useEffect(() => {
    fetchTypes();
    fetchAccounts();
  }, [fetchTypes, fetchAccounts]);

  // Unique Hotel Reps for Filter Dropdown
  const hotelRepsList = useMemo(() => {
    const set = new Set<string>();
    accounts.forEach(a => {
      if (a.sales_agent) set.add(a.sales_agent);
    });
    return Array.from(set);
  }, [accounts]);

  // Filtered Accounts
  const filteredAccounts = useMemo(() => {
    return accounts.filter(a => {
      if (filterAccountType !== 'ALL' && a.city_ledger_type_id !== filterAccountType) return false;
      if (!filterInactive && !a.is_active) return false;
      if (filterCompanyName && !a.account_name.toLowerCase().includes(filterCompanyName.toLowerCase())) return false;
      if (filterContactPerson && !(a.contact_person || '').toLowerCase().includes(filterContactPerson.toLowerCase())) return false;
      if (filterCity && !(a.city || '').toLowerCase().includes(filterCity.toLowerCase())) return false;
      if (filterPhone && !(a.phone || '').toLowerCase().includes(filterPhone.toLowerCase())) return false;
      if (filterHotelRep !== 'ALL' && a.sales_agent !== filterHotelRep) return false;
      return true;
    });
  }, [accounts, filterAccountType, filterInactive, filterCompanyName, filterContactPerson, filterCity, filterPhone, filterHotelRep]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredAccounts.length / PAGE_SIZE) || 1;
  const paginatedAccounts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredAccounts.slice(start, start + PAGE_SIZE);
  }, [filteredAccounts, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterCompanyName, filterContactPerson, filterCity, filterPhone, filterAccountType, filterHotelRep, filterInactive]);

  // Checkbox Selection
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedAccounts.map(a => a.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Open Create Account Modal
  const handleOpenCreateAccount = () => {
    setEditingAccountId(null);
    const defaultTypeId = types.length > 0 ? types[0].id : '';
    setAccountFormData({
      alias: '',
      account_name: '',
      contact_first_name: '',
      contact_last_name: '',
      address_line1: '',
      address_line2: '',
      city: 'Jakarta',
      postal_code: '',
      state: 'DKI Jakarta',
      country: 'Indonesia',
      phone: '',
      fax: '',
      email: '',
      credit_limit: 50000000,
      opening_balance: 0,
      create_business_source: true,
      reg_no: '',
      reg_no_1: '',
      reg_no_2: '',
      card_no: '',
      city_ledger_type_id: defaultTypeId,
      sales_agent: 'Rian Pratama (Corporate Sales)',
      notes: '',
      is_active: true
    });
    setShowAccountModal(true);
  };

  // Open Edit Account Modal
  const handleOpenEditAccount = (acct: CityLedgerAccountItem) => {
    setEditingAccountId(acct.id);
    setAccountFormData({
      alias: acct.alias || acct.account_code,
      account_name: acct.account_name,
      contact_first_name: acct.contact_first_name || '',
      contact_last_name: acct.contact_last_name || '',
      address_line1: acct.address_line1 || acct.address || '',
      address_line2: acct.address_line2 || '',
      city: acct.city || '',
      postal_code: acct.postal_code || '',
      state: acct.state || '',
      country: acct.country || 'Indonesia',
      phone: acct.phone || '',
      fax: acct.fax || '',
      email: acct.email || '',
      credit_limit: acct.credit_limit || 0,
      opening_balance: acct.opening_balance || 0,
      create_business_source: false,
      reg_no: acct.reg_no || '',
      reg_no_1: acct.reg_no_1 || '',
      reg_no_2: acct.reg_no_2 || '',
      card_no: acct.card_no || '',
      city_ledger_type_id: acct.city_ledger_type_id || '',
      sales_agent: acct.sales_agent || '',
      notes: acct.notes || '',
      is_active: acct.is_active
    });
    setShowAccountModal(true);
  };

  // Save Account
  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountFormData.account_name.trim()) {
      showToast('Nama akun / perusahaan wajib diisi.', false);
      return;
    }
    if (!accountFormData.city_ledger_type_id) {
      showToast('Pilih tipe City Ledger terlebih dahulu.', false);
      return;
    }

    setSavingAccount(true);
    try {
      if (editingAccountId) {
        await api.put(`/city-ledger/accounts/${editingAccountId}`, accountFormData);
        showToast(`Akun '${accountFormData.account_name}' berhasil diperbarui.`);
      } else {
        await api.post('/city-ledger/accounts', accountFormData);
        showToast(`Akun baru '${accountFormData.account_name}' berhasil ditambahkan.`);
      }
      setShowAccountModal(false);
      await fetchAccounts();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan akun City Ledger.', false);
    } finally {
      setSavingAccount(false);
    }
  };

  // Delete Account
  const handleDeleteAccount = async (acct: CityLedgerAccountItem) => {
    if (acct.current_balance > 0) {
      alert(`Akun '${acct.account_name}' masih memiliki sisa saldo piutang berjalan sebesar ${formatRupiah(acct.current_balance)}. Selesaikan pembayaran terlebih dahulu sebelum menghapus.`);
      return;
    }

    if (!confirm(`Hapus akun City Ledger '${acct.account_name}' (${acct.alias || acct.account_code})?`)) {
      return;
    }

    try {
      await api.delete(`/city-ledger/accounts/${acct.id}`);
      showToast(`Akun '${acct.account_name}' berhasil dihapus.`);
      await fetchAccounts();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menghapus akun City Ledger.', false);
    }
  };

  // Open Payment Posting Modal
  const handleOpenPostingModal = async (acct: CityLedgerAccountItem) => {
    setActiveAccountForPosting(acct);
    setSelectedPostingId(null);
    setPaymentAmount(acct.current_balance || 0);
    setPaymentRemarks(`Pelunasan AR Statement: ${acct.account_name}`);
    setShowPostingModal(true);
    setLoadingPostings(true);
    try {
      const res = await api.get(`/city-ledger/accounts/${acct.id}/postings`);
      if (res && res.data) {
        setPostings(res.data);
      }
    } catch (err: any) {
      showToast('Gagal memuat daftar transaksi posting folio.', false);
    } finally {
      setLoadingPostings(false);
    }
  };

  // Process Settlement Payment
  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAccountForPosting) return;
    if (paymentAmount <= 0) {
      showToast('Nominal pembayaran harus lebih besar dari Rp 0.', false);
      return;
    }

    setProcessingPayment(true);
    try {
      await api.post(`/city-ledger/accounts/${activeAccountForPosting.id}/payments`, {
        posting_id: selectedPostingId || undefined,
        amount: paymentAmount,
        payment_date: paymentDate,
        payment_method: paymentMethod,
        remarks: paymentRemarks
      });
      showToast(`Pembayaran sebesar ${formatRupiah(paymentAmount)} berhasil dicatat.`);
      setShowPostingModal(false);
      await fetchAccounts();
    } catch (err: any) {
      showToast(err?.message || 'Gagal memproses pembayaran AR.', false);
    } finally {
      setProcessingPayment(false);
    }
  };

  // Open Invoicing / Statement Preview
  const handleOpenInvoiceStatement = async (acct: CityLedgerAccountItem) => {
    setShowInvoiceModal(true);
    setLoadingStatement(true);
    try {
      const res = await api.get(`/city-ledger/accounts/${acct.id}/invoice-statement`);
      if (res && res.statement) {
        setStatementData(res.statement);
      }
    } catch (err: any) {
      showToast('Gagal memuat invoice statement akun.', false);
    } finally {
      setLoadingStatement(false);
    }
  };

  // Open Merge Profile Modal
  const handleOpenMergeModal = () => {
    if (accounts.length < 2) {
      showToast('Dibutuhkan minimal 2 akun untuk melakukan penggabungan profil.', false);
      return;
    }
    const acc1 = accounts[0].id;
    const acc2 = accounts[1].id;
    setMergeMasterId(acc1);
    setMergeSecondaryId(acc2);
    setShowMergeModal(true);
  };

  // Swap / Make Master in Merge Profile
  const handleSwapMaster = () => {
    const temp = mergeMasterId;
    setMergeMasterId(mergeSecondaryId);
    setMergeSecondaryId(temp);
  };

  // Execute Merge Profile
  const handleConsolidateMerge = async () => {
    if (mergeMasterId === mergeSecondaryId) {
      showToast('Akun master dan sekunder tidak boleh sama.', false);
      return;
    }

    const masterAcc = accounts.find(a => a.id === mergeMasterId);
    const secAcc = accounts.find(a => a.id === mergeSecondaryId);

    const confirmed = confirm(
      `PERINGATAN KONSOLIDASI PERMANEN (IRREVERSIBLE):\n\n` +
      `Seluruh riwayat folio, transaksi sub-ledger, dan saldo dari akun:\n` +
      `🔴 '${secAcc?.account_name}' (${secAcc?.account_code})\n\n` +
      `Akan digabungkan sepenuhnya ke dalam akun master:\n` +
      `🟢 '${masterAcc?.account_name}' (${masterAcc?.account_code})\n\n` +
      `Akun sekunder akan dinonaktifkan dan diarsipkan secara permanen. Lanjutkan?`
    );

    if (!confirmed) return;

    setConsolidating(true);
    try {
      const res = await api.post('/city-ledger/accounts/merge', {
        master_account_id: mergeMasterId,
        secondary_account_id: mergeSecondaryId
      });
      showToast(res?.message || 'Konsolidasi akun berhasil dilakukan.');
      setShowMergeModal(false);
      await fetchAccounts();
    } catch (err: any) {
      showToast(err?.message || 'Gagal melakukan konsolidasi akun.', false);
    } finally {
      setConsolidating(false);
    }
  };

  // Seed Sample Accounts
  const handleSeedSamples = async () => {
    if (!confirm('Inisialisasi sampel akun City Ledger (Astra, Traveloka, Garuda, Mandiri) beserta transaksi folio terbuka?')) return;
    setLoading(true);
    try {
      const res = await api.post('/city-ledger/accounts/seed-samples', {});
      showToast(res?.message || 'Sampel akun City Ledger berhasil dibuat.');
      await fetchAccounts();
    } catch (err: any) {
      showToast(err?.message || 'Gagal menginisialisasi sampel.', false);
    } finally {
      setLoading(false);
    }
  };

  // Aggregate stats
  const totalBalance = useMemo(() => accounts.reduce((acc, a) => acc + (a.current_balance || 0), 0), [accounts]);
  const totalLimit = useMemo(() => accounts.reduce((acc, a) => acc + (a.credit_limit || 0), 0), [accounts]);
  const activeCount = useMemo(() => accounts.filter(a => a.is_active).length, [accounts]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat modul City Ledger Accounts..." />

      {/* Toast Alert */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 4px 14px rgba(0,0,0,0.18)'
          }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span style={{ fontSize: 13, fontWeight: 500 }}>{toast.msg}</span>
        </div>
      )}

      {/* ── 1. Topbar (Sticky Flush Top, Zero Margin Top) ───────────── */}
      <div
        className="erp-topbar"
        style={{
          marginTop: 0,
          position: 'sticky',
          top: 0,
          zIndex: 40,
          flexShrink: 0
        }}
      >
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} color="var(--brand)" />
            <span>City Ledger Accounts</span>
            <span className="chip chip-purple" style={{ fontSize: 10, padding: '2px 8px' }}>AR Sub-ledger</span>
          </div>
          <div className="erp-topbar-sub">
            Manajemen Akun Kredit Pihak Ketiga (Corporate, Travel Agent, OTA) &middot; Limit Kredit &middot; Sub-ledger Piutang &middot; Invoicing Statement
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button className="erp-btn erp-btn-icon" onClick={fetchAccounts} title="Muat Ulang Data (Refresh)">
            <RefreshCw size={15} />
          </button>
          <button className="erp-btn erp-btn-icon" onClick={handleSeedSamples} title="Inisialisasi Sampel Akun & Tagihan Folio">
            <Sparkles size={15} />
          </button>
          <button className="erp-btn" style={{ fontSize: 12, height: 32 }} onClick={handleOpenMergeModal} title="Konsolidasi / Gabungkan Profil Dua Akun">
            <ArrowRightLeft size={13} /> Merge Profile
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreateAccount}>
            <Plus size={14} /> New Account
          </button>
        </div>
      </div>

      {/* ── 2. Scrollable Body ──────────────────────────────────────── */}
      <div className="erp-scroll">
        {/* Search Criteria Bar */}
        <div className="erp-card" style={{ padding: '14px 18px', marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Filter size={14} color="var(--brand)" />
            <span>Search Criteria &amp; Filters</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 11 }}>Company Name</label>
              <input
                className="erp-input"
                style={{ fontSize: 12, height: 32 }}
                placeholder="Contoh: Astra, Traveloka..."
                value={filterCompanyName}
                onChange={e => setFilterCompanyName(e.target.value)}
              />
            </div>

            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 11 }}>Contact Person</label>
              <input
                className="erp-input"
                style={{ fontSize: 12, height: 32 }}
                placeholder="Nama PIC / Kontak..."
                value={filterContactPerson}
                onChange={e => setFilterContactPerson(e.target.value)}
              />
            </div>

            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 11 }}>City</label>
              <input
                className="erp-input"
                style={{ fontSize: 12, height: 32 }}
                placeholder="Kota (Jakarta, Bali...)"
                value={filterCity}
                onChange={e => setFilterCity(e.target.value)}
              />
            </div>

            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 11 }}>Phone</label>
              <input
                className="erp-input"
                style={{ fontSize: 12, height: 32 }}
                placeholder="Nomor Telepon..."
                value={filterPhone}
                onChange={e => setFilterPhone(e.target.value)}
              />
            </div>

            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 11 }}>Account Type</label>
              <select
                className="erp-select"
                style={{ fontSize: 12, height: 32 }}
                value={filterAccountType}
                onChange={e => setFilterAccountType(e.target.value)}
              >
                <option value="ALL">Semua Tipe Akun</option>
                {types.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.alias} - {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 11 }}>Hotel Representative</label>
              <select
                className="erp-select"
                style={{ fontSize: 12, height: 32 }}
                value={filterHotelRep}
                onChange={e => setFilterHotelRep(e.target.value)}
              >
                <option value="ALL">Semua Sales / Rep</option>
                {hotelRepsList.map(rep => (
                  <option key={rep} value={rep}>
                    {rep}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-sub)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={filterInactive}
                onChange={e => setFilterInactive(e.target.checked)}
              />
              <span>Tampilkan juga akun Non-Aktif (Inactive / Merged)</span>
            </label>

            <button
              className="erp-btn"
              style={{ fontSize: 11, height: 28 }}
              onClick={() => {
                setFilterCompanyName('');
                setFilterContactPerson('');
                setFilterCity('');
                setFilterPhone('');
                setFilterAccountType('ALL');
                setFilterHotelRep('ALL');
                setFilterInactive(false);
              }}
            >
              Reset Filter
            </button>
          </div>
        </div>

        {/* Data Grid Card */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table" style={{ fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 36, textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.length > 0 && selectedIds.length === paginatedAccounts.length}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th style={{ width: 110 }}>Alias</th>
                  <th style={{ minWidth: 220 }}>Account &amp; City</th>
                  <th style={{ minWidth: 200 }}>Contact Details</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Credit Limit</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Balance (AR)</th>
                  <th style={{ width: 85, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 180, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-faint)' }}>
                      Tidak ada akun City Ledger yang cocok dengan kriteria pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedAccounts.map(acct => {
                    const isSelected = selectedIds.includes(acct.id);
                    const isOverLimit = acct.credit_limit > 0 && acct.current_balance > acct.credit_limit;

                    return (
                      <tr key={acct.id} style={{ background: isSelected ? 'rgba(59, 130, 246, 0.05)' : undefined }}>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleSelectRow(acct.id)}
                          />
                        </td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--brand)', fontSize: 12 }}>
                            {acct.alias || acct.account_code}
                          </span>
                          <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{acct.type_alias || 'CORP'}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Building2 size={13} color="var(--brand)" style={{ flexShrink: 0 }} />
                            <span>{acct.account_name}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4, fontSize: 11, color: 'var(--text-sub)' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <MapPin size={11} color="var(--text-faint)" />
                              <span>{acct.city || '-'}{acct.state ? `, ${acct.state}` : ''}</span>
                            </span>
                            {acct.sales_agent && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--brand)', background: 'rgba(59,130,246,0.08)', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600 }}>
                                Rep: {acct.sales_agent}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 12 }}>
                            {acct.contact_person || (acct.contact_first_name || acct.contact_last_name ? `${acct.contact_first_name || ''} ${acct.contact_last_name || ''}`.trim() : '-')}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 3 }}>
                            {acct.phone && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-sub)', fontFamily: 'monospace' }}>
                                <Phone size={10} color="var(--text-faint)" />
                                <span>{acct.phone}</span>
                              </div>
                            )}
                            {acct.email && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-faint)' }}>
                                <Mail size={10} color="var(--text-faint)" />
                                <span style={{ wordBreak: 'break-all' }}>{acct.email}</span>
                              </div>
                            )}
                            {!acct.phone && !acct.email && (
                              <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>-</span>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>
                          {formatRupiah(acct.credit_limit)}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: acct.current_balance > 0 ? (isOverLimit ? '#ef4444' : '#f59e0b') : '#10b981' }}>
                          {formatRupiah(acct.current_balance)}
                          {isOverLimit && (
                            <span className="chip chip-danger" style={{ fontSize: 9, marginLeft: 4, padding: '1px 4px' }}>Over</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`chip ${acct.is_active ? 'chip-success' : 'chip-warning'}`} style={{ fontSize: 10 }}>
                            {acct.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <button
                              className="erp-btn"
                              style={{ padding: '3px 6px', fontSize: 10, height: 24 }}
                              title="Posting Transaksi & Settlement Pembayaran"
                              onClick={() => handleOpenPostingModal(acct)}
                            >
                              <Receipt size={12} /> Post/Pay
                            </button>
                            <button
                              className="erp-btn"
                              style={{ padding: '3px 6px', fontSize: 10, height: 24 }}
                              title="Cetak Statement of Account / Invoice"
                              onClick={() => handleOpenInvoiceStatement(acct)}
                            >
                              <FileText size={12} /> Invoice
                            </button>
                            <button
                              className="erp-btn-icon"
                              style={{ height: 24, width: 24 }}
                              title="Edit Informasi Akun"
                              onClick={() => handleOpenEditAccount(acct)}
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              className="erp-btn-icon"
                              style={{ height: 24, width: 24, color: '#ef4444' }}
                              title="Hapus Akun"
                              onClick={() => handleDeleteAccount(acct)}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Card Footer with Pagination */}
          <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Menampilkan {paginatedAccounts.length > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0} – {Math.min(currentPage * PAGE_SIZE, filteredAccounts.length)} dari {filteredAccounts.length} akun ({PAGE_SIZE} per halaman)
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                className="erp-btn"
                style={{ padding: '2px 8px', height: 26, fontSize: 11 }}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
              >
                « Awal
              </button>
              <button
                className="erp-btn"
                style={{ padding: '2px 8px', height: 26, fontSize: 11 }}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              >
                <ChevronLeft size={13} /> Prev
              </button>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '0 6px', color: 'var(--text-main)' }}>
                {currentPage} / {totalPages}
              </span>
              <button
                className="erp-btn"
                style={{ padding: '2px 8px', height: 26, fontSize: 11 }}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight size={13} />
              </button>
              <button
                className="erp-btn"
                style={{ padding: '2px 8px', height: 26, fontSize: 11 }}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(totalPages)}
              >
                Akhir »
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Footer (Sticky Flush Bottom, Zero Margin Bottom) ─────── */}
      <footer
        className="erp-footer"
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 40,
          margin: 0,
          marginBottom: 0,
          padding: '8px 16px',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--text-sub)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span>
            Total: <strong style={{ color: 'var(--text-main)', fontWeight: 700 }}>{accounts.length}</strong> Akun
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Aktif: <strong style={{ color: '#10b981', fontWeight: 700 }}>{activeCount}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Non-Aktif: <strong style={{ color: '#ef4444', fontWeight: 700 }}>{accounts.length - activeCount}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Total Kredit Limit: <strong style={{ color: '#3b82f6', fontWeight: 700 }}>{formatRupiah(totalLimit)}</strong>
          </span>
          <span style={{ color: 'var(--border)' }}>·</span>
          <span>
            Total Saldo Piutang AR: <strong style={{ color: '#f59e0b', fontWeight: 700 }}>{formatRupiah(totalBalance)}</strong>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-sub)' }}>
          <Building2 size={13} color="var(--brand)" />
          <span>City Ledger AR Sub-Ledger Engine</span>
        </div>
      </footer>

      {/* ══════════════════════════════════════════════════════════════
          MODAL 1: ACCOUNT ENTRY (TWO-PANEL INFORMATION VIEW)
      ══════════════════════════════════════════════════════════════ */}
      {mounted && showAccountModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20
          }}
          onClick={() => setShowAccountModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 900,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div>
                <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16 }}>
                  {editingAccountId ? `Edit Akun: ${accountFormData.account_name}` : 'Tambah Akun City Ledger Baru'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Formulir Informasi Akun Piutang &middot; Detail Alamat &middot; Limit Kredit &middot; Hubungan Bisnis
                </div>
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Tutup" onClick={() => setShowAccountModal(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveAccount} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
                  
                  {/* LEFT PANEL: Account, Address, Contact Information */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      1. Account Information
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Alias / Code *</label>
                        <input
                          className="erp-input"
                          placeholder="CORP-ASTRA"
                          value={accountFormData.alias}
                          onChange={e => setAccountFormData({ ...accountFormData, alias: e.target.value })}
                          required
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Account Name (Company) *</label>
                        <input
                          className="erp-input"
                          placeholder="PT Astra International Tbk"
                          value={accountFormData.account_name}
                          onChange={e => setAccountFormData({ ...accountFormData, account_name: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">First Name (PIC)</label>
                        <input
                          className="erp-input"
                          placeholder="Budi"
                          value={accountFormData.contact_first_name}
                          onChange={e => setAccountFormData({ ...accountFormData, contact_first_name: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Last Name (PIC)</label>
                        <input
                          className="erp-input"
                          placeholder="Santoso"
                          value={accountFormData.contact_last_name}
                          onChange={e => setAccountFormData({ ...accountFormData, contact_last_name: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 4, marginTop: 6 }}>
                      2. Address Information
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Address 1</label>
                      <input
                        className="erp-input"
                        placeholder="Menara Astra Lt. 35, Jl. Jend. Sudirman Kav. 5-6"
                        value={accountFormData.address_line1}
                        onChange={e => setAccountFormData({ ...accountFormData, address_line1: e.target.value })}
                      />
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Address 2</label>
                      <input
                        className="erp-input"
                        placeholder="Gedung / Lantai Tambahan"
                        value={accountFormData.address_line2}
                        onChange={e => setAccountFormData({ ...accountFormData, address_line2: e.target.value })}
                      />
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">City</label>
                        <input
                          className="erp-input"
                          placeholder="Jakarta Pusat"
                          value={accountFormData.city}
                          onChange={e => setAccountFormData({ ...accountFormData, city: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Postal Code</label>
                        <input
                          className="erp-input"
                          placeholder="10220"
                          value={accountFormData.postal_code}
                          onChange={e => setAccountFormData({ ...accountFormData, postal_code: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">State / Province</label>
                        <input
                          className="erp-input"
                          placeholder="DKI Jakarta"
                          value={accountFormData.state}
                          onChange={e => setAccountFormData({ ...accountFormData, state: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Country</label>
                        <select
                          className="erp-select"
                          value={accountFormData.country}
                          onChange={e => setAccountFormData({ ...accountFormData, country: e.target.value })}
                        >
                          <option value="Indonesia">Indonesia</option>
                          <option value="Singapore">Singapore</option>
                          <option value="Malaysia">Malaysia</option>
                          <option value="Australia">Australia</option>
                          <option value="Japan">Japan</option>
                          <option value="United States">United States</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 4, marginTop: 6 }}>
                      3. Contact Information
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Phone</label>
                        <input
                          className="erp-input"
                          placeholder="+62 21 5084-3888"
                          value={accountFormData.phone}
                          onChange={e => setAccountFormData({ ...accountFormData, phone: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Fax</label>
                        <input
                          className="erp-input"
                          placeholder="+62 21 5084-3889"
                          value={accountFormData.fax}
                          onChange={e => setAccountFormData({ ...accountFormData, fax: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">E-Mail</label>
                      <input
                        type="email"
                        className="erp-input"
                        placeholder="billing@astra.co.id"
                        value={accountFormData.email}
                        onChange={e => setAccountFormData({ ...accountFormData, email: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* RIGHT PANEL: Financial, Legal & Other Information */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      4. Credit &amp; Financial Settings
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Credit Limit (Rp)</label>
                        <input
                          type="number"
                          step="1000000"
                          className="erp-input"
                          value={accountFormData.credit_limit}
                          onChange={e => setAccountFormData({ ...accountFormData, credit_limit: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Opening Balance (Rp)</label>
                        <input
                          type="number"
                          step="100000"
                          className="erp-input"
                          value={accountFormData.opening_balance}
                          onChange={e => setAccountFormData({ ...accountFormData, opening_balance: parseFloat(e.target.value) || 0 })}
                          disabled={!!editingAccountId}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <input
                        type="checkbox"
                        id="chk_bs"
                        checked={accountFormData.create_business_source}
                        onChange={e => setAccountFormData({ ...accountFormData, create_business_source: e.target.checked })}
                      />
                      <label htmlFor="chk_bs" style={{ fontSize: 12, fontWeight: 600, cursor: 'pointer', color: 'var(--text-main)' }}>
                        Create a Business Source (Sinkronkan ke master Sumber Bisnis Tamu)
                      </label>
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 4, marginTop: 6 }}>
                      5. Account Type &amp; Classification
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Account Type *</label>
                      <select
                        className="erp-select"
                        value={accountFormData.city_ledger_type_id}
                        onChange={e => setAccountFormData({ ...accountFormData, city_ledger_type_id: e.target.value })}
                        required
                      >
                        <option value="">-- Pilih Tipe City Ledger --</option>
                        {types.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.alias} - {t.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Sales Agent / Hotel Rep</label>
                      <select
                        className="erp-select"
                        value={accountFormData.sales_agent}
                        onChange={e => setAccountFormData({ ...accountFormData, sales_agent: e.target.value })}
                      >
                        <option value="Rian Pratama (Corporate Sales)">Rian Pratama (Corporate Sales)</option>
                        <option value="Dewi Sartika (Key Account Manager)">Dewi Sartika (Key Account Manager)</option>
                        <option value="Siti Nurhaliza (OTA Lead)">Siti Nurhaliza (OTA Lead)</option>
                        <option value="Direct Management (General Manager)">Direct Management (General Manager)</option>
                      </select>
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border)', paddingBottom: 4, marginTop: 6 }}>
                      6. Legal &amp; Registration Numbers
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Reg. No. (TDP/NIB)</label>
                        <input
                          className="erp-input"
                          placeholder="NIB-022001928"
                          value={accountFormData.reg_no}
                          onChange={e => setAccountFormData({ ...accountFormData, reg_no: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Reg. No. 1 (NPWP)</label>
                        <input
                          className="erp-input"
                          placeholder="01.304.567.8-012.000"
                          value={accountFormData.reg_no_1}
                          onChange={e => setAccountFormData({ ...accountFormData, reg_no_1: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Reg. No. 2 (IATA/SIUP)</label>
                        <input
                          className="erp-input"
                          placeholder="IATA-HO-90112"
                          value={accountFormData.reg_no_2}
                          onChange={e => setAccountFormData({ ...accountFormData, reg_no_2: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Card No</label>
                        <input
                          className="erp-input"
                          placeholder="Membership/Corp Card #"
                          value={accountFormData.card_no}
                          onChange={e => setAccountFormData({ ...accountFormData, card_no: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Notes &amp; Billing Terms</label>
                      <textarea
                        className="erp-input"
                        rows={2}
                        placeholder="Catatan penagihan khusus, termin kredit 30 hari..."
                        value={accountFormData.notes}
                        onChange={e => setAccountFormData({ ...accountFormData, notes: e.target.value })}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        id="chk_act"
                        checked={accountFormData.is_active}
                        onChange={e => setAccountFormData({ ...accountFormData, is_active: e.target.checked })}
                      />
                      <label htmlFor="chk_act" style={{ fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                        Status Akun Aktif (Active Direct Billing)
                      </label>
                    </div>
                  </div>

                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
                <button type="button" className="erp-btn" onClick={() => setShowAccountModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingAccount}>
                  {savingAccount ? 'Menyimpan...' : (editingAccountId ? 'Perbarui Akun' : 'Simpan Akun')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL 2: PAYMENT POSTING & AR SUB-LEDGER SETTLEMENT
      ══════════════════════════════════════════════════════════════ */}
      {mounted && showPostingModal && activeAccountForPosting && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20
          }}
          onClick={() => setShowPostingModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 820,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div>
                <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Receipt size={18} color="var(--brand)" />
                  <span>Payment Posting: {activeAccountForPosting.account_name}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Kode: {activeAccountForPosting.account_code} &middot; Saldo Piutang Berjalan:{' '}
                  <strong style={{ color: '#f59e0b' }}>{formatRupiah(activeAccountForPosting.current_balance)}</strong>
                </div>
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Tutup" onClick={() => setShowPostingModal(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Grid Tagihan Folio */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8 }}>
                  Daftar Transaksi Tagihan Folio Tamu (AR Sub-Ledger Inquiry)
                </div>
                <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <table className="erp-table" style={{ fontSize: 11 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 30 }}>Pilih</th>
                        <th>Number (Folio)</th>
                        <th>Date</th>
                        <th>Description (Guest Name)</th>
                        <th style={{ textAlign: 'right' }}>Amount</th>
                        <th style={{ textAlign: 'right' }}>Paid</th>
                        <th style={{ textAlign: 'right' }}>Open</th>
                        <th style={{ textAlign: 'center' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingPostings ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: 20 }}>Memuat riwayat transaksi posting...</td>
                        </tr>
                      ) : postings.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)' }}>Belum ada riwayat transaksi folio pada akun ini.</td>
                        </tr>
                      ) : (
                        postings.map(p => (
                          <tr
                            key={p.id}
                            style={{
                              background: selectedPostingId === p.id ? 'rgba(59, 130, 246, 0.08)' : undefined,
                              cursor: 'pointer'
                            }}
                            onClick={() => {
                              setSelectedPostingId(p.id === selectedPostingId ? null : p.id);
                              if (p.id !== selectedPostingId) {
                                setPaymentAmount(p.open_balance);
                              } else {
                                setPaymentAmount(activeAccountForPosting.current_balance);
                              }
                            }}
                          >
                            <td style={{ textAlign: 'center' }}>
                              <input
                                type="radio"
                                checked={selectedPostingId === p.id}
                                onChange={() => {}}
                              />
                            </td>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{p.folio_number}</td>
                            <td>{p.posting_date}</td>
                            <td style={{ fontWeight: 600 }}>{p.guest_name}</td>
                            <td style={{ textAlign: 'right' }}>{formatRupiah(p.amount)}</td>
                            <td style={{ textAlign: 'right', color: '#10b981' }}>{formatRupiah(p.paid_amount)}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: p.open_balance > 0 ? '#ef4444' : 'var(--text-main)' }}>
                              {formatRupiah(p.open_balance)}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <span className={`chip ${p.status === 'SETTLED' ? 'chip-success' : (p.status === 'PARTIAL' ? 'chip-warning' : 'chip-danger')}`} style={{ fontSize: 9 }}>
                                {p.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 6 }}>
                  * Pilih salah satu baris folio untuk melunasi tagihan spesifik, atau kosongkan pilihan untuk alokasi otomatis (FIFO).
                </div>
              </div>

              {/* Form Input Payment */}
              <form onSubmit={handleProcessPayment} style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', marginBottom: 10 }}>
                  Penerimaan Pembayaran / AR Settlement Receipt
                </div>

                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Payment Amount (Rp) *</label>
                    <input
                      type="number"
                      step="1000"
                      className="erp-input"
                      value={paymentAmount}
                      onChange={e => setPaymentAmount(parseFloat(e.target.value) || 0)}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Payment Date</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={paymentDate}
                      onChange={e => setPaymentDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Method / Bank</label>
                    <select
                      className="erp-select"
                      value={paymentMethod}
                      onChange={e => setPaymentMethod(e.target.value)}
                    >
                      <option value="BANK_TRANSFER">Bank Transfer Mandiri</option>
                      <option value="BCA_TRANSFER">Bank Transfer BCA</option>
                      <option value="CASH">Kas Tunai (Cash)</option>
                      <option value="CHEQUE">Cek / Bilyet Giro</option>
                      <option value="CREDIT_CARD">Kartu Kredit Perusahaan</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field" style={{ marginTop: 10 }}>
                  <label className="erp-label">Remarks / Catatan Penerimaan</label>
                  <input
                    className="erp-input"
                    placeholder="Referensi transfer bank, pelunasan invoice no..."
                    value={paymentRemarks}
                    onChange={e => setPaymentRemarks(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                  <button type="button" className="erp-btn" onClick={() => setShowPostingModal(false)}>
                    Tutup
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary" disabled={processingPayment || paymentAmount <= 0}>
                    <CreditCard size={14} /> {processingPayment ? 'Memproses...' : 'Pay Settlement'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL 3: INVOICING / STATEMENT OF ACCOUNT PREVIEW
      ══════════════════════════════════════════════════════════════ */}
      {mounted && showInvoiceModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20
          }}
          onClick={() => setShowInvoiceModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 780,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: '#ffffff',
              color: '#0f172a',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc' }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                Invoice Statement of Account Preview
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="erp-btn" style={{ fontSize: 11, height: 28 }} onClick={() => window.print()}>
                  <Printer size={13} /> Print Invoice
                </button>
                <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28 }} onClick={() => setShowInvoiceModal(false)}>
                  <X size={15} />
                </button>
              </div>
            </div>

            <div style={{ padding: '24px 30px', overflowY: 'auto', flex: 1, fontSize: 12 }}>
              {loadingStatement || !statementData ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Memuat format invoice statement penagihan...</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {/* Property Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: 16 }}>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: '#1e293b', letterSpacing: '0.5px' }}>
                        {hotelTitle(statementData.property)}
                      </div>
                      <div style={{ color: '#475569', fontSize: 11, marginTop: 4 }}>
                        {statementData.property.address}
                      </div>
                      <div style={{ color: '#64748b', fontSize: 11 }}>
                        {hotelContactLine(statementData.property)}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#6366f1' }}>STATEMENT OF ACCOUNT</div>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, marginTop: 4 }}>
                        {statementData.invoice_number}
                      </div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                        Date: {statementData.statement_date}
                      </div>
                      <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 600 }}>
                        Due Date: {statementData.payment_due_date}
                      </div>
                    </div>
                  </div>

                  {/* Billed To / Client Information */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20, background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Billed To (Client Account):</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                        {statementData.client.account_name}
                      </div>
                      <div style={{ fontSize: 11, color: '#334155', marginTop: 2 }}>
                        Attn: {statementData.client.contact_person}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        {statementData.client.address}, {statementData.client.city}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        Phone: {statementData.client.phone || '-'} &middot; NPWP: {statementData.client.tax_id}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Account Summary:</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                        <span style={{ color: '#64748b' }}>Credit Limit:</span>
                        <strong style={{ color: '#0f172a' }}>{formatRupiah(statementData.financial_summary.credit_limit)}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                        <span style={{ color: '#64748b' }}>Total Folio Charges:</span>
                        <strong style={{ color: '#0f172a' }}>{formatRupiah(statementData.financial_summary.total_billed)}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                        <span style={{ color: '#64748b' }}>Total Payments Received:</span>
                        <strong style={{ color: '#10b981' }}>{formatRupiah(statementData.financial_summary.total_paid)}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, paddingTop: 4, borderTop: '1px dashed #cbd5e1' }}>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>Current Outstanding:</span>
                        <strong style={{ color: '#f59e0b', fontSize: 14 }}>{formatRupiah(statementData.financial_summary.current_outstanding)}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Folio #</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Date</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Guest / Description</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Amount</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Paid</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Balance</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {statementData.line_items.map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontWeight: 700 }}>{item.folio_number}</td>
                          <td style={{ padding: '8px 10px', color: '#475569' }}>{item.date}</td>
                          <td style={{ padding: '8px 10px' }}>
                            <div style={{ fontWeight: 600 }}>{item.guest_name}</div>
                            <div style={{ fontSize: 10, color: '#64748b' }}>{item.description}</div>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right' }}>{formatRupiah(item.amount)}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: '#10b981' }}>{formatRupiah(item.paid)}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: item.open > 0 ? '#ef4444' : '#0f172a' }}>
                            {formatRupiah(item.open)}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <span style={{
                              display: 'inline-block',
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 9,
                              fontWeight: 700,
                              background: item.status === 'SETTLED' ? '#dcfce7' : (item.status === 'PARTIAL' ? '#fef3c7' : '#fee2e2'),
                              color: item.status === 'SETTLED' ? '#166534' : (item.status === 'PARTIAL' ? '#92400e' : '#991b1b')
                            }}>
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Signatures & Bank Transfer Details */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20, marginTop: 10, borderTop: '1px solid #cbd5e1', paddingTop: 16 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a' }}>Payment Instructions (Bank Transfer):</div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 4 }}>
                        <span style={{ whiteSpace: 'pre-line' }}>
                          {statementData.property.payment_accounts || 'Rekening hotel belum diisi di Property Information.'}
                        </span><br />
                        Mohon cantumkan nomor invoice statement pada berita transfer.
                      </div>
                    </div>

                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Authorized Finance Signature:</div>
                      <div style={{ height: 50 }}></div>
                      <div style={{ fontWeight: 700, borderTop: '1px solid #0f172a', width: 160, paddingTop: 4 }}>
                        Credit Manager
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL 4: MERGE PROFILE (CONSOLIDATION)
      ══════════════════════════════════════════════════════════════ */}
      {mounted && showMergeModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20
          }}
          onClick={() => setShowMergeModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 620,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div>
                <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ArrowRightLeft size={18} color="var(--brand)" />
                  <span>Merge Profile (Consolidation)</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Gabungkan dua akun City Ledger (duplikasi entri atau merger perusahaan) menjadi satu akun master permanen.
                </div>
              </div>
              <button className="erp-btn" style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Tutup" onClick={() => setShowMergeModal(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Warning Box */}
              <div style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.08)', borderRadius: 8, border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', gap: 10 }}>
                <ShieldAlert size={20} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 11, color: 'var(--text-main)', lineHeight: 1.5 }}>
                  <strong style={{ color: '#ef4444', textTransform: 'uppercase' }}>This process is IRREVERSIBLE.</strong><br />
                  All transaction postings, historical folios, payment receipts, and ledger balances will be consolidated into the master record, and the secondary account will be permanently merged and archived.
                </div>
              </div>

              {/* Selector Two Accounts */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {/* Master Account */}
                <div className="erp-card" style={{ padding: 14, border: '2px solid #10b981', background: 'rgba(16, 185, 129, 0.03)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="chip chip-success" style={{ fontSize: 10, fontWeight: 800 }}>MASTER ACCOUNT</span>
                    <UserCheck size={16} color="#10b981" />
                  </div>
                  <label className="erp-label" style={{ fontSize: 11 }}>Pilih Akun Utama (Master):</label>
                  <select
                    className="erp-select"
                    style={{ fontWeight: 700 }}
                    value={mergeMasterId}
                    onChange={e => setMergeMasterId(e.target.value)}
                  >
                    {accounts.map(a => (
                      <option key={a.id} value={a.id} disabled={a.id === mergeSecondaryId}>
                        {a.account_code} - {a.account_name}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const acc = accounts.find(a => a.id === mergeMasterId);
                    if (!acc) return null;
                    return (
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 8 }}>
                        Saldo Berjalan: <strong style={{ color: 'var(--text-main)' }}>{formatRupiah(acc.current_balance)}</strong><br />
                        Credit Limit: {formatRupiah(acc.credit_limit)}
                      </div>
                    );
                  })()}
                </div>

                {/* Secondary Account */}
                <div className="erp-card" style={{ padding: 14, border: '2px solid #ef4444', background: 'rgba(239, 68, 68, 0.03)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="chip chip-danger" style={{ fontSize: 10, fontWeight: 800 }}>SECONDARY ACCOUNT</span>
                    <Trash2 size={16} color="#ef4444" />
                  </div>
                  <label className="erp-label" style={{ fontSize: 11 }}>Pilih Akun Sekunder (Merged):</label>
                  <select
                    className="erp-select"
                    value={mergeSecondaryId}
                    onChange={e => setMergeSecondaryId(e.target.value)}
                  >
                    {accounts.map(a => (
                      <option key={a.id} value={a.id} disabled={a.id === mergeMasterId}>
                        {a.account_code} - {a.account_name}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const acc = accounts.find(a => a.id === mergeSecondaryId);
                    if (!acc) return null;
                    return (
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 8 }}>
                        Saldo Berjalan: <strong style={{ color: '#ef4444' }}>{formatRupiah(acc.current_balance)}</strong><br />
                        Status: Akan dinonaktifkan &amp; diarsipkan
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Swap Button */}
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ fontSize: 11, height: 28 }}
                  onClick={handleSwapMaster}
                >
                  <ArrowRightLeft size={13} /> Tukar Posisi (Make Master)
                </button>
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
              <button type="button" className="erp-btn" onClick={() => setShowMergeModal(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ background: '#ef4444', borderColor: '#dc2626' }}
                disabled={consolidating || mergeMasterId === mergeSecondaryId}
                onClick={handleConsolidateMerge}
              >
                {consolidating ? 'Mengkonsolidasi...' : 'Consolidate Permanently'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
