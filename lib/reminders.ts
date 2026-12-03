import { prisma } from "./db";
import {
  formatActivityReminderMessage,
  formatCourseReminderMessage,
  formatTaskReminderMessage,
  sendTelegramMessage,
} from "./telegram";
import {
  formatWibDateFull,
  formatWibTime,
  getWibParts,
  timeToMinutes,
} from "./time";

export interface CronRunResult {
  checkedAt: string;
  sentCount: number;
  details: string[];
}

async function hasNotificationBeenSent(
  refType: string,
  refId: string,
  ruleId: string
): Promise<boolean> {
  const existing = await prisma.notification.findUnique({
    where: {
      refType_refId_ruleId: { refType, refId, ruleId },
    },
  });
  return Boolean(existing);
}

async function recordNotification(
  userId: string,
  refType: string,
  refId: string,
  ruleId: string
) {
  await prisma.notification
    .create({
      data: { userId, refType, refId, ruleId },
    })
    .catch(() => {});
}

export async function runReminderCron(
  now: Date = new Date()
): Promise<CronRunResult> {
  const nowParts = getWibParts(now);
  const nowMinutesToday = nowParts.hour * 60 + nowParts.minute;
  const details: string[] = [];
  let sentCount = 0;

  const users = await prisma.user.findMany({
    where: {
      telegramChatId: { not: null },
    },
    include: {
      reminderRules: { where: { enabled: true } },
      courses: { include: { schedules: true } },
      tasks: {
        where: { status: { not: "done" } },
        include: { course: true },
      },
      activities: {
        where: {
          startAt: {
            gte: new Date(now.getTime() - 15 * 60000),
            lte: new Date(now.getTime() + 24 * 60 * 60000),
          },
        },
      },
    },
  });

  for (const user of users) {
    const chatId = user.telegramChatId;
    if (!chatId) continue;

    // 1. Pengingat Tugas berdasarkan aturan (H-1 hari, H-3 jam, H-1 jam)
    const taskRules = user.reminderRules.filter((r) => r.type === "task");
    for (const task of user.tasks) {
      if (task.snoozeUntil && task.snoozeUntil.getTime() > now.getTime()) {
        continue;
      }
      const diffMinutes = (task.deadlineAt.getTime() - now.getTime()) / 60000;

      for (const rule of taskRules) {
        if (diffMinutes <= rule.offsetMinutes && diffMinutes > -120) {
          const alreadySent = await hasNotificationBeenSent(
            "task",
            task.id,
            rule.id
          );
          if (!alreadySent) {
            const msg = formatTaskReminderMessage({
              taskId: task.id,
              title: task.title,
              courseName: task.course?.name,
              courseColor: task.course?.color,
              deadlineAt: task.deadlineAt,
              now,
            });
            const res = await sendTelegramMessage(chatId, msg.text, msg.keyboard);
            if (res.ok) {
              await recordNotification(user.id, "task", task.id, rule.id);
              sentCount++;
              details.push(`Tugas "${task.title}" -> ${user.name}`);
            }
          }
        }
      }

      // Pengulangan tiap 2 jam setelah melewati H-1 (jika belum selesai & ada rule task)
      if (
        taskRules.length > 0 &&
        diffMinutes <= 1440 &&
        diffMinutes > 0 &&
        !task.snoozeUntil
      ) {
        const latestNotif = await prisma.notification.findFirst({
          where: { userId: user.id, refType: "task", refId: task.id },
          orderBy: { sentAt: "desc" },
        });
        if (latestNotif) {
          const hoursSinceLast =
            (now.getTime() - latestNotif.sentAt.getTime()) / 3600000;
          if (hoursSinceLast >= 2) {
            // Gunakan slot 2-jam sebagai refId agar tidak dobel pada jendela yang sama
            const slotKey = `${task.id}:repeat:${Math.floor(now.getTime() / (2 * 3600000))}`;
            const fallbackRuleId = taskRules[0].id;
            const alreadyRepeat = await hasNotificationBeenSent(
              "task_repeat",
              slotKey,
              fallbackRuleId
            );
            if (!alreadyRepeat) {
              const msg = formatTaskReminderMessage({
                taskId: task.id,
                title: task.title,
                courseName: task.course?.name,
                courseColor: task.course?.color,
                deadlineAt: task.deadlineAt,
                now,
              });
              const res = await sendTelegramMessage(
                chatId,
                msg.text,
                msg.keyboard
              );
              if (res.ok) {
                await recordNotification(
                  user.id,
                  "task_repeat",
                  slotKey,
                  fallbackRuleId
                );
                sentCount++;
                details.push(`Ulang tugas "${task.title}" -> ${user.name}`);
              }
            }
          }
        }
      }
    }

    // 2. Pengingat Kuliah hari ini (default 30 menit sebelum mulai)
    const courseRules = user.reminderRules.filter((r) => r.type === "course");
    for (const course of user.courses) {
      for (const sched of course.schedules) {
        if (sched.dayOfWeek !== nowParts.dayOfWeek) continue;
        const startMinutes = timeToMinutes(sched.startTime);
        const diffMin = startMinutes - nowMinutesToday;

        for (const rule of courseRules) {
          if (diffMin <= rule.offsetMinutes && diffMin >= 0) {
            const refId = `${sched.id}:${nowParts.dateKey}`;
            const alreadySent = await hasNotificationBeenSent(
              "schedule",
              refId,
              rule.id
            );
            if (!alreadySent) {
              const text = formatCourseReminderMessage({
                courseName: course.name,
                courseColor: course.color,
                startTime: sched.startTime,
                endTime: sched.endTime,
                room: sched.room,
              });
              const res = await sendTelegramMessage(chatId, text);
              if (res.ok) {
                await recordNotification(
                  user.id,
                  "schedule",
                  refId,
                  rule.id
                );
                sentCount++;
                details.push(`Kuliah "${course.name}" -> ${user.name}`);
              }
            }
          }
        }
      }
    }

    // 3. Pengingat Aktivitas (1 jam dan 15 menit sebelum mulai)
    const activityRules = user.reminderRules.filter(
      (r) => r.type === "activity"
    );
    for (const act of user.activities) {
      const diffMin = (act.startAt.getTime() - now.getTime()) / 60000;
      for (const rule of activityRules) {
        if (diffMin <= rule.offsetMinutes && diffMin >= 0) {
          const alreadySent = await hasNotificationBeenSent(
            "activity",
            act.id,
            rule.id
          );
          if (!alreadySent) {
            const text = formatActivityReminderMessage({
              title: act.title,
              startAt: act.startAt,
              location: act.location,
            });
            const res = await sendTelegramMessage(chatId, text);
            if (res.ok) {
              await recordNotification(
                user.id,
                "activity",
                act.id,
                rule.id
              );
              sentCount++;
              details.push(`Aktivitas "${act.title}" -> ${user.name}`);
            }
          }
        }
      }
    }

    // 4. Ringkasan harian pukul 06.30 WIB
    const dailyRule = user.reminderRules.find((r) => r.type === "daily");
    if (
      user.dailySummaryEnabled &&
      dailyRule &&
      nowMinutesToday >= dailyRule.offsetMinutes &&
      nowMinutesToday <= dailyRule.offsetMinutes + 15
    ) {
      const refId = `daily:${nowParts.dateKey}`;
      const alreadySent = await hasNotificationBeenSent(
        "daily",
        refId,
        dailyRule.id
      );
      if (!alreadySent) {
        const todayClasses = user.courses
          .flatMap((c) =>
            c.schedules
              .filter((s) => s.dayOfWeek === nowParts.dayOfWeek)
              .map((s) => ({
                startTime: s.startTime,
                name: c.name,
                room: s.room,
              }))
          )
          .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

        const activeTasks = user.tasks
          .slice()
          .sort((a, b) => a.deadlineAt.getTime() - b.deadlineAt.getTime())
          .slice(0, 5);

        const lines: string[] = [
          `Ringkasan pagi, ${user.name}`,
          `${formatWibDateFull(now)}`,
          "",
          `Kuliah hari ini (${todayClasses.length}):`,
          ...(todayClasses.length > 0
            ? todayClasses.map(
                (c) =>
                  `- ${c.startTime.replace(":", ".")} ${c.name}${c.room ? ` (${c.room})` : ""}`
              )
            : ["- Tidak ada jadwal kuliah"]),
          "",
          `Tugas aktif (${user.tasks.length}):`,
          ...(activeTasks.length > 0
            ? activeTasks.map(
                (t) =>
                  `- ${t.title} · ${formatWibDateFull(t.deadlineAt)} ${formatWibTime(t.deadlineAt)}`
              )
            : ["- Semua tugas selesai"]),
        ];

        const res = await sendTelegramMessage(chatId, lines.join("\n"));
        if (res.ok) {
          await recordNotification(user.id, "daily", refId, dailyRule.id);
          sentCount++;
          details.push(`Ringkasan harian -> ${user.name}`);
        }
      }
    }
  }

  return {
    checkedAt: now.toISOString(),
    sentCount,
    details,
  };
}
