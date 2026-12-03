import React from "react";
import { MapPin } from "lucide-react";
import { getCourseColor } from "@/lib/colors";

export interface TimelineItem {
  id: string;
  kind: "course" | "activity";
  title: string;
  startTime: string; // "08.00" or "08:00"
  endTime?: string;
  subtitle?: string | null;
  color?: string | null;
  isCurrent?: boolean;
}

export function ScheduleBlock({ item }: { item: TimelineItem }) {
  const isActivity = item.kind === "activity";
  const colorMeta = getCourseColor(isActivity ? "oranye" : item.color);
  const accentHex = isActivity ? "#D85A30" : colorMeta.hex;

  return (
    <div className="flex items-stretch gap-3">
      <div className="w-12 pt-2 text-xs font-bold tabular-nums shrink-0" style={{ color: "var(--text-secondary)" }}>
        {item.startTime.replace(":", ".")}
      </div>

      <div className="relative flex flex-col items-center">
        <div
          className="w-3 h-3 rounded-full mt-2.5 shrink-0 ring-4"
          style={{
            backgroundColor: accentHex,
            boxShadow: `0 0 0 3px ${accentHex}22`,
          }}
        />
        <div
          className="w-0.5 flex-1 my-1 rounded-full"
          style={{ backgroundColor: "var(--border-soft)" }}
        />
      </div>

      <div
        className="flex-1 rounded-2xl p-3 mb-2 border transition"
        style={
          item.isCurrent
            ? {
                backgroundColor: accentHex,
                borderColor: accentHex,
                color: "#ffffff",
              }
            : {
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-soft)",
              }
        }
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-sm truncate">{item.title}</span>
          {item.isCurrent && (
            <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white/25 text-white shrink-0">
              Berlangsung
            </span>
          )}
        </div>
        <div
          className="flex items-center gap-3 mt-1 text-xs"
          style={{
            color: item.isCurrent ? "rgba(255,255,255,0.9)" : "var(--text-secondary)",
          }}
        >
          {item.endTime && (
            <span>
              {item.startTime.replace(":", ".")} – {item.endTime.replace(":", ".")} WIB
            </span>
          )}
          {item.subtitle && (
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              {item.subtitle}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
