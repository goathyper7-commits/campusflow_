import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const schedules = await prisma.schedule.findMany({
    where: { course: { userId: user.id } },
    include: { course: true },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });

  return NextResponse.json({ schedules });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const body = (await request.json()) as {
    courseId?: string;
    dayOfWeek?: number;
    startTime?: string;
    endTime?: string;
    room?: string;
  };

  if (!body.courseId || !body.dayOfWeek || !body.startTime || !body.endTime) {
    return NextResponse.json(
      { error: "Mata kuliah, hari, jam mulai, dan jam selesai wajib diisi." },
      { status: 400 }
    );
  }

  const course = await prisma.course.findFirst({
    where: { id: body.courseId, userId: user.id },
  });
  if (!course) {
    return NextResponse.json({ error: "Mata kuliah tidak valid." }, { status: 404 });
  }

  const schedule = await prisma.schedule.create({
    data: {
      courseId: course.id,
      dayOfWeek: Number(body.dayOfWeek),
      startTime: body.startTime,
      endTime: body.endTime,
      room: body.room?.trim() || null,
    },
    include: { course: true },
  });

  return NextResponse.json({ schedule }, { status: 201 });
}
