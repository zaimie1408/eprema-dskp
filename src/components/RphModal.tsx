"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Lock,
  Save,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import {
  AcademicWeek,
  DskpStandard,
  RphRecord,
  SchoolClass,
  Subject,
} from "@/lib/types";
import {
  DAYS_BM,
  KPM_BBM_LIST,
  KPM_EMK_LIST,
  KPM_KBAT_LIST,
  KPM_PAK21_LIST,
  KPM_PBD_METHODS,
} from "@/lib/i18n";

interface RphModalProps {
  mode: "create" | "edit" | "clone";
  initialRph?: Partial<RphRecord>;
  weeks: AcademicWeek[];
  classes: SchoolClass[];
  subjects: Subject[];
  defaultWeek: number;
  onClose: () => void;
  onSaved: () => void;
}

export default function RphModal({
  mode,
  initialRph,
  weeks,
  classes,
  subjects,
  defaultWeek,
  onClose,
  onSaved,
}: RphModalProps) {
  const isLocked = mode === "edit" && Boolean(initialRph?.is_locked);
  const [activeTab, setActiveTab] = useState<"dskp" | "aktiviti" | "elemen">("dskp");

  // Core metadata
  const [weekNumber, setWeekNumber] = useState(initialRph?.week_number || defaultWeek);
  const [lessonDate, setLessonDate] = useState(
    initialRph?.lesson_date ||
      weeks.find((w) => w.week_number === (initialRph?.week_number || defaultWeek))?.start_date ||
      "2026-01-19"
  );
  const [dayOfWeek, setDayOfWeek] = useState(initialRph?.day_of_week || 1);
  const [startTime, setStartTime] = useState(initialRph?.start_time || "07:30");
  const [endTime, setEndTime] = useState(initialRph?.end_time || "08:30");

  const defaultClass = classes.find((c) => c.id === initialRph?.class_id) || classes[0];
  const [classId, setClassId] = useState(initialRph?.class_id || defaultClass?.id || "");
  const [subjectCode, setSubjectCode] = useState(
    initialRph?.subject_code || subjects[0]?.code || "BM"
  );

  // DSKP
  const [dskpList, setDskpList] = useState<DskpStandard[]>([]);
  const [bidangTema, setBidangTema] = useState(initialRph?.bidang_tema || "");
  const [tajuk, setTajuk] = useState(initialRph?.tajuk || "");
  const [skCodes, setSkCodes] = useState<string[]>(initialRph?.sk_codes || []);
  const [spCodes, setSpCodes] = useState<string[]>(initialRph?.sp_codes || []);
  const [skText, setSkText] = useState(initialRph?.sk_text || "");
  const [spText, setSpText] = useState(initialRph?.sp_text || "");
  const [selectedTpDescriptors, setSelectedTpDescriptors] = useState<string[]>([]);

  // Pedagogy
  const [objektif, setObjektif] = useState(initialRph?.objektif_pembelajaran || "");
  const [kriteria, setKriteria] = useState(initialRph?.kriteria_kejayaan || "");
  const [induksi, setInduksi] = useState(initialRph?.aktiviti_induksi || "");
  const [utama, setUtama] = useState(initialRph?.aktiviti_utama || "");
  const [penutup, setPenutup] = useState(initialRph?.aktiviti_penutup || "");

  // KPM Elements
  const [bbm, setBbm] = useState<string[]>(initialRph?.bbm || ["Buku Teks KPM"]);
  const [emk, setEmk] = useState<string[]>(initialRph?.emk || ["Nilai Murni"]);
  const [kbat, setKbat] = useState<string[]>(initialRph?.kbat_ithink || ["Mengaplikasi"]);
  const [pak21, setPak21] = useState<string[]>(initialRph?.pak21 || ["Think-Pair-Share"]);
  const [pbdKaedah, setPbdKaedah] = useState<string[]>(
    initialRph?.pbd_kaedah || ["Pemerhatian", "Lisan / Soal Jawab"]
  );
  const [pbdTp, setPbdTp] = useState<number>(initialRph?.pbd_tp_target || 4);

  const [isCuti, setIsCuti] = useState(Boolean(initialRph?.is_cuti));
  const [cutiReason, setCutiReason] = useState(initialRph?.cuti_reason || "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const currentClass = classes.find((c) => c.id === classId);
  const currentSubject = subjects.find((s) => s.code === subjectCode);

  // Load DSKP standards matching Subject & Level
  useEffect(() => {
    const levelParam = currentClass?.level_num ? `&level=${currentClass.level_num}` : "";
    fetch(`/api/dskp?subject=${encodeURIComponent(subjectCode)}${levelParam}`)
      .then((r) => r.json())
      .then((d) => setDskpList(d.standards || []))
      .catch(() => setDskpList([]));
  }, [subjectCode, currentClass?.level_num]);

  function toggleArrayItem(
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) {
    if (isLocked) return;
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  }

  function applyDskpStandard(std: DskpStandard) {
    if (isLocked) return;
    setBidangTema(std.bidang_tema);
    setTajuk(std.tajuk);
    setSelectedTpDescriptors(std.tp_descriptors || []);

    const nextSkCodes = skCodes.includes(std.sk_code) ? skCodes : [...skCodes, std.sk_code];
    const nextSpCodes = spCodes.includes(std.sp_code)
      ? spCodes.filter((c) => c !== std.sp_code)
      : [...spCodes, std.sp_code];

    setSkCodes(nextSkCodes);
    setSpCodes(nextSpCodes);

    // Rebuild readable SK and SP text from all selected standards
    const selectedStds = dskpList.filter((d) => nextSpCodes.includes(d.sp_code));
    if (selectedStds.length > 0) {
      const uniqueSk = Array.from(
        new Map(selectedStds.map((s) => [s.sk_code, `${s.sk_code} ${s.sk_text}`])).values()
      );
      setSkText(uniqueSk.join("\n"));
      setSpText(selectedStds.map((s) => `${s.sp_code} ${s.sp_text}`).join("\n"));
      if (!objektif.trim()) {
        setObjektif(
          `Pada akhir PdPc, murid dapat ${selectedStds[0].sp_text.charAt(0).toLowerCase()}${selectedStds[0].sp_text.slice(1)}`
        );
      }
    } else {
      setSkCodes([]);
      setSkText("");
      setSpText("");
    }
  }

  async function handleSubmit(submitNow: boolean) {
    if (isLocked) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        week_number: weekNumber,
        lesson_date: lessonDate,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        class_id: classId,
        class_name: currentClass?.name || initialRph?.class_name || "Kelas",
        level_num: currentClass?.level_num || initialRph?.level_num || 4,
        subject_code: subjectCode,
        subject_name: currentSubject?.name_bm || initialRph?.subject_name || subjectCode,
        timetable_entry_id: initialRph?.timetable_entry_id || null,
        bidang_tema: bidangTema,
        tajuk,
        sk_codes: skCodes,
        sp_codes: spCodes,
        sk_text: skText,
        sp_text: spText,
        objektif_pembelajaran: objektif,
        kriteria_kejayaan: kriteria,
        aktiviti_induksi: induksi,
        aktiviti_utama: utama,
        aktiviti_penutup: penutup,
        bbm,
        emk,
        kbat_ithink: kbat,
        pak21,
        pbd_kaedah: pbdKaedah,
        pbd_tp_target: pbdTp,
        is_cuti: isCuti,
        cuti_reason: cutiReason,
        total_murid: currentClass?.student_count || 30,
        cloned_from_id: mode === "clone" ? initialRph?.id : null,
        submitNow,
      };

      const isUpdate = mode === "edit" && initialRph?.id;
      const res = await fetch(isUpdate ? `/api/rph/${initialRph.id}` : "/api/rph", {
        method: isUpdate ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan RPH.");
      } else {
        onSaved();
      }
    } catch {
      setError("Ralat sambungan ke pelayan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-4xl rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[95vh] flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50/80 rounded-t-3xl sm:rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            {mode === "clone" ? (
              <Copy className="w-5 h-5 text-indigo-600" />
            ) : (
              <BookOpen className="w-5 h-5 text-blue-700" />
            )}
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {mode === "clone"
                  ? "Guna Semula RPH (Salin ke Tarikh / Kelas Baharu)"
                  : mode === "edit"
                  ? "Kemaskini e-RPH Berasaskan DSKP KPM"
                  : "Bina e-RPH Baharu (DSKP KPM)"}
              </h3>
              <p className="text-xs text-slate-500">
                Selaras Standard Kandungan (SK), Standard Pembelajaran (SP) &amp; PBD KPM
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-200 text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status / Lock / Revision Banners */}
        {isLocked && (
          <div className="px-4 sm:px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2 text-xs font-semibold text-emerald-800">
            <Lock className="w-4 h-4 shrink-0" />
            RPH ini telah disahkan oleh {initialRph?.reviewer_name || "Pentadbir"} dan dikunci (Baca Sahaja).
          </div>
        )}
        {mode === "edit" && initialRph?.status === "PERLU_PINDAAN" && initialRph?.reviewer_comment && (
          <div className="px-4 sm:px-6 py-2.5 bg-rose-50 border-b border-rose-200 flex items-start gap-2 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <div>
              <span className="font-bold">Catatan Penyemak ({initialRph.reviewer_name}): </span>
              {initialRph.reviewer_comment}
            </div>
          </div>
        )}

        {/* Mobile/Tablet Section Tabs */}
        <div className="flex border-b border-slate-200 px-3 sm:px-6 bg-white gap-1 overflow-x-auto">
          {[
            { id: "dskp", label: "1. Jadual & DSKP KPM" },
            { id: "aktiviti", label: "2. Objektif & Aktiviti PdPc" },
            { id: "elemen", label: "3. BBM, EMK, KBAT, PAK-21 & PBD" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as "dskp" | "aktiviti" | "elemen")}
              className={`px-3.5 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition cursor-pointer ${
                activeTab === tab.id
                  ? "border-blue-700 text-blue-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Form Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {activeTab === "dskp" && (
            <div className="space-y-5">
              {/* Schedule Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Minggu</label>
                  <select
                    disabled={isLocked}
                    value={weekNumber}
                    onChange={(e) => setWeekNumber(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                  >
                    {weeks.map((w) => (
                      <option key={w.id} value={w.week_number}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Tarikh</label>
                  <input
                    type="date"
                    disabled={isLocked}
                    value={lessonDate}
                    onChange={(e) => setLessonDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Hari</label>
                  <select
                    disabled={isLocked}
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    {[1, 2, 3, 4, 5].map((d) => (
                      <option key={d} value={d}>
                        {DAYS_BM[d]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Mula</label>
                    <input
                      type="time"
                      disabled={isLocked}
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Tamat</label>
                    <input
                      type="time"
                      disabled={isLocked}
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Kelas</label>
                  <select
                    disabled={isLocked}
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium bg-white"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.level_label} · {c.student_count} murid)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    disabled={isLocked}
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-medium bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.code}>
                        {s.name_bm} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Cuti / Program Sekolah Toggle */}
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={isCuti}
                  onChange={(e) => setIsCuti(e.target.checked)}
                  className="w-4 h-4 accent-blue-700"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Tandakan sebagai Cuti Umum / Cuti Rehat Khas (CRK) / Program Rasmi Sekolah
                </span>
              </label>

              {isCuti ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan Cuti / Program Sekolah
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={cutiReason}
                    onChange={(e) => setCutiReason(e.target.value)}
                    placeholder="cth: Hari Sukan Tahunan Sekolah / Cuti Peristiwa"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              ) : (
                <>
                  {/* Interactive KPM DSKP Picker */}
                  <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-blue-700" />
                        <span className="text-xs font-bold text-blue-950">
                          Pemilih Pantas DSKP KPM ({currentSubject?.name_bm} · {currentClass?.level_label})
                        </span>
                      </div>
                      <span className="text-[11px] text-blue-700 font-medium">
                        Klik Standard Pembelajaran (SP) untuk isi automatik
                      </span>
                    </div>

                    {dskpList.length === 0 ? (
                      <p className="text-xs text-slate-600 italic">
                        Tiada rekod DSKP bersepadu bagi gabungan subjek &amp; tahun/tingkatan ini. Anda boleh menaip terus di bawah atau tambah dalam menu Bank DSKP.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                        {dskpList.map((std) => {
                          const picked = spCodes.includes(std.sp_code);
                          return (
                            <button
                              key={std.id}
                              type="button"
                              disabled={isLocked}
                              onClick={() => applyDskpStandard(std)}
                              className={`text-left p-3 rounded-xl border transition flex items-start gap-2.5 cursor-pointer ${
                                picked
                                  ? "bg-blue-700 text-white border-blue-800 shadow-xs"
                                  : "bg-white hover:border-blue-400 border-slate-200 text-slate-800"
                              }`}
                            >
                              <div
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                                  picked
                                    ? "bg-emerald-400 border-emerald-300 text-slate-900"
                                    : "border-slate-300 bg-slate-50"
                                }`}
                              >
                                {picked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </div>
                              <div className="min-w-0 text-xs">
                                <p className={`font-bold ${picked ? "text-blue-100" : "text-blue-800"}`}>
                                  {std.bidang_tema} · {std.tajuk}
                                </p>
                                <p className="mt-0.5">
                                  <strong>SK {std.sk_code}:</strong> {std.sk_text}
                                </p>
                                <p className="mt-0.5">
                                  <strong>SP {std.sp_code}:</strong> {std.sp_text}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Manual / Auto-filled DSKP Text */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Bidang Pembelajaran / Tema
                      </label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={bidangTema}
                        onChange={(e) => setBidangTema(e.target.value)}
                        placeholder="cth: Sains Hayat / Nombor dan Operasi"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tajuk / Unit
                      </label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={tajuk}
                        onChange={(e) => setTajuk(e.target.value)}
                        placeholder="cth: 2.0 Manusia / Bab 1: Indeks"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Standard Kandungan (SK)
                      </label>
                      <textarea
                        rows={3}
                        disabled={isLocked}
                        value={skText}
                        onChange={(e) => setSkText(e.target.value)}
                        placeholder="cth: 2.1 Pernafasan manusia."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Standard Pembelajaran (SP)
                      </label>
                      <textarea
                        rows={3}
                        disabled={isLocked}
                        value={spText}
                        onChange={(e) => setSpText(e.target.value)}
                        placeholder="cth: 2.1.1 Mengenal pasti organ yang terlibat..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "aktiviti" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Objektif Pembelajaran (OP)
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={objektif}
                  onChange={(e) => setObjektif(e.target.value)}
                  placeholder="Pada akhir PdPc, murid dapat..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kriteria Kejayaan (KK)
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={kriteria}
                  onChange={(e) => setKriteria(e.target.value)}
                  placeholder="Murid berjaya sekiranya dapat..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aktiviti PdPc — Set Induksi (5 minit)
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={induksi}
                  onChange={(e) => setInduksi(e.target.value)}
                  placeholder="Rangsangan awal, soal jawab mencungkil pengetahuan sedia ada..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aktiviti PdPc — Perkembangan / Aktiviti Utama (45 minit)
                </label>
                <textarea
                  rows={4}
                  disabled={isLocked}
                  value={utama}
                  onChange={(e) => setUtama(e.target.value)}
                  placeholder="1. Penerangan konsep...&#10;2. Aktiviti berkumpulan PAK-21...&#10;3. Pembentangan &amp; pentaksiran..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aktiviti PdPc — Penutup (10 minit)
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={penutup}
                  onChange={(e) => setPenutup(e.target.value)}
                  placeholder="Rumusan pembelajaran, Exit Ticket, kerja rumah..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {activeTab === "elemen" && (
            <div className="space-y-5">
              {/* BBM */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  Bahan Bantu Mengajar (BBM / ABM)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {KPM_BBM_LIST.map((item) => {
                    const active = bbm.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleArrayItem(bbm, setBbm, item)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? "bg-blue-700 text-white border-blue-700"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* EMK */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  Elemen Merentas Kurikulum (EMK)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {KPM_EMK_LIST.map((item) => {
                    const active = emk.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleArrayItem(emk, setEmk, item)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? "bg-emerald-700 text-white border-emerald-700"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* KBAT / i-Think */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  KBAT &amp; Peta Pemikiran i-Think
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {KPM_KBAT_LIST.map((item) => {
                    const active = kbat.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleArrayItem(kbat, setKbat, item)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? "bg-indigo-700 text-white border-indigo-700"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PAK-21 */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  Aktiviti Pembelajaran Abad Ke-21 (PAK-21)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {KPM_PAK21_LIST.map((item) => {
                    const active = pak21.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleArrayItem(pak21, setPak21, item)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? "bg-purple-700 text-white border-purple-700"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PBD */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  Pentaksiran Bilik Darjah (PBD) &amp; Sasaran Tahap Penguasaan (TP1–TP6)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {KPM_PBD_METHODS.map((item) => {
                    const active = pbdKaedah.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleArrayItem(pbdKaedah, setPbdKaedah, item)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? "bg-amber-600 text-white border-amber-600"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-6 gap-2 pt-1">
                  {[1, 2, 3, 4, 5, 6].map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      disabled={isLocked}
                      onClick={() => setPbdTp(tp)}
                      className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        pbdTp === tp
                          ? "bg-blue-700 text-white border-blue-800"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-blue-50"
                      }`}
                    >
                      TP{tp}
                    </button>
                  ))}
                </div>

                {selectedTpDescriptors[pbdTp - 1] && (
                  <p className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200">
                    {selectedTpDescriptors[pbdTp - 1]}
                  </p>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 rounded-b-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <div className="flex gap-2">
            {activeTab !== "dskp" && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === "elemen" ? "aktiviti" : "dskp")}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                ← Sebelumnya
              </button>
            )}
            {activeTab !== "elemen" && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === "dskp" ? "aktiviti" : "elemen")}
                className="px-3 py-2 rounded-xl border border-blue-300 bg-blue-50 text-xs font-semibold text-blue-800 cursor-pointer"
              >
                Seterusnya →
              </button>
            )}
          </div>

          {!isLocked && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmit(false)}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Simpan Draf
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmit(true)}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {saving ? "Menghantar..." : "Simpan & Hantar"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
