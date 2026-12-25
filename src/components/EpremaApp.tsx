"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FilePlus2,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  Printer,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  UserCircle,
  X,
} from "lucide-react";
import {
  AcademicWeek,
  Lang,
  RphRecord,
  School,
  SchoolClass,
  Subject,
  TimeSlot,
  TimetableEntry,
  User,
} from "@/lib/types";
import { DAYS_BM, STATUS_META, t } from "@/lib/i18n";
import PortalLogin from "./PortalLogin";
import RphModal from "./RphModal";
import ReflectionModal from "./ReflectionModal";
import RphPrintModal from "./RphPrintModal";
import TimetableView from "./TimetableView";
import QcReviewView from "./QcReviewView";
import ComplianceStatsView from "./ComplianceStatsView";
import DskpRptView from "./DskpRptView";
import AdminSetupView from "./AdminSetupView";

type NavKey = "dashboard" | "timetable" | "rph" | "dskp" | "qc" | "stats" | "admin";

export default function EpremaApp() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [weeks, setWeeks] = useState<AcademicWeek[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [myRphs, setMyRphs] = useState<RphRecord[]>([]);

  const [lang, setLang] = useState<Lang>("bm");
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [selectedWeek, setSelectedWeek] = useState<number>(2);
  const [rphStatusFilter, setRphStatusFilter] = useState<string>("ALL");

  // Responsive drawer & modals
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [rphModalState, setRphModalState] = useState<{
    mode: "create" | "edit" | "clone";
    initial?: Partial<RphRecord>;
  } | null>(null);
  const [reflectionTarget, setReflectionTarget] = useState<RphRecord | null>(null);
  const [printTarget, setPrintTarget] = useState<RphRecord | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: "", jawatan: "", panitia: "", newPassword: "" });
  const [bannerMsg, setBannerMsg] = useState("");

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap");
      if (res.status === 401) {
        setAuthenticated(false);
        setAuthChecked(true);
        return;
      }
      const data = await res.json();
      setUser(data.user);
      setSchool(data.school);
      setWeeks(data.weeks || []);
      setTimeSlots(data.timeSlots || []);
      setClasses(data.classes || []);
      setSubjects(data.subjects || []);
      setUsers(data.users || []);
      setProfileForm({
        name: data.user.name,
        jawatan: data.user.jawatan,
        panitia: data.user.panitia,
        newPassword: "",
      });
      setAuthenticated(true);
      setAuthChecked(true);
    } catch {
      setAuthenticated(false);
      setAuthChecked(true);
    }
  }, []);

  const loadTeacherData = useCallback(async () => {
    if (!authenticated) return;
    const [ttRes, rphRes] = await Promise.all([
      fetch("/api/timetable").then((r) => r.json()),
      fetch(`/api/rph?scope=mine&week=ALL`).then((r) => r.json()),
    ]);
    setTimetable(ttRes.entries || []);
    setMyRphs(rphRes.records || []);
  }, [authenticated]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (authenticated) {
      loadTeacherData();
    }
  }, [authenticated, loadTeacherData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setUser(null);
    setSchool(null);
    setActiveNav("dashboard");
  }

  async function handleSubmitWeek() {
    const res = await fetch("/api/rph/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit_week", week_number: selectedWeek }),
    });
    const d = await res.json();
    if (res.ok) {
      setBannerMsg(
        d.count > 0
          ? `${d.count} rekod RPH Minggu ${selectedWeek} berjaya dihantar kepada Pengesah.`
          : `Tiada draf RPH baharu untuk dihantar pada Minggu ${selectedWeek}.`
      );
      loadTeacherData();
    }
  }

  async function handleSubmitSingle(id: string) {
    const res = await fetch(`/api/rph/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit" }),
    });
    if (res.ok) {
      setBannerMsg("RPH berjaya dihantar untuk pengesahan pentadbir.");
      loadTeacherData();
    }
  }

  async function handleDeleteRph(id: string) {
    const res = await fetch(`/api/rph/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBannerMsg("Draf RPH telah dipadam.");
      loadTeacherData();
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profileForm),
    });
    if (res.ok) {
      setProfileOpen(false);
      setBannerMsg("Profil peribadi berjaya dikemaskini.");
      loadBootstrap();
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm font-semibold">
        Memuatkan e-PreMA DSKP...
      </div>
    );
  }

  if (!authenticated || !user || !school) {
    return <PortalLogin onSuccess={loadBootstrap} />;
  }

  const isReviewer = user.role === "PENTADBIR" || user.role === "PENYELARAS";
  const isCoordinator = user.role === "PENYELARAS" || user.role === "PENTADBIR";

  const allNavItems: Array<{ key: NavKey; label: string; icon: React.ComponentType<{ className?: string }>; show: boolean }> = [
    { key: "dashboard", label: t(lang, "dashboard"), icon: LayoutDashboard, show: true },
    { key: "timetable", label: t(lang, "timetable"), icon: CalendarDays, show: true },
    { key: "rph", label: t(lang, "rph"), icon: BookOpen, show: true },
    { key: "dskp", label: t(lang, "dskpRpt"), icon: BookMarked, show: true },
    { key: "qc", label: t(lang, "qcReview"), icon: ShieldCheck, show: isReviewer },
    { key: "stats", label: t(lang, "stats"), icon: BarChart3, show: isReviewer },
    { key: "admin", label: t(lang, "adminSetup"), icon: Settings, show: isCoordinator },
  ];
  const navItems = allNavItems.filter((n) => n.show);

  const weekRphs = myRphs.filter((r) => r.week_number === selectedWeek);
  const filteredRphs = weekRphs.filter((r) =>
    rphStatusFilter === "ALL" ? true : r.status === rphStatusFilter
  );

  const draftCount = weekRphs.filter((r) => r.status === "DRAF" || r.status === "PERLU_PINDAAN").length;
  const submittedCount = weekRphs.filter((r) => r.status === "DIHANTAR").length;
  const verifiedCount = weekRphs.filter((r) => r.status === "DISAHKAN").length;
  const pendingRefleksi = myRphs.filter((r) => !r.refleksi_completed && !r.is_cuti);
  const revisionAlerts = myRphs.filter((r) => r.status === "PERLU_PINDAAN");

  const openCreateFromSlot = (slot: TimetableEntry, dateStr: string) => {
    setRphModalState({
      mode: "create",
      initial: {
        week_number: selectedWeek,
        lesson_date: dateStr,
        day_of_week: slot.day_of_week,
        start_time: slot.start_time || "07:30",
        end_time: slot.end_time || "08:30",
        class_id: slot.class_id,
        class_name: slot.class_name,
        level_num: slot.level_num,
        subject_code: slot.subject_code,
        subject_name: slot.subject_name,
        timetable_entry_id: slot.id,
        total_murid: slot.student_count || 30,
      },
    });
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* DESKTOP SIDEBAR (>= lg) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
              <BookOpenCheck className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold tracking-tight text-white">e-PreMA DSKP</h1>
              <p className="text-[10px] text-blue-300 font-semibold uppercase tracking-wider">
                {school.portal_type === "SK" ? t(lang, "portalSk") : t(lang, "portalSmk")}
              </p>
            </div>
          </div>
          <div className="mt-3 p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80">
            <p className="text-xs font-bold text-white truncate">{school.name}</p>
            <p className="text-[10px] text-slate-400">
              Kod: {school.code} · {school.ppd}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  setActiveNav(item.key);
                  setBannerMsg("");
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <button
            onClick={() => setProfileOpen(true)}
            className="w-full p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-left flex items-center gap-2.5 transition cursor-pointer"
          >
            <UserCircle className="w-8 h-8 text-blue-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 truncate">
                {user.role} · {user.jawatan}
              </p>
            </div>
          </button>

          <div className="flex gap-1.5">
            <button
              onClick={() => setLang(lang === "bm" ? "en" : "bm")}
              className="flex-1 py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === "bm" ? "BM / EN" : "EN / BM"}
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 py-2 px-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t(lang, "logout")}
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE / TABLET SLIDE-OUT DRAWER */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden bg-slate-900/60 backdrop-blur-xs flex">
          <div className="w-72 max-w-[85vw] bg-slate-900 text-white h-full flex flex-col p-4 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <p className="text-sm font-extrabold">e-PreMA DSKP</p>
                <p className="text-[11px] text-blue-300">{school.name} ({school.code})</p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-800 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      setActiveNav(item.key);
                      setDrawerOpen(false);
                      setBannerMsg("");
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold ${
                      active ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  setProfileOpen(true);
                }}
                className="w-full p-2.5 rounded-xl bg-slate-800 text-left text-xs"
              >
                <p className="font-bold">{user.name}</p>
                <p className="text-slate-400">{user.jawatan} ({user.role})</p>
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setLang(lang === "bm" ? "en" : "bm")}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-xs font-bold"
                >
                  {lang === "bm" ? "Tukar EN" : "Switch BM"}
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-xs font-bold"
                >
                  {t(lang, "logout")}
                </button>
              </div>
            </div>
          </div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 md:pb-6">
        {/* STICKY TOP BAR */}
        <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
              aria-label="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                  {navItems.find((n) => n.key === activeNav)?.label}
                </h2>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                  {school.portal_type} · {school.code}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {user.name} · {user.jawatan}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(Number(e.target.value))}
              className="px-2.5 sm:px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            >
              {weeks.map((w) => (
                <option key={w.id} value={w.week_number}>
                  {w.label}
                </option>
              ))}
            </select>

            <button
              onClick={() =>
                setRphModalState({
                  mode: "create",
                  initial: { week_number: selectedWeek },
                })
              }
              className="px-3 sm:px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t(lang, "newRph")}</span>
            </button>
          </div>
        </header>

        {/* CONTENT CONTAINER */}
        <main className="p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-4">
          {bannerMsg && (
            <div className="no-print p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between gap-2">
              <span>{bannerMsg}</span>
              <button onClick={() => setBannerMsg("")} className="p-1 text-emerald-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ==================== 1. DASHBOARD ==================== */}
          {activeNav === "dashboard" && (
            <div className="space-y-4">
              {/* Hero Welcome Card */}
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-blue-200">
                    {school.name} ({school.code}) · {school.portal_type === "SK" ? "KSSR Semakan" : "KSSM"} {school.academic_year}
                  </p>
                  <h1 className="text-xl sm:text-2xl font-extrabold">
                    Selamat Bertugas, {user.name}
                  </h1>
                  <p className="text-xs text-blue-100">
                    Pengesah (QS) Anda: <strong>{user.reviewer_name || "Pentadbir Sekolah"}</strong> · Minggu Aktif: <strong>Minggu {selectedWeek}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setRphModalState({ mode: "create", initial: { week_number: selectedWeek } })}
                    className="px-4 py-2.5 rounded-xl bg-white text-blue-900 hover:bg-blue-50 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FilePlus2 className="w-4 h-4" />
                    Bina RPH DSKP
                  </button>
                  {isReviewer && (
                    <button
                      onClick={() => setActiveNav("qc")}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Semak RPH Guru
                    </button>
                  )}
                </div>
              </div>

              {/* Revision Alert */}
              {revisionAlerts.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-rose-900">
                      <p className="font-bold">
                        {revisionAlerts.length} RPH Memerlukan Pindaan Pentadbir
                      </p>
                      <p className="mt-0.5 text-rose-700">
                        {revisionAlerts[0].subject_name} ({revisionAlerts[0].class_name}): &ldquo;{revisionAlerts[0].reviewer_comment}&rdquo;
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setRphModalState({ mode: "edit", initial: revisionAlerts[0] })}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Baiki Sekarang
                  </button>
                </div>
              )}

              {/* KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-500">RPH Minggu {selectedWeek}</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{weekRphs.length}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{draftCount} draf · {submittedCount} dihantar</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Telah Disahkan</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1">{verifiedCount}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Dikunci oleh Pentadbir QS</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Belum Isi Refleksi</p>
                  <p className="text-2xl font-extrabold text-amber-600 mt-1">{pendingRefleksi.length}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Lengkapkan selepas PdPc</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Slot Jadual Seminggu</p>
                  <p className="text-2xl font-extrabold text-blue-700 mt-1">{timetable.length}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Waktu mengajar aktif</p>
                </div>
              </div>

              {/* 2-Column Responsive Dashboard Panels */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Quick Timetable Preview */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-blue-700" />
                      Jadual PdPc Mingguan Anda
                    </h3>
                    <button
                      onClick={() => setActiveNav("timetable")}
                      className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      Lihat Penuh →
                    </button>
                  </div>

                  {timetable.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Belum ada slot jadual waktu didaftarkan.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {timetable.slice(0, 5).map((slot) => (
                        <div
                          key={slot.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {DAYS_BM[slot.day_of_week]} · {slot.start_time}–{slot.end_time}
                            </p>
                            <p className="text-xs text-blue-700 font-semibold truncate">
                              {slot.subject_name} ({slot.class_name})
                            </p>
                          </div>
                          <button
                            onClick={() => openCreateFromSlot(slot, weeks.find((w) => w.week_number === selectedWeek)?.start_date || "2026-01-19")}
                            className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                          >
                            + RPH
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Pending Reflections Quick Mobile Action Panel */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                      Refleksi / Impak Perlu Dilengkapkan
                    </h3>
                    <button
                      onClick={() => setActiveNav("rph")}
                      className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      Semua e-RPH →
                    </button>
                  </div>

                  {pendingRefleksi.length === 0 ? (
                    <div className="p-6 text-center rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                      Tahniah! Semua refleksi PdPc anda telah dilengkapkan.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {pendingRefleksi.slice(0, 5).map((r) => (
                        <div
                          key={r.id}
                          className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {r.subject_name} · {r.class_name}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              Minggu {r.week_number} · {r.lesson_date} ({r.start_time}–{r.end_time})
                            </p>
                          </div>
                          <button
                            onClick={() => setReflectionTarget(r)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                          >
                            Isi Impak
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. TIMETABLE ==================== */}
          {activeNav === "timetable" && (
            <TimetableView
              entries={timetable}
              timeSlots={timeSlots}
              classes={classes}
              subjects={subjects}
              selectedWeek={selectedWeek}
              weeks={weeks}
              rphRecords={myRphs}
              onReload={loadTeacherData}
              onCreateRphFromSlot={openCreateFromSlot}
              onOpenExistingRph={(rph) => setRphModalState({ mode: "edit", initial: rph })}
            />
          )}

          {/* ==================== 3. MY e-RPH ==================== */}
          {activeNav === "rph" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Rekod e-RPH Anda (Minggu {selectedWeek})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Bina RPH berasaskan DSKP KPM, guna semula (clone), isi refleksi, cetak PDF &amp; hantar mingguan ke pentadbir.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={rphStatusFilter}
                    onChange={(e) => setRphStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                  >
                    <option value="ALL">Semua Status ({weekRphs.length})</option>
                    <option value="DRAF">Draf</option>
                    <option value="DIHANTAR">Dihantar</option>
                    <option value="DISAHKAN">Disahkan</option>
                    <option value="PERLU_PINDAAN">Perlu Pindaan</option>
                  </select>
                  {draftCount > 0 && (
                    <button
                      onClick={handleSubmitWeek}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Hantar Minggu {selectedWeek} ({draftCount})
                    </button>
                  )}
                </div>
              </div>

              {filteredRphs.length === 0 ? (
                <div className="bg-white p-10 rounded-2xl border border-dashed border-slate-300 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-700">
                    Tiada rekod RPH bagi Minggu {selectedWeek}
                  </p>
                  <p className="text-xs text-slate-500">
                    Klik &ldquo;Bina RPH&rdquo; di atas atau pilih slot daripada Jadual Waktu anda.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredRphs.map((r) => {
                    const st = STATUS_META[r.status];
                    return (
                      <div
                        key={r.id}
                        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-bold text-slate-500">
                                {DAYS_BM[r.day_of_week]} · {r.lesson_date} · {r.start_time}–{r.end_time}
                              </span>
                              <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
                                {r.subject_name} — {r.class_name}
                              </h3>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 flex items-center gap-1 ${st.badge}`}
                            >
                              {r.is_locked ? <Lock className="w-3 h-3" /> : null}
                              {st.bm}
                            </span>
                          </div>

                          <div className="text-xs text-slate-600 space-y-1">
                            <p className="font-semibold text-blue-800">
                              {r.is_cuti
                                ? `Cuti / Program: ${r.cuti_reason}`
                                : `${r.bidang_tema || "DSKP"} · ${r.tajuk || "-"}`}
                            </p>
                            {!r.is_cuti && r.sp_codes.length > 0 && (
                              <p className="text-[11px] text-slate-500">
                                SK: {r.sk_codes.join(", ")} | SP: {r.sp_codes.join(", ")} | Sasaran PBD: TP{r.pbd_tp_target}
                              </p>
                            )}
                            {r.objektif_pembelajaran && (
                              <p className="line-clamp-2 text-slate-600">{r.objektif_pembelajaran}</p>
                            )}
                          </div>

                          {/* Reflection Status Pill */}
                          {!r.is_cuti && (
                            <div
                              className={`p-2 rounded-xl text-[11px] flex items-center justify-between ${
                                r.refleksi_completed
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                              }`}
                            >
                              <span className="font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {r.refleksi_completed
                                  ? `Refleksi: ${r.capai_objektif_count}/${r.hadir_count} capai objektif`
                                  : "Refleksi / Impak belum diisi"}
                              </span>
                              {!r.is_locked && (
                                <button
                                  onClick={() => setReflectionTarget(r)}
                                  className="underline font-bold cursor-pointer"
                                >
                                  {r.refleksi_completed ? "Kemaskini" : "Isi Sekarang"}
                                </button>
                              )}
                            </div>
                          )}

                          {r.reviewer_comment && (
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 flex items-start gap-1.5">
                              <MessageSquareText className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                              <span>
                                <strong>Ulasan {r.reviewer_name || "Pentadbir"}:</strong> {r.reviewer_comment}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Card Action Buttons (Touch Friendly) */}
                        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                          <button
                            onClick={() => setRphModalState({ mode: "edit", initial: r })}
                            className="flex-1 min-w-[78px] py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                          >
                            {r.is_locked ? "Lihat" : "Edit"}
                          </button>
                          <button
                            onClick={() =>
                              setRphModalState({
                                mode: "clone",
                                initial: { ...r, status: "DRAF", is_locked: 0 },
                              })
                            }
                            className="py-2 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            title="Guna Semula RPH"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Salin
                          </button>
                          <button
                            onClick={() => setPrintTarget(r)}
                            className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            title="Cetak / PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            PDF
                          </button>
                          {!r.is_locked && (r.status === "DRAF" || r.status === "PERLU_PINDAAN") && (
                            <>
                              <button
                                onClick={() => handleSubmitSingle(r.id)}
                                className="py-2 px-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                Hantar
                              </button>
                              <button
                                onClick={() => handleDeleteRph(r.id)}
                                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Padam Draf"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== 4. DSKP, RPT & SHARED RESOURCES ==================== */}
          {activeNav === "dskp" && <DskpRptView school={school} subjects={subjects} />}

          {/* ==================== 5. QC VERIFICATION (PENTADBIR) ==================== */}
          {activeNav === "qc" && isReviewer && (
            <QcReviewView
              weeks={weeks}
              users={users}
              school={school}
              selectedWeek={selectedWeek}
              onSelectWeek={setSelectedWeek}
              onPrintRph={(rph) => setPrintTarget(rph)}
            />
          )}

          {/* ==================== 6. COMPLIANCE STATS & AUDIT ==================== */}
          {activeNav === "stats" && isReviewer && (
            <ComplianceStatsView
              weeks={weeks}
              school={school}
              selectedWeek={selectedWeek}
              onSelectWeek={setSelectedWeek}
            />
          )}

          {/* ==================== 7. ADMIN SETUP (PENYELARAS) ==================== */}
          {activeNav === "admin" && isCoordinator && (
            <AdminSetupView
              school={school}
              classes={classes}
              timeSlots={timeSlots}
              weeks={weeks}
              users={users}
              onReload={loadBootstrap}
            />
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (< md) */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-2 pt-1.5 pb-safe shadow-lg">
        <div className="grid grid-cols-5 gap-1">
          {[
            { key: "dashboard" as NavKey, label: "Utama", icon: LayoutDashboard },
            { key: "timetable" as NavKey, label: "Jadual", icon: CalendarDays },
            { key: "rph" as NavKey, label: "e-RPH", icon: BookOpen },
            isReviewer
              ? { key: "qc" as NavKey, label: "Semak", icon: ShieldCheck }
              : { key: "dskp" as NavKey, label: "DSKP", icon: BookMarked },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  setActiveNav(item.key);
                  setBannerMsg("");
                }}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active ? "text-blue-700 bg-blue-50 font-bold" : "text-slate-500"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] mt-0.5">{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex flex-col items-center justify-center py-1.5 rounded-xl text-slate-500"
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">Menu</span>
          </button>
        </div>
      </nav>

      {/* MODALS */}
      {rphModalState && (
        <RphModal
          mode={rphModalState.mode}
          initialRph={rphModalState.initial}
          weeks={weeks}
          classes={classes}
          subjects={subjects}
          defaultWeek={selectedWeek}
          onClose={() => setRphModalState(null)}
          onSaved={() => {
            setRphModalState(null);
            setBannerMsg("Rekod e-RPH berjaya disimpan.");
            loadTeacherData();
          }}
        />
      )}

      {reflectionTarget && (
        <ReflectionModal
          rph={reflectionTarget}
          onClose={() => setReflectionTarget(null)}
          onSaved={() => {
            setReflectionTarget(null);
            setBannerMsg("Refleksi / Impak PdPc berjaya dikemaskini.");
            loadTeacherData();
          }}
        />
      )}

      {printTarget && (
        <RphPrintModal rph={printTarget} school={school} onClose={() => setPrintTarget(null)} />
      )}

      {/* PERSONAL PROFILE MODAL */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Kemaskini Profil Peribadi</h3>
              <button onClick={() => setProfileOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Penuh</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Jawatan</label>
                <input
                  type="text"
                  value={profileForm.jawatan}
                  onChange={(e) => setProfileForm({ ...profileForm, jawatan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Panitia / Bidang</label>
                <input
                  type="text"
                  value={profileForm.panitia}
                  onChange={(e) => setProfileForm({ ...profileForm, panitia: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tukar Kata Laluan Baharu (Pilihan)
                </label>
                <input
                  type="password"
                  placeholder="Biarkan kosong jika tidak berubah"
                  value={profileForm.newPassword}
                  onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold cursor-pointer"
              >
                Simpan Profil
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
