export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const appUrl = process.env.APP_URL?.trim() || "http://localhost:3000";
  const isLocal =
    appUrl.startsWith("http://localhost") ||
    appUrl.startsWith("http://127.0.0.1");

  if (!token || !isLocal || process.env.VERCEL) return;

  const g = globalThis as unknown as { __cfPollerStarted?: boolean };
  if (g.__cfPollerStarted) return;
  g.__cfPollerStarted = true;

  const { handleTelegramUpdate } = await import("./lib/telegram-handler");
  const { runReminderCron } = await import("./lib/reminders");

  // Hapus webhook lama agar long polling getUpdates bisa menerima pesan di mode lokal
  fetch(`https://api.telegram.org/bot${token}/deleteWebhook`)
    .then(() => {
      console.info("[CampusFlow] Telegram local polling aktif.");
    })
    .catch(() => {});

  // Loop long polling Telegram
  (async () => {
    let offset = 0;
    while (true) {
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${token}/getUpdates?offset=${offset}&timeout=25`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            ok: boolean;
            result?: Array<{ update_id: number } & Record<string, unknown>>;
          };
          if (data.ok && Array.isArray(data.result)) {
            for (const update of data.result) {
              offset = update.update_id + 1;
              await handleTelegramUpdate(update).catch((err) =>
                console.error("[Telegram Poller] handler error:", err)
              );
            }
          }
        } else {
          await new Promise((r) => setTimeout(r, 3000));
        }
      } catch {
        await new Promise((r) => setTimeout(r, 4000));
      }
    }
  })();

  // Penjadwal pengingat lokal setiap 1 menit
  setInterval(() => {
    runReminderCron().catch((err) =>
      console.error("[Reminder Cron Lokal] error:", err)
    );
  }, 60_000);
}
