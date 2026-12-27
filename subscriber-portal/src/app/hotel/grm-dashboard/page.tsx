'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { getLocalDateIso } from '@/lib/hotelDateUtils';
import { fmtCurrency, fmtDateTime } from '@/lib/styles';
import { Badge, EmptyRow, Field, GrmPage, Stats, useToast } from '@/components/hotel/grm/kit';
import { INCIDENT_STATUS, SEVERITIES, isOpen, slaTone, type Feedback, type Incident } from '@/components/hotel/grm/types';

interface VipGuest {
  id: string; name: string; vip_tier: string; room_number: string; status: string; phone: string;
  pillow_preference: string; bed_preference: string; notes: string; nights: number; revenue: number;
}
interface Summary { vip_guests: VipGuest[]; incidents: Incident[]; feedbacks: Feedback[]; nps: number | null; average_rating: number | null }

const EMPTY: Summary = { vip_guests: [], incidents: [], feedbacks: [], nps: null, average_rating: null };
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return getLocalDateIso(d);
};

export default function GrmDashboardPage() {
  const [from, setFrom] = useState(() => daysAgo(29));
  const [to, setTo] = useState(() => daysAgo(0));
  const [data, setData] = useState<Summary>(EMPTY);
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [toast, notify] = useToast();

  const fetchData = useCallback(async () => {
    if (!from || !to) return;
    setLoading(true);
    try {
      setData(await api.get<Summary>(`/hotel/grm/summary?date_from=${from}&date_to=${to}`));
      setNow(Date.now());
    } catch (e) {
      notify(apiErrorMessage(e, 'Ringkasan GRM belum bisa dimuat'), false);
    } finally {
      setLoading(false);
    }
  }, [from, to, notify]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const active = data.incidents.filter(isOpen);
  const unhappy = data.feedbacks.filter((f) => f.follow_up_needed && !f.follow_up_resolved);
  const heading = (title: string, href: string) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 14 }}><b>{title}</b><Link href={href} style={{ fontSize: 12 }}>Lihat semua</Link></div>
  );

  return (
    <GrmPage icon={Heart} title="Guest Relation" subtitle="Tamu VIP, keluhan yang belum selesai, dan kepuasan tamu" loading={loading} onRefresh={fetchData}>
      {toast}
      <div className="erp-card" style={{ padding: 14, display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <Field label="Insiden dan kuesioner dari" width={170}><input type="date" className="erp-input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="Sampai" width={170}><input type="date" className="erp-input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
        {[['Hari ini', 0], ['7 hari', 6], ['30 hari', 29]].map(([label, n]) => (
          <button key={label} type="button" className="erp-btn" onClick={() => { setFrom(daysAgo(Number(n))); setTo(daysAgo(0)); }}>{label}</button>
        ))}
      </div>
      <Stats items={[
        { label: 'Tamu VIP hari ini', value: data.vip_guests.length, note: 'Menginap atau tiba hari ini', color: '#db2777' },
        { label: 'Insiden belum selesai', value: active.length, note: 'Semua tanggal', color: '#dc2626' },
        { label: 'Net Promoter Score', value: data.nps ?? '-', note: `${data.feedbacks.length} kuesioner`, color: '#2563eb' },
        { label: 'Nilai layanan rata-rata', value: data.average_rating ? `${data.average_rating} / 5` : '-', color: '#d97706' },
      ]} />

      <div className="erp-card" style={{ padding: 0 }}>
        {heading('Tamu VIP', '/hotel/grm/guests')}
        <div style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>Tamu</th><th>Kamar</th><th>Preferensi</th><th>Catatan</th><th>Riwayat</th></tr></thead>
            <tbody>
              {data.vip_guests.map((g) => (
                <tr key={g.id}>
                  <td><b>{g.name}</b> <Badge tone={[g.vip_tier, '#fef3c7', '#b45309']} /><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{g.phone}</div></td>
                  <td><b>{g.room_number || 'Belum ada'}</b><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{g.status === 'in_house' ? 'Menginap' : 'Tiba hari ini'}</div></td>
                  <td>{[g.pillow_preference && `Bantal: ${g.pillow_preference}`, g.bed_preference && `Kasur: ${g.bed_preference}`].filter(Boolean).join(', ') || '-'}</td>
                  <td style={{ maxWidth: 280, fontSize: 12 }}>{g.notes || '-'}</td>
                  <td style={{ fontSize: 12 }}>{g.nights} malam, {fmtCurrency(g.revenue)}</td>
                </tr>
              ))}
              {!loading && !data.vip_guests.length && <EmptyRow span={5} text="Tidak ada tamu VIP yang menginap atau tiba hari ini." />}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16, alignItems: 'start' }}>
        <div className="erp-card" style={{ padding: 0 }}>
          {heading('Insiden belum selesai', '/hotel/grm/responses')}
          <table className="erp-table"><tbody>
            {active.slice(0, 8).map((i) => {
              const sla = slaTone(i, now);
              return (
                <tr key={i.id}>
                  <td><b>Kamar {i.room_number}</b><div style={{ fontSize: 12 }}>{i.title}</div></td>
                  <td>{SEVERITIES[i.severity] && <Badge tone={SEVERITIES[i.severity]} />} {INCIDENT_STATUS[i.status] && <Badge tone={INCIDENT_STATUS[i.status]} />}</td>
                  <td>{sla && <Badge tone={sla} />}</td>
                </tr>
              );
            })}
            {!loading && !active.length && <EmptyRow span={3} text="Semua insiden sudah selesai." />}
          </tbody></table>
        </div>
        <div className="erp-card" style={{ padding: 0 }}>
          {heading('Tamu yang perlu dihubungi', '/hotel/grm/feedbacks')}
          <table className="erp-table"><tbody>
            {unhappy.slice(0, 8).map((f) => (
              <tr key={f.id}>
                <td><b>{f.guest_name}</b><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{f.created_at && fmtDateTime(f.created_at)}</div></td>
                <td><Badge tone={[`${f.nps_score} / 10`, '#fee2e2', '#dc2626']} /></td>
                <td style={{ fontSize: 12 }}>{f.comment || '-'}</td>
              </tr>
            ))}
            {!loading && !unhappy.length && <EmptyRow span={3} text="Tidak ada tamu yang perlu dihubungi." />}
          </tbody></table>
        </div>
      </div>
    </GrmPage>
  );
}
