import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_REMINDER_RULES } from "../lib/auth";
import { getWibParts, parseWibInputToUtc } from "../lib/time";

const prisma = new PrismaClient();

export async function seedDemoUser(client: PrismaClient = prisma) {
  const existing = await client.user.findUnique({
    where: { email: "rina@campusflow.id" },
  });
  if (existing) return existing;

  const passwordHash = await bcrypt.hash("campusflow123", 10);
  const now = new Date();
  const today = getWibParts(now);

  const user = await client.user.create({
    data: {
      email: "rina@campusflow.id",
      passwordHash,
      name: "Rina",
      timezone: "Asia/Jakarta",
      themeColor: "biru",
      streakDays: 7,
      lastActiveDate: today.dateKey,
      dailySummaryEnabled: true,
      reminderRules: {
        create: DEFAULT_REMINDER_RULES,
      },
    },
  });

  const basisData = await client.course.create({
    data: {
      userId: user.id,
      name: "Basis Data",
      color: "biru",
      lecturer: "Dr. Hendra Wijaya",
      schedules: {
        create: [
          {
            dayOfWeek: today.dayOfWeek >= 1 && today.dayOfWeek <= 6 ? today.dayOfWeek : 3,
            startTime: "08:00",
            endTime: "09:40",
            room: "Lab 2",
          },
          {
            dayOfWeek: 1,
            startTime: "10:00",
            endTime: "11:40",
            room: "Lab 2",
          },
        ],
      },
    },
  });

  const statistika = await client.course.create({
    data: {
      userId: user.id,
      name: "Statistika",
      color: "ungu",
      lecturer: "Prof. Ratna Sari",
      schedules: {
        create: [
          {
            dayOfWeek: today.dayOfWeek >= 1 && today.dayOfWeek <= 6 ? today.dayOfWeek : 3,
            startTime: "10:00",
            endTime: "11:40",
            room: "B204",
          },
          {
            dayOfWeek: 4,
            startTime: "08:00",
            endTime: "09:40",
            room: "B204",
          },
        ],
      },
    },
  });

  const pancasila = await client.course.create({
    data: {
      userId: user.id,
      name: "Pancasila",
      color: "hijau",
      lecturer: "Drs. Budi Santoso",
      schedules: {
        create: [
          {
            dayOfWeek: today.dayOfWeek >= 1 && today.dayOfWeek <= 6 ? today.dayOfWeek : 3,
            startTime: "13:00",
            endTime: "14:40",
            room: "A101",
          },
        ],
      },
    },
  });

  const pemrogramanWeb = await client.course.create({
    data: {
      userId: user.id,
      name: "Pemrograman Web",
      color: "aqua",
      lecturer: "Ibu Maya Putri, M.Kom",
      schedules: {
        create: [
          { dayOfWeek: 2, startTime: "09:00", endTime: "11:30", room: "Lab 1" },
          { dayOfWeek: 5, startTime: "13:30", endTime: "15:10", room: "Lab 3" },
        ],
      },
    },
  });

  const pad = (n: number) => String(n).padStart(2, "0");
  const plusDays = (days: number, time = "23:59") => {
    const d = getWibParts(new Date(now.getTime() + days * 86400000));
    return parseWibInputToUtc(`${d.year}-${pad(d.month + 1)}-${pad(d.day)}T${time}`);
  };

  await client.task.createMany({
    data: [
      {
        userId: user.id,
        courseId: basisData.id,
        title: "Laporan praktikum normalisasi",
        deadlineAt: plusDays(0, "23:59"),
        status: "in_progress",
      },
      {
        userId: user.id,
        courseId: statistika.id,
        title: "Quiz bab 4 distribusi probabilitas",
        deadlineAt: plusDays(1, "18:00"),
        status: "pending",
      },
      {
        userId: user.id,
        courseId: pancasila.id,
        title: "Makalah kelompok studi kasus",
        deadlineAt: plusDays(4, "21:00"),
        status: "pending",
      },
      {
        userId: user.id,
        courseId: pemrogramanWeb.id,
        title: "Deploy API REST CampusFlow",
        deadlineAt: plusDays(2, "23:59"),
        status: "in_progress",
      },
      {
        userId: user.id,
        courseId: basisData.id,
        title: "Install PostgreSQL lokal",
        deadlineAt: plusDays(-1, "17:00"),
        status: "done",
      },
      {
        userId: user.id,
        courseId: statistika.id,
        title: "Latihan soal regresi linear",
        deadlineAt: plusDays(-2, "20:00"),
        status: "done",
      },
    ],
  });

  await client.activity.createMany({
    data: [
      {
        userId: user.id,
        title: "Rapat himpunan divisi acara",
        startAt: plusDays(0, "16:00"),
        endAt: plusDays(0, "17:30"),
        location: "Sekretariat HIMA",
      },
      {
        userId: user.id,
        title: "Latihan futsal antar fakultas",
        startAt: plusDays(2, "18:30"),
        endAt: plusDays(2, "20:00"),
        location: "GOR Kampus",
      },
    ],
  });

  return user;
}

if (require.main === module) {
  seedDemoUser()
    .then(() => {
      console.log("Seed demo user Rina berhasil.");
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
