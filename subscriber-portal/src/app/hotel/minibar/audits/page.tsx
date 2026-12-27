'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  GlassWater, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, X, Check, DollarSign, BedDouble, AlertTriangle, ShieldCheck,
  RotateCcw, ShieldAlert, FileText, ArrowRight, Receipt, User, Sparkles
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { journalNotice } from '@/lib/journalNotice';
import LoadingOverlay from '@/components/LoadingOverlay';

interface MinibarItem {
  id: string;
  item_code: string;
  item_name: string;
  category: string;
  selling_price: number;
  cost_price: number;
  unit: string;
}

interface AuditLineItem {
  id?: string;
  item_id: string;
  item_code: string;
  item_name: string;
  category: string;
  par_quantity: number;
  physical_quantity: number;
  consumed_quantity: number;
  unit_price: number;
  total_price: number;
}

interface MinibarAudit {
  id: string;
  audit_number: string;
  audit_date: string;
  room_number: string;
  reservation_id?: string;
  folio_id?: string;
  payment_method?: string | null;
  audited_by_user?: string;
  status: 'POSTED' | 'DISPUTED' | 'REVERSED';
  total_consumption_amount: number;
  service_charge: number;
  tax_pb1: number;
  grand_total_billed: number;
  is_departure_check: boolean;
  dispute_reason?: string;
  notes?: string;
  created_at: string;
}

interface RoomStatusInfo {
  room_number: string;
  room_type_name: string;
  is_occupied: boolean;
  guest_name?: string;
  reservation_id?: string;
  folio_id?: string;
  folio_no?: string;
  folio_balance?: number;
  default_items?: Array<{
    item_id: string;
    item_code: string;
    item_name: string;
    category: string;
    selling_price: number;
    unit: string;
    par_quantity: number;
  }>;
}

