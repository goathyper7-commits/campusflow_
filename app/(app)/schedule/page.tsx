import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ScheduleClient } from "@/components/ScheduleClient";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const courses = await prisma.course.findMany({
    where: { userId: user.id },
    include: {
      schedules: {
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      },
    },
    orderBy: { name: "asc" },
  });

  return <ScheduleClient initialCourses={courses} />;
}
