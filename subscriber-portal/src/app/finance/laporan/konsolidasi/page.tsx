'use client';

import React, { useState, useEffect } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, Layers, Plus, Play, Building2, Scale, Landmark, TrendingUp, TrendingDown, DollarSign, X } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ConsolidationGroup {
  id: string;
  name: string;
  members: ConsolidationMember[];
  created_at: string;
}

interface ConsolidationMember {
  id: string;
  entity_name: string;
  entity_id: string;
  ownership_pct: number;
}

interface ConsolidationResult {
  group_name: string;
  as_of: string;
  assets: number;
  liabilities: number;
  equity: number;
  revenue: number;
  expense: number;
  net_income: number;
  member_breakdown: MemberBreakdown[];
}

interface MemberBreakdown {
  entity_name: string;
  ownership_pct: number;
  assets: number;
  liabilities: number;
  equity: number;
  revenue: number;
  expense: number;
  net_income: number;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function KonsolidasiPage() {
  const { canRead } = usePerm('/finance/laporan/konsolidasi');
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<ConsolidationGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));
  const [result, setResult] = useState<ConsolidationResult | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newMembers, setNewMembers] = useState<{ entity_name: string; entity_id: string; ownership_pct: number }[]>([]);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberPct, setNewMemberPct] = useState(100);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchGroups = async () => {
    try {
      const res = await api.get('/finance/consolidation/groups');
      setGroups(res.data || res || []);
    } catch {}
  };

  useEffect(() => { fetchGroups(); }, []);

  const addMember = () => {
    if (!newMemberName || !newMemberId) { notify('Isi nama dan ID entitas', false); return; }
    setNewMembers([...newMembers, { entity_name: newMemberName, entity_id: newMemberId, ownership_pct: newMemberPct }]);
    setNewMemberName('');
    setNewMemberId('');
    setNewMemberPct(100);
  };

  const removeMember = (idx: number) => {
    setNewMembers(newMembers.filter((_, i) => i !== idx));
  };

  const createGroup = async () => {
    if (!newGroupName) { notify('Nama grup wajib diisi', false); return; }
    if (newMembers.length === 0) { notify('Tambahkan minimal 1 anggota', false); return; }
    setLoading(true);
    try {
      await api.post('/finance/consolidation/groups', {
        name: newGroupName,
        members: newMembers,
      });
      notify('Grup konsolidasi berhasil dibuat');
      setShowCreate(false);
      setNewGroupName('');
      setNewMembers([]);
      fetchGroups();
    } catch (e: any) { notify(e?.message || 'Gagal membuat grup', false); } finally { setLoading(false); }
  };

  const runConsolidation = async () => {
    if (!selectedGroupId) { notify('Pilih grup konsolidasi', false); return; }
    setLoading(true);
    try {
      const res = await api.post(`/finance/consolidation/groups/${selectedGroupId}/run`, { as_of: asOf });
      setResult(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal menjalankan konsolidasi', false); } finally { setLoading(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memproses konsolidasi..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Konsolidasi Laporan Keuangan</div>
          <div className="erp-topbar-sub">Gabungkan laporan keuangan beberapa entitas</div>
        </div>
        <button className="erp-btn erp-btn-primary" onClick={() => setShowCreate(!showCreate)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={14} /> {showCreate ? 'Tutup' : 'Buat Grup Baru'}
        </button>
      </div>

      <div className="erp-scroll">
        {showCreate && (
          <div className="erp-card" style={{ marginBottom: 16, border: '2px solid #2563eb' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Plus size={16} /> Buat Grup Konsolidasi Baru
            </div>
            <div style={{ padding: 16 }}>
              <div className="erp-field" style={{ marginBottom: 12 }}>
                <label className="erp-label">Nama Grup *</label>
                <input className="erp-input" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="Contoh: Grup ABC" style={{ width: '100%', maxWidth: 400 }} />
              </div>

              <div style={{ marginBottom: 12 }}>
                <label className="erp-label" style={{ marginBottom: 8, display: 'block' }}>Anggota Grup</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 8 }}>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 10 }}>Entity ID</label>
                    <input className="erp-input" value={newMemberId} onChange={e => setNewMemberId(e.target.value)} placeholder="ID Entitas" style={{ width: 120 }} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 10 }}>Nama Entitas</label>
                    <input className="erp-input" value={newMemberName} onChange={e => setNewMemberName(e.target.value)} placeholder="Nama Entitas" style={{ width: 200 }} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 10 }}>Kepemilikan (%)</label>
                    <input className="erp-input" type="number" min={0} max={100} value={newMemberPct} onChange={e => setNewMemberPct(Number(e.target.value))} style={{ width: 100 }} />
                  </div>
                  <button className="erp-btn" onClick={addMember} style={{ height: 34 }}>
                    <Plus size={14} /> Tambah
                  </button>
                </div>

                {newMembers.length > 0 && (
                  <table className="erp-table" style={{ marginTop: 8 }}>
                    <thead>
                      <tr>
                        <th>Entity ID</th>
                        <th>Nama Entitas</th>
                        <th style={{ textAlign: 'right' }}>Kepemilikan (%)</th>
                        <th style={{ width: 60 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {newMembers.map((m, idx) => (
                        <tr key={idx}>
                          <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{m.entity_id}</td>
                          <td style={{ fontSize: 12 }}>{m.entity_name}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{m.ownership_pct}%</td>
                          <td style={{ textAlign: 'center' }}>
                            <button onClick={() => removeMember(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}>
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="erp-btn erp-btn-primary" onClick={createGroup} disabled={loading}>
                  {loading ? <Loader2 size={14} className="erp-spin" /> : <CheckCircle size={14} />} Simpan Grup
                </button>
                <button className="erp-btn" onClick={() => { setShowCreate(false); setNewGroupName(''); setNewMembers([]); }}>
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14 }}>
            Daftar Grup Konsolidasi
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Grup</th>
                <th>Jumlah Anggota</th>
                <th>Dibuat</th>
              </tr>
            </thead>
            <tbody>
              {groups.length === 0 ? (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada grup konsolidasi</td></tr>
              ) : groups.map(g => (
                <tr key={g.id} onClick={() => setSelectedGroupId(g.id)} style={{ cursor: 'pointer', background: selectedGroupId === g.id ? '#eff6ff' : undefined }}>
                  <td style={{ fontSize: 12, fontWeight: 600, color: selectedGroupId === g.id ? '#2563eb' : undefined }}>{g.name}</td>
                  <td style={{ fontSize: 12 }}>{g.members?.length || 0} entitas</td>
                  <td style={{ fontSize: 12, color: 'var(--text-faint)' }}>{g.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field">
              <label className="erp-label">Grup Konsolidasi *</label>
              <select className="erp-select" value={selectedGroupId} onChange={e => setSelectedGroupId(e.target.value)} style={{ minWidth: 240 }}>
                <option value="">Pilih Grup</option>
                {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div className="erp-field"><label className="erp-label">Per Tanggal</label><input className="erp-input" type="date" value={asOf} onChange={e => setAsOf(e.target.value)} /></div>
            <button className="erp-btn erp-btn-primary" onClick={runConsolidation} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Play size={14} />} Jalankan Konsolidasi
            </button>
          </div>
        </div>

        {result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{result.group_name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Per tanggal: {result.as_of}</div>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div className="erp-card" style={{ flex: '1 1 150px', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Building2 size={16} color="#2563eb" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Aset</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#2563eb' }}>{fmt(result.assets)}</div>
              </div>
              <div className="erp-card" style={{ flex: '1 1 150px', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Scale size={16} color="#dc2626" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Kewajiban</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#dc2626' }}>{fmt(result.liabilities)}</div>
              </div>
              <div className="erp-card" style={{ flex: '1 1 150px', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Landmark size={16} color="#7c3aed" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Ekuitas</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#7c3aed' }}>{fmt(result.equity)}</div>
              </div>
              <div className="erp-card" style={{ flex: '1 1 150px', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <TrendingUp size={16} color="#16a34a" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Pendapatan</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#16a34a' }}>{fmt(result.revenue)}</div>
              </div>
              <div className="erp-card" style={{ flex: '1 1 150px', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <TrendingDown size={16} color="#ea580c" />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Beban</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#ea580c' }}>{fmt(result.expense)}</div>
              </div>
              <div className="erp-card" style={{ flex: '1 1 150px', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <DollarSign size={16} color={result.net_income >= 0 ? '#16a34a' : '#dc2626'} />
                  <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Laba Bersih</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: result.net_income >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(result.net_income)}</div>
              </div>
            </div>

            <div className="erp-card">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14 }}>
                Ringkasan Konsolidasi
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 180 }}>Pos</th>
                    <th style={{ textAlign: 'right' }}>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}><Building2 size={14} color="#2563eb" /> Aset</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 600, color: '#2563eb' }}>{fmt(result.assets)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}><Scale size={14} color="#dc2626" /> Kewajiban</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 600, color: '#dc2626' }}>{fmt(result.liabilities)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}><Landmark size={14} color="#7c3aed" /> Ekuitas</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 600, color: '#7c3aed' }}>{fmt(result.equity)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}><TrendingUp size={14} color="#16a34a" /> Pendapatan</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 600, color: '#16a34a' }}>{fmt(result.revenue)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}><TrendingDown size={14} color="#ea580c" /> Beban</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 600, color: '#ea580c' }}>{fmt(result.expense)}</td>
                  </tr>
                  <tr style={{ background: result.net_income >= 0 ? '#f0fdf4' : '#fef2f2' }}>
                    <td style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}><DollarSign size={14} color={result.net_income >= 0 ? '#16a34a' : '#dc2626'} /> Laba Bersih</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 14, fontWeight: 800, color: result.net_income >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(result.net_income)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {result.member_breakdown && result.member_breakdown.length > 0 && (
              <div className="erp-card">
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14 }}>
                  Breakdown per Entitas Anggota
                </div>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Entitas</th>
                      <th style={{ textAlign: 'right' }}>Kepemilikan</th>
                      <th style={{ textAlign: 'right' }}>Aset</th>
                      <th style={{ textAlign: 'right' }}>Kewajiban</th>
                      <th style={{ textAlign: 'right' }}>Ekuitas</th>
                      <th style={{ textAlign: 'right' }}>Pendapatan</th>
                      <th style={{ textAlign: 'right' }}>Beban</th>
                      <th style={{ textAlign: 'right' }}>Laba Bersih</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.member_breakdown.map((m, idx) => (
                      <tr key={idx}>
                        <td style={{ fontSize: 12, fontWeight: 600 }}>{m.entity_name}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{m.ownership_pct}%</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(m.assets)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(m.liabilities)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(m.equity)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(m.revenue)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>{fmt(m.expense)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: m.net_income >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(m.net_income)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {!result && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <Layers size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih grup dan tanggal, lalu klik &quot;Jalankan Konsolidasi&quot; untuk melihat hasil.</p>
          </div>
        )}
      </div>
    </div>
  );
}
