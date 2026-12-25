"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, CheckCircle2, ClipboardList, Printer, ShieldAlert } from "lucide-react";
import { AcademicWeek, AuditLog, School } from "@/lib/types";

interface ComplianceRow {
  id: string;
  name: string;
  jawatan: string;
  panitia: string;
  reviewer_name: string | null;
  total: number;
  disahkan: number;
  dihantar: number;
  perlu_pindaan: number;
  draf: number;
  refleksi_siap: number;
  summaryStatus: string;
}

export default function ComplianceStatsView({
  weeks,
  school,
  selectedWeek,
  onSelectWeek,
}: {
  weeks: AcademicWeek[];
  school: School;
  selectedWeek: number;
  onSelectWeek: (w: number) => void;
}) {
  const [compliance, setCompliance] = useState<ComplianceRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    fetch(`/api/admin?week=${selectedWeek}`)
      .then((r) => r.json())
      .then((d) => {
        setCompliance(d.compliance || []);
        setAuditLogs(d.auditLogs || []);
      })
      .catch(() => {});
  }, [selectedWeek]);

  const totalTeachers = compliance.length;
  const submittedTeachers = compliance.filter(
    (c) => c.summaryStatus === "SELESAI_DISAHKAN" || c.summaryStatus === "DIHANTAR"
  ).length;
  const verifiedAll = compliance.filter((c) => c.summaryStatus === "SELESAI_DISAHKAN").length;
  const pct = totalTeachers > 0 ? Math.round((submittedTeachers / totalTeachers) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-700" />
            Statistik Penghantaran &amp; Rekod Pengesahan (Audit PPD / Nazir)
          </h2>
          <p className="text-xs text-slate-500">
            {school.name} ({school.code}) · {school.ppd}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedWeek}
            onChange={(e) => onSelectWeek(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
          >
            {weeks.map((w) => (
              <option key={w.id} value={w.week_number}>
                {w.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => window.print()}
            className="no-print px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak Rekod
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[11px] font-bold uppercase text-slate-500">Kadar Pematuhan M{selectedWeek}</p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1">{pct}%</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {submittedTeachers} / {totalTeachers} guru telah menghantar
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[11px] font-bold uppercase text-slate-500">Selesai Disahkan</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{verifiedAll}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Guru selesai 100% pengesahan</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[11px] font-bold uppercase text-slate-500">Jumlah Rekod RPH</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {compliance.reduce((acc, c) => acc + c.total, 0)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">RPH direkodkan minggu ini</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-[11px] font-bold uppercase text-slate-500">Perlu Pindaan</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1">
            {compliance.reduce((acc, c) => acc + c.perlu_pindaan, 0)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Menunggu pembetulan guru</p>
        </div>
      </div>

      {/* Compliance Table (Responsive scroll on mobile) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Senarai Status Penghantaran Guru (Minggu {selectedWeek})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-3 font-bold">Nama Guru</th>
                <th className="p-3 font-bold">Pengesah (QS)</th>
                <th className="p-3 font-bold text-center">Jumlah</th>
                <th className="p-3 font-bold text-center">Disahkan</th>
                <th className="p-3 font-bold text-center">Dihantar</th>
                <th className="p-3 font-bold text-center">Refleksi</th>
                <th className="p-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {compliance.map((c) => {
                const badge =
                  c.summaryStatus === "SELESAI_DISAHKAN"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : c.summaryStatus === "DIHANTAR"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : c.summaryStatus === "PERLU_PINDAAN"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-amber-50 text-amber-800 border-amber-200";
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="p-3">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-500">{c.jawatan}</p>
                    </td>
                    <td className="p-3 text-slate-600">{c.reviewer_name || "Pentadbir"}</td>
                    <td className="p-3 text-center font-bold">{c.total}</td>
                    <td className="p-3 text-center font-bold text-emerald-700">{c.disahkan}</td>
                    <td className="p-3 text-center font-bold text-amber-700">{c.dihantar}</td>
                    <td className="p-3 text-center text-slate-700">
                      {c.refleksi_siap}/{c.total}
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold ${badge}`}>
                        {c.summaryStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-3">
          <ClipboardList className="w-4 h-4 text-blue-700" />
          Jejak Audit Aktiviti Pengesahan &amp; Sistem (Audit Trail)
        </h3>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-400">Tiada rekod log lagi.</p>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">{log.actor_name}</span>{" "}
                  <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                    {log.action}
                  </span>{" "}
                  <span className="text-slate-600">{log.details}</span>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">{log.created_at}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {compliance.some((c) => c.summaryStatus === "BELUM_HANTAR") && (
        <div className="no-print p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          Terdapat guru yang belum menghantar RPH bagi Minggu {selectedWeek}. Sila buat peringatan mesra sebelum tarikh tutup penghantaran.
        </div>
      )}
    </div>
  );
}
