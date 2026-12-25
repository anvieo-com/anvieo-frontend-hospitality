'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, ScrollText } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SectionCard, StatusBadge } from '../components/SpaPrimitives';
import { extractErrorMessage, formatDateTime, shortId } from '../components/spaTypes';

interface AuditRow { id: string; action: string; entity_type: string; entity_id?: string | null; reason?: string | null; entry_hash?: string | null; created_at?: string | null; }
interface NotifRow { id: string; event_type: string; channel: string; recipient_contact: string; status: string; }

export default function SpaAuditPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [notifs, setNotifs] = useState<NotifRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [lg, nf] = await Promise.all([
        api.get<AuditRow[]>(`/spa-wellness/audit-logs?outlet_id=${selectedOutletId}&limit=100`),
        api.get<NotifRow[]>(`/spa-wellness/notifications?outlet_id=${selectedOutletId}&limit=50`),
      ]);
      setLogs(lg || []);
      setNotifs(nf || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Log Audit Imutabel & Notifikasi"
      subtitle="Append-only SHA-256 hash chain · Antrean WhatsApp (Quiet Hours 21:00–07:00)"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
    >
      <FeedbackBanner error={error} onClear={() => setError(null)} />

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, alignItems: 'start' }}>
        <SectionCard title={`Audit Log SHA-256 (${logs.length})`} icon={<ScrollText size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Menampilkan maks 100 log terakhir</span>}>
          {logs.length === 0 ? <EmptyState message="Belum ada entri audit log." /> : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 150 }}>Waktu</th>
                  <th style={{ minWidth: 180 }}>Aksi & Entitas</th>
                  <th style={{ minWidth: 200 }}>Alasan & Entry Hash</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontSize: 11.5 }}>{formatDateTime(l.created_at)}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{l.action}</div>
                      <div style={{ fontSize: 11, color: 'var(--brand)' }}>{l.entity_type} · {shortId(l.entity_id)}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: 12 }}>{l.reason || '-'}</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-faint)' }}>{l.entry_hash?.slice(0, 28) || '-'}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title={`Antrean Notifikasi (${notifs.length})`} icon={<Bell size={14} />} flushTable>
          {notifs.length === 0 ? <EmptyState message="Belum ada log notifikasi." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Event & Kontak</th><th style={{ textAlign: 'center' }}>Status</th></tr></thead>
              <tbody>
                {notifs.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{n.event_type}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{n.channel} · {n.recipient_contact}</div>
                    </td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={n.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>
    </SpaShell>
  );
}
