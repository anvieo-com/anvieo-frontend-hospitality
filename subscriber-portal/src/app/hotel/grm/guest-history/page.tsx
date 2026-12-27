'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { History, Search } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { fmtCurrency, fmtDate } from '@/lib/styles';
import { Badge, EmptyRow, GrmPage, useToast } from '@/components/hotel/grm/kit';
import { INCIDENT_STATUS, INQUIRY_STATUS, INQUIRY_TYPES, type Incident, type Inquiry } from '@/components/hotel/grm/types';

interface Stay {
  id: string; reservation_no: string; folio_no: string; guest_name: string; phone: string; vip_tier: string;
  room_number: string; room_type: string; check_in_date: string; check_out_date: string; total_nights: number;
  status: string; booking_source: string; total_charges: number; balance: number; special_requests: string;
}

const TABS = [['stays', 'Menginap'], ['incidents', 'Insiden'], ['inquiries', 'Inquiry']] as const;
const LIMIT = 20;

export default function GuestHistoryPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('stays');
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [stays, setStays] = useState<{ data: Stay[]; total: number; total_pages: number }>({ data: [], total: 0, total_pages: 1 });
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, notify] = useToast();

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(text.trim()); setPage(1); }, 350);
    return () => clearTimeout(timer);
  }, [text]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'stays') setStays(await api.get(`/hotel/grm/guest-history?page=${page}&limit=${LIMIT}&search=${encodeURIComponent(search)}`));
      if (tab === 'incidents') setIncidents((await api.get<Incident[]>('/hotel/incidents')) || []);
      if (tab === 'inquiries') setInquiries((await api.get<Inquiry[]>('/hotel/grm/inquiries')) || []);
    } catch (e) {
      notify(apiErrorMessage(e, 'Riwayat belum bisa dimuat'), false);
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, notify]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const has = (value: string) => value.toLowerCase().includes(search.toLowerCase());
  const incidentRows = incidents.filter((i) => has(`${i.ticket_no} ${i.guest_name} ${i.guest_phone} ${i.room_number} ${i.title}`));
  const inquiryRows = inquiries.filter((q) => has(`${q.inquiry_no} ${q.guest_name} ${q.phone} ${q.email}`));
  const small = { fontSize: 11, color: 'var(--text-sub)' };

  return (
    <GrmPage icon={History} title="Riwayat Tamu" subtitle="Masa menginap, insiden, dan inquiry dari data hotel" loading={loading} onRefresh={fetchData}>
      {toast}
      <div className="erp-card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', gap: 10, padding: 14, flexWrap: 'wrap' }}>
          {TABS.map(([key, label]) => <button key={key} type="button" className={`erp-btn ${tab === key ? 'erp-btn-primary' : ''}`} onClick={() => setTab(key)}>{label}</button>)}
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-sub)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nama, telepon, nomor, atau kamar" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            {tab === 'stays' && (
              <>
                <thead><tr><th>Tamu</th><th>Reservasi</th><th>Kamar</th><th>Menginap</th><th>Sumber</th><th style={{ textAlign: 'right' }}>Total Folio</th><th>Status</th><th>Catatan</th></tr></thead>
                <tbody>
                  {stays.data.map((s) => (
                    <tr key={s.id}>
                      <td><b>{s.guest_name}</b> {s.vip_tier !== 'REGULAR' && <Badge tone={[s.vip_tier, '#fef3c7', '#b45309']} />}<div style={small}>{s.phone}</div></td>
                      <td>{s.reservation_no}<div style={small}>{s.folio_no}</div></td>
                      <td><b>{s.room_number || '-'}</b><div style={small}>{s.room_type}</div></td>
                      <td>{fmtDate(s.check_in_date)} - {fmtDate(s.check_out_date)}<div style={small}>{s.total_nights} malam</div></td>
                      <td>{s.booking_source || '-'}</td>
                      <td style={{ textAlign: 'right' }}>{fmtCurrency(s.total_charges)}{s.balance !== 0 && <div style={{ fontSize: 11, color: s.balance > 0 ? '#dc2626' : '#2563eb' }}>{s.balance > 0 ? 'Sisa' : 'Lebih bayar'} {fmtCurrency(Math.abs(s.balance))}</div>}</td>
                      <td><Badge tone={s.status === 'in_house' ? ['Menginap', '#dbeafe', '#2563eb'] : ['Check-out', '#f3f4f6', '#4b5563']} /></td>
                      <td style={{ maxWidth: 240, fontSize: 12 }}>{s.special_requests || '-'}</td>
                    </tr>
                  ))}
                  {!loading && !stays.data.length && <EmptyRow span={8} text={search ? 'Tidak ada tamu yang cocok.' : 'Belum ada tamu yang menginap.'} />}
                </tbody>
              </>
            )}
            {tab === 'incidents' && (
              <>
                <thead><tr><th>Tiket</th><th>Kamar & Tamu</th><th>Keluhan</th><th>Tindakan</th><th>Status</th></tr></thead>
                <tbody>
                  {incidentRows.map((i) => (
                    <tr key={i.id}><td><b>{i.ticket_no}</b><div style={small}>{i.created_at && fmtDate(i.created_at)}</div></td><td><b>{i.room_number}</b> {i.guest_name}</td><td>{i.title}</td><td>{i.action_taken || '-'}</td><td>{INCIDENT_STATUS[i.status] && <Badge tone={INCIDENT_STATUS[i.status]} />}</td></tr>
                  ))}
                  {!loading && !incidentRows.length && <EmptyRow span={5} text="Tidak ada insiden." />}
                </tbody>
              </>
            )}
            {tab === 'inquiries' && (
              <>
                <thead><tr><th>Nomor</th><th>Calon Tamu</th><th>Kebutuhan</th><th>Catatan</th><th>Status</th></tr></thead>
                <tbody>
                  {inquiryRows.map((q) => (
                    <tr key={q.id}><td><b>{q.inquiry_no}</b><div style={small}>{fmtDate(q.inquiry_date)}</div></td><td><b>{q.guest_name}</b><div style={small}>{q.phone}</div></td><td>{INQUIRY_TYPES[q.inquiry_type] || q.inquiry_type}<div style={small}>{q.requested_dates}</div></td><td>{q.notes || '-'}</td><td>{INQUIRY_STATUS[q.status] && <Badge tone={INQUIRY_STATUS[q.status]} />}</td></tr>
                  ))}
                  {!loading && !inquiryRows.length && <EmptyRow span={5} text="Tidak ada inquiry." />}
                </tbody>
              </>
            )}
          </table>
        </div>
        {tab === 'stays' && stays.total > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, fontSize: 12 }}>
            <span>{stays.total} masa menginap</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button type="button" className="erp-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
              {page} / {stays.total_pages}
              <button type="button" className="erp-btn" disabled={page >= stays.total_pages} onClick={() => setPage(page + 1)}>Berikutnya</button>
            </div>
          </div>
        )}
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
        Insiden dan inquiry dikelola di menu <Link href="/hotel/grm/incidents">Insiden</Link> dan <Link href="/hotel/grm/inquiries">Inquiry</Link>.
      </div>
    </GrmPage>
  );
}