export default function MinibarAuditsPage() {
  const [loading, setLoading] = useState(true);
  const [audits, setAudits] = useState<MinibarAudit[]>([]);
  const [items, setItems] = useState<MinibarItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Right Slider Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'view'>('create');
  const [selectedAudit, setSelectedAudit] = useState<MinibarAudit | null>(null);
  const [selectedAuditItems, setSelectedAuditItems] = useState<AuditLineItem[]>([]);

  // Dispute & Reverse Modal State
  const [disputeModalAudit, setDisputeModalAudit] = useState<MinibarAudit | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  // Form State
  const [roomNumber, setRoomNumber] = useState('');
  const [auditedByUser, setAuditedByUser] = useState('Staff Minibar');
  const [isDepartureCheck, setIsDepartureCheck] = useState(false);
  const [notes, setNotes] = useState('');
  const [auditLines, setAuditLines] = useState<
    Array<{ item_id: string; par_quantity: number; physical_quantity: number }>
  >([]);

  // Room status & occupant info
  const [roomStatusInfo, setRoomStatusInfo] = useState<RoomStatusInfo | null>(null);
  const [loadingRoomStatus, setLoadingRoomStatus] = useState(false);

  const [payingAudit, setPayingAudit] = useState<MinibarAudit | null>(null);
  const [payMethod, setPayMethod] = useState('Cash');
  const [paymentBusy, setPaymentBusy] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, iRes] = await Promise.all([
        api.get('/hotel/minibar/audits'),
        api.get('/hotel/minibar/items'),
      ]);
      setAudits(aRes || []);
      setItems(iRes || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat data audit minibar', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const fetchRoomStatus = async (rNum: string) => {
    if (!rNum.trim()) {
      setRoomStatusInfo(null);
      return;
    }
    setLoadingRoomStatus(true);
    try {
      const res = await api.get(`/hotel/minibar/room-status/${encodeURIComponent(rNum.trim())}`);
      setRoomStatusInfo(res);
      // Auto populate default par items if configured for this room type
      if (res?.default_items && res.default_items.length > 0) {
        const lines = res.default_items.map((it: any) => ({
          item_id: it.item_id,
          par_quantity: it.par_quantity,
          physical_quantity: it.par_quantity,
        }));
        setAuditLines(lines);
      }
    } catch (e) {
      setRoomStatusInfo(null);
    } finally {
      setLoadingRoomStatus(false);
    }
  };

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setSelectedAudit(null);
    setRoomNumber('101');
    setAuditedByUser('Staff Minibar');
    setIsDepartureCheck(false);
    setNotes('');

    // Pre-populate audit lines from active catalog
    const initialLines = items.map(it => ({
      item_id: it.id,
      par_quantity: 2,
      physical_quantity: 2,
    }));
    setAuditLines(initialLines);
    setIsDrawerOpen(true);
    fetchRoomStatus('101');
  };

  const openViewDrawer = async (audit: MinibarAudit) => {
    setSelectedAudit(audit);
    setDrawerMode('view');
    try {
      const detail = await api.get(`/hotel/minibar/audits/${audit.id}`);
      setSelectedAuditItems(detail?.items || []);
    } catch (err) {
      console.error(err);
    }
    setIsDrawerOpen(true);
  };

  const handleLinePhysicalChange = (itemId: string, physicalQty: number) => {
    setAuditLines(prev =>
      prev.map(line =>
        line.item_id === itemId ? { ...line, physical_quantity: Math.max(0, physicalQty) } : line
      )
    );
  };

  // Live calculation for create form
  const computedLines = auditLines.map(line => {
    const item = items.find(i => i.id === line.item_id);
    const consumed = Math.max(0, line.par_quantity - line.physical_quantity);
    const price = item ? Number(item.selling_price) : 0;
    return {
      ...line,
      item,
      consumed,
      subtotal: consumed * price,
    };
  });

  const totalConsumption = computedLines.reduce((acc, l) => acc + l.subtotal, 0);
  const serviceCharge = Math.round(totalConsumption * 0.10);
  const taxPb1 = Math.round((totalConsumption + serviceCharge) * 0.10);
  const grandTotal = totalConsumption + serviceCharge + taxPb1;

  const handleSaveAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomNumber.trim()) {
      notify('Nomor kamar wajib diisi', false);
      return;
    }

    try {
      const payload = {
        room_number: roomNumber.trim(),
        audited_by_user: auditedByUser,
        is_departure_check: isDepartureCheck,
        notes: notes || undefined,
        items: auditLines.map(l => ({
          item_id: l.item_id,
          par_quantity: l.par_quantity,
          physical_quantity: l.physical_quantity,
        })),
      };

      const res = await api.post('/hotel/minibar/audits', payload);
      if (res?.posted_to_folio) {
        notify(`Audit Room ${roomNumber} berhasil disimpan & OTOMATIS dibebankan ke Folio Tamu!`);
      } else {
        notify(`Audit Room ${roomNumber} berhasil disimpan.`);
      }
      setIsDrawerOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan audit minibar', false);
    }
  };

  const handleDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeModalAudit || !disputeReason.trim()) return;
    try {
      await api.post(`/hotel/minibar/audits/${disputeModalAudit.id}/dispute`, {
        dispute_reason: disputeReason.trim(),
      });
      notify('Audit ditandai sebagai DISPUTED / Disanggah Tamu');
      setDisputeModalAudit(null);
      setDisputeReason('');
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal mengubah status', false);
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingAudit) return;
    setPaymentBusy(true);
    try {
      const res = await api.post<{ message: string; journal_pending: string | null }>(
        `/hotel/minibar/audits/${payingAudit.id}/direct-payment`, { payment_method: payMethod });
      notify(res.message + journalNotice(res), !res.journal_pending);
      setPayingAudit(null);
      loadData();
    } catch (err) {
      notify(apiErrorMessage(err, 'Pembayaran minibar gagal disimpan.'), false);
    } finally {
      setPaymentBusy(false);
    }
  };

  const handleReverse = async (audit: MinibarAudit) => {
    if (!confirm(`Batalkan dan REVERSE tagihan audit ${audit.audit_number} sebesar Rp ${Number(audit.grand_total_billed).toLocaleString('id-ID')}?`)) return;
    try {
      await api.post(`/hotel/minibar/audits/${audit.id}/reverse`, {});
      notify('Tagihan minibar berhasil di-reverse pada folio!');
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal mereverse audit', false);
    }
  };

  const filtered = audits.filter(a => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (a.room_number || '').toLowerCase().includes(q) ||
      (a.audit_number || '').toLowerCase().includes(q) ||
      (a.audited_by_user ? a.audited_by_user.toLowerCase().includes(q) : false);
    const matchStatus = !statusFilter || a.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GlassWater size={18} color="var(--brand)" />
            <span>In-Room Minibar Audits &amp; Billing</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Minibar Management &middot; Pemeriksaan fisik minibar kamar, posting otomatis ke folio tamu, &amp; departure checkout check
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
            <Plus size={14} />
            <span>Pemeriksaan Minibar Kamar</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Filter bar */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 260 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Cari kamar, nomor audit, pemeriksa..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 160 }}
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="">Semua Status</option>
                <option value="POSTED">POSTED (Masuk Folio)</option>
                <option value="DISPUTED">DISPUTED (Disanggah)</option>
                <option value="REVERSED">REVERSED (Dibatalkan)</option>
              </select>
            </div>
            <button className="erp-btn" onClick={loadData} title="Refresh">
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* AUDITS TABLE */}
        <div className="erp-card">
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Audit</th>
                  <th>Kamar &amp; Tanggal</th>
                  <th>Petugas Pemeriksa</th>
                  <th>Tipe Pemeriksaan</th>
                  <th>Folio Tamu</th>
                  <th style={{ textAlign: 'right' }}>Konsumsi (Net)</th>
                  <th style={{ textAlign: 'right' }}>Total Tagihan (+Pjk)</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary, #64748b)' }}>
                      Belum ada data pemeriksaan minibar.
                    </td>
                  </tr>
                ) : (
                  filtered.map(a => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>
                        {a.audit_number}
                      </td>
                      <td>
                        <div style={{ fontWeight: 800 }}>Kamar {a.room_number}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)' }}>{a.audit_date}</div>
                      </td>
                      <td>{a.audited_by_user || 'Minibar Staff'}</td>
                      <td>
                        {a.is_departure_check ? (
                          <span className="chip chip-warning" style={{ fontSize: 10 }}>
                            DEPARTURE CHECKOUT
                          </span>
                        ) : (
                          <span className="chip chip-neutral" style={{ fontSize: 10 }}>
                            DAILY IN-ROOM
                          </span>
                        )}
                      </td>
                      <td>
                        {a.folio_id ? (
                          <Link
                            href={`/hotel/folios?search=${encodeURIComponent(a.room_number)}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              color: 'var(--brand, #2563eb)',
                              background: 'rgba(37,99,235,0.08)',
                              border: '1px solid rgba(37,99,235,0.2)',
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 600,
                              textDecoration: 'none',
                            }}
                            title={`Buka Buku Folio Kamar ${a.room_number}`}
                          >
                            <Receipt size={12} />
                            <span>Folio Aktif</span>
                          </Link>
                        ) : (
                          <span className={`chip ${a.payment_method ? 'chip-success' : 'chip-neutral'}`} style={{ fontSize: 10 }}>
                            {a.payment_method ? `Dibayar ${a.payment_method}` : 'Tanpa folio'}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        Rp {Number(a.total_consumption_amount).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 800, color: '#2563eb' }}>
                        Rp {Number(a.grand_total_billed).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`chip ${
                            a.status === 'POSTED'
                              ? 'chip-success'
                              : a.status === 'REVERSED'
                              ? 'chip-danger'
                              : 'chip-warning'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={() => openViewDrawer(a)}
                            title="Lihat Detail Pemeriksaan"
                          >
                            <Eye size={13} />
                          </button>
                          {a.folio_id && (
                            <Link
                              href={`/hotel/folios?search=${encodeURIComponent(a.room_number)}`}
                              className="erp-btn-icon erp-btn-icon-primary"
                              title="Buka Folio Tamu di Sistem PMS"
                            >
                              <Receipt size={13} />
                            </Link>
                          )}
                          {a.status === 'POSTED' && !a.folio_id && !a.payment_method && Number(a.grand_total_billed) > 0 && (
                            <button type="button" className="erp-btn erp-btn-sm erp-btn-primary" onClick={() => setPayingAudit(a)}>
                              Bayar
                            </button>
                          )}
                          {a.status === 'POSTED' && Number(a.grand_total_billed) > 0 && (
                            <>
                              <button
                                type="button"
                                className="erp-btn-icon erp-btn-icon-warning"
                                onClick={() => {
                                  setDisputeModalAudit(a);
                                  setDisputeReason('');
                                }}
                                title="Sanggah / Dispute Tamu"
                              >
                                <ShieldAlert size={13} />
                              </button>
                              <button
                                type="button"
                                className="erp-btn-icon erp-btn-icon-danger"
                                onClick={() => handleReverse(a)}
                                title="Reverse Tagihan Folio"
                              >
                                <RotateCcw size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {payingAudit && (
        <div className="erp-modal-overlay" onClick={() => setPayingAudit(null)}>
          <form className="erp-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()} onSubmit={handlePay}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Bayar minibar kamar {payingAudit.room_number}</div>
              <button type="button" className="erp-modal-close" aria-label="Tutup" onClick={() => setPayingAudit(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 13 }}>
                {payingAudit.audit_number}: Rp {Number(payingAudit.grand_total_billed).toLocaleString('id-ID')} termasuk service dan pajak.
              </div>
              <div className="erp-field">
                <label className="erp-label" htmlFor="minibar-method">Cara bayar</label>
                <select id="minibar-method" className="erp-select" value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                  <option value="Cash">Tunai</option>
                  <option value="EDC Debit">Kartu debit</option>
                  <option value="EDC Kredit">Kartu kredit</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Bank Transfer">Transfer bank</option>
                </select>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn erp-btn-secondary" disabled={paymentBusy} onClick={() => setPayingAudit(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={paymentBusy}>{paymentBusy ? 'Menyimpan…' : 'Simpan pembayaran'}</button>
            </div>
          </form>
        </div>
      )}

      {/* 95% RIGHT SLIDER DRAWER FOR CREATE & VIEW AUDIT */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div
            className="erp-drawer"
            style={{ width: '95vw', maxWidth: '1280px' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb' }}>
                  <GlassWater size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    {drawerMode === 'create'
                      ? 'Formulir Pemeriksaan Fisik Minibar Kamar'
                      : `Detail Audit Minibar #${selectedAudit?.audit_number} (Kamar ${selectedAudit?.room_number})`}
                  </h2>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary, #64748b)', margin: 0 }}>
                    Perhitungan otomatis selisih fisik vs par stock &amp; langsung posting ke tagihan folio
                  </p>
                </div>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsDrawerOpen(false)} title="Tutup Slider">
                <X size={18} />
              </button>
            </div>

            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
              {drawerMode === 'view' && selectedAudit ? (
                /* VIEW AUDIT DETAILS */
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20 }}>
                  <div className="erp-card" style={{ padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #e2e8f0', paddingBottom: 12, marginBottom: 16 }}>
                      <div>
                        <div style={{ fontSize: 20, fontWeight: 900 }}>Kamar {selectedAudit.room_number}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>Pemeriksa: {selectedAudit.audited_by_user} &bull; {selectedAudit.audit_date}</div>
                      </div>
                      <span className={`chip ${selectedAudit.status === 'POSTED' ? 'chip-success' : selectedAudit.status === 'REVERSED' ? 'chip-danger' : 'chip-warning'}`}>
                        {selectedAudit.status}
                      </span>
                    </div>

                    <table className="erp-table" style={{ fontSize: 12 }}>
                      <thead>
                        <tr>
                          <th>Item Minibar</th>
                          <th style={{ textAlign: 'center' }}>Par</th>
                          <th style={{ textAlign: 'center' }}>Fisik</th>
                          <th style={{ textAlign: 'center' }}>Konsumsi</th>
                          <th style={{ textAlign: 'right' }}>Harga Satuan</th>
                          <th style={{ textAlign: 'right' }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedAuditItems.map(it => (
                          <tr key={it.id || it.item_id}>
                            <td>
                              <strong>{it.item_name}</strong>
                              <div style={{ fontSize: 10, color: '#64748b' }}>{it.item_code}</div>
                            </td>
                            <td style={{ textAlign: 'center' }}>{it.par_quantity}</td>
                            <td style={{ textAlign: 'center' }}>{it.physical_quantity}</td>
                            <td style={{ textAlign: 'center', fontWeight: 700, color: it.consumed_quantity > 0 ? '#ef4444' : '#64748b' }}>
                              {it.consumed_quantity}
                            </td>
                            <td style={{ textAlign: 'right' }}>Rp {it.unit_price.toLocaleString('id-ID')}</td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>Rp {it.total_price.toLocaleString('id-ID')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {selectedAudit.dispute_reason && (
                      <div style={{ marginTop: 16, background: '#fef2f2', border: '1px solid #fecaca', padding: 12, borderRadius: 8, color: '#991b1b', fontSize: 12 }}>
                        <strong>Alasan Sanggahan Tamu (Dispute):</strong> {selectedAudit.dispute_reason}
                      </div>
                    )}
                  </div>

                  {/* SUMMARY & ACTIONS */}
                  <div className="erp-card" style={{ padding: 20, height: 'fit-content' }}>
                    <h4 style={{ fontSize: 15, fontWeight: 800, marginBottom: 14 }}>Rincian Tagihan Folio</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Konsumsi Barang (Net):</span>
                        <span>Rp {Number(selectedAudit.total_consumption_amount).toLocaleString('id-ID')}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Service Charge (10%):</span>
                        <span>Rp {Number(selectedAudit.service_charge).toLocaleString('id-ID')}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Pajak PB1 (10%):</span>
                        <span>Rp {Number(selectedAudit.tax_pb1).toLocaleString('id-ID')}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 16, borderTop: '2px solid #0f172a', paddingTop: 8, marginTop: 4 }}>
                        <span>TOTAL DITAGIHKAN:</span>
                        <span style={{ color: '#2563eb' }}>Rp {Number(selectedAudit.grand_total_billed).toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {selectedAudit.folio_id && (
                        <div style={{ padding: 12, borderRadius: 8, background: 'rgba(37,99,235,0.06)', border: '1px solid rgba(37,99,235,0.2)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#2563eb', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                            <Receipt size={15} />
                            <span>Terhubung dengan Folio Tamu</span>
                          </div>
                          <p style={{ fontSize: 11.5, color: '#64748b', margin: '0 0 10px 0' }}>
                            Tagihan konsumsi minibar ini otomatis dibukukan pada Folio Kamar {selectedAudit.room_number}.
                          </p>
                          <Link
                            href={`/hotel/folios?search=${encodeURIComponent(selectedAudit.room_number)}`}
                            className="erp-btn erp-btn-sm erp-btn-primary"
                            style={{ width: '100%', justifyContent: 'center' }}
                          >
                            <Receipt size={14} />
                            <span>Buka Buku Folio Kamar {selectedAudit.room_number}</span>
                          </Link>
                        </div>
                      )}

                      {selectedAudit.status === 'POSTED' && Number(selectedAudit.grand_total_billed) > 0 && (
                        <button
                          className="erp-btn"
                          style={{ color: '#ef4444', borderColor: '#ef4444', justifyContent: 'center' }}
                          onClick={() => handleReverse(selectedAudit)}
                        >
                          <RotateCcw size={15} />
                          <span>Batalkan &amp; Reverse Tagihan Folio</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* CREATE AUDIT FORM */
                <form onSubmit={handleSaveAudit}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.75fr', gap: 20 }}>
                    {/* LEFT: ROOM PAR VS PHYSICAL CHECKLIST */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div className="erp-card" style={{ padding: 16 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                          <div className="erp-field">
                            <label className="erp-label">Nomor Kamar *</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="contoh: 101, 204..."
                              value={roomNumber}
                              onChange={e => {
                                const val = e.target.value;
                                setRoomNumber(val);
                                fetchRoomStatus(val);
                              }}
                              required
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Petugas Pemeriksa</label>
                            <input
                              type="text"
                              className="erp-input"
                              value={auditedByUser}
                              onChange={e => setAuditedByUser(e.target.value)}
                            />
                          </div>
                          <div className="erp-field" style={{ display: 'flex', alignItems: 'center', paddingTop: 20 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                              <input
                                type="checkbox"
                                checked={isDepartureCheck}
                                onChange={e => setIsDepartureCheck(e.target.checked)}
                              />
                              <span>Pemeriksaan Tamu Checkout</span>
                            </label>
                          </div>
                        </div>

                        {/* LIVE OCCUPANCY & FOLIO STATUS BANNER */}
                        {roomStatusInfo && (
                          <div
                            style={{
                              marginTop: 14,
                              padding: '10px 14px',
                              borderRadius: 8,
                              background: roomStatusInfo.is_occupied ? 'rgba(37,99,235,0.06)' : 'var(--bg-secondary, #f1f5f9)',
                              border: `1px solid ${roomStatusInfo.is_occupied ? 'rgba(37,99,235,0.25)' : 'var(--border, #cbd5e1)'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: 10,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div
                                style={{
                                  padding: 6,
                                  borderRadius: 6,
                                  background: roomStatusInfo.is_occupied ? 'rgba(37,99,235,0.15)' : 'rgba(100,116,139,0.15)',
                                  color: roomStatusInfo.is_occupied ? '#2563eb' : '#64748b',
                                }}
                              >
                                {roomStatusInfo.is_occupied ? <User size={16} /> : <BedDouble size={16} />}
                              </div>
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 700 }}>
                                  {roomStatusInfo.is_occupied ? (
                                    <>
                                      <span>Tamu In-House: </span>
                                      <span style={{ color: '#2563eb' }}>{roomStatusInfo.guest_name}</span>
                                      <span style={{ color: '#64748b', fontWeight: 500, fontSize: 11.5 }}>
                                        {' '}&bull; Tipe: {roomStatusInfo.room_type_name}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span>Kamar Kosong (Vacant)</span>
                                      <span style={{ color: '#64748b', fontWeight: 500, fontSize: 11.5 }}>
                                        {' '}&bull; Tipe: {roomStatusInfo.room_type_name}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                                  {roomStatusInfo.is_occupied ? (
                                    <>
                                      Folio Aktif: <strong>{roomStatusInfo.folio_no || 'Tersedia'}</strong> &bull; Saldo Folio Saat Ini: Rp {Number(roomStatusInfo.folio_balance || 0).toLocaleString('id-ID')} &bull; Tagihan konsumsi otomatis dibebankan.
                                    </>
                                  ) : (
                                    <>Tidak ada tamu menginap. Hasil audit minibar tidak didebitkan ke buku tamu.</>
                                  )}
                                </div>
                              </div>
                            </div>

                            {roomStatusInfo.default_items && roomStatusInfo.default_items.length > 0 && (
                              <button
                                type="button"
                                className="erp-btn erp-btn-sm"
                                style={{ background: '#fff', fontSize: 11 }}
                                onClick={() => {
                                  const lines = roomStatusInfo.default_items!.map((it: any) => ({
                                    item_id: it.item_id,
                                    par_quantity: it.par_quantity,
                                    physical_quantity: it.par_quantity,
                                  }));
                                  setAuditLines(lines);
                                  notify(`Par standar tipe ${roomStatusInfo.room_type_name} dimuat ulang (${lines.length} items)`);
                                }}
                                title="Muat ulang par standar item tipe kamar ini"
                              >
                                <Sparkles size={12} style={{ color: '#2563eb' }} />
                                <span>Gunakan Par Standar ({roomStatusInfo.default_items.length} Item)</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="erp-card" style={{ padding: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>
                            Hitung Fisik Minibar Kamar (Par Stock vs Sisa Fisik)
                          </h3>
                          <span style={{ fontSize: 11.5, color: '#64748b' }}>
                            {computedLines.length} Item Katalog Minibar
                          </span>
                        </div>
                        <table className="erp-table" style={{ fontSize: 12.5 }}>
                          <thead>
                            <tr>
                              <th>Item Minibar</th>
                              <th style={{ width: 80, textAlign: 'center' }}>Par Standar</th>
                              <th style={{ width: 100, textAlign: 'center' }}>Sisa Fisik</th>
                              <th style={{ width: 90, textAlign: 'center' }}>Konsumsi</th>
                              <th style={{ width: 110, textAlign: 'right' }}>Tarif</th>
                              <th style={{ width: 110, textAlign: 'right' }}>Subtotal</th>
                            </tr>
                          </thead>
                          <tbody>
                            {computedLines.map(line => (
                              <tr key={line.item_id}>
                                <td>
                                  <strong>{line.item?.item_name}</strong>
                                  <div style={{ fontSize: 10.5, color: '#64748b' }}>
                                    {line.item?.item_code} &bull; {line.item?.unit}
                                  </div>
                                </td>
                                <td style={{ textAlign: 'center', fontWeight: 600 }}>
                                  {line.par_quantity}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                  <input
                                    type="number"
                                    className="erp-input"
                                    style={{ width: 65, textAlign: 'center', padding: '4px 6px' }}
                                    min={0}
                                    max={line.par_quantity}
                                    value={line.physical_quantity}
                                    onChange={e => handleLinePhysicalChange(line.item_id, Number(e.target.value))}
                                  />
                                </td>
                                <td style={{ textAlign: 'center', fontWeight: 800, color: line.consumed > 0 ? '#ef4444' : '#64748b' }}>
                                  {line.consumed}
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  Rp {Number(line.item?.selling_price || 0).toLocaleString('id-ID')}
                                </td>
                                <td style={{ textAlign: 'right', fontWeight: 700 }}>
                                  Rp {line.subtotal.toLocaleString('id-ID')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* RIGHT: BILLING TOTALS & CONFIRMATION */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div className="erp-card" style={{ padding: 16, background: 'var(--bg-secondary, #f8fafc)' }}>
                        <h4 style={{ fontSize: 14, fontWeight: 800, marginBottom: 12 }}>Ringkasan Tagihan Minibar</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Total Konsumsi (Net):</span>
                            <span>Rp {totalConsumption.toLocaleString('id-ID')}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Service Charge (10%):</span>
                            <span>Rp {serviceCharge.toLocaleString('id-ID')}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Pajak Restoran PB1 (10%):</span>
                            <span>Rp {taxPb1.toLocaleString('id-ID')}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 16, borderTop: '2px solid #0f172a', paddingTop: 8, marginTop: 4 }}>
                            <span>TOTAL POSTING FOLIO:</span>
                            <span style={{ color: '#2563eb' }}>Rp {grandTotal.toLocaleString('id-ID')}</span>
                          </div>
                        </div>

                        <div className="erp-field" style={{ marginTop: 14 }}>
                          <label className="erp-label">Catatan Tambahan</label>
                          <textarea
                            className="erp-input"
                            rows={3}
                            placeholder="Catatan kondisi minibar atau request tamu..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                          />
                        </div>

                        <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ flex: 1 }}
                            onClick={() => setIsDrawerOpen(false)}
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="erp-btn erp-btn-primary"
                            style={{ flex: 1.5, justifyContent: 'center' }}
                          >
                            <Check size={16} />
                            <span>Simpan &amp; Posting Folio</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DISPUTE MODAL */}
      {disputeModalAudit && (
        <div className="erp-modal-overlay" onClick={() => setDisputeModalAudit(null)}>
          <div className="erp-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>
                Sanggahan Tamu (Dispute Minibar)
              </h3>
              <button className="erp-modal-close" onClick={() => setDisputeModalAudit(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleDispute}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ fontSize: 12.5, color: '#64748b', margin: 0 }}>
                  Tamu kamar {disputeModalAudit.room_number} menyanggah konsumsi minibar pada audit{' '}
                  <strong>{disputeModalAudit.audit_number}</strong>.
                </p>
                <div className="erp-field">
                  <label className="erp-label">Alasan Sanggahan Tamu *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Contoh: Tamu mengaku tidak mengonsumsi bir, botol sudah kosong saat check-in..."
                    value={disputeReason}
                    onChange={e => setDisputeReason(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setDisputeModalAudit(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ background: '#f59e0b' }}>
                  Tandai Disputed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
