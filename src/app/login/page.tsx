"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { MobileShell } from "@/components/MobileShell";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setSuccessMsg(
        "Mode Demo aktif. Anda langsung diarahkan ke dashboard absensi."
      );
      setTimeout(() => router.push("/"), 700);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setSuccessMsg("Login berhasil! Mengalihkan ke halaman absensi...");
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileShell hideHeader hideNav>
      <div className="pt-4 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-kpu-slate hover:text-kpu-maroon"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Beranda
        </Link>

        {/* Brand Card */}
        <div className="bg-gradient-to-br from-kpu-maroon-dark via-kpu-maroon to-kpu-charcoal text-white rounded-3xl p-6 shadow-md space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white text-kpu-maroon font-extrabold text-base flex items-center justify-center shadow">
            KPU
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              SIAP KPU Trenggalek
            </h1>
            <p className="text-xs text-white/80 mt-1 leading-relaxed">
              Sistem Informasi Absensi & Manajemen SDM Komisi Pemilihan Umum
              Kabupaten Trenggalek.
            </p>
          </div>
        </div>

        {/* Form Login */}
        <section className="bg-white rounded-2xl border border-kpu-border shadow-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-kpu-charcoal">
              Masuk Akun Pegawai
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-kpu-slate">
              <ShieldCheck className="w-3 h-3 text-kpu-maroon" />
              {isSupabaseConfigured ? "Supabase Auth" : "Mode Demo"}
            </span>
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-xl bg-kpu-maroon-soft border border-red-200 px-3.5 py-2.5 text-xs text-kpu-maroon-dark leading-relaxed">
              Variabel <code>NEXT_PUBLIC_SUPABASE_URL</code> belum diatur di{" "}
              <code>.env.local</code>. Anda tetap dapat mencoba seluruh fitur
              aplikasi dalam Mode Demo.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label
                htmlFor="email"
                className="text-xs font-semibold text-kpu-dark block mb-1"
              >
                Email Kedinasan
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-kpu-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@kpu-trenggalek.go.id"
                  required={isSupabaseConfigured}
                  className="w-full rounded-xl border border-gray-300 pl-10 pr-3.5 py-2.5 text-sm text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="text-xs font-semibold text-kpu-dark block mb-1"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-kpu-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required={isSupabaseConfigured}
                  className="w-full rounded-xl border border-gray-300 pl-10 pr-3.5 py-2.5 text-sm text-kpu-charcoal focus:outline-none focus:ring-2 focus:ring-kpu-maroon/30 focus:border-kpu-maroon"
                />
              </div>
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
              disabled={loading}
              className="w-full h-12 rounded-xl bg-kpu-maroon hover:bg-kpu-maroon-dark disabled:bg-gray-300 text-white font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98]"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isSupabaseConfigured
                  ? "Masuk Sekarang"
                  : "Lanjutkan dengan Mode Demo"}
              </span>
            </button>
          </form>
        </section>
      </div>
    </MobileShell>
  );
}
