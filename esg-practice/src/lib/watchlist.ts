// ESG 管理師追蹤清單：網站、追蹤重點、建議檢查頻率
// 每個網站在到期時，用 Google 新聞搜尋 query 找相關的新消息
// （大多數官方網站沒有 RSS，這是能自動化的最穩定作法；官網連結保留給你手動深入查看）

export type Frequency = "weekly" | "monthly" | "quarterly" | "yearly";

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  weekly: "每週",
  monthly: "每月",
  quarterly: "每季",
  yearly: "每年",
};

export const FREQUENCY_DAYS: Record<Frequency, number> = {
  weekly: 7,
  monthly: 30,
  quarterly: 91,
  yearly: 365,
};

export type WatchGroup = { id: string; label: string };

export const WATCH_GROUPS: WatchGroup[] = [
  { id: "tw", label: "台灣主管機關與法規" },
  { id: "standards", label: "國際揭露準則與法規" },
  { id: "initiatives", label: "減碳倡議與標準" },
  { id: "assurance", label: "永續確信" },
  { id: "ratings", label: "評等與永續金融" },
  { id: "reports", label: "年度氣候與風險報告" },
  { id: "social", label: "社會影響力" },
  { id: "media", label: "媒體與顧問觀點" },
];

export type WatchEntry = {
  id: string;
  group: string;
  name: string;
  url: string;
  focus: string;
  frequency: Frequency;
  topic: string; // 對應 topics.ts 的主題
  query: string; // Google 新聞搜尋字串
  lang: "zh" | "en"; // 用中文或英文版 Google 新聞搜尋
  /** 本站另有直接讀取官網的來源（不必靠新聞搜尋） */
  officialFeed?: string;
};

