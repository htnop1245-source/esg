// 資料儲存：
// - 在 Vercel 上：用 Upstash Redis（Vercel Marketplace 一鍵建立，會自動注入環境變數）
//   因為 Vercel 部署後的檔案系統是唯讀的，不能寫 data/ 資料夾
// - 在自己電腦上：沒有 Redis 環境變數時，存在專案的 data/ 資料夾
// - 在 Vercel 上但還沒設定 Redis：暫存在 /tmp（唯一可寫的位置），網站可以先用，
//   但伺服器重啟後資料會消失，所以頁面會顯示提醒
import { promises as fs } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";

const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

const redis = REDIS_URL && REDIS_TOKEN ? new Redis({ url: REDIS_URL, token: REDIS_TOKEN }) : null;

const TEMP_MODE = !redis && Boolean(process.env.VERCEL);
const DATA_DIR = TEMP_MODE ? "/tmp/esg-data" : path.join(process.cwd(), "data");
const KEY_PREFIX = "esg:";

export const storageKind = redis ? "redis" : TEMP_MODE ? "temporary" : "file";

/** 暫存模式時給使用者看的提醒（不是錯誤，網站照常運作） */
export const storageWarning = TEMP_MODE
  ? "目前為暫存模式：尚未連結資料庫，資料存在暫存空間，伺服器重啟後會重新抓取，已讀狀態與 AI 摘要也不會保留。要永久保存，請到 Vercel 專案的 Storage 分頁建立「Upstash for Redis」並連結到此專案，然後重新部署（Redeploy）。"
  : null;

/** 儲存設定有無法運作的問題時回傳說明（沒問題回傳 null） */
export function storageProblem(): string | null {
  return null;
}

/** 把錯誤轉成 API 回應 */
export function errorResponse(e: unknown, status = 500) {
  const message = storageProblem() ?? (e instanceof Error ? e.message : String(e));
  console.error("[ESG]", e);
  return Response.json({ error: message }, { status });
}

export async function readJSON<T>(key: string): Promise<T | null> {
  if (redis) return (await redis.get<T>(KEY_PREFIX + key)) ?? null;
  let text: string;
  try {
    text = await fs.readFile(path.join(DATA_DIR, `${key}.json`), "utf8");
  } catch {
    return null; // 檔案還不存在
  }
  return JSON.parse(text) as T; // 檔案壞掉時丟出錯誤，不要當成空資料
}

export async function writeJSON(key: string, value: unknown) {
  if (redis) {
    await redis.set(KEY_PREFIX + key, value);
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(path.join(DATA_DIR, `${key}.json`), JSON.stringify(value, null, 2), "utf8");
}
