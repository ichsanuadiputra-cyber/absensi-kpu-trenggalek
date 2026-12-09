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
    return recapRows.