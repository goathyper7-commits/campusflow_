import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const [tasks, activities] = await Promise.all([
    prisma.task.findMany({
      where: { userId: user.id, status: { not: "done" } },
      include: { course: true },
    }),
    prisma.activity.findMany({
      where: { userId: user.id },
    }),
  ]);

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CampusFlow//Agenda Mahasiswa//ID",
    "CALSCALE:GREGORIAN",
  ];

  for (const t of tasks) {
    const start = new Date(t.deadlineAt.getTime() - 30 * 60000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:task-${t.id}@campusflow.id`,
      `DTSTAMP:${toIcsUtc(new Date())}`,
      `DTSTART:${toIcsUtc(start)}`,
      `DTEND:${toIcsUtc(t.deadlineAt)}`,
      `SUMMARY:[Tugas] ${t.title}${t.course ? ` (${t.course.name})` : ""}`,
      "END:VEVENT"
    );
  }

  for (const a of activities) {
    const end = a.endAt ?? new Date(a.startAt.getTime() + 60 * 60000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:activity-${a.id}@campusflow.id`,
      `DTSTAMP:${toIcsUtc(new Date())}`,
      `DTSTART:${toIcsUtc(a.startAt)}`,
      `DTEND:${toIcsUtc(end)}`,
      `SUMMARY:${a.title}`,
      ...(a.location ? [`LOCATION:${a.location}`] : []),
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");

  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="campusflow-agenda.ics"',
    },
  });
}
