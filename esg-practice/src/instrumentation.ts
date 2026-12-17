// 伺服器啟動時註冊排程：每小時看一次哪些來源「到期」，只檢查到期的那些
// 每個來源有自己的建議頻率：主題新聞每天、追蹤清單的網站每週／每月／每季／每年
// 檢查時間記錄在 data/news.json，所以重開伺服器也不會重複抓
const TICK_MS = 60 * 60 * 1000;

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Vercel 上沒有常駐的伺服器，改由 Vercel Cron Jobs 每天呼叫 /api/cron（見 vercel.json）
  if (process.env.VERCEL) return;

  const g = globalThis as typeof globalThis & { __esgNewsTimer?: NodeJS.Timeout };
  if (g.__esgNewsTimer) return;

  const { refreshNews } = await import("./lib/news-store");
  const tick = async () => {
    try {
      const { added, errors, checked } = await refreshNews();
      if (checked > 0) console.log(`[ESG] 檢查 ${checked} 個到期來源，新增 ${added.length} 則`);
      errors.forEach((e) => console.warn(`[ESG] ${e}`));
    } catch (e) {
      console.error("[ESG] 自動更新失敗", e);
    }
  };

  void tick(); // 不阻塞伺服器啟動
  g.__esgNewsTimer = setInterval(tick, TICK_MS);
}
