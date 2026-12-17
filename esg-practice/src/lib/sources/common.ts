// 各資料來源共用的型別與工具

export type SourceKind = "official" | "media";

/** 資料來源抓回來、尚未存檔的一則消息 */
export type RawItem = {
  id: string;
  title: string;
  source: string; // 顯示用的發布單位 / 媒體名稱
  link: string;
  topic: string;
  kind: SourceKind;
  publishedAt: string; // ISO
  watch?: string; // 由追蹤清單哪一個網站找到的（watchlist.ts 的 id）
};

/** 一個資料來源：sourceId 用來記錄上次檢查時間、判斷是不是第一次抓 */
export type Source = {
  sourceId: string;
  name: string;
  /** 多久檢查一次（天）；依當下日期計算，年度報告在發布月份會變短 */
  intervalDays: (now: Date) => number;
  fetch: () => Promise<RawItem[]>;
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";

export async function fetchText(url: string) {
  // 被限流（429）或暫時錯誤（503）時，等一下再試，最多重試 2 次
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      cache: "no-store",
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return res.text();
    if ((res.status === 429 || res.status === 503) && attempt < 2) {
      await new Promise((r) => setTimeout(r, 5_000 * (attempt + 1)));
      continue;
    }
    throw new Error(`HTTP ${res.status}`);
  }
}

export function decodeEntities(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

/** 取出 XML/HTML 中第一個 <name>…</name> 的內容 */
export function tag(xml: string, name: string) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decodeEntities(m[1]) : "";
}

/** 民國日期 115-11-03 → ISO（以台灣時間午夜計） */
export function rocDateToIso(roc: string) {
  const m = roc.trim().match(/^(\d{2,3})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]) + 1911;
  const mm = m[2].padStart(2, "0");
  const dd = m[3].padStart(2, "0");
  return new Date(`${y}-${mm}-${dd}T00:00:00+08:00`).toISOString();
}

export function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

// 官方消息沒有分類，依標題關鍵字歸到主題；都沒中就歸「法規政策」
const TOPIC_RULES: [string, RegExp][] = [
  ["cbam", /CBAM|碳邊境|碳關稅/i],
  ["finance", /永續金融|綠色金融|轉型金融|永續經濟活動|綠色債券|永續發展債券|社會責任債券/],
  ["assurance", /確信|查核準則|ISSA\s?5000|評級|評鑑/i],
  ["carbon", /碳費|碳交易|碳權|排放量?交易|TW ETS|總量管制|碳定價|自願減量|抵換/],
  ["inventory", /盤查|查驗|ISO\s?14064|排放清冊|溫室氣體排放/i],
  ["disclosure", /ISSB|IFRS|S1|S2|永續揭露|永續報告|揭露準則|GRI|TCFD|永續資訊/i],
  ["netzero", /淨零|減碳|轉型|再生能源|綠電|調適|韌性/],
];

export function classifyTopic(title: string) {
  return TOPIC_RULES.find(([, re]) => re.test(title))?.[0] ?? "policy";
}
