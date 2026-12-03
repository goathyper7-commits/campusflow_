"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, FileSpreadsheet, MapPin, Plus, Trash2, User, X } from "lucide-react";
import { COURSE_COLOR_LIST, getCourseColor } from "@/lib/colors";

interface ScheduleRow {
  id: string;
  courseId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string | null;
}

interface CourseWithSchedules {
  id: string;
  name: string;
  color: string;
  lecturer: string | null;
  schedules: ScheduleRow[];
}

const DAYS = [
  { id: 1, name: "Senin" },
  { id: 2, name: "Selasa" },
  { id: 3, name: "Rabu" },
  { id: 4, name: "Kamis" },
  { id: 5, name: "Jumat" },
  { id: 6, name: "Sabtu" },
];

export function ScheduleClient({
  initialCourses,
}: {
  initialCourses: CourseWithSchedules[];
}) {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseWithSchedules[]>(initialCourses);

  // Course modal
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseWithSchedules | null>(null);
  const [courseName, setCourseName] = useState("");
  const [courseColor, setCourseColor] = useState("biru");
  const [lecturer, setLecturer] = useState("");

  // Schedule modal
  const [showSchedModal, setShowSchedModal] = useState(false);
  const [editingSched, setEditingSched] = useState<ScheduleRow | null>(null);
  const [schedCourseId, setSchedCourseId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("09:40");
  const [room, setRoom] = useState("");

  // Import CSV modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importMsg, setImportMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function refreshCourses() {
    const res = await fetch("/api/courses");
    if (res.ok) {
      const data = (await res.json()) as { courses: CourseWithSchedules[] };
      setCourses(data.courses);
    }
    router.refresh();
  }

  function openNewCourse() {
    setEditingCourse(null);
    setCourseName("");
    setCourseColor("biru");
    setLecturer("");
    setShowCourseModal(true);
  }

  function openEditCourse(c: CourseWithSchedules) {
    setEditingCourse(c);
    setCourseName(c.name);
    setCourseColor(c.color);
    setLecturer(c.lecturer || "");
    setShowCourseModal(true);
  }

  async function saveCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!courseName.trim()) return;
    setSaving(true);
    try {
      const payload = { name: courseName, color: courseColor, lecturer };
      if (editingCourse) {
        await fetch(`/api/courses/${editingCourse.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setShowCourseModal(false);
      await refreshCourses();
    } finally {
      setSaving(false);
    }
  }

  async function deleteCourse(id: string) {
    setSaving(true);
    try {
      await fetch(`/api/courses/${id}`, { method: "DELETE" });
      setShowCourseModal(false);
      await refreshCourses();
    } finally {
      setSaving(false);
    }
  }

  function openNewSchedule(presetDay?: number) {
    setEditingSched(null);
    setSchedCourseId(courses[0]?.id || "");
    setDayOfWeek(presetDay ?? 1);
    setStartTime("08:00");
    setEndTime("09:40");
    setRoom("");
    setShowSchedModal(true);
  }

  function openEditSchedule(s: ScheduleRow) {
    setEditingSched(s);
    setSchedCourseId(s.courseId);
    setDayOfWeek(s.dayOfWeek);
    setStartTime(s.startTime);
    setEndTime(s.endTime);
    setRoom(s.room || "");
    setShowSchedModal(true);
  }

  async function saveSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!schedCourseId) return;
    setSaving(true);
    try {
      const payload = {
        courseId: schedCourseId,
        dayOfWeek,
        startTime,
        endTime,
        room,
      };
      if (editingSched) {
        await fetch(`/api/schedules/${editingSched.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/schedules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      setShowSchedModal(false);
      await refreshCourses();
    } finally {
      setSaving(false);
    }
  }

  async function deleteSchedule(id: string) {
    setSaving(true);
    try {
      await fetch(`/api/schedules/${id}`, { method: "DELETE" });
      setShowSchedModal(false);
      await refreshCourses();
    } finally {
      setSaving(false);
    }
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    if (!csvText.trim()) return;
    setSaving(true);
    setImportMsg("");
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "schedule_csv", text: csvText }),
      });
      const data = (await res.json()) as {
        error?: string;
        createdCourses?: number;
        createdSchedules?: number;
      };
      if (!res.ok) {
        setImportMsg(data.error || "Gagal import jadwal.");
      } else {
        setCsvText("");
        setShowImportModal(false);
        await refreshCourses();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold">
            Jadwal & mata kuliah
          </h1>
          <p className="text-xs md:text-sm" style={{ color: "var(--text-secondary)" }}>
            Setiap mata kuliah memiliki satu warna konsisten di web dan bot
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
              color: "var(--primary)",
            }}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={openNewCourse}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
            }}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Tambah matkul
          </button>

          <button
            type="button"
            onClick={() => openNewSchedule()}
            disabled={courses.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah jadwal
          </button>
        </div>
      </div>

      {/* Daftar Mata Kuliah */}
      <section
        className="rounded-[20px] p-4 md:p-5 border"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        <div className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "var(--text-secondary)" }}>
          Mata kuliah ({courses.length})
        </div>

        {courses.length === 0 ? (
          <div className="text-sm py-3" style={{ color: "var(--text-secondary)" }}>
            Belum ada mata kuliah. Klik Tambah matkul atau Import CSV.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {courses.map((c) => {
              const colorMeta = getCourseColor(c.color);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openEditCourse(c)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border transition hover:opacity-85 cursor-pointer ${colorMeta.softBg} ${colorMeta.darkSoftBg} ${colorMeta.text} ${colorMeta.border}`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: colorMeta.hex }}
                  />
                  <span>{c.name}</span>
                  {c.lecturer && (
                    <span className="opacity-70 font-medium hidden sm:inline">
                      · {c.lecturer}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Grid Mingguan Senin - Sabtu */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAYS.map((day) => {
          const daySchedules = courses
            .flatMap((c) =>
              c.schedules
                .filter((s) => s.dayOfWeek === day.id)
                .map((s) => ({ ...s, course: c }))
            )
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

          return (
            <div
              key={day.id}
              className="rounded-[20px] p-4 border flex flex-col"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--border-soft)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-sm">{day.name}</h2>
                {courses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openNewSchedule(day.id)}
                    className="p-1.5 rounded-xl hover:opacity-75 cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      color: "var(--primary)",
                    }}
                    title={`Tambah jadwal hari ${day.name}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2.5 flex-1">
                {daySchedules.length === 0 ? (
                  <div
                    className="p-4 rounded-2xl text-xs text-center"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Kosong
                  </div>
                ) : (
                  daySchedules.map((item) => {
                    const colorMeta = getCourseColor(item.course.color);
                    return (
                      <div
                        key={item.id}
                        onClick={() => openEditSchedule(item)}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition hover:shadow-xs ${colorMeta.softBg} ${colorMeta.darkSoftBg} ${colorMeta.border}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-bold text-sm ${colorMeta.text}`}>
                            {item.course.name}
                          </span>
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: colorMeta.hex }}
                          />
                        </div>
                        <div
                          className="text-xs font-semibold mt-1"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {item.startTime.replace(":", ".")} –{" "}
                          {item.endTime.replace(":", ".")} WIB
                        </div>
                        <div
                          className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px]"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {item.room && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {item.room}
                            </span>
                          )}
                          {item.course.lecturer && (
                            <span className="inline-flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {item.course.lecturer}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Modal Mata Kuliah */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-md rounded-[20px] p-6 border shadow-lg"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">
                {editingCourse ? "Ubah mata kuliah" : "Tambah mata kuliah"}
              </h3>
              <button
                type="button"
                onClick={() => setShowCourseModal(false)}
                className="p-1.5 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Nama mata kuliah
                </label>
                <input
                  type="text"
                  required
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="Contoh: Basis Data"
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Dosen pengampu (opsional)
                </label>
                <input
                  type="text"
                  value={lecturer}
                  onChange={(e) => setLecturer(e.target.value)}
                  placeholder="Contoh: Dr. Hendra"
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-2">
                  Pilih warna mata kuliah
                </label>
                <div className="flex flex-wrap gap-2">
                  {COURSE_COLOR_LIST.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCourseColor(c.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition ${
                        courseColor === c.key
                          ? "ring-2 ring-offset-1 ring-[#378ADD]"
                          : "opacity-75"
                      }`}
                      style={{
                        backgroundColor: "var(--bg-subtle)",
                        borderColor: "var(--border-soft)",
                      }}
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingCourse ? (
                  <button
                    type="button"
                    onClick={() => deleteCourse(editingCourse.id)}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold text-[#E24B4A] bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCourseModal(false)}
                    className="px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-2xl text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--primary)" }}
                  >
                    Simpan matkul
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Jadwal */}
      {showSchedModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-md rounded-[20px] p-6 border shadow-lg"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">
                {editingSched ? "Ubah jadwal kuliah" : "Tambah jadwal kuliah"}
              </h3>
              <button
                type="button"
                onClick={() => setShowSchedModal(false)}
                className="p-1.5 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveSchedule} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Mata kuliah
                </label>
                <select
                  required
                  value={schedCourseId}
                  onChange={(e) => setSchedCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Hari</label>
                <select
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                >
                  {DAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Jam mulai
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      borderColor: "var(--border-soft)",
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Jam selesai
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      borderColor: "var(--border-soft)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Ruangan (opsional)
                </label>
                <input
                  type="text"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="Contoh: Lab 2 atau B204"
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingSched ? (
                  <button
                    type="button"
                    onClick={() => deleteSchedule(editingSched.id)}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold text-[#E24B4A] bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSchedModal(false)}
                    className="px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-2xl text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--primary)" }}
                  >
                    Simpan jadwal
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Import CSV */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-lg rounded-[20px] p-6 border shadow-lg"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-base">Import jadwal dari CSV</h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs mb-3" style={{ color: "var(--text-secondary)" }}>
              Tempel isi CSV atau pilih file CSV dari Excel dengan kolom:{" "}
              <code>Mata Kuliah, Hari, Jam Mulai, Jam Selesai, Ruang, Dosen</code>
            </p>

            {importMsg && (
              <div className="mb-3 p-3 rounded-2xl text-xs bg-red-500/10 text-[#E24B4A]">
                {importMsg}
              </div>
            )}

            <form onSubmit={handleCsvImport} className="space-y-3">
              <input
                type="file"
                accept=".csv,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((txt) => setCsvText(txt));
                }}
                className="block w-full text-xs"
              />

              <textarea
                rows={5}
                required
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={
                  "Mata Kuliah, Hari, Jam Mulai, Jam Selesai, Ruang, Dosen\nAlgoritma, Senin, 08:00, 09:40, Lab 1, Pak Andi\nJaringan Komputer, Kamis, 13:00, 14:40, C302, Bu Siti"
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border text-xs font-mono outline-none"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-soft)",
                }}
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 rounded-2xl text-xs font-bold cursor-pointer"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-2xl text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: "var(--primary)" }}
                >
                  {saving ? "Mengimpor..." : "Import jadwal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
