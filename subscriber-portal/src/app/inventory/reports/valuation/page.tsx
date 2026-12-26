import ValuationTable from '@/components/inventory/ValuationTable';

export default function ValuationReportPage() {
  return <ValuationTable title="Laporan Valuasi Persediaan" endpoint="/inventory/reports/valuation" />;
}
