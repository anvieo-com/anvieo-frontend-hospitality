import CapitalIndexView from '@/components/hcm/talent/CapitalIndexView';
import { validSemester } from '@/components/hcm/talent/capital-index';

export default async function Page({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  const { period } = await searchParams;
  return <CapitalIndexView initialPeriod={validSemester(period)} />;
}
