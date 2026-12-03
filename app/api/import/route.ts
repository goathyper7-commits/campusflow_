import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseAnnouncementText, parseScheduleCsv } from "@/lib/parser";
import { parseWibInputToUtc } from "@/lib/time";
import { COURSE_COLOR_LIST } from "@/lib/colors";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const body = (await request.json()) as {
    mode?: "schedule_csv" | "announcement_preview" | "announcement_commit";
    text?: string;
    tasks?: Array<{
      title: string;
      courseName?: string;
      deadlineIso: string;
      notes?: string;
    }>;
  };

  if (body.mode === "schedule_csv") {
    const rows = parseScheduleCsv(body.text || "");
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada baris jadwal yang valid pada teks CSV." },
        { status: 400 }
      );
    }

    const existingCourses = await prisma.course.findMany({
      where: { userId: user.id },
    });
    const courseMap = new Map(
      existingCourses.map((c) => [c.name.toLowerCase(), c])
    );

    let createdCourses = 0;
    let createdSchedules = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const key = row.courseName.toLowerCase();
      let course = courseMap.get(key);

      if (!course) {
        const fallbackColor =
          COURSE_COLOR_LIST[(existingCourses.length + createdCourses) % COURSE_COLOR_LIST.length].key;
        course = await prisma.course.create({
          data: {
            userId: user.id,
            name: row.courseName,
            color: row.color || fallbackColor,
            lecturer: row.lecturer || null,
          },
        });
        courseMap.set(key, course);
        createdCourses++;
      }

      await prisma.schedule.create({
        data: {
          courseId: course.id,
          dayOfWeek: row.dayOfWeek,
          startTime: row.startTime,
          endTime: row.endTime,
          room: row.room || null,
        },
      });
      createdSchedules++;
    }

    return NextResponse.json({
      createdCourses,
      createdSchedules,
    });
  }

  if (body.mode === "announcement_preview") {
    const courses = await prisma.course.findMany({
      where: { userId: user.id },
      select: { name: true },
    });
    const items = await parseAnnouncementText(
      body.text || "",
      courses.map((c) => c.name)
    );
    return NextResponse.json({ items });
  }

  if (body.mode === "announcement_commit") {
    const items = body.tasks || [];
    if (items.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada tugas untuk disimpan." },
        { status: 400 }
      );
    }

    const courses = await prisma.course.findMany({
      where: { userId: user.id },
    });
    const courseMap = new Map(courses.map((c) => [c.name.toLowerCase(), c]));

    let created = 0;
    for (const item of items) {
      const matched = item.courseName
        ? courseMap.get(item.courseName.toLowerCase())
        : undefined;

      await prisma.task.create({
        data: {
          userId: user.id,
          courseId: matched?.id ?? null,
          title: item.title.trim(),
          notes: item.notes?.trim() || null,
          deadlineAt: parseWibInputToUtc(item.deadlineIso),
          status: "pending",
        },
      });
      created++;
    }

    return NextResponse.json({ created });
  }

  return NextResponse.json({ error: "Mode import tidak dikenal" }, { status: 400 });
}
