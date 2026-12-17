"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { scoreItems, type Importance } from "@/lib/importance";
import { TOPICS, topicLabel } from "@/lib/topics";
import { WATCHLIST } from "@/lib/watchlist";

const WATCH_NAME = new Map(WATCHLIST.map((w) => [w.id, w.name]));

type NewsItem = {
  id: string;
  title: string;
  source: string;
  link: string;
  topic: string;
  kind: "official" | "media";
  publishedAt: string;
  firstSeenAt: string;
  summary?: ItemSummary;
  watch?: string;
};

type ItemSummary = { text: string; basis: "article" | "title"; generatedAt: string };

type NewsResponse = { lastUpdatedAt: string | null; items: NewsItem[]; storageWarning?: string | null };

const POLL_MS = 60 * 1000; // 每分鐘檢查一次有沒有新消息
const READ_KEY = "esg:lastReadAt";
const BASE_TITLE = "ESG 管理師資訊站";

function formatTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export default function NewsFeed() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [lastReadAt, setLastReadAt] = useState<string | null>(null);
  const [topic, setTopic] = useState<string>("all");
  const [kind, setKind] = useState<"all" | "official" | "media">("all");
  const [sortBy, setSortBy] = useState<"importance" | "time">("importance");
  const [now, setNow] = useState(0); // 計算「多新」用；收到資料時才設定（不能在預先產生頁面時取時間）
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null); // 部署設定問題（例如沒有資料庫）
  const [bootstrapping, setBootstrapping] = useState(false); // 資料庫是空的，正在抓第一批
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const latestSeen = useRef<string>("");
  const knownIds = useRef<Set<string>>(new Set());

  const announce = useCallback((freshIn: NewsItem[]) => {
    let fresh = freshIn;
    if (fresh.length === 0) return;
    // 通知時把最重要的放第一則
    const scores = scoreItems(fresh, Date.now());
    fresh = [...fresh].sort((a, b) => scores.get(b.id)!.score - scores.get(a.id)!.score);
    const msg =
      fresh.length === 1 ? fresh[0].title : `${fresh[0].title} 等 ${fresh.length} 則新消息`;
    setToast(msg);
    if ("Notification" in window && Notification.permission === "granted") {
      const n = new Notification(`ESG 新消息（${fresh.length} 則）`, {
        body: msg,
        tag: "esg-news",
      });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    }
  }, []);

  const applyItems = useCallback((data: NewsResponse, notify: boolean) => {
    setLastUpdatedAt(data.lastUpdatedAt);
    setNow(Date.now());
    const fresh = data.items.filter((i) => !knownIds.current.has(i.id));
    if (fresh.length === 0) return;
    fresh.forEach((i) => knownIds.current.add(i.id));
    if (notify) announce(fresh);
    setItems((prev) =>
      [...fresh, ...prev].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    );
    const newest = data.items.reduce(
      (m, i) => (i.firstSeenAt > m ? i.firstSeenAt : m),
      latestSeen.current,
    );
    latestSeen.current = newest;
  }, [announce]);

  // 初次載入
  useEffect(() => {
    let stored = localStorage.getItem(READ_KEY);
    if (!stored) {
      // 第一次造訪：之前的消息都算已讀，從現在開始提醒
      stored = new Date().toISOString();
      localStorage.setItem(READ_KEY, stored);
    }
    const readAt = stored;
    const perm = "Notification" in window ? Notification.permission : "unsupported";

    (async () => {
      try {
        const res = await fetch("/api/news");
        const data = (await res.json()) as NewsResponse & { error?: string };
        setLastReadAt(readAt);
        setPermission(perm);
        if (!res.ok) {
          setProblem(data.error ?? `讀取資料失敗（HTTP ${res.status}）`);
          return;
        }
        setStorageWarning(data.storageWarning ?? null);
        applyItems(data, false);
        if (data.items.length > 0) return;

        // 資料庫是空的（例如剛部署到 Vercel）：自動抓第一批，不用等每天的排程
        setLoading(false);
        setBootstrapping(true);
        const r = await fetch("/api/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ includeItems: true }),
        });
        const result = (await r.json()) as { error?: string; errors?: string[]; news?: NewsResponse };
        if (!r.ok) {
          setProblem(result.error ?? `抓取資料失敗（HTTP ${r.status}）`);
          return;
        }
        const full = result.news ?? ((await (await fetch("/api/news")).json()) as NewsResponse);
        applyItems(full, false);
        if (full.items.length === 0) {
          setProblem(
            `抓取完成但沒有取得任何消息。${result.errors?.length ? `失敗原因：${result.errors.slice(0, 3).join("；")}` : ""}`,
          );
        }
      } catch (e) {
        setProblem(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
        setBootstrapping(false);
      }
    })();
  }, [applyItems]);

  // 定期檢查新消息
  useEffect(() => {
    const timer = setInterval(async () => {
      const qs = latestSeen.current ? `?since=${encodeURIComponent(latestSeen.current)}` : "";
      try {
        const res = await fetch(`/api/news${qs}`);
        applyItems((await res.json()) as NewsResponse, true);
      } catch {
        /* 網路暫時失敗就等下一輪 */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [applyItems]);

  const unreadCount = useMemo(
    () => (lastReadAt ? items.filter((i) => i.firstSeenAt > lastReadAt).length : 0),
    [items, lastReadAt],
  );

  // 分頁標題顯示未讀數
  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) ${BASE_TITLE}` : BASE_TITLE;
  }, [unreadCount]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  const byKind = useMemo(
    () => (kind === "all" ? items : items.filter((i) => i.kind === kind)),
    [items, kind],
  );

  const importance = useMemo(() => scoreItems(items, now), [items, now]);

  const visible = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const list = byKind.filter(
      (i) =>
        (topic === "all" || i.topic === topic) &&
        (!kw || i.title.toLowerCase().includes(kw) || i.source.toLowerCase().includes(kw)),
    );
    if (sortBy === "time") return list; // items 本來就依時間排序
    return [...list].sort(
      (a, b) =>
        (importance.get(b.id)?.score ?? 0) - (importance.get(a.id)?.score ?? 0) ||
        b.publishedAt.localeCompare(a.publishedAt),
    );
  }, [byKind, topic, keyword, sortBy, importance]);

  const highCount = useMemo(
    () => visible.filter((i) => importance.get(i.id)?.level === "high").length,
    [visible, importance],
  );

  const countByTopic = useMemo(() => {
    const m: Record<string, number> = {};
    for (const i of byKind) m[i.topic] = (m[i.topic] ?? 0) + 1;
    return m;
  }, [byKind]);

  const officialCount = useMemo(() => items.filter((i) => i.kind === "official").length, [items]);

  async function enableNotifications() {
    if (!("Notification" in window)) return;
    const p = await Notification.requestPermission();
    setPermission(p);
    if (p === "granted") {
      new Notification("通知已開啟", { body: "有 ESG 新消息時會在這裡提醒你。" });
    }
  }

  async function refreshNow() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      const result = (await res.json()) as {
        added: number;
        errors: string[];
        checked: number;
        error?: string;
      };
      if (!res.ok) {
        setToast(`更新失敗：${result.error ?? `HTTP ${res.status}`}`);
        return;
      }
      const { added, errors, checked } = result;
      const qs = latestSeen.current ? `?since=${encodeURIComponent(latestSeen.current)}` : "";
      const data = (await (await fetch(`/api/news${qs}`)).json()) as NewsResponse;
      applyItems(data, true);
      if (added === 0)
        setToast(
          errors.length
            ? `已檢查 ${checked} 個來源，${errors.length} 個失敗：${errors[0]}`
            : `已檢查 ${checked} 個來源，目前沒有新消息`,
        );
    } catch {
      setToast("更新失敗，請稍後再試");
    } finally {
      setRefreshing(false);
    }
  }

  function markAllRead() {
    const now = new Date().toISOString();
    localStorage.setItem(READ_KEY, now);
    setLastReadAt(now);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 狀態列 */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
          </span>
          <span className="text-sm text-slate-600">
            自動追蹤中 · 上次更新 {formatTime(lastUpdatedAt)}
          </span>
        </div>
        {unreadCount > 0 && (
          <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-xs font-semibold text-white">
            {unreadCount} 則未讀
          </span>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          {permission === "default" && (
            <button
              onClick={enableNotifications}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-600"
            >
              🔔 開啟桌面通知
            </button>
          )}
          {permission === "granted" && (
            <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm text-emerald-700">
              🔔 桌面通知已開啟
            </span>
          )}
          {permission === "denied" && (
            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-500">
              通知被封鎖，請到瀏覽器網址列左側允許
            </span>
          )}
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              全部標為已讀
            </button>
          )}
          <button
            onClick={refreshNow}
            disabled={refreshing}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {refreshing ? "更新中…" : "立即更新"}
          </button>
        </div>
      </section>

      {/* 篩選 */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">排序</span>
          {(
            [
              ["importance", "依重要性"],
              ["time", "依時間"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setSortBy(k)}
              className={`rounded-lg px-3 py-1.5 transition ${
                sortBy === k ? "bg-orange-500 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
          {sortBy === "importance" && (
            <span className="text-xs text-slate-400">
              {highCount} 則重要・依官方公告、法規變動、來源權威、多家報導與新近程度評分（滑鼠移到標籤可看原因）
            </span>
          )}
        </div>
        <div className="inline-flex w-fit rounded-xl border border-slate-200 bg-white p-1 text-sm">
          {(
            [
              ["all", `全部來源 ${items.length}`],
              ["official", `🏛 官方 ${officialCount}`],
              ["media", `📰 媒體 ${items.length - officialCount}`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`rounded-lg px-3 py-1.5 transition ${
                kind === k ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <TopicChip active={topic === "all"} onClick={() => setTopic("all")}>
            全部主題 <span className="opacity-60">{byKind.length}</span>
          </TopicChip>
          {TOPICS.map((t) => (
            <TopicChip key={t.id} active={topic === t.id} onClick={() => setTopic(t.id)}>
              {t.label} <span className="opacity-60">{countByTopic[t.id] ?? 0}</span>
            </TopicChip>
          ))}
        </div>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜尋標題或來源，例如：碳費、金管會、CSRone"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
        />
      </section>

      {/* 消息列表 */}
      <section className="flex flex-col gap-3">
        {loading && <p className="py-10 text-center text-slate-500">載入中…</p>}
        {storageWarning && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            ⚠️ {storageWarning}
          </div>
        )}
        {problem && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <p className="font-semibold">⚠️ 網站設定需要處理</p>
            <p className="mt-1">{problem}</p>
            <p className="mt-2 text-xs text-rose-600">
              設定檢查：<a href="/api/status" target="_blank" className="underline">/api/status</a>
            </p>
          </div>
        )}
        {bootstrapping && (
          <p className="rounded-xl bg-emerald-50 py-10 text-center text-emerald-800">
            ⏳ 第一次啟動，正在從 70 多個來源抓取第一批消息，約需 1～2 分鐘，請不要關閉頁面…
          </p>
        )}
        {!loading && !bootstrapping && !problem && items.length === 0 && (
          <p className="py-10 text-center text-slate-500">目前沒有消息，請按「立即更新」。</p>
        )}
        {!loading && items.length > 0 && visible.length === 0 && (
          <p className="py-10 text-center text-slate-500">沒有符合條件的消息。</p>
        )}
        {visible.map((item) => {
          const unread = lastReadAt !== null && item.firstSeenAt > lastReadAt;
          return (
            <NewsCard key={item.id} item={item} unread={unread} importance={importance.get(item.id)} />
          );
        })}
      </section>

      {/* 新消息提示 */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-xl bg-slate-900 p-4 text-sm text-white shadow-xl">
          <div className="mb-1 font-semibold">🌱 ESG 消息</div>
          <p className="line-clamp-3 text-slate-200">{toast}</p>
          <button onClick={() => setToast(null)} className="mt-2 text-xs text-emerald-300 hover:underline">
            關閉
          </button>
        </div>
      )}
    </div>
  );
}

const LEVEL_STYLE = {
  high: { label: "🔥 重要", className: "bg-orange-500 text-white" },
  medium: { label: "值得關注", className: "bg-orange-100 text-orange-700" },
  low: null,
} as const;

function NewsCard({
  item,
  unread,
  importance,
}: {
  item: NewsItem;
  unread: boolean;
  importance?: Importance;
}) {
  const level = importance ? LEVEL_STYLE[importance.level] : null;
  const [summary, setSummary] = useState<ItemSummary | undefined>(item.summary);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function summarize(force = false) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, force }),
      });
      const data = (await res.json()) as { summary?: ItemSummary; error?: string };
      if (!res.ok || !data.summary) throw new Error(data.error ?? "摘要失敗");
      setSummary(data.summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      className={`rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md ${
        unread ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-100"
      }`}
    >
      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
        {unread && <span className="rounded bg-rose-500 px-1.5 py-0.5 font-semibold text-white">NEW</span>}
        {level && importance && (
          <span
            title={`重要性 ${importance.score} 分：${importance.reasons.join("、") || "一般消息"}`}
            className={`cursor-help rounded px-1.5 py-0.5 font-semibold ${level.className}`}
          >
            {level.label}
          </span>
        )}
        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">{topicLabel(item.topic)}</span>
        {item.kind === "official" && (
          <span className="rounded bg-sky-600 px-1.5 py-0.5 font-semibold text-white">官方</span>
        )}
        {item.watch && WATCH_NAME.has(item.watch) && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">追蹤：{WATCH_NAME.get(item.watch)}</span>
        )}
        <span className="text-slate-500">{item.source}</span>
        <span className="text-slate-400">
          · {item.kind === "official" ? formatDate(item.publishedAt) : formatTime(item.publishedAt)}
        </span>
        {!summary && (
          <button
            onClick={() => summarize()}
            disabled={busy}
            className="ml-auto rounded-md border border-violet-200 px-2 py-0.5 text-violet-700 hover:bg-violet-50 disabled:opacity-60"
          >
            {busy ? "AI 閱讀中…" : "✨ AI 摘要"}
          </button>
        )}
      </div>
      <a
        href={item.link}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium leading-relaxed text-slate-800 hover:text-emerald-700 hover:underline"
      >
        {item.title}
      </a>
      {summary && (
        <div className="mt-2 rounded-lg bg-violet-50 p-3 text-sm leading-relaxed text-slate-700">
          <p>✨ {summary.text}</p>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
            <span>{summary.basis === "article" ? "依原文摘要" : "未能讀取原文，僅依標題"}</span>
            <button onClick={() => summarize(true)} disabled={busy} className="hover:text-violet-600">
              {busy ? "重新產生中…" : "重新產生"}
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}
    </article>
  );
}

function TopicChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm transition ${
        active
          ? "bg-emerald-600 text-white shadow-sm"
          : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
      }`}
    >
      {children}
    </button>
  );
}
