import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { topicLabel } from "./topics";
import type { NewsItem } from "./news-store";

const MODEL = "claude-opus-5-5";
// Claude 若因安全分類拒答，伺服器端自動改用備援模型重試
const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
  fallbacks: "default" as const,
};

let client: Anthropic | null = null;
function getClient() {
  // 憑證依序讀 ANTHROPIC_API_KEY → ANTHROPIC_AUTH_TOKEN → `ant auth login` 的登入
  client ??= new Anthropic();
  return client;
}

export class AiNotConfiguredError extends Error {}

/** 把 SDK 錯誤轉成給使用者看的訊息 */
export function describeAiError(e: unknown) {
  if (e instanceof AiNotConfiguredError) return e.message;
  if (e instanceof Anthropic.AuthenticationError) return "Claude API 金鑰無效或登入已過期";
  if (e instanceof Anthropic.RateLimitError) return "Claude API 請求太頻繁，請稍後再試";
  if (e instanceof Anthropic.APIError) {
    if (/credit balance/i.test(e.message)) return "Claude API 額度不足，請到 Console 儲值";
    return `Claude API 錯誤（${e.status ?? "連線"}）：${e.message}`;
  }
  if (e instanceof Error && /credentials|api key|apiKey|authToken/i.test(e.message)) {
    return "尚未設定 Claude API：請設定 ANTHROPIC_API_KEY 或執行 ant auth login";
  }
  return e instanceof Error ? e.message : String(e);
}

const SYSTEM = `你是協助台灣 ESG 管理師（企業永續、碳管理、永續揭露負責人）追蹤資訊的助理。
一律使用台灣繁體中文與台灣慣用的法規名詞。只根據提供的內容撰寫，不要編造數字、日期或法規條文；資訊不足時直接說明。`;

// ───────── 單則消息摘要 ─────────

export type ItemSummary = {
  text: string;
  basis: "article" | "title"; // article：有讀到原文；title：只依標題推測
  generatedAt: string;
};

const ItemSummarySchema = z.object({
  summary: z.string().describe("2～4 句摘要：發生什麼事、對企業 ESG 實務的影響或該注意的地方"),
  read_article: z.boolean().describe("是否成功讀到原文內容"),
});

export async function summarizeItem(item: NewsItem): Promise<ItemSummary> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: `請讀取這則消息的原文並摘要給 ESG 管理師。

標題：${item.title}
來源：${item.source}
發布日期：${item.publishedAt.slice(0, 10)}
主題：${topicLabel(item.topic)}
網址：${item.link}

先用 web_fetch 讀取網址。若讀不到原文（例如轉址、付費牆、錯誤），就只根據標題寫一句保守的說明，並把 read_article 設為 false。`,
    },
  ];

  // 第一步：讓 Claude 用 web_fetch 讀原文並寫摘要（伺服器工具可能 pause_turn，需接續）
  let response = await createWithWebFetch(messages);
  for (let i = 0; i < 3 && response.stop_reason === "pause_turn"; i++) {
    messages.push({ role: "assistant", content: response.content });
    response = await createWithWebFetch(messages);
  }
  if (response.stop_reason === "refusal") throw new Error("Claude 拒絕摘要這則內容");

  const parsed = response.parsed_output;
  if (!parsed) throw new Error("AI 回傳格式錯誤，請再試一次");
  return {
    text: parsed.summary.trim(),
    basis: parsed.read_article ? "article" : "title",
    generatedAt: new Date().toISOString(),
  };
}

function createWithWebFetch(messages: Anthropic.Beta.BetaMessageParam[]) {
  return getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "low", format: betaZodOutputFormat(ItemSummarySchema) },
    system: SYSTEM,
    tools: [{ type: "web_fetch_20260318", name: "web_fetch", max_uses: 2, max_content_tokens: 20000 }],
    messages,
  });
}

// ───────── 近期重點彙整 ─────────

export type Digest = {
  headline: string;
  sections: { topic: string; points: string[] }[];
  actions: string[];
  itemCount: number;
  rangeDays: number;
  generatedAt: string;
};

const DigestSchema = z.object({
  headline: z.string().describe("一句話總結這段期間最重要的動態"),
  sections: z
    .array(
      z.object({
        topic: z.string().describe("主題名稱"),
        points: z.array(z.string()).describe("2～4 個重點，每點一句，可註明來源單位"),
      }),
    )
    .describe("依主題分組，只列有消息的主題，官方公告優先"),
  actions: z.array(z.string()).describe("3～5 項 ESG 管理師近期該做或該留意的事"),
});

export async function generateDigest(items: NewsItem[], rangeDays: number): Promise<Digest> {
  if (items.length === 0) throw new Error(`最近 ${rangeDays} 天沒有消息可以彙整`);

  const list = items
    .map(
      (i, n) =>
        `${n + 1}. [${i.kind === "official" ? "官方" : "媒體"}][${topicLabel(i.topic)}] ${i.publishedAt.slice(0, 10)} ${i.source}｜${i.title}${
          i.summary ? `\n   摘要：${i.summary.text}` : ""
        }`,
    )
    .join("\n");

  const stream = getClient().beta.messages.stream({
    model: MODEL,
    max_tokens: 64000,
    ...FALLBACK,
    output_config: { effort: "medium", format: betaZodOutputFormat(DigestSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `以下是最近 ${rangeDays} 天收集到的 ${items.length} 則 ESG 相關消息（官方公告與媒體報導）。
請整理成給 ESG 管理師的重點簡報：合併重複報導、官方公告優先、點出對企業實務的影響。

${list}`,
      },
    ],
  });
  const response = await stream.finalMessage();
  if (response.stop_reason === "refusal") throw new Error("Claude 拒絕彙整這些內容");

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("AI 沒有回傳內容");
  const parsed = DigestSchema.parse(JSON.parse(textBlock.text));
  return { ...parsed, itemCount: items.length, rangeDays, generatedAt: new Date().toISOString() };
}
