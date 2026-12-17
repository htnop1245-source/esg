import { promises as fs } from "node:fs";
import path from "node:path";
import type { Digest, ItemSummary } from "./ai";
import { SOURCES, type RawItem, type Source } from "./sources";

export type NewsItem = RawItem & {
  firstSeenAt: string; // ISO：本站第一次抓到的時間，用來判斷「新消息」
  summary?: ItemSummary; // AI 摘要（按需產生後快取）
};

export type SourceState = {
  lastCheckedAt: string; // 上次成功檢查的時間
  lastError?: string; // 上次失敗的原因（成功後清除）
  lastErrorAt?: string;
};

type Store = {
  lastUpdatedAt: string | null;
  sourceState: Record<string, SourceState>; // 各來源的檢查紀錄
  items: NewsItem[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "news.json");
const DIGEST_FILE = path.join(DATA_DIR, "digest.json");
// 年度報告的消息要能保留一年以上，所以上限放寬
const MAX_ITEMS = 3000;
// 同時對外連線數，避免被 Google 新聞限流
const CONCURRENCY = 3;
const NEVER = new Date(0).toISOString();

async function readStore(): Promise<Store> {
  try {
    const raw = JSON.parse(await fs.readFile(DATA_FILE, "utf8")) as Partial<Store>;
    const items = (raw.items ?? []).map((i) => ({ ...i, kind: i.kind ?? "media" }));
    // 舊版資料只有 seenSources：轉成檢查紀錄，時間用上次更新時間
    const legacy = (raw as { seenSources?: string[] }).seenSources ?? [];
    const sourceState: Record<string, SourceState> = { ...raw.sourceState };
    for (const id of legacy) {
      sourceState[id] ??= { lastCheckedAt: raw.lastUpdatedAt ?? new Date(0).toISOString() };
    }
    return { lastUpdatedAt: raw.lastUpdatedAt ?? null, sourceState, items };
  } catch {
    return { lastUpdatedAt: null, sourceState: {}, items: [] };
  }
}

async function writeStore(store: Store) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
}

export async function getNews(since?: string) {
  const store = await readStore();
  const items = since
    ? store.items.filter((i) => i.firstSeenAt > since)
    : store.items;
  return { lastUpdatedAt: store.lastUpdatedAt, items };
}

export async function getItem(id: string) {
  const store = await readStore();
  return store.items.find((i) => i.id === id) ?? null;
}

/** 把 AI 摘要存回該則消息（重新讀檔再寫，避免覆蓋同時進行的更新） */
export async function saveSummary(id: string, summary: ItemSummary) {
  await withLock(async () => {
    const store = await readStore();
    const item = store.items.find((i) => i.id === id);
    if (!item) return;
    item.summary = summary;
    await writeStore(store);
  });
}

export async function getRecentItems(days: number) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const store = await readStore();
  return store.items.filter((i) => i.publishedAt >= since);
}

export async function getDigest(): Promise<Digest | null> {
  try {
    return JSON.parse(await fs.readFile(DIGEST_FILE, "utf8")) as Digest;
  } catch {
    return null;
  }
}

export async function saveDigest(digest: Digest) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DIGEST_FILE, JSON.stringify(digest, null, 2), "utf8");
}

// 簡單的寫檔鎖：同一時間只有一個讀改寫流程
let lock: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = lock.then(fn, fn);
  lock = next.catch(() => {});
  return next;
}

export async function getSourceStates() {
  const store = await readStore();
  return store.sourceState;
}

/** 某來源下次該檢查的時間 */
export function nextDueAt(src: Source, state: SourceState | undefined, now = new Date()) {
  if (!state) return now;
  return new Date(new Date(state.lastCheckedAt).getTime() + src.intervalDays(now) * 86_400_000);
}

export type RefreshResult = { added: NewsItem[]; errors: string[]; checked: number };

type RefreshOptions = {
  /** true：不管頻率，全部檢查（「立即更新」按鈕） */
  force?: boolean;
  /** 只檢查這些來源 */
  only?: string[];
};

let running: Promise<RefreshResult> | null = null;

/**
 * 檢查到期的來源，回傳這次新增的消息。
 * 每個來源依各自的建議頻率（每日／每週／每月／每季／每年）決定要不要檢查。
 */
export function refreshNews(opts: RefreshOptions = {}) {
  // 排程與手動更新同時發生時，等前一次結束再跑，避免重複抓
  const job: Promise<RefreshResult> = (running ?? Promise.resolve())
    .catch(() => {})
    .then(() => withLock(() => doRefresh(opts)));
  running = job;
  void job.finally(() => {
    if (running === job) running = null;
  });
  return job;
}

async function mapPool<T, R>(list: T[], size: number, fn: (x: T) => Promise<R>) {
  const results: PromiseSettledResult<R>[] = new Array(list.length);
  let next = 0;
  async function worker() {
    while (next < list.length) {
      const i = next++;
      try {
        results[i] = { status: "fulfilled", value: await fn(list[i]) };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, list.length) }, worker));
  return results;
}

async function doRefresh(opts: RefreshOptions): Promise<RefreshResult> {
  const store = await readStore();
  const nowDate = new Date();
  const now = nowDate.toISOString();

  const due = SOURCES.filter((s) => {
    if (opts.only && !opts.only.includes(s.sourceId)) return false;
    if (opts.force) return true;
    return nextDueAt(s, store.sourceState[s.sourceId], nowDate) <= nowDate;
  });
  if (due.length === 0) return { added: [], errors: [], checked: 0 };

  const byId = new Map(store.items.map((i) => [i.id, i]));
  const knownTitles = new Set(store.items.map((i) => i.title));
  const added: NewsItem[] = [];
  const errors: string[] = [];

  const results = await mapPool(due, CONCURRENCY, (s) => s.fetch());
  results.forEach((r, idx) => {
    const src = due[idx];
    if (r.status === "rejected") {
      const reason = r.reason instanceof Error ? r.reason.message : String(r.reason);
      errors.push(`${src.name} 取得失敗：${reason}`);
      store.sourceState[src.sourceId] = {
        ...(store.sourceState[src.sourceId] ?? { lastCheckedAt: NEVER }),
        lastError: reason,
        lastErrorAt: now,
      };
      return;
    }
    // 某個來源第一次抓：舊消息直接收進來，不算新消息，避免一次跳出幾十則通知
    const prev = store.sourceState[src.sourceId];
    const firstTime = !prev || prev.lastCheckedAt === NEVER;
    store.sourceState[src.sourceId] = { lastCheckedAt: now };
    for (const item of r.value) {
      if (!item.id) continue;
      const existing = byId.get(item.id);
      if (existing) {
        // 已收過的消息，被追蹤清單再找到時補上標記
        if (item.watch && !existing.watch) existing.watch = item.watch;
        continue;
      }
      if (knownTitles.has(item.title)) continue;
      knownTitles.add(item.title);
      const stored = { ...item, firstSeenAt: firstTime ? item.publishedAt : now };
      byId.set(stored.id, stored);
      store.items.push(stored);
      if (!firstTime) added.push(stored);
    }
  });

  store.items = store.items
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, MAX_ITEMS);
  store.lastUpdatedAt = now;
  await writeStore(store);

  return { added, errors, checked: due.length };
}
