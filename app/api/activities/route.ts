import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseWibInputToUtc } from "@/lib/time";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const activities = await prisma.activity.findMany({
    where: { userId: user.id },
    orderBy: { startAt: "asc" },
  });

  return NextResponse.json({ activities });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const body = (await request.json()) as {
    title?: string;
    startAt?: string;
    endAt?: string | null;
    location?: string | null;
  };

  const title = body.title?.trim();
  if (!title || !body.startAt) {
    return NextResponse.json(
      { error: "Judul aktivitas dan waktu mulai wajib diisi." },
      { status: 400 }
    );
  }

  const activity = await prisma.activity.create({
    data: {
      userId: user.id,
      title,
      startAt: parseWibInputToUtc(body.startAt),
      endAt: body.endAt ? parseWibInputToUtc(body.endAt) : null,
      location: body.location?.trim() || null,
    },
  });

  return NextResponse.json({ activity }, { status: 201 });
}
