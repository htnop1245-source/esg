import { FREQUENCY_DAYS } from "../watchlist";
import {
  classifyTopic,
  daysAgo,
  fetchText,
  tag,
  type RawItem,
  type Source,
} from "./common";

// 金管會官方 RSS：https://www.fsc.gov.tw/ch/main.jsp?websitelink=rss.jsp
const FEEDS = [
  { serno: "201202290009", label: "新聞稿" },
  { serno: "201202290001", label: "重要公告" },
  { serno: "201202290008", label: "最新法令函釋" },
  { serno: "201202290010", label: "法規草案預告" },
];

// 金管會消息大多和 ESG 無關，只留標題含這些關鍵字的
const ESG_KEYWORDS =
  /ESG|永續|氣候|碳|淨零|綠色|轉型|揭露準則|ISSB|IFRS\s?S[12]|TCFD|公司治理|社會責任|生物多樣性/i;

const KEEP_DAYS = 365;

async function fetchFeed(serno: string, label: string): Promise<RawItem[]> {
  const xml = await fetchText(
    `https://www.fsc.gov.tw/RSS/Messages?serno=${serno}&language=chinese`,
  );
  const since = daysAgo(KEEP_DAYS);
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const items: RawItem[] = [];
  for (const b of blocks) {
    const title = tag(b, "title");
    if (!ESG_KEYWORDS.test(title)) continue;
    const pub = tag(b, "pubDate");
    const publishedAt = pub ? new Date(pub).toISOString() : new Date().toISOString();
    if (publishedAt < since) continue;
    const link = tag(b, "link");
    items.push({
      id: `fsc:${tag(b, "guid") || link}`,
      title,
      source: `金管會・${label}`,
      link,
      topic: classifyTopic(title),
      kind: "official",
      publishedAt,
    });
  }
  return items;
}

export const fscSources: Source[] = FEEDS.map((f) => ({
  intervalDays: () => FREQUENCY_DAYS.weekly, // 追蹤清單建議：每週
  sourceId: `fsc:${f.serno}`,
  name: `金管會${f.label}`,
  fetch: () => fetchFeed(f.serno, f.label),
}));
