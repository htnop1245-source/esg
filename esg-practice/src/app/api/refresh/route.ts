import { refreshNews } from "@/lib/news-store";

// POST /api/refresh { force?, only? }
// 預設（「立即更新」按鈕）：不管頻率，全部檢查一次
// only：只檢查指定來源（追蹤清單頁的「立即檢查」）
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { force?: boolean; only?: string[] };
  const { added, errors, checked } = await refreshNews({
    force: body.force ?? true,
    only: body.only,
  });
  return Response.json({ added: added.length, errors, checked });
}
