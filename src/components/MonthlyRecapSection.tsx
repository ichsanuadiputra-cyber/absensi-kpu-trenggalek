"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarRange,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
  Users,
} from "lucide-react";
import { useHrms } from "./HrmsProvider";
import {
  computeMonthlyEmployeeRecap,
  exportRecapToCsv,
  exportRecapToExcel,
  formatDurationMinutes,
  formatMonthLabel,
  getDaysInMonth,
  getShortDayName,
  isWeekendDay,
} from "@/lib/recap";
import { formatIndonesianDate, getTodayIsoDate } from "@/lib/geo";
import type { AttendanceRecord } from "@/lib/types";

function getCodeBadgeClass(code: string, weekend: boolean): string {
  if (weekend && code === "-") {
    return "bg-gray-200 text-gray-500 border-gray-300";
  }
  switch (code) {
    case "H":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 font-bold";
    case "T":
      return "bg-amber-50 text-amber-800 border-amber-200 font-bold";
    case "C":
      return "bg-purple-50 text-purple-700 border-purple-200 font-bold";
    case "I":
      return "bg-slate-100 text-slate-700 border-slate-200 font-bold";
    case "S":
      return "bg-orange-50 text-orange-700 border-orange-200 font-bold";
    case "DL":
      return "bg-sky-50 text-sky-700 border-sky-200 font-bold";
    default:
      return weekend
        ? "bg-gray-200 text-gray-500 border-gray-300"
        : "bg-white text-gray-400 border-gray-200";
  }
}

