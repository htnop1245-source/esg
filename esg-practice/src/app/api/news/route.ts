import type { NextRequest } from "next/server";
import { getNews } from "@/lib/news-store";
import { errorResponse, storageProblem, storageWarning } from "@/lib/storage";

// GET /api/news?since=<ISO> → 回傳 firstSeenAt 晚於 since 的消息（不帶 since 則回傳全部）
export async function GET(request: NextRequest) {
  // 先讀網址參數（讓 Next.js 知道這是每次請求都要執行的路由），再進 try
  const since = request.nextUrl.searchParams.get("since") ?? undefined;
  const problem = storageProblem();
  if (problem) return Response.json({ error: problem }, { status: 503 });
  try {
    const data = await getNews(since);
    return Response.json({ ...data, storageWarning }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
