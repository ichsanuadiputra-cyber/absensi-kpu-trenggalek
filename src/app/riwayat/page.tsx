"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Clock,
  FileSpreadsheet,
  ListChecks,
  MapPin,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { useHrms } from "@/components/HrmsProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { MonthlyRecapSection } from "@/components/MonthlyRecapSection";
import { formatIndonesianDate } from "@/lib/geo";
import type { AttendanceStatus } from "@/lib/types";

const FILTER_OPTIONS: Array<"Semua" | AttendanceStatus> = [
  "Semua",
  "Hadir",
  "Terlambat",
  "Dinas Luar",
  "Cuti",
  "Izin",
  "Sakit",
];

function RiwayatContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "rekap" ? "rekap" : "harian";

  const { user, attendanceHistory } = useHrms();
  const [activeTab, setActiveTab] = useState<"harian" | "rekap">(initialTab);
  const [filter, setFilter] = useState<"Semua" | AttendanceStatus>("Semua");

  useEffect(() => {
    if (searchParams.get("tab") === "rekap") {
      setActiveTab("rekap");
    }
  }, [searchParams]);

  const userHistory = useMemo(() => {
    return attendanceHistory.filter(
      (item) => (item.employeeId ?? "emp-001") === user.id
    );
  }, [attendanceHistory, user.id]);

  const filteredRecords = useMemo(() => {
    if (filter === "Semua") return userHistory;
    return userHistory.filter((item) => item.status === filter);
  }, [userHistory, filter]);

  const summary = useMemo(() => {
    const total = userHistory.length;
    const onTime = userHistory.filter((r) => r.status === "Hadir").length;
    const rate = total > 0 ? Math.round((onTime / total) * 100) : 0;
    return { total, onTime, rate };
  }, [userHistory]);

  return (
    <MobileShell
      title="Riwayat & Rekap"
      subtitle="Presensi Harian & Rekap Bulanan Pegawai"
    >
      {/* Segmented Control Tab */}
      <div className="bg-white rounded-2xl border border-kpu-border p-1.5 grid grid-cols-2 gap-1.5 shadow-card">
        <button
          type="button"
          onClick={() => setActiveTab("harian")}
          className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            activeTab === "harian"
              ? "bg-kpu-maroon text-white shadow-sm"
              : "text-kpu-slate hover:bg-gray-50"
          }`}
        >
          <ListChecks className="w-4 h-4" />
          <span>Log Harian</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rekap")}
          className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            activeTab === "rekap"
              ? "bg-kpu-maroon text-white shadow-sm"
              : "text-kpu-slate hover:bg-gray-50"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Rekap Bulanan</span>
        </button>
      </div>

      {activeTab === "rekap" ? (
        <MonthlyRecapSection />
      ) : (
        <>
          {/* Kartu Ringkasan */}
          <section className="bg-gradient-to-r from-kpu-charcoal to-kpu-dark text-white rounded-2xl p-4 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-gray-300 font-semibold">
                Tingkat Tepat Waktu
              </p>
              <p className="text-2xl font-extrabold mt-0.5">{summary.rate}%</p>
              <p className="text-xs text-gray-300 mt-0.5">
                {summary.onTime} dari {summary.total} hari tercatat tepat waktu
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-kpu-maroon flex items-center justify-center shrink-0">
              <CalendarDays className="w-6 h-6 text-white" />
            </div>
          </section>

          {/* Chip Filter Horizontal (nyaman di layar Android) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFilter(opt)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition active:scale-95 ${
                    active
                      ? "bg-kpu-maroon text-white border-kpu-maroon shadow-sm"
                      : "bg-white text-kpu-slate border-kpu-border hover:bg-gray-50"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {/* Daftar Riwayat Harian */}
          <section className="space-y-2.5">
            {filteredRecords.length === 0 ? (
              <div className="bg-white rounded-2xl border border-kpu-border p-8 text-center">
                <p className="text-sm font-semibold text-kpu-charcoal">
                  Tidak ada data presensi
                </p>
                <p className="text-xs text-kpu-muted mt-1">
                  Belum ada catatan absensi dengan status &ldquo;{filter}&rdquo;.
                </p>
              </div>
            ) : (
              filteredRecords.map((record) => (
                <article
                  key={record.id}
                  className="bg-white rounded-2xl border border-kpu-border p-3.5 shadow-card space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-kpu-charcoal">
                        {formatIndonesianDate(record.date)}
                      </h3>
                      <p className="text-[11px] text-kpu-muted flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-kpu-maroon shrink-0" />
                        <span>{record.locationLabel}</span>
                        {typeof record.distanceMeters === "number" && (
                          <span>({record.distanceMeters} m)</span>
                        )}
                      </p>
                    </div>
                    <StatusBadge status={record.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 text-xs">
                    <div className="flex items-center gap-1.5 text-kpu-slate">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Masuk:</span>
                      <strong className="text-kpu-charcoal tabular-nums">
                        {record.checkInTime ?? "--:--"}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5 text-kpu-slate">
                      <Clock className="w-3.5 h-3.5 text-kpu-maroon" />
                      <span>Pulang:</span>
                      <strong className="text-kpu-charcoal tabular-nums">
                        {record.checkOutTime ?? "--:--"}
                      </strong>
                    </div>
                  </div>

                  {record.realisasiKinerja && (
                    <div className="text-[11px] text-kpu-charcoal bg-kpu-maroon-soft/40 border border-red-100 rounded-lg px-2.5 py-2">
                      <span className="font-semibold text-kpu-maroon block mb-0.5">
                        Realisasi Kinerja:
                      </span>
                      <span className="whitespace-pre-line text-kpu-slate">
                        {record.realisasiKinerja}
                      </span>
                    </div>
                  )}

                  {record.notes && (
                    <p className="text-[11px] text-kpu-slate bg-gray-50 rounded-lg px-2.5 py-1.5">
                      Catatan: {record.notes}
                    </p>
                  )}
                </article>
              ))
            )}
          </section>
        </>
      )}
    </MobileShell>
  );
}

export default function RiwayatPage() {
  return (
    <Suspense
      fallback={
        <MobileShell title="Riwayat & Rekap" subtitle="Memuat data...">
          <div className="bg-white rounded-2xl border border-kpu-border p-8 text-center text-xs text-kpu-muted">
            Memuat riwayat kehadiran...
          </div>
        </MobileShell>
      }
    >
      <RiwayatContent />
    </Suspense>
  );
}