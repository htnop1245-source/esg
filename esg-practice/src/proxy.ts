import { NextResponse, type NextRequest } from "next/server";

// 網站密碼保護：在 Vercel 設定環境變數 SITE_PASSWORD 後，整個網站需要輸入帳密才能進入
// （帳號任意，密碼為 SITE_PASSWORD）。避免陌生人觸發 AI 摘要而產生費用。
// 沒設 SITE_PASSWORD（例如在自己電腦上）時不啟用。
export function proxy(request: NextRequest) {
  const password = process.env.SITE_PASSWORD;
  if (!password) return NextResponse.next();

  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Basic ")) {
    const decoded = atob(auth.slice(6));
    const given = decoded.slice(decoded.indexOf(":") + 1);
    if (given === password) return NextResponse.next();
  }
  return new NextResponse("需要密碼", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="ESG", charset="UTF-8"' },
  });
}

export const config = {
  // 靜態檔案與 Cron 不需要密碼（Cron 由 CRON_SECRET 保護）
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/cron).*)"],
};
