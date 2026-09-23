'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Save, Plus, Trash2, Target, Users, BarChart3,
  Info, RefreshCw,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);

interface TargetItem {
  id: string;
  target_type: string;
  employee_id?: string;
  employee_name?: string;
  team_id?: string;
  team_name?: string;
  territory_id?: string;
  territory_name?: string;
  period_start: string;
  period_end: string;
  revenue_target: string;
  deal_count_target: string;
  new_customer_target: string;
  pipeline_target: string;
  min_calls_per_week: string;
  min_meetings_per_week: string;
  min_proposals_per_month: string;
}

interface SalesTeam {
  id: string;
  name: string;
  code: string;
  member_count: number;
}

interface Territory {
  id: string;
  name: string;
}

const EMPTY_ITEM: TargetItem = {
  id: '',
  target_type: 'individual',
  period_start: '',
  period_end: '',
  revenue_target: '',
  deal_count_target: '',
  new_customer_target: '',
  pipeline_target: '',
  min_calls_per_week: '',
  min_meetings_per_week: '',
  min_proposals_per_month: '',
};

const TARGET_TYPES = [
  { value: 'individual', label: 'Individu' },
  { value: 'team', label: 'Tim' },
  { value: 'territory', label: 'Wilayah' },
  { value: 'company', label: 'Perusahaan' },
];
const PLAN_TYPES = [
  { value: 'annual', label: 'Tahunan' },
  { value: 'quarterly', label: 'Kuartalan' },
  { value: 'monthly', label: 'Bulanan' },
];

