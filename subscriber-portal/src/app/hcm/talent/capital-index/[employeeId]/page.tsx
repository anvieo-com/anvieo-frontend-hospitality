import CapitalIndexDetail from '@/components/hcm/talent/CapitalIndexDetail';
import { validSemester } from '@/components/hcm/talent/capital-index';

export default async function Page({ params, searchParams }: {
  params: Promise<{ employeeId: string }>;
  searchParams: Promise<{ period?: string | string[] }>;
}) {
  const [{ employeeId }, { period }] = await Promise.all([params, searchParams]);
  return <CapitalIndexDetail employeeId={employeeId} period={validSemester(period)} />;
}
