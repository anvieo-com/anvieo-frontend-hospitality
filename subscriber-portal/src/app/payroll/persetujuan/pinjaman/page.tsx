'use client';

import ApprovalPage from '@/components/payroll/ApprovalPage';
import { rupiah, tanggal } from '@/components/payroll/shared';

export default function ApprovalPinjamanPage() {
  return (
    <ApprovalPage
      title="Approval Pinjaman" noun="pinjaman" menu="/payroll/persetujuan/pinjaman"
      subtitle="Menyetujui pinjaman sekaligus mencatat pencairannya dari bank"
      endpoint="/payroll/employee-loan" pending="status=pending"
      confirmText={row => `Setujui pinjaman ${row.employee_name} sebesar ${rupiah(row.loan_amount)}? Pencairannya langsung dijurnal hari ini.`}
      columns={[
        { label: 'Jenis', render: r => (r.loan_type === 'UANG_MUKA' ? 'Uang muka' : 'Pinjaman') },
        { label: 'Nominal', align: 'right', render: r => <strong>{rupiah(r.loan_amount)}</strong> },
        { label: 'Cicilan/bulan', align: 'right', render: r => rupiah(r.monthly_installment) },
        { label: 'Tenor', align: 'right', render: r => `${r.tenor_months} bulan` },
        { label: 'Mulai dipotong', render: r => tanggal(r.start_date) },
        { label: 'Catatan', render: r => r.notes || '-' },
      ]}
    />
  );
}
