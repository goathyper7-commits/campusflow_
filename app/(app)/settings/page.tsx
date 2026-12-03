import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [rules, activeLink] = await Promise.all([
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
  ]);

  return (
    <SettingsClient
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        telegramChatId: user.telegramChatId,
        themeColor: user.themeColor,
        darkMode: user.darkMode,
        dailySummaryEnabled: user.dailySummaryEnabled,
      }}
      rules={rules}
      initialLinkCode={activeLink?.code ?? null}
      botUsername={process.env.TELEGRAM_BOT_USERNAME || ""}
    />
  );
}
