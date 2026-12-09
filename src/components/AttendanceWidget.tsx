"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Fingerprint,
  Laptop,
  Loader2,
  LogOut,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { KPU_OFFICE } from "@/lib/mock-data";
import { calculateDistanceMeters, getScheduleForDate } from "@/lib/geo";
import { useHrms } from "./HrmsProvider";
import { StatusBadge } from "./StatusBadge";
import type { WorkMode } from "@/lib/types";

interface GeoState {
  status: "idle" | "locating" | "ready" | "error";
  lat?: number;
  lng?: number;
  distanceMeters?: number;
  errorMsg?: string;
  isSimulated?: boolean;
}

export function AttendanceWidget() {
  const {
    todayRecord,
    appSettings,
    hasApprovedDinasLuarToday,
    recordCheckIn,
    recordCheckOut,
  } = useHrms();
  const [now, setNow] = useState<Date | null>(null);
  const [workMode, setWorkMode] = useState<WorkMode>("WFO");
  const [customLocation, setCustomLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [realisasiKinerja, setRealisasiKinerja] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);
  const [geo, setGeo] = useState<GeoState>({ status: "idle" });

  const isWfaAllowed = appSettings.allowWfa ?? true;

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (hasApprovedDinasLuarToday && !todayRecord) {
      setWorkMode("Dinas Luar");
    }
  }, [hasApprovedDinasLuarToday, todayRecord]);

  const detectLocation = useCallback(() => {
    if (!appSettings.requireGeolocation) {
      setGeo({ status: "idle" });
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeo({
        status: "error",
        errorMsg: "Browser perangkat tidak mendukung GPS.",
      });
      return;
    }

    setGeo({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const distance = calculateDistanceMeters(
          lat,
          lng,
          appSettings.officeLatitude,
          appSettings.officeLongitude
        );
        setGeo({
          status: "ready",
          lat,
          lng,
          distanceMeters: distance,
          isSimulated: false,
        });
      },
      (err) => {
        setGeo({
          status: "error",
          errorMsg:
            err.code === err.PERMISSION_DENIED
              ? "Izin lokasi ditolak. Aktifkan GPS browser atau gunakan simulasi lokasi kantor untuk uji coba."
              : "Gagal mengambil koordinat GPS. Pastikan GPS aktif.",
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [
    appSettings.officeLatitude,
    appSettings.officeLongitude,
    appSettings.requireGeolocation,
  ]);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  const simulateOfficeLocation = () => {
    setGeo({
      status: "ready",
      lat: appSettings.officeLatitude,
      lng: appSettings.officeLongitude,
      distanceMeters: 15,
      isSimulated: true,
    });
  };

  const formattedTime = now
    ? new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now)
    : "--:--:--";

  const formattedDate = now
    ? new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(now)
    : "Memuat tanggal...";

  const todaySchedule = getScheduleForDate(now ?? new Date(), appSettings);

  const isWithinOfficeRadius =
    geo.status === "ready" &&
    typeof geo.distanceMeters === "number" &&
    geo.distanceMeters <= appSettings.maxRadiusMeters;

  // Bebas cek radius jika Geolocation OFF, Dinas Luar disetujui, atau mode WFA
  const isDinasLuarExempt = hasApprovedDinasLuarToday;
  const isWfaExempt =
    isWfaAllowed &&
    (workMode === "WFA" || todayRecord?.workMode === "WFA");

  const canAttendByLocation =
    !appSettings.requireGeolocation ||
    isDinasLuarExempt ||
    isWfaExempt ||
    isWithinOfficeRadius ||
    Boolean(geo.isSimulated);

  const handleCheckIn = async () => {
    if (!canAttendByLocation) {
      setFeedback({
        message: `Anda berada di luar radius kantor (maks. ${appSettings.maxRadiusMeters} m).`,
        isError: true,
      });
      return;
    }

    if (workMode === "Dinas Luar" && !customLocation.trim()) {
      setFeedback({
        message: "Mohon isi nama lokasi tugas Dinas Luar terlebih dahulu.",
        isError: true,
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const locationLabel =
        workMode === "WFO"
          ? KPU_OFFICE.name
          : workMode === "WFA"
          ? customLocation.trim()
            ? `WFA • ${customLocation.trim()}`
            : "WFA (Work From Anywhere)"
          : customLocation.trim() || "Dinas Luar";

      await recordCheckIn({
        workMode,
        locationLabel,
        distanceMeters: geo.distanceMeters,
        lat: geo.lat,
        lng: geo.lng,
        notes: notes.trim() || undefined,
      });
      setFeedback({ message: "Absensi masuk berhasil dicatat!" });
      setNotes("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    if (!canAttendByLocation) {
      setFeedback({
        message: `Absen pulang gagal: Anda berada di luar radius kantor (maks. ${appSettings.maxRadiusMeters} m).`,
        isError: true,
      });
      return;
    }

    if (!realisasiKinerja.trim()) {
      setFeedback({
        message:
          "Mohon isi realisasi kinerja harian terlebih dahulu sebelum absen pulang.",
        isError: true,
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await recordCheckOut({
        lat: geo.lat,
        lng: geo.lng,
        notes: notes.trim() || undefined,
        realisasiKinerja: realisasiKinerja.trim(),
      });
      setFeedback({
        message:
          "Absensi pulang & realisasi kinerja berhasil dicatat. Hati-hati di jalan!",
      });
      setNotes("");
      setRealisasiKinerja("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-kpu-border shadow-card overflow-hidden">
      {/* Banner Jam Digital & Tanggal */}
      <div className="bg-kpu-charcoal text-white px-4 py-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
            Waktu Server (WIB)
          </p>
          <p className="text-3xl font-extrabold tracking-tight tabular-nums mt-0.5">
            {formattedTime}
          </p>
          <p className="text-xs text-gray-300 mt-1">{formattedDate}</p>
        </div>
        <div className="text-right shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-medium text-gray-200 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            {todaySchedule.checkIn} - {todaySchedule.checkOut}
          </span>
          <p className="text-[10px] text-gray-400 mt-1.5">
            {todaySchedule.label} • Tol. {appSettings.lateToleranceMinutes} mnt
          </p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Status Kehadiran Hari Ini */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-gray-50 border border-gray-200 p-3">
            <span className="text-[11px] text-kpu-muted font-medium block">
              Jam Masuk
            </span>
            <span className="text-lg font-bold text-kpu-charcoal tabular-nums">
              {todayRecord?.checkInTime ?? "--:--"}
            </span>
          </div>
          <div className="rounded-xl bg-gray-50 border border-gray-200 p-3">
            <span className="text-[11px] text-kpu-muted font-medium block">
              Jam Pulang
            </span>
            <span className="text-lg font-bold text-kpu-charcoal tabular-nums">
              {todayRecord?.checkOutTime ?? "--:--"}
            </span>
          </div>
        </div>

        {todayRecord && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-kpu-maroon-soft border border-red-200/70 text-xs">
            <div className="flex items-center gap-2 text-kpu-dark font-medium min-w-0">
              <MapPin className="w-4 h-4 text-kpu-maroon shrink-0" />
              <span className="truncate">{todayRecord.locationLabel}</span>
            </div>
            <StatusBadge status={todayRecord.status} />
          </div>
        )}

        {/* Jika belum absen pulang hari ini, tampilkan kontrol GPS & Mode */}
        {(!todayRecord || !todayRecord.checkOutTime) && (
          <>
            {/* Info Status Geolocation Dinamis */}
            {!appSettings.requireGeolocation ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-center gap-2.5 text-xs text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Verifikasi GPS dinonaktifkan Admin. Pegawai dapat langsung
                  absen tanpa cek radius lokasi.
                </span>
              </div>
            ) : (
              <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-kpu-dark">
                    <Navigation className="w-4 h-4 text-kpu-maroon" />
                    <span>
                      Verifikasi GPS (Maks. {appSettings.maxRadiusMeters} m)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={detectLocation}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-kpu-maroon hover:underline active:scale-95"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        geo.status === "locating" ? "animate-spin" : ""
                      }`}
                    />
                    Perbarui
                  </button>
                </div>

                {isDinasLuarExempt && (
                  <p className="text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5">
                    Status Dinas Luar disetujui hari ini — validasi radius GPS
                    dikecualikan.
                  </p>
                )}

                {isWfaExempt && !isDinasLuarExempt && (
                  <p className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1.5">
                    Mode WFA aktif — validasi radius kantor dikecualikan
                    (koordinat lokasi tetap dicatat).
                  </p>
                )}

                {geo.status === "locating" && (
                  <p className="text-xs text-kpu-muted flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Mendeteksi koordinat perangkat...
                  </p>
                )}

                {geo.status === "ready" && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-medium ${
                        isWithinOfficeRadius
                          ? "text-emerald-700"
                          : "text-amber-700"
                      }`}
                    >
                      {isWithinOfficeRadius
                        ? `Di dalam radius kantor (${geo.distanceMeters} m)`
                        : `Di luar radius kantor (${geo.distanceMeters} m dari KPU)`}
                      {geo.isSimulated && " • Simulasi"}
                    </span>
                    {!isWithinOfficeRadius && (
                      <button
                        type="button"
                        onClick={simulateOfficeLocation}
                        className="text-[11px] font-semibold text-kpu-maroon underline shrink-0"
                      >
                        Simulasi Kantor
                      </button>
                    )}
                  </div>
                )}

                {geo.status === "error" && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-red-700 leading-relaxed">
                      {geo.errorMsg}
                    </p>
                    <button
                      type="button"
                      onClick={simulateOfficeLocation}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-kpu-maroon/10 text-kpu-maroon text-[11px] font-semibold hover:bg-kpu-maroon/20"
                    >
                      <MapPin className="w-3 h-3" />
                      Gunakan Simulasi Lokasi Kantor KPU
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Pilihan Mode Kerja (hanya sebelum check-in) */}
            {!todayRecord && (
              <div className="space-y-2.5">
                <label className="text-xs font-semibold text-kpu-dark block">
                  Mode Kehadiran
                </label>
                <div
                  className={`grid gap-2 ${
                    isWfaAllowed ? "grid-cols-3" : "grid-cols-2"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setWorkMode("WFO")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-semibold transition active:scale-[0.98] ${
                      workMode === "WFO"
                        ? "bg-kpu-maroon text-white border-kpu-maroon shadow-sm"
                        : "bg-white text-kpu-slate border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Building2 className="w-4 h-4 shrink-0" />
                    <span>WFO</span>
                  </button>

                  {isWfaAllowed && (
                    <button
                      type="button"
                      onClick={() => setWorkMode("WFA")}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-semibold transition active:scale-[0.98] ${
                        workMode === "WFA"
                          ? "bg-kpu-maroon text-white border-kpu-maroon shadow-sm"
                          : "bg-white text-kpu-slate border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <Laptop className="w-4 h-4 shrink-0" />
                      <span>WFA</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setWorkMode("Dinas Luar")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-semibold transition active:scale-[0.98] ${
                      workMode === "Dinas Luar"
                        ? "bg-kpu-maroon text-white border-kpu-maroon shadow-sm"
                        : "bg-white text-kpu-slate border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Briefcase className="w-4 h-4 shrink-0" />
                    <span>Dinas Luar</span>
                  </button>
                </div>

                {workMode === "WFA" && (
                  <input
                    type="text"
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    placeholder="Lokasi WFA (opsional, misal: Rumah / Kedai Kopi)"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-kpu-charcoal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                  />
                )}

                {workMode === "Dinas Luar" && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      placeholder="Contoh: Kec. Panggul (Monitoring PPK)"
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-kpu-charcoal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                    />
                    {appSettings.requireGeolocation &&
                      !hasApprovedDinasLuarToday && (
                        <p className="text-[11px] text-amber-700">
                          Info: Pengecualian radius GPS hanya berlaku jika
                          pengajuan Dinas Luar hari ini berstatus{" "}
                          <strong>Disetujui</strong>.
                        </p>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* Isian Realisasi Kinerja Harian (khusus saat akan Absen Pulang) */}
            {todayRecord && !todayRecord.checkOutTime && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-kpu-dark flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-kpu-maroon" />
                  <span>
                    Realisasi Kinerja Harian{" "}
                    <span className="text-red-600">*</span>
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={realisasiKinerja}
                  onChange={(e) => setRealisasiKinerja(e.target.value)}
                  placeholder="Tuliskan pekerjaan/tugas yang diselesaikan hari ini (misal: Penyusunan HPS pengadaan & rekap dokumen)..."
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-xs text-kpu-charcoal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon resize-none"
                />
              </div>
            )}

            {/* Catatan opsional */}
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tambahan (opsional)"
              className="w-full rounded-xl border border-gray-200 bg-gray-50/60 px-3.5 py-2.5 text-xs text-kpu-charcoal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-kpu-maroon/20 focus:border-kpu-maroon"
            />
          </>
        )}

        {feedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
              feedback.isError
                ? "bg-red-50 border-red-200 text-red-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                feedback.isError ? "text-red-600" : "text-emerald-600"
              }`}
            />
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Tombol Aksi Utama */}
        {!todayRecord ? (
          <button
            type="button"
            disabled={submitting || !canAttendByLocation}
            onClick={handleCheckIn}
            className="w-full h-12 rounded-xl bg-kpu-maroon hover:bg-kpu-maroon-dark disabled:bg-gray-300 disabled:text-gray-500 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Fingerprint className="w-5 h-5" />
            )}
            <span>
              {canAttendByLocation
                ? "Absen Masuk Sekarang"
                : `Di Luar Radius Kantor (Maks. ${appSettings.maxRadiusMeters} m)`}
            </span>
          </button>
        ) : !todayRecord.checkOutTime ? (
          <button
            type="button"
            disabled={submitting || !canAttendByLocation}
            onClick={handleCheckOut}
            className="w-full h-12 rounded-xl bg-kpu-charcoal hover:bg-black disabled:bg-gray-300 disabled:text-gray-500 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <LogOut className="w-5 h-5" />
            )}
            <span>
              {canAttendByLocation
                ? "Absen Pulang Sekarang"
                : `Di Luar Radius Kantor (Maks. ${appSettings.maxRadiusMeters} m)`}
            </span>
          </button>
        ) : (
          <div className="space-y-2">
            <div className="w-full py-3 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Absensi hari ini sudah lengkap (Masuk & Pulang)</span>
            </div>
            {todayRecord.realisasiKinerja && (
              <div className="rounded-xl bg-gray-50 border border-gray-200 px-3.5 py-2.5 text-xs text-kpu-charcoal">
                <p className="font-semibold text-kpu-maroon mb-0.5">
                  Realisasi Kinerja Hari Ini:
                </p>
                <p className="text-kpu-slate whitespace-pre-line">
                  {todayRecord.realisasiKinerja}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}