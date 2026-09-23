'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, RefreshCw, Users } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

interface CampaignMemberRow {
  id: string;
  campaign_id: string;
  campaign_name: string;
  contact_id: string | null;
  lead_id: string | null;
  status: string;
  created_at: string;
  contact_name?: string | null;
  lead_name?: string | null;
}

export default function CampaignMembersPage() {
  const router = useRouter();
  const { can } = useCrmPerm('campaigns');

  const [members, setMembers] = useState<CampaignMemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/campaigns/members');
      setMembers(res.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat member campaign', false); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const updateMemberStatus = async (memberId: string, status: string) => {
    try {
      await api.put(`/crm/campaign-members/${memberId}`, { status });
      notify('Status member diperbarui');
      fetchMembers();
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui status', false); }
  };

  if (loading) {
    return <div className="erp-page"><div className="erp-scroll"><LoadingOverlay loading /></div></div>;
  }

  const statusFiltered = (status: string) => members.filter(m => m.status === status).length;

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/campaigns')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Member Campaign</div>
            <div className="erp-topbar-sub">Daftar semua member campaign</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={fetchMembers}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
          {[
            { label: 'Total Members', value: fmt(members.length), color: '#2563eb' },
            { label: 'Sent', value: fmt(statusFiltered('sent')), color: '#d97706' },
            { label: 'Opened', value: fmt(statusFiltered('opened')), color: '#0891b2' },
            { label: 'Responded', value: fmt(statusFiltered('responded')), color: '#7c3aed' },
            { label: 'Converted', value: fmt(statusFiltered('converted')), color: '#059669' },
          ].map(c => (
            <div key={c.label} className="erp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b' }}>{c.label}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: c.color }} className="dark-keep-color">{c.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          {members.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 40 }}>Belum ada member campaign.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr><th>Campaign</th><th>Contact / Lead</th><th>Status</th><th>Joined</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {members.map(mem => (
                    <tr key={mem.id}>
                      <td>
                        <button onClick={() => router.push(`/crm/campaigns/${mem.campaign_id}`)} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontWeight: 700, fontSize: 13, padding: 0 }}>
                          {mem.campaign_name}
                        </button>
                      </td>
                      <td style={{ fontWeight: 700 }}>{mem.contact_name || mem.lead_name || '-'}</td>
                      <td>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: mem.status === 'converted' ? '#d1fae5' : mem.status === 'responded' ? '#fef3c7' : '#f1f5f9', color: mem.status === 'converted' ? '#059669' : mem.status === 'responded' ? '#b45309' : '#475569' }}>
                          {mem.status}
                        </span>
                      </td>
                      <td style={{ fontSize: 12 }}>{fmtDate(mem.created_at)}</td>
                      <td>
                        <select className="erp-select" style={{ width: 130 }} value={mem.status} onChange={e => updateMemberStatus(mem.id, e.target.value)}>
                          <option value="sent">Sent</option>
                          <option value="opened">Opened</option>
                          <option value="responded">Responded</option>
                          <option value="converted">Converted</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
</div>
  );
}
