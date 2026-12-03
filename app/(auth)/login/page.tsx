"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal masuk");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setError("Gagal memuat akun demo.");
      }
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div
        className="w-full max-w-md rounded-[24px] p-6 md:p-8 border shadow-sm"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-soft)",
        }}
      >
        <div className="mb-6">
          <div className="bg-white rounded-2xl px-4 py-3 border border-[#e2e0f5] inline-block mb-3">
            <img
              src="/logo.png"
              alt="CampusFlow — Agenda Mahasiswa"
              className="h-12 w-auto object-contain"
            />
          </div>
          <h1 className="text-xl font-extrabold">Masuk ke akun Anda</h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
            Pengingat tugas, kuliah, dan bot Telegram otomatis
          </p>
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-2xl text-sm font-medium bg-red-500/10 text-[#E24B4A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rina@kampus.ac.id"
              className="w-full px-4 py-3 rounded-2xl border text-sm outline-none focus:ring-2 focus:ring-[#378ADD]/40"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Kata sandi</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-4 py-3 rounded-2xl border text-sm outline-none focus:ring-2 focus:ring-[#378ADD]/40"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <span>{loading ? "Memproses..." : "Masuk akun"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1" style={{ backgroundColor: "var(--border-soft)" }} />
          <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
            atau coba cepat
          </span>
          <div className="h-px flex-1" style={{ backgroundColor: "var(--border-soft)" }} />
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading}
          className="w-full py-3 rounded-2xl font-bold text-sm border flex items-center justify-center gap-2 transition hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: "var(--primary-soft)",
            borderColor: "var(--border-soft)",
            color: "var(--primary)",
          }}
        >
          <Sparkles className="w-4 h-4" />
          <span>Coba akun demo (Rina)</span>
        </button>

        <p
          className="text-center text-xs mt-6"
          style={{ color: "var(--text-secondary)" }}
        >
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-bold hover:underline"
            style={{ color: "var(--primary)" }}
          >
            Daftar sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
