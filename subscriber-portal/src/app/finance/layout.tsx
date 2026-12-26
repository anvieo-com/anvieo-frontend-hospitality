"use client";

import React from "react";
import "./finance.css";
import CopilotFloatingWidget from "./CopilotFloatingWidget";

export default function FinanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="erp-finance-workspace relative h-full w-full flex flex-col overflow-hidden">
      {children}
      <CopilotFloatingWidget />
    </div>
  );
}
