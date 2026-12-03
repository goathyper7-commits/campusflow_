export const WIB_TIMEZONE = "Asia/Jakarta";
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export const HARI_INDONESIA = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

export const BULAN_INDONESIA = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/**
 * Mengonversi Date UTC ke komponen waktu WIB (UTC+7) secara deterministik
 * tanpa bergantung pada locale OS server.
 */
export function getWibParts(date: Date = new Date()) {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  const year = wib.getUTCFullYear();
  const month = wib.getUTCMonth(); // 0-11
  const day = wib.getUTCDate();
  const dayOfWeek = wib.getUTCDay(); // 0=Minggu .. 6=Sabtu
  const hour = wib.getUTCHours();
  const minute = wib.getUTCMinutes();
  const second = wib.getUTCSeconds();

  const pad = (n: number) => String(n).padStart(2, "0");
  const dateKey = `${year}-${pad(month + 1)}-${pad(day)}`;
  const timeStr = `${pad(hour)}:${pad(minute)}`;
  const datetimeLocal = `${dateKey}T${timeStr}`;

  return {
    year,
    month,
    day,
    dayOfWeek,
    hour,
    minute,
    second,
    dateKey,
    timeStr,
    datetimeLocal,
    dayName: HARI_INDONESIA[dayOfWeek],
    monthName: BULAN_INDONESIA[month],
  };
}

/**
 * Mengubah string "YYYY-MM-DDTHH:mm" (dianggap WIB) ke objek Date UTC.
 */
export function parseWibInputToUtc(value: string): Date {
  if (!value) return new Date();
  if (value.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(value)) {
    return new Date(value);
  }
  const normalized = value.length === 16 ? `${value}:00` : value;
  return new Date(`${normalized}+07:00`);
}

export function getWibGreeting(date: Date = new Date()): string {
  const { hour } = getWibParts(date);
  if (hour >= 4 && hour < 11) return "Semangat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function formatWibDateFull(date: Date = new Date()): string {
  const p = getWibParts(date);
  return `${p.dayName}, ${p.day} ${p.monthName}`;
}

export function formatWibTime(date: Date): string {
  const p = getWibParts(date);
  return `${String(p.hour).padStart(2, "0")}.${String(p.minute).padStart(2, "0")}`;
}

export function formatWibDateTime(date: Date): string {
  const p = getWibParts(date);
  return `${p.dayName}, ${p.day} ${p.monthName.slice(0, 3)} · ${String(p.hour).padStart(2, "0")}.${String(p.minute).padStart(2, "0")} WIB`;
}

export type DeadlineUrgency = "overdue" | "urgent" | "approaching" | "safe" | "done";

export function getDeadlineBadge(
  deadlineAt: Date,
  status: string,
  now: Date = new Date()
): { label: string; urgency: DeadlineUrgency } {
  if (status === "done") {
    return { label: "Selesai", urgency: "done" };
  }

  const diffMs = deadlineAt.getTime() - now.getTime();
  const diffMinutes = Math.round(diffMs / 60000);
  const diffHours = diffMs / 3600000;

  if (diffMs < 0) {
    const absHours = Math.abs(Math.floor(diffHours));
    if (absHours < 1) {
      return { label: `Terlambat ${Math.abs(diffMinutes)}m`, urgency: "overdue" };
    }
    if (absHours < 24) {
      return { label: `Terlambat ${absHours}j`, urgency: "overdue" };
    }
    return {
      label: `Terlambat ${Math.ceil(absHours / 24)}h`,
      urgency: "overdue",
    };
  }

  const nowParts = getWibParts(now);
  const dlParts = getWibParts(deadlineAt);

  if (diffHours <= 24) {
    if (diffMinutes < 60) {
      return { label: `${Math.max(1, diffMinutes)} menit lagi`, urgency: "urgent" };
    }
    if (nowParts.dateKey === dlParts.dateKey) {
      return { label: `Hari ini ${formatWibTime(deadlineAt)}`, urgency: "urgent" };
    }
    return { label: `Besok ${formatWibTime(deadlineAt)}`, urgency: "urgent" };
  }

  const tomorrowDate = new Date(now.getTime() + 86400000);
  if (getWibParts(tomorrowDate).dateKey === dlParts.dateKey) {
    return { label: "Besok", urgency: "approaching" };
  }

  if (diffHours <= 72) {
    return { label: dlParts.dayName, urgency: "approaching" };
  }

  return {
    label: `${dlParts.day} ${dlParts.monthName.slice(0, 3)}`,
    urgency: "safe",
  };
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.replace(".", ":").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isScheduleActiveNow(
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  now: Date = new Date()
): boolean {
  const p = getWibParts(now);
  if (p.dayOfWeek !== dayOfWeek) return false;
  const nowMin = p.hour * 60 + p.minute;
  return nowMin >= timeToMinutes(startTime) && nowMin <= timeToMinutes(endTime);
}
