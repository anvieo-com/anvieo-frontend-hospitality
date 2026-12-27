'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ListChecks, Plus, RefreshCw, Search, CheckCircle, AlertCircle,
  CheckCheck, Check, Slash, Layers, ArrowRight, ShieldAlert,
  AlertTriangle, Inbox, Eye, Edit2, Trash2
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { supplyNotice } from '@/components/hotel/LaundrySupplies';
import DailyLinenDrawer from '@/components/hotel/laundry/DailyLinenDrawer';

interface DailyLinenRecord {
  id: string;
  linen_sheet_no: string;
  issue_date: string;
  item_id: string;
  item_code: string;
  item_name: string;
  category_name: string;
  issued_quantity: number;
  received_quantity: number;
  damaged_quantity: number;
  pending_quantity: number;
  status: 'ISSUED' | 'PARTIALLY_RECEIVED' | 'COMPLETED' | 'VOID';
  remarks?: string;
  void_reason?: string;
  created_by_user?: string;
  received_at?: string;
  received_by?: string;
}

function DailyLinenListContent({ defaultCreateOpen }: { defaultCreateOpen?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Form Drawer State
  const [isFormDrawerOpen, setIsFormDrawerOpen] = useState(() => {
    return !!defaultCreateOpen || searchParams?.get('create') === '1' || searchParams?.get('create') === 'true';
  });

  const [records, setRecords] = useState<DailyLinenRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // View modal
  const [viewLinenRecord, setViewLinenRecord] = useState<DailyLinenRecord | null>(null);

  // Modals
  const [receiveModalRecord, setReceiveModalRecord] = useState<DailyLinenRecord | null>(null);
  const [receiveQty, setReceiveQty] = useState<number>(0);
  const [damagedQty, setDamagedQty] = useState<number>(0);
  const [receiveRemarks, setReceiveRemarks] = useState('');
  const [processingReceive, setProcessingReceive] = useState(false);

  const [voidModalRecord, setVoidModalRecord] = useState<DailyLinenRecord | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [processingVoid, setProcessingVoid] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), ok ? 4000 : 8000);
  };

  const fetchLinens = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/daily-linen');
      setRecords(data || []);
    } catch (err: any) {
      console.error('Failed to load daily linen records:', err);
      notify(err?.message || 'Gagal memuat sirkulasi linen harian.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLinens();
  }, []);

  const filtered = useMemo(() => {
    return records.filter(r => {
      const mSearch = search === '' ||
        r.linen_sheet_no.toLowerCase().includes(search.toLowerCase()) ||
        r.item_name.toLowerCase().includes(search.toLowerCase());
      const mStatus = statusFilter === '' || r.status === statusFilter;
      return mSearch && mStatus;
    });
  }, [records, search, statusFilter]);

  // Receive All on sheet
  const handleReceiveAllSheet = async (record: DailyLinenRecord) => {
    try {
      const res = await api.post(`/hotel/laundry/daily-linen/${record.id}/receive-all`, {});
      notify((res?.message || 'Seluruh linen pada lembar ini berhasil diterima bersih (Receive All)!') + supplyNotice(res), !supplyNotice(res));
      fetchLinens();
    } catch (err: any) {
      notify(err?.message || 'Gagal memproses Receive All.', false);
    }
  };

  // Open Receive Single Modal
  const handleOpenReceiveModal = (record: DailyLinenRecord) => {
    setReceiveModalRecord(record);
    setReceiveQty(record.pending_quantity > 0 ? record.pending_quantity : record.issued_quantity);
    setDamagedQty(record.damaged_quantity || 0);
    setReceiveRemarks(record.remarks || '');
  };

  // Execute Receive Single
  const handleExecuteReceive = async () => {
    if (!receiveModalRecord) return;
    setProcessingReceive(true);
    try {
      const res = await api.post(`/hotel/laundry/daily-linen/${receiveModalRecord.id}/receive`, {
        received_quantity: receiveQty,
        damaged_quantity: damagedQty,
        remarks: receiveRemarks
      });
      notify((res?.message || 'Penerimaan linen berhasil diperbarui.') + supplyNotice(res), !supplyNotice(res));
      setReceiveModalRecord(null);
      fetchLinens();
    } catch (err: any) {
      notify(err?.message || 'Gagal memproses penerimaan.', false);
    } finally {
      setProcessingReceive(false);
    }
  };

  // Execute Void
  const handleExecuteVoid = async () => {
    if (!voidModalRecord) return;
    if (voidReason.trim().length < 10) {
      notify('Alasan pembatalan (VOID) wajib minimal 10 karakter.', false);
      return;
    }
    setProcessingVoid(true);
    try {
      const res = await api.post(`/hotel/laundry/daily-linen/${voidModalRecord.id}/void`, {
        void_reason: voidReason.trim()
      });
      notify(res?.message || 'Lembar sirkulasi linen berhasil di-VOID.');
      setVoidModalRecord(null);
      setVoidReason('');
      fetchLinens();
    } catch (err: any) {
      notify(err?.message || 'Gagal membatalkan baris linen.', false);
    } finally {
      setProcessingVoid(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat daftar Daily Linen..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ListChecks size={18} color="var(--brand, #2563eb)" />
            <span>Daftar Sirkulasi Daily Linen (Daily Linen List)</span>
          </div>
          <div className="erp-topbar-sub">
            Tata Graha &middot; Laundry &middot; Rekonsiliasi Cucian Bersih, Kerusakan Linen (Tear &amp; Wear) &amp; Receive All
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchLinens} title="Refresh">
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ fontWeight: 700 }}
            onClick={() => setIsFormDrawerOpen(true)}
          >
            <Plus size={14} /> Serahkan Linen Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* KPI Mini Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total Lembar Sirkulasi</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {new Set(records.map(r => r.linen_sheet_no)).size} Lembar
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>Pencatatan Harian</div>
          </div>

          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total Kotor Diserahkan</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#3b82f6', marginTop: 4 }}>
              {records.reduce((acc, r) => acc + r.issued_quantity, 0)} Pcs
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Sprei, Handuk, Bantal</div>
          </div>

          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Bersih Diterima Kembali</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
              {records.reduce((acc, r) => acc + r.received_quantity, 0)} Pcs
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>Siap Pakai di Kamar</div>
          </div>

          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Linen Afkir / Rusak</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#ef4444', marginTop: 4 }}>
              {records.reduce((acc, r) => acc + r.damaged_quantity, 0)} Pcs
            </div>
            <div style={{ fontSize: 11, color: '#ef4444', marginTop: 2, fontWeight: 600 }}>Tear &amp; Wear Tercatat</div>
          </div>
        </div>

        {/* Filter */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari No. Lembar Linen (LIN-...) atau Nama Item..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 190 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">Semua Status Sirkulasi</option>
            <option value="ISSUED">Issued (Diserahkan Kotor)</option>
            <option value="PARTIALLY_RECEIVED">Partially Received (Diterima Sebagian)</option>
            <option value="COMPLETED">Completed (Selesai Diterima)</option>
            <option value="VOID">Void (Dibatalkan)</option>
          </select>
        </div>

        {/* Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Tabel Rekonsiliasi Sirkulasi Linen ({filtered.length} Baris)</span>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Klik 'Receive All' untuk konfirmasi penerimaan seluruh lembar &middot; 'Receive' untuk per baris
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>Lembar &amp; Tanggal</th>
                  <th>Item Linen &amp; Kategori</th>
                  <th style={{ minWidth: 230 }}>Rekapitulasi Kuantitas (Pcs)</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 230, textAlign: 'center', whiteSpace: 'nowrap' }}>Aksi Rekonsiliasi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Tidak ada catatan sirkulasi linen yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map(row => (
                    <tr key={row.id} style={{ opacity: row.status === 'VOID' ? 0.6 : 1 }}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>
                          {row.linen_sheet_no}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>{row.issue_date}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12.5 }}>{row.item_name}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                          Kode: {row.item_code} &middot; {row.category_name}
                          {row.remarks && <span style={{ color: '#f59e0b', marginLeft: 6 }}>({row.remarks})</span>}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 11.5, flexWrap: 'wrap' }}>
                          <span className="chip" style={{ fontSize: 10 }}>Kotor: <strong>{row.issued_quantity}</strong></span>
                          <span className="chip chip-success" style={{ fontSize: 10 }}>Bersih: <strong>{row.received_quantity}</strong></span>
                          {row.damaged_quantity > 0 && (
                            <span className="chip chip-danger" style={{ fontSize: 10 }}>Afkir: <strong>{row.damaged_quantity}</strong></span>
                          )}
                          <span className="chip chip-warning" style={{ fontSize: 10 }}>Sisa: <strong>{row.pending_quantity}</strong></span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`chip ${
                            row.status === 'COMPLETED'
                              ? 'chip-success'
                              : row.status === 'PARTIALLY_RECEIVED'
                              ? 'chip-warning'
                              : row.status === 'VOID'
                              ? 'chip-danger'
                              : 'chip-info'
                          }`}
                        >
                          {row.status === 'COMPLETED'
                            ? 'Completed'
                            : row.status === 'PARTIALLY_RECEIVED'
                            ? 'Sebagian'
                            : row.status === 'VOID'
                            ? 'Void'
                            : 'Issued'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 5, justifyContent: 'center', alignItems: 'center' }}>
                          <button
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: '3px 7px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            onClick={() => setViewLinenRecord(row)}
                            title="Lihat Detail Lembar Linen"
                          >
                            <Eye size={11} /> View
                          </button>
                          {row.status !== 'COMPLETED' && row.status !== 'VOID' && (
                            <>
                              <button
                                className="erp-btn"
                                style={{ padding: '3px 7px', fontSize: 11, borderColor: '#10b981', color: '#10b981', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                title="Terima Semua Linen pada Lembar Ini (Receive All)"
                                onClick={() => handleReceiveAllSheet(row)}
                              >
                                <CheckCheck size={11} /> All
                              </button>
                              <button
                                className="erp-btn"
                                style={{ padding: '3px 8px', fontSize: 11, background: '#10b981', color: '#fff', border: 'none', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                title="Terima Kuantitas Tertentu / Catat Rusak"
                                onClick={() => handleOpenReceiveModal(row)}
                              >
                                <Check size={11} /> Receive
                              </button>
                            </>
                          )}

                          {row.status !== 'VOID' && (
                            <button
                              className="erp-btn erp-btn-danger"
                              style={{ padding: '3px 7px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                              title="VOID Lembar Linen"
                              onClick={() => {
                                setVoidModalRecord(row);
                                setVoidReason('');
                              }}
                            >
                              <Slash size={11} /> Void
                            </button>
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

      {/* RECEIVE DRAWER (RIGHT SLIDER) */}
      {receiveModalRecord && (
        <div className="erp-drawer-overlay" onClick={() => setReceiveModalRecord(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '560px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                Penerimaan Linen Bersih: {receiveModalRecord.item_name}
              </div>
              <button className="erp-drawer-close" onClick={() => setReceiveModalRecord(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
              <div style={{ padding: 12, borderRadius: 6, background: 'var(--surface-hover)', marginBottom: 14, fontSize: 12 }}>
                <div>Lembar: <strong>{receiveModalRecord.linen_sheet_no}</strong></div>
                <div>Kotor Diserahkan: <strong>{receiveModalRecord.issued_quantity} pcs</strong></div>
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kuantitas Bersih Diterima (Pcs) *</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={receiveQty}
                    onChange={e => setReceiveQty(Math.max(0, parseInt(e.target.value) || 0))}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Linen Rusak / Afkir (Pcs)</label>
                  <input
                    type="number"
                    className="erp-input"
                    style={{ borderColor: damagedQty > 0 ? '#ef4444' : 'inherit' }}
                    value={damagedQty}
                    onChange={e => setDamagedQty(Math.max(0, parseInt(e.target.value) || 0))}
                  />
                </div>
              </div>

              <div className="erp-field" style={{ marginTop: 10 }}>
                <label className="erp-label">Catatan Rekonsiliasi</label>
                <input
                  className="erp-input"
                  value={receiveRemarks}
                  onChange={e => setReceiveRemarks(e.target.value)}
                  placeholder="Keterangan fisik, noda yang tidak bisa hilang, dll."
                />
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setReceiveModalRecord(null)}>Batal</button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={processingReceive}
                onClick={handleExecuteReceive}
              >
                {processingReceive ? 'Menyimpan...' : 'Simpan Penerimaan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VOID MODAL */}
      {voidModalRecord && (
        <div className="erp-overlay" onClick={() => setVoidModalRecord(null)}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ color: '#ef4444' }}>
                VOID Lembar Linen: {voidModalRecord.linen_sheet_no}
              </div>
              <button className="erp-btn-icon" onClick={() => setVoidModalRecord(null)}>&times;</button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Alasan Pembatalan (Minimal 10 karakter) *</label>
                <textarea
                  className="erp-input"
                  style={{ height: 80, resize: 'vertical' }}
                  value={voidReason}
                  onChange={e => setVoidReason(e.target.value)}
                  placeholder="Masukkan alasan pembatalan sirkulasi linen..."
                />
                <span style={{ fontSize: 10, color: voidReason.length < 10 ? '#ef4444' : '#10b981' }}>
                  {voidReason.length}/10 karakter
                </span>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setVoidModalRecord(null)}>Batal</button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#ef4444', color: '#fff', border: 'none' }}
                disabled={processingVoid || voidReason.trim().length < 10}
                onClick={handleExecuteVoid}
              >
                {processingVoid ? 'Memproses...' : 'Konfirmasi VOID'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW LINEN DRAWER (RIGHT SLIDER) */}
      {viewLinenRecord && (
        <div className="erp-drawer-overlay" onClick={() => setViewLinenRecord(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '600px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16, fontWeight: 700 }}>
                <Eye size={16} style={{ color: 'var(--brand)' }} />
                <span>Rincian Sirkulasi Linen: {viewLinenRecord.linen_sheet_no}</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setViewLinenRecord(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Nomor Lembar Sirkulasi</div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 15, color: 'var(--brand)' }}>
                    {viewLinenRecord.linen_sheet_no}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    Tanggal Pengeluaran: {viewLinenRecord.issue_date}
                  </div>
                </div>
                <div>
                  <span
                    className={`chip ${
                      viewLinenRecord.status === 'COMPLETED'
                        ? 'chip-success'
                        : viewLinenRecord.status === 'PARTIALLY_RECEIVED'
                        ? 'chip-warning'
                        : viewLinenRecord.status === 'VOID'
                        ? 'chip-danger'
                        : 'chip-info'
                    }`}
                  >
                    {viewLinenRecord.status === 'COMPLETED'
                      ? 'Completed'
                      : viewLinenRecord.status === 'PARTIALLY_RECEIVED'
                      ? 'Diterima Sebagian'
                      : viewLinenRecord.status === 'VOID'
                      ? 'Void / Batal'
                      : 'Issued (Kotor)'}
                  </span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Item Linen &amp; Spesifikasi</div>
                <div style={{ fontWeight: 700, fontSize: 14, marginTop: 2 }}>{viewLinenRecord.item_name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
                  Kode: {viewLinenRecord.item_code} &middot; Kategori: {viewLinenRecord.category_name}
                </div>
                {viewLinenRecord.remarks && (
                  <div style={{ fontSize: 11.5, color: '#f59e0b', marginTop: 4, background: 'rgba(245, 158, 11, 0.08)', padding: '4px 8px', borderRadius: 4 }}>
                    Catatan: {viewLinenRecord.remarks}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, background: 'var(--bg-card-subtle, rgba(0,0,0,0.02))', padding: 12, borderRadius: 6, textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Kotor</div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{viewLinenRecord.issued_quantity}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Bersih</div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: '#10b981' }}>{viewLinenRecord.received_quantity}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Afkir / Rusak</div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: viewLinenRecord.damaged_quantity > 0 ? '#ef4444' : 'inherit' }}>
                    {viewLinenRecord.damaged_quantity}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Sisa</div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: viewLinenRecord.pending_quantity > 0 ? '#f59e0b' : '#94a3b8' }}>
                    {viewLinenRecord.pending_quantity}
                  </div>
                </div>
              </div>

              {viewLinenRecord.void_reason && (
                <div style={{ padding: 10, borderRadius: 6, background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#ef4444' }}>Alasan VOID:</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>{viewLinenRecord.void_reason}</div>
                </div>
              )}
            </div>
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              {viewLinenRecord.status !== 'COMPLETED' && viewLinenRecord.status !== 'VOID' ? (
                <button
                  type="button"
                  className="erp-btn"
                  style={{ background: '#10b981', color: '#fff', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => {
                    const r = viewLinenRecord;
                    setViewLinenRecord(null);
                    handleOpenReceiveModal(r);
                  }}
                >
                  <Check size={13} /> Terima Linen Bersih
                </button>
              ) : <div />}
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setViewLinenRecord(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 95% Slider Drawer for Daily Linen Intake Form */}
      <DailyLinenDrawer
        isOpen={isFormDrawerOpen}
        onClose={() => setIsFormDrawerOpen(false)}
        onSuccess={fetchLinens}
      />
    </div>
  );
}

export default function DailyLinenListPage({ defaultCreateOpen }: { defaultCreateOpen?: boolean }) {
  return (
    <Suspense fallback={<div className="erp-page"><LoadingOverlay loading={true} text="Memuat daftar sirkulasi linen..." /></div>}>
      <DailyLinenListContent defaultCreateOpen={defaultCreateOpen} />
    </Suspense>
  );
}
