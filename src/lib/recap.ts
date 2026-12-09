import type {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  MonthlyEmployeeRecap,
} from "./types";

function parseHHMMToMinutes(hhmm: string | null | undefined): number | null {
  if (!hhmm || !hhmm.includes(":")) return null;
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

/**
 * Menghitung durasi kerja (dalam menit) antara jam masuk dan jam pulang.
 */
export function calculateWorkDurationMinutes(
  checkInTime: string | null | undefined,
  checkOutTime: string | null | undefined
): number {
  const start = parseHHMMToMinutes(checkInTime);
  const end = parseHHMMToMinutes(checkOutTime);
  if (start === null || end === null || end <= start) return 0;
  return end - start;
}

export function formatDurationMinutes(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0j 0m";
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}j ${mins}m`; }  export function formatMonthLabel(monthYYYYMM: string): string { const [year, month] = monthYYYYMM.split("-").map(Number); if (!year \vert{}\vert{} !month) return monthYYYYMM; const date = new Date(year, month - 1, 1); return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", }).format(date); }  export function getDaysInMonth(monthYYYYMM: string): number { const [year, month] = monthYYYYMM.split("-").map(Number); if (!year \vert{}\vert{} !month) return 31; return new Date(year, month, 0).getDate(); }  export function isWeekendDay(monthYYYYMM: string, day: number): boolean { const [year, month] = monthYYYYMM.split("-").map(Number); if (!year \vert{}\vert{} !month) return false; const d = new Date(year, month - 1, day).getDay(); return d === 0 \vert{}\vert{} d === 6; }  export function getShortDayName(monthYYYYMM: string, day: number): string { const [year, month] = monthYYYYMM.split("-").map(Number); if (!year \vert{}\vert{} !month) return ""; const names = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]; return names[new Date(year, month - 1, day).getDay()]; }  function statusToShortCode(status: AttendanceRecord["status"]): string { switch (status) { case "Hadir": return "H"; case "Terlambat": return "T"; case "Cuti": return "C"; case "Izin": return "I"; case "Sakit": return "S"; case "Dinas Luar": return "DL"; default: return "-"; } }  function leaveTypeToShortCode(type: LeaveRequest["type"]): string { switch (type) { case "Cuti Tahunan": return "C"; case "Izin Pribadi": return "I"; case "Sakit": return "S"; case "Dinas Luar": return "DL"; default: return "-"; } }  function getDatesInMonthRange( startDate: string, endDate: string, monthYYYYMM: string ): string[] { const dates: string[] = []; const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`); if (Number.isNaN(start.getTime()) \vert{}\vert{} Number.isNaN(end.getTime())) return dates;  const cursor = new Date(start); while (cursor <= end) { const y = cursor.getFullYear(); const m = String(cursor.getMonth() + 1).padStart(2, "0"); const d = String(cursor.getDate()).padStart(2, "0"); const iso = `${y}-${m}-${d}`;
    if (iso.startsWith(`${monthYYYYMM}-`)) { dates.push(iso); } cursor.setDate(cursor.getDate() + 1); } return dates; }  /** * Menghitung rekap kehadiran bulanan per pegawai dari log absensi & pengajuan yang disetujui. */ export function computeMonthlyEmployeeRecap(params: { month: string; // YYYY-MM employees: Employee[]; attendanceLogs: AttendanceRecord[]; leaveRequests: LeaveRequest[]; fallbackEmployeeId?: string; }): MonthlyEmployeeRecap[] { const { month, employees, attendanceLogs, leaveRequests, fallbackEmployeeId } = params;  return employees.map((emp) => { const empLogs = attendanceLogs.filter( (log) => (log.employeeId ?? fallbackEmployeeId) === emp.id && log.date.startsWith(`${month}-`)
    );

    const loggedDates = new Set(empLogs.map((l) => l.date));
    const dailyCodes: Record<number, string> = {};

    let hadir = 0;
    let terlambat = 0;
    let cuti = 0;
    let izin = 0;
    let sakit = 0;
    let dinasLuar = 0;
    let totalJamKerjaMenit = 0;

    for (const log of empLogs) {
      const dayNum = parseInt(log.date.split("-")[2] ?? "", 10);
      if (Number.isFinite(dayNum)) {
        dailyCodes[dayNum] = statusToShortCode(log.status);
      }

      totalJamKerjaMenit += calculateWorkDurationMinutes(
        log.checkInTime,
        log.checkOutTime
      );

      switch (log.status) {
        case "Hadir":
          hadir += 1;
          break;
        case "Terlambat":
          terlambat += 1;
          break;
        case "Cuti":
          cuti += 1;
          break;
        case "Izin":
          izin += 1;
          break;
        case "Sakit":
          sakit += 1;
          break;
        case "Dinas Luar":
          dinasLuar += 1;
          break;
        default:
          break;
      }
    }

    // Tambahkan pengajuan yang Disetujui pada bulan tersebut jika tanggalnya belum tercatat di log absensi
    const approvedLeaves = leaveRequests.filter(
      (req) =>
        (req.employeeId ?? fallbackEmployeeId) === emp.id &&
        req.status === "Disetujui"
    );

    for (const req of approvedLeaves) {
      const dates = getDatesInMonthRange(req.startDate, req.endDate, month);
      for (const d of dates) {
        if (loggedDates.has(d)) continue;
        loggedDates.add(d);

        const dayNum = parseInt(d.split("-")[2] ?? "", 10);
        if (Number.isFinite(dayNum)) {
          dailyCodes[dayNum] = leaveTypeToShortCode(req.type);
        }

        if (req.type === "Cuti Tahunan") cuti += 1;
        else if (req.type === "Izin Pribadi") izin += 1;
        else if (req.type === "Sakit") sakit += 1;
        else if (req.type === "Dinas Luar") dinasLuar += 1;
      }
    }

    const totalHariMasuk = hadir + terlambat + dinasLuar;

    return {
      employeeId: emp.id,
      nip: emp.nip,
      fullName: emp.fullName,
      jabatan: emp.jabatan,
      employmentType: emp.employmentType,
      totalHariMasuk,
      hadir,
      terlambat,
      totalJamKerjaMenit,
      totalJamKerjaLabel: formatDurationMinutes(totalJamKerjaMenit),
      cuti,
      izin,
      sakit,
      dinasLuar,
      dailyCodes,
    };
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`; } return str; }  function collectPerformanceLogs( month: string, rows: MonthlyEmployeeRecap[], attendanceLogs: AttendanceRecord[] ) { const rowMap = new Map(rows.map((r) => [r.employeeId, r]));  return attendanceLogs .filter( (log) => log.date.startsWith(`${month}-`) &&
        Boolean(log.realisasiKinerja?.trim()) &&
        rowMap.has(log.employeeId ?? "emp-001")
    )
    .map((log) => {
      const emp = rowMap.get(log.employeeId ?? "emp-001")!;
      return {
        employeeId: emp.employeeId,
        nip: emp.nip,
        fullName: emp.fullName,
        date: log.date,
        workMode: log.workMode,
        checkInTime: log.checkInTime ?? "--:--",
        checkOutTime: log.checkOutTime ?? "--:--",
        realisasiKinerja: log.realisasiKinerja!.trim(),
      };
    })
    .sort((a, b) =>
      a.date !== b.date
        ? a.date.localeCompare(b.date)
        : a.fullName.localeCompare(b.fullName)
    );
}

/**
 * Mengekspor rekap kehadiran bulanan ke file CSV (UTF-8 BOM agar rapi di Excel).
 */
export function exportRecapToCsv(
  month: string,
  rows: MonthlyEmployeeRecap[],
  attendanceLogs: AttendanceRecord[] = []
) {
  const perfLogs = collectPerformanceLogs(month, rows, attendanceLogs);
  const perfByEmployee = new Map<string, string[]>();

  for (const item of perfLogs) {
    const list = perfByEmployee.get(item.employeeId) ?? [];
    list.push(`${item.date} (${item.workMode}): ${item.realisasiKinerja}`); perfByEmployee.set(item.employeeId, list); }  const headers = [ "No", "NIP / ID", "Nama Pegawai", "Jabatan", "Status Kepegawaian", "Total Hari Masuk", "Tepat Waktu (Hadir)", "Terlambat", "Total Jam Kerja", "Total Jam Kerja (Desimal)", "Cuti", "Izin", "Sakit", "Dinas Luar", "Realisasi Kinerja Harian", ];  const lines = [ headers.map(escapeCsvCell).join(","), ...rows.map((row, idx) => { const perfNotes = (perfByEmployee.get(row.employeeId) ?? []).join("\n"); return [ idx + 1, row.nip, row.fullName, row.jabatan, row.employmentType, row.totalHariMasuk, row.hadir, row.terlambat, row.totalJamKerjaLabel, (row.totalJamKerjaMenit / 60).toFixed(2), row.cuti, row.izin, row.sakit, row.dinasLuar, perfNotes \vert{}\vert{} "-", ] .map(escapeCsvCell) .join(","); }), ];  const csvContent = "\uFEFF" + lines.join("\r\n"); const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" }); triggerBlobDownload(blob, `rekap-kehadiran-kpu-trenggalek-${month}.csv`);
}

function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getExcelCodeStyle(code: string, weekend: boolean): string {
  if (weekend && code === "-") {
    return "background-color:#E5E7EB;color:#6B7280;text-align:center;";
  }
  switch (code) {
    case "H":
      return "background-color:#ECFDF5;color:#065F46;font-weight:bold;text-align:center;";
    case "T":
      return "background-color:#FFFBEB;color:#92400E;font-weight:bold;text-align:center;";
    case "C":
      return "background-color:#FAF5FF;color:#6B21A8;font-weight:bold;text-align:center;";
    case "I":
      return "background-color:#F1F5F9;color:#334155;font-weight:bold;text-align:center;";
    case "S":
      return "background-color:#FFF7ED;color:#9A3412;font-weight:bold;text-align:center;";
    case "DL":
      return "background-color:#F0F9FF;color:#075985;font-weight:bold;text-align:center;";
    default:
      return weekend
        ? "background-color:#E5E7EB;color:#6B7280;text-align:center;"
        : "text-align:center;color:#9CA3AF;";
  }
}

/**
 * Mengekspor rekap kehadiran bulanan beserta matriks rincian harian, legenda,
 * dan laporan realisasi kinerja harian ke file Excel (.xls).
 */
export function exportRecapToExcel(
  month: string,
  rows: MonthlyEmployeeRecap[],
  attendanceLogs: AttendanceRecord[] = []
) {
  const monthLabel = formatMonthLabel(month);
  const daysCount = getDaysInMonth(month);
  const dayNumbers = Array.from({ length: daysCount }, (_, i) => i + 1);
  const matrixTotalCols = 3 + daysCount;
  const perfLogs = collectPerformanceLogs(month, rows, attendanceLogs);

  const tableRows = rows
    .map(
      (row, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td style="mso-number-format:'\\@';">${escapeHtml(row.nip)}</td>
        <td>${escapeHtml(row.fullName)}</td>
        <td>${escapeHtml(row.jabatan)}</td>
        <td style="text-align:center;">${escapeHtml(row.employmentType)}</td>
        <td style="text-align:center;font-weight:bold;">${row.totalHariMasuk}</td>
        <td style="text-align:center;">${row.hadir}</td>
        <td style="text-align:center;">${row.terlambat}</td>
        <td style="text-align:center;">${escapeHtml(row.totalJamKerjaLabel)}</td>
        <td style="text-align:center;">${row.cuti}</td>
        <td style="text-align:center;">${row.izin}</td>
        <td style="text-align:center;">${row.sakit}</td>
        <td style="text-align:center;">${row.dinasLuar}</td>
      </tr>`
    )
    .join("");

  const dayNumberHeaders = dayNumbers
    .map((day) => {
      const weekend = isWeekendDay(month, day);
      return `<th style="${ weekend ? "background-color:#4B5563;color:#F9FAFB;" : "" }text-align:center;min-width:26px;">${day}</th>`;
    })
    .join("");

  const dayNameSubHeaders = dayNumbers
    .map((day) => {
      const weekend = isWeekendDay(month, day);
      const dayName = getShortDayName(month, day);
      return `<th style="${ weekend ? "background-color:#D1D5DB;color:#374151;" : "background-color:#F3F4F6;color:#374151;" }font-size:9pt;text-align:center;">${escapeHtml(dayName)}</th>`;
    })
    .join("");

  const matrixRows = rows
    .map((row, idx) => {
      const cells = dayNumbers
        .map((day) => {
          const weekend = isWeekendDay(month, day);
          const code = row.dailyCodes[day] ?? "-";
          const style = getExcelCodeStyle(code, weekend);
          return `<td style="${style}">${escapeHtml(code)}</td>`;
        })
        .join("");

      return `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td style="mso-number-format:'\\@';">${escapeHtml(row.nip)}</td>
        <td style="white-space:nowrap;">${escapeHtml(row.fullName)}</td>${cells}
      </tr>`;
    })
    .join("");

  const perfRows =
    perfLogs.length > 0
      ? perfLogs
          .map(
            (item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td style="text-align:center;white-space:nowrap;">${escapeHtml(item.date)}</td>
        <td style="mso-number-format:'\\@';">${escapeHtml(item.nip)}</td>
        <td style="white-space:nowrap;">${escapeHtml(item.fullName)}</td>
        <td style="text-align:center;">${escapeHtml(item.workMode)}</td>
        <td style="text-align:center;white-space:nowrap;">${escapeHtml(
          `${item.checkInTime} - ${item.checkOutTime}`
        )}</td>
        <td>${escapeHtml(item.realisasiKinerja).replace(/\n/g, "<br/>")}</td>
      </tr>`
          )
          .join("")
      : `<tr><td colspan="7" style="text-align:center;color:#6B7280;">Belum ada realisasi kinerja harian tercatat pada periode ini.</td></tr>`;

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <style>
          table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 10.5pt; }
          th, td { border: 1px solid #d1d5db; padding: 5px 8px; vertical-align: top; }
          th { background-color: #8B1A1A; color: #ffffff; font-weight: bold; }
          .title { font-size: 13pt; font-weight: bold; color: #111827; border: none