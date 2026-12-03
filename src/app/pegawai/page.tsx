"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  LogIn,
  Mail,
  Phone,
  Search,
  UserCog,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { useHrms } from "@/components/HrmsProvider";
import type { EmploymentType } from "@/lib/types";

const TYPES: Array<"Semua" | EmploymentType> = [
  "Semua",
  "Komisioner",
  "PNS",
  "PPPK",
  "PPNPN",
];

export default function PegawaiPage() {
  const { user, employees, switchDemoUser, isDemoMode } = useHrms();
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] =
    useState<"Semua" | EmploymentType>("Semua");

  const filteredEmployees = useMemo(() => {
    const q = query.toLowerCase().trim();
    return employees.filter((emp) => {
      const matchType =
        selectedType === "Semua" || emp.employmentType === selectedType;
      const matchQuery =
        !q ||
        emp.fullName.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q) ||
        emp.division.toLowerCase().includes(q) ||
        emp.nip.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [employees, query, selectedType]);

  return (
    <MobileShell
      title="Pegawai & Profil"
      subtitle="Sekretariat & Komisioner KPU Trenggalek"
    >
      {/* Profil Aktif */}
      <section className="bg-kpu-charcoal text-white rounded-2xl p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-kpu-maroon text-white font-extrabold text-base flex items-center justify-center shrink-0 border border-white/20">
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-gray-300 font-semibold">
                Sesi Pegawai Aktif
              </p>
              <h2 className="text-sm font-bold truncate">{user.fullName}</h2>
              <p className="text-xs text-gray-300 truncate">{user.position}</p>
            </div>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold shrink-0 transition"
          >
            <LogIn className="w-3.5 h-3.5" />
            Login
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-[11px] text-gray-300">
          <div className="truncate col-span-2">
            <span className="text-gray-400 block">NIP / ID</span>
            <strong className="text-white">{user.nip}</strong>
          </div>
          <div className="truncate">
            <span className="text-gray-400 block">Role / Status</span>
            <strong className="text-white uppercase">
              {user.role} • {user.employmentType}
            </strong>
          </div>
        </div>
      </section>

      {/* Kolom Pencarian */}
      <div className="relative">
        <Search className="w-4 h-4 text-kpu-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, NIP, jabatan, atau divisi..."
          className="w-full rounded-xl bg-white border border-kpu-border pl-10 pr-4 py-2.5 text-sm text-kpu-charcoal placeholder:text-gray-400 shadow-card focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
        />
      </div>

      {/* Filter Status Kepegawaian */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSelectedType(t)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition active:scale-95 ${
              selectedType === t
                ? "bg-kpu-maroon text-white border-kpu-maroon"
                : "bg-white text-kpu-slate border-kpu-border hover:bg-gray-50"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Daftar Pegawai */}
      <section className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-kpu-slate">
          Direktori ({filteredEmployees.length} Pegawai)
        </p>

        {filteredEmployees.map((emp) => {
          const isCurrent = emp.id === user.id;
          return (
            <article
              key={emp.id}
              className={`bg-white rounded-2xl border p-3.5 shadow-card space-y-2.5 ${
                isCurrent ? "border-kpu-maroon/50 ring-1 ring-kpu-maroon/20" : "border-kpu-border"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 text-kpu-charcoal font-bold text-xs flex items-center justify-center shrink-0">
                    {emp.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-kpu-charcoal truncate">
                      {emp.fullName}
                    </h3>
                    <p className="text-[11px] text-kpu-maroon font-semibold truncate">
                      {emp.position}
                    </p>
                    <p className="text-[11px] text-kpu-muted flex items-center gap-1 truncate mt-0.5">
                      <Building2 className="w-3 h-3 shrink-0" />
                      {emp.division}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="px-2 py-0.5 rounded-md bg-gray-100 text-kpu-dark text-[10px] font-bold">
                    {emp.employmentType}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      emp.role === "admin"
                        ? "bg-kpu-maroon-soft text-kpu-maroon"
                        : emp.role === "sekretaris"
                        ? "bg-purple-50 text-purple-800"
                        : emp.role === "kasubbag"
                        ? "bg-sky-50 text-sky-700"
                        : emp.role === "pimpinan"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {emp.role}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100 text-[11px]">
                <div className="flex items-center gap-3 text-kpu-slate min-w-0">
                  <a
                    href={`tel:${emp.phone.replace(/[^0-9+]/g, "")}`}
                    className="inline-flex items-center gap-1 hover:text-kpu-maroon"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{emp.phone}</span>
                  </a>
                  <a
                    href={`mailto:${emp.email}`}
                    className="inline-flex items-center gap-1 hover:text-kpu-maroon truncate"
                  >
                    <Mail className="w-3 h-3 shrink-0" />
                    <span className="truncate">Email</span>
                  </a>
                </div>

                {isDemoMode && !isCurrent && (
                  <button
                    type="button"
                    onClick={() => switchDemoUser(emp.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-kpu-maroon hover:underline shrink-0"
                  >
                    <UserCog className="w-3 h-3" />
                    Pakai Akun
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </MobileShell>
  );
}
