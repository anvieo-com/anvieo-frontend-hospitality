'use client';

import React, { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, FileText, Download, FileSpreadsheet } from 'lucide-react';
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from '@/lib/reportExportHelper';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface AccountingPolicy {
  id: string;
  number: number;
  title: string;
  description: string;
}

interface BalanceSheetNote {
  account_code: string;
  account_name: string;
  current_year: number;
  previous_year: number;
  description: string;
}

interface IncomeStatementNote {
  account_code: string;
  account_name: string;
  current_year: number;
  previous_year: number;
  description: string;
}

interface Commitment {
  id: string;
  type: string;
  description: string;
  amount: number;
}

interface RelatedParty {
  id: string;
  name: string;
  relationship: string;
  transaction_type: string;
  amount: number;
}

interface CALKData {
  year: number;
  company_name: string;
  accounting_policies: AccountingPolicy[];
  balance_sheet_notes: BalanceSheetNote[];
  income_statement_notes: IncomeStatementNote[];
  commitments: Commitment[];
  related_parties: RelatedParty[];
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function CALKPage() {
  const { canRead } = usePerm('/finance/laporan/calk');
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<CALKData | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = async () => {
    if (!year) { notify('Pilih tahun', false); return; }
    setLoading(true);
    try {
      const res = await api.get(`/finance/reports/calk/${year}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  const handleExportExcel = () => {
    if (!data) return;
    const headers = ['Kategori / Catatan', 'Deskripsi / Akun', 'Tahun Berjalan (Rp)', 'Tahun Lalu (Rp)'];
    const rows: (string | number)[][] = [];
    rows.push(['INFORMASI UMUM', '', '', '']);
    rows.push(['Nama Perusahaan', data.company_name || '', '', '']);
    rows.push(['Tahun Pelaporan', data.year, '', '']);
    rows.push([]);
    rows.push(['KEBIJAKAN AKUNTANSI PENTING', '', '', '']);
    (data.accounting_policies || []).forEach(p => {
      rows.push([`${p.number}. ${p.title}`, p.description, '', '']);
    });
    rows.push([]);
    rows.push(['CATATAN POS NERACA', '', '', '']);
    (data.balance_sheet_notes || []).forEach(n => {
      rows.push([n.account_code, n.account_name, n.current_year, n.previous_year]);
    });
    rows.push([]);
    rows.push(['CATATAN POS LABA RUGI', '', '', '']);
    (data.income_statement_notes || []).forEach(n => {
      rows.push([n.account_code, n.account_name, n.current_year, n.previous_year]);
    });

    exportGenericTableToExcel({
      filename: `CALK_${year}`,
      title: 'CATATAN ATAS LAPORAN KEUANGAN (CALK)',
      subtitle: `Tahun yang berakhir pada 31 Desember ${year}`,
      companyName: data.company_name,
      headers,
      rows
    });
  };

  const handleExportWord = () => {
    if (!data) return;
    const headers = ['Kategori / Catatan', 'Deskripsi / Akun', 'Tahun Berjalan (Rp)', 'Tahun Lalu (Rp)'];
    const rows: (string | number)[][] = [];
    rows.push(['INFORMASI UMUM', '', '', '']);
    rows.push(['Nama Perusahaan', data.company_name || '', '', '']);
    rows.push(['Tahun Pelaporan', data.year, '', '']);
    rows.push(['', '', '', '']);
    rows.push(['KEBIJAKAN AKUNTANSI PENTING', '', '', '']);
    (data.accounting_policies || []).forEach(p => {
      rows.push([`${p.number}. ${p.title}`, p.description, '', '']);
    });
    rows.push(['', '', '', '']);
    rows.push(['CATATAN POS NERACA', '', '', '']);
    (data.balance_sheet_notes || []).forEach(n => {
      rows.push([n.account_code, n.account_name, fmt(n.current_year), fmt(n.previous_year)]);
    });
    rows.push(['', '', '', '']);
    rows.push(['CATATAN POS LABA RUGI', '', '', '']);
    (data.income_statement_notes || []).forEach(n => {
      rows.push([n.account_code, n.account_name, fmt(n.current_year), fmt(n.previous_year)]);
    });

    exportGenericTableToWord({
      filename: `CALK_${year}`,
      title: 'CATATAN ATAS LAPORAN KEUANGAN (CALK)',
      subtitle: `Tahun yang berakhir pada 31 Desember ${year}`,
      companyName: data.company_name,
      headers,
      rows
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `CALK_${year}`, 'portrait');
    }
  };

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat CALK..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">CALK (Catatan Atas Laporan Keuangan)</div>
          <div className="erp-topbar-sub">Catatan dan penjelasan laporan keuangan</div>
        </div>
        {data && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="erp-btn" onClick={handleExportPdf} style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="Unduh PDF">
              <Download size={14} /> Unduh PDF
            </button>
            <button className="erp-btn" onClick={handleExportWord} style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="Unduh Word (.doc)">
              <FileText size={14} /> Unduh Word
            </button>
            <button className="erp-btn" onClick={handleExportExcel} style={{ display: 'flex', alignItems: 'center', gap: 6 }} title="Unduh Excel (.xlsx)">
              <FileSpreadsheet size={14} /> Unduh Excel
            </button>
          </div>
        )}
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field">
              <label className="erp-label">Tahun *</label>
              <select className="erp-select" value={year} onChange={e => setYear(Number(e.target.value))}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {data && (
          <div id="report-canvas" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{data.company_name || 'Perusahaan'}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#2563eb', marginTop: 4 }}>CATATAN ATAS LAPORAN KEUANGAN</div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>Tahun yang berakhir pada 31 Desember {data.year}</div>
            </div>

            <div className="erp-card">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#2563eb' }}>
                1. Kebijakan Akuntansi
              </div>
              <div style={{ padding: 16 }}>
                {(!data.accounting_policies || data.accounting_policies.length === 0) ? (
                  <div style={{ color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada kebijakan akuntansi</div>
                ) : (
                  <ol style={{ margin: 0, paddingLeft: 20 }}>
                    {data.accounting_policies.map((policy, idx) => (
                      <li key={policy.id || idx} style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{policy.title}</div>
                        <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.6 }}>{policy.description}</div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <div className="erp-card">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#2563eb' }}>
                2. Catatan Neraca
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Kode</th>
                    <th>Nama Akun</th>
                    <th>Deskripsi</th>
                    <th style={{ textAlign: 'right' }}>Tahun Berjalan</th>
                    <th style={{ textAlign: 'right' }}>Tahun Sebelumnya</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.balance_sheet_notes || data.balance_sheet_notes.length === 0) ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada catatan neraca</td></tr>
                  ) : data.balance_sheet_notes.map((note, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{note.account_code}</td>
                      <td style={{ fontSize: 12, fontWeight: 600 }}>{note.account_name}</td>
                      <td style={{ fontSize: 12, color: '#475569' }}>{note.description}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(note.current_year)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: 'var(--text-faint)' }}>{fmt(note.previous_year)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="erp-card">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#2563eb' }}>
                3. Catatan Laba Rugi
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Kode</th>
                    <th>Nama Akun</th>
                    <th>Deskripsi</th>
                    <th style={{ textAlign: 'right' }}>Tahun Berjalan</th>
                    <th style={{ textAlign: 'right' }}>Tahun Sebelumnya</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.income_statement_notes || data.income_statement_notes.length === 0) ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada catatan laba rugi</td></tr>
                  ) : data.income_statement_notes.map((note, idx) => (
                    <tr key={idx}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{note.account_code}</td>
                      <td style={{ fontSize: 12, fontWeight: 600 }}>{note.account_name}</td>
                      <td style={{ fontSize: 12, color: '#475569' }}>{note.description}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(note.current_year)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: 'var(--text-faint)' }}>{fmt(note.previous_year)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="erp-card">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#2563eb' }}>
                4. Komitmen
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 120 }}>Jenis</th>
                    <th>Deskripsi</th>
                    <th style={{ textAlign: 'right' }}>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.commitments || data.commitments.length === 0) ? (
                    <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada komitmen</td></tr>
                  ) : data.commitments.map((item, idx) => (
                    <tr key={item.id || idx}>
                      <td style={{ fontSize: 12, fontWeight: 600 }}>{item.type}</td>
                      <td style={{ fontSize: 12 }}>{item.description}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="erp-card">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#2563eb' }}>
                5. Pihak Berelasi
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Hubungan</th>
                    <th>Jenis Transaksi</th>
                    <th style={{ textAlign: 'right' }}>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data.related_parties || data.related_parties.length === 0) ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada pihak berelasi</td></tr>
                  ) : data.related_parties.map((party, idx) => (
                    <tr key={party.id || idx}>
                      <td style={{ fontSize: 12, fontWeight: 600 }}>{party.name}</td>
                      <td style={{ fontSize: 12 }}>{party.relationship}</td>
                      <td style={{ fontSize: 12 }}>{party.transaction_type}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(party.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <FileText size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih tahun dan klik &quot;Tampilkan&quot; untuk melihat CALK.</p>
          </div>
        )}
      </div>
    </div>
  );
}
