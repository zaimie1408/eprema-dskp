"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCheck,
  CheckCircle2,
  Printer,
  RotateCcw,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { AcademicWeek, RphRecord, School, User } from "@/lib/types";
import { DAYS_BM, STATUS_META } from "@/lib/i18n";

export default function QcReviewView({
  weeks,
  users,
  school,
  selectedWeek,
  onSelectWeek,
  onPrintRph,
}: {
  weeks: AcademicWeek[];
  users: User[];
  school: School;
  selectedWeek: number;
  onSelectWeek: (w: number) => void;
  onPrintRph: (rph: RphRecord) => void;
}) {
  const [records, setRecords] = useState<RphRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [teacherFilter, setTeacherFilter] = useState("ALL");
  const [selectedRph, setSelectedRph] = useState<RphRecord | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  async function loadQueue() {
    const params = new URLSearchParams({
      scope: "review",
      week: String(selectedWeek),
      status: statusFilter,
      teacherId: teacherFilter,
    });
    const res = await fetch(`/api/rph?${params.toString()}`);
    const data = await res.json();
    const list: RphRecord[] = data.records || [];
    setRecords(list);
    if (selectedRph) {
      const updated = list.find((x) => x.id === selectedRph.id) || list[0] || null;
      setSelectedRph(updated);
      setComment(updated?.reviewer_comment || "");
    } else if (list.length > 0) {
      setSelectedRph(list[0]);
      setComment(list[0].reviewer_comment || "");
    }
  }

  useEffect(() => {
    loadQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWeek, statusFilter, teacherFilter]);

  async function runQcAction(action: "verify" | "reject" | "unverify") {
    if (!selectedRph) return;
    setBusy(true);
    setToast("");
    try {
      const res = await fetch(`/api/rph/${selectedRph.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reviewer_comment:
            comment.trim() ||
            (action === "verify"
              ? "Disemak dan disahkan selaras DSKP KPM."
              : action === "reject"
              ? "Mohon lengkapkan elemen RPH dan hantar semula."
              : "Pengesahan dibatalkan untuk pindaan guru."),
        }),
      });
      if (res.ok) {
        setToast(
          action === "verify"
            ? "RPH berjaya disahkan & dikunci."
            : action === "reject"
            ? "Arahan pindaan telah dihantar kepada guru."
            : "Pengesahan dibatalkan & RPH dibuka semula."
        );
        await loadQueue();
      }
    } finally {
      setBusy(false);
    }
  }

  async function batchVerifyTeacher(teacherId: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/rph/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_week",
          teacher_id: teacherId,
          week_number: selectedWeek,
          reviewer_comment: "Disemak dan disahkan secara pukal mingguan (e-PreMA QS).",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setToast(`${data.count} rekod RPH disahkan serentak.`);
        await loadQueue();
      }
    } finally {
      setBusy(false);
    }
  }

  const teachers = users.filter((u) => u.role !== "PENTADBIR");

  return (
    <div className="space-y-4">
      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Modul Pengesahan RPH (QS Pentadbir · {school.code})
            </h2>
            <p className="text-xs text-slate-500">
              Semak keselarasan DSKP KPM, beri ulasan, sahkan &amp; kunci, atau batal pengesahan untuk pindaan.
            </p>
          </div>
          {teacherFilter !== "ALL" && (
            <button
              disabled={busy}
              onClick={() => batchVerifyTeacher(teacherFilter)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              Sahkan Semua Minggu {selectedWeek} Guru Ini
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={selectedWeek}
            onChange={(e) => onSelectWeek(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
          >
            {weeks.map((w) => (
              <option key={w.id} value={w.week_number}>
                {w.label} ({w.start_date})
              </option>
            ))}
          </select>

          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
          >
            <option value="ALL">Semua Guru Seliaan</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
          >
            <option value="ALL">Semua Status</option>
            <option value="DIHANTAR">Menunggu Semakan (Dihantar)</option>
            <option value="DISAHKAN">Telah Disahkan (Dikunci)</option>
            <option value="PERLU_PINDAAN">Perlu Pindaan</option>
            <option value="DRAF">Draf</option>
          </select>
        </div>

        {toast && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {toast}
          </div>
        )}
      </div>

      {/* Responsive Split-Pane Review Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Queue List */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[65vh] overflow-y-auto pr-1">
          {records.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white border border-dashed border-slate-300 text-xs text-slate-500">
              Tiada rekod RPH bagi tapisan yang dipilih.
            </div>
          ) : (
            records.map((r) => {
              const active = selectedRph?.id === r.id;
              const st = STATUS_META[r.status];
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setSelectedRph(r);
                    setComment(r.reviewer_comment || "");
                    setToast("");
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                    active
                      ? "bg-blue-50 border-blue-600 shadow-xs"
                      : "bg-white border-slate-200 hover:border-blue-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{r.teacher_name}</p>
                      <p className="text-xs font-semibold text-blue-700 mt-0.5">
                        {r.subject_name} · {r.class_name}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {DAYS_BM[r.day_of_week]} {r.lesson_date} · {r.start_time}–{r.end_time}
                      </p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${st.badge}`}>
                      {st.bm}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-2 line-clamp-1">
                    {r.bidang_tema ? `${r.bidang_tema} — ${r.tajuk}` : "Tiada tajuk DSKP"}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Review Inspector */}
        <div className="lg:col-span-7">
          {!selectedRph ? (
            <div className="p-10 text-center rounded-2xl bg-white border border-slate-200 text-xs text-slate-500">
              Pilih satu rekod RPH di sebelah untuk disemak dan disahkan.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedRph.subject_name} · {selectedRph.class_name}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Guru: <strong>{selectedRph.teacher_name}</strong> · {DAYS_BM[selectedRph.day_of_week]} {selectedRph.lesson_date} ({selectedRph.start_time}–{selectedRph.end_time})
                  </p>
                </div>
                <button
                  onClick={() => onPrintRph(selectedRph)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak RPH
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-slate-700 mb-1">Standard Kandungan (SK)</p>
                  <p className="text-slate-600 whitespace-pre-line">{selectedRph.sk_text || "-"}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-slate-700 mb-1">Standard Pembelajaran (SP)</p>
                  <p className="text-slate-600 whitespace-pre-line">{selectedRph.sp_text || "-"}</p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <span className="font-bold text-slate-800">Objektif Pembelajaran: </span>
                  <span className="text-slate-600">{selectedRph.objektif_pembelajaran || "-"}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-800">Kriteria Kejayaan: </span>
                  <span className="text-slate-600">{selectedRph.kriteria_kejayaan || "-"}</span>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
                  <p className="font-bold text-blue-950">Aktiviti PdPc</p>
                  <p><strong>Induksi:</strong> {selectedRph.aktiviti_induksi || "-"}</p>
                  <p className="whitespace-pre-line"><strong>Utama:</strong> {selectedRph.aktiviti_utama || "-"}</p>
                  <p><strong>Penutup:</strong> {selectedRph.aktiviti_penutup || "-"}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRph.emk.map((x) => (
                    <span key={x} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px]">
                      EMK: {x}
                    </span>
                  ))}
                  {selectedRph.pak21.map((x) => (
                    <span key={x} className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-[11px]">
                      PAK-21: {x}
                    </span>
                  ))}
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                    Sasaran PBD: TP{selectedRph.pbd_tp_target}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-slate-800 mb-0.5">Impak / Refleksi Guru</p>
                  {selectedRph.refleksi_completed ? (
                    <p className="text-slate-600">
                      Hadir {selectedRph.hadir_count}/{selectedRph.total_murid} · Capai Objektif:{" "}
                      <strong>{selectedRph.capai_objektif_count}</strong> · {selectedRph.refleksi_catatan}{" "}
                      {selectedRph.tindakan_susulan && `(${selectedRph.tindakan_susulan})`}
                    </p>
                  ) : (
                    <p className="italic text-amber-700">Refleksi belum dilengkapkan oleh guru.</p>
                  )}
                </div>
              </div>

              {/* Reviewer Comment + Action Buttons */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ulasan / Catatan Penyemak (Pentadbir)
                  </label>
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="cth: Syabas, RPH lengkap dan menepati DSKP KPM."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedRph.is_locked ? (
                    <button
                      disabled={busy}
                      onClick={() => runQcAction("unverify")}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Unlock className="w-4 h-4" />
                      Batal Pengesahan &amp; Buka Kunci
                    </button>
                  ) : (
                    <>
                      <button
                        disabled={busy}
                        onClick={() => runQcAction("verify")}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Sahkan &amp; Kunci RPH
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => runQcAction("reject")}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Minta Pindaan
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
