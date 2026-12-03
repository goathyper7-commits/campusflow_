import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const courses = await prisma.course.findMany({
    where: { userId: user.id },
    include: { schedules: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ courses });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const body = (await request.json()) as {
    name?: string;
    color?: string;
    lecturer?: string;
  };

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json(
      { error: "Nama mata kuliah wajib diisi." },
      { status: 400 }
    );
  }

  const course = await prisma.course.create({
    data: {
      userId: user.id,
      name,
      color: body.color || "biru",
      lecturer: body.lecturer?.trim() || null,
    },
    include: { schedules: true },
  });

  return NextResponse.json({ course }, { status: 201 });
}
