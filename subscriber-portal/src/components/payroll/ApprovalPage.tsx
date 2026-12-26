'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { type Column, DataTable, employeeColumn, PageShell, ReasonModal, SearchBox, useNotice } from './shared';

interface Props {
  title: string;
  subtitle: string;
  noun: string;
  menu: string;
  endpoint: string;
  /** Query untuk mengambil yang menunggu persetujuan. */
  pending: string;
  columns: Column[];
  confirmText?: (row: any) => string;
}

export default function ApprovalPage({ title, subtitle, noun, menu, endpoint, pending, columns, confirmText }: Props) {
  const { canCreate, canUpdate } = usePerm(menu);
  const [notice, notify] = useNotice();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [rejecting, setRejecting] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setRows(await apiRequest<any[]>(`${endpoint}?${pending}`));
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memuat data'), 'error');
    } finally {
      setLoading(false);
    }
  }, [endpoint, pending, notify]);
  useEffect(() => { load(); }, [load]);

  const decide = async (row: any, action: string, done: string) => {
    setBusy(true);
    try {
      await apiRequest(`${endpoint}/${row.id}/${action}`, { method: 'POST' });
      notify(done);
      setRejecting(null);
      load();
    } catch (e) {
      notify(apiErrorMessage(e, `Gagal memproses ${noun}`), 'error');
    } finally {
      setBusy(false);
    }
  };

  const shown = rows.filter(r => `${r.employee_name || ''} ${r.submitted_by || ''}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageShell title={title} subtitle={subtitle} notice={notice} tools={<SearchBox value={search} onChange={setSearch} />}
      footer={<span>{shown.length} {noun} menunggu persetujuan</span>}>
      <div className="erp-card">
        <DataTable
          loading={loading} rows={shown} empty={`Tidak ada ${noun} yang menunggu persetujuan`}
          columns={[employeeColumn, ...columns, { label: 'Diajukan oleh', render: row => row.submitted_by || '-' }]}
          actions={canCreate || canUpdate ? row => (
            <>
              <button className="erp-btn erp-btn-sm erp-btn-primary" disabled={busy}
                onClick={() => { if (!confirmText || confirm(confirmText(row))) decide(row, 'approve', `${title.replace('Approval ', '')} disetujui`); }}>
                <CheckCircle size={12} /> Setujui
              </button>
              <button className="erp-btn erp-btn-sm erp-btn-danger" disabled={busy} onClick={() => setRejecting(row)}><XCircle size={12} /> Tolak</button>
            </>
          ) : undefined}
        />
      </div>
      {rejecting && (
        <ReasonModal title={`Tolak ${noun} ${rejecting.employee_name || ''}`} busy={busy} onClose={() => setRejecting(null)}
          onSubmit={reason => decide(rejecting, `reject?reason=${encodeURIComponent(reason)}`, `${title.replace('Approval ', '')} ditolak`)} />
      )}
    </PageShell>
  );
}
