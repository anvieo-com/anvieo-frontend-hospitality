'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePermission } from '@/components/PermissionProvider';

const workflows = {
  purchases: {
    title: 'Pembelian & Utang',
    steps: [
      ['order', 'Pesanan'],
      ['penerimaan', 'Penerimaan Barang'],
      ['faktur', 'Faktur'],
      ['pelunasan', 'Pelunasan'],
      ['retur', 'Retur'],
      ['aging', 'Umur Utang'],
    ],
  },
  'cost-centers': {
    title: 'Pusat Biaya',
    steps: [
      ['departemen', 'Departemen'],
      ['proyek', 'Biaya Proyek'],
      ['laba-rugi', 'Laba Rugi per Departemen'],
    ],
  },
  sales: {
    title: 'Penjualan & Piutang',
    steps: [
      ['order', 'Pesanan'],
      ['surat-jalan', 'Surat Jalan'],
      ['faktur', 'Faktur'],
      ['penerimaan', 'Penerimaan Piutang'],
      ['retur', 'Retur'],
      ['aging', 'Umur Piutang'],
    ],
  },
} as const;

type Workflow = keyof typeof workflows;

function useWorkflow(workflow: Workflow) {
  const { hasPermission, loading } = usePermission();
  const base = `/finance/${workflow}`;
  const { title, steps } = workflows[workflow];
  const links: { href: string; label: string }[] = steps.map(([path, label]) => ({ href: `${base}/${path}`, label }));
  if (workflow === 'sales' && hasPermission('/finance/down-payments', 'read')) {
    links.push({ href: '/finance/down-payments', label: 'Uang Muka' });
  }

  const allowed = links.filter(({ href }) => hasPermission(href, 'read'));
  return { title, links: allowed.length || !hasPermission(base, 'read') ? allowed : links, loading };
}

export function FinanceWorkflowNav({ workflow }: { workflow: Workflow }) {
  const pathname = usePathname();
  const { title, links } = useWorkflow(workflow);
  if (!links.length) return null;

  return (
    <nav className="erp-finance-workflow-nav" aria-label={title}>
      {links.map(({ href, label }) => (
        <Link className="erp-btn" href={href} key={href} aria-current={pathname === href ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function FinanceWorkflowStart({ workflow }: { workflow: Workflow }) {
  const router = useRouter();
  const { title, links, loading } = useWorkflow(workflow);
  const first = links[0]?.href;

  useEffect(() => {
    if (!loading && first) router.replace(first);
  }, [first, loading, router]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || Boolean(first)} text={`Membuka ${title}…`} />
      <div className="erp-topbar"><h1 className="erp-topbar-title">{title}</h1></div>
      {!loading && !first && <p className="erp-scroll">Halaman dalam alur ini memerlukan izin menu terkait.</p>}
    </div>
  );
}
