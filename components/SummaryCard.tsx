import React from "react";

interface SummaryCardProps {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  value: number;
  label: string;
}

export function SummaryCard({
  icon,
  iconBg,
  iconColor,
  value,
  label,
}: SummaryCardProps) {
  return (
    <div
      className="rounded-[20px] p-4 border shadow-xs flex items-center gap-3.5 transition-transform hover:-translate-y-0.5"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border-soft)",
      }}
    >
      <div
        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: iconBg, color: iconColor }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-extrabold leading-none">{value}</div>
        <div
          className="text-xs font-medium mt-1 truncate"
          style={{ color: "var(--text-secondary)" }}
        >
          {label}
        </div>
      </div>
    </div>
  );
}
