import { apiRequest } from './api';

const ENDPOINT = '/payroll/employee-loan';
const ADVANCE = 'UANG_MUKA';

/** Pinjaman dan uang muka memakai tabel yang sama; uang muka = satu kali potong. */
export async function listEmployeeLoans(kind: 'LOAN' | 'ADVANCE'): Promise<any[]> {
  const rows = await apiRequest<any[]>(ENDPOINT);
  return rows
    .filter(r => (r.loan_type === ADVANCE) === (kind === 'ADVANCE'))
    .map(r => ({ ...r, nominal: r.loan_amount, remaining: r.remaining_balance, status: (r.status || '').toLowerCase() }));
}

function addMonths(date: string, months: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d.toISOString().slice(0, 10);
}

export function saveEmployeeLoan(
  id: number | null,
  data: { employee_id: string; loan_type?: string; nominal: number; monthly_installment?: number; start_date: string; notes: string },
) {
  const installment = data.monthly_installment || data.nominal;
  const tenor = Math.ceil(data.nominal / installment);
  return apiRequest(id ? `${ENDPOINT}/${id}` : ENDPOINT, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify({
      employee_id: data.employee_id,
      loan_type: data.loan_type || 'PINJAMAN',
      loan_amount: data.nominal,
      monthly_installment: installment,
      tenor_months: tenor,
      start_date: data.start_date,
      end_date: addMonths(data.start_date, tenor),
      notes: data.notes || null,
    }),
  });
}

export const ADVANCE_LOAN_TYPE = ADVANCE;
