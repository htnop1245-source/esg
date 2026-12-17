import { connection } from "next/server";
import { getNews } from "@/lib/news-store";
import { storageKind, storageProblem } from "@/lib/storage";

// GET /api/status → 部署設定檢查（只回傳「有沒有設定」，不回傳任何金鑰內容）
export async function GET() {
  await connection();
  const problem = storageProblem();
  let itemCount: number | null = null;
  let lastUpdatedAt: string | null = null;
  let storageError: string | null = null;
  if (!problem) {
    try {
      const news = await getNews();
      itemCount = news.items.length;
      lastUpdatedAt = news.lastUpdatedAt;
    } catch (e) {
      storageError = e instanceof Error ? e.message : String(e);
    }
  }
  return Response.json(
    {
      onVercel: Boolean(process.env.VERCEL),
      region: process.env.VERCEL_REGION ?? null,
      storage: storageKind,
      storageProblem: problem,
      storageError,
      itemCount,
      lastUpdatedAt,
      aiConfigured: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
      passwordProtected: Boolean(process.env.SITE_PASSWORD),
      cronSecretSet: Boolean(process.env.CRON_SECRET),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
