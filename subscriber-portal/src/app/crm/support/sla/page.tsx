'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  AlertTriangle, RefreshCw, Clock, Shield, BarChart3,
} from 'lucide-react';

interface SlaTicket {
  id: string;
  ticket_number: string;
  subject: string;
  sla_type: string;
}

export default function SlaPage() {
  const { canRead } = usePerm('/crm/tickets');

  const [loading, setLoading] = useState(true);
  const [breached, setBreached] = useState<SlaTicket[]>([]);
  const [stats, setStats] = useState({ open: 0, breached: 0, approaching: 0, ok: 0 });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes] = await Promise.all([
        api.get('/crm/support-tickets').catch(() => ({ data: [] })),
      ]);
      const tickets: any[] = listRes.data || [];
      const now = new Date();
      const openTickets = tickets.filter((t) => ['new', 'open', 'in_progress', 'waiting_customer'].includes(t.status));
      const breached = openTickets.filter((t) => t.sla_response_due && new Date(t.sla_response_due) < now);
      const approaching = openTickets.filter((t) => {
        if (!t.sla_response_due) return false;
        const diff = (new Date(t.sla_response_due).getTime() - now.getTime()) / 1000;
        return diff >= 0 && diff <= 3600;
      });
      const ok = openTickets.filter((t) => {
        if (!t.sla_response_due) return true;
        const diff = (new Date(t.sla_response_due).getTime() - now.getTime()) / 1000;
        return diff > 3600;
      });
      setStats({ open: openTickets.length, breached: breached.length, approaching: approaching.length, ok: ok.length });
      setBreached(breached.map((t) => ({ id: t.id, ticket_number: t.ticket_number, subject: t.subject, sla_type: 'response' })));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat SLA..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(220,38,38,0.1)', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Shield size={20} /></div>
          <div>
            <div className="erp-topbar-title">SLA Monitoring</div>
            <div className="erp-topbar-sub">Pantau status SLA ticket support</div>
          </div>
        </div>
        <button onClick={fetchData} className="erp-btn"><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Open Tickets', value: stats.open, color: '#2563eb' },
            { label: 'SLA OK', value: stats.ok, color: '#059669' },
            { label: 'Approaching', value: stats.approaching, color: '#d97706' },
            { label: 'Breached', value: stats.breached, color: '#dc2626' },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{kpi.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} style={{ color: '#dc2626' }} /> Ticket Breached
          </div>
          <table className="erp-table">
            <thead><tr><th>Ticket</th><th>Subjek</th><th>SLA Type</th></tr></thead>
            <tbody>
              {breached.length === 0 && !loading && (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Tidak ada ticket breached</td></tr>
              )}
              {breached.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{t.ticket_number}</td>
                  <td style={{ fontSize: 12 }}>{t.subject}</td>
                  <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#fee2e2', color: '#dc2626' }}>{t.sla_type}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
