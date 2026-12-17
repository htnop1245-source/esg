import { getNews, getSourceStates, nextDueAt } from "@/lib/news-store";
import { connection } from "next/server";
import { SOURCES } from "@/lib/sources";
import { storageProblem } from "@/lib/storage";
import { ANNUAL_REPORTS, BIG4_LINKS, WATCH_GROUPS, WATCHLIST } from "@/lib/watchlist";

// 追蹤清單中，有直接讀官網的來源（不只靠新聞搜尋）
const OFFICIAL_SOURCES: Record<string, string[]> = {
  "fsc-news": SOURCES.filter((s) => s.sourceId.startsWith("fsc:")).map((s) => s.sourceId),
  "cca-fee": SOURCES.filter((s) => s.sourceId.startsWith("cca:")).map((s) => s.sourceId),
  issb: ["issb:updates"],
};

// GET /api/watchlist → 追蹤清單、各網站的檢查狀態與最近找到的消息
export async function GET() {
  await connection(); // 每次都讀最新資料
  const problem = storageProblem();
  if (problem) return Response.json({ error: problem }, { status: 503 });
  const [states, { items }] = await Promise.all([getSourceStates(), getNews()]);
  const now = new Date();

  const entries = WATCHLIST.map((e) => {
    const sourceIds = [`watch:${e.id}`, ...(OFFICIAL_SOURCES[e.id] ?? [])];
    const sources = sourceIds
      .map((id) => SOURCES.find((s) => s.sourceId === id))
      .filter((s) => s !== undefined);
    const st = sources.map((s) => ({ s, state: states[s.sourceId] }));
    const checkedTimes = st.map((x) => x.state?.lastCheckedAt).filter(Boolean) as string[];
    const errors = st.filter((x) => x.state?.lastError).map((x) => `${x.s.name}：${x.state!.lastError}`);
    const nextDue = st
      .map((x) => nextDueAt(x.s, x.state, now).getTime())
      .reduce((a, b) => Math.min(a, b), Infinity);

    const officialPrefixes = OFFICIAL_SOURCES[e.id] ?? [];
    const related = items.filter(
      (i) =>
        i.watch === e.id ||
        (officialPrefixes.length > 0 &&
          i.kind === "official" &&
          officialPrefixes.some((p) => i.id.startsWith(p.split(":")[0] + ":"))),
    );

    return {
      ...e,
      sourceIds,
      lastCheckedAt: checkedTimes.sort().at(-1) ?? null,
      nextDueAt: Number.isFinite(nextDue) ? new Date(nextDue).toISOString() : null,
      errors,
      intervalDays: sources[0]?.intervalDays(now) ?? null,
      recent: related.slice(0, 3).map((i) => ({
        id: i.id,
        title: i.title,
        link: i.link,
        source: i.source,
        publishedAt: i.publishedAt,
      })),
      relatedCount: related.length,
    };
  });

  return Response.json(
    { groups: WATCH_GROUPS, entries, annualReports: ANNUAL_REPORTS, big4: BIG4_LINKS },
    { headers: { "Cache-Control": "no-store" } },
  );
}
