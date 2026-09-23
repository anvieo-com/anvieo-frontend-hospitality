'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Users, TrendingUp, Building2, PieChart, Clock, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface Contact {
  id: string;
  first_name: string;
  last_name?: string;
  email?: string;
  company_id?: string;
  company_name?: string;
  owner_id?: string;
  owner_name?: string;
  updated_at?: string;
  created_at?: string;
}

const CHART_COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5'];
const STALE_DAYS = 30;

const fullName = (c: Contact) => [c.first_name, c.last_name].filter(Boolean).join(' ') || '-';

export default function ContactReportsPage() {
  const { canRead } = usePerm('/crm/contacts');

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // ambil hingga 300 kontak (3 halaman x 100) untuk agregasi laporan
      const pages = await Promise.all([
        api.get('/crm/contacts?page=1&limit=100'),
        api.get('/crm/contacts?page=2&limit=100').catch(() => ({ data: [] })),
        api.get('/crm/contacts?page=3&limit=100').catch(() => ({ data: [] })),
      ]);
      setContacts(pages.flatMap((p: any) => p.data || []));
    } catch (e: any) { notify(e?.message || 'Gagal memuat data laporan', false); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (canRead) fetchData(); }, [canRead, fetchData]);

  // 1) TREND PERTUMBUHAN KONTAK (6 bulan terakhir)
  const growthTrend = useMemo(() => {
    const months: { key: string; label: string; count: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('id-ID', { month: 'short' }),
        count: 0,
      });
    }
    contacts.forEach((c) => {
      if (!c.created_at) return;
      const d = new Date(c.created_at);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) m.count++;
    });
    return months;
  }, [contacts]);
  const maxTrend = Math.max(1, ...growthTrend.map((m) => m.count));

  // 2) KONTAK PER PERUSAHAAN (TOP 10)
  const byCompany = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    contacts.forEach((c) => {
      const key = c.company_id || '_none';
      const name = c.company_name || 'Tanpa Perusahaan';
      const cur = map.get(key) || { name, count: 0 };
      cur.count++;
      map.set(key, cur);
    });
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 10);
  }, [contacts]);
  const maxCompany = Math.max(1, ...byCompany.map((c) => c.count));

  // 3) DISTRIBUSI PER OWNER (PIE)
  const byOwner = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    contacts.forEach((c) => {
      const key = c.owner_id || '_none';
      const label = c.owner_name || (c.owner_id ? `Owner ${String(c.owner_id).slice(0, 8)}` : 'Belum Ditugaskan');
      const cur = map.get(key) || { label, count: 0 };
      cur.count++;
      map.set(key, cur);
    });
    const entries = [...map.values()].sort((a, b) => b.count - a.count);
    const top = entries.slice(0, 6);
    const rest = entries.slice(6).reduce((s, e) => s + e.count, 0);
    if (rest > 0) top.push({ label: 'Lainnya', count: rest });
    return top;
  }, [contacts]);
  const ownerTotal = byOwner.reduce((s, o) => s + o.count, 0) || 1;

  // pie segments via conic-gradient
  const ownerPie = useMemo(() => {
    let acc = 0;
    const total = ownerTotal;
    const stops = byOwner.map((o, i) => {
      const from = (acc / total) * 100;
      acc += o.count;
      const to = (acc / total) * 100;
      return `${CHART_COLORS[i % CHART_COLORS.length]} ${from}% ${to}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [byOwner, ownerTotal]);

  // 4) KONTAK STALE (tidak ada aktivitas > 30 hari, pakai updated_at)
  const staleContacts = useMemo(() => {
    const cutoff = Date.now() - STALE_DAYS * 24 * 60 * 60 * 1000;
    return contacts
      .filter((c) => c.updated_at && new Date(c.updated_at).getTime() < cutoff)
      .sort((a, b) => new Date(a.updated_at!).getTime() - new Date(b.updated_at!).getTime())
      .slice(0, 20)
      .map((c) => ({ ...c, staleDays: Math.floor((Date.now() - new Date(c.updated_at!).getTime()) / (24 * 60 * 60 * 1000)) }));
  }, [contacts]);

  if (!canRead) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Menyusun laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/contacts" className="erp-btn-icon" style={{ textDecoration: 'none' }}><ArrowLeft size={15} /></Link>
          <div>
            <div className="erp-topbar-title">Laporan Kontak</div>
            <div className="erp-topbar-sub">Analisis pertumbuhan & kesehatan data kontak (maks. 300 data terbaru)</div>
          </div>
        </div>
        <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="erp-scroll">
        {/* 1) TREND PERTUMBUHAN */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div className="erp-card-label" style={{ marginBottom: 16 }}>
            <TrendingUp size={15} style={{ color: '#2563eb' }} />
            <span>Tren Pertumbuhan Kontak (6 Bulan)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 160 }}>
            {growthTrend.map((m, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>{m.count}</span>
                <div
                  className="dark-keep-bg"
                  style={{
                    width: '100%', maxWidth: 48, height: `${(m.count / maxTrend) * 100}%`,
                    minHeight: m.count > 0 ? 6 : 2, background: '#2563eb', borderRadius: '6px 6px 0 0', opacity: 0.85,
                  }}
                />
                <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* 2) KONTAK PER PERUSAHAAN */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Building2 size={15} style={{ color: '#7c3aed' }} />
              <span>Kontak per Perusahaan (Top 10)</span>
            </div>
            {byCompany.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 12 }}>Belum ada data</div>}
            {byCompany.map((c, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{c.name}</span>
                  <span style={{ fontWeight: 700, color: '#7c3aed' }}>{c.count}</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: 'var(--border, #e2e8f0)', overflow: 'hidden' }}>
                  <div className="dark-keep-bg" style={{ height: '100%', width: `${(c.count / maxCompany) * 100}%`, background: '#7c3aed', borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          {/* 3) DISTRIBUSI PER OWNER */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <PieChart size={15} style={{ color: '#059669' }} />
              <span>Distribusi Kontak per Owner</span>
            </div>
            <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
              <div
                className="dark-keep-bg"
                style={{
                  width: 150, height: 150, borderRadius: '50%', flexShrink: 0,
                  background: ownerPie,
                  boxShadow: 'inset 0 0 0 0 transparent',
                }}
              >
                <div style={{
                  width: 90, height: 90, borderRadius: '50%', margin: '30px auto',
                  background: 'var(--surface, #fff)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column',
                }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{fmt(ownerTotal)}</span>
                  <span style={{ fontSize: 9.5, color: '#94a3b8', textTransform: 'uppercase' }}>Kontak</span>
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 160 }}>
                {byOwner.map((o, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
                    <span className="dark-keep-bg" style={{ width: 10, height: 10, borderRadius: 3, background: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0 }} />
                    <span style={{ fontSize: 11.5, flex: 1, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.label}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>{o.count}</span>
                    <span style={{ fontSize: 10.5, color: '#94a3b8', width: 38, textAlign: 'right' }}>{Math.round((o.count / ownerTotal) * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 4) KONTAK STALE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={15} style={{ color: '#dc2626' }} />
            <span style={{ fontSize: 13, fontWeight: 700 }}>Kontak Stale — Tanpa Aktivitas &gt; {STALE_DAYS} Hari ({staleContacts.length})</span>
          </div>
          <table className="erp-table">
            <thead>
              <tr><th>Nama</th><th>Perusahaan</th><th>Owner</th><th>Aktivitas Terakhir</th><th>Lama Stale</th></tr>
            </thead>
            <tbody>
              {staleContacts.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>
                    <Clock size={26} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                    Tidak ada kontak stale — semua kontak aktif dalam {STALE_DAYS} hari terakhir
                  </td>
                </tr>
              )}
              {staleContacts.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/crm/contacts/${c.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                      {fullName(c)}
                    </Link>
                  </td>
                  <td>{c.company_name || '-'}</td>
                  <td>{c.owner_name || '-'}</td>
                  <td>{fmtDate(c.updated_at)}</td>
                  <td>
                    <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#fee2e2', color: '#dc2626' }}>
                      {c.staleDays} hari
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 12, fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Users size={12} /> Total data dianalisis: {fmt(contacts.length)} kontak
        </div>
      </div>
</div>
  );
}
