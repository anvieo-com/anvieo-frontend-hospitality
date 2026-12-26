'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export interface EmployeeOption {
  id: string;
  emp_number: string;
  name: string;
}

/** Karyawan dari HRM, satu-satunya sumber data karyawan. */
export function useEmployees() {
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/hrm/employees/dropdown')
      .then((rows: any) => { if (active) setEmployees(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  const nameOf = (id?: string | null) => {
    if (!id) return '-';
    return employees.find(e => e.id === id)?.name || `${id.substring(0, 8)}...`;
  };

  return { employees, nameOf, failed };
}

interface Props {
  employees: EmployeeOption[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
}

export default function EmployeeSelect({ employees, value, onChange, placeholder = '-- Pilih Karyawan --', style }: Props) {
  return (
    <select className="erp-select" value={value} onChange={e => onChange(e.target.value)} style={style}>
      <option value="">{placeholder}</option>
      {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.emp_number})</option>)}
    </select>
  );
}
