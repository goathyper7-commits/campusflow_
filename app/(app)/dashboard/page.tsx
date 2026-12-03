import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  formatWibDateFull,
  formatWibTime,
  getWibGreeting,
  getWibParts,
  isScheduleActiveNow,
  timeToMinutes,
} from "@/lib/time";
import { DashboardClient } from "@/components/DashboardClient";
import { TimelineItem } from "@/components/ScheduleBlock";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const now = new Date();
  const todayWib = getWibParts(now);

  const [tasks, courses, activities] = await Promise.all([
    prisma.task.findMany({
      where: { userId: user.id },
      include: { course: true },
      orderBy: { deadlineAt: "asc" },
    }),
    prisma.course.findMany({
      where: { userId: user.id },
      include: { schedules: true },
      orderBy: { name: "asc" },
    }),
    prisma.activity.findMany({
      where: { userId: user.id },
      orderBy: { startAt: "asc" },
    }),
  ]);

  const activeTasks = tasks.filter((t) => t.status !== "done");
  const urgent24h = activeTasks.filter(
    (t) => t.deadlineAt.getTime() - now.getTime() <= 24 * 3600000
  );

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const pendingCount = tasks.filter((t) => t.status === "pending").length;

  const todaySchedules = courses.flatMap((course) =>
    course.schedules
      .filter((s) => s.dayOfWeek === todayWib.dayOfWeek)
      .map((s) => ({
        id: `sched-${s.id}`,
        kind: "course" as const,
        title: course.name,
        startTime: s.startTime,
        endTime: s.endTime,
        subtitle: s.room,
        color: course.color,
        isCurrent: isScheduleActiveNow(s.dayOfWeek, s.startTime, s.endTime, now),
      }))
  );

  const todayActivities = activities
    .filter((a) => getWibParts(a.startAt).dateKey === todayWib.dateKey)
    .map((a) => {
      const startParts = getWibParts(a.startAt);
      const endParts = a.endAt ? getWibParts(a.endAt) : null;
      const nowMin = todayWib.hour * 60 + todayWib.minute;
      const startMin = startParts.hour * 60 + startParts.minute;
      const endMin = endParts
        ? endParts.hour * 60 + endParts.minute
        : startMin + 60;
      return {
        id: `act-${a.id}`,
        kind: "activity" as const,
        title: a.title,
        startTime: formatWibTime(a.startAt),
        endTime: a.endAt ? formatWibTime(a.endAt) : undefined,
        subtitle: a.location,
        color: "oranye",
        isCurrent: nowMin >= startMin && nowMin <= endMin,
      };
    });

  const todayTimeline: TimelineItem[] = [
    ...todaySchedules,
    ...todayActivities,
  ].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const upcomingActivities = activities.filter(
    (a) => a.startAt.getTime() >= now.getTime() - 3600000
  );

  const nearestTasks = activeTasks.slice(0, 5).map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    deadlineAt: t.deadlineAt.toISOString(),
    notes: t.notes,
    course: t.course
      ? { id: t.course.id, name: t.course.name, color: t.course.color }
      : null,
  }));

  return (
    <DashboardClient
      userName={user.name}
      streakDays={user.streakDays}
      telegramConnected={Boolean(user.telegramChatId)}
      greeting={getWibGreeting(now)}
      dateLabel={formatWibDateFull(now)}
      stats={{
        activeTasks: activeTasks.length,
        todayClasses: todaySchedules.length,
        urgent24h: urgent24h.length,
        upcomingActivities: upcomingActivities.length,
        doneCount,
        inProgressCount,
        pendingCount,
      }}
      nearestTasks={nearestTasks}
      todayTimeline={todayTimeline}
      courses={courses.map((c) => ({ id: c.id, name: c.name, color: c.color }))}
    />
  );
}
