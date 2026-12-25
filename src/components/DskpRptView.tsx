"use client";

import React, { useEffect, useState } from "react";
import { BookMarked, FileText, FolderOpen, Plus, Search, Trash2 } from "lucide-react";
import { DskpStandard, RptDocument, School, SharedResource, Subject } from "@/lib/types";

export default function DskpRptView({
  school,
  subjects,
  initialSubTab = "dskp",
}: {
  school: School;
  subjects: Subject[];
  initialSubTab?: "dskp" | "rpt" | "bahan";
}) {
  const [tab, setTab] = useState<"dskp" | "rpt" | "bahan">(initialSubTab);
  const [standards, setStandards] = useState<DskpStandard[]>([]);
  const [rpts, setRpts] = useState<RptDocument[]>([]);
  const [resources, setResources] = useState<SharedResource[]>([]);

  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [searchQ, setSearchQ] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Add forms
  const [showForm, setShowForm] = useState(false);
  const [dskpForm, setDskpForm] = useState({
    subject_code: subjects[0]?.code || "BM",
    level_num: school.portal_type === "SK" ? 4 : 3,
    bidang_tema: "",
    tajuk: "",
    sk_code: "",
    sk_text: "",
    sp_code: "",
    sp_text: "",
  });
  const [rptForm, setRptForm] = useState({
    subject_code: subjects[0]?.code || "BM",
    level_label: school.portal_type === "SK" ? "Tahun 4" : "Tingkatan 3",
    title: "",
    week_range: "Minggu 1 – Minggu 42",
    bidang_tema: "",
    notes: "",
    file_ref: "",
  });
  const [resForm, setResForm] = useState({
    title: "",
    category: "BBM",
    subject_code: "UMUM",
    level_label: "Semua",
    description: "",
    url_or_ref: "",
  });

  async function loadAll() {
    const params = new URLSearchParams();
    if (subjectFilter !== "ALL") params.set("subject", subjectFilter);
    if (searchQ.trim()) params.set("q", searchQ.trim());

    const [dRes, rRes] = await Promise.all([
      fetch(`/api/dskp?${params.toString()}`).then((r) => r.json()),
      fetch("/api/resources").then((r) => r.json()),
    ]);
    setStandards(dRes.standards || []);
    setRpts(rRes.rpts || []);
    setResources(rRes.resources || []);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectFilter, searchQ]);

  async function addDskp(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/dskp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dskpForm),
    });
    setShowForm(false);
    setDskpForm({ ...dskpForm, bidang_tema: "", tajuk: "", sk_code: "", sk_text: "", sp_code: "", sp_text: "" });
    loadAll();
  }

  async function addRpt(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "rpt", ...rptForm }),
    });
    setShowForm(false);
    setRptForm({ ...rptForm, title: "", bidang_tema: "", notes: "", file_ref: "" });
    loadAll();
  }

  async function addResource(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "resource", ...resForm }),
    });
    setShowForm(false);
    setResForm({ ...resForm, title: "", description: "", url_or_ref: "" });
    loadAll();
  }

  async function deleteItem(kind: "rpt" | "resource", id: string) {
    await fetch(`/api/resources?kind=${kind}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    loadAll();
  }

  return (
    <div className="space-y-4">
      {/* Sub-navigation Tabs */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto">
          <button
            onClick={() => {
              setTab("dskp");
              setShowForm(false);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === "dskp" ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <BookMarked className="w-4 h-4" />
            Bank DSKP ({school.portal_type === "SK" ? "KSSR" : "KSSM"})
          </button>
          <button
            onClick={() => {
              setTab("rpt");
              setShowForm(false);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === "rpt" ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <FileText className="w-4 h-4" />
            Repositori RPT ({rpts.length})
          </button>
          <button
            onClick={() => {
              setTab("bahan");
              setShowForm(false);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === "bahan" ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            Perkongsian Bahan ({resources.length})
          </button>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          {tab === "dskp" ? "Tambah DSKP" : tab === "rpt" ? "Muat Naik RPT" : "Kongsi Bahan"}
        </button>
      </div>

      {/* Add Forms */}
      {showForm && tab === "dskp" && (
        <form onSubmit={addDskp} className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 space-y-3">
          <h3 className="text-xs font-bold text-blue-950 uppercase">Tambah Standard DSKP KPM Baharu</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <select
              value={dskpForm.subject_code}
              onChange={(e) => setDskpForm({ ...dskpForm, subject_code: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.code}>
                  {s.name_bm}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={6}
              value={dskpForm.level_num}
              onChange={(e) => setDskpForm({ ...dskpForm, level_num: Number(e.target.value) })}
              placeholder="Tahun / Tingkatan (1-6)"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              required
            />
            <input
              type="text"
              value={dskpForm.bidang_tema}
              onChange={(e) => setDskpForm({ ...dskpForm, bidang_tema: e.target.value })}
              placeholder="Bidang / Tema"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              required
            />
            <input
              type="text"
              value={dskpForm.tajuk}
              onChange={(e) => setDskpForm({ ...dskpForm, tajuk: e.target.value })}
              placeholder="Tajuk / Unit"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={dskpForm.sk_code}
                onChange={(e) => setDskpForm({ ...dskpForm, sk_code: e.target.value })}
                placeholder="Kod SK (cth: 3.1)"
                className="w-28 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                required
              />
              <input
                type="text"
                value={dskpForm.sk_text}
                onChange={(e) => setDskpForm({ ...dskpForm, sk_text: e.target.value })}
                placeholder="Pernyataan Standard Kandungan (SK)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                required
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={dskpForm.sp_code}
                onChange={(e) => setDskpForm({ ...dskpForm, sp_code: e.target.value })}
                placeholder="Kod SP (cth: 3.1.1)"
                className="w-28 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                required
              />
              <input
                type="text"
                value={dskpForm.sp_text}
                onChange={(e) => setDskpForm({ ...dskpForm, sp_text: e.target.value })}
                placeholder="Pernyataan Standard Pembelajaran (SP)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                required
              />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer">
            Simpan ke Bank DSKP
          </button>
        </form>
      )}

      {showForm && tab === "rpt" && (
        <form onSubmit={addRpt} className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 space-y-3">
          <h3 className="text-xs font-bold text-blue-950 uppercase">Daftar Dokumen RPT Sekolah</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={rptForm.subject_code}
              onChange={(e) => setRptForm({ ...rptForm, subject_code: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.code}>
                  {s.name_bm}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={rptForm.level_label}
              onChange={(e) => setRptForm({ ...rptForm, level_label: e.target.value })}
              placeholder="Tahun / Tingkatan"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              required
            />
            <input
              type="text"
              value={rptForm.title}
              onChange={(e) => setRptForm({ ...rptForm, title: e.target.value })}
              placeholder="Tajuk RPT (cth: RPT Sains Tahun 5 2026)"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={rptForm.bidang_tema}
              onChange={(e) => setRptForm({ ...rptForm, bidang_tema: e.target.value })}
              placeholder="Ringkasan Tema / Bidang"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
            <input
              type="text"
              value={rptForm.file_ref}
              onChange={(e) => setRptForm({ ...rptForm, file_ref: e.target.value })}
              placeholder="Nama Fail / Pautan Google Drive DELIMa"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer">
            Simpan RPT
          </button>
        </form>
      )}

      {showForm && tab === "bahan" && (
        <form onSubmit={addResource} className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 space-y-3">
          <h3 className="text-xs font-bold text-blue-950 uppercase">Kongsi Bahan PdPc / Pekeliling</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={resForm.title}
              onChange={(e) => setResForm({ ...resForm, title: e.target.value })}
              placeholder="Tajuk Bahan"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              required
            />
            <select
              value={resForm.category}
              onChange={(e) => setResForm({ ...resForm, category: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            >
              {["BBM", "MODUL", "RPT", "DSKP", "PEKELILING"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={resForm.url_or_ref}
              onChange={(e) => setResForm({ ...resForm, url_or_ref: e.target.value })}
              placeholder="Pautan / Nama Fail"
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </div>
          <input
            type="text"
            value={resForm.description}
            onChange={(e) => setResForm({ ...resForm, description: e.target.value })}
            placeholder="Keterangan ringkas kegunaan bahan..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer">
            Muat Naik ke Perkongsian
          </button>
        </form>
      )}

      {/* TAB 1: DSKP Browser */}
      {tab === "dskp" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Cari Standard Kandungan, Standard Pembelajaran, tajuk..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value="ALL">Semua Mata Pelajaran</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.code}>
                  {s.name_bm}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {standards.map((std) => {
              const isOpen = expandedId === std.id;
              return (
                <div
                  key={std.id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold">
                      {std.subject_code} · {std.level_label}
                    </span>
                    <button
                      onClick={() => setExpandedId(isOpen ? null : std.id)}
                      className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                    >
                      {isOpen ? "Tutup TP1–TP6" : "Lihat Rubrik TP1–TP6"}
                    </button>
                  </div>
                  <p className="text-xs font-bold text-slate-900">
                    {std.bidang_tema} — {std.tajuk}
                  </p>
                  <p className="text-xs text-slate-700">
                    <strong>SK {std.sk_code}:</strong> {std.sk_text}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>SP {std.sp_code}:</strong> {std.sp_text}
                  </p>
                  {isOpen && std.tp_descriptors?.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                      {std.tp_descriptors.map((tp, i) => (
                        <p key={i} className="text-[11px] text-slate-600 bg-slate-50 p-1.5 rounded-lg">
                          {tp}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: RPT Repository */}
      {tab === "rpt" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rpts.map((r) => (
            <div key={r.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold">
                    {r.subject_code} · {r.level_label}
                  </span>
                  <button
                    onClick={() => deleteItem("rpt", r.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h4 className="text-sm font-bold text-slate-900 mt-2">{r.title}</h4>
                <p className="text-xs text-blue-700 font-medium mt-0.5">{r.week_range}</p>
                <p className="text-xs text-slate-600 mt-1">{r.bidang_tema}</p>
                {r.notes && <p className="text-[11px] text-slate-500 mt-1">{r.notes}</p>}
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-mono text-slate-700 truncate">{r.file_ref}</span>
                <span className="shrink-0">Oleh {r.uploaded_by_name}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Perkongsian Bahan */}
      {tab === "bahan" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {resources.map((res) => (
            <div key={res.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                    {res.category} · {res.subject_code}
                  </span>
                  <button
                    onClick={() => deleteItem("resource", res.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h4 className="text-sm font-bold text-slate-900 mt-2">{res.title}</h4>
                <p className="text-xs text-slate-600 mt-1">{res.description}</p>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-mono text-blue-700 truncate">{res.url_or_ref}</span>
                <span className="shrink-0">{res.uploaded_by_name}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
