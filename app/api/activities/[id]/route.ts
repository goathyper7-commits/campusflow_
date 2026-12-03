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
  const existing = await prisma.activity.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Aktivitas tidak ditemukan" }, { status: 404 });
  }

  const body = (await request.json()) as {
    title?: string;
    startAt?: string;
    endAt?: string | null;
    location?: string | null;
  };

  const activity = await prisma.activity.update({
    where: { id },
    data: {
      title: body.title?.trim() || existing.title,
      startAt: body.startAt ? parseWibInputToUtc(body.startAt) : existing.startAt,
      endAt:
        body.endAt === undefined
          ? existing.endAt
          : body.endAt
            ? parseWibInputToUtc(body.endAt)
            : null,
      location:
        body.location !== undefined ? body.location?.trim() || null : existing.location,
    },
  });

  return NextResponse.json({ activity });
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
  const existing = await prisma.activity.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Aktivitas tidak ditemukan" }, { status: 404 });
  }

  await prisma.activity.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
