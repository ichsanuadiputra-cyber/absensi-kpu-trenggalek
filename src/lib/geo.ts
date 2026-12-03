/**
 * Menghitung jarak antara dua koordinat GPS dalam meter (rumus Haversine).
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Radius bumi dalam meter
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatIndonesianDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatShortDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

import type { AppSettings } from "./types";

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

/**
 * Mengembalikan jadwal jam masuk, jam pulang, dan label hari untuk tanggal tertentu
 * berdasarkan pengaturan Senin-Kamis dan Jumat.
 */
export function getScheduleForDate(date: Date, settings: AppSettings) {
  const isFriday = date.getDay() === 5;
  return {
    label: isFriday ? "Jadwal Jumat" : "Jadwal Senin–Kamis",
    checkIn: isFriday ? settings.friCheckIn : settings.monThuCheckIn,
    checkOut: isFriday ? settings.friCheckOut : settings.monThuCheckOut,
  };
}

/**
 * Menentukan apakah waktu absen masuk (HH:mm) melewati jam masuk + toleransi keterlambatan.
 */
export function isCheckInLate(
  checkInHHMM: string,
  date: Date,
  settings: AppSettings
): boolean {
  const schedule = getScheduleForDate(date, settings);
  const actualMinutes = parseTimeToMinutes(checkInHHMM);
  const deadlineMinutes =
    parseTimeToMinutes(schedule.checkIn) +
    Math.max(0, settings.lateToleranceMinutes);

  return actualMinutes > deadlineMinutes;
}
