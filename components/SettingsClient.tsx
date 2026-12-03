"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  Copy,
  Download,
  Moon,
  Palette,
  RefreshCw,
  Send,
  Sun,
  Unlink,
} from "lucide-react";
import { COURSE_COLOR_LIST } from "@/lib/colors";

interface ReminderRuleItem {
  id: string;
  type: string;
  offsetMinutes: number;
  enabled: boolean;
}

interface SettingsClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    telegramChatId: string | null;
    themeColor: string;
    darkMode: string;
    dailySummaryEnabled: boolean;
  };
  rules: ReminderRuleItem[];
  initialLinkCode: string | null;
  botUsername: string;
}

function formatRuleLabel(rule: ReminderRuleItem): string {
  if (rule.type === "daily") {
    const h = Math.floor(rule.offsetMinutes / 60);
    const m = rule.offsetMinutes % 60;
    return `Ringkasan harian pukul ${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")} WIB`;
  }
  const typeLabel =
    rule.type === "task"
      ? "Tugas"
      : rule.type === "course"
        ? "Kuliah"
        : "Aktivitas";
  if (rule.offsetMinutes >= 1440) {
    return `${typeLabel}: H-${Math.round(rule.offsetMinutes / 1440)} hari sebelum deadline`;
  }
  if (rule.offsetMinutes >= 60) {
    return `${typeLabel}: ${Math.round(rule.offsetMinutes / 60)} jam sebelum mulai`;
  }
  return `${typeLabel}: ${rule.offsetMinutes} menit sebelum mulai`;
}

