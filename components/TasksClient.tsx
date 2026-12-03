"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles, Trash2, X, Wand2 } from "lucide-react";
import { TaskCard, TaskCardItem } from "./TaskCard";
import { getWibParts } from "@/lib/time";

interface CourseOption {
  id: string;
  name: string;
  color: string;
}

interface ParsedPreview {
  title: string;
  courseName?: string;
  deadlineIso: string;
  notes?: string;
}

export function TasksClient({
  initialTasks,
  courses,
}: {
  initialTasks: TaskCardItem[];
  courses: CourseOption[];
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskCardItem[]>(initialTasks);
  const [filterCourse, setFilterCourse] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("active");

  const [editing, setEditing] = useState<TaskCardItem | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState("");
  const [deadlineAt, setDeadlineAt] = useState("");
  const [status, setStatus] = useState("pending");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Modal AI / Tempel Pengumuman
  const [showParseModal, setShowParseModal] = useState(false);
  const [rawAnnouncement, setRawAnnouncement] = useState("");
  const [parsedItems, setParsedItems] = useState<ParsedPreview[]>([]);
  const [parsing, setParsing] = useState(false);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filterCourse !== "all" && t.course?.id !== filterCourse) return false;
      if (filterStatus === "active" && t.status === "done") return false;
      if (
        filterStatus !== "all" &&
        filterStatus !== "active" &&
        t.status !== filterStatus
      )
        return false;
      return true;
    });
  }, [tasks, filterCourse, filterStatus]);

  function openNew() {
    const tomorrow = getWibParts(new Date(Date.now() + 86400000));
    setEditing(null);
    setTitle("");
    setCourseId("");
    setDeadlineAt(`${tomorrow.dateKey}T23:59`);
    setStatus("pending");
    setNotes("");
    setShowModal(true);
  }

  function openEdit(task: TaskCardItem) {
    setEditing(task);
    setTitle(task.title);
    setCourseId(task.course?.id || "");
    setDeadlineAt(getWibParts(new Date(task.deadlineAt)).datetimeLocal);
    setStatus(task.status);
    setNotes(task.notes || "");
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title,
        courseId: courseId || null,
        deadlineAt,
        status,
        notes,
      };
      if (editing) {
        const res = await fetch(`/api/tasks/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as { task: TaskCardItem };
          setTasks((prev) =>
            prev.map((t) => (t.id === editing.id ? data.task : t))
          );
          setShowModal(false);
          router.refresh();
        }
      } else {
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as { task: TaskCardItem };
          setTasks((prev) => [data.task, ...prev]);
          setShowModal(false);
          router.refresh();
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/tasks/${editing.id}`, { method: "DELETE" });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== editing.id));
        setShowModal(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleDone(task: TaskCardItem) {
    const nextStatus = task.status === "done" ? "pending" : "done";
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    router.refresh();
  }

  async function handleParsePreview() {
    if (!rawAnnouncement.trim()) return;
    setParsing(true);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "announcement_preview",
          text: rawAnnouncement,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items: ParsedPreview[] };
        setParsedItems(data.items);
      }
    } finally {
      setParsing(false);
    }
  }

  async function handleCommitParsed() {
    if (parsedItems.length === 0) return;
    setParsing(true);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "announcement_commit",
          tasks: parsedItems,
        }),
      });
      if (res.ok) {
        const listRes = await fetch("/api/tasks");
        if (listRes.ok) {
          const listData = (await listRes.json()) as { tasks: TaskCardItem[] };
          setTasks(listData.tasks);
        }
        setShowParseModal(false);
        setRawAnnouncement("");
        setParsedItems([]);
        router.refresh();
      }
    } finally {
      setParsing(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold">Daftar tugas</h1>
          <p className="text-xs md:text-sm" style={{ color: "var(--text-secondary)" }}>
            Kelola tugas kuliah, ubah status, atau tempel pengumuman
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowParseModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
              color: "var(--primary)",
            }}
          >
            <Wand2 className="w-3.5 h-3.5" />
            Tempel pengumuman
          </button>

          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah tugas
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        className="rounded-[20px] p-4 border flex flex-wrap items-center gap-3"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "active", label: "Aktif" },
            { id: "pending", label: "Tertunda" },
            { id: "in_progress", label: "Berjalan" },
            { id: "done", label: "Selesai" },
            { id: "all", label: "Semua" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id)}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer"
              style={
                filterStatus === tab.id
                  ? { backgroundColor: "var(--primary)", color: "#fff" }
                  : {
                      backgroundColor: "var(--bg-subtle)",
                      color: "var(--text-secondary)",
                    }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={filterCourse}
          onChange={(e) => setFilterCourse(e.target.value)}
          className="ml-auto px-3.5 py-1.5 rounded-full border text-xs font-semibold outline-none"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderColor: "var(--border-soft)",
          }}
        >
          <option value="all">Semua mata kuliah</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Task List */}
      <div
        className="rounded-[20px] p-4 md:p-5 border space-y-2.5"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        {filteredTasks.length === 0 ? (
          <div
            className="p-8 rounded-2xl text-center text-sm"
            style={{
              backgroundColor: "var(--bg-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            Tidak ada tugas pada filter ini.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleDone={handleToggleDone}
              onClick={openEdit}
            />
          ))
        )}
      </div>

      {/* Modal Tambah/Edit Tugas */}
      {showModal && (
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
                {editing ? "Ubah tugas" : "Tambah tugas"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Judul tugas</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Mata kuliah
                  </label>
                  <select
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl border text-sm outline-none"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      borderColor: "var(--border-soft)",
                    }}
                  >
                    <option value="">Umum</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl border text-sm outline-none"
                    style={{
                      backgroundColor: "var(--bg-subtle)",
                      borderColor: "var(--border-soft)",
                    }}
                  >
                    <option value="pending">Tertunda</option>
                    <option value="in_progress">Berjalan</option>
                    <option value="done">Selesai</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Deadline (WIB)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={deadlineAt}
                  onChange={(e) => setDeadlineAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Catatan (opsional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Link pengumpulan atau detail singkat"
                  className="w-full px-3.5 py-2 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {editing ? (
                  <button
                    type="button"
                    onClick={handleDelete}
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
                    onClick={() => setShowModal(false)}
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
                    {saving ? "Menyimpan..." : "Simpan tugas"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tempel Pengumuman (AI / Parser) */}
      {showParseModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-lg rounded-[20px] p-6 border shadow-lg space-y-4"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: "var(--primary)" }} />
                <h3 className="font-bold text-base">Urai teks pengumuman</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowParseModal(false)}
                className="p-1.5 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Tempel pengumuman dari grup kelas atau dosen. Sistem akan mengurai
              judul tugas, mata kuliah, dan deadline secara otomatis.
            </p>

            <textarea
              rows={4}
              value={rawAnnouncement}
              onChange={(e) => setRawAnnouncement(e.target.value)}
              placeholder={
                "Contoh:\nBasis Data laporan praktikum dikumpulkan besok 23.59\nStatistika quiz bab 4 hari Jumat jam 18.00"
              }
              className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
              }}
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleParsePreview}
                disabled={parsing || !rawAnnouncement.trim()}
                className="px-4 py-2 rounded-2xl text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: "var(--primary)" }}
              >
                {parsing ? "Mengurai..." : "Urai teks"}
              </button>
            </div>

            {parsedItems.length > 0 && (
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: "var(--border-soft)" }}>
                <div className="text-xs font-bold">
                  Hasil uraian ({parsedItems.length} tugas):
                </div>
                {parsedItems.map((item, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-2xl text-xs flex items-center justify-between gap-2"
                    style={{ backgroundColor: "var(--bg-subtle)" }}
                  >
                    <div>
                      <div className="font-bold">{item.title}</div>
                      <div style={{ color: "var(--text-secondary)" }}>
                        {item.courseName || "Umum"} ·{" "}
                        {item.deadlineIso.replace("T", " ")} WIB
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleCommitParsed}
                    disabled={parsing}
                    className="px-5 py-2.5 rounded-2xl text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--safe)" }}
                  >
                    Simpan semua tugas
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