export function MonthlyRecapSection() {
  const { user, employees, allAttendanceLogs, allLeaveRequests } = useHrms();
  const defaultMonth = getTodayIsoDate().slice(0, 7);

  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [searchQuery, setSearchQuery] = useState("");
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [expandedEmployeeId, setExpandedEmployeeId] = useState<string | null>(
    null
  );

  const dayNumbers = useMemo(() => {
    const total = getDaysInMonth(selectedMonth);
    return Array.from({ length: total }, (_, i) => i + 1);
  }, [selectedMonth]);

  const canViewAllEmployees =
    user.role === "admin" ||
    user.role === "pimpinan" ||
    user.role === "sekretaris";

  const scopedEmployees = useMemo(() => {
    if (canViewAllEmployees) return employees;
    if (user.role === "kasubbag") {
      return employees.filter((emp) => emp.subBagian === user.subBagian);
    }
    return employees.filter((emp) => emp.id === user.id);
  }, [canViewAllEmployees, employees, user.id, user.role, user.subBagian]);

  const recapRows = useMemo(() => {
    const allRows = computeMonthlyEmployeeRecap({
      month: selectedMonth,
      employees: scopedEmployees,
      attendanceLogs: allAttendanceLogs,
      leaveRequests: allLeaveRequests,
      fallbackEmployeeId: "emp-001",
    });

    const q = searchQuery.toLowerCase().trim();
    if (!q) return allRows;
    return allRows.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.nip.toLowerCase().includes(q)
    );
  }, [
    allAttendanceLogs,
    allLeaveRequests,
    scopedEmployees,
    searchQuery,
    selectedMonth,
  ]);

  const realisasiByEmployee = useMemo(() => {
    const map = new Map<string, AttendanceRecord[]>();
    for (const log of allAttendanceLogs) {
      if (
        !log.date.startsWith(selectedMonth) ||
        !log.realisasiKinerja?.trim()
      ) {
        continue;
      }
      const empId = log.employeeId ?? "emp-001";
      const list = map.get(empId) ?? [];
      list.push(log);
      map.set(empId, list);
    }
    for (const [empId, list] of map.entries()) {
      list.sort((a, b) => a.date.localeCompare(b.date));
      map.set(empId, list);
    }
    return map;
  }, [allAttendanceLogs, selectedMonth]);

  const totals = useMemo(() => {
    return recapRows.reduce(
      (acc, r) => ({
        hariMasuk: acc.hariMasuk + r.totalHariMasuk,
        jamKerjaMenit: acc.jamKerjaMenit + r.totalJamKerjaMenit,
        cuti: acc.cuti + r.cuti,
        izin: acc.izin + r.izin,
        sakit: acc.sakit + r.sakit,
        dinasLuar: acc.dinasLuar + r.dinasLuar,
      }),
      {
        hariMasuk: 0,
        jamKerjaMenit: 0,
        cuti: 0,
        izin: 0,
        sakit: 0,
        dinasLuar: 0,
      }
    );
  }, [recapRows]);

  const handleExportCsv = () => {
    exportRecapToCsv(selectedMonth, recapRows, allAttendanceLogs);
    setExportFeedback(
      `Berhasil mengekspor CSV untuk periode ${formatMonthLabel(selectedMonth)}.`
    );
  };

  const handleExportExcel = () => {
    exportRecapToExcel(selectedMonth, recapRows, allAttendanceLogs);
    setExportFeedback(
      `Berhasil mengekspor Excel (.xls) untuk periode ${formatMonthLabel(
        selectedMonth
      )}.`
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Kontrol Periode & Tombol Export */}
      <section className="bg-white rounded-2xl border border-kpu-border shadow-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-kpu-maroon" />
            <div>
              <h2 className="text-xs font-bold text-kpu-charcoal">
                Periode Rekap Bulanan
              </h2>
              <p className="text-[11px] text-kpu-muted">
                {canViewAllEmployees
                  ? `Menampilkan ${recapRows.length} pegawai`
                  : user.role === "kasubbag"
                  ? `Rekap ${user.subBagian} (${recapRows.length} pegawai)`
                  : "Rekap pribadi pegawai"}
              </p>
            </div>
          </div>

          <input
            type="month"
            aria-label="Pilih bulan rekap"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              setExportFeedback(null);
            }}
            className="rounded-xl border border-gray-300 px-3 py-1.5 text-xs font-semibold text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
          />
        </div>

        {/* Tombol Export CSV & Excel */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={recapRows.length === 0}
            onClick={handleExportCsv}
            className="h-10 rounded-xl bg-kpu-charcoal hover:bg-black disabled:bg-gray-300 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            disabled={recapRows.length === 0}
            onClick={handleExportExcel}
            className="h-10 rounded-xl bg-kpu-maroon hover:bg-kpu-maroon-dark disabled:bg-gray-300 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>
        </div>

        {exportFeedback && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-medium text-emerald-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{exportFeedback}</span>
          </div>
        )}
      </section>

      {/* Ringkasan Agregat Periode */}
      <section className="bg-gradient-to-r from-kpu-charcoal to-kpu-dark text-white rounded-2xl p-4 shadow-card space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-gray-300 font-semibold">
            Ringkasan {formatMonthLabel(selectedMonth)}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-gray-300">
            <Users className="w-3.5 h-3.5" />
            {recapRows.length} Pegawai
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-base font-extrabold tabular-nums">
              {totals.hariMasuk}
            </p>
            <p className="text-[10px] text-gray-300">Total Masuk</p>
          </div>
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-base font-extrabold tabular-nums">
              {formatDurationMinutes(totals.jamKerjaMenit)}
            </p>
            <p className="text-[10px] text-gray-300">Total Jam Kerja</p>
          </div>
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-base font-extrabold tabular-nums">
              {totals.cuti + totals.izin + totals.sakit + totals.dinasLuar}
            </p>
            <p className="text-[10px] text-gray-300">Cuti/Izin/DL</p>
          </div>
        </div>
      </section>

      {/* Pencarian Pegawai (untuk Admin / Pimpinan / Sekretaris / Kasubbag) */}
      {(canViewAllEmployees || user.role === "kasubbag") && (
        <div className="relative">
          <Search className="w-4 h-4 text-kpu-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter nama pegawai, NIP, atau divisi..."
            className="w-full rounded-xl bg-white border border-kpu-border pl-10 pr-4 py-2.5 text-xs text-kpu-charcoal placeholder:text-gray-400 shadow-card focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
          />
        </div>
      )}

      {/* Kartu Rekap Per Pegawai */}
      <section className="space-y-2.5">
        {recapRows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-kpu-border p-8 text-center">
            <p className="text-sm font-semibold text-kpu-charcoal">
              Data tidak ditemukan
            </p>
            <p className="text-xs text-kpu-muted mt-1">
              Ubah kata kunci pencarian atau periode bulan.
            </p>
          </div>
        ) : (
          recapRows.map((row) => {
            const employeeRealisasi =
              realisasiByEmployee.get(row.employeeId) ?? [];

            return (
              <article
                key={row.employeeId}
                className="bg-white rounded-2xl border border-kpu-border p-3.5 shadow-card space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-kpu-charcoal truncate">
                      {row.fullName}
                    </h3>
                    <p className="text-[11px] text-kpu-slate truncate">
                      {row.jabatan}
                    </p>
                    <p className="text-[10px] text-kpu-muted mt-0.5 truncate">
                      NIP: {row.nip}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-gray-100 text-kpu-dark text-[10px] font-bold shrink-0">
                    {row.employmentType}
                  </span>
                </div>

                {/* Sorotan Total Hari Masuk & Total Jam Kerja */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-kpu-maroon-soft border border-red-200/70 px-3 py-2">
                    <span className="text-[10px] font-semibold text-kpu-maroon block">
                      Total Hari Masuk
                    </span>
                    <div className="flex items-baseline gap-1.5">
                      <strong className="text-base font-extrabold text-kpu-charcoal tabular-nums">
                        {row.totalHariMasuk} hari
                      </strong>
                      {row.terlambat > 0 && (
                        <span className="text-[10px] font-semibold text-amber-700">
                          ({row.terlambat} telat)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2">
                    <span className="text-[10px] font-semibold text-kpu-muted flex items-center gap-1">
                      <Clock className="w-3 h-3 text-kpu-maroon" />
                      Total Jam Kerja
                    </span>
                    <strong className="text-base font-extrabold text-kpu-charcoal tabular-nums">
                      {row.totalJamKerjaLabel}
                    </strong>
                  </div>
                </div>

                {/* Rincian Cuti, Izin, Sakit, Dinas Luar */}
                <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                  <div className="rounded-lg bg-purple-50 border border-purple-100 py-1.5 px-1">
                    <p className="text-xs font-extrabold text-purple-700 tabular-nums">
                      {row.cuti}
                    </p>
                    <p className="text-[10px] text-purple-800 font-medium">
                      Cuti
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-100 border border-slate-200 py-1.5 px-1">
                    <p className="text-xs font-extrabold text-slate-700 tabular-nums">
                      {row.izin}
                    </p>
                    <p className="text-[10px] text-slate-700 font-medium">
                      Izin
                    </p>
                  </div>
                  <div className="rounded-lg bg-orange-50 border border-orange-100 py-1.5 px-1">
                    <p className="text-xs font-extrabold text-orange-700 tabular-nums">
                      {row.sakit}
                    </p>
                    <p className="text-[10px] text-orange-800 font-medium">
                      Sakit
                    </p>
                  </div>
                  <div className="rounded-lg bg-sky-50 border border-sky-100 py-1.5 px-1">
                    <p className="text-xs font-extrabold text-sky-700 tabular-nums">
                      {row.dinasLuar}
                    </p>
                    <p className="text-[10px] text-sky-800 font-medium">
                      Dinas Luar
                    </p>
                  </div>
                </div>

                {/* Pratinjau Matriks Tanggal 1 - Akhir Bulan & Realisasi Kinerja */}
                <div className="pt-1 border-t border-gray-100">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedEmployeeId((prev) =>
                          prev === row.employeeId ? null : row.employeeId
                        )
                      }
                      className="text-[11px] font-semibold text-kpu-maroon hover:underline"
                    >
                      {expandedEmployeeId === row.employeeId
                        ? "Sembunyikan Rincian"
                        : `Lihat Rincian Tanggal (1–${dayNumbers.length}) & Kinerja`}
                    </button>
                    {employeeRealisasi.length > 0 && (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {employeeRealisasi.length} laporan kinerja
                      </span>
                    )}
                  </div>

                  {expandedEmployeeId === row.employeeId && (
                    <div className="mt-2.5 space-y-3">
                      <div className="overflow-x-auto no-scrollbar pb-1">
                        <div className="inline-flex gap-1">
                          {dayNumbers.map((day) => {
                            const weekend = isWeekendDay(selectedMonth, day);
                            const code = row.dailyCodes[day] ?? "-";
                            const dayName = getShortDayName(selectedMonth, day);
                            return (
                              <div
                                key={day}
                                className={`w-8 rounded-lg border py-1 text-center shrink-0 ${getCodeBadgeClass(
                                  code,
                                  weekend
                                )}`}
                              >
                                <span className="block text-[9px] leading-none opacity-75">
                                  {dayName}
                                </span>
                                <span className="block text-[10px] font-bold leading-tight mt-0.5">
                                  {day}
                                </span>
                                <span className="block text-[10px] leading-tight mt-0.5">
                                  {code}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Daftar Realisasi Kinerja Harian Bulan Ini */}
                      <div className="rounded-xl bg-gray-50 border border-gray-200 p-2.5 space-y-2">
                        <p className="text-[11px] font-bold text-kpu-charcoal flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-kpu-maroon" />
                          <span>Realisasi Kinerja Harian</span>
                        </p>
                        {employeeRealisasi.length === 0 ? (
                          <p className="text-[11px] text-kpu-muted">
                            Belum ada realisasi kinerja tercatat pada bulan ini.
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {employeeRealisasi.map((item) => (
                              <div
                                key={item.id}
                                className="rounded-lg bg-white border border-gray-200 px-2.5 py-2 text-[11px]"
                              >
                                <div className="flex items-center justify-between gap-2 mb-0.5">
                                  <span className="font-bold text-kpu-charcoal">
                                    {formatIndonesianDate(item.date)}
                                  </span>
                                  <span className="text-[10px] font-semibold text-kpu-muted tabular-nums">
                                    {item.workMode} •{" "}
                                    {item.checkInTime ?? "--:--"}-
                                    {item.checkOutTime ?? "--:--"}
                                  </span>
                                </div>
                                <p className="text-kpu-slate whitespace-pre-line">
                                  {item.realisasiKinerja}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Legenda Kode Singkatan */}
      <section className="bg-white rounded-2xl border border-kpu-border p-3.5 shadow-card space-y-2">
        <p className="text-[11px] font-bold text-kpu-charcoal uppercase tracking-wider">
          Legenda Kode Kehadiran
        </p>
        <div className="grid grid-cols-2 gap-1.5 text-[11px] text-kpu-slate">
          <div>
            <strong className="text-emerald-700">H</strong> = Hadir
          </div>
          <div>
            <strong className="text-amber-700">T</strong> = Terlambat
          </div>
          <div>
            <strong className="text-purple-700">C</strong> = Cuti
          </div>
          <div>
            <strong className="text-slate-700">I</strong> = Izin
          </div>
          <div>
            <strong className="text-orange-700">S</strong> = Sakit
          </div>
          <div>
            <strong className="text-sky-700">DL</strong> = Dinas Luar
          </div>
          <div className="col-span-2 text-kpu-muted">
            <strong>-</strong> = Sabtu / Minggu atau belum ada catatan
          </div>
        </div>
      </section>
    </div>
  );
}