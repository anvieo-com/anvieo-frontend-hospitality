'use client';

import ApprovalPage from '@/components/payroll/ApprovalPage';
import { rupiah, tanggal } from '@/components/payroll/shared';

const KATEGORI: Record<string, string> = { TRANSPORT: 'Transport', MEAL: 'Makan', MEDICAL: 'Kesehatan', OTHER: 'Lainnya' };

/** Tautan bukti diisi pengaju, jadi hanya http(s) yang boleh dibuka. */
const isLink = (url?: string) => /^https?:\/\//i.test(url || '');

export default function ApprovalReimbursementPage() {
  return (
    <ApprovalPage
      title="Approval Reimbursement" noun="reimbursement" menu="/payroll/persetujuan/reimbursement"
      subtitle="Yang disetujui dibukukan sebagai beban dan hutang, lalu dibayar dari halaman Reimbursement"
      endpoint="/payroll/reimbursement" pending="status=pending"
      columns={[
        { label: 'Kategori', render: r => KATEGORI[r.type_code] || r.type_code },
        { label: 'Tanggal', render: r => tanggal(r.claim_date) },
        { label: 'Nominal', align: 'right', render: r => <strong>{rupiah(r.amount)}</strong> },
        { label: 'Bukti', render: r => (isLink(r.receipt_url) ? <a href={r.receipt_url} target="_blank" rel="noopener noreferrer">Lihat</a> : r.receipt_url || '-') },
      ]}
    />
  );
}
