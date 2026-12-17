import { FREQUENCY_DAYS } from "../watchlist";
import { daysAgo, decodeEntities, fetchText, type RawItem, type Source } from "./common";

// IFRS 基金會 ISSB 每月會議摘要（ISSB Update）：網站沒有 RSS，直接讀列表頁
const BASE = "https://www.ifrs.org";
const LIST_URL = `${BASE}/news-and-events/updates/issb/`;
const KEEP_DAYS = 365;

async function fetchIssbUpdates(): Promise<RawItem[]> {
  const html = await fetchText(LIST_URL);
  const rows = html.match(/<tr[^>]*list-item">[\s\S]*?<\/tr>/g) ?? [];
  const since = daysAgo(KEEP_DAYS);
  const items: RawItem[] = [];
  for (const r of rows) {
    const ts = r.match(/data-order="(\d{10,})"/)?.[1];
    const link = r.match(/href="([^"]*\/updates\/issb\/[^"]+)"/)?.[1];
    const title = decodeEntities(
      r.match(/__list-item__link[\s\S]*?<div>([\s\S]*?)<\/div>/)?.[1] ?? "",
    );
    if (!ts || !link || !title) continue;
    const publishedAt = new Date(Number(ts)).toISOString();
    if (publishedAt < since) continue;
    const url = BASE + link.replace("/content/ifrs/home", "").replace(/\.html$/, "/");
    items.push({
      id: `issb:${url}`,
      title: `${title}（ISSB 每月會議摘要）`,
      source: "IFRS 基金會・ISSB",
      link: url,
      topic: "disclosure",
      kind: "official",
      publishedAt,
    });
  }
  if (rows.length > 0 && items.length === 0) {
    throw new Error("頁面格式可能已改版，解析不到任何消息");
  }
  return items;
}

export const issbSources: Source[] = [
  {
    sourceId: "issb:updates",
    name: "ISSB Update",
    intervalDays: () => FREQUENCY_DAYS.monthly, // 追蹤清單建議：每月
    fetch: fetchIssbUpdates,
  },
];
