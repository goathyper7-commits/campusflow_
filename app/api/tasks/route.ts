import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseWibInputToUtc } from "@/lib/time";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");
  const status = searchParams.get("status");

  const tasks = await prisma.task.findMany({
    where: {
      userId: user.id,
      ...(courseId ? { courseId } : {}),
      ...(status && status !== "all" ? { status } : {}),
    },
    include: { course: true },
    orderBy: [{ status: "asc" }, { deadlineAt: "asc" }],
  });

  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login" }, { status: 401 });
  }

  const body = (await request.json()) as {
    title?: string;
    courseId?: string | null;
    deadlineAt?: string;
    status?: string;
    notes?: string;
  };

  const title = body.title?.trim();
  if (!title || !body.deadlineAt) {
    return NextResponse.json(
      { error: "Judul tugas dan deadline wajib diisi." },
      { status: 400 }
    );
  }

  let courseId: string | null = null;
  if (body.courseId) {
    const course = await prisma.course.findFirst({
      where: { id: body.courseId, userId: user.id },
    });
    if (course) courseId = course.id;
  }

  const task = await prisma.task.create({
    data: {
      userId: user.id,
      courseId,
      title,
      notes: body.notes?.trim() || null,
      deadlineAt: parseWibInputToUtc(body.deadlineAt),
      status: body.status || "pending",
    },
    include: { course: true },
  });

  return NextResponse.json({ task }, { status: 201 });
}
