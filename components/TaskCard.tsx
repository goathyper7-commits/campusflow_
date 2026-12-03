"use client";

import React from "react";
import { Check } from "lucide-react";
import { getCourseColor } from "@/lib/colors";
import { getDeadlineBadge } from "@/lib/time";

export interface TaskCardItem {
  id: string;
  title: string;
  status: string;
  deadlineAt: string;
  notes?: string | null;
  course?: {
    id: string;
    name: string;
    color: string;
  } | null;
}

export function TaskCard({
  task,
  onToggleDone,
  onClick,
}: {
  task: TaskCardItem;
  onToggleDone: (task: TaskCardItem) => void;
  onClick?: (task: TaskCardItem) => void;
}) {
  const isDone = task.status === "done";
  const deadline = new Date(task.deadlineAt);
  const badge = getDeadlineBadge(deadline, task.status);
  const courseColor = getCourseColor(task.course?.color);

  const badgeStyle = (() => {
    switch (badge.urgency) {
      case "overdue":
      case "urgent":
        return {
          backgroundColor: "rgba(226, 75, 74, 0.14)",
          color: "var(--urgent)",
        };
      case "approaching":
        return {
          backgroundColor: "rgba(239, 159, 39, 0.18)",
          color: "#B4690E",
        };
      case "done":
        return {
          backgroundColor: "rgba(99, 153, 34, 0.15)",
          color: "var(--safe)",
        };
      default:
        return {
          backgroundColor: "var(--bg-subtle)",
          color: "var(--text-secondary)",
        };
    }
  })();

  return (
    <div
      className="flex items-center gap-3 p-3 rounded-2xl border transition hover:shadow-xs"
      style={{
        backgroundColor: "var(--bg-subtle)",
        borderColor: "var(--border-soft)",
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleDone(task);
        }}
        aria-label={isDone ? "Tandai belum selesai" : "Tandai selesai"}
        className="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition cursor-pointer"
        style={{
          borderColor: isDone ? "var(--safe)" : "var(--primary)",
          backgroundColor: isDone ? "var(--safe)" : "transparent",
          color: "#ffffff",
        }}
      >
        {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
      </button>

      <div
        onClick={() => onClick?.(task)}
        className={`flex-1 min-w-0 ${onClick ? "cursor-pointer" : ""}`}
      >
        <div
          className={`text-sm font-semibold truncate ${
            isDone ? "line-through opacity-55" : ""
          }`}
        >
          {task.title}
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-1">
          {task.course && (
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${courseColor.softBg} ${courseColor.darkSoftBg} ${courseColor.text}`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: courseColor.hex }}
              />
              {task.course.name}
            </span>
          )}
          {task.status === "in_progress" && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
              Sedang dikerjakan
            </span>
          )}
        </div>
      </div>

      <span
        className="text-xs font-bold px-2.5 py-1 rounded-full shrink-0"
        style={badgeStyle}
      >
        {badge.label}
      </span>
    </div>
  );
}
