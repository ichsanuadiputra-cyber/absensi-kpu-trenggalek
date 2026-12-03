"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  FilePlus2,
  Loader2,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { useHrms } from "@/components/HrmsProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { formatShortDate, getTodayIsoDate } from "@/lib/geo";
import type { LeaveRequest, LeaveType } from "@/lib/types";

const LEAVE_TYPES: LeaveType[] = [
  "Cuti Tahunan",
  "Cuti Besar",
  "Cuti Melahirkan",
  "Cuti Alasan Penting",
  "Cuti Bersama",
  "Cuti di Luar Tanggungan Negara",
  "Sakit",
];

function TwoStageProgress({ req }: { req: LeaveRequest }) {
  const stage1Approved =
    req.status === "Menunggu Sekretaris" ||
    req.status === "Disetujui" ||
    (req.status === "Ditolak" && Boolean(req.approvedByKasubbag));

  const stage1Rejected = req.status === "Ditolak" && !req.approvedByKasubbag;
  const stage2Approved = req.status === "Disetujui";
  const stage2Rejected =
    req.status === "Ditolak" && Boolean(req.approvedByKasubbag);

  return (
    <div className="rounded-xl bg-gray-50 border border-gray-200/80 p-2.5 space-y-2">
      <p className="text-[10px] font-bold uppercase tracking-wider text-kpu-muted">
        Progres Persetujuan 2 Tahap
      </p>

      <div className="space-y-1.5">
        {/* Tahap 1: Kasubbag */}
        <div className="flex items-start gap-2 text-[11px]">
          {stage1Approved ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : stage1Rejected ? (
            <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <p className="font-semibold text-kpu-charcoal">
              Tahap 1: Kasubbag{" "}
              {req.subBagian ? `(${req.subBagian.replace("Subbagian ", "")})` : ""}
            </p>
            <p className="text-[10px] text-kpu-muted truncate">
              {stage1Approved
                ? `Disetujui ${req.approvedByKasubbagName ?? "Kasubbag"}`
                : stage1Rejected
                ? `Ditolak ${req.rejectedByName ?? "Kasubbag"}`
                : "Menunggu persetujuan Kasubbag"}
            </p>
          </div>
        </div>

        {/* Tahap 2: Sekretaris */}
        <div className="flex items-start gap-2 text-[11px]">
          {stage2Approved ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : stage2Rejected ? (
            <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          ) : req.status === "Menunggu Sekretaris" ? (
            <Clock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          ) : (
            <div className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <p
              className={`font-semibold ${
                stage1Rejected ? "text-gray-400" : "text-kpu-charcoal"
              }`}
            >
              Tahap 2: Sekretaris KPU
            </p>
            <p className="text-[10px] text-kpu-muted truncate">
              {stage2Approved
                ? `Disetujui Final ${
                    req.approvedBySekretarisName ?? "Sekretaris"
                  }`
                : stage2Rejected
                ? `Ditolak ${req.rejectedByName ?? "Sekretaris"}`
                : stage1Rejected
                ? "Dihentikan pada Tahap 1"
                : req.status === "Menunggu Sekretaris"
                ? "Menunggu persetujuan Sekretaris"
                : "Menunggu Tahap 1 selesai"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PengajuanPage() {
  const { user, allLeaveRequests, submitLeaveRequest, processLeaveRequest } =
    useHrms();
  const today = getTodayIsoDate();

  const [type, setType] = useState<LeaveType>("Cuti Tahunan");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reason, setReason] = useState("");
  const [noteByRequestId, setNoteByRequestId] = useState<
    Record<string, string>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Antrean persetujuan sesuai role & sub_bagian
  const approvalQueue = useMemo(() => {
    if (user.role === "kasubbag") {
      return allLeaveRequests.filter(
        (req) =>
          req.status === "Menunggu Kasubbag" &&
          req.subBagian === user.subBagian &&
          req.employeeId !== user.id
      );
    }
    if (user.role === "sekretaris") {
      return allLeaveRequests.filter(
        (req) =>
          req.status === "Menunggu Sekretaris" && req.employeeId !== user.id
      );
    }
    return [];
  }, [allLeaveRequests, user.id, user.role, user.subBagian]);

  // Daftar pengajuan yang dapat dilihat sesuai role
  const visibleHistory = useMemo(() => {
    if (user.role === "kasubbag") {
      return allLeaveRequests.filter(
        (req) =>
          req.subBagian === user.subBagian || req.employeeId === user.id
      );
    }
    if (user.role === "sekretaris") {
      // Sekretaris melihat semua Sub Bagian yang sudah lolos Kasubbag (atau miliknya sendiri)
      return allLeaveRequests.filter(
        (req) =>
          req.status === "Menunggu Sekretaris" ||
          req.status === "Disetujui" ||
          (req.status === "Ditolak" && Boolean(req.approvedByKasubbag)) ||
          req.employeeId === user.id
      );
    }
    if (user.role === "admin" || user.role === "pimpinan") {
      return allLeaveRequests;
    }
    return allLeaveRequests.filter(
      (req) => (req.employeeId ?? "emp-001") === user.id
    );
  }, [allLeaveRequests, user.id, user.role, user.subBagian]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (endDate < startDate) {
      setErrorMsg("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }

    if (reason.trim().length < 5) {
      setErrorMsg("Mohon tuliskan alasan pengajuan minimal 5 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitLeaveRequest({
        type,
        startDate,
        endDate,
        reason: reason.trim(),
      });
      setReason("");
      setSuccessMsg(
        `Pengajuan berhasil dikirim dengan status "${created.status}".`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const canActOnRequest = (req: LeaveRequest) => {
    if (req.employeeId === user.id) return false;
    if (user.role === "kasubbag") {
      return (
        req.status === "Menunggu Kasubbag" && req.subBagian === user.subBagian
      );
    }
    if (user.role === "sekretaris") {
      return req.status === "Menunggu Sekretaris";
    }
    return false;
  };

  return (
    <MobileShell
      title="Pengajuan HRMS"
      subtitle="Persetujuan Berjenjang Kasubbag & Sekretaris"
    >
      {/* Info Role Persetujuan Aktif */}
      <section className="bg-kpu-charcoal text-white rounded-2xl p-3.5 shadow-card flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-kpu-maroon flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold truncate">{user.fullName}</p>
            <p className="text-[11px] text-gray-300 truncate">
              {user.role === "kasubbag"
                ? `Approver Tahap 1 • ${user.subBagian}`
                : user.role === "sekretaris"
                ? "Approver Tahap 2 (Final) • Semua Sub Bagian"
                : `${user.subBagian}`}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[10px] font-bold uppercase shrink-0">
          {user.role}
        </span>
      </section>

      {/* Antrean Persetujuan Khusus Kasubbag / Sekretaris */}
      {(user.role === "kasubbag" || user.role === "sekretaris") && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-kpu-maroon flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {user.role === "kasubbag"
                ? "Antrean Persetujuan Kasubbag"
                : "Antrean Persetujuan Sekretaris"}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-kpu-maroon text-white text-[10px] font-bold">
              {approvalQueue.length}
            </span>
          </div>

          {approvalQueue.length === 0 ? (
            <div className="bg-white rounded-2xl border border-kpu-border p-4 text-center text-xs text-kpu-muted shadow-card">
              {user.role === "kasubbag"
                ? `Tidak ada pengajuan menunggu di ${user.subBagian}.`
                : "Tidak ada pengajuan yang menunggu persetujuan final Sekretaris."}
            </div>
          ) : (
            <div className="space-y-2.5">
              {approvalQueue.map((req) => (
                <article
                  key={`queue-${req.id}`}
                  className="bg-white rounded-2xl border-2 border-kpu-maroon/30 p-3.5 shadow-card space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-kpu-charcoal truncate">
                        {req.employeeName ?? "Pegawai"}
                      </p>
                      <p className="text-[11px] text-kpu-muted flex items-center gap-1 truncate">
                        <Building2 className="w-3 h-3 shrink-0" />
                        {req.subBagian}
                      </p>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>

                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-kpu-maroon">
                      {req.type} • {formatShortDate(req.startDate)}
                      {req.endDate !== req.startDate
                        ? ` s.d. ${formatShortDate(req.endDate)}`
                        : ""}
                    </p>
                    <p className="text-kpu-dark leading-relaxed">
                      {req.reason}
                    </p>
                  </div>

                  {req.approvedByKasubbagName && (
                    <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                      Tahap 1 disetujui oleh{" "}
                      <strong>{req.approvedByKasubbagName}</strong>
                    </p>
                  )}

                  <input
                    type="text"
                    value={noteByRequestId[req.id] ?? ""}
                    onChange={(e) =>
                      setNoteByRequestId((prev) => ({
                        ...prev,
                        [req.id]: e.target.value,
                      }))
                    }
                    placeholder="Catatan persetujuan/penolakan (opsional)"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/20 focus:border-kpu-maroon"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        processLeaveRequest(
                          req.id,
                          "approve",
                          noteByRequestId[req.id]
                        )
                      }
                      className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition active:scale-95"
                    >
                      {user.role === "kasubbag"
                        ? "Setujui → Sekretaris"
                        : "Setujui Final"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        processLeaveRequest(
                          req.id,
                          "reject",
                          noteByRequestId[req.id]
                        )
                      }
                      className="h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition active:scale-95"
                    >
                      Tolak
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Form Pengajuan Baru */}
      <section className="bg-white rounded-2xl border border-kpu-border shadow-card p-4 space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
          <div className="w-8 h-8 rounded-xl bg-kpu-maroon-soft text-kpu-maroon flex items-center justify-center">
            <FilePlus2 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-kpu-charcoal">
              Buat Pengajuan Baru
            </h2>
            <p className="text-[11px] text-kpu-muted">
              Alur: Staf → Kasubbag Sub Bagian → Sekretaris KPU
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-kpu-dark block mb-1.5">
              Jenis Pengajuan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {LEAVE_TYPES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setType(item)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition active:scale-[0.98] ${
                    type === item
                      ? "bg-kpu-maroon text-white border-kpu-maroon"
                      : "bg-gray-50 text-kpu-slate border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="startDate"
                className="text-xs font-semibold text-kpu-dark block mb-1"
              >
                Tanggal Mulai
              </label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-medium text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                required
              />
            </div>
            <div>
              <label
                htmlFor="endDate"
                className="text-xs font-semibold text-kpu-dark block mb-1"
              >
                Tanggal Selesai
              </label>
              <input
                id="endDate"
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-medium text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reason"
              className="text-xs font-semibold text-kpu-dark block mb-1"
            >
              Alasan / Keterangan Tugas
            </label>
            <textarea
              id="reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tuliskan keterangan lengkap pengajuan..."
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-kpu-charcoal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon resize-none"
              required
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          {successMsg && (
            <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-kpu-maroon hover:bg-kpu-maroon-dark disabled:bg-gray-300 text-white font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Kirim Pengajuan</span>
          </button>
        </form>
      </section>

      {/* Daftar Riwayat & Progres Pengajuan */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-kpu-slate">
          {user.role === "kasubbag"
            ? `Pengajuan Sub Bagian (${visibleHistory.length})`
            : user.role === "sekretaris"
            ? `Pengajuan Lolos Kasubbag (${visibleHistory.length})`
            : `Daftar Pengajuan (${visibleHistory.length})`}
        </h3>

        <div className="space-y-2.5">
          {visibleHistory.map((req) => (
            <article
              key={req.id}
              className="bg-white rounded-2xl border border-kpu-border p-3.5 shadow-card space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-kpu-charcoal block">
                    {req.type}
                    {req.employeeName ? ` • ${req.employeeName}` : ""}
                  </span>
                  <span className="text-[11px] text-kpu-muted block">
                    {formatShortDate(req.startDate)}
                    {req.endDate !== req.startDate
                      ? ` s.d. ${formatShortDate(req.endDate)}`
                      : ""}
                  </span>
                  {req.subBagian && (
                    <span className="text-[10px] text-kpu-slate block truncate">
                      {req.subBagian}
                    </span>
                  )}
                </div>
                <StatusBadge status={req.status} />
              </div>

              <p className="text-xs text-kpu-dark leading-relaxed">
                {req.reason}
              </p>

              {/* Progres 2 Tahap */}
              <TwoStageProgress req={req} />

              {req.reviewerNote && (
                <p className="text-[11px] text-kpu-slate bg-gray-50 rounded-lg px-2.5 py-1.5 border border-gray-100">
                  Catatan: {req.reviewerNote}
                </p>
              )}

              {canActOnRequest(req) && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => processLeaveRequest(req.id, "approve")}
                    className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition active:scale-95"
                  >
                    {user.role === "kasubbag"
                      ? "Setujui → Sekretaris"
                      : "Setujui Final"}
                  </button>
                  <button
                    type="button"
                    onClick={() => processLeaveRequest(req.id, "reject")}
                    className="py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition active:scale-95"
                  >
                    Tolak
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </MobileShell>
  );
}
