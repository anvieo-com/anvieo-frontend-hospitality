'use client';

import React, { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import { ArrowLeft, UploadCloud, FileSpreadsheet, CheckCircle2, XCircle, AlertTriangle, Download } from 'lucide-react';

const LEAD_FIELDS = [
  { key: 'name', label: 'Nama *', required: true },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Telepon' },
  { key: 'company_name', label: 'Perusahaan' },
  { key: 'job_title', label: 'Jabatan' },
  { key: 'source', label: 'Sumber' },
  { key: 'industry', label: 'Industri' },
  { key: 'territory', label: 'Territori' },
  { key: 'notes', label: 'Catatan' },
];

interface ParsedRow {
  raw: Record<string, string>;
  mapped: Record<string, string>;
  duplicate: boolean;
  duplicateOf?: string;
  errors: string[];
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { cur.push(field.trim()); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (field !== '' || cur.length > 0) { cur.push(field.trim()); rows.push(cur); cur = []; field = ''; }
      if (ch === '\r' && text[i + 1] === '\n') i++;
    } else field += ch;
  }
  if (field !== '' || cur.length > 0) { cur.push(field.trim()); rows.push(cur); }
  return rows.filter(r => r.some(c => c !== ''));
}

/** Minimal xlsx reader via SheetJS if available; falls back to CSV-only. */
async function parseExcel(file: File): Promise<string[][]> {
  try {
    const modName = 'xlsx';
    const XLSX: any = await (Function('m', 'return import(m)')(modName));
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
  } catch {
    throw new Error('Baca .xlsx memerlukan paket "xlsx". Gunakan format CSV untuk saat ini.');
  }
}

function guessMapping(header: string[]): Record<number, string> {
  const aliases: Record<string, string[]> = {
    name: ['nama', 'name', 'nama lengkap', 'full name', 'lead', 'lead name'],
    email: ['email', 'e-mail', 'surel'],
    phone: ['telepon', 'phone', 'hp', 'no. telp', 'no telp', 'mobile', 'whatsapp'],
    company_name: ['perusahaan', 'company', 'company name', 'nama perusahaan'],
    job_title: ['jabatan', 'job title', 'position', 'title'],
    source: ['sumber', 'source', 'lead source'],
    industry: ['industri', 'industry'],
    territory: ['territori', 'territory', 'wilayah', 'region'],
    notes: ['catatan', 'notes', 'keterangan', 'remark'],
  };
  const mapping: Record<number, string> = {};
  header.forEach((h, idx) => {
    const hl = h.toLowerCase().trim();
    for (const [field, list] of Object.entries(aliases)) {
      if (list.includes(hl)) { mapping[idx] = field; return; }
    }
  });
  return mapping;
}

