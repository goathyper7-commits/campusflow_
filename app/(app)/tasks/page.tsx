import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TasksClient } from "@/components/TasksClient";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [tasks, courses] = await Promise.all([
    prisma.task.findMany({
      where: { userId: user.id },
      include: { course: true },
      orderBy: [{ status: "asc" }, { deadlineAt: "asc" }],
    }),
    prisma.course.findMany({
      where: { userId: user.id },
      orderBy: { name: "asc" },
    }),
  ]);

  const serialized = tasks.map((t) => ({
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
    <TasksClient
      initialTasks={serialized}
      courses={courses.map((c) => ({ id: c.id, name: c.name, color: c.color }))}
    />
  );
}
