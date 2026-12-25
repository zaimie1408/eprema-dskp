"use client";

import React, { useState } from "react";
import { CalendarPlus, Clock, MapPin, Plus, Trash2, BookOpen } from "lucide-react";
import {
  AcademicWeek,
  RphRecord,
  SchoolClass,
  Subject,
  TimeSlot,
  TimetableEntry,
} from "@/lib/types";
import { DAYS_BM } from "@/lib/i18n";

export default function TimetableView({
  entries,
  timeSlots,
  classes,
  subjects,
  selectedWeek,
  weeks,
  rphRecords,
  onReload,
  onCreateRphFromSlot,
  onOpenExistingRph,
}: {
  entries: TimetableEntry[];
  timeSlots: TimeSlot[];
  classes: SchoolClass[];
  subjects: Subject[];
  selectedWeek: number;
  weeks: AcademicWeek[];
  rphRecords: RphRecord[];
  onReload: () => void;
  onCreateRphFromSlot: (slot: TimetableEntry, dateStr: string) => void;
  onOpenExistingRph: (rph: RphRecord) => void;
}) {
  const [mobileDay, setMobileDay] = useState(1);
  const [showAdd, setShowAdd] = useState(false);

  const nonBreakSlots = timeSlots.filter((s) => !s.is_break);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startSlotId, setStartSlotId] = useState(nonBreakSlots[0]?.id || "");
  const [endSlotId, setEndSlotId] = useState(nonBreakSlots[1]?.id || nonBreakSlots[0]?.id || "");
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [subjectCode, setSubjectCode] = useState(subjects[0]?.code || "BM");
  const [room, setRoom] = useState("Bilik Darjah");
  const [saving, setSaving] = useState(false);

  const weekObj = weeks.find((w) => w.week_number === selectedWeek);

  function computeDateForDay(dayIdx: number): string {
    if (!weekObj) return "2026-01-19";
    const base = new Date(`${weekObj.start_date}T00:00:00`);
    base.setDate(base.getDate() + (dayIdx - 1));
    return base.toISOString().slice(0, 10);
  }

  function findMatchingRph(entry: TimetableEntry) {
    return rphRecords.find(
      (r) =>
        r.week_number === selectedWeek &&
        (r.timetable_entry_id === entry.id ||
          (r.day_of_week === entry.day_of_week &&
            r.class_id === entry.class_id &&
            r.subject_code === entry.subject_code))
    );
  }

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch("/api/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          day_of_week: dayOfWeek,
          time_slot_id: startSlotId,
          end_slot_id: endSlotId,
          class_id: classId,
          subject_code: subjectCode,
          room,
        }),
      });
      setShowAdd(false);
      onReload();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/timetable?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    onReload();
  }

  const renderSlotCard = (entry: TimetableEntry) => {
    const matchedRph = findMatchingRph(entry);
    const dateStr = computeDateForDay(entry.day_of_week);
    return (
      <div
        key={entry.id}
        className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-blue-400 transition flex flex-col justify-between gap-2.5"
        style={{ borderLeftWidth: 4, borderLeftColor: entry.subject_color || "#2563eb" }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
              <Clock className="w-3.5 h-3.5" />
              {entry.start_time} – {entry.end_time}
            </span>
            <h4 className="text-sm font-bold text-slate-900 mt-0.5">
              {entry.subject_name || entry.subject_code}
            </h4>
            <p className="text-xs font-semibold text-blue-700">
              {entry.class_name} · {entry.level_label}
            </p>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3" /> {entry.room}
            </p>
          </div>
          <button
            onClick={() => handleDelete(entry.id)}
            title="Padam slot jadual"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          {matchedRph ? (
            <button
              onClick={() => onOpenExistingRph(matchedRph)}
              className="w-full py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Buka RPH ({matchedRph.status})
            </button>
          ) : (
            <button
              onClick={() => onCreateRphFromSlot(entry, dateStr)}
              className="w-full py-2 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Bina RPH M{selectedWeek}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Jadual Waktu PdPc Individu (e-PreMA)
          </h2>
          <p className="text-xs text-slate-500">
            Dipautkan ke Minggu {selectedWeek} ({weekObj?.start_date} – {weekObj?.end_date}). Klik mana-mana waktu untuk menjana RPH secara automatik.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Slot Jadual
        </button>
      </div>

      {/* Add Timetable Slot Form */}
      {showAdd && (
        <form
          onSubmit={handleAddEntry}
          className="p-4 sm:p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3"
        >
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900">
            Daftar Waktu Mengajar Baharu
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Hari</label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                {[1, 2, 3, 4, 5].map((d) => (
                  <option key={d} value={d}>
                    {DAYS_BM[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Masa Mula</label>
              <select
                value={startSlotId}
                onChange={(e) => setStartSlotId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                {nonBreakSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.start_time})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Masa Tamat</label>
              <select
                value={endSlotId}
                onChange={(e) => setEndSlotId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                {nonBreakSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.end_time})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Kelas</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.level_label})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Subjek</label>
              <select
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.name_bm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bilik / Makmal</label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Simpan ke Jadual"}
            </button>
          </div>
        </form>
      )}

      {/* Mobile Day Selector Tabs (< md) */}
      <div className="md:hidden">
        <div className="grid grid-cols-5 gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 mb-3">
          {[1, 2, 3, 4, 5].map((d) => {
            const count = entries.filter((e) => e.day_of_week === d).length;
            return (
              <button
                key={d}
                onClick={() => setMobileDay(d)}
                className={`py-2 px-1 rounded-xl text-center transition cursor-pointer ${
                  mobileDay === d
                    ? "bg-blue-700 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <div className="text-[11px] font-bold">{DAYS_BM[d].slice(0, 3)}</div>
                <div
                  className={`text-[10px] ${
                    mobileDay === d ? "text-blue-200" : "text-slate-400"
                  }`}
                >
                  {count} kelas
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          {entries.filter((e) => e.day_of_week === mobileDay).length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white border border-dashed border-slate-300 text-xs text-slate-500">
              Tiada waktu PdPc dijadualkan pada hari {DAYS_BM[mobileDay]}.
            </div>
          ) : (
            entries
              .filter((e) => e.day_of_week === mobileDay)
              .map(renderSlotCard)
          )}
        </div>
      </div>

      {/* Tablet & Desktop 5-Column Weekly Matrix (>= md) */}
      <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-5 gap-3">
        {[1, 2, 3, 4, 5].map((d) => {
          const dayItems = entries.filter((e) => e.day_of_week === d);
          return (
            <div key={d} className="bg-slate-100/70 rounded-2xl p-3 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    {DAYS_BM[d]}
                  </h3>
                  <p className="text-[10px] text-slate-500">{computeDateForDay(d)}</p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                  {dayItems.length}
                </span>
              </div>
              {dayItems.length === 0 ? (
                <div className="p-5 text-center rounded-xl bg-white/60 border border-dashed border-slate-300 text-[11px] text-slate-400">
                  Tiada kelas
                </div>
              ) : (
                dayItems.map(renderSlotCard)
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
