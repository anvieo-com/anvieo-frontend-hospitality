"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function FinanceOnboardingPage() {
  const router = useRouter();

  useEffect(() => {
    // Setup and onboarding have been unified into Organization Profile in Settings.
    router.replace("/settings/profile?tab=accounting");
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600"></div>
      <p className="text-sm text-slate-500">Mengarahkan ke Konfigurasi Akuntansi di Profil Organisasi...</p>
    </div>
  );
}
