import { parseWibInputToUtc, getWibParts } from "./time";

export interface ParsedTaskItem {
  title: string;
  courseName?: string;
  deadlineIso: string; // YYYY-MM-DDTHH:mm (WIB)
  notes?: string;
}

export interface ParsedScheduleRow {
  courseName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room?: string;
  lecturer?: string;
  color?: string;
}

const DAY_MAP: Record<string, number> = {
  senin: 1,
  monday: 1,
  mon: 1,
  selasa: 2,
  tuesday: 2,
  tue: 2,
  rabu: 3,
  wednesday: 3,
  wed: 3,
  kamis: 4,
  thursday: 4,
  thu: 4,
  jumat: 5,
  "jum'at": 5,
  friday: 5,
  fri: 5,
  sabtu: 6,
  saturday: 6,
  sat: 6,
};

const BULAN_MAP: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  mar: 2,
  maret: 2,
  apr: 3,
  april: 3,
  mei: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  agu: 7,
  ags: 7,
  agustus: 7,
  sep: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function normalizeTime(raw: string): string {
  const cleaned = raw.trim().replace(".", ":");
  const match = cleaned.match(/(\d{1,2}):(\d{2})/);
  if (!match) return "08:00";
  return `${pad(Math.min(23, Number(match[1])))}:${pad(Math.min(59, Number(match[2])))}`;
}

/**
 * Mengurai CSV/TSV jadwal kuliah.
 * Mendukung header fleksibel: Mata Kuliah, Hari, Jam Mulai, Jam Selesai, Ruang, Dosen, Warna.
 */
export function parseScheduleCsv(csvText: string): ParsedScheduleRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes("\t")
    ? "\t"
    : lines[0].includes(";")
      ? ";"
      : ",";

  const splitRow = (line: string) =>
    line
      .split(delimiter)
      .map((cell) => cell.trim().replace(/^["']|["']$/g, ""));

  const firstCells = splitRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCells.some(
    (c) =>
      c.includes("mata kuliah") ||
      c.includes("matkul") ||
      c.includes("course") ||
      c.includes("hari") ||
      c.includes("day")
  );

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const results: ParsedScheduleRow[] = [];

  for (const line of dataLines) {
    const cols = splitRow(line);
    if (cols.length < 3) continue;

    const courseName = cols[0];
    const dayRaw = (cols[1] || "").toLowerCase();
    const dayOfWeek = DAY_MAP[dayRaw] ?? (Number(dayRaw) >= 1 && Number(dayRaw) <= 6 ? Number(dayRaw) : 1);

    // Mendukung format "08:00-09:40" di satu kolom atau dua kolom terpisah
    let startTime = "08:00";
    let endTime = "09:40";
    let offset = 0;

    if (cols[2] && cols[2].includes("-")) {
      const [s, e] = cols[2].split("-");
      startTime = normalizeTime(s);
      endTime = normalizeTime(e || s);
      offset = 0;
    } else {
      startTime = normalizeTime(cols[2] || "08:00");
      endTime = normalizeTime(cols[3] || "09:40");
      offset = 1;
    }

    const room = cols[3 + offset] || undefined;
    const lecturer = cols[4 + offset] || undefined;
    const color = cols[5 + offset]?.toLowerCase() || undefined;

    if (courseName) {
      results.push({
        courseName,
        dayOfWeek,
        startTime,
        endTime,
        room,
        lecturer,
        color,
      });
    }
  }

  return results;
}

/**
 * Mengurai teks pengumuman atau kalimat tugas natural (mis. "tugas basis data laporan besok 23.59").
 * Menggunakan Anthropic Claude jika ANTHROPIC_API_KEY tersedia, lalu fallback ke parser aturan cerdas.
 */
export async function parseAnnouncementText(
  text: string,
  courseNames: string[] = [],
  now: Date = new Date()
): Promise<ParsedTaskItem[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const nowWib = getWibParts(now);

  if (apiKey && apiKey.trim().length > 10) {
    try {
      const prompt = `Kamu adalah asisten mahasiswa Indonesia. Ekstrak daftar tugas dari teks pengumuman berikut ke JSON array.
Waktu sekarang (WIB): ${nowWib.dateKey} ${nowWib.timeStr} (${nowWib.dayName}).
Daftar mata kuliah yang dikenal: ${courseNames.join(", ") || "(belum ada)"}.

Teks:
"""
${text}
"""

Balas HANYA dengan JSON array valid tanpa markdown, format tiap item:
{"title": "judul tugas singkat", "courseName": "nama mata kuliah atau null", "deadlineIso": "YYYY-MM-DDTHH:mm", "notes": "catatan singkat atau null"}`;

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-3-5-haiku-latest",
          max_tokens: 700,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          content?: Array<{ type: string; text?: string }>;
        };
        const rawText = data.content?.[0]?.text?.trim() || "";
        const jsonMatch = rawText.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as ParsedTaskItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((item) => ({
              title: item.title || "Tugas baru",
              courseName: item.courseName || undefined,
              deadlineIso: item.deadlineIso || `${nowWib.dateKey}T23:59`,
              notes: item.notes || undefined,
            }));
          }
        }
      }
    } catch {
      // Lanjut ke fallback rule-based
    }
  }

  return parseIndonesianTaskHeuristic(text, courseNames, now);
}

