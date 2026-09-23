'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Search, Edit, Save, X, Loader2, CheckCircle, AlertCircle, CalendarDays, Lock, Unlock, Archive, ClipboardCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function FiscalPeriodPage() {
  const { canUpdate } = usePerm('/finance/fiscal-period');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [checklist, setChecklist] = useState<any>(null);
  const [checklistPeriod, setChecklistPeriod] = useState<string | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (yearFilter) params.set('fiscal_year', yearFilter);
      if (statusFilter) params.set('status', statusFilter);
      params.set('limit', '200');
      const res = await api.get(`/finance/fiscal-periods?${params}`);
      setItems(res.success ? (res.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, [yearFilter, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleClose = async (id: string, name: string) => {
    if (!confirm(`Tutup periode "${name}"? Pastikan semua jurnal sudah di-post.`)) return;
    try {
      await api.put(`/finance/fiscal-periods/${id}/close`);
      fetchData(); notify(`Periode ${name} berhasil ditutup`);
    } catch (e: any) {
      const detail = e?.message || 'Gagal';
      notify(detail, false);
    }
  };

  const handleReopen = async (id: string, name: string) => {
    if (!confirm(`Buka kembali periode "${name}"?`)) return;
    try {
      await api.put(`/finance/fiscal-periods/${id}/reopen`);
      fetchData(); notify(`Periode ${name} berhasil dibuka kembali`);
    } catch (e: any) { notify(e?.message || 'Gagal', false); }
  };

  const handleArchive = async (id: string, name: string) => {
    if (!confirm(`Arsipkan periode "${name}"? Tindakan ini permanen.`)) return;
    try {
      await api.put(`/finance/fiscal-periods/${id}/archive`);
      fetchData(); notify(`Periode ${name} berhasil diarsipkan`);
    } catch (e: any) { notify(e?.message || 'Gagal', false); }
  };

  const handleChecklist = async (id: string, name: string) => {
    try {
      const res = await api.get(`/finance/fiscal-periods/${id}/closing-checklist`);
      if (res.success) { setChecklist(res.data); setChecklistPeriod(name); }
    } catch (e: any) { notify(e?.message || 'Gagal memuat checklist', false); }
  };

  const statusColors: Record<string, { bg: string; color: string }> = {
    Open: { bg: '#dcfce7', color: '#16a34a' },
    Closed: { bg: '#fef3c7', color: '#92400e' },
    Archived: { bg: '#e0e7ff', color: '#4338ca' },
  };

  const uniqueYears = [...new Set(items.map(i => i.fiscal_year))].sort((a, b) => b - a);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat periode akuntansi..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Periode Akuntansi</div>
          <div className="erp-topbar-sub">Kelola periode buka/tutup buku bulanan</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="erp-select" style={{ width: 120 }} value={yearFilter} onChange={e => setYearFilter(e.target.value)}>
            <option value="">Semua Tahun</option>
            {uniqueYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select className="erp-select" style={{ width: 120 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Periode</th>
                <th style={{ width: 80, textAlign: 'center' }}>Tahun</th>
                <th style={{ width: 80, textAlign: 'center' }}>No.</th>
                <th style={{ width: 100 }}>Mulai</th>
                <th style={{ width: 100 }}>Akhir</th>
                <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                <th style={{ width: 160, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><CalendarDays size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada periode akuntansi. Buat tahun fiskal terlebih dahulu.</p></td></tr>
              ) : items.map((item: any) => {
                const sc = statusColors[item.status] || statusColors.Open;
                return (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.name}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{item.fiscal_year}</td>
                    <td style={{ textAlign: 'center' }}>{item.period_number}</td>
                    <td style={{ fontSize: 11 }}>{item.start_date}</td>
                    <td style={{ fontSize: 11 }}>{item.end_date}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 700, background: sc.bg, color: sc.color }}>{item.status}</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        {canUpdate && item.status === 'Open' && (
                          <>
                            <button className="erp-btn-icon" title="Closing Checklist" onClick={() => handleChecklist(item.id, item.name)}><ClipboardCheck size={12} color="#2563eb" /></button>
                            <button className="erp-btn-icon" title="Tutup Periode" onClick={() => handleClose(item.id, item.name)}><Lock size={12} color="#d97706" /></button>
                          </>
                        )}
                        {canUpdate && item.status === 'Closed' && (
                          <>
                            <button className="erp-btn-icon" title="Buka Kembali" onClick={() => handleReopen(item.id, item.name)}><Unlock size={12} color="#2563eb" /></button>
                            <button className="erp-btn-icon" title="Arsipkan" onClick={() => handleArchive(item.id, item.name)}><Archive size={12} color="#7c3aed" /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} periode</div>
        </div>
      </div>

      {checklist && (
        <div className="erp-overlay" onClick={() => setChecklist(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Closing Checklist — {checklistPeriod}</span>
              <button className="erp-btn-icon" onClick={() => setChecklist(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ display: 'flex', gap: 16, marginBottom: 16, padding: '10px 14px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12 }}><strong>Passed:</strong> <span style={{ color: '#16a34a' }}>{checklist.passed}</span></div>
                <div style={{ fontSize: 12 }}><strong>Failed:</strong> <span style={{ color: '#dc2626' }}>{checklist.failed}</span></div>
                <div style={{ fontSize: 12 }}><strong>Can Close:</strong> <span style={{ color: checklist.can_close ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{checklist.can_close ? 'YES' : 'NO'}</span></div>
              </div>
              {checklist.checks.map((c: any) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ padding: '2px 6px', borderRadius: 6, fontSize: 10, fontWeight: 700, background: c.status === 'pass' ? '#dcfce7' : c.status === 'fail' ? '#fee2e2' : '#fef3c7', color: c.status === 'pass' ? '#16a34a' : c.status === 'fail' ? '#dc2626' : '#92400e', minWidth: 44, textAlign: 'center' }}>{c.status.toUpperCase()}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{c.item}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setChecklist(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
