'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Plus, RefreshCw, Trash2, ChevronLeft, ChevronRight, Search, Eye, Edit,
  FileText, Eye as EyeIcon, ThumbsUp,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Article {
  id: string;
  title: string;
  status: string;
  views: number;
  helpful_count: number;
  tags: string[];
  created_at?: string;
}

export default function KnowledgeBasePage() {
  const { canCreate, canDelete, canRead } = usePerm('/crm/knowledge_base');

  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/crm/knowledge-base?${params.toString()}`);
      setArticles(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat artikel', false); }
    finally { setLoading(false); }
  }, [page, search, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/knowledge-base/${deleteTarget.id}`);
      notify('Artikel berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus artikel', false); }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat knowledge base..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Knowledge Base</div>
          <div className="erp-topbar-sub">Artikel bantuan dan panduan</div>
        </div>
        {canCreate && (
          <Link href="/crm/support/knowledge-base/create" className="erp-btn erp-btn-primary">
            <Plus size={15} /> Artikel Baru
          </Link>
        )}
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 220 }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
              <input className="erp-input" placeholder="Cari artikel..." style={{ paddingLeft: 32 }} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            <button type="submit" className="erp-btn">Cari</button>
          </form>
          <select className="erp-select" style={{ width: 160 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
          <button className="erp-btn-icon" onClick={fetchData} title="Refresh"><RefreshCw size={14} /></button>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Judul</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Views</th>
                <th style={{ textAlign: 'right' }}>Helpful</th>
                <th>Dibuat</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {articles.length === 0 && !loading && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Belum ada artikel</td></tr>
              )}
              {articles.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link href={`/crm/support/knowledge-base/${a.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none', fontSize: 12 }}>
                      {a.title}
                    </Link>
                  </td>
                  <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: a.status === 'published' ? '#d1fae5' : a.status === 'draft' ? '#f1f5f9' : '#fee2e2', color: a.status === 'published' ? '#059669' : a.status === 'draft' ? '#475569' : '#dc2626', textTransform: 'capitalize' }}>{a.status}</span></td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{a.views}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{a.helpful_count}</td>
                  <td style={{ fontSize: 12 }}>{a.created_at ? new Date(a.created_at).toLocaleDateString('id-ID') : '-'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Link href={`/crm/support/knowledge-base/${a.id}`} className="erp-btn-icon" title="Detail"><Eye size={14} /></Link>
                    {canDelete && <button className="erp-btn-icon" onClick={() => setDeleteTarget(a)} title="Hapus"><Trash2 size={14} style={{ color: '#dc2626' }} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>Menampilkan {articles.length} dari {total} artikel</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></button>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{page} / {totalPages}</span>
            <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>

      {deleteTarget && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteTarget(null)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Artikel</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>Yakin ingin menghapus <strong>{deleteTarget.title}</strong>?</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="erp-btn" onClick={() => setDeleteTarget(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleDelete} style={{ background: '#dc2626' }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}
