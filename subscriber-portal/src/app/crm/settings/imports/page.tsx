'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmImportModal from '@/components/crm/CrmImportModal';
import { Upload, RotateCcw, CheckCircle2, AlertTriangle, FileText, RefreshCw } from 'lucide-react';

export default function BatchImportsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [batches, setBatches] = useState<any[]>([]);
  const [showImportModal, setShowImportModal] = useState(false);
  const [rollingBack, setRollingBack] = useState<string | null>(null);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/settings/imports');
      setBatches(res?.data || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat riwayat batch impor', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const handleRollback = async (batchId: string) => {
    if (!confirm('Apakah Anda yakin ingin membatalkan (rollback) seluruh data dari batch impor ini? Seluruh entitas yang diimpor pada batch ini akan dihapus secara bersih.')) return;
    setRollingBack(batchId);
    try {
      await api.post(`/crm/settings/imports/${batchId}/rollback`);
      notify('Batch impor berhasil di-rollback secara bersih.');
      fetchBatches();
    } catch (err: any) {
      notify(err?.message || 'Gagal membatalkan batch impor (melewati batas 24 jam atau batch sudah di-rollback)', false);
    } finally {
      setRollingBack(null);
    }
  };

  const handleImportSubmit = async (rows: Record<string, string>[]) => {
    try {
      await api.post('/crm/settings/imports', {
        entity_type: 'persons',
        data: rows,
      });
      notify(`${rows.length} baris data berhasil diimpor`);
      setShowImportModal(false);
      fetchBatches();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengimpor data', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Riwayat Impor..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Data Transfer & Batch Imports</div>
          <div className="erp-topbar-sub">
            Impor data massal CSV dengan preview deduplikasi dan jaminan pembatalan rollback 24 jam
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canManage && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowImportModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Upload size={14} /> Impor Data CSV Baru
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Batch ID / File</th>
                <th>Tipe Entitas</th>
                <th style={{ textAlign: 'center' }}>Total Baris</th>
                <th>Waktu Eksekusi</th>
                <th>Status Rollback</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.file_name || `Batch #${b.id.slice(0, 8)}`}</div>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{b.entity_type}</td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>{b.row_count || b.processed_count || 0}</td>
                  <td>{b.created_at ? new Date(b.created_at).toLocaleString('id-ID') : '-'}</td>
                  <td>
                    {b.status === 'rolled_back' ? (
                      <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#fee2e2', color: '#dc2626', fontWeight: 600 }}>
                        Rolled Back
                      </span>
                    ) : (
                      <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>
                        Tersimpan (Aktif)
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {b.status !== 'rolled_back' && canManage && (
                      <button
                        type="button"
                        className="erp-btn erp-btn-danger"
                        onClick={() => handleRollback(b.id)}
                        disabled={rollingBack === b.id}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '3px 8px' }}
                      >
                        <RotateCcw size={12} /> Rollback (24h)
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {batches.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Belum ada riwayat batch impor data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Import Modal */}
      <CrmImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Impor Kontak Tamu / PIC Massal"
        entityName="Kontak_CRM"
        sampleColumns={[
          { key: 'name', label: 'Nama Lengkap', example: 'Hendra Gunawan', required: true },
          { key: 'emails', label: 'Email', example: 'hendra@telkom.co.id' },
          { key: 'contact_numbers', label: 'Nomor Telepon', example: '08123456789' },
          { key: 'job_title', label: 'Jabatan', example: 'General Manager' },
        ]}
        onImport={handleImportSubmit}
      />
    </div>
  );
}
