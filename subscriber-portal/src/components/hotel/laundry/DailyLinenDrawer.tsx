'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Layers, Plus, Trash2, CheckCircle, AlertCircle, RefreshCw,
  Sparkles, Save, ArrowRight, BedDouble, X
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface LinenItem {
  id: string;
  code: string;
  item_name: string;
  category_name?: string;
}

interface IssueLine {
  item_id: string;
  item_code: string;
  item_name: string;
  category_name: string;
  issued_quantity: number;
  remarks: string;
}

interface DailyLinenDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function DailyLinenDrawer({ isOpen, onClose, onSuccess }: DailyLinenDrawerProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [populating, setPopulating] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [linenSheetNo, setLinenSheetNo] = useState('');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [generalRemarks, setGeneralRemarks] = useState('');

  const [availableLinenItems, setAvailableLinenItems] = useState<LinenItem[]>([]);
  const [lines, setLines] = useState<IssueLine[]>([]);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const items = await api.get('/hotel/laundry/items?visibility=HOTEL_LAUNDRY');
      const linens = (items || []).filter((it: any) =>
        it.visibility === 'HOTEL_LAUNDRY' || it.visibility === 'BOTH'
      );
      setAvailableLinenItems(linens);

      const now = new Date();
      const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
      setLinenSheetNo(`LIN-${ym}-${Math.floor(1000 + Math.random() * 9000)}`);

      if (linens.length > 0) {
        setLines(
          linens.slice(0, 6).map((it: any) => ({
            item_id: it.id,
            item_code: it.code,
            item_name: it.item_name,
            category_name: it.category_name || 'Linen',
            issued_quantity: 20,
            remarks: ''
          }))
        );
      }
    } catch (err: any) {
      console.error('Failed to load linen items:', err);
      notify(err?.message || 'Gagal memuat katalog linen.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      setIssueDate(new Date().toISOString().split('T')[0]);
      setGeneralRemarks('');
    }
  }, [isOpen]);

  const handlePopulateEstimates = async () => {
    setPopulating(true);
    try {
      const res = await api.get('/hotel/laundry/daily-linen/populate-estimates');
      const estimates = res.estimates || [];
      const newLines: IssueLine[] = estimates.map((est: any) => {
        const found = availableLinenItems.find(i => i.id === est.item_id);
        return {
          item_id: est.item_id,
          item_code: est.item_code,
          item_name: est.item_name,
          category_name: found?.category_name || 'Linen',
          issued_quantity: est.estimated_quantity,
          remarks: `Estimasi okupansi (${res.occupied_rooms} kamar terisi)`
        };
      });
      setLines(newLines);
      notify(`Berhasil mengisi ${newLines.length} jenis linen berdasarkan okupansi ${res.occupied_rooms} kamar terisi!`);
    } catch (err: any) {
      notify(err?.message || 'Gagal menghitung estimasi linen.', false);
    } finally {
      setPopulating(false);
    }
  };

  const handleUpdateQty = (idx: number, delta: number) => {
    setLines(prev => {
      const updated = [...prev];
      const newQty = Math.max(0, updated[idx].issued_quantity + delta);
      updated[idx].issued_quantity = newQty;
      return updated;
    });
  };

  const handleSetQty = (idx: number, val: number) => {
    setLines(prev => {
      const updated = [...prev];
      updated[idx].issued_quantity = Math.max(0, val);
      return updated;
    });
  };

  const handleRemoveLine = (idx: number) => {
    setLines(prev => prev.filter((_, i) => i !== idx));
  };

  const handleAddCustomLine = (itemId: string) => {
    const item = availableLinenItems.find(i => i.id === itemId);
    if (!item) return;
    if (lines.some(l => l.item_id === itemId)) {
      notify('Item ini sudah ada di dalam lembar sirkulasi.', false);
      return;
    }
    setLines(prev => [
      ...prev,
      {
        item_id: item.id,
        item_code: item.code,
        item_name: item.item_name,
        category_name: item.category_name || 'Linen',
        issued_quantity: 10,
        remarks: ''
      }
    ]);
  };

  const totalPcsIssued = useMemo(() => {
    return lines.reduce((acc, l) => acc + l.issued_quantity, 0);
  }, [lines]);

  const handleSubmitIssue = async () => {
    if (lines.length === 0) {
      notify('Tambahkan minimal satu baris linen.', false);
      return;
    }
    if (totalPcsIssued === 0) {
      notify('Total kuantitas linen yang diserahkan harus lebih dari 0.', false);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        linen_sheet_no: linenSheetNo.trim(),
        issue_date: issueDate,
        remarks: generalRemarks,
        items: lines
          .filter(l => l.issued_quantity > 0)
          .map(l => ({
            item_id: l.item_id,
            issued_quantity: l.issued_quantity,
            remarks: l.remarks
          }))
      };

      const res = await api.post('/hotel/laundry/daily-linen/issue', payload);
      notify(res?.message || 'Lembar sirkulasi linen berhasil disimpan!');

      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 800);
    } catch (err: any) {
      console.error('Submit daily linen error:', err);
      notify(err?.message || 'Gagal menyimpan lembar linen.', false);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="erp-drawer-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="erp-drawer"
        onClick={e => e.stopPropagation()}
        style={{ width: '95vw', maxWidth: '95vw', minWidth: '95vw' }}
      >
        <LoadingOverlay loading={loading} text="Memuat Daily Linen..." />

        {/* Drawer Header */}
        <div className="erp-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Layers size={20} color="var(--brand, #2563eb)" />
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                Form Pengiriman Linen Harian / Daily Linen Issue (95% Slider)
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Tata Graha &middot; Laundry &middot; Penyerahan Sprei, Sarung Bantal &amp; Handuk Kotor ke Operasional Cuci
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="erp-btn"
              style={{ borderColor: 'var(--brand)', color: 'var(--brand)', fontWeight: 600 }}
              onClick={handlePopulateEstimates}
              disabled={populating}
              title="Hitung otomatis kebutuhan cuci sprei & handuk per okupansi kamar"
            >
              <Sparkles size={14} /> {populating ? 'Menghitung...' : 'Populate all issues on given date'}
            </button>
            <button
              className="erp-btn erp-btn-primary"
              onClick={handleSubmitIssue}
              disabled={saving || lines.length === 0}
              style={{ fontWeight: 700 }}
            >
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Lembar Linen'}
            </button>
            <button className="erp-drawer-close" onClick={onClose} title="Tutup Slider">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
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
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
              <span>{toast.msg}</span>
            </div>
          )}

          {/* CARD: Header Info */}
          <div className="erp-card" style={{ marginBottom: 16 }}>
            <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} color="var(--brand, #2563eb)" />
              <span style={{ fontWeight: 700, fontSize: 13 }}>Informasi Sirkulasi Penyerahan Linen</span>
            </div>
            <div style={{ padding: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label" style={{ fontWeight: 700 }}>No. Lembar Sirkulasi (Sheet No) *</label>
                  <input
                    className="erp-input"
                    value={linenSheetNo}
                    onChange={e => setLinenSheetNo(e.target.value)}
                    style={{ fontWeight: 700 }}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tanggal Penyerahan (Issue Date) *</label>
                  <input
                    type="date"
                    className="erp-input"
                    value={issueDate}
                    onChange={e => setIssueDate(e.target.value)}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tambah Item Linen Tambahan</label>
                  <select
                    className="erp-select"
                    onChange={e => {
                      if (e.target.value) {
                        handleAddCustomLine(e.target.value);
                        e.target.value = '';
                      }
                    }}
                  >
                    <option value="">-- Pilih Linen Tambahan --</option>
                    {availableLinenItems.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.item_name} ({item.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Keterangan Penyerahan (Remarks)</label>
                <input
                  className="erp-input"
                  value={generalRemarks}
                  onChange={e => setGeneralRemarks(e.target.value)}
                  placeholder="Contoh: Penggantian sprei reguler kamar lantai 2 & 3"
                />
              </div>
            </div>
          </div>

          {/* CARD: Linen Table */}
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BedDouble size={14} color="var(--brand, #2563eb)" />
                <span style={{ fontWeight: 700, fontSize: 13 }}>Daftar Kuantitas Linen Kotor yang Dicuci</span>
              </div>
              <span className="chip" style={{ fontWeight: 700, fontSize: 12 }}>
                Total: {totalPcsIssued} Pcs Linen
              </span>
            </div>

            <div style={{ padding: '0', overflowX: 'auto' }}>
              {lines.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                  Belum ada item linen. Gunakan dropdown di atas atau klik "Populate all issues on given date".
                </div>
              ) : (
                <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 120 }}>Kode</th>
                      <th>Nama Item Linen</th>
                      <th style={{ width: 140 }}>Kategori</th>
                      <th style={{ width: 180, textAlign: 'center' }}>Kuantitas Kotor (Pcs)</th>
                      <th>Catatan Khusus (Noda/Sobek Awal)</th>
                      <th style={{ width: 60, textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={line.item_id}>
                        <td style={{ fontWeight: 600 }}>{line.item_code}</td>
                        <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>{line.item_name}</td>
                        <td>
                          <span className="chip" style={{ fontSize: 10 }}>{line.category_name}</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ padding: '2px 8px', fontWeight: 800 }}
                              onClick={() => handleUpdateQty(idx, -5)}
                            >-5</button>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ width: 65, textAlign: 'center', fontWeight: 800, padding: '4px' }}
                              value={line.issued_quantity}
                              onChange={e => handleSetQty(idx, parseInt(e.target.value) || 0)}
                            />
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ padding: '2px 8px', fontWeight: 800 }}
                              onClick={() => handleUpdateQty(idx, 5)}
                            >+5</button>
                          </div>
                        </td>
                        <td>
                          <input
                            className="erp-input"
                            style={{ fontSize: 11, padding: '4px 8px' }}
                            placeholder="Catat kondisi jika ada..."
                            value={line.remarks}
                            onChange={e => {
                              const val = e.target.value;
                              setLines(prev => {
                                const updated = [...prev];
                                updated[idx].remarks = val;
                                return updated;
                              });
                            }}
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ padding: '2px 6px', color: '#ef4444' }}
                            onClick={() => handleRemoveLine(idx)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="erp-drawer-footer">
          <button className="erp-btn" onClick={onClose} disabled={saving}>
            Batal
          </button>
          <button
            className="erp-btn erp-btn-primary"
            onClick={handleSubmitIssue}
            disabled={saving || lines.length === 0}
            style={{ fontWeight: 700 }}
          >
            <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Lembar Linen'}
          </button>
        </div>
      </div>
    </div>
  );
}
