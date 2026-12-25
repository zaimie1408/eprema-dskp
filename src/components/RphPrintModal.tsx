"use client";

import React from "react";
import { Printer, X, ShieldCheck } from "lucide-react";
import { RphRecord, School } from "@/lib/types";
import { DAYS_BM } from "@/lib/i18n";

export default function RphPrintModal({
  rph,
  school,
  onClose,
}: {
  rph: RphRecord;
  school: School;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
      <div className="print-only-sheet bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50 rounded-t-2xl">
          <h3 className="text-sm font-bold text-slate-900">
            Pratonton Cetakan Rasmi RPH (Format KPM / e-PreMA)
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto space-y-5 text-slate-900">
          {/* Official Header */}
          <div className="text-center border-b-2 border-slate-900 pb-3">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-600">
              Kementerian Pendidikan Malaysia · {school.ppd}
            </p>
            <h1 className="text-lg font-extrabold uppercase mt-0.5">
              {school.name} ({school.code})
            </h1>
            <p className="text-xs font-semibold mt-1">
              RANCANGAN PENGAJARAN HARIAN (e-RPH) · {school.portal_type === "SK" ? "KSSR SEMAKAN" : "KSSM"} {school.academic_year}
            </p>
          </div>

          {/* Metadata Table */}
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2 w-1/4">Nama Guru</td>
                <td className="border border-slate-400 p-2 w-1/4">{rph.teacher_name}</td>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2 w-1/4">Minggu / Hari</td>
                <td className="border border-slate-400 p-2 w-1/4">
                  Minggu {rph.week_number} / {DAYS_BM[rph.day_of_week] || "-"}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2">Mata Pelajaran</td>
                <td className="border border-slate-400 p-2 font-semibold">{rph.subject_name}</td>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2">Tarikh / Masa</td>
                <td className="border border-slate-400 p-2">
                  {rph.lesson_date} · {rph.start_time} – {rph.end_time}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2">Kelas</td>
                <td className="border border-slate-400 p-2 font-semibold">{rph.class_name}</td>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2">Kehadiran</td>
                <td className="border border-slate-400 p-2">
                  {rph.refleksi_completed ? `${rph.hadir_count} / ${rph.total_murid} murid` : `— / ${rph.total_murid} murid`}
                </td>
              </tr>
            </tbody>
          </table>

          {/* DSKP Content Table */}
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <tbody>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 w-1/4 align-top">
                  Bidang / Tema &amp; Tajuk
                </td>
                <td className="border border-slate-400 p-2.5">
                  <div className="font-bold">{rph.bidang_tema || "-"}</div>
                  <div>{rph.tajuk || "-"}</div>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 align-top">
                  Standard Kandungan (SK)
                </td>
                <td className="border border-slate-400 p-2.5 whitespace-pre-line">
                  {rph.sk_text || rph.sk_codes.join(", ") || "-"}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 align-top">
                  Standard Pembelajaran (SP)
                </td>
                <td className="border border-slate-400 p-2.5 whitespace-pre-line">
                  {rph.sp_text || rph.sp_codes.join(", ") || "-"}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 align-top">
                  Objektif Pembelajaran
                </td>
                <td className="border border-slate-400 p-2.5 whitespace-pre-line">
                  {rph.objektif_pembelajaran || "-"}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 align-top">
                  Kriteria Kejayaan
                </td>
                <td className="border border-slate-400 p-2.5 whitespace-pre-line">
                  {rph.kriteria_kejayaan || "-"}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 align-top">
                  Aktiviti PdPc
                </td>
                <td className="border border-slate-400 p-2.5 space-y-2">
                  <div>
                    <span className="font-bold underline">Set Induksi:</span>
                    <p className="whitespace-pre-line mt-0.5">{rph.aktiviti_induksi || "-"}</p>
                  </div>
                  <div>
                    <span className="font-bold underline">Aktiviti Utama / Perkembangan:</span>
                    <p className="whitespace-pre-line mt-0.5">{rph.aktiviti_utama || "-"}</p>
                  </div>
                  <div>
                    <span className="font-bold underline">Penutup:</span>
                    <p className="whitespace-pre-line mt-0.5">{rph.aktiviti_penutup || "-"}</p>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 align-top">
                  BBM / EMK / KBAT / PAK-21
                </td>
                <td className="border border-slate-400 p-2.5 space-y-1">
                  <div><strong>BBM:</strong> {rph.bbm.join(", ") || "-"}</div>
                  <div><strong>EMK:</strong> {rph.emk.join(", ") || "-"}</div>
                  <div><strong>KBAT / i-Think:</strong> {rph.kbat_ithink.join(", ") || "-"}</div>
                  <div><strong>PAK-21:</strong> {rph.pak21.join(", ") || "-"}</div>
                  <div>
                    <strong>Pentaksiran Bilik Darjah (PBD):</strong> {rph.pbd_kaedah.join(", ") || "-"} (Sasaran: TP{rph.pbd_tp_target})
                  </div>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-400 bg-slate-100 font-bold p-2.5 align-top">
                  Impak / Refleksi
                </td>
                <td className="border border-slate-400 p-2.5 space-y-1">
                  {rph.pdpc_ditangguh ? (
                    <p className="font-semibold">PdPc Ditangguhkan: {rph.ditangguh_sebab}</p>
                  ) : rph.refleksi_completed ? (
                    <>
                      <p>
                        <strong>Pencapaian:</strong> {rph.capai_objektif_count}/{rph.hadir_count} murid mencapai objektif pembelajaran ({rph.belum_capai_count} murid memerlukan bimbingan/pemulihan).
                      </p>
                      {rph.refleksi_catatan && <p>{rph.refleksi_catatan}</p>}
                      {rph.tindakan_susulan && (
                        <p><strong>Tindakan Susulan:</strong> {rph.tindakan_susulan}</p>
                      )}
                    </>
                  ) : (
                    <p className="italic text-slate-500">Belum dilengkapkan.</p>
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Official Verification / Digital Sign-off Block */}
          <div className="border border-slate-400 p-3.5 rounded-lg bg-slate-50 flex flex-col sm:flex-row justify-between gap-4 text-xs">
            <div>
              <p className="font-bold uppercase text-slate-700">Status Pengesahan Pentadbir (e-PreMA QS)</p>
              <p className="mt-1 font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                {rph.status === "DISAHKAN" ? "DISAHKAN SECARA DIGITAL" : rph.status}
              </p>
              {rph.reviewer_comment && (
                <p className="mt-1 text-slate-700">
                  <strong>Ulasan Penyemak:</strong> {rph.reviewer_comment}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-slate-500">Disemak &amp; Disahkan Oleh:</p>
              <p className="font-bold mt-1">{rph.reviewer_name || "Pentadbir Sekolah"}</p>
              <p className="text-[11px] text-slate-500">
                {rph.reviewed_at ? `Tarikh: ${rph.reviewed_at}` : "Menunggu pengesahan"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
