"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  FileText,
  MapPin,
  UserCheck,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { AttendanceWidget } from "@/components/AttendanceWidget";
import { useHrms } from "@/components/HrmsProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { formatIndonesianDate } from "@/lib/geo";
import { KPU_OFFICE } from "@/lib/mock-data";

export default function HomePage() {
  const { user, attendanceHistory, leaveRequests } = useHrms();

  const userHistory = useMemo(
    () =>
      attendanceHistory.filter(
        (r) => (r.employeeId ?? "emp-001") === user.id
      ),
    [attendanceHistory, user.id]
  );

  const stats = useMemo(() => {
    const hadir = userHistory.filter((r) => r.status === "Hadir").length;
    const terlambat = userHistory.filter(
      (r) => r.status === "Terlambat"
    ).length;
    const dinasLuar = userHistory.filter(
      (r) => r.status === "Dinas Luar"
    ).length;
    const cutiIzin = userHistory.filter(
      (r) => r.status === "Cuti" || r.status === "Izin" || r.status === "Sakit"
    ).length;
    return { hadir, terlambat, dinasLuar, cutiIzin };
  }, [userHistory]);

  const pendingLeaves = useMemo(() => {
    if (user.role === "kasubbag") {
      return leaveRequests.filter(
        (l) =>
          l.status === "Menunggu Kasubbag" &&
          l.subBagian === user.subBagian &&
          l.employeeId !== user.id
      ).length;
    }
    if (user.role === "sekretaris") {
      return leaveRequests.filter((l) => l.status === "Menunggu Sekretaris")
        .length;
    }
    return leaveRequests.filter(
      (l) =>
        (l.employeeId ?? "emp-001") === user.id &&
        (l.status === "Menunggu Kasubbag" || l.status === "Menunggu Sekretaris")
    ).length;
  }, [leaveRequests, user.id, user.role, user.subBagian]);

  return (
    <MobileShell>
      {/* Kartu Identitas Pegawai Aktif */}
      <section className="bg-white rounded-2xl border border-kpu-border shadow-card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-kpu-maroon text-white font-extrabold text-base flex items-center justify-center shrink-0 shadow-sm">
            {user.initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-bold text-kpu-charcoal truncate">
                {user.fullName}
              </h2>
              <BadgeCheck className="w-4 h-4 text-kpu-maroon shrink-0" />
            </div>
            <p className="text-xs text-kpu-slate truncate">{user.position}</p>
            <p className="text-[11px] text-kpu-muted mt-0.5 truncate">
              NIP: {user.nip} •{" "}
              <span className="font-semibold text-kpu-maroon">
                {user.employmentType}
              </span>
            </p>
          </div>
        </div>
        <Link
          href="/login"
          className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-kpu-dark shrink-0 transition"
        >
          Akun
        </Link>
      </section>

      {/* Widget Absensi Masuk / Pulang + GPS */}
      <AttendanceWidget />

      {/* Ringkasan Kehadiran Bulan Berjalan */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-kpu-slate">
            Rekap Bulan Ini
          </h3>
          <Link
            href="/riwayat"
            className="text-xs font-semibold text-kpu-maroon inline-flex items-center gap-1 hover:underline"
          >
            Detail <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <div className="bg-white rounded-xl border border-kpu-border p-2.5 text-center shadow-card">
            <p className="text-lg font-extrabold text-emerald-700 tabular-nums">
              {stats.hadir}
            </p>
            <p className="text-[11px] text-kpu-muted font-medium">Hadir</p>
          </div>
          <div className="bg-white rounded-xl border border-kpu-border p-2.5 text-center shadow-card">
            <p className="text-lg font-extrabold text-amber-600 tabular-nums">
              {stats.terlambat}
            </p>
            <p className="text-[11px] text-kpu-muted font-medium">Telat</p>
          </div>
          <div className="bg-white rounded-xl border border-kpu-border p-2.5 text-center shadow-card">
            <p className="text-lg font-extrabold text-sky-700 tabular-nums">
              {stats.dinasLuar}
            </p>
            <p className="text-[11px] text-kpu-muted font-medium">Dinas</p>
          </div>
          <div className="bg-white rounded-xl border border-kpu-border p-2.5 text-center shadow-card">
            <p className="text-lg font-extrabold text-purple-700 tabular-nums">
              {stats.cutiIzin}
            </p>
            <p className="text-[11px] text-kpu-muted font-medium">Cuti/Izin</p>
          </div>
        </div>
      </section>

      {/* Aksi Cepat HRMS */}
      <section className="grid grid-cols-2 gap-2.5">
        <Link
          href="/pengajuan"
          className="bg-white rounded-2xl border border-kpu-border p-3.5 shadow-card hover:border-kpu-maroon/40 transition active:scale-[0.98] flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-kpu-maroon-soft text-kpu-maroon flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            {pendingLeaves > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                {pendingLeaves} Menunggu
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-kpu-charcoal">
              Ajukan Cuti / Izin
            </p>
            <p className="text-[11px] text-kpu-muted">
              Cuti, Sakit, Dinas Luar
            </p>
          </div>
        </Link>

        <Link
          href="/pegawai"
          className="bg-white rounded-2xl border border-kpu-border p-3.5 shadow-card hover:border-kpu-maroon/40 transition active:scale-[0.98] flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-gray-100 text-kpu-charcoal flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-semibold text-kpu-muted">
              Sekretariat
            </span>
          </div>
          <div>
            <p className="text-xs font-bold text-kpu-charcoal">
              Direktori Pegawai
            </p>
            <p className="text-[11px] text-kpu-muted">
              Kontak & Divisi KPU
            </p>
          </div>
        </Link>
      </section>

      {/* Log Terbaru */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-kpu-slate flex items-center gap-1.5">
            <CalendarClock className="w-3.5 h-3.5 text-kpu-maroon" />
            Aktivitas Terakhir
          </h3>
        </div>

        <div className="space-y-2">
          {userHistory.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-kpu-border p-3 shadow-card flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-kpu-charcoal truncate">
                  {formatIndonesianDate(item.date)}
                </p>
                <p className="text-[11px] text-kpu-muted truncate flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {item.locationLabel}
                </p>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <StatusBadge status={item.status} />
                <p className="text-[11px] font-semibold text-kpu-dark tabular-nums">
                  {item.checkInTime ?? "--:--"} - {item.checkOutTime ?? "--:--"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Info Lokasi Kantor */}
      <footer className="rounded-xl bg-gray-200/60 px-3.5 py-2.5 text-[11px] text-kpu-slate flex items-start gap-2">
        <MapPin className="w-4 h-4 text-kpu-maroon shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-kpu-charcoal">{KPU_OFFICE.name}</p>
          <p>{KPU_OFFICE.address}</p>
        </div>
      </footer>
    </MobileShell>
  );
}
