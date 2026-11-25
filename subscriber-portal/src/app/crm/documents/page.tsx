'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import DocumentHubPanel, { DocumentRecord } from '@/components/crm/DocumentHubPanel';
import {
  FolderOpen,
  Search,
  Filter,
  RefreshCw,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from 'lucide-react';

export default function DocumentsHubPage() {
  const { can, canDelete } = useCrmPerm('documents');

  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [filterExpiry, setFilterExpiry] = useState<'all' | 'expiring' | 'expired'>('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/documents');
      setDocuments(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat dokumen', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const filteredDocs = documents.filter((doc) => {
    if (search) {
      const q = search.toLowerCase();
      const matchTitle = doc.title.toLowerCase().includes(q);
      const matchFile = doc.file_name.toLowerCase().includes(q);
      if (!matchTitle && !matchFile) return false;
    }

    if (filterExpiry === 'expired') {
      if (!doc.valid_until) return false;
      return new Date(doc.valid_until).getTime() < Date.now();
    }
    if (filterExpiry === 'expiring') {
      if (!doc.valid_until) return false;
      const diffDays = Math.ceil(
        (new Date(doc.valid_until).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      return diffDays >= 0 && diffDays <= 30;
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Dokumen & Berkas..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Documents & Contracts Hub</div>
          <div className="erp-topbar-sub">
            Pusat penyimpanan kontrak corporate, BEO acara banquet, lisensi, dan sertifikat laik sehat
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        {/* Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="erp-input"
              placeholder="Cari nama dokumen, berkas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 260 }}
            />
            <select
              className="erp-select"
              value={filterExpiry}
              onChange={(e) => setFilterExpiry(e.target.value as any)}
            >
              <option value="all">Semua Masa Berlaku</option>
              <option value="expiring">Mendekati Kadaluarsa (H-30)</option>
              <option value="expired">Sudah Kadaluarsa</option>
            </select>
          </div>
          <button type="button" className="erp-btn-icon" onClick={fetchDocuments} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Embedded DocumentHubPanel */}
        <DocumentHubPanel
          documents={filteredDocs}
          onUploadSuccess={fetchDocuments}
          canUpload={true}
          canDelete={canDelete}
        />
      </div>
    </div>
  );
}
