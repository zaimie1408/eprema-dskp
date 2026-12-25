"use client";

import React, { useState } from "react";
import { Building2, Calendar, Clock, Plus, Settings, Users } from "lucide-react";
import { AcademicWeek, School, SchoolClass, TimeSlot, User } from "@/lib/types";

export default function AdminSetupView({
  school,
  classes,
  timeSlots,
  weeks,
  users,
  onReload,
}: {
  school: School;
  classes: SchoolClass[];
  timeSlots: TimeSlot[];
  weeks: AcademicWeek[];
  users: User[];
  onReload: () => void;
}) {
  const [tab, setTab] = useState<"users" | "classes" | "slots" | "weeks" | "school">("users");
  const [msg, setMsg] = useState("");

  // Forms
  const [schoolForm, setSchoolForm] = useState({ ...school });
  const [classForm, setClassForm] = useState({
    name: "",
    level_num: school.portal_type === "SK" ? 4 : 3,
    student_count: 30,
  });
  const [slotForm, setSlotForm] = useState({
    label: `Masa ${timeSlots.length + 1}`,
    start_time: "13:00",
    end_time: "13:30",
    session: "PAGI",
    is_break: false,
  });
  const [weekForm, setWeekForm] = useState({
    week_number: weeks.length + 1,
    label: `Minggu ${weeks.length + 1}`,
    start_date: "2026-02-23",
    end_date: "2026-02-27",
    submission_deadline: "2026-02-27",
    is_holiday: false,
    holiday_name: "",
  });
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    ic_no: "",
    role: "GURU",
    jawatan: "Guru Akademik Biasa",
    panitia: "Bahasa Melayu",
    reviewer_id: users.find((u) => u.role === "PENTADBIR")?.id || "",
    password: "kpm2026",
  });

  const reviewers = users.filter((u) => u.role === "PENTADBIR" || u.role === "PENYELARAS");

  async function postAdmin(payload: Record<string, unknown>, successText: string) {
    setMsg("");
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setMsg(successText);
      onReload();
    } else {
      const d = await res.json();
      setMsg(d.error || "Operasi gagal.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-purple-700" />
            Selenggaraan Sekolah (Modul Penyelaras e-PreMA)
          </h2>
          <p className="text-xs text-slate-500">
            Urus guru, tetapan pengesah (QS), senarai kelas, penetapan masa, takwim minggu dan profil sekolah.
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: "users", label: "Pengguna & Pengesah", icon: Users },
            { id: "classes", label: "Selenggara Kelas", icon: Building2 },
            { id: "slots", label: "Penetapan Masa", icon: Clock },
            { id: "weeks", label: "Takwim Minggu", icon: Calendar },
            { id: "school", label: "Profil Sekolah", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id as typeof tab);
                  setMsg("");
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? "bg-purple-700 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {msg && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {msg}
          </div>
        )}
      </div>

      {/* USERS & REVIEWER MAPPING */}
      {tab === "users" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              postAdmin({ action: "add_user", ...userForm }, "Pengguna baharu berjaya didaftarkan.");
              setUserForm({ ...userForm, name: "", email: "", ic_no: "" });
            }}
            className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase text-slate-700">Daftar Pengguna Baharu (Guru / Pentadbir)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                placeholder="Nama Penuh Guru"
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="text"
                required
                placeholder="No. KP (cth: 900101-10-5544)"
                value={userForm.ic_no}
                onChange={(e) => setUserForm({ ...userForm, ic_no: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="email"
                required
                placeholder="Emel Sekolah"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                <option value="GURU">GURU</option>
                <option value="PENTADBIR">PENTADBIR / PENGESAH (QS)</option>
                <option value="PENYELARAS">PENYELARAS SISTEM</option>
              </select>
              <input
                type="text"
                placeholder="Jawatan (cth: Guru Akademik)"
                value={userForm.jawatan}
                onChange={(e) => setUserForm({ ...userForm, jawatan: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <select
                value={userForm.reviewer_id}
                onChange={(e) => setUserForm({ ...userForm, reviewer_id: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                <option value="">— Pilih Pengesah (QS) —</option>
                {reviewers.map((r) => (
                  <option key={r.id} value={r.id}>
                    Pengesah: {r.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Daftar Akaun (Kata laluan lalai: kpm2026)
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3 font-bold">Nama &amp; Jawatan</th>
                  <th className="p-3 font-bold">No. KP / Emel</th>
                  <th className="p-3 font-bold">Peranan</th>
                  <th className="p-3 font-bold">Tetapan Pengesah (QS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3">
                      <p className="font-bold text-slate-900">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.jawatan}</p>
                    </td>
                    <td className="p-3 text-slate-600">
                      <div>{u.ic_no}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-bold text-[10px]">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3">
                      <select
                        value={u.reviewer_id || ""}
                        onChange={(e) =>
                          postAdmin(
                            { action: "assign_reviewer", user_id: u.id, reviewer_id: e.target.value || null },
                            `Pengesah bagi ${u.name} telah dikemaskini.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        <option value="">Tiada</option>
                        {reviewers.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLASSES */}
      {tab === "classes" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              postAdmin({ action: "add_class", ...classForm }, "Kelas baharu berjaya ditambah.");
              setClassForm({ ...classForm, name: "" });
            }}
            className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-2.5 items-end"
          >
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Nama Kelas</label>
              <input
                type="text"
                required
                placeholder="cth: 6 Dinamik / 5 Sains 2"
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div className="w-28">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {school.portal_type === "SK" ? "Tahun" : "Tingkatan"}
              </label>
              <input
                type="number"
                min={1}
                max={6}
                value={classForm.level_num}
                onChange={(e) => setClassForm({ ...classForm, level_num: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div className="w-28">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Bil. Murid</label>
              <input
                type="number"
                min={1}
                max={60}
                value={classForm.student_count}
                onChange={(e) => setClassForm({ ...classForm, student_count: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold cursor-pointer">
              + Tambah Kelas
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {classes.map((c) => (
              <div key={c.id} className="bg-white p-4 rounded-2xl border border-slate-200">
                <p className="text-sm font-bold text-slate-900">{c.name}</p>
                <p className="text-xs text-blue-700 font-semibold">{c.level_label}</p>
                <p className="text-xs text-slate-500 mt-1">{c.student_count} orang murid</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TIME SLOTS */}
      {tab === "slots" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              postAdmin({ action: "add_slot", ...slotForm }, "Slot masa berjaya ditambah.");
            }}
            className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Label Masa</label>
              <input
                type="text"
                required
                value={slotForm.label}
                onChange={(e) => setSlotForm({ ...slotForm, label: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Mula</label>
              <input
                type="time"
                value={slotForm.start_time}
                onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Tamat</label>
              <input
                type="time"
                value={slotForm.end_time}
                onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold cursor-pointer">
              + Tambah Masa
            </button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {timeSlots.map((s) => (
              <div
                key={s.id}
                className={`p-3 rounded-xl border text-xs ${
                  s.is_break ? "bg-amber-50 border-amber-200" : "bg-white border-slate-200"
                }`}
              >
                <p className="font-bold text-slate-900">{s.label}</p>
                <p className="text-slate-600 font-mono mt-0.5">
                  {s.start_time} – {s.end_time}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WEEKS */}
      {tab === "weeks" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              postAdmin({ action: "add_week", ...weekForm }, "Minggu persekolahan berjaya ditambah.");
              setWeekForm({
                ...weekForm,
                week_number: weekForm.week_number + 1,
                label: `Minggu ${weekForm.week_number + 1}`,
              });
            }}
            className="bg-white p-4 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Bil. Minggu</label>
              <input
                type="number"
                value={weekForm.week_number}
                onChange={(e) => setWeekForm({ ...weekForm, week_number: Number(e.target.value), label: `Minggu ${e.target.value}` })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Tarikh Mula</label>
              <input
                type="date"
                value={weekForm.start_date}
                onChange={(e) => setWeekForm({ ...weekForm, start_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Tarikh Tamat</label>
              <input
                type="date"
                value={weekForm.end_date}
                onChange={(e) => setWeekForm({ ...weekForm, end_date: e.target.value, submission_deadline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Label</label>
              <input
                type="text"
                value={weekForm.label}
                onChange={(e) => setWeekForm({ ...weekForm, label: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold cursor-pointer">
              + Tambah Minggu
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {weeks.map((w) => (
              <div
                key={w.id}
                className={`p-3.5 rounded-2xl border text-xs ${
                  w.is_holiday ? "bg-amber-50 border-amber-200" : "bg-white border-slate-200"
                }`}
              >
                <p className="font-bold text-slate-900">{w.label}</p>
                <p className="text-slate-600 mt-0.5">
                  {w.start_date} hingga {w.end_date}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Tarikh Tutup Hantar: <strong>{w.submission_deadline}</strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SCHOOL PROFILE */}
      {tab === "school" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            postAdmin({ action: "update_school", ...schoolForm }, "Maklumat sekolah berjaya dikemaskini.");
          }}
          className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3 max-w-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Sekolah</label>
              <input
                type="text"
                value={schoolForm.name}
                onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kod Sekolah KPM</label>
              <input
                type="text"
                value={schoolForm.code}
                onChange={(e) => setSchoolForm({ ...schoolForm, code: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">PPD</label>
              <input
                type="text"
                value={schoolForm.ppd}
                onChange={(e) => setSchoolForm({ ...schoolForm, ppd: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Negeri</label>
              <input
                type="text"
                value={schoolForm.state}
                onChange={(e) => setSchoolForm({ ...schoolForm, state: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Sekolah</label>
            <input
              type="text"
              value={schoolForm.address}
              onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-purple-700 text-white text-xs font-bold cursor-pointer">
            Simpan Profil Sekolah
          </button>
        </form>
      )}
    </div>
  );
}
