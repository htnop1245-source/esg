import { refreshNews } from "@/lib/news-store";
import { connection } from "next/server";

// Vercel 每個請求有執行時間上限；檢查幾十個來源需要較久
export const maxDuration = 300;

// GET /api/cron → Vercel Cron Jobs 每天呼叫一次（設定在 vercel.json）
// 只檢查「到期」的來源，所以每週／每月／每季／每年的頻率照樣成立
export async function GET(request: Request) {
  await connection(); // 每次呼叫都要真的執行，不能在建置時預先產生
  const secret = process.env.CRON_SECRET;
  // 設了 CRON_SECRET 時，Vercel 會在 Authorization 帶上它；其他人呼叫會被拒絕
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { added, errors, checked } = await refreshNews();
  console.log(`[ESG] Cron：檢查 ${checked} 個到期來源，新增 ${added.length} 則`);
  errors.forEach((e) => console.warn(`[ESG] ${e}`));
  return Response.json({ checked, added: added.length, errors });
}
