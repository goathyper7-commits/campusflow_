import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { getWibParts } from "./time";

export const SESSION_COOKIE = "campusflow_session";

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.CRON_SECRET ||
    "campusflow-fallback-dev-secret-2026"
  );
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function createSessionToken(userId: string): string {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 hari
  const payload = Buffer.from(JSON.stringify({ userId, exp })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { userId: string } | null {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(payload)
      .digest("base64url");
    if (
      sig.length !== expectedSig.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))
    ) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { userId: string; exp: number };
    if (!decoded.userId || decoded.exp < Date.now()) {
      return null;
    }
    return { userId: decoded.userId };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string) {
  const token = createSessionToken(userId);
  const isHttps =
    process.env.APP_URL?.startsWith("https://") ||
    Boolean(process.env.VERCEL);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const verified = verifySessionToken(token);
  if (!verified) return null;

  const user = await prisma.user.findUnique({
    where: { id: verified.userId },
    select: {
      id: true,
      email: true,
      name: true,
      telegramChatId: true,
      timezone: true,
      themeColor: true,
      darkMode: true,
      streakDays: true,
      lastActiveDate: true,
      dailySummaryEnabled: true,
      createdAt: true,
    },
  });

  if (!user) return null;

  // Perbarui streak harian secara otomatis saat pengguna membuka aplikasi
  const todayKey = getWibParts().dateKey;
  if (user.lastActiveDate !== todayKey) {
    const yesterdayKey = getWibParts(
      new Date(Date.now() - 86400000)
    ).dateKey;
    const nextStreak =
      user.lastActiveDate === yesterdayKey ? user.streakDays + 1 : 1;

    await prisma.user
      .update({
        where: { id: user.id },
        data: {
          streakDays: nextStreak,
          lastActiveDate: todayKey,
        },
      })
      .catch(() => {});

    return {
      ...user,
      streakDays: nextStreak,
      lastActiveDate: todayKey,
    };
  }

  return user;
}

export const DEFAULT_REMINDER_RULES = [
  { type: "task", offsetMinutes: 1440, enabled: true }, // H-1 hari
  { type: "task", offsetMinutes: 180, enabled: true }, // H-3 jam
  { type: "task", offsetMinutes: 60, enabled: true }, // H-1 jam
  { type: "course", offsetMinutes: 30, enabled: true }, // 30 menit sebelum kuliah
  { type: "activity", offsetMinutes: 60, enabled: true }, // 1 jam sebelum aktivitas
  { type: "activity", offsetMinutes: 15, enabled: true }, // 15 menit sebelum aktivitas
  { type: "daily", offsetMinutes: 390, enabled: true }, // 06.30 WIB (6*60 + 30)
];
