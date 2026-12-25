"use client";

import React from "react";
import CopilotFloatingWidget from "./CopilotFloatingWidget";

export default function FinanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden">
      {children}
      <CopilotFloatingWidget />
    </div>
  );
}
