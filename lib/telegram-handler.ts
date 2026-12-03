import { prisma } from "@/lib/db";
import { parseIndonesianTaskHeuristic } from "@/lib/parser";
import {
  answerCallbackQuery,
  editTelegramMessageText,
  sendTelegramMessage,
} from "@/lib/telegram";
import {
  formatWibDateFull,
  formatWibTime,
  getDeadlineBadge,
  getWibParts,
  parseWibInputToUtc,
  timeToMinutes,
} from "@/lib/time";

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id: number;
    text?: string;
    chat: { id: number | string };
    from?: { first_name?: string };
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: {
      message_id: number;
      chat: { id: number | string };
      text?: string;
    };
  };
}

export async function handleTelegramUpdate(update: TelegramUpdate) {
  // 1. Tangani tombol inline ([ Selesai ] / [ Ingatkan 1 jam lagi ])
  if (update.callback_query) {
    const cb = update.callback_query;
    const data = cb.data || "";
    const chatId = cb.message ? String(cb.message.chat.id) : null;

    if (data.startsWith("task_done:") && chatId) {
      const taskId = data.replace("task_done:", "");
      const task = await prisma.task.findFirst({
        where: { id: taskId, user: { telegramChatId: chatId } },
      });
      if (task) {
        await prisma.task.update({
          where: { id: task.id },
          data: { status: "done", snoozeUntil: null },
        });
        await answerCallbackQuery(cb.id, "Tugas ditandai selesai.");
        if (cb.message) {
          await editTelegramMessageText(
            chatId,
            cb.message.message_id,
            `${cb.message.text || task.title}\n\nStatus: Selesai`
          );
        }
      } else {
        await answerCallbackQuery(cb.id, "Tugas tidak ditemukan.");
      }
      return;
    }

    if (data.startsWith("task_snooze:") && chatId) {
      const taskId = data.replace("task_snooze:", "");
      const task = await prisma.task.findFirst({
        where: { id: taskId, user: { telegramChatId: chatId } },
      });
      if (task) {
        const snoozeUntil = new Date(Date.now() + 60 * 60 * 1000);
        await prisma.task.update({
          where: { id: task.id },
          data: { snoozeUntil },
        });
        await answerCallbackQuery(cb.id, "Akan diingatkan 1 jam lagi.");
        if (cb.message) {
          await editTelegramMessageText(
            chatId,
            cb.message.message_id,
            `${cb.message.text || task.title}\n\nDitunda 1 jam (hingga ${formatWibTime(snoozeUntil)} WIB)`
          );
        }
      } else {
        await answerCallbackQuery(cb.id, "Tugas tidak ditemukan.");
      }
      return;
    }

    await answerCallbackQuery(cb.id);
    return;
  }

  // 2. Tangani pesan teks masuk
  const msg = update.message;
  if (!msg || !msg.text) return;

  const chatId = String(msg.chat.id);
  const text = msg.text.trim();

  // Perintah /start KODE
  if (text.startsWith("/start")) {
    const parts = text.split(/\s+/);
    const code = parts[1]?.trim().toUpperCase();

    if (!code) {
      await sendTelegramMessage(
        chatId,
        "Selamat datang di CampusFlow Bot.\nBuka halaman Atur di web CampusFlow untuk mendapatkan kode hubung, lalu kirim:\n/start KODE_ANDA"
      );
      return;
    }

    const link = await prisma.telegramLink.findUnique({
      where: { code },
      include: { user: true },
    });

    if (!link || link.usedAt || link.expiresAt < new Date()) {
      await sendTelegramMessage(
        chatId,
        "Kode tidak valid atau sudah kedaluwarsa. Buat kode baru di halaman Atur CampusFlow."
      );
      return;
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: link.userId },
        data: { telegramChatId: chatId },
      }),
      prisma.telegramLink.update({
        where: { id: link.id },
        data: { usedAt: new Date() },
      }),
    ]);

    await sendTelegramMessage(
      chatId,
      `Akun ${link.user.name} berhasil terhubung ke CampusFlow.\n\nPerintah tersedia:\n/hariini - Jadwal dan tugas hari ini\n/tugas - Daftar tugas aktif\nAtau ketik langsung: tugas basis data laporan besok 23.59`
    );
    return;
  }

  // Cari pengguna terhubung
  const user = await prisma.user.findUnique({
    where: { telegramChatId: chatId },
    include: {
      courses: { include: { schedules: true } },
    },
  });

  if (!user) {
    await sendTelegramMessage(
      chatId,
      "Akun Telegram ini belum terhubung ke CampusFlow. Buat kode di halaman Atur lalu kirim /start KODE."
    );
    return;
  }

  // Perintah /hariini
  if (text.startsWith("/hariini")) {
    const now = new Date();
    const today = getWibParts(now);

    const todayClasses = user.courses
      .flatMap((c) =>
        c.schedules
          .filter((s) => s.dayOfWeek === today.dayOfWeek)
          .map((s) => ({
            startTime: s.startTime,
            endTime: s.endTime,
            name: c.name,
            room: s.room,
          }))
      )
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    const activeTasks = await prisma.task.findMany({
      where: { userId: user.id, status: { not: "done" } },
      include: { course: true },
      orderBy: { deadlineAt: "asc" },
      take: 6,
    });

    const lines = [
      `Agenda ${formatWibDateFull(now)}`,
      "",
      `Kuliah hari ini (${todayClasses.length}):`,
      ...(todayClasses.length > 0
        ? todayClasses.map(
            (c) =>
              `- ${c.startTime.replace(":", ".")}–${c.endTime.replace(":", ".")} ${c.name}${c.room ? ` (${c.room})` : ""}`
          )
        : ["- Tidak ada jadwal kuliah hari ini"]),
      "",
      `Tugas aktif (${activeTasks.length}):`,
      ...(activeTasks.length > 0
        ? activeTasks.map((t) => {
            const badge = getDeadlineBadge(t.deadlineAt, t.status, now);
            return `- ${t.title}${t.course ? ` (${t.course.name})` : ""} · ${badge.label}`;
          })
        : ["- Semua tugas selesai"]),
    ];

    await sendTelegramMessage(chatId, lines.join("\n"));
    return;
  }

  // Perintah /tugas
  if (text.startsWith("/tugas")) {
    const now = new Date();
    const tasks = await prisma.task.findMany({
      where: { userId: user.id, status: { not: "done" } },
      include: { course: true },
      orderBy: { deadlineAt: "asc" },
      take: 15,
    });

    if (tasks.length === 0) {
      await sendTelegramMessage(chatId, "Tidak ada tugas aktif saat ini.");
      return;
    }

    const lines = [
      `Daftar tugas aktif (${tasks.length}):`,
      ...tasks.map((t, idx) => {
        const badge = getDeadlineBadge(t.deadlineAt, t.status, now);
        return `${idx + 1}. ${t.title}${t.course ? ` (${t.course.name})` : ""} — ${badge.label}`;
      }),
    ];

    await sendTelegramMessage(chatId, lines.join("\n"));
    return;
  }

  // Tambah tugas lewat chat natural: "tugas basis data laporan besok 23.59"
  if (/^tugas\s+/i.test(text)) {
    const parsed = parseIndonesianTaskHeuristic(
      text,
      user.courses.map((c) => c.name)
    );
    const first = parsed[0];
    if (!first) {
      await sendTelegramMessage(
        chatId,
        "Format belum terbaca. Contoh: tugas basis data laporan besok 23.59"
      );
      return;
    }

    const matchedCourse = first.courseName
      ? user.courses.find(
          (c) => c.name.toLowerCase() === first.courseName?.toLowerCase()
        )
      : undefined;

    const deadlineAt = parseWibInputToUtc(first.deadlineIso);
    await prisma.task.create({
      data: {
        userId: user.id,
        courseId: matchedCourse?.id ?? null,
        title: first.title,
        deadlineAt,
        status: "pending",
      },
    });

    await sendTelegramMessage(
      chatId,
      `Tugas ditambahkan:\n${first.title}${matchedCourse ? ` (${matchedCourse.name})` : ""}\nDeadline: ${formatWibDateFull(deadlineAt)} pukul ${formatWibTime(deadlineAt)} WIB`
    );
    return;
  }

  await sendTelegramMessage(
    chatId,
    "Perintah tidak dikenali.\nGunakan /hariini, /tugas, atau ketik: tugas <nama> <deadline>"
  );
}
