import { describeAiError, generateDigest } from "@/lib/ai";
import { getDigest, getRecentItems, saveDigest } from "@/lib/news-store";
import { connection } from "next/server";

// AI 彙整約需 1 分鐘
export const maxDuration = 300;

// GET /api/digest → 上次產生的 AI 重點彙整
export async function GET() {
  await connection(); // 每次都讀最新資料
  const digest = await getDigest();
  return Response.json({ digest }, { headers: { "Cache-Control": "no-store" } });
}

// POST /api/digest { days? } → 重新彙整最近 N 天（預設 7 天）的消息
export async function POST(request: Request) {
  const { days = 7 } = (await request.json().catch(() => ({}))) as { days?: number };
  const rangeDays = Math.min(Math.max(Number(days) || 7, 1), 30);
  try {
    const digest = await generateDigest(await getRecentItems(rangeDays), rangeDays);
    await saveDigest(digest);
    return Response.json({ digest });
  } catch (e) {
    console.error("[ESG] AI 彙整失敗", e);
    return Response.json({ error: describeAiError(e) }, { status: 502 });
  }
}