export default function ImportLeadsPage() {
  const router = useRouter();
  const { can } = useCrmPerm('leads');
  const canCreate = can('create');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [showConfirmImport, setShowConfirmImport] = useState(false);
  const [fileName, setFileName] = useState('');
  const [header, setHeader] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<number, string>>({});
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importResult, setImportResult] = useState<{ success: number; failed: number; errors: string[] } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const existingKeys = useRef<Set<string>>(new Set());
  const existingLeads = useRef<Array<{ id: string; name: string; email: string | null; phone: string | null }>>([]);

  const analyzeDuplicates = useCallback((parsed: ParsedRow[]) => {
    const seen = new Set<string>();
    return parsed.map(r => {
      const email = (r.mapped.email || '').toLowerCase().trim();
      const phone = (r.mapped.phone || '').replace(/\D/g, '');
      let duplicate = false;
      let duplicateOf: string | undefined;
      const keyE = email ? `e:${email}` : '';
      const keyP = phone ? `p:${phone}` : '';
      // against existing leads in DB
      const hit = existingLeads.current.find(l =>
        (email && l.email && l.email.toLowerCase() === email) ||
        (phone && l.phone && l.phone.replace(/\D/g, '') === phone)
      );
      if (hit) { duplicate = true; duplicateOf = hit.name; }
      // against earlier rows in the same file
      if (!duplicate && ((keyE && seen.has(keyE)) || (keyP && seen.has(keyP)))) {
        duplicate = true;
        duplicateOf = 'duplikat di dalam file';
      }
      if (keyE) seen.add(keyE);
      if (keyP) seen.add(keyP);
      // existing keys fetched from server check endpoint
      if (!duplicate && ((keyE && existingKeys.current.has(keyE)) || (keyP && existingKeys.current.has(keyP)))) {
        duplicate = true;
        duplicateOf = 'sudah ada di database';
      }
      const errors: string[] = [];
      if (!r.mapped.name) errors.push('Nama wajib diisi');
      return { ...r, duplicate, duplicateOf, errors };
    });
  }, []);

  const handleServerDuplicateCheck = useCallback(async (parsed: ParsedRow[]) => {
    const candidates = parsed
      .filter(r => r.mapped.email || r.mapped.phone)
      .slice(0, 200)
      .map(r => ({ email: r.mapped.email || undefined, phone: r.mapped.phone || undefined }));
    if (candidates.length === 0) return parsed;
    try {
      const res = await api.post('/crm/leads/check-duplicate-bulk', { candidates });
      const hits: Array<{ index: number; id: string; name: string }> = res.data || [];
      return parsed.map((r, i) => {
        const hit = hits.find(h => h.index === i);
        if (hit && !r.duplicate) return { ...r, duplicate: true, duplicateOf: hit.name };
        return r;
      });
    } catch { return parsed; }
  }, []);

  const loadExistingLeads = useCallback(async () => {
    try {
      const res = await api.get('/crm/leads?limit=200');
      existingLeads.current = (res.data || []).map((l: any) => ({ id: l.id, name: l.name, email: l.email, phone: l.phone }));
      existingLeads.current.forEach(l => {
        if (l.email) existingKeys.current.add(`e:${l.email.toLowerCase().trim()}`);
        if (l.phone) existingKeys.current.add(`p:${l.phone.replace(/\D/g, '')}`);
      });
    } catch { /* best effort */ }
  }, []);

  const processFile = useCallback(async (file: File) => {
    setParsing(true);
    setImportResult(null);
    setFileName(file.name);
    try {
      const isCsv = file.name.toLowerCase().endsWith('.csv') || file.type === 'text/csv';
      const matrix = isCsv ? parseCSV(await file.text()) : await parseExcel(file);
      if (matrix.length < 2) throw new Error('File kosong atau hanya berisi header.');
      const [hdr, ...body] = matrix;
      setHeader(hdr);
      setPreviewRows(body.slice(0, 5));
      const m = guessMapping(hdr);
      setMapping(m);
      await loadExistingLeads();
      const parsed: ParsedRow[] = body.map(cells => {
        const raw: Record<string, string> = {};
        const mapped: Record<string, string> = {};
        hdr.forEach((h, idx) => { raw[h] = cells[idx] ?? ''; });
        Object.entries(m).forEach(([idx, field]) => { mapped[field] = cells[Number(idx)] ?? ''; });
        return { raw, mapped, duplicate: false, errors: [] };
      });
      const withDupes = analyzeDuplicates(parsed);
      const checked = await handleServerDuplicateCheck(withDupes);
      setRows(checked);
      notify(`${body.length} baris terbaca. ${checked.filter(r => r.duplicate).length} duplikat terdeteksi.`);
    } catch (e: any) {
      notify(e?.message || 'Gagal membaca file', false);
      setRows([]); setHeader([]); setPreviewRows([]);
    } finally { setParsing(false); }
  }, [analyzeDuplicates, handleServerDuplicateCheck, loadExistingLeads, notify]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) processFile(f);
  };

  const setFieldMapping = (colIdx: number, field: string) => {
    setMapping(prev => {
      const next: Record<number, string> = {};
      Object.entries(prev).forEach(([i, f]) => { if (Number(i) !== colIdx && f !== field) next[Number(i)] = f; });
      if (field) next[colIdx] = field;
      return next;
    });
  };

  const applyMappingToRows = useCallback(() => {
    setRows(prev => analyzeDuplicates(prev.map(r => {
      const mapped: Record<string, string> = {};
      Object.entries(mapping).forEach(([idx, field]) => { mapped[field] = r.raw[header[Number(idx)]] ?? ''; });
      return { ...r, mapped };
    })));
  }, [mapping, header, analyzeDuplicates]);

  const runImport = () => {
    const valid = rows.filter(r => !r.duplicate && r.errors.length === 0);
    if (valid.length === 0) return notify('Tidak ada baris valid untuk diimpor', false);
    setShowConfirmImport(true);
  };

  const handleConfirmImport = async () => {
    const valid = rows.filter(r => !r.duplicate && r.errors.length === 0);
    if (valid.length === 0) return;
    setImporting(true);
    setShowConfirmImport(false);
    try {
      const res = await api.post('/crm/leads/import', {
        rows: valid.map(r => r.mapped),
      });
      const success = res.data?.success_count ?? valid.length;
      const failed = res.data?.error_count ?? 0;
      const errors: string[] = res.data?.errors || [];
      setImportResult({ success, failed, errors });
      notify(`Impor selesai: ${success} berhasil, ${failed} gagal`);
    } catch (e: any) { notify(e?.message || 'Gagal mengimpor data', false); }
    finally { setImporting(false); }
  };

  const downloadTemplate = () => {
    const csv = 'Nama,Email,Telepon,Perusahaan,Jabatan,Sumber,Industri,Territori,Catatan\nBudi Santoso,budi@ptabc.co.id,081234567890,PT ABC,Manager,Referral,Manufaktur,Jakarta,Minat produk A\n';
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'template_import_leads.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const dupCount = rows.filter(r => r.duplicate).length;
  const errCount = rows.filter(r => r.errors.length > 0).length;
  const validCount = rows.length - dupCount - errCount;

  if (!canCreate) {
    return (
      <div className="erp-page"><div className="erp-scroll">
        <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>
          Anda tidak memiliki izin untuk mengimpor lead.
        </div>
      </div></div>
    );
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/leads')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Import Leads</div>
            <div className="erp-topbar-sub">Unggah CSV / Excel dan petakan kolom</div>
          </div>
        </div>
        <button className="erp-btn" onClick={downloadTemplate}><Download size={14} /> Unduh Template</button>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={parsing || importing} text={importing ? 'Mengimpor data...' : 'Membaca file...'} />

        {/* Upload area */}
        {!header.length && (
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className="erp-card"
            style={{
              padding: 56, textAlign: 'center', cursor: 'pointer', marginBottom: 16,
              border: `2px dashed ${dragging ? 'var(--erp-brand, #2563eb)' : 'var(--erp-border, #cbd5e1)'}`,
              background: dragging ? 'rgba(37,99,235,0.04)' : undefined,
            }}
          >
            <UploadCloud size={44} style={{ color: '#94a3b8', marginBottom: 12 }} />
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>
              Tarik & lepas file di sini, atau klik untuk memilih
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>Mendukung .csv dan .xlsx — maks 2.000 baris per impor</div>
            <input ref={inputRef} type="file" accept=".csv,.xlsx,.xls" hidden
              onChange={e => { const f = e.target.files?.[0]; if (f) processFile(f); }} />
          </div>
        )}

        {header.length > 0 && (
          <>
            {/* Column mapping */}
            <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileSpreadsheet size={16} />
                  <span style={{ fontSize: 13.5, fontWeight: 800 }}>{fileName}</span>
                  <span style={{ fontSize: 11, color: '#64748b' }}>({rows.length} baris)</span>
                </div>
                <button className="erp-btn" onClick={() => { setHeader([]); setRows([]); setPreviewRows([]); setFileName(''); }}>
                  Ganti File
                </button>
              </div>
              <div className="erp-form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                {header.map((h, idx) => (
                  <div key={idx} className="erp-field">
                    <label className="erp-label">"{h}"</label>
                    <select className="erp-select" value={mapping[idx] || ''}
                      onChange={e => setFieldMapping(idx, e.target.value)}
                      onBlur={applyMappingToRows}>
                      <option value="">-- Abaikan --</option>
                      {LEAD_FIELDS.map(f => (
                        <option key={f.key} value={f.key}>
                          {f.label}{f.required && ' *'}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              {previewRows.length > 0 && (
                <div style={{ overflowX: 'auto', marginTop: 12, border: '1px solid var(--erp-border, #e2e8f0)', borderRadius: 8 }}>
                  <table className="erp-table">
                    <thead><tr>{header.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
                    <tbody>
                      {previewRows.map((r, ri) => (
                        <tr key={ri}>{r.map((c, ci) => <td key={ci}>{c}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Duplicate & validation summary */}
            <div className="erp-card" style={{ padding: 16, marginBottom: 16, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#059669', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <CheckCircle2 size={14} /> {validCount} valid
              </span>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#d97706', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <AlertTriangle size={14} /> {dupCount} duplikat (akan dilewati)
              </span>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#dc2626', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <XCircle size={14} /> {errCount} error validasi
              </span>
              <div style={{ marginLeft: 'auto' }}>
                <button className="erp-btn erp-btn-primary" onClick={runImport} disabled={importing || validCount === 0}>
                  {importing ? 'Mengimpor...' : `Impor ${validCount} Lead`}
                </button>
              </div>
            </div>

            {/* Row detail */}
            <div className="erp-card" style={{ overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}>#</th>
                      <th>Nama</th>
                      <th>Email</th>
                      <th>Telepon</th>
                      <th>Perusahaan</th>
                      <th>Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 100).map((r, i) => (
                      <tr key={i} style={r.duplicate || r.errors.length ? { opacity: 0.6 } : undefined}>
                        <td>{i + 1}</td>
                        <td style={{ fontWeight: 600 }}>{r.mapped.name || <span style={{ color: '#dc2626' }}>— kosong —</span>}</td>
                        <td>{r.mapped.email || '-'}</td>
                        <td>{r.mapped.phone || '-'}</td>
                        <td>{r.mapped.company_name || '-'}</td>
                        <td>
                          {r.duplicate ? (
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>
                              Duplikat{r.duplicateOf ? ` — ${r.duplicateOf}` : ''}
                            </span>
                          ) : r.errors.length ? (
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#dc2626' }}>{r.errors.join(', ')}</span>
                          ) : (
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#059669' }}>OK</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Import result */}
        {importResult && (
          <div className="erp-card" style={{ padding: 20, marginTop: 16, borderColor: importResult.failed ? '#fcd34d' : '#86efac' }}>
            <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 8 }}>Hasil Impor</div>
            <div style={{ display: 'flex', gap: 20, fontSize: 13 }}>
              <span style={{ color: '#059669', fontWeight: 700 }}>Berhasil: {importResult.success}</span>
              <span style={{ color: '#dc2626', fontWeight: 700 }}>Gagal: {importResult.failed}</span>
            </div>
            {importResult.errors.length > 0 && (
              <div style={{ marginTop: 10, fontSize: 12, color: '#dc2626' }}>
                {importResult.errors.slice(0, 10).map((e, i) => <div key={i}>• {e}</div>)}
              </div>
            )}
            <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
              <button className="erp-btn erp-btn-primary" onClick={() => router.push('/crm/leads')}>Lihat Daftar Leads</button>
              <button className="erp-btn" onClick={() => { setImportResult(null); setHeader([]); setRows([]); }}>Impor Lagi</button>
            </div>
          </div>
        )}
      </div>

      <CrmConfirmModal
        isOpen={showConfirmImport}
        onClose={() => setShowConfirmImport(false)}
        onConfirm={handleConfirmImport}
        title="Konfirmasi Impor Leads"
        message={`Impor ${validCount} baris lead? (${dupCount} duplikat dan ${errCount} baris error dilewati)`}
        confirmText="Impor Sekarang"
        type="primary"
        loading={importing}
      />
    </div>
  );
}
