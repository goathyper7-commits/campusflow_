import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseWibInputToUtc } from "@/lib/time";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }
  const { id } = await context.params;

  const existing = await prisma.task.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
  }

  const body = (await request.json()) as {
    title?: string;
    courseId?: string | null;
    deadlineAt?: string;
    status?: string;
    notes?: string | null;
  };

  let courseId = existing.courseId;
  if (body.courseId !== undefined) {
    if (!body.courseId) {
      courseId = null;
    } else {
      const course = await prisma.course.findFirst({
        where: { id: body.courseId, userId: user.id },
      });
      if (course) courseId = course.id;
    }
  }

  const task = await prisma.task.update({
    where: { id },
    data: {
      title: body.title?.trim() || existing.title,
      courseId,
      notes: body.notes !== undefined ? body.notes?.trim() || null : existing.notes,
      deadlineAt: body.deadlineAt
        ? parseWibInputToUtc(body.deadlineAt)
        : existing.deadlineAt,
      status: body.status ?? existing.status,
    },
    include: { course: true },
  });

  return NextResponse.json({ task });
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

  const existing = await prisma.task.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
  }

  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
