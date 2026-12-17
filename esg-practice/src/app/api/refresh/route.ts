import { refreshNews } from "@/lib/news-store";
import { errorResponse, storageProblem } from "@/lib/storage";

// 「立即更新」會檢查全部來源，在 Vercel 上需要較長的執行時間
export const maxDuration = 300;

// POST /api/refresh { force?, only? }
// 預設（「立即更新」按鈕）：不管頻率，全部檢查一次
// only：只檢查指定來源（追蹤清單頁的「立即檢查」）
export async function POST(request: Request) {
  const problem = storageProblem();
  if (problem) return Response.json({ error: problem }, { status: 503 });
  try {
    const body = (await request.json().catch(() => ({}))) as { force?: boolean; only?: string[] };
    const { added, errors, checked } = await refreshNews({
      force: body.force ?? true,
      only: body.only,
    });
    return Response.json({ added: added.length, errors, checked });
  } catch (e) {
    return errorResponse(e);
  }
}
