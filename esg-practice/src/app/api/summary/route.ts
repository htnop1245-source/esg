import { describeAiError, summarizeItem } from "@/lib/ai";
import { getItem, saveSummary } from "@/lib/news-store";

// AI 讀原文＋摘要需要數十秒
export const maxDuration = 120;

// POST /api/summary { id, force? } → 產生（或回傳已快取的）單則 AI 摘要
export async function POST(request: Request) {
  const { id, force } = (await request.json()) as { id?: string; force?: boolean };
  if (!id) return Response.json({ error: "缺少 id" }, { status: 400 });

  const item = await getItem(id);
  if (!item) return Response.json({ error: "找不到這則消息" }, { status: 404 });
  if (item.summary && !force) return Response.json({ summary: item.summary });

  try {
    const summary = await summarizeItem(item);
    await saveSummary(id, summary);
    return Response.json({ summary });
  } catch (e) {
    console.error("[ESG] AI 摘要失敗", e);
    return Response.json({ error: describeAiError(e) }, { status: 502 });
  }
}
