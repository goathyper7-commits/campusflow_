import { getCourseColor } from "./colors";
import { formatWibDateFull, formatWibTime, getDeadlineBadge } from "./time";

export interface TelegramButton {
  text: string;
  callback_data: string;
}

export async function sendTelegramMessage(
  chatId: string,
  text: string,
  inlineKeyboard?: TelegramButton[][]
): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.info(`[Telegram Simulasi -> ${chatId}]\n${text}`);
    return { ok: true };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          reply_markup: inlineKeyboard
            ? { inline_keyboard: inlineKeyboard }
            : undefined,
        }),
      }
    );

    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: body };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string
) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text,
    }),
  }).catch(() => {});
}

export async function editTelegramMessageText(
  chatId: string,
  messageId: number,
  text: string
) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      text,
    }),
  }).catch(() => {});
}

export function formatTaskReminderMessage(params: {
  taskId: string;
  title: string;
  courseName?: string | null;
  courseColor?: string | null;
  deadlineAt: Date;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const diffHours = (params.deadlineAt.getTime() - now.getTime()) / 3600000;
  const urgencyTag =
    diffHours <= 24 ? "[MERAH]" : diffHours <= 48 ? "[KUNING]" : "[INFO]";
  const colorMeta = getCourseColor(params.courseColor);
  const badge = getDeadlineBadge(params.deadlineAt, "pending", now);
  const courseLabel = params.courseName ? ` (${params.courseName})` : "";

  const text = [
    `${urgencyTag} Pengingat tugas`,
    `${colorMeta.emoji} ${params.title}${courseLabel}`,
    `Jatuh tempo ${badge.label} (${formatWibDateFull(params.deadlineAt)} pukul ${formatWibTime(params.deadlineAt)} WIB)`,
  ].join("\n");

  const keyboard: TelegramButton[][] = [
    [
      { text: "Selesai", callback_data: `task_done:${params.taskId}` },
      {
        text: "Ingatkan 1 jam lagi",
        callback_data: `task_snooze:${params.taskId}`,
      },
    ],
  ];

  return { text, keyboard };
}

export function formatCourseReminderMessage(params: {
  courseName: string;
  courseColor?: string | null;
  startTime: string;
  endTime: string;
  room?: string | null;
}) {
  const colorMeta = getCourseColor(params.courseColor);
  const roomLine = params.room ? `Ruang: ${params.room}` : "Cek ruang kelas";
  return [
    `${colorMeta.emoji} Kuliah dimulai sebentar lagi`,
    `${params.courseName}`,
    `Pukul ${params.startTime.replace(":", ".")} – ${params.endTime.replace(":", ".")} WIB`,
    roomLine,
  ].join("\n");
}

export function formatActivityReminderMessage(params: {
  title: string;
  startAt: Date;
  location?: string | null;
}) {
  const locLine = params.location ? `Lokasi: ${params.location}` : "";
  return [
    `🟠 Pengingat aktivitas`,
    `${params.title}`,
    `Pukul ${formatWibTime(params.startAt)} WIB`,
    locLine,
  ]
    .filter(Boolean)
    .join("\n");
}
