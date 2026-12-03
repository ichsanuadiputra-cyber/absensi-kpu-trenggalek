"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  FilePlus2,
  Fingerprint,
  Settings,
  Users,
} from "lucide-react";
import { useHrms } from "./HrmsProvider";

const BASE_NAV_ITEMS = [
  {
    href: "/",
    label: "Absensi",
    icon: Fingerprint,
  },
  {
    href: "/riwayat",
    label: "Riwayat",
    icon: CalendarCheck2,
  },
  {
    href: "/pengajuan",
    label: "Pengajuan",
    icon: FilePlus2,
  },
  {
    href: "/pegawai",
    label: "Pegawai",
    icon: Users,
  },
];

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useHrms();
  const isAdmin = user.role === "admin";

  const navItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS,
        {
          href: "/pengaturan",
          label: "Admin",
          icon: Settings,
        },
      ]
    : BASE_NAV_ITEMS;

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 bg-white/95 backdrop-blur-md border-t border-kpu-border shadow-nav pb-safe"
    >
      <div className={`grid h-16 ${isAdmin ? "grid-cols-5" : "grid-cols-4"}`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 transition-colors relative active:scale-95 ${
                isActive
                  ? "text-kpu-maroon font-semibold"
                  : "text-kpu-muted hover:text-kpu-dark"
              }`}
            >
              {isActive && (
                <span className="absolute top-0 w-10 h-0.5 rounded-b-full bg-kpu-maroon" />
              )}
              <Icon
                className={`w-5 h-5 ${
                  isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                }`}
              />
              <span className="text-[11px] leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
