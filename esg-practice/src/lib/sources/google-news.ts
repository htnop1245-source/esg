import { TOPICS } from "../topics";
import { WATCHLIST, effectiveIntervalDays, type WatchEntry } from "../watchlist";
import { fetchText, tag, type RawItem, type Source } from "./common";

const LOCALE = {
  zh: "hl=zh-TW&gl=TW&ceid=TW:zh-Hant",
  en: "hl=en-US&gl=US&ceid=US:en",
};

type SearchOptions = {
  query: string;
  lang: "zh" | "en";
  withinDays: number;
  topic: string;
  watch?: string;
  limit?: number;
};

async function searchNews(o: SearchOptions): Promise<RawItem[]> {
  const url =
    "https://news.google.com/rss/search?q=" +
    encodeURIComponent(`${o.query} when:${o.withinDays}d`) +
    `&${LOCALE[o.lang]}`;
  const xml = await fetchText(url);
  const blocks = (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).slice(0, o.limit ?? 100);
  return blocks.map((b) => {
    const source = tag(b, "source");
    let title = tag(b, "title");
    // Google 新聞標題結尾會帶「 - 來源」，拿掉避免重複
    if (source && title.endsWith(` - ${source}`)) {
      title = title.slice(0, -(source.length + 3));
    }
    const pub = tag(b, "pubDate");
    return {
      id: tag(b, "guid") || tag(b, "link"),
      title,
      source,
      link: tag(b, "link"),
      topic: o.topic,
      kind: "media" as const,
      publishedAt: pub ? new Date(pub).toISOString() : new Date().toISOString(),
      ...(o.watch ? { watch: o.watch } : {}),
    };
  });
}

// 每日主題新聞：每個主題各算一個來源
const topicSources: Source[] = TOPICS.filter((t) => t.query).map((t) => ({
  sourceId: `gnews:${t.id}`,
  name: `Google 新聞・${t.label}`,
  intervalDays: () => 1,
  fetch: () =>
    searchNews({ query: t.query!, lang: "zh", withinDays: 30, topic: t.id }),
}));

// 追蹤清單：每個網站依建議頻率檢查，搜尋「上次檢查以來」的相關新聞
function watchSource(e: WatchEntry): Source {
  return {
    sourceId: `watch:${e.id}`,
    name: `追蹤・${e.name}`,
    intervalDays: (now) => effectiveIntervalDays(e, now),
    fetch: () =>
      searchNews({
        query: e.query,
        lang: e.lang,
        // 多抓幾天的重疊，避免排程延遲漏掉；已收過的消息會自動去重
        withinDays: effectiveIntervalDays(e, new Date()) + 3,
        topic: e.topic,
        watch: e.id,
        limit: 15, // 熱門關鍵字（如 IPCC）結果很多，每次只取最相關的前 15 則
      }),
  };
}

export const googleNewsSources: Source[] = [...topicSources, ...WATCHLIST.map(watchSource)];
