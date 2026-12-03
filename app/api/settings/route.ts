import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendTelegramMessage } from "@/lib/telegram";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const [rules, activeLink, recentNotifications] = await Promise.all([
    prisma.reminderRule.findMany({
      where: { userId: user.id },
      orderBy: [{ type: "asc" }, { offsetMinutes: "desc" }],
    }),
    prisma.telegramLink.findFirst({
      where: {
        userId: user.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { expiresAt: "desc" },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { sentAt: "desc" },
      take: 10,
      include: { rule: true },
    }),
  ]);

  return NextResponse.json({
    user,
    rules,
    telegramLink: activeLink,
    botUsername: process.env.TELEGRAM_BOT_USERNAME || "",
    recentNotifications,
  });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const body = (await request.json()) as {
    action?: string;
    name?: string;
    themeColor?: string;
    darkMode?: string;
    dailySummaryEnabled?: boolean;
    ruleUpdates?: Array<{ id: string; enabled: boolean; offsetMinutes?: number }>;
  };

  if (body.action === "generate_telegram_code") {
    const code = `CF-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const link = await prisma.telegramLink.create({
      data: {
        userId: user.id,
        code,
        expiresAt,
      },
    });
    return NextResponse.json({ telegramLink: link });
  }

  if (body.action === "disconnect_telegram") {
    await prisma.user.update({
      where: { id: user.id },
      data: { telegramChatId: null },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "test_telegram") {
    if (!user.telegramChatId) {
      return NextResponse.json(
        { error: "Akun Telegram belum terhubung." },
        { status: 400 }
      );
    }
    const res = await sendTelegramMessage(
      user.telegramChatId,
      `Halo ${user.name}, ini pesan uji dari CampusFlow. Bot pengingat aktif.`
    );
    if (!res.ok) {
      return NextResponse.json(
        { error: res.error || "Gagal mengirim pesan uji." },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: body.name?.trim() || user.name,
      themeColor: body.themeColor ?? user.themeColor,
      darkMode: body.darkMode ?? user.darkMode,
      dailySummaryEnabled:
        body.dailySummaryEnabled !== undefined
          ? body.dailySummaryEnabled
          : user.dailySummaryEnabled,
    },
  });

  if (Array.isArray(body.ruleUpdates)) {
    for (const r of body.ruleUpdates) {
      await prisma.reminderRule.updateMany({
        where: { id: r.id, userId: user.id },
        data: {
          enabled: r.enabled,
          ...(r.offsetMinutes !== undefined
            ? { offsetMinutes: Number(r.offsetMinutes) }
            : {}),
        },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
