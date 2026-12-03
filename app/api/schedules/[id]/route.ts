import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }
  const { id } = await context.params;
  const existing = await prisma.schedule.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Jadwal tidak ditemukan" }, { status: 404 });
  }

  const body = (await request.json()) as {
    courseId?: string;
    dayOfWeek?: number;
    startTime?: string;
    endTime?: string;
    room?: string | null;
  };

  if (body.courseId && body.courseId !== existing.courseId) {
    const course = await prisma.course.findFirst({
      where: { id: body.courseId, userId: user.id },
    });
    if (!course) {
      return NextResponse.json({ error: "Mata kuliah tidak valid" }, { status: 404 });
    }
  }

  const schedule = await prisma.schedule.update({
    where: { id },
    data: {
      courseId: body.courseId ?? existing.courseId,
      dayOfWeek: body.dayOfWeek !== undefined ? Number(body.dayOfWeek) : existing.dayOfWeek,
      startTime: body.startTime ?? existing.startTime,
      endTime: body.endTime ?? existing.endTime,
      room: body.room !== undefined ? body.room?.trim() || null : existing.room,
    },
    include: { course: true },
  });

  return NextResponse.json({ schedule });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }
  const { id } = await context.params;
  const existing = await prisma.schedule.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Jadwal tidak ditemukan" }, { status: 404 });
  }

  await prisma.schedule.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