export const WATCHLIST: WatchEntry[] = [
  // ── 台灣主管機關與法規 ──
  { id: "fsc-news", group: "tw", name: "金管會新聞稿", url: "https://www.fsc.gov.tw/ch/home.jsp?id=96&parentpath=0,2", focus: "永續揭露、碳盤查、內控相關的新規定與修正", frequency: "weekly", topic: "policy", query: "金管會 永續揭露 OR 碳盤查 OR 內控", lang: "zh", officialFeed: "金管會 RSS（新聞稿、重要公告、法令函釋、法規草案預告）" },
  { id: "fsc-esg", group: "tw", name: "金管會永續金融網站", url: "https://esg.fsc.gov.tw", focus: "綠色及轉型金融行動方案、永續經濟活動認定參考指引、轉型計畫建議涵蓋事項", frequency: "monthly", topic: "finance", query: "綠色及轉型金融行動方案 OR 永續經濟活動認定參考指引 OR 轉型計畫建議涵蓋事項", lang: "zh" },
  { id: "twse-cgc", group: "tw", name: "證交所公司治理中心", url: "https://cgc.twse.com.tw", focus: "永續報告書作業辦法、公司治理評鑑指標、ESG 揭露申報說明", frequency: "monthly", topic: "disclosure", query: "證交所 永續報告書 OR 公司治理評鑑 OR ESG資訊揭露", lang: "zh" },
  { id: "ifrs-tw", group: "tw", name: "接軌 IFRS 永續揭露準則專區", url: "https://isds.tpex.org.tw/IFRS", focus: "接軌藍圖、常見問答、揭露範例", frequency: "monthly", topic: "disclosure", query: "接軌 IFRS 永續揭露準則", lang: "zh" },
  { id: "twse-esg", group: "tw", name: "證交所 ESG 數位平台", url: "https://esggenplus.twse.com.tw", focus: "上市櫃公司 ESG 資料查詢、同業比較", frequency: "quarterly", topic: "disclosure", query: "ESG GenPlus OR ESG數位平台 證交所", lang: "zh" },
  { id: "tpex-bond", group: "tw", name: "櫃買中心永續發展債券", url: "https://www.tpex.org.tw/zh-tw/bond/issue/sustainability/institution.html", focus: "綠色債券、社會責任債券、永續發展債券發行規範", frequency: "quarterly", topic: "finance", query: "櫃買中心 永續發展債券 OR 綠色債券", lang: "zh" },
  { id: "ardf", group: "tw", name: "會計研究發展基金會", url: "https://www.ardf.org.tw", focus: "IFRS S1、S2 中文版與後續修正；國內確信準則公報中文版", frequency: "quarterly", topic: "disclosure", query: "會計研究發展基金會 永續 OR IFRS S1 S2 中文版 OR 確信準則公報", lang: "zh" },
  { id: "cca-fee", group: "tw", name: "環境部氣候變遷署：碳費", url: "https://www.cca.gov.tw/affairs/carbon-fee-fund/2301.html", focus: "碳費費率、自主減量計畫、溫室氣體盤查規定", frequency: "monthly", topic: "carbon", query: "碳費 費率 OR 自主減量計畫 OR 溫室氣體盤查 環境部", lang: "zh", officialFeed: "氣候變遷署最新消息、新聞發布" },
  { id: "moea", group: "tw", name: "經濟部", url: "https://www.moea.gov.tw", focus: "CBAM 因應、產業減碳輔導", frequency: "monthly", topic: "cbam", query: "經濟部 CBAM OR 經濟部 產業減碳 輔導", lang: "zh" },
  { id: "ndc", group: "tw", name: "國發會", url: "https://www.ndc.gov.tw", focus: "2050 淨零路徑、關鍵戰略進度", frequency: "quarterly", topic: "netzero", query: "國發會 淨零 關鍵戰略 OR 2050淨零路徑", lang: "zh" },
  { id: "ntu-taxonomy", group: "tw", name: "臺灣大學永續分類資訊", url: "https://www.google.com/search?q=%E8%87%BA%E7%81%A3%E5%A4%A7%E5%AD%B8+%E6%B0%B8%E7%BA%8C%E5%88%86%E9%A1%9E", focus: "永續經濟活動認定與轉型計畫的解讀與工具", frequency: "quarterly", topic: "finance", query: "臺大 永續 分類 OR 永續經濟活動認定", lang: "zh" },

  // ── 國際揭露準則與法規 ──
  { id: "issb", group: "standards", name: "IFRS / ISSB 新聞", url: "https://www.ifrs.org/news-and-events/news/", focus: "IFRS S1、S2 的修訂與教育材料", frequency: "monthly", topic: "disclosure", query: "ISSB IFRS S1 OR S2 amendments", lang: "en", officialFeed: "ISSB 每月會議摘要" },
  { id: "sasb-project", group: "standards", name: "ISSB：強化 SASB 準則專案", url: "https://www.ifrs.org/projects/work-plan/enhancing-the-sasb-standards/", focus: "SASB 行業準則修正草案與定案時程", frequency: "quarterly", topic: "disclosure", query: "ISSB SASB Standards amendments", lang: "en" },
  { id: "sasb", group: "standards", name: "SASB 準則", url: "https://sasb.ifrs.org/", focus: "行業指標查詢、SASB 用於 IFRS S1 的教育材料", frequency: "quarterly", topic: "disclosure", query: "SASB Standards industry", lang: "en" },
  { id: "gri", group: "standards", name: "GRI 新聞", url: "https://www.globalreporting.org/news/", focus: "新主題準則與行業準則，例如 GRI 102 氣候準則", frequency: "monthly", topic: "disclosure", query: "\"Global Reporting Initiative\" OR \"GRI Standards\" OR \"GRI 102\"", lang: "en" },
  { id: "gri-zh", group: "standards", name: "GRI 繁體中文版", url: "https://www.globalreporting.org/how-to-use-the-gri-standards/gri-standards-traditional-chinese-translations/", focus: "中譯版本更新", frequency: "yearly", topic: "disclosure", query: "GRI 準則 中文版", lang: "zh" },
  { id: "tnfd", group: "standards", name: "TNFD", url: "https://tnfd.global", focus: "自然相關財務揭露；金管會鼓勵金融業試行", frequency: "quarterly", topic: "disclosure", query: "TNFD nature-related disclosures", lang: "en" },
  { id: "tisfd", group: "standards", name: "TISFD", url: "https://www.tisfd.org", focus: "不平等與社會相關財務揭露框架的進度", frequency: "quarterly", topic: "social", query: "TISFD inequality social-related financial disclosures", lang: "en" },
  { id: "eu-sf", group: "standards", name: "歐盟永續金融", url: "https://finance.ec.europa.eu/sustainable-finance_en", focus: "CSRD / ESRS、EU Taxonomy、SFDR、歐洲綠色債券標準", frequency: "monthly", topic: "disclosure", query: "CSRD OR ESRS OR \"EU Taxonomy\" OR SFDR omnibus", lang: "en" },
  { id: "csddd", group: "standards", name: "歐盟 CSDDD 指令（EUR-Lex）", url: "https://eur-lex.europa.eu/eli/dir/2024/1760/oj", focus: "永續盡職調查的適用範圍與時程修正", frequency: "quarterly", topic: "policy", query: "CSDDD due diligence directive", lang: "en" },
  { id: "eu-cbam", group: "standards", name: "歐盟 CBAM", url: "https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en", focus: "申報規定、憑證價格、適用產品", frequency: "monthly", topic: "cbam", query: "EU CBAM certificates OR reporting", lang: "en" },

  // ── 減碳倡議與標準 ──
  { id: "sbti", group: "initiatives", name: "SBTi", url: "https://sciencebasedtargets.org", focus: "企業淨零標準改版、年度 Trend Tracker", frequency: "monthly", topic: "netzero", query: "SBTi \"Corporate Net-Zero Standard\" OR \"Science Based Targets\"", lang: "en" },
  { id: "cdp", group: "initiatives", name: "CDP", url: "https://www.cdp.net", focus: "年度問卷開放時程、評分方法變更", frequency: "monthly", topic: "disclosure", query: "CDP disclosure questionnaire OR scoring", lang: "en" },
  { id: "ghgp", group: "initiatives", name: "GHG Protocol", url: "https://ghgprotocol.org", focus: "範疇二、範疇三等標準的修訂進度", frequency: "quarterly", topic: "inventory", query: "\"GHG Protocol\" Scope 2 OR Scope 3 revision", lang: "en" },
  { id: "pact", group: "initiatives", name: "PACT（WBCSD 碳透明度夥伴計畫）", url: "https://www.carbon-transparency.org", focus: "產品碳足跡資料交換規格", frequency: "quarterly", topic: "inventory", query: "WBCSD PACT product carbon footprint", lang: "en" },
  { id: "re100", group: "initiatives", name: "RE100", url: "https://www.there100.org", focus: "再生能源採購技術準則", frequency: "yearly", topic: "netzero", query: "RE100 technical criteria", lang: "en" },
  { id: "nzt", group: "initiatives", name: "Net Zero Tracker", url: "https://zerotracker.net", focus: "各國與企業淨零承諾的整體統計", frequency: "quarterly", topic: "netzero", query: "\"Net Zero Tracker\"", lang: "en" },
  { id: "tcfd", group: "initiatives", name: "TCFD", url: "https://www.fsb-tcfd.org", focus: "已併入 ISSB；保留作為歷史參考", frequency: "yearly", topic: "disclosure", query: "TCFD ISSB transition", lang: "en" },

  // ── 永續確信 ──
  { id: "iaasb", group: "assurance", name: "IAASB", url: "https://www.iaasb.org", focus: "ISAE 3000、ISSA 5000 等永續確信準則", frequency: "quarterly", topic: "assurance", query: "IAASB ISSA 5000 OR \"ISAE 3000\" sustainability assurance", lang: "en" },
  { id: "accountability", group: "assurance", name: "AccountAbility", url: "https://www.accountability.org", focus: "AA1000 AP、AA1000 AS v3 的更新", frequency: "yearly", topic: "assurance", query: "AccountAbility AA1000", lang: "en" },
  { id: "twse-cgc-assurance", group: "assurance", name: "證交所公司治理中心（確信）", url: "https://cgc.twse.com.tw", focus: "上市上櫃公司永續報告書確信機構管理要點", frequency: "quarterly", topic: "assurance", query: "永續報告書 確信機構 管理要點 OR 永續報告書 確信", lang: "zh" },

  // ── 評等與永續金融 ──
  { id: "sp-csa", group: "ratings", name: "S&P Global CSA", url: "https://www.spglobal.com/esg/csa/", focus: "受邀名單、問卷權重、產業領導者", frequency: "quarterly", topic: "assurance", query: "S&P Global CSA OR \"Sustainability Yearbook\"", lang: "en" },
  { id: "msci", group: "ratings", name: "MSCI ESG 評級", url: "https://www.msci.com/our-solutions/esg-investing/esg-ratings", focus: "評級方法變更", frequency: "yearly", topic: "assurance", query: "MSCI ESG ratings methodology", lang: "en" },
  { id: "unepfi", group: "ratings", name: "UNEP FI", url: "https://www.unepfi.org", focus: "責任銀行原則、永續保險原則、淨零聯盟動態", frequency: "quarterly", topic: "finance", query: "UNEP FI \"Principles for Responsible Banking\" OR \"net-zero\" alliance", lang: "en" },
  { id: "pri", group: "ratings", name: "PRI（責任投資原則）", url: "https://www.unpri.org", focus: "投資人議合重點與指引", frequency: "quarterly", topic: "finance", query: "\"Principles for Responsible Investment\" PRI", lang: "en" },
  { id: "gfanz", group: "ratings", name: "GFANZ", url: "https://www.gfanzero.com", focus: "金融業淨零轉型計畫指引", frequency: "yearly", topic: "finance", query: "GFANZ net zero transition plan", lang: "en" },
  { id: "wbcsd-rm", group: "ratings", name: "WBCSD Reporting Matters", url: "https://www.wbcsd.org", focus: "年度永續報告書品質調查與範例", frequency: "yearly", topic: "disclosure", query: "WBCSD \"Reporting Matters\"", lang: "en" },
  { id: "icap", group: "ratings", name: "ICAP 碳交易簡介", url: "https://icapcarbonaction.com", focus: "各國碳交易制度現況", frequency: "yearly", topic: "carbon", query: "ICAP emissions trading status report", lang: "en" },
  { id: "imf", group: "ratings", name: "IMF 綠色金融", url: "https://www.imf.org/en/Topics/climate-change", focus: "氣候金融與金融穩定研究", frequency: "yearly", topic: "finance", query: "IMF climate finance financial stability", lang: "en" },

  // ── 年度氣候與風險報告 ──
  { id: "wef", group: "reports", name: "WEF 全球風險報告", url: "https://www.weforum.org/publications/series/global-risks-report/", focus: "短期與長期風險排名", frequency: "yearly", topic: "climate", query: "WEF \"Global Risks Report\"", lang: "en" },
  { id: "wmo", group: "reports", name: "WMO 全球氣候狀態報告", url: "https://wmo.int", focus: "溫度、海平面、極端氣候統計", frequency: "yearly", topic: "climate", query: "WMO \"State of the Global Climate\"", lang: "en" },
  { id: "munichre", group: "reports", name: "Munich Re 天災損失統計", url: "https://www.munichre.com/en/risks/natural-disasters.html", focus: "全球天災損失與保險缺口", frequency: "yearly", topic: "climate", query: "Munich Re natural disaster losses", lang: "en" },
  { id: "iea-weo", group: "reports", name: "IEA 世界能源展望", url: "https://www.iea.org/topics/world-energy-outlook", focus: "能源轉型情境與投資趨勢", frequency: "yearly", topic: "climate", query: "IEA \"World Energy Outlook\"", lang: "en" },
  { id: "copernicus", group: "reports", name: "Copernicus 氣候重點", url: "https://climate.copernicus.eu", focus: "年度溫度紀錄", frequency: "yearly", topic: "climate", query: "Copernicus \"Global Climate Highlights\"", lang: "en" },
  { id: "ipcc", group: "reports", name: "IPCC", url: "https://www.ipcc.ch", focus: "評估報告與特別報告", frequency: "yearly", topic: "climate", query: "IPCC assessment report", lang: "en" },
  { id: "noaa", group: "reports", name: "NOAA 美國氣候災害", url: "https://www.ncei.noaa.gov/access/billions/", focus: "十億美元級氣候災害統計", frequency: "yearly", topic: "climate", query: "NOAA billion-dollar disasters", lang: "en" },
  { id: "un-sdg", group: "reports", name: "聯合國 SDG 報告", url: "https://unstats.un.org/sdgs/report/", focus: "17 項永續發展目標進度", frequency: "yearly", topic: "social", query: "\"Sustainable Development Goals Report\" UN", lang: "en" },

  // ── 社會影響力 ──
  { id: "giin", group: "social", name: "GIIN IRIS+", url: "https://iris.thegiin.org", focus: "影響力指標更新與時程", frequency: "quarterly", topic: "social", query: "GIIN \"IRIS+\"", lang: "en" },
  { id: "svi", group: "social", name: "Social Value International", url: "https://www.socialvalueint.org", focus: "SROI 方法、報告確信規定", frequency: "quarterly", topic: "social", query: "\"Social Value International\" SROI", lang: "en" },
  { id: "svuk", group: "social", name: "Social Value UK 報告資料庫", url: "https://socialvalueuk.org/reports/", focus: "SROI 報告案例", frequency: "yearly", topic: "social", query: "SROI report social value", lang: "en" },
  { id: "sv-tw", group: "social", name: "台灣社會價值協會", url: "https://www.socialvalue.org.tw", focus: "國內 SROI 課程與案例", frequency: "quarterly", topic: "social", query: "社會價值協會 OR SROI 社會投資報酬率", lang: "zh" },
  { id: "ungc", group: "social", name: "聯合國全球盟約", url: "https://unglobalcompact.org", focus: "十大原則、人權與勞動指引", frequency: "yearly", topic: "social", query: "\"UN Global Compact\"", lang: "en" },
  { id: "undp-sdg", group: "social", name: "UNDP SDG Impact", url: "https://sdgimpact.undp.org", focus: "SDG 影響力實務標準", frequency: "yearly", topic: "social", query: "\"SDG Impact\" UNDP standards", lang: "en" },

  // ── 媒體與顧問觀點 ──
  { id: "csrone", group: "media", name: "CSRone 永續智庫", url: "https://csrone.com", focus: "國內外永續新聞、年度台灣永續報告現況調查", frequency: "weekly", topic: "disclosure", query: "CSRone 永續", lang: "zh" },
  { id: "taise", group: "media", name: "TAISE 台灣永續能源研究基金會", url: "https://www.taise.org.tw", focus: "永續管理師證照、會員消息", frequency: "monthly", topic: "policy", query: "台灣永續能源研究基金會 OR TAISE 永續", lang: "zh" },
  { id: "gvm-esg", group: "media", name: "遠見 ESG", url: "https://esg.gvm.com.tw", focus: "永續新聞與企業案例", frequency: "weekly", topic: "policy", query: "site:esg.gvm.com.tw", lang: "zh" },
  { id: "cw-csr", group: "media", name: "天下 CSR", url: "https://csr.cw.com.tw", focus: "企業案例與評比報導", frequency: "monthly", topic: "policy", query: "site:csr.cw.com.tw", lang: "zh" },
  { id: "ctee", group: "media", name: "工商時報", url: "https://www.ctee.com.tw", focus: "金管會政策、永續金融新聞", frequency: "weekly", topic: "finance", query: "工商時報 永續金融 OR 金管會 永續", lang: "zh" },
  { id: "big4", group: "media", name: "四大會計師事務所觀點（KPMG、PwC、EY、Deloitte）", url: "https://kpmg.com/tw/zh/home.html", focus: "新法規解讀與產業調查", frequency: "monthly", topic: "disclosure", query: "勤業眾信 OR 安侯建業 OR 資誠 OR 安永 永續 ESG", lang: "zh" },
];

