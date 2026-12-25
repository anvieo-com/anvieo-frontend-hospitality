'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, BookOpen, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2, Select2Option } from '@/components/Select2';

interface COAItem {
  id: string;
  code: string;
  name: string;
}

interface PartnerItem {
  id: string;
  name: string;
  type: string;
}

interface SubLedgerEntry {
  date: string;
  journal_number: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

interface SubLedgerData {
  account_code: string;
  account_name: string;
  partner_name: string;
  opening_balance: number;
  entries: SubLedgerEntry[];
  closing_balance: number;
  total_debit: number;
  total_credit: number;
  period_start: string;
  period_end: string;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function SubLedgerPage() {
  const { canRead } = usePerm('/finance/laporan/sub-ledger');
  const [loading, setLoading] = useState(false);
  const [coaList, setCoaList] = useState<COAItem[]>([]);
  const [partnerList, setPartnerList] = useState<PartnerItem[]>([]);
  const [coaId, setCoaId] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-01-01`;
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<SubLedgerData | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const coaOptions: Select2Option[] = useMemo(() => {
    return coaList.map((c) => ({
      value: c.id,
      label: `${c.code} - ${c.name}`,
    }));
  }, [coaList]);

  const partnerOptions: Select2Option[] = useMemo(() => {
    return [
      { value: '', label: 'Semua Partner' },
      ...partnerList.map((p) => ({
        value: p.id,
        label: p.name,
        badge: p.type,
      }))
    ];
  }, [partnerList]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  useEffect(() => {
    const fetchCOA = async () => {
      try {
        const res = await api.get('/finance/coa');
        const list = (res.data || res || []).filter((c: any) => !c.is_header);
        setCoaList(list);
      } catch {}
    };
    const fetchPartners = async () => {
      try {
        const res = await api.get('/partners');
        setPartnerList(res.data || res || []);
      } catch {}
    };
    fetchCOA();
    fetchPartners();
  }, []);

  const fetchReport = async () => {
    if (!coaId) { notify('Pilih akun COA', false); return; }
    if (!startDate || !endDate) { notify('Pilih periode', false); return; }
    setLoading(true);
    try {
      let url = `/finance/reports/sub-ledger?coa_id=${coaId}&start_date=${startDate}&end_date=${endDate}`;
      if (partnerId) url += `&partner_id=${partnerId}`;
      const res = await api.get(url);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat sub ledger..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Sub Ledger</div>
          <div className="erp-topbar-sub">Laporan detail per akun dan mitra</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="erp-field" style={{ minWidth: 260, flex: 1 }}>
              <label className="erp-label">Akun COA *</label>
              <Select2
                value={coaId}
                onChange={(val) => setCoaId(val)}
                options={coaOptions}
                placeholder="-- Pilih Akun COA --"
                searchPlaceholder="Cari kode atau nama akun..."
              />
            </div>
            <div className="erp-field" style={{ minWidth: 220, flex: 1 }}>
              <label className="erp-label">Partner (Customer/Vendor)</label>
              <Select2
                value={partnerId}
                onChange={(val) => setPartnerId(val)}
                options={partnerOptions}
                placeholder="Semua Partner"
                searchPlaceholder="Cari nama partner..."
                allowClear
              />
            </div>
            <div className="erp-field"><label className="erp-label">Dari Tanggal</label><input className="erp-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
            <div className="erp-field"><label className="erp-label">Sampai Tanggal</label><input className="erp-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{data.account_code} - {data.account_name}</div>
              {data.partner_name && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#2563eb', marginBottom: 2 }}>
                  <Users size={12} /> Partner: {data.partner_name}
                </div>
              )}
              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Periode: {data.period_start || startDate} s/d {data.period_end || endDate}</div>
            </div>

            <div className="erp-card">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Tanggal</th>
                    <th style={{ width: 130 }}>Jurnal</th>
                    <th>Deskripsi</th>
                    <th style={{ textAlign: 'right' }}>Debit</th>
                    <th style={{ textAlign: 'right' }}>Kredit</th>
                    <th style={{ textAlign: 'right' }}>Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ background: '#f8fafc', fontWeight: 600 }}>
                    <td colSpan={3} style={{ padding: '8px 10px', fontSize: 12, fontStyle: 'italic' }}>Saldo Awal</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>-</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>-</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(data.opening_balance)}</td>
                  </tr>
                  {(!data.entries || data.entries.length === 0) ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada transaksi pada periode ini</td></tr>
                  ) : data.entries.map((entry, idx) => (
                    <tr key={idx}>
                      <td style={{ fontSize: 12 }}>{entry.date}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#2563eb' }}>{entry.journal_number}</td>
                      <td style={{ fontSize: 12 }}>{entry.description}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: entry.debit > 0 ? '#16a34a' : 'var(--text-faint)' }}>{entry.debit > 0 ? fmt(entry.debit) : '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: entry.credit > 0 ? '#dc2626' : 'var(--text-faint)' }}>{entry.credit > 0 ? fmt(entry.credit) : '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(entry.balance)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ fontWeight: 700, background: '#f8fafc' }}>
                    <td colSpan={3} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>Total</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(data.total_debit)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(data.total_credit)}</td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
                  </tr>
                  <tr style={{ fontWeight: 800, background: '#eff6ff' }}>
                    <td colSpan={3} style={{ padding: '8px 10px', borderTop: '2px solid #2563eb', textAlign: 'right', fontSize: 13, color: '#2563eb' }}>Saldo Akhir</td>
                    <td colSpan={2} style={{ padding: '8px 10px', borderTop: '2px solid #2563eb' }}></td>
                    <td style={{ padding: '8px 10px', borderTop: '2px solid #2563eb', textAlign: 'right', fontFamily: 'monospace', fontSize: 14, color: '#2563eb' }}>{fmt(data.closing_balance)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <BookOpen size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih akun, partner, dan periode, lalu klik &quot;Tampilkan&quot; untuk melihat sub ledger.</p>
          </div>
        )}
      </div>
    </div>
  );
}
