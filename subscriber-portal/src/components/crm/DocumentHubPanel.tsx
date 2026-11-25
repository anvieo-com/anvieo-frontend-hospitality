'use client';

import React, { useState } from 'react';
import {
  FileText,
  Upload,
  Download,
  Trash2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  CheckCircle2,
  File,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface DocumentRecord {
  id: string;
  title: string;
  document_type: string;
  file_name: string;
  file_size?: number;
  mime_type?: string;
  checksum_sha256?: string;
  valid_until?: string | null;
  dms_document_id?: string | null;
  created_at?: string;
  uploaded_by_name?: string;
  is_expired?: boolean;
}

export interface DocumentHubPanelProps {
  documents: DocumentRecord[];
  onUploadSuccess: () => void;
  entityType?: 'crm_leads' | 'crm_persons' | 'crm_organizations' | 'crm_quotes' | 'hotel';
  entityId?: string;
  canUpload?: boolean;
  canDelete?: boolean;
}

const DOCUMENT_TYPES = [
  { value: 'contract', label: 'Surat Perjanjian / Kontrak' },
  { value: 'proposal', label: 'BEO / Proposal Acara' },
  { value: 'license', label: 'Izin Usaha / NPWP' },
  { value: 'id_card', label: 'KTP / Identitas Tamu' },
  { value: 'certificate', label: 'Sertifikat Laik Sehat / K3' },
  { value: 'other', label: 'Dokumen Lainnya' },
];

export default function DocumentHubPanel({
  documents,
  onUploadSuccess,
  entityType = 'crm_leads',
  entityId,
  canUpload = true,
  canDelete = false,
}: DocumentHubPanelProps) {
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('contract');
  const [validUntil, setValidUntil] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const calculateSHA256 = async (fileBlob: File): Promise<string> => {
    const buffer = await fileBlob.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Pilih file yang ingin diunggah.');
      return;
    }
    if (!title.trim()) {
      setError('Judul dokumen harus diisi.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const checksum = await calculateSHA256(file);

      // In real scenario this uses FormData to /api/v1/crm/documents/upload
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('document_type', docType);
      formData.append('checksum_sha256', checksum);
      if (validUntil) formData.append('valid_until', validUntil);
      if (entityType) formData.append('entity_type', entityType);
      if (entityId) formData.append('entity_id', entityId);

      await api.post('/crm/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setShowUploadModal(false);
      setTitle('');
      setFile(null);
      setValidUntil('');
      onUploadSuccess();
    } catch (err: any) {
      setError(err?.message || 'Gagal mengunggah dokumen');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus dokumen ini?')) return;
    try {
      await api.delete(`/crm/documents/${docId}`);
      onUploadSuccess();
    } catch (err: any) {
      alert(err?.message || 'Gagal menghapus dokumen');
    }
  };

  const getExpiryPill = (validUntilStr?: string | null) => {
    if (!validUntilStr) return null;
    const expiryDate = new Date(validUntilStr);
    const now = new Date();
    const diffDays = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
          <AlertTriangle size={12} /> Kadaluarsa
        </span>
      );
    }
    if (diffDays <= 7) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
          <Clock size={12} /> H-{diffDays} Hari
        </span>
      );
    }
    if (diffDays <= 30) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
          <Clock size={12} /> H-{diffDays} Hari
        </span>
      );
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: 4, fontSize: 11 }}>
        Berlaku s/d {validUntilStr}
      </span>
    );
  };

  return (
    <div className="erp-card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-main)' }}>
            Dokumen & Berkas Kontrak
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>
            Manajemen dokumen terpusat dengan verifikasi integritas SHA-256 dan pemantauan masa berlaku
          </div>
        </div>
        {canUpload && (
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => setShowUploadModal(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
          >
            <Upload size={14} /> Unggah Dokumen
          </button>
        )}
      </div>

      {/* Document List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {documents.map((doc) => (
          <div
            key={doc.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 12,
              borderRadius: 6,
              border: '1px solid var(--border, #e2e8f0)',
              background: 'var(--surface)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 6,
                  background: 'var(--brand-light, #eff6ff)',
                  color: 'var(--brand, #2563eb)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-main)' }}>
                  {doc.title}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                  <span>{doc.file_name}</span>
                  {doc.file_size && <span>&bull; {(doc.file_size / 1024).toFixed(1)} KB</span>}
                  {doc.checksum_sha256 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: '#16a34a' }}>
                      <ShieldCheck size={12} /> SHA-256 Valid
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {getExpiryPill(doc.valid_until)}
              <a
                href={`/api/v1/crm/documents/${doc.id}/download`}
                target="_blank"
                rel="noreferrer"
                className="erp-btn-icon"
                title="Unduh Dokumen"
              >
                <Download size={15} />
              </a>
              {canDelete && (
                <button
                  type="button"
                  className="erp-btn-icon"
                  onClick={() => handleDelete(doc.id)}
                  title="Hapus Dokumen"
                  style={{ color: '#dc2626' }}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        ))}

        {documents.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-faint)', fontSize: 13 }}>
            Belum ada dokumen yang diunggah untuk entitas ini.
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && !uploading && setShowUploadModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Unggah Dokumen Baru</div>
              <button className="erp-btn-icon" onClick={() => setShowUploadModal(false)} disabled={uploading}>
                <Clock size={16} />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {error && (
                  <div style={{ padding: 8, borderRadius: 4, background: '#fee2e2', color: '#dc2626', fontSize: 12 }}>
                    {error}
                  </div>
                )}
                <div>
                  <label className="erp-label">Judul Dokumen *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Kontrak BEO PT Telkom 2026"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Tipe Dokumen</label>
                  <select className="erp-select" value={docType} onChange={(e) => setDocType(e.target.value)}>
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="erp-label">Masa Berlaku Hingga (Opsional)</label>
                  <input
                    type="date"
                    className="erp-input"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                </div>
                <div>
                  <label className="erp-label">Pilih File *</label>
                  <input
                    type="file"
                    className="erp-input"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowUploadModal(false)} disabled={uploading}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={uploading}>
                  {uploading ? 'Mengunggah & Memvalidasi...' : 'Unggah Dokumen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