export default function CreateTargetPage() {
  const router = useRouter();
  const { canCreate } = useCrmPerm('targets');

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState<SalesTeam[]>([]);
  const [territories, setTerritories] = useState<Territory[]>([]);
  const [distributing, setDistributing] = useState(false);

  const [form, setForm] = useState({
    name: '',
    year: new Date().getFullYear(),
    plan_type: 'annual',
    status: 'draft',
  });
  const [items, setItems] = useState<TargetItem[]>([{ ...EMPTY_ITEM, id: crypto.randomUUID() }]);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchOptions = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, terRes] = await Promise.all([
        api.get('/crm/sales-teams?limit=100').catch(() => ({ data: [] })),
        api.get('/crm/master/territories?limit=100').catch(() => ({ data: [] })),
      ]);
      setTeams(Array.isArray(tRes.data) ? tRes.data : []);
      setTerritories(Array.isArray(terRes.data) ? terRes.data : []);
    } catch { /* opsional */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOptions(); }, [fetchOptions]);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (idx: number, field: string, value: string) => {
    const next = [...items];
    (next[idx] as any)[field] = value;
    setItems(next);
  };

  const addItem = () => setItems([...items, { ...EMPTY_ITEM, id: crypto.randomUUID() }]);
  const removeItem = (idx: number) => {
    if (items.length <= 1) { notify('Minimal 1 item target', false); return; }
    setItems(items.filter((_, i) => i !== idx));
  };

  const totalTarget = items.reduce((s, i) => s + Number(i.revenue_target || 0), 0);

  const handleAutoDistribute = async () => {
    if (!form.name.trim()) { notify('Nama target wajib diisi', false); return; }
    if (!form.year) { notify('Tahun wajib diisi', false); return; }
    if (Number(totalTarget) <= 0) { notify('Total target harus lebih dari 0', false); return; }

    setDistributing(true);
    try {
      const payload: any = {
        plan_id: form.name,
        target_type: 'team',
        employee_ids: [],
        period_type: form.plan_type,
        period_start: `${form.year}-01-01`,
        period_end: `${form.year}-12-31`,
        revenue_target: Number(totalTarget),
        deal_count_target: Number(items[0]?.deal_count_target || 0) || 0,
        new_customer_target: Number(items[0]?.new_customer_target || 0) || 0,
        pipeline_target: Number(items[0]?.pipeline_target || 0) || 0,
        distribution_method: 'even',
      };
      await api.post(`/crm/sales-targets/distribute`, payload);
      notify(`Target otomatis didistribusikan ke ${teams.length} tim`);
    } catch (e: any) { notify(e?.message || 'Gagal mendistribusikan target', false); }
    finally { setDistributing(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { notify('Nama target wajib diisi', false); return; }
    if (items.some((i) => Number(i.revenue_target || 0) <= 0 && !i.employee_id && !i.team_id && !i.territory_id)) {
      /* minimal validation */
    }
    setSaving(true);
    try {
      const payload: any = {
        name: form.name.trim(),
        year: Number(form.year),
        plan_type: form.plan_type,
        status: form.status,
        items: items.map((i) => ({
          target_type: i.target_type,
          employee_id: i.employee_id || undefined,
          team_id: i.team_id || undefined,
          territory_id: i.territory_id || undefined,
          period_start: i.period_start,
          period_end: i.period_end,
          revenue_target: Number(i.revenue_target) || 0,
          deal_count_target: Number(i.deal_count_target) || 0,
          new_customer_target: Number(i.new_customer_target) || 0,
          pipeline_target: Number(i.pipeline_target) || 0,
          min_calls_per_week: Number(i.min_calls_per_week) || 0,
          min_meetings_per_week: Number(i.min_meetings_per_week) || 0,
          min_proposals_per_month: Number(i.min_proposals_per_month) || 0,
        })),
      };
      const res = await api.post('/crm/sales-targets', payload);
      notify('Target penjualan berhasil dibuat');
      router.push(`/crm/master/sales-targets/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan target penjualan', false); }
    finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin membuat target penjualan.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving || distributing} text={saving ? 'Menyimpan...' : distributing ? 'Mendistribusikan...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/master/sales-targets')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Target Penjualan Baru</div>
            <div className="erp-topbar-sub">Buat rencana target &amp; distribusi ke tim</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSave} style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Target size={15} style={{ color: '#2563eb' }} />
              <span>Informasi Target</span>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Nama Target *</label>
                <input className="erp-input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="cth. Target Penjualan 2025" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tahun *</label>
                <input className="erp-input" type="number" value={form.year} onChange={(e) => set('year', Number(e.target.value) || new Date().getFullYear())} />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Tipe Rencana</label>
                <select className="erp-select" value={form.plan_type} onChange={(e) => set('plan_type', e.target.value)}>
                  {PLAN_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Status</label>
                <select className="erp-select" value={form.status} onChange={(e) => set('status', e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="active">Aktif</option>
                  <option value="closed">Ditutup</option>
                </select>
              </div>
            </div>
          </div>

          {/* TARGET ITEMS */}
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <BarChart3 size={15} style={{ color: '#7c3aed' }} />
              <span>Item Target ({items.length})</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table" style={{ minWidth: 900 }}>
                <thead>
                  <tr>
                    <th style={{ width: 28 }}>#</th>
                    <th>Tipe</th>
                    <th>Tim / Wilayah / Individu</th>
                    <th>Periode</th>
                    <th style={{ width: 130 }}>Revenue Target</th>
                    <th style={{ width: 90 }}>Deal Target</th>
                    <th style={{ width: 130 }}>Aktivitas Min</th>
                    <th style={{ width: 50 }} />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={item.id}>
                      <td style={{ color: '#94a3b8', fontSize: 11 }}>{idx + 1}</td>
                      <td>
                        <select className="erp-select" style={{ padding: '4px 6px', fontSize: 11, height: 32 }}
                          value={item.target_type}
                          onChange={(e) => setItem(idx, 'target_type', e.target.value)}>
                          {TARGET_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                      </td>
                      <td>
                        {item.target_type === 'team' ? (
                          <select className="erp-select" style={{ padding: '4px 6px', fontSize: 11, height: 32, minWidth: 200 }}
                            value={item.team_id}
                            onChange={(e) => { setItem(idx, 'team_id', e.target.value); setItem(idx, 'team_name', (e.target.options as any)[e.target.selectedIndex]?.text || ''); }}>
                            <option value="">— Pilih Tim —</option>
                            {teams.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
                          </select>
                        ) : item.target_type === 'territory' ? (
                          <select className="erp-select" style={{ padding: '4px 6px', fontSize: 11, height: 32, minWidth: 200 }}
                            value={item.territory_id}
                            onChange={(e) => { setItem(idx, 'territory_id', e.target.value); setItem(idx, 'territory_name', (e.target.options as any)[e.target.selectedIndex]?.text || ''); }}>
                            <option value="">— Pilih Wilayah —</option>
                            {territories.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        ) : (
                          <input className="erp-input" style={{ padding: '4px 6px', fontSize: 11, height: 32 }} value={item.employee_id || ''} onChange={(e) => setItem(idx, 'employee_id', e.target.value)} placeholder="UUID employee" />
                        )}
                      </td>
                      <td>
                        <input className="erp-input" type="date" style={{ padding: '4px 6px', fontSize: 11, height: 32 }} value={item.period_start} onChange={(e) => setItem(idx, 'period_start', e.target.value)} />
                        <span style={{ color: '#94a3b8', margin: '0 6px', fontSize: 10 }}>–</span>
                        <input className="erp-input" type="date" style={{ padding: '4px 6px', fontSize: 11, height: 32, display: 'inline-block', width: 110 }} value={item.period_end} onChange={(e) => setItem(idx, 'period_end', e.target.value)} />
                      </td>
                      <td>
                        <input className="erp-input" type="number" style={{ padding: '4px 6px', fontSize: 11, height: 32 }} value={item.revenue_target} onChange={(e) => setItem(idx, 'revenue_target', e.target.value)} placeholder="0" />
                      </td>
                      <td>
                        <input className="erp-input" type="number" style={{ padding: '4px 6px', fontSize: 11, height: 32 }} value={item.deal_count_target} onChange={(e) => setItem(idx, 'deal_count_target', e.target.value)} placeholder="0" />
                      </td>
                      <td>
                        <input className="erp-input" type="number" style={{ padding: '4px 6px', fontSize: 11, height: 26 }} value={item.min_calls_per_week} onChange={(e) => setItem(idx, 'min_calls_per_week', e.target.value)} placeholder="panggilan/minggu" />
                        <input className="erp-input" type="number" style={{ padding: '4px 6px', fontSize: 11, height: 26, marginTop: 2 }} value={item.min_meetings_per_week} onChange={(e) => setItem(idx, 'min_meetings_per_week', e.target.value)} placeholder="rapat/minggu" />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button type="button" className="erp-btn-icon" onClick={() => removeItem(idx)}><Trash2 size={13} style={{ color: '#dc2626' }} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="erp-btn" style={{ marginTop: 12 }} onClick={addItem}>
              <Plus size={14} /> Tambah Item
            </button>
          </div>

          {/* AUTO-DISTRIBUTE */}
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Users size={15} style={{ color: '#059669' }} />
              <span>Distribusi Otomatis</span>
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>
              Klik tombol di bawah untuk mendistribusikan target ke seluruh anggota tim secara merata.
              Total target: <strong style={{ color: 'var(--text-main)' }}>{fmt(totalTarget)}</strong>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleAutoDistribute}
                disabled={distributing || teams.length === 0}
              >
                {distributing ? 'Mendistribusikan...' : <><RefreshCw size={14} /> Auto-Distribute ke Tim</>}
              </button>
              {teams.length === 0 && <span style={{ fontSize: 11, color: '#94a3b8' }}>Tidak ada tim tersedia untuk distribusi</span>}
              <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                <Info size={12} style={{ display: 'inline', marginRight: 4 }} />
                Distribusi dilakukan secara merata (even) ke semua tim yang terdaftar.
              </span>
            </div>
          </div>

          {/* ACTIONS */}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#94a3b8', marginRight: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Info size={12} /> Kolom bertanda * wajib diisi
            </span>
            <button type="button" className="erp-btn" onClick={() => router.push('/crm/master/sales-targets')}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Target'}
            </button>
          </div>
        </form>
      </div>
</div>
  );
}
