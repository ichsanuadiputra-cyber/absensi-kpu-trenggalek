"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crosshair,
  FileSpreadsheet,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { useHrms } from "@/components/HrmsProvider";
import { DEFAULT_APP_SETTINGS } from "@/lib/mock-data";
import type { AppSettings } from "@/lib/types";

export default function PengaturanAdminPage() {
  const { user, appSettings, updateAppSettings, isHydrated, isDemoMode } =
    useHrms();

  const [form, setForm] = useState<AppSettings>(appSettings);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setForm(appSettings);
  }, [appSettings]);

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErrorMessage("Browser perangkat ini tidak mendukung Geolocation GPS.");
      return;
    }

    setLocating(true);
    setGeoMessage(null);
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setForm((prev) => ({
          ...prev,
          officeLatitude: lat,
          officeLongitude: lng,
        }));
        setGeoMessage(
          `Koordinat perangkat berhasil diambil (${lat}, ${lng}). Jangan lupa simpan pengaturan.`
        );
        setLocating(false);
      },
      (err) => {
        setErrorMessage(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi GPS ditolak oleh browser. Mohon izinkan akses lokasi."
            : "Gagal mengambil lokasi GPS saat ini. Pastikan GPS aktif."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setErrorMessage(null);

    if (
      !Number.isFinite(form.officeLatitude) ||
      !Number.isFinite(form.officeLongitude)
    ) {
      setErrorMessage("Latitude dan Longitude kantor harus berupa angka valid.");
      return;
    }

    if (form.maxRadiusMeters < 10) {
      setErrorMessage("Radius maksimal minimal 10 meter.");
      return;
    }

    if (form.lateToleranceMinutes < 0) {
      setErrorMessage("Toleransi keterlambatan tidak boleh bernilai negatif.");
      return;
    }

    setSaving(true);
    try {
      await updateAppSettings(form);
      setSaveMessage(
        isDemoMode
          ? "Pengaturan berhasil disimpan ke penyimpanan lokal (Mode Demo)."
          : "Pengaturan berhasil disimpan ke database Supabase."
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Gagal menyimpan pengaturan: ${err.message}`
          : "Terjadi kesalahan saat menyimpan pengaturan."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setForm(DEFAULT_APP_SETTINGS);
    setSaveMessage(null);
    setErrorMessage(null);
    setGeoMessage(null);
    setSaving(true);
    try {
      await updateAppSettings(DEFAULT_APP_SETTINGS);
      setSaveMessage("Pengaturan dikembalikan ke standar KPU Trenggalek.");
    } finally {
      setSaving(false);
    }
  };

  if (!isHydrated) {
    return (
      <MobileShell
        title="Pengaturan Admin"
        subtitle="Konfigurasi GPS & Jam Kerja"
      >
        <div className="bg-white rounded-2xl border border-kpu-border p-8 flex items-center justify-center gap-2 text-xs text-kpu-muted">
          <Loader2 className="w-4 h-4 animate-spin text-kpu-maroon" />
          <span>Memeriksa hak akses admin...</span>
        </div>
      </MobileShell>
    );
  }

  if (user.role !== "admin") {
    return (
      <MobileShell
        title="Akses Terbatas"
        subtitle="Halaman Khusus Administrator"
      >
        <section className="bg-white rounded-2xl border border-red-200 shadow-card p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-kpu-maroon-soft text-kpu-maroon mx-auto flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-kpu-charcoal">
              Akses Khusus Admin
            </h2>
            <p className="text-xs text-kpu-slate leading-relaxed">
              Akun aktif Anda (<strong>{user.fullName}</strong>) memiliki role{" "}
              <span className="uppercase font-bold text-kpu-maroon">
                {user.role}
              </span>
              . Pengaturan Geolocation dan Jam Kerja hanya dapat diubah oleh
              user dengan role <strong>admin</strong>.
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/"
              className="w-full h-11 rounded-xl bg-kpu-charcoal text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Absensi
            </Link>
            {isDemoMode && (
              <Link
                href="/pegawai"
                className="w-full h-10 rounded-xl bg-gray-100 text-kpu-dark text-xs font-semibold flex items-center justify-center hover:bg-gray-200 transition"
              >
                Ganti ke Akun Admin di Menu Pegawai (Demo)
              </Link>
            )}
          </div>
        </section>
      </MobileShell>
    );
  }

  return (
    <MobileShell
      title="Pengaturan Admin"
      subtitle="Geolocation, Radius Kantor & Jam Kerja"
    >
      {/* Pintasan Rekap Bulanan & Export CSV/Excel */}
      <Link
        href="/riwayat?tab=rekap"
        className="bg-gradient-to-r from-kpu-charcoal to-kpu-dark text-white rounded-2xl p-4 shadow-card flex items-center justify-between gap-3 active:scale-[0.98] transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-kpu-maroon flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-bold truncate">
              Rekap Kehadiran Bulanan & Export
            </h2>
            <p className="text-[11px] text-gray-300 truncate">
              Lihat laporan seluruh pegawai & unduh CSV / Excel
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-gray-300 shrink-0" />
      </Link>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 1. Toggle Switch On/Off Geolocation */}
        <section className="bg-white rounded-2xl border border-kpu-border shadow-card p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-kpu-maroon-soft text-kpu-maroon flex items-center justify-center shrink-0 mt-0.5">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-kpu-charcoal">
                  Wajib Geolocation (GPS)
                </h2>
                <p className="text-[11px] text-kpu-muted leading-relaxed mt-0.5">
                  {form.requireGeolocation
                    ? "Aktif: Pegawai wajib berada di dalam radius kantor saat absen masuk & pulang (kecuali Dinas Luar disetujui)."
                    : "Nonaktif: Pegawai dapat langsung melakukan absen masuk & pulang tanpa pengecekan radius GPS."}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={form.requireGeolocation}
              aria-label="Aktifkan atau nonaktifkan wajib GPS"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  requireGeolocation: !prev.requireGeolocation,
                }))
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-kpu-maroon/40 ${
                form.requireGeolocation ? "bg-kpu-maroon" : "bg-gray-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  form.requireGeolocation ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </section>

        {/* 2. Pengaturan Lokasi Kantor */}
        <section className="bg-white rounded-2xl border border-kpu-border shadow-card p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-kpu-maroon" />
              <h2 className="text-sm font-bold text-kpu-charcoal">
                Lokasi & Radius Kantor
              </h2>
            </div>
            <button
              type="button"
              disabled={locating}
              onClick={handleUseCurrentLocation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-kpu-maroon-soft hover:bg-red-100 text-kpu-maroon text-[11px] font-bold transition active:scale-95 disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" />
              )}
              <span>Ambil Lokasi Saat Ini</span>
            </button>
          </div>

          {geoMessage && (
            <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              {geoMessage}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="officeLat"
                className="text-xs font-semibold text-kpu-dark block mb-1"
              >
                Latitude
              </label>
              <input
                id="officeLat"
                type="number"
                step="any"
                value={form.officeLatitude}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    officeLatitude: parseFloat(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-kpu-charcoal tabular-nums focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                required
              />
            </div>

            <div>
              <label
                htmlFor="officeLng"
                className="text-xs font-semibold text-kpu-dark block mb-1"
              >
                Longitude
              </label>
              <input
                id="officeLng"
                type="number"
                step="any"
                value={form.officeLongitude}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    officeLongitude: parseFloat(e.target.value) || 0,
                  }))
                }
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-kpu-charcoal tabular-nums focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="maxRadius"
              className="text-xs font-semibold text-kpu-dark block mb-1"
            >
              Radius Maksimal (meter)
            </label>
            <input
              id="maxRadius"
              type="number"
              min={10}
              max={10000}
              value={form.maxRadiusMeters}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  maxRadiusMeters: parseInt(e.target.value, 10) || 0,
                }))
              }
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-kpu-charcoal tabular-nums focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
              required
            />
          </div>
        </section>

        {/* 3. Pengaturan Jam Kerja */}
        <section className="bg-white rounded-2xl border border-kpu-border shadow-card p-4 space-y-3.5">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
            <Clock className="w-4 h-4 text-kpu-maroon" />
            <h2 className="text-sm font-bold text-kpu-charcoal">
              Pengaturan Jam Kerja
            </h2>
          </div>

          {/* Senin - Kamis */}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-kpu-slate">
              Senin – Kamis
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="monThuIn"
                  className="text-[11px] font-medium text-kpu-muted block mb-1"
                >
                  Jam Masuk
                </label>
                <input
                  id="monThuIn"
                  type="time"
                  value={form.monThuCheckIn}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      monThuCheckIn: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="monThuOut"
                  className="text-[11px] font-medium text-kpu-muted block mb-1"
                >
                  Jam Pulang
                </label>
                <input
                  id="monThuOut"
                  type="time"
                  value={form.monThuCheckOut}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      monThuCheckOut: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                  required
                />
              </div>
            </div>
          </div>

          {/* Jumat */}
          <div className="space-y-1.5 pt-1">
            <p className="text-xs font-bold text-kpu-slate">Jumat</p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="friIn"
                  className="text-[11px] font-medium text-kpu-muted block mb-1"
                >
                  Jam Masuk
                </label>
                <input
                  id="friIn"
                  type="time"
                  value={form.friCheckIn}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, friCheckIn: e.target.value }))
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="friOut"
                  className="text-[11px] font-medium text-kpu-muted block mb-1"
                >
                  Jam Pulang
                </label>
                <input
                  id="friOut"
                  type="time"
                  value={form.friCheckOut}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      friCheckOut: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                  required
                />
              </div>
            </div>
          </div>

          {/* Toleransi Keterlambatan */}
          <div className="pt-1">
            <label
              htmlFor="lateTolerance"
              className="text-xs font-semibold text-kpu-dark block mb-1"
            >
              Toleransi Keterlambatan (menit)
            </label>
            <input
              id="lateTolerance"
              type="number"
              min={0}
              max={180}
              value={form.lateToleranceMinutes}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  lateToleranceMinutes: parseInt(e.target.value, 10) || 0,
                }))
              }
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-kpu-charcoal tabular-nums focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
              required
            />
            <p className="text-[11px] text-kpu-muted mt-1">
              Absen masuk melewati jam masuk + toleransi akan otomatis berstatus{" "}
              <strong className="text-amber-700">Terlambat</strong>.
            </p>
          </div>
        </section>

        {errorMessage && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
            {errorMessage}
          </div>
        )}

        {saveMessage && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={handleResetDefault}
            className="h-12 px-4 rounded-xl bg-white border border-kpu-border text-kpu-slate hover:bg-gray-50 font-semibold text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex-1 h-12 rounded-xl bg-kpu-maroon hover:bg-kpu-maroon-dark disabled:bg-gray-300 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </form>
    </MobileShell>
  );
}
