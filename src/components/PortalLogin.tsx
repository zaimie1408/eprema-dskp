"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpenCheck,
  Building2,
  GraduationCap,
  KeyRound,
  Monitor,
  ShieldCheck,
  Smartphone,
  Tablet,
  UserCheck,
  UserCog,
} from "lucide-react";
import { PortalType } from "@/lib/types";

interface DemoAccount {
  id: string;
  name: string;
  email: string;
  ic_no: string;
  role: "GURU" | "PENTADBIR" | "PENYELARAS";
  jawatan: string;
  portal_type: PortalType;
  school_name: string;
}

export default function PortalLogin({ onSuccess }: { onSuccess: () => void }) {
  const [portal, setPortal] = useState<PortalType>("SK");
  const [identifier, setIdentifier] = useState("910704105488");
  const [password, setPassword] = useState("kpm2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    fetch("/api/auth/demo-accounts")
      .then((r) => r.json())
      .then((d) => setDemoAccounts(d.users || []))
      .catch(() => {});
  }, []);

  const filteredDemos = demoAccounts.filter((u) => u.portal_type === portal);

  async function doLogin(idVal: string, passVal: string, targetPortal: PortalType) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: idVal,
          password: passVal,
          portalType: targetPortal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Log masuk gagal.");
      } else {
        onSuccess();
      }
    } catch {
      setError("Ralat sambungan ke pelayan.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    doLogin(identifier, password, portal);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 flex flex-col justify-between p-4 sm:p-6 lg:p-10">
      <div className="max-w-5xl w-full mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Branding & Architecture Overview */}
        <div className="lg:col-span-6 text-white space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-medium">
            <BookOpenCheck className="w-4 h-4 text-emerald-400" />
            Seni Bina e-PreMA · Selaras DSKP KPM (KSSR &amp; KSSM)
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            e-PreMA <span className="text-blue-400">DSKP</span>
            <span className="block text-lg sm:text-xl font-normal text-slate-300 mt-2">
              Sistem Perancangan Rekod Mengajar Harian (e-RPH) &amp; Pengurusan Pentadbiran Sekolah
            </span>
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs font-semibold text-blue-300 uppercase tracking-wider">
                Multi-Portal SK &amp; SMK
              </p>
              <p className="text-xs text-slate-300 mt-1">
                Asingan portal Sekolah Kebangsaan (KSSR Semakan) dan Sekolah Menengah (KSSM).
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">
                Bank DSKP &amp; PBD KPM
              </p>
              <p className="text-xs text-slate-300 mt-1">
                Pilihan terus SK, SP, EMK, KBAT/i-Think, PAK-21 &amp; Tahap Penguasaan TP1–TP6.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs font-semibold text-amber-300 uppercase tracking-wider">
                Aliran Semakan QS Pentadbir
              </p>
              <p className="text-xs text-slate-300 mt-1">
                Hantar mingguan, ulasan penyemak, kunci selepas disahkan &amp; cetak audit PPD/Nazir.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs font-semibold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                <Tablet className="w-3.5 h-3.5" />
                <Monitor className="w-3.5 h-3.5" />
                Rentas Peranti (PWA)
              </p>
              <p className="text-xs text-slate-300 mt-1">
                Responsif penuh pada telefon pintar, tablet dan komputer desktop.
              </p>
            </div>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="lg:col-span-6 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          {/* Portal Switcher (SK vs SMK like eprema.com.my/SK & /SM) */}
          <div className="grid grid-cols-2 bg-slate-100 p-1.5 gap-1.5 border-b border-slate-200">
            <button
              type="button"
              onClick={() => {
                setPortal("SK");
                setIdentifier("910704105488");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
                portal === "SK"
                  ? "bg-blue-700 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Portal SK (KSSR)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPortal("SMK");
                setIdentifier("921108145123");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
                portal === "SMK"
                  ? "bg-indigo-700 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              <Building2 className="w-4 h-4 shrink-0" />
              <span>Portal SMK (KSSM)</span>
            </button>
          </div>

          <div className="p-5 sm:p-7">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900">
                Log Masuk {portal === "SK" ? "Sekolah Kebangsaan (/SK)" : "Sekolah Menengah (/SM)"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gunakan No. Kad Pengenalan (12 digit tanpa sengkang) atau Emel rasmi sekolah.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  No. Kad Pengenalan / Emel
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="cth: 910704105488 atau aina@sk.eprema.my"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kata Laluan
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                {loading ? "Mengesahkan Akaun..." : "Log Masuk Sistem"}
              </button>
            </form>

            {/* Quick Demo Account Switcher */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Akses Pantas Akaun Demo ({portal}) · Kata Laluan: <code className="text-slate-800">kpm2026</code>
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {filteredDemos.map((acc) => {
                  const icClean = acc.ic_no.replace(/[^0-9]/g, "");
                  const roleIcon =
                    acc.role === "PENTADBIR" ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : acc.role === "PENYELARAS" ? (
                      <UserCog className="w-4 h-4 text-purple-600 shrink-0" />
                    ) : (
                      <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
                    );
                  const roleChip =
                    acc.role === "PENTADBIR"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : acc.role === "PENYELARAS"
                      ? "bg-purple-50 text-purple-700 border-purple-200"
                      : "bg-blue-50 text-blue-700 border-blue-200";
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        setIdentifier(icClean);
                        setPassword("kpm2026");
                        doLogin(icClean, "kpm2026", portal);
                      }}
                      className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {roleIcon}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{acc.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {acc.jawatan} · KP: {icClean}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${roleChip}`}
                      >
                        {acc.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400 mt-6">
        e-PreMA DSKP · Direka mengikut Piawaian DSKP KPM &amp; Aliran Kerja Pentadbiran Sekolah Malaysia
      </p>
    </div>
  );
}
