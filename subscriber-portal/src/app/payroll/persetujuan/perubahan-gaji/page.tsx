'use client';

import ApprovalPage from '@/components/payroll/ApprovalPage';
import { rupiah, tanggal } from '@/components/payroll/shared';

export default function ApprovalPerubahanGajiPage() {
  return (
    <ApprovalPage
      title="Approval Perubahan Gaji" noun="perubahan gaji" menu="/payroll/persetujuan/perubahan-gaji"
      subtitle="Gaji baru dipakai payroll run setelah disetujui"
      endpoint="/payroll/employee-salary" pending="approval_status=pending"
      columns={[
        { label: 'Yang berubah', render: r => r.component_name },
        { label: 'Gaji pokok lama', align: 'right', render: r => (r.old_value === null ? '-' : rupiah(r.old_value)) },
        { label: 'Gaji pokok baru', align: 'right', render: r => <strong>{rupiah(r.new_value)}</strong> },
        { label: 'Tunjangan', align: 'right', render: r => rupiah(r.allowances) },
        { label: 'Berlaku', render: r => tanggal(r.effective_date) },
        { label: 'Catatan', render: r => r.notes || '-' },
      ]}
    />
  );
}
