"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function FinanceCompanyPage() {
  const router = useRouter();

  useEffect(() => {
    // Company profile and accounting configurations have been centralized to Organization Settings
    router.replace("/settings/profile?tab=accounting");
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600"></div>
      <p className="text-sm text-slate-500">Mengarahkan ke Konfigurasi Profil Organisasi...</p>
    </div>
  );
}
