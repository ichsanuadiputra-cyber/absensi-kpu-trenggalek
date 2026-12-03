"use client";

import React from "react";
import { KpuHeader } from "./KpuHeader";
import { BottomNav } from "./BottomNav";

interface MobileShellProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  hideHeader?: boolean;
  hideNav?: boolean;
}

export function MobileShell({
  children,
  title,
  subtitle,
  hideHeader = false,
  hideNav = false,
}: MobileShellProps) {
  return (
    <div className="min-h-dvh bg-gray-100 flex justify-center">
      <div className="w-full max-w-md min-h-dvh bg-kpu-surface flex flex-col shadow-xl sm:border-x sm:border-gray-200 relative">
        {!hideHeader && <KpuHeader title={title} subtitle={subtitle} />}

        <main
          className={`flex-1 px-4 pt-4 ${
            hideNav ? "pb-8" : "pb-24"
          } space-y-4`}
        >
          {children}
        </main>

        {!hideNav && <BottomNav />}
      </div>
    </div>
  );
}