export function SettingsClient({
  user,
  rules: initialRules,
  initialLinkCode,
  botUsername,
}: SettingsClientProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [themeColor, setThemeColor] = useState(user.themeColor);
  const [darkMode, setDarkMode] = useState(user.darkMode);
  const [dailySummaryEnabled, setDailySummaryEnabled] = useState(
    user.dailySummaryEnabled
  );
  const [rules, setRules] = useState<ReminderRuleItem[]>(initialRules);

  const [telegramConnected, setTelegramConnected] = useState(
    Boolean(user.telegramChatId)
  );
  const [linkCode, setLinkCode] = useState<string | null>(initialLinkCode);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (telegramConnected || !linkCode) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const data = (await res.json()) as {
            user?: { telegramChatId?: string | null };
          };
          if (data.user?.telegramChatId) {
            setTelegramConnected(true);
            setStatusMessage("Akun Telegram berhasil terhubung.");
            router.refresh();
          }
        }
      } catch {
        // Abaikan error sementara
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [telegramConnected, linkCode, router]);

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMessage("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          themeColor,
          darkMode,
          dailySummaryEnabled,
          ruleUpdates: rules.map((r) => ({ id: r.id, enabled: r.enabled })),
        }),
      });
      if (res.ok) {
        setStatusMessage("Pengaturan berhasil disimpan.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function generateCode() {
    setSaving(true);
    setStatusMessage("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate_telegram_code" }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          telegramLink: { code: string };
        };
        setLinkCode(data.telegramLink.code);
      }
    } finally {
      setSaving(false);
    }
  }

  async function testTelegram() {
    setSaving(true);
    setStatusMessage("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_telegram" }),
      });
      const data = (await res.json()) as { error?: string };
      if (res.ok) {
        setStatusMessage("Pesan uji dikirim ke Telegram.");
      } else {
        setStatusMessage(data.error || "Gagal mengirim pesan uji.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function disconnectTelegram() {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect_telegram" }),
      });
      if (res.ok) {
        setTelegramConnected(false);
        setStatusMessage("Akun Telegram diputuskan.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  function copyStartCommand() {
    if (!linkCode) return;
    navigator.clipboard.writeText(`/start ${linkCode}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-extrabold">Pengaturan</h1>
        <p className="text-xs md:text-sm" style={{ color: "var(--text-secondary)" }}>
          Hubungkan bot Telegram, atur pengingat otomatis, dan sesuaikan tema
        </p>
      </div>

      {statusMessage && (
        <div
          className="p-3.5 rounded-2xl text-xs font-bold border"
          style={{
            backgroundColor: "var(--primary-soft)",
            borderColor: "var(--border-soft)",
            color: "var(--primary)",
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* Koneksi Bot Telegram */}
      <section
        className="rounded-[20px] p-5 md:p-6 border space-y-4"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: "var(--primary-soft)",
                color: "var(--primary)",
              }}
            >
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">Bot Telegram</h2>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                {telegramConnected
                  ? "Terhubung — pengingat tugas dan kuliah aktif"
                  : "Belum terhubung — buat kode unik lalu kirim /start ke bot"}
              </p>
            </div>
          </div>

          <span
            className="px-3 py-1 rounded-full text-xs font-bold"
            style={
              telegramConnected
                ? {
                    backgroundColor: "rgba(99, 153, 34, 0.15)",
                    color: "var(--safe)",
                  }
                : {
                    backgroundColor: "var(--bg-subtle)",
                    color: "var(--text-secondary)",
                  }
            }
          >
            {telegramConnected ? "Bot aktif" : "Belum aktif"}
          </span>
        </div>

        {telegramConnected ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={testTelegram}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--primary)" }}
            >
              <Send className="w-3.5 h-3.5" />
              Kirim pesan uji
            </button>
            <button
              type="button"
              onClick={disconnectTelegram}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold text-[#E24B4A] bg-red-500/10 cursor-pointer"
            >
              <Unlink className="w-3.5 h-3.5" />
              Putuskan Telegram
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={generateCode}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--primary)" }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {linkCode ? "Buat kode baru" : "Hubungkan Telegram"}
              </button>
              {botUsername && (
                <a
                  href={`https://t.me/${botUsername.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold hover:underline px-3 py-2"
                  style={{ color: "var(--primary)" }}
                >
                  Buka @{botUsername.replace(/^@/, "")}
                </a>
              )}
            </div>

            {linkCode && (
              <div
                className="p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-soft)",
                }}
              >
                <div>
                  <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    Kirim perintah ini ke bot Telegram Anda (berlaku 15 menit):
                  </div>
                  <div className="font-mono font-bold text-sm mt-1">
                    /start {linkCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={copyStartCommand}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-soft)",
                  }}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#639922]" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Salin perintah
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Form Profil, Aturan Pengingat, & Tema */}
      <form onSubmit={savePreferences} className="space-y-6">
        <section
          className="rounded-[20px] p-5 md:p-6 border space-y-4"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-center gap-2 font-bold text-base">
            <Bell className="w-4 h-4" style={{ color: "var(--primary)" }} />
            <span>Waktu pengingat otomatis (WIB)</span>
          </div>

          <div className="space-y-2.5">
            {rules.map((rule) => (
              <label
                key={rule.id}
                className="flex items-center justify-between p-3 rounded-2xl border cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-soft)",
                }}
              >
                <span className="text-xs md:text-sm font-semibold">
                  {formatRuleLabel(rule)}
                </span>
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setRules((prev) =>
                      prev.map((r) =>
                        r.id === rule.id ? { ...r, enabled: checked } : r
                      )
                    );
                    if (rule.type === "daily") {
                      setDailySummaryEnabled(checked);
                    }
                  }}
                  className="w-4 h-4 accent-[#378ADD]"
                />
              </label>
            ))}
          </div>
        </section>

        <section
          className="rounded-[20px] p-5 md:p-6 border space-y-4"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-center gap-2 font-bold text-base">
            <Palette className="w-4 h-4" style={{ color: "var(--primary)" }} />
            <span>Profil & tampilan</span>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">
              Nama panggilan
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full max-w-sm px-3.5 py-2.5 rounded-2xl border text-sm outline-none"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-2">Warna utama</label>
            <div className="flex flex-wrap gap-2">
              {COURSE_COLOR_LIST.filter((c) => c.key !== "pink").map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setThemeColor(c.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                    themeColor === c.key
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

          <div>
            <label className="block text-xs font-bold mb-2">Mode warna</label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "system", label: "Otomatis sistem", icon: RefreshCw },
                { id: "light", label: "Terang", icon: Sun },
                { id: "dark", label: "Gelap", icon: Moon },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDarkMode(m.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border cursor-pointer"
                    style={
                      darkMode === m.id
                        ? {
                            backgroundColor: "var(--primary)",
                            borderColor: "var(--primary)",
                            color: "#fff",
                          }
                        : {
                            backgroundColor: "var(--bg-subtle)",
                            borderColor: "var(--border-soft)",
                          }
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <a
              href="/api/export/ics"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold border"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
              }}
            >
              <Download className="w-4 h-4" />
              Unduh kalender (.ics)
            </a>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-2xl text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--primary)" }}
            >
              {saving ? "Menyimpan..." : "Simpan pengaturan"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
