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
  const existing = await prisma.course.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Mata kuliah tidak ditemukan" }, { status: 404 });
  }

  const body = (await request.json()) as {
    name?: string;
    color?: string;
    lecturer?: string | null;
  };

  const course = await prisma.course.update({
    where: { id },
    data: {
      name: body.name?.trim() || existing.name,
      color: body.color ?? existing.color,
      lecturer:
        body.lecturer !== undefined ? body.lecturer?.trim() || null : existing.lecturer,
    },
  });

  return NextResponse.json({ course });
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
  const existing = await prisma.course.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Mata kuliah tidak ditemukan" }, { status: 404 });
  }

  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
