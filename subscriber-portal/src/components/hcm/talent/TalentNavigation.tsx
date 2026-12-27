'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import { overviewPath } from './capital-index';

export function TalentBack() {
  const { canRead } = usePerm(overviewPath);
  if (!canRead) return null;
  return <Link href={overviewPath} className="erp-btn"><ArrowLeft size={15} /> Ringkasan Talenta</Link>;
}
