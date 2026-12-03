"use client";

import React from "react";
import Link from "next/link";
import { Bell, Settings, ShieldCheck } from "lucide-react";
import { useHrms } from "./HrmsProvider";

interface KpuHeaderProps {
  title?: string;
  subtitle?: string;
}

export function KpuHeader({
  title = "KPU Kab. Trenggalek",
  subtitle = "SIAP • Absensi & HRMS",
}: KpuHeaderProps) {
  const { user, isDemoMode } = useHrms();

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-br from-kpu-maroon-dark via-kpu-maroon to-kpu-charcoal text-white pt-safe shadow-md">
      <div className="px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Emblem Monogram KPU */}
          <div className="w-10 h-10 rounded-xl bg-white text-kpu-maroon flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0 border-2 border-white/20">
            KPU
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-bold tracking-tight truncate">
                {title}
              </h1>
              <span
                title={
                  isDemoMode
                    ? "Mode Demo Lokal (Supabase belum dikonfigurasi)"
                    : "Terhubung ke Supabase"
                }
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 text-white/95 shrink-0"
              >
                <ShieldCheck className="w-2.5 h-2.5" />
                {isDemoMode ? "Demo" : "Live"}
              </span>
            </div>
            <p className="text-[11px] text-white/80 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {user.role === "admin" && (
            <Link
              href="/pengaturan"
              aria-label="Pengaturan Admin"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition flex items-center justify-center"
            >
              <Settings className="w-4 h-4 text-white" />
            </Link>
          )}
          <Link
            href="/pengajuan"
            aria-label="Status Pengajuan"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition flex items-center justify-center relative"
          >
            <Bell className="w-4 h-4 text-white" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-kpu-maroon" />
          </Link>
          <Link
            href="/pegawai"
            aria-label="Profil Pegawai"
            className="w-9 h-9 rounded-full bg-kpu-charcoal border border-white/30 flex items-center justify-center text-xs font-bold tracking-wide active:scale-95 transition"
          >
            {user.initials}
          </Link>
        </div>
      </div>
    </header>
  );
}
