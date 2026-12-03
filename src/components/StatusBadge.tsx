import React from "react";
import type { ApprovalStatus, AttendanceStatus } from "@/lib/types";

const STATUS_STYLES: Record<AttendanceStatus | ApprovalStatus, string> = {
  Hadir: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Disetujui: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Terlambat: "bg-amber-50 text-amber-800 border-amber-200",
  "Menunggu Kasubbag": "bg-amber-50 text-amber-800 border-amber-200",
  "Menunggu Sekretaris": "bg-sky-50 text-sky-700 border-sky-200",
  "Dinas Luar": "bg-sky-50 text-sky-700 border-sky-200",
  Izin: "bg-slate-100 text-slate-700 border-slate-200",
  Sakit: "bg-orange-50 text-orange-700 border-orange-200",
  Cuti: "bg-purple-50 text-purple-700 border-purple-200",
  Alpha: "bg-red-50 text-red-700 border-red-200",
  Ditolak: "bg-red-50 text-red-700 border-red-200",
};

export function StatusBadge({
  status,
}: {
  status: AttendanceStatus | ApprovalStatus;
}) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
        STATUS_STYLES[status] ?? "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {status}
    </span>
  );
}