export const BIG4_LINKS = [
  { name: "KPMG", url: "https://kpmg.com/tw/zh/home.html" },
  { name: "PwC", url: "https://www.pwc.tw" },
  { name: "EY", url: "https://www.ey.com/zh_tw" },
  { name: "Deloitte", url: "https://www.deloitte.com/tw/tc.html" },
];

// ── 年度報告行事曆（依圖片資料；「最近一次」之後由自動搜尋補上新版消息）──
export type AnnualReport = {
  id: string;
  months: number[]; // 通常發布的月份
  name: string;
  latest: string; // 最近一次發布
  watchId?: string; // 對應的追蹤清單項目
};

export const ANNUAL_REPORTS: AnnualReport[] = [
  { id: "munichre", months: [1], name: "Munich Re 前一年天災損失統計", latest: "2026 年 1 月 13 日", watchId: "munichre" },
  { id: "wef", months: [1], name: "WEF 全球風險報告", latest: "2026 年版", watchId: "wef" },
  { id: "wmo", months: [3], name: "WMO 全球氣候狀態報告", latest: "2026 年 3 月 23 日", watchId: "wmo" },
  { id: "sbti-trend", months: [4, 5, 6, 7, 8], name: "SBTi Trend Tracker", latest: "2025 年 8 月、2026 年 4 月", watchId: "sbti" },
  { id: "wbcsd-rm", months: [11], name: "WBCSD Reporting Matters", latest: "2024 年 11 月 7 日", watchId: "wbcsd-rm" },
  { id: "cop", months: [11], name: "聯合國氣候大會 COP", latest: "COP30：2025 年 11 月 10–21 日" },
];

/** 年度報告的發布月份內，改成每週檢查一次，避免一年只查一次而錯過 */
export function effectiveIntervalDays(entry: WatchEntry, now = new Date()) {
  const month = now.getMonth() + 1;
  const inReleaseWindow = ANNUAL_REPORTS.some(
    (r) => r.watchId === entry.id && r.months.includes(month),
  );
  return inReleaseWindow ? FREQUENCY_DAYS.weekly : FREQUENCY_DAYS[entry.frequency];
}
