import { Lang } from "./types";

export const KPM_EMK_LIST = [
  "Bahasa",
  "Kelestarian Alam Sekitar",
  "Nilai Murni",
  "Sains dan Teknologi",
  "Patriotisme",
  "Kreativiti dan Inovasi",
  "Keusahawanan",
  "Teknologi Maklumat dan Komunikasi (TMK)",
  "Kelestarian Global",
  "Pendidikan Kewangan",
];

export const KPM_KBAT_LIST = [
  "Mengaplikasi",
  "Menganalisis",
  "Menilai",
  "Mencipta",
  "Peta Bulatan (Circle Map)",
  "Peta Buih (Bubble Map)",
  "Peta Buih Berganda (Double Bubble)",
  "Peta Pokok (Tree Map)",
  "Peta Dakap (Brace Map)",
  "Peta Alir (Flow Map)",
  "Peta Pelbagai Alir (Multi-Flow)",
  "Peta Titi (Bridge Map)",
];

export const KPM_PAK21_LIST = [
  "Think-Pair-Share",
  "Gallery Walk",
  "Round Table",
  "Hot Seat",
  "Role Play / Main Peranan",
  "3 Stray, 1 Stay",
  "Parking Lot",
  "Pembentangan Kumpulan",
  "Fan-N-Pick",
  "KWL Chart",
  "Exit Ticket",
  "Pembelajaran Berasaskan Projek (PBL)",
];

export const KPM_PBD_METHODS = [
  "Pemerhatian",
  "Lisan / Soal Jawab",
  "Penulisan / Lembaran Kerja",
  "Kuiz / Ujian Ringkas",
  "Projek / Pembentangan",
  "Senarai Semak / Rubrik",
];

export const KPM_BBM_LIST = [
  "Buku Teks KPM",
  "Buku Aktiviti",
  "Lembaran Kerja",
  "Slaid Pembentangan / LCD",
  "Video / Audio Digital (DELIMa)",
  "Kad Imbas / Kad Perkataan",
  "Papan Putih Mini",
  "Radas Makmal / Bahan Maujud",
  "Komputer / Tablet",
  "Peta / Carta",
];

export const DAYS_BM = ["", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat"];
export const DAYS_EN = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const STATUS_META = {
  DRAF: {
    bm: "Draf",
    en: "Draft",
    badge: "bg-slate-100 text-slate-700 border-slate-300",
  },
  DIHANTAR: {
    bm: "Dihantar (Menunggu Semakan)",
    en: "Submitted (Pending Review)",
    badge: "bg-amber-50 text-amber-800 border-amber-300",
  },
  DISAHKAN: {
    bm: "Disahkan (Dikunci)",
    en: "Verified (Locked)",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-300",
  },
  PERLU_PINDAAN: {
    bm: "Perlu Pindaan",
    en: "Revision Needed",
    badge: "bg-rose-50 text-rose-800 border-rose-300",
  },
} as const;

export const dict: Record<Lang, Record<string, string>> = {
  bm: {
    appTitle: "e-PreMA DSKP",
    appSubtitle: "Sistem Perancangan Rekod Mengajar KPM",
    dashboard: "Utama",
    timetable: "Jadual Waktu",
    rph: "e-RPH",
    dskpRpt: "Bank DSKP & RPT",
    resources: "Perkongsian Bahan",
    qcReview: "Pengesahan RPH (QS)",
    stats: "Statistik & Laporan",
    adminSetup: "Selenggaraan Sekolah",
    logout: "Log Keluar",
    portalSk: "Portal SK (KSSR Semakan)",
    portalSmk: "Portal SMK (KSSM)",
    week: "Minggu",
    todayClasses: "PdPc Hari Ini",
    newRph: "Bina RPH",
    cloneRph: "Guna Semula",
    submitWeek: "Hantar RPH Minggu Ini",
    verify: "Sahkan RPH",
    requestRevision: "Minta Pindaan",
    unverify: "Batal Pengesahan",
    printRph: "Cetak / PDF RPH",
    reflection: "Refleksi / Impak",
    saveDraft: "Simpan Draf",
    submitForReview: "Hantar untuk Pengesahan",
    lockedBanner: "RPH ini telah disahkan oleh pentadbir dan dikunci daripada sebarang pindaan.",
    roleGuru: "Guru",
    rolePentadbir: "Pentadbir / Pengesah (QS)",
    rolePenyelaras: "Penyelaras Sistem",
  },
  en: {
    appTitle: "e-PreMA DSKP",
    appSubtitle: "KPM Digital Teaching Record System",
    dashboard: "Dashboard",
    timetable: "Timetable",
    rph: "e-RPH Plans",
    dskpRpt: "DSKP & RPT Bank",
    resources: "Shared Materials",
    qcReview: "RPH Verification (QS)",
    stats: "Compliance & Audit",
    adminSetup: "School Maintenance",
    logout: "Sign Out",
    portalSk: "Primary Portal (SK · KSSR)",
    portalSmk: "Secondary Portal (SMK · KSSM)",
    week: "Week",
    todayClasses: "Today's Lessons",
    newRph: "Create RPH",
    cloneRph: "Reuse / Clone",
    submitWeek: "Submit Weekly RPH",
    verify: "Verify & Lock",
    requestRevision: "Request Revision",
    unverify: "Cancel Verification",
    printRph: "Print / PDF RPH",
    reflection: "Reflection / Impact",
    saveDraft: "Save Draft",
    submitForReview: "Submit for Verification",
    lockedBanner: "This RPH has been verified by school administration and is locked from edits.",
    roleGuru: "Teacher",
    rolePentadbir: "Administrator / Reviewer (QS)",
    rolePenyelaras: "System Coordinator",
  },
};

export function t(lang: Lang, key: string): string {
  return dict[lang]?.[key] ?? dict.bm[key] ?? key;
}
