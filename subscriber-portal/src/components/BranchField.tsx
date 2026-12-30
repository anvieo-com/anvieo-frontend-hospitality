"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export interface BranchOption { id: string; name: string }

/** Semua cabang perusahaan; kosong selama dimuat atau bila gagal dimuat. */
export function useBranches(): BranchOption[] {
  const [branches, setBranches] = useState<BranchOption[]>([]);
  useEffect(() => {
    let active = true;
    api.get<BranchOption[]>("/organization/branches")
      .then(rows => { if (active && Array.isArray(rows)) setBranches(rows); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  return branches;
}

/** Cabang penanggung sebuah jurnal, dipakai laba rugi per cabang. Tidak tampil bila cabangnya hanya satu. */
export default function BranchField({ value, onChange }: { value: string; onChange: (branchId: string) => void }) {
  const branches = useBranches();
  if (branches.length < 2) return null;
  return (
    <div className="erp-field">
      <label className="erp-label" htmlFor="journal-branch">Cabang</label>
      <select id="journal-branch" className="erp-input" value={value} onChange={event => onChange(event.target.value)}>
        <option value="">Belum ditentukan</option>
        {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
      </select>
      <span className="erp-hint">Untuk laba rugi per cabang.</span>
    </div>
  );
}
