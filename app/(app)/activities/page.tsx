import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActivitiesClient } from "@/components/ActivitiesClient";

export const dynamic = "force-dynamic";

export default async function ActivitiesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const activities = await prisma.activity.findMany({
    where: { userId: user.id },
    orderBy: { startAt: "asc" },
  });

  const serialized = activities.map((a) => ({
    id: a.id,
    title: a.title,
    startAt: a.startAt.toISOString(),
    endAt: a.endAt ? a.endAt.toISOString() : null,
    location: a.location,
  }));

  return <ActivitiesClient initialActivities={serialized} />;
}
