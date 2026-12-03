"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckSquare,
  Flame,
  Home,
  LogOut,
  Send,
  Settings,
  Sparkles,
} from "lucide-react";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  telegramChatId: string | null;
  themeColor: string;
  darkMode: string;
  streakDays: number;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Beranda", icon: Home },
  { href: "/tasks", label: "Tugas", icon: CheckSquare },
  { href: "/activities", label: "Aktivitas", icon: Sparkles },
  { href: "/schedule", label: "Jadwal", icon: CalendarDays },
  { href: "/settings", label: "Atur", icon: Settings },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", user.themeColor || "biru");

    const applyDark = (isDark: boolean) => {
      root.classList.toggle("dark", isDark);
    };

    if (user.darkMode === "dark") {
      applyDark(true);
    } else if (user.darkMode === "light") {
      applyDark(false);
    } else {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      applyDark(media.matches);
      const handler = (e: MediaQueryListEvent) => applyDark(e.matches);
      media.addEventListener("change", handler);
      return () => media.removeEventListener("change", handler);
    }
  }, [user.darkMode, user.themeColor]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen pb-24 md:pb-8 md:pl-64 transition-colors">
      {/* Sidebar Desktop */}
      <aside
        className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-64 p-4 border-r"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        <Link href="/dashboard" className="block mb-4">
          <div className="bg-white rounded-2xl px-3 py-2.5 border border-[#e2e0f5] shadow-2xs">
            <img
              src="/logo.png"
              alt="CampusFlow — Agenda Mahasiswa"
              className="w-full h-auto object-contain"
            />
          </div>
        </Link>

        <nav className="flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl font-medium text-sm transition-all"
                style={{
                  backgroundColor: active ? "var(--primary-soft)" : "transparent",
                  color: active ? "var(--primary)" : "var(--text-secondary)",
                }}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          className="p-3.5 rounded-2xl mb-3 space-y-2 border"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderColor: "var(--border-soft)",
          }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Flame className="w-4 h-4 text-[#EF9F27]" />
              {user.streakDays} hari beruntun
            </span>
          </div>
          <Link
            href="/settings"
            className="flex items-center gap-2 text-xs font-medium"
            style={{
              color: user.telegramChatId ? "var(--safe)" : "var(--text-secondary)",
            }}
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {user.telegramChatId ? "Bot Telegram aktif" : "Hubungkan Telegram"}
            </span>
          </Link>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition hover:opacity-80 cursor-pointer"
          style={{ color: "var(--text-secondary)" }}
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar akun</span>
        </button>
      </aside>

      {/* Top Bar Mobile */}
      <header
        className="md:hidden sticky top-0 z-30 border-b px-4 py-2.5 flex items-center justify-between backdrop-blur-md"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        <Link href="/dashboard" className="inline-flex items-center bg-white rounded-xl px-2.5 py-1 border border-[#e2e0f5]">
          <img
            src="/logo.png"
            alt="CampusFlow"
            className="h-7 w-auto object-contain"
          />
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EF9F27]/15 text-[#B4690E]">
            <Flame className="w-3.5 h-3.5 text-[#EF9F27]" />
            {user.streakDays}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pt-4 md:px-8 md:pt-7">
        {children}
      </main>

      {/* Bottom Navigation Mobile */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t px-2 py-2 flex items-center justify-around backdrop-blur-md"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl text-[11px] font-semibold transition-all"
              style={{
                backgroundColor: active ? "var(--primary-soft)" : "transparent",
                color: active ? "var(--primary)" : "var(--text-secondary)",
              }}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
