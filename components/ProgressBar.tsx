import React from "react";

interface ProgressBarProps {
  done: number;
  inProgress: number;
  pending: number;
}

export function ProgressBar({ done, inProgress, pending }: ProgressBarProps) {
  const total = done + inProgress + pending;
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

  const donePct = pct(done);
  const progressPct = pct(inProgress);
  const pendingPct = Math.max(0, 100 - donePct - progressPct);

  return (
    <div
      className="rounded-[20px] p-4 md:p-5 border shadow-xs"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border-soft)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="font-bold text-sm md:text-base">Progres minggu ini</div>
        <div className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
          {done} dari {total} selesai
        </div>
      </div>

      <div
        className="h-3.5 w-full rounded-full overflow-hidden flex gap-0.5 p-0.5"
        style={{ backgroundColor: "var(--bg-subtle)" }}
      >
        {total === 0 ? (
          <div className="h-full w-full rounded-full opacity-30" style={{ backgroundColor: "var(--border-soft)" }} />
        ) : (
          <>
            {done > 0 && (
              <div
                className="h-full rounded-l-full transition-all duration-500"
                style={{ width: `${donePct}%`, backgroundColor: "var(--safe)" }}
                title={`Selesai: ${done}`}
              />
            )}
            {inProgress > 0 && (
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: "var(--approaching)",
                }}
                title={`Berjalan: ${inProgress}`}
              />
            )}
            {pending > 0 && (
              <div
                className="h-full rounded-r-full transition-all duration-500 opacity-50"
                style={{
                  width: `${pendingPct}%`,
                  backgroundColor: "var(--primary)",
                }}
                title={`Tertunda: ${pending}`}
              />
            )}
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 mt-3 text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "var(--safe)" }} />
          Selesai ({done})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "var(--approaching)" }} />
          Berjalan ({inProgress})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full opacity-60" style={{ backgroundColor: "var(--primary)" }} />
          Tertunda ({pending})
        </span>
      </div>
    </div>
  );
}
