'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  ArrowLeft, Plus, Trash2, Save, RefreshCw, CheckCircle2, XCircle, Clock, AlertTriangle, Send,
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface BudgetItem {
  id: string;
  budget_type: string;
  category: string;
  team_id?: string;
  territory_id?: string;
  product_line?: string;
  month_1: number; month_2: number; month_3: number; month_4: number; month_5: number; month_6: number;
  month_7: number; month_8: number; month_9: number; month_10: number; month_11: number; month_12: number;
  total: number;
  assumptions?: string;
}

interface BudgetDetail {
  id: string;
  name: string;
  year: number;
  version: number;
  status: string;
  total_revenue_budget: number;
  total_cost_budget: number;
  total_campaign_budget: number;
  total_commission_budget: number;
  items: BudgetItem[];
  revisions: any[];
}

const MONTH_KEYS = ['month_1', 'month_2', 'month_3', 'month_4', 'month_5', 'month_6', 'month_7', 'month_8', 'month_9', 'month_10', 'month_11', 'month_12'] as const;

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  submitted: { bg: '#fef3c7', color: '#d97706', label: 'Diajukan' },
  approved: { bg: '#d1fae5', color: '#059669', label: 'Disetujui' },
  rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Ditolak' },
  closed: { bg: '#dbeafe', color: '#2563eb', label: 'Ditutup' },
};

function Chip({ status }: { status: string }) {
  const s = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569', label: status };
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>{s.label}</span>;
}

