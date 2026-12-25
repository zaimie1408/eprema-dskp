"use client";

import React, { useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { RphRecord } from "@/lib/types";

export default function ReflectionModal({
  rph,
  onClose,
  onSaved,
}: {
  rph: RphRecord;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [totalMurid, setTotalMurid] = useState(rph.total_murid || 30);
  const [hadir, setHadir] = useState(rph.hadir_count || rph.total_murid || 30);
  const [capai, setCapai] = useState(rph.capai_objektif_count || Math.max(0, (rph.hadir_count || 30) - 2));
  const [tindakan, setTindakan] = useState(rph.tindakan_susulan || "");
  const [catatan, setCatatan] = useState(rph.refleksi_catatan || "");
  const [ditangguh, setDitangguh] = useState(Boolean(rph.pdpc_ditangguh));
  const [sebab, setSebab] = useState(rph.ditangguh_sebab || "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const belumCapai = Math.max(0, hadir - capai);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr("");
    try {
      const res = await fetch(`/api/rph/${rph.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reflection",
          total_murid: totalMurid,
          hadir_count: hadir,
          capai_objektif_count: capai,
          belum_capai_count: belumCapai,
          tindakan_susulan: tindakan,
          refleksi_catatan: catatan,
          pdpc_ditangguh: ditangguh,
          ditangguh_sebab: sebab,
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Gagal menyimpan refleksi.");
      else onSaved();
    } catch {
      setErr("Ralat rangkaian.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold text-slate-900">Impak / Refleksi PdPc</h3>
            <p className="text-xs text-slate-500">
              {rph.subject_name} · {rph.class_name} · {rph.lesson_date} ({rph.start_time}–{rph.end_time})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto">
          <label className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={ditangguh}
              onChange={(e) => setDitangguh(e.target.checked)}
              className="w-4 h-4 accent-amber-600"
            />
            <span className="text-xs font-semibold text-amber-900">
              PdPc Ditangguhkan (Mesyuarat / Kursus / Program Sekolah / Cuti)
            </span>
          </label>

          {ditangguh ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sebab Penangguhan PdPc
              </label>
              <textarea
                rows={3}
                value={sebab}
                onChange={(e) => setSebab(e.target.value)}
                placeholder="cth: Program Hari Sukan Sekolah / Mesyuarat Kurikulum PPD"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                required
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Jumlah Murid
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={totalMurid}
                    onChange={(e) => setTotalMurid(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-center"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Kehadiran
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={totalMurid}
                    value={hadir}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setHadir(val);
                      if (capai > val) setCapai(val);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-center"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
                    Capai Objektif
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={hadir}
                    value={capai}
                    onChange={(e) => setCapai(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50/40 text-sm font-semibold text-center text-emerald-800"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  Peratus Penguasaan:{" "}
                  <strong className="text-slate-900">
                    {hadir > 0 ? Math.round((capai / hadir) * 100) : 0}%
                  </strong>
                </span>
                <span className="text-amber-700 font-semibold">
                  Belum Capai / Pemulihan: {belumCapai} murid
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Refleksi
                </label>
                <textarea
                  rows={2}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder={`cth: ${capai}/${hadir} orang murid mencapai objektif pembelajaran dan diberi latihan pengayaan.`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tindakan Susulan (Pemulihan / Pengukuhan / Pengayaan)
                </label>
                <textarea
                  rows={2}
                  value={tindakan}
                  onChange={(e) => setTindakan(e.target.value)}
                  placeholder="cth: Bimbingan berfokus secara individu bagi murid belum menguasai."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </>
          )}

          {err && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {err}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? "Menyimpan..." : "Simpan Refleksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
