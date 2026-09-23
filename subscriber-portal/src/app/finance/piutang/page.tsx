'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Save, X, Trash2, Loader2, CheckCircle, AlertCircle,
  FileText, CreditCard, ChevronLeft, ChevronRight, Building2, ExternalLink
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ARItem {
  id: string;
  ar_number: string;
  ar_date: string;
  customer_name: string;
  customer_type?: string;
  total: number;
  paid_amount: number;
  outstanding: number;
  status: string;
  due_date: string;
}

interface ARLineItem {
  description: string;
  qty: number;
  unit_price: number;
}

interface CityLedgerTypeLookup {
  id: string;
  alias: string;
  name: string;
}

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  open: { bg: '#dbeafe', color: '#2563eb', label: 'Open' },
  partial: { bg: '#fef3c7', color: '#d97706', label: 'Sebagian' },
  paid: { bg: '#dcfce7', color: '#16a34a', label: 'Lunas' },
  overdue: { bg: '#fee2e2', color: '#dc2626', label: 'Jatuh Tempo' },
  voided: { bg: '#fee2e2', color: '#dc2626', label: 'Void' },
};

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

const emptyLineItem = (): ARLineItem => ({ description: '', qty: 1, unit_price: 0 });

export default function PiutangPage() {
  const { canCreate, canUpdate } = usePerm('/finance/piutang');
  const [items, setItems] = useState<ARItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCustomerType, setFilterCustomerType] = useState('');
  const [cityLedgerTypes, setCityLedgerTypes] = useState<CityLedgerTypeLookup[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [showPayment, setShowPayment] = useState(false);
  const [paymentAR, setPaymentAR] = useState<ARItem | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentNotes, setPaymentNotes] = useState('');

  const [form, setForm] = useState({
    ar_date: new Date().toISOString().slice(0, 10),
    customer_name: '',
    customer_type: '',
    due_date: '',
    notes: '',
    items: [emptyLineItem()] as ARLineItem[],
  });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  // Load City Ledger Types for dropdown & foreign relation
  useEffect(() => {
    async function loadCityLedgerTypes() {
      try {
        const res = await api.get('/city-ledger-types/lookup');
        if (res && (res.data || Array.isArray(res))) {
          setCityLedgerTypes(res.data || res);
        }
      } catch {
        try {
          const res2 = await api.get('/hotel-config/city-ledger-types/lookup');
          if (res2 && (res2.data || Array.isArray(res2))) {
            setCityLedgerTypes(res2.data || res2);
          }
        } catch {}
      }
    }
    loadCityLedgerTypes();
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (filterCustomerType) params.set('customer_type', filterCustomerType);
      if (search) params.set('search', search);
      const res = await api.get(`/finance/piutang?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch {} finally { setLoading(false); }
  }, [page, filterStatus, filterCustomerType, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const updateItem = (idx: number, field: keyof ARLineItem, value: any) => {
    const updated = [...form.items];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm({ ...form, items: updated });
  };

  const addItem = () => setForm({ ...form, items: [...form.items, emptyLineItem()] });
  const removeItem = (idx: number) => {
    if (form.items.length <= 1) { notify('Minimal 1 item', false); return; }
    setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  };

  const formTotal = form.items.reduce((s, i) => s + (i.qty * i.unit_price), 0);

  const handleSave = async () => {
    if (!form.customer_name) { notify('Nama pelanggan wajib diisi', false); return; }
    const validItems = form.items.filter(i => i.description && i.qty > 0 && i.unit_price > 0);
    if (validItems.length === 0) { notify('Minimal 1 item dengan data lengkap', false); return; }
    setSaving(true);
    try {
      const payload = {
        ar_date: form.ar_date,
        customer_name: form.customer_name,
        customer_type: form.customer_type || undefined,
        due_date: form.due_date || undefined,
        notes: form.notes,
        items: validItems,
      };
      await api.post('/finance/piutang', payload);
      setShowForm(false);
      setForm({ ar_date: new Date().toISOString().slice(0, 10), customer_name: '', customer_type: '', due_date: '', notes: '', items: [emptyLineItem()] });
      fetchData(); notify('Piutang berhasil dibuat');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const openPayment = (item: ARItem) => {
    setPaymentAR(item);
    setPaymentAmount(item.outstanding);
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentMethod('cash');
    setPaymentNotes('');
    setShowPayment(true);
  };

  const handlePayment = async () => {
    if (!paymentAR || paymentAmount <= 0) { notify('Jumlah pembayaran tidak valid', false); return; }
    if (paymentAmount > paymentAR.outstanding) { notify('Jumlah melebihi sisa tagihan', false); return; }
    setSaving(true);
    try {
      await api.post(`/finance/piutang/${paymentAR.id}/payment`, {
        amount: paymentAmount,
        payment_date: paymentDate,
        payment_method: paymentMethod,
        notes: paymentNotes,
      });
      setShowPayment(false); setPaymentAR(null);
      fetchData(); notify('Pembayaran berhasil dicatat');
    } catch (e: any) { notify(e?.message || 'Gagal pembayaran', false); } finally { setSaving(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat piutang..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Piutang (Accounts Receivable)</div>
          <div className="erp-topbar-sub">Kelola tagihan pelanggan & City Ledger Direct Billing</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <a
            href="/hotel/configuration/remerge-pay-rec"
            className="erp-btn"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}
            title="Konfigurasi Master Tipe City Ledger"
          >
            <Building2 size={13} color="#2563eb" />
            <span>Master City Ledger Types</span>
            <ExternalLink size={11} style={{ opacity: 0.6 }} />
          </a>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => {
              setForm({ ar_date: new Date().toISOString().slice(0, 10), customer_name: '', customer_type: '', due_date: '', notes: '', items: [emptyLineItem()] });
              setShowForm(true);
            }}>
              <Plus size={14} /> Buat Piutang
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor/pelanggan..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 190 }} value={filterCustomerType} onChange={e => { setFilterCustomerType(e.target.value); setPage(1); }}>
            <option value="">Semua Tipe Akun</option>
            {cityLedgerTypes.map(t => (
              <option key={t.id} value={t.alias}>
                [{t.alias}] {t.name}
              </option>
            ))}
          </select>
          <select className="erp-select" style={{ width: 160 }} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor AR</th>
                <th>Tanggal</th>
                <th>Pelanggan</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th style={{ textAlign: 'right' }}>Dibayar</th>
                <th style={{ textAlign: 'right' }}>Sisa</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th>Jatuh Tempo</th>
                <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada piutang.</p>
                </td></tr>
              ) : items.map(item => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                return (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.ar_number}</td>
                    <td style={{ fontSize: 12 }}>{item.ar_date}</td>
                    <td style={{ fontSize: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 500 }}>{item.customer_name}</span>
                        {item.customer_type && (
                          <span style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            letterSpacing: '0.02em'
                          }}>
                            {item.customer_type}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.total)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(item.paid_amount)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: item.outstanding > 0 ? '#dc2626' : '#16a34a', fontWeight: 600 }}>{fmt(item.outstanding)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ fontSize: 12 }}>{item.due_date || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      {item.outstanding > 0 && canUpdate && (
                        <button className="erp-btn-icon" onClick={() => openPayment(item)} title="Bayar"><CreditCard size={12} color="#16a34a" /></button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
              <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 680 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Buat Piutang Baru</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal *</label><input className="erp-input" type="date" value={form.ar_date} onChange={e => setForm({ ...form, ar_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Jatuh Tempo</label><input className="erp-input" type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Nama Pelanggan / Akun Direct Billing *</label>
                  <input
                    className="erp-input"
                    value={form.customer_name}
                    onChange={e => setForm({ ...form, customer_name: e.target.value })}
                    placeholder="Contoh: PT Telkom Indonesia / Booking.com"
                  />
                </div>
                <div className="erp-field" style={{ width: 240 }}>
                  <label className="erp-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tipe City Ledger</span>
                    <a href="/hotel/configuration/remerge-pay-rec" target="_blank" rel="noopener noreferrer" style={{ fontSize: 10, color: '#2563eb', textDecoration: 'none' }}>Kelola Master &rarr;</a>
                  </label>
                  <select
                    className="erp-select"
                    value={form.customer_type}
                    onChange={e => setForm({ ...form, customer_type: e.target.value })}
                  >
                    <option value="">-- Umum / Non Direct Billing --</option>
                    {cityLedgerTypes.map(t => (
                      <option key={t.id} value={t.alias}>
                        [{t.alias}] {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>

              <div style={{ marginTop: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label className="erp-label" style={{ margin: 0 }}>Item Tagihan</label>
                  <button className="erp-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={addItem}><Plus size={12} /> Tambah Item</button>
                </div>
                <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Deskripsi</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 80 }}>Qty</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 120 }}>Harga Satuan</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 120 }}>Subtotal</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid var(--border)', width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.items.map((item, idx) => (
                        <tr key={idx}>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ fontSize: 11 }} value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} placeholder="Deskripsi item" />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={1} value={item.qty} onChange={e => updateItem(idx, 'qty', parseInt(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', parseFloat(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', textAlign: 'right', fontFamily: 'monospace' }}>{fmt(item.qty * item.unit_price)}</td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>
                            <button className="erp-btn-icon" onClick={() => removeItem(idx)}><Trash2 size={12} color="var(--danger)" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                        <td colSpan={3} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>TOTAL</td>
                        <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(formTotal)}</td>
                        <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {showPayment && paymentAR && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowPayment(false)}>
          <div className="erp-drawer" style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Pembayaran Piutang</span>
              <button className="erp-btn-icon" onClick={() => setShowPayment(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div style={{ background: '#f8fafc', borderRadius: 'var(--radius)', padding: 12, marginBottom: 16, fontSize: 12 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{paymentAR.ar_number}</div>
                <div>Pelanggan: <strong>{paymentAR.customer_name}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span>Total: <strong>{fmt(paymentAR.total)}</strong></span>
                  <span>Sisa: <strong style={{ color: '#dc2626' }}>{fmt(paymentAR.outstanding)}</strong></span>
                </div>
              </div>
              <div className="erp-field"><label className="erp-label">Tanggal Bayar *</label><input className="erp-input" type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Jumlah Bayar *</label><input className="erp-input" type="number" min={0} max={paymentAR.outstanding} value={paymentAmount} onChange={e => setPaymentAmount(parseFloat(e.target.value) || 0)} /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Metode Bayar</label>
                <select className="erp-select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                  <option value="cash">Tunai</option>
                  <option value="bank_transfer">Transfer Bank</option>
                  <option value="e_wallet">E-Wallet</option>
                  <option value="giro">Giro</option>
                </select>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={paymentNotes} onChange={e => setPaymentNotes(e.target.value)} /></div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowPayment(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handlePayment} disabled={saving || paymentAmount <= 0 || paymentAmount > paymentAR.outstanding}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <CreditCard size={14} />} Bayar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
