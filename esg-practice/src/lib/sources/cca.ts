import { FREQUENCY_DAYS } from "../watchlist";
import {
  classifyTopic,
  decodeEntities,
  fetchText,
  rocDateToIso,
  type RawItem,
  type Source,
} from "./common";

// 環境部氣候變遷署：網站沒有 RSS，直接讀列表頁
const BASE = "https://www.cca.gov.tw";
const PAGES = [
  { path: "/news-and-releases/news/1548.html", label: "最新消息" },
  // 新聞發布頁列的是環境部與氣候相關的新聞稿
  { path: "/news-and-releases/press-releases/1544.html", label: "新聞發布" },
];

async function fetchPage(path: string, label: string): Promise<RawItem[]> {
  const html = await fetchText(BASE + path);
  const blocks = html.match(/<li class="listI">[\s\S]*?<\/li>/g) ?? [];
  const items: RawItem[] = [];
  for (const b of blocks) {
    const href = b.match(/<a[^>]+href="([^"]+)"/)?.[1];
    const date = b.match(/<div class="date">([^<]+)<\/div>/)?.[1];
    const title = decodeEntities(b.match(/<strong>([\s\S]*?)<\/strong>/)?.[1] ?? "");
    const publishedAt = date ? rocDateToIso(date) : null;
    if (!href || !title || !publishedAt) continue;
    const link = href.startsWith("http") ? href : BASE + href;
    items.push({
      id: `cca:${link}`,
      title,
      source: `氣候變遷署・${label}`,
      link,
      topic: classifyTopic(title),
      kind: "official",
      publishedAt,
    });
  }
  if (blocks.length > 0 && items.length === 0) {
    throw new Error("頁面格式可能已改版，解析不到任何消息");
  }
  return items;
}

export const ccaSources: Source[] = PAGES.map((p) => ({
  intervalDays: () => FREQUENCY_DAYS.monthly, // 追蹤清單建議：每月
  sourceId: `cca:${p.path}`,
  name: `氣候變遷署${p.label}`,
  fetch: () => fetchPage(p.path, p.label),
}));
