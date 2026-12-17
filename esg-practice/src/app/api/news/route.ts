import type { NextRequest } from "next/server";
import { getNews } from "@/lib/news-store";

// GET /api/news?since=<ISO> → 回傳 firstSeenAt 晚於 since 的消息（不帶 since 則回傳全部）
export async function GET(request: NextRequest) {
  const since = request.nextUrl.searchParams.get("since") ?? undefined;
  const data = await getNews(since);
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}
