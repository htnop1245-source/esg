// ESG 管理師需追蹤的主題
// 有 query 的主題，每天用 Google 新聞搜尋一次；其餘主題由追蹤清單（watchlist.ts）依各網站頻率更新
export type Topic = {
  id: string;
  label: string;
  query?: string;
};

export const TOPICS: Topic[] = [
  { id: "policy", label: "法規政策", query: "ESG 金管會 OR 永續 法規" },
  { id: "carbon", label: "碳費・碳交易", query: "碳費 OR 碳交易 OR 碳權" },
  { id: "inventory", label: "溫室氣體盤查", query: "溫室氣體盤查 OR 碳盤查 OR ISO 14064" },
  { id: "disclosure", label: "永續揭露準則", query: "IFRS S1 S2 OR ISSB OR 永續報告書 OR GRI 準則" },
  { id: "cbam", label: "國際碳關稅", query: "CBAM 碳邊境 OR 歐盟 碳關稅" },
  { id: "netzero", label: "淨零轉型", query: "淨零排放 企業 OR 淨零轉型" },
  { id: "finance", label: "永續金融" },
  { id: "assurance", label: "確信與評等" },
  { id: "social", label: "社會影響力" },
  { id: "climate", label: "氣候風險報告" },
];

export function topicLabel(id: string) {
  return TOPICS.find((t) => t.id === id)?.label ?? id;
}