export default function BudgetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { canUpdate, canDelete, canRead } = usePerm('/crm/budgets');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [budget, setBudget] = useState<BudgetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const [budgetRes, itemsRes, revisionsRes] = await Promise.all([
        api.get(`/crm/budgets/${id}`),
        api.get(`/crm/budgets/${id}/items`).catch(() => ({ data: [] })),
        api.get(`/crm/budgets/${id}/revisions`).catch(() => ({ data: [] })),
      ]);
      if (budgetRes.success && budgetRes.data) {
        setBudget({
          ...budgetRes.data,
          items: itemsRes.data || [],
          revisions: revisionsRes.data || [],
        });
      } else if (budgetRes.data) {
        setBudget({
          ...budgetRes.data,
          items: itemsRes.data || [],
          revisions: revisionsRes.data || [],
        });
      }
    } catch (e: any) { notify(e?.message || 'Gagal memuat budget', false); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const updateItem = (idx: number, field: string, value: any) => {
    if (!budget) return;
    const items = [...budget.items];
    items[idx] = { ...items[idx], [field]: value } as any;
    items[idx].total = MONTH_KEYS.reduce((s, k) => s + (Number(items[idx][k as keyof BudgetItem]) || 0), 0);
    setBudget({ ...budget, items });
  };

  const addItem = () => {
    if (!budget) return;
    const newItem: BudgetItem = {
      id: `temp_${Date.now()}`,
      budget_type: 'revenue',
      category: 'General',
      month_1: 0, month_2: 0, month_3: 0, month_4: 0, month_5: 0, month_6: 0,
      month_7: 0, month_8: 0, month_9: 0, month_10: 0, month_11: 0, month_12: 0,
      total: 0,
    };
    setBudget({ ...budget, items: [...budget.items, newItem] });
  };

  const saveItem = async (item: BudgetItem) => {
    setSaving(true);
    try {
      await api.put(`/crm/budgets/${id}/items/${item.id}`, item);
      notify('Item disimpan');
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan item', false); }
    finally { setSaving(false); }
  };

  const deleteItem = (itemId: string) => {
    setItemToDelete(itemId);
  };

  const handleConfirmDeleteItem = async () => {
    if (!itemToDelete) return;
    setProcessing(itemToDelete);
    try {
      await api.delete(`/crm/budgets/${id}/items/${itemToDelete}`);
      notify('Item dihapus');
      setItemToDelete(null);
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
    finally { setProcessing(null); }
  };

  const action = async (url: string, payload?: any) => {
    setProcessing(url);
    try {
      await api.post(url, payload || {});
      notify('Aksi berhasil');
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal', false); }
    finally { setProcessing(null); }
  };

  if (loading && !budget) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat budget..." /></div>;
  }

  if (!budget) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>
            <AlertTriangle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Budget tidak ditemukan</h3>
            <Link href="/crm/budget/plans" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>Kembali</Link>
          </div>
        </div>
      </div>
    );
  }

  const columnTotals = MONTH_KEYS.map((k) => budget.items.reduce((s, it) => s + (Number(it[k]) || 0), 0));
  const grandTotal = columnTotals.reduce((s, v) => s + v, 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/budget/plans')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">{budget.name}</div>
            <div className="erp-topbar-sub"><Chip status={budget.status} /> • Tahun {budget.year} • v{budget.version}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canUpdate && budget.status === 'draft' && (
            <button className="erp-btn" onClick={() => action(`/crm/budgets/${id}/submit`)}><Send size={14} /> Ajukan</button>
          )}
          {budget.status === 'submitted' && (
            <>
              <button className="erp-btn erp-btn-primary" onClick={() => action(`/crm/budgets/${id}/approve`)}><CheckCircle2 size={14} /> Approve</button>
              <button className="erp-btn" onClick={() => action(`/crm/budgets/${id}/reject`, { reason: 'Ditolak' })}><XCircle size={14} style={{ color: '#dc2626' }} /> Reject</button>
            </>
          )}
          <button className="erp-btn" onClick={fetchDetail}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
            {[
              { label: 'Revenue Budget', value: formatIDR(Number(budget.total_revenue_budget || 0)), color: '#059669' },
              { label: 'Cost Budget', value: formatIDR(Number(budget.total_cost_budget || 0)), color: '#dc2626' },
              { label: 'Campaign Budget', value: formatIDR(Number(budget.total_campaign_budget || 0)), color: '#d97706' },
              { label: 'Commission Budget', value: formatIDR(Number(budget.total_commission_budget || 0)), color: '#2563eb' },
            ].map((s, i) => (
              <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center', border: `1px solid ${s.color}33` }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: s.color }}>{s.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table" style={{ minWidth: 1100 }}>
              <thead>
                <tr>
                  <th style={{ width: 28 }}>#</th>
                  <th>Tipe</th>
                  <th>Kategori</th>
                  <th>Team</th>
                  <th>Territory</th>
                  <th>Produk Line</th>
                  {MONTH_KEYS.map((k) => <th key={k} style={{ textAlign: 'right' }}>{k.replace('month_', 'M')}</th>)}
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ width: 50 }} />
                </tr>
              </thead>
              <tbody>
                {budget.items.map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td style={{ color: '#94a3b8', fontSize: 11 }}>{idx + 1}</td>
                    <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: item.budget_type === 'revenue' ? '#d1fae5' : item.budget_type === 'cost' ? '#fee2e2' : '#fef3c7', color: item.budget_type === 'revenue' ? '#059669' : item.budget_type === 'cost' ? '#dc2626' : '#d97706' }}>{item.budget_type}</span></td>
                    <td>{item.category || '-'}</td>
                    <td>{item.team_id ? <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{String(item.team_id).slice(0, 8)}</span> : '-'}</td>
                    <td>{item.territory_id ? <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{String(item.territory_id).slice(0, 8)}</span> : '-'}</td>
                    <td>{item.product_line || '-'}</td>
                    {MONTH_KEYS.map((k) => (
                      <td key={k} style={{ textAlign: 'right' }}>
                        <input className="erp-input" type="number" min={0} value={item[k] as any} onChange={(e) => updateItem(idx, k as keyof BudgetItem, parseFloat(e.target.value) || 0)} style={{ textAlign: 'right', width: 80, fontSize: 11 }} />
                      </td>
                    ))}
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIDR(item.total)}</td>
                    <td style={{ textAlign: 'center', display: 'flex', gap: 4, justifyContent: 'center' }}>
                      <button className="erp-btn" onClick={() => saveItem(item)} disabled={saving || processing === item.id} style={{ padding: '4px 8px', fontSize: 11 }}>Simpan</button>
                      <button className="erp-btn-icon" onClick={() => deleteItem(item.id)} disabled={processing === item.id}><Trash2 size={13} style={{ color: '#dc2626' }} /></button>
                    </td>
                  </tr>
                ))}
                <tr style={{ background: 'var(--bg-page, #f8fafc)' }}>
                  <td colSpan={6} style={{ fontWeight: 700, textAlign: 'right' }}>Total</td>
                  {columnTotals.map((v, i) => <td key={i} style={{ textAlign: 'right', fontWeight: 700 }}>{formatIDR(v)}</td>)}
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIDR(grandTotal)}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
          {canUpdate && budget.status === 'draft' && (
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Edit grid untuk merubah nilai bulanan item</span>
              <button type="button" className="erp-btn" onClick={addItem}><Plus size={14} /> Tambah Item</button>
            </div>
          )}
        </div>

        {budget.revisions.length > 0 && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Revisi</div>
            <table className="erp-table">
              <thead><tr><th>#</th><th>Alasan</th><th>Dibuat</th></tr></thead>
              <tbody>
                {budget.revisions.map((r: any) => (
                  <tr key={r.id}>
                    <td>{r.revision_number}</td>
                    <td>{r.reason || '-'}</td>
                    <td>{r.created_at ? new Date(r.created_at).toLocaleDateString('id-ID') : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CrmConfirmModal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleConfirmDeleteItem}
        title="Hapus Item Budget"
        message="Apakah Anda yakin ingin menghapus item budget ini?"
        confirmText="Hapus Item"
        type="danger"
        loading={!!processing}
      />
    </div>
  );
}
