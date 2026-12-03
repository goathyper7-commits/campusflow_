"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Flame,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { SummaryCard } from "./SummaryCard";
import { ProgressBar } from "./ProgressBar";
import { TaskCard, TaskCardItem } from "./TaskCard";
import { ScheduleBlock, TimelineItem } from "./ScheduleBlock";
import { getWibParts } from "@/lib/time";

interface CourseOption {
  id: string;
  name: string;
  color: string;
}

interface DashboardClientProps {
  userName: string;
  streakDays: number;
  telegramConnected: boolean;
  greeting: string;
  dateLabel: string;
  stats: {
    activeTasks: number;
    todayClasses: number;
    urgent24h: number;
    upcomingActivities: number;
    doneCount: number;
    inProgressCount: number;
    pendingCount: number;
  };
  nearestTasks: TaskCardItem[];
  todayTimeline: TimelineItem[];
  courses: CourseOption[];
}

export function DashboardClient({
  userName,
  streakDays,
  telegramConnected,
  greeting,
  dateLabel,
  stats,
  nearestTasks,
  todayTimeline,
  courses,
}: DashboardClientProps) {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskCardItem[]>(nearestTasks);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState("");
  const [deadlineAt, setDeadlineAt] = useState(() => {
    const tomorrow = getWibParts(new Date(Date.now() + 86400000));
    return `${tomorrow.dateKey}T23:59`;
  });
  const [saving, setSaving] = useState(false);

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

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          courseId: courseId || null,
          deadlineAt,
          status: "pending",
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { task: TaskCardItem };
        setTasks((prev) => [data.task, ...prev].slice(0, 6));
        setTitle("");
        setCourseId("");
        setShowAdd(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section
        className="rounded-[20px] p-5 md:p-6 border shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold tracking-tight">
            {greeting}, {userName}
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            {dateLabel} · {stats.todayClasses} kuliah dan {stats.urgent24h} deadline 24 jam menunggu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold"
            style={{
              backgroundColor: "rgba(239, 159, 39, 0.16)",
              color: "#B4690E",
            }}
          >
            <Flame className="w-3.5 h-3.5 text-[#EF9F27]" />
            {streakDays} hari beruntun
          </span>

          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition hover:opacity-90"
            style={
              telegramConnected
                ? {
                    backgroundColor: "rgba(99, 153, 34, 0.15)",
                    color: "var(--safe)",
                  }
                : {
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary)",
                  }
            }
          >
            <Send className="w-3.5 h-3.5" />
            {telegramConnected ? "Bot aktif" : "Hubungkan Telegram"}
          </Link>
        </div>
      </section>

      {/* 4 Kartu Ringkasan */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <SummaryCard
          icon={<CheckCircle2 className="w-5 h-5" />}
          iconBg="var(--primary-soft)"
          iconColor="var(--primary)"
          value={stats.activeTasks}
          label="Tugas aktif"
        />
        <SummaryCard
          icon={<BookOpen className="w-5 h-5" />}
          iconBg="rgba(124, 92, 252, 0.14)"
          iconColor="#7C5CFC"
          value={stats.todayClasses}
          label="Kuliah hari ini"
        />
        <SummaryCard
          icon={<AlertTriangle className="w-5 h-5" />}
          iconBg="rgba(226, 75, 74, 0.14)"
          iconColor="var(--urgent)"
          value={stats.urgent24h}
          label="Deadline 24j"
        />
        <SummaryCard
          icon={<Sparkles className="w-5 h-5" />}
          iconBg="rgba(216, 90, 48, 0.14)"
          iconColor="var(--activity)"
          value={stats.upcomingActivities}
          label="Aktivitas"
        />
      </section>

      {/* Progres Minggu Ini */}
      <ProgressBar
        done={stats.doneCount}
        inProgress={stats.inProgressCount}
        pending={stats.pendingCount}
      />

      {/* Dua Kolom: Tugas Terdekat + Jadwal Hari Ini */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div
          className="rounded-[20px] p-5 border shadow-xs flex flex-col"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base">Tugas terdekat</h2>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white transition hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--primary)" }}
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah tugas
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {tasks.length === 0 ? (
              <div
                className="p-6 rounded-2xl text-center text-sm"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                Belum ada tugas aktif. Klik Tambah tugas untuk mulai.
              </div>
            ) : (
              tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggleDone={handleToggleDone}
                />
              ))
            )}
          </div>

          <Link
            href="/tasks"
            className="mt-4 text-xs font-bold text-center py-2 rounded-xl hover:underline"
            style={{ color: "var(--primary)" }}
          >
            Lihat semua tugas
          </Link>
        </div>

        <div
          className="rounded-[20px] p-5 border shadow-xs flex flex-col"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base">Jadwal hari ini</h2>
            <Link
              href="/schedule"
              className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full"
              style={{
                backgroundColor: "var(--primary-soft)",
                color: "var(--primary)",
              }}
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              Mingguan
            </Link>
          </div>

          <div className="flex-1">
            {todayTimeline.length === 0 ? (
              <div
                className="p-6 rounded-2xl text-center text-sm"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                Tidak ada kuliah atau kegiatan hari ini.
              </div>
            ) : (
              <div>
                {todayTimeline.map((item) => (
                  <ScheduleBlock key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Modal Tambah Tugas Cepat */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="w-full max-w-md rounded-[20px] p-6 border shadow-lg"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-soft)",
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Tambah tugas cepat</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-xl hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Judul tugas
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Laporan praktikum modul 4"
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Mata kuliah
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                >
                  <option value="">Umum (tanpa mata kuliah)</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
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

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold cursor-pointer"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-2xl text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--primary)" }}
                >
                  {saving ? "Menyimpan..." : "Simpan tugas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
