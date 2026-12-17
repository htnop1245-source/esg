// 資料儲存：
// - 在 Vercel 上：用 Upstash Redis（Vercel Marketplace 一鍵建立，會自動注入環境變數）
//   因為 Vercel 部署後的檔案系統是唯讀的，不能寫 data/ 資料夾
// - 在自己電腦上：沒有 Redis 環境變數時，存在專案的 data/ 資料夾
import { promises as fs } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";

const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

const redis = REDIS_URL && REDIS_TOKEN ? new Redis({ url: REDIS_URL, token: REDIS_TOKEN }) : null;

const DATA_DIR = path.join(process.cwd(), "data");
const KEY_PREFIX = "esg:";

export const storageKind = redis ? "redis" : "file";

if (!redis && process.env.VERCEL) {
  console.error(
    "[ESG] 在 Vercel 上找不到 Redis 環境變數（KV_REST_API_URL / KV_REST_API_TOKEN），資料將無法儲存。" +
      "請到 Vercel 專案的 Storage 分頁建立 Upstash Redis 並連結到此專案。",
  );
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
