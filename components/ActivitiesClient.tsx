"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Plus, Sparkles, Trash2, X } from "lucide-react";
import { formatWibDateFull, formatWibTime, getWibParts } from "@/lib/time";

export interface ActivityItem {
  id: string;
  title: string;
  startAt: string;
  endAt: string | null;
  location: string | null;
}

export function ActivitiesClient({
  initialActivities,
}: {
  initialActivities: ActivityItem[];
}) {
  const router = useRouter();
  const [activities, setActivities] = useState(initialActivities);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ActivityItem | null>(null);

  const [title, setTitle] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);

  function openNew() {
    const today = getWibParts();
    setEditing(null);
    setTitle("");
    setStartAt(`${today.dateKey}T16:00`);
    setEndAt(`${today.dateKey}T17:30`);
    setLocation("");
    setShowModal(true);
  }

  function openEdit(item: ActivityItem) {
    setEditing(item);
    setTitle(item.title);
    setStartAt(getWibParts(new Date(item.startAt)).datetimeLocal);
    setEndAt(item.endAt ? getWibParts(new Date(item.endAt)).datetimeLocal : "");
    setLocation(item.location || "");
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !startAt) return;
    setSaving(true);
    try {
      const payload = {
        title,
        startAt,
        endAt: endAt || null,
        location: location || null,
      };
      if (editing) {
        const res = await fetch(`/api/activities/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as { activity: ActivityItem };
          setActivities((prev) =>
            prev.map((a) => (a.id === editing.id ? data.activity : a))
          );
          setShowModal(false);
          router.refresh();
        }
      } else {
        const res = await fetch("/api/activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as { activity: ActivityItem };
          setActivities((prev) =>
            [...prev, data.activity].sort(
              (a, b) =>
                new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
            )
          );
          setShowModal(false);
          router.refresh();
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/activities/${id}`, { method: "DELETE" });
      if (res.ok) {
        setActivities((prev) => prev.filter((a) => a.id !== id));
        setShowModal(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold">
            Aktivitas non-kuliah
          </h1>
          <p className="text-xs md:text-sm" style={{ color: "var(--text-secondary)" }}>
            Rapat organisasi, lomba, atau kegiatan kampus lainnya
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white cursor-pointer"
          style={{ backgroundColor: "var(--activity)" }}
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah aktivitas
        </button>
      </div>

      <div
        className="rounded-[20px] p-4 md:p-5 border space-y-3"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        {activities.length === 0 ? (
          <div
            className="p-8 rounded-2xl text-center text-sm"
            style={{
              backgroundColor: "var(--bg-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            Belum ada aktivitas terjadwal.
          </div>
        ) : (
          activities.map((item) => {
            const start = new Date(item.startAt);
            const end = item.endAt ? new Date(item.endAt) : null;
            return (
              <div
                key={item.id}
                onClick={() => openEdit(item)}
                className="p-4 rounded-2xl border flex items-center gap-4 cursor-pointer transition hover:shadow-xs"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-soft)",
                }}
              >
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "rgba(216, 90, 48, 0.14)",
                    color: "var(--activity)",
                  }}
                >
                  <Sparkles className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate">{item.title}</div>
                  <div
                    className="flex flex-wrap items-center gap-3 mt-1 text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatWibDateFull(start)} · {formatWibTime(start)}
                      {end ? `–${formatWibTime(end)}` : ""} WIB
                    </span>
                    {item.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {item.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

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
                {editing ? "Ubah aktivitas" : "Tambah aktivitas"}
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
                <label className="block text-xs font-bold mb-1">
                  Nama kegiatan
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Rapat himpunan"
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Waktu mulai (WIB)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Waktu selesai (opsional)
                </label>
                <input
                  type="datetime-local"
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-soft)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Lokasi (opsional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Sekretariat HIMA"
                  className="w-full px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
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
                    onClick={() => handleDelete(editing.id)}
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
                    style={{ backgroundColor: "var(--activity)" }}
                  >
                    {saving ? "Menyimpan..." : "Simpan aktivitas"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
