'use client';

import React, { useState } from 'react';
import { Upload, Download, FileText, CheckCircle2, AlertCircle, X, Loader2 } from 'lucide-react';

interface CrmImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  entityName: string;
  sampleColumns: { key: string; label: string; example: string; required?: boolean }[];
  onImport: (rows: Record<string, string>[]) => Promise<void>;
}

export default function CrmImportModal({
  isOpen,
  onClose,
  title,
  entityName,
  sampleColumns,
  onImport,
}: CrmImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const downloadTemplate = () => {
    const headerRow = sampleColumns.map(c => c.label).join(',');
    const exampleRow = sampleColumns.map(c => `"${c.example.replace(/"/g, '""')}"`).join(',');
    const csvContent = '\ufeff' + [headerRow, exampleRow].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Template_Import_${entityName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const parseCSV = (text: string) => {
    try {
      const lines = text.split(/\r\n|\n/).filter(l => l.trim().length > 0);
      if (lines.length < 2) {
        setError('File CSV harus memiliki minimal 1 baris header dan 1 baris data.');
        return;
      }

      // Simple CSV parser handling quotes
      const parseLine = (line: string): string[] => {
        const result: string[] = [];
        let curr = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(curr.trim().replace(/^"|"$/g, ''));
            curr = '';
          } else {
            curr += char;
          }
        }
        result.push(curr.trim().replace(/^"|"$/g, ''));
        return result;
      };

      const parsedHeaders = parseLine(lines[0]);
      setHeaders(parsedHeaders);

      const rows: Record<string, string>[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = parseLine(lines[i]);
        if (values.every(v => v === '')) continue;
        const row: Record<string, string> = {};
        parsedHeaders.forEach((h, idx) => {
          // Match header to sampleColumn by key or label
          const matchedCol = sampleColumns.find(
            c => c.label.toLowerCase() === h.toLowerCase() || c.key.toLowerCase() === h.toLowerCase()
          );
          const key = matchedCol ? matchedCol.key : h;
          row[key] = values[idx] || '';
        });
        rows.push(row);
      }

      if (rows.length === 0) {
        setError('Tidak ada baris data valid yang ditemukan dalam file.');
      } else {
        setParsedRows(rows);
        setError(null);
      }
    } catch (e: any) {
      setError('Gagal membaca file CSV: ' + (e?.message || 'Format tidak didukung'));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      parseCSV(content);
    };
    reader.readAsText(selected);
  };

  const handleSubmit = async () => {
    if (parsedRows.length === 0) {
      setError('Pilih file CSV dengan data valid terlebih dahulu.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await onImport(parsedRows);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Gagal mengimpor data.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="erp-overlay" onClick={onClose}>
      <div className="erp-modal" style={{ maxWidth: 750 }} onClick={e => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Upload size={18} />
            </div>
            <div>
              <div className="erp-modal-title">{title}</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Impor data {entityName} secara massal via file CSV</div>
            </div>
          </div>
          <button className="erp-btn-icon" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="erp-modal-body">
          {/* Step 1: Template */}
          <div style={{ padding: 14, background: 'var(--surface-hover)', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>1. Unduh Template CSV</div>
              <button className="erp-btn" style={{ padding: '4px 12px', fontSize: 12 }} onClick={downloadTemplate}>
                <Download size={13} /> Unduh Format Contoh
              </button>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
              Kolom wajib: {sampleColumns.filter(c => c.required).map(c => c.label).join(', ') || 'Semua kolom tertera di template'}.
            </div>
          </div>

          {/* Step 2: Upload Area */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>2. Pilih File CSV</div>
            <label style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              border: '2px dashed var(--border-strong)', borderRadius: 10, padding: '24px 16px',
              cursor: 'pointer', background: file ? 'rgba(37,99,235,0.04)' : 'transparent',
              transition: 'all 0.2s'
            }}>
              <input type="file" accept=".csv,text/csv" onChange={handleFileChange} style={{ display: 'none' }} />
              <FileText size={32} style={{ color: file ? '#2563eb' : 'var(--text-faint)', marginBottom: 8 }} />
              {file ? (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#2563eb' }}>{file.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    {(file.size / 1024).toFixed(1)} KB — {parsedRows.length} baris data terbaca
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>Klik untuk memilih file CSV</div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>Format .csv UTF-8</div>
                </div>
              )}
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <div style={{ padding: 12, borderRadius: 8, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}

          {/* Step 3: Preview */}
          {parsedRows.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} style={{ color: '#16a34a' }} /> Preview Data ({parsedRows.length} baris)
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Menampilkan 5 baris pertama</div>
              </div>
              <div style={{ maxHeight: 180, overflowX: 'auto', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                <table className="erp-table erp-table-compact">
                  <thead>
                    <tr>
                      {headers.map((h, i) => (
                        <th key={i}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRows.slice(0, 5).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {headers.map((h, cIdx) => {
                          const matchedCol = sampleColumns.find(
                            c => c.label.toLowerCase() === h.toLowerCase() || c.key.toLowerCase() === h.toLowerCase()
                          );
                          const val = row[matchedCol ? matchedCol.key : h] || '';
                          return <td key={cIdx}>{val || '-'}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="erp-modal-footer">
          <button className="erp-btn" onClick={onClose} disabled={isSubmitting}>
            Batal
          </button>
          <button
            className="erp-btn erp-btn-primary"
            onClick={handleSubmit}
            disabled={parsedRows.length === 0 || isSubmitting}
          >
            {isSubmitting ? <><Loader2 size={14} className="erp-spin" /> Mengimpor...</> : `Impor ${parsedRows.length} Data`}
          </button>
        </div>
      </div>
    </div>
  );
}