export function parseIndonesianTaskHeuristic(
  text: string,
  courseNames: string[] = [],
  now: Date = new Date()
): ParsedTaskItem[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const chunks = lines.length > 1 ? lines : [text.trim()];
  const results: ParsedTaskItem[] = [];

  for (const chunk of chunks) {
    if (!chunk) continue;
    let working = chunk.replace(/^[-*•\d.)\s]+/, "").trim();
    if (/^tugas\s+/i.test(working)) {
      working = working.replace(/^tugas\s+/i, "").trim();
    }

    // Deteksi jam (mis. 23.59, 23:59, pukul 18.00, jam 17)
    let hour = 23;
    let minute = 59;
    const timeMatch = working.match(
      /(?:pukul|jam|pkl)?\s*\b([01]?\d|2[0-3])[.:]([0-5]\d)\b(?:\s*wib)?/i
    );
    if (timeMatch) {
      hour = Number(timeMatch[1]);
      minute = Number(timeMatch[2]);
      working = working.replace(timeMatch[0], " ").trim();
    }

    // Deteksi tanggal
    const nowWib = getWibParts(now);
    let targetDate = new Date(now.getTime());
    let matchedDate = false;

    if (/\blusa\b/i.test(working)) {
      targetDate = new Date(now.getTime() + 2 * 86400000);
      working = working.replace(/\blusa\b/gi, " ").trim();
      matchedDate = true;
    } else if (/\bbesok\b/i.test(working)) {
      targetDate = new Date(now.getTime() + 86400000);
      working = working.replace(/\bbesok\b/gi, " ").trim();
      matchedDate = true;
    } else if (/\bhari ini\b/i.test(working)) {
      working = working.replace(/\bhari ini\b/gi, " ").trim();
      matchedDate = true;
    }

    if (!matchedDate) {
      // Cek "12 Desember" atau "5 Des"
      const dateMonthMatch = working.match(
        /\b(\d{1,2})\s+(jan(?:uari)?|feb(?:ruari)?|mar(?:et)?|apr(?:il)?|mei|jun(?:i)?|jul(?:i)?|agu(?:stus)?|ags|sep(?:tember)?|okt(?:ober)?|nov(?:ember)?|des(?:ember)?)(?:\s+(\d{4}))?\b/i
      );
      if (dateMonthMatch) {
        const d = Number(dateMonthMatch[1]);
        const m = BULAN_MAP[dateMonthMatch[2].toLowerCase()] ?? nowWib.month;
        const y = dateMonthMatch[3] ? Number(dateMonthMatch[3]) : nowWib.year;
        const iso = `${y}-${pad(m + 1)}-${pad(d)}T${pad(hour)}:${pad(minute)}`;
        targetDate = parseWibInputToUtc(iso);
        working = working.replace(dateMonthMatch[0], " ").trim();
        matchedDate = true;
      }
    }

    if (!matchedDate) {
      // Cek nama hari (senin..sabtu)
      const dayRegex = new RegExp(
        `\\b(${Object.keys(DAY_MAP).join("|")})\\b`,
        "i"
      );
      const dayMatch = working.match(dayRegex);
      if (dayMatch) {
        const desiredDow = DAY_MAP[dayMatch[1].toLowerCase()];
        const currentDow = nowWib.dayOfWeek;
        let diff = desiredDow - currentDow;
        if (diff <= 0) diff += 7;
        targetDate = new Date(now.getTime() + diff * 86400000);
        working = working.replace(dayMatch[0], " ").trim();
        matchedDate = true;
      }
    }

    if (!matchedDate) {
      // Default besok jika tidak disebut tanggal
      targetDate = new Date(now.getTime() + 86400000);
    }

    const targetParts = getWibParts(targetDate);
    const deadlineIso = `${targetParts.dateKey}T${pad(hour)}:${pad(minute)}`;

    // Cocokkan mata kuliah yang ada
    let matchedCourse: string | undefined;
    for (const cname of courseNames) {
      if (cname && working.toLowerCase().includes(cname.toLowerCase())) {
        matchedCourse = cname;
        const regex = new RegExp(cname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        working = working.replace(regex, " ").trim();
        break;
      }
    }

    working = working
      .replace(/\b(deadline|dikumpulkan|kumpul|sebelum|pada|untuk|mata kuliah|matkul)\b/gi, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/^[:\-–,\s]+|[:\-–,\s]+$/g, "")
      .trim();

    const title = working
      ? working.charAt(0).toUpperCase() + working.slice(1)
      : chunk.slice(0, 60);

    results.push({
      title,
      courseName: matchedCourse,
      deadlineIso,
    });
  }

  return results;
}
