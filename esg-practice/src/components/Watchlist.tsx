"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Frequency = "weekly" | "monthly" | "quarterly" | "yearly";

const FREQ_LABEL: Record<Frequency, string> = {
  weekly: "每週",
  monthly: "每月",
  quarterly: "每季",
  yearly: "每年",
};

const FREQ_STYLE: Record<Frequency, string> = {
  weekly: "bg-sky-100 text-sky-700",
  monthly: "bg-teal-100 text-teal-700",
  quarterly: "bg-green-100 text-green-700",
  yearly: "bg-amber-100 text-amber-700",
};

type Entry = {
  id: string;
  group: string;
  name: string;
  url: string;
  focus: string;
  frequency: Frequency;
  officialFeed?: string;
  sourceIds: string[];
  lastCheckedAt: string | null;
  nextDueAt: string | null;
  intervalDays: number | null;
  errors: string[];
  relatedCount: number;
  recent: { id: string; title: string; link: string; source: string; publishedAt: string }[];
};

type AnnualReport = { id: string; months: number[]; name: string; latest: string; watchId?: string };

type Data = {
  groups: { id: string; label: string }[];
  entries: Entry[];
  annualReports: AnnualReport[];
  big4: { name: string; url: string }[];
};

function fmtDate(iso: string | null) {
  if (!iso) return "尚未檢查";
  return new Date(iso).toLocaleDateString("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function monthsLabel(months: number[]) {
  return months.length > 1 ? `${months[0]}–${months.at(-1)} 月` : `${months[0]} 月`;
}

export default function Watchlist() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [freq, setFreq] = useState<Frequency | "all">("all");
  const [checking, setChecking] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [now, setNow] = useState(0); // 資料載入的時間，用來標示逾期與本月報告

  const load = useCallback(async () => {
    const res = await fetch("/api/watchlist");
    setNow(Date.now());
    setData((await res.json()) as Data);
  }, []);

  useEffect(() => {
    fetch("/api/watchlist")
      .then((r) => r.json() as Promise<Data>)
      .then((d) => {
        const err = (d as Data & { error?: string }).error;
        if (err) return setError(err);
        setNow(Date.now());
        setData(d);
      })
      .catch((e) => setError(String(e)));
  }, []);

  async function checkNow(e: Entry) {
    setChecking(e.id);
    setMessage(null);
    try {
      const res = await fetch("/api/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ only: e.sourceIds }),
      });
      const r = (await res.json()) as { added: number; errors: string[] };
      setMessage(
        r.errors.length
          ? `${e.name}：檢查失敗（${r.errors[0]}）`
          : `${e.name}：檢查完成，新增 ${r.added} 則`,
      );
      await load();
    } finally {
      setChecking(null);
    }
  }

  const month = new Date(now).getMonth() + 1;
  const upcoming = useMemo(
    () =>
      data?.annualReports.filter(
        (r) => r.months.includes(month) || r.months.includes((month % 12) + 1),
      ) ?? [],
    [data, month],
  );

  if (error)
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        ⚠️ {error}
      </div>
    );
  if (!data) return <p className="py-10 text-center text-slate-500">載入中…</p>;

  const entries = freq === "all" ? data.entries : data.entries.filter((e) => e.frequency === freq);
  return (
    <div className="flex flex-col gap-8">
      {/* 年度報告行事曆 */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
        <h2 className="mb-3 text-lg font-bold text-slate-900">📅 年度報告行事曆</h2>
        {upcoming.length > 0 && (
          <p className="mb-3 rounded-lg bg-white p-3 text-sm text-amber-800 shadow-sm">
            🔔 本月或下個月預計發布：{upcoming.map((r) => r.name).join("、")}
            （發布月份內改為每週自動搜尋一次）
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="py-1.5 pr-4 font-medium">近年發布月份</th>
                <th className="py-1.5 pr-4 font-medium">報告</th>
                <th className="py-1.5 font-medium">最近一次</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {data.annualReports.map((r) => (
                <tr key={r.id} className={r.months.includes(month) ? "font-semibold text-amber-900" : ""}>
                  <td className="py-1.5 pr-4 whitespace-nowrap">{monthsLabel(r.months)}</td>
                  <td className="py-1.5 pr-4">{r.name}</td>
                  <td className="py-1.5">{r.latest}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 頻率篩選 */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "weekly", "monthly", "quarterly", "yearly"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFreq(f)}
            className={`rounded-full px-3.5 py-1.5 text-sm ${
              freq === f ? "bg-emerald-600 text-white" : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            {f === "all" ? `全部 ${data.entries.length}` : `${FREQ_LABEL[f]} ${data.entries.filter((e) => e.frequency === f).length}`}
          </button>
        ))}
        {message && <span className="ml-auto text-sm text-slate-600">{message}</span>}
      </div>

      {data.groups.map((g) => {
        const list = entries.filter((e) => e.group === g.id);
        if (list.length === 0) return null;
        return (
          <section key={g.id}>
            <h2 className="mb-3 text-lg font-bold text-slate-900">{g.label}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {list.map((e) => {
                const overdue = e.nextDueAt && new Date(e.nextDueAt).getTime() < now;
                return (
                  <article key={e.id} className="flex flex-col rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                    <div className="mb-1 flex items-start gap-2">
                      <a
                        href={e.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-800 hover:underline"
                      >
                        {e.name}
                      </a>
                      <span className={`ml-auto shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${FREQ_STYLE[e.frequency]}`}>
                        {FREQ_LABEL[e.frequency]}
                      </span>
                    </div>
                    {e.id === "big4" && (
                      <div className="mb-1 flex gap-2 text-xs">
                        {data.big4.map((b) => (
                          <a key={b.name} href={b.url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">
                            {b.name}
                          </a>
                        ))}
                      </div>
                    )}
                    <p className="text-sm text-slate-600">{e.focus}</p>
                    {e.officialFeed && (
                      <p className="mt-1 text-xs text-sky-700">🏛 另直接讀取官網：{e.officialFeed}</p>
                    )}

                    {e.recent.length > 0 && (
                      <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs">
                        {e.recent.map((r) => (
                          <li key={r.id} className="truncate">
                            <span className="text-slate-400">{r.publishedAt.slice(5, 10)} </span>
                            <a href={r.link} target="_blank" rel="noopener noreferrer" className="text-slate-700 hover:text-emerald-700">
                              {r.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-slate-400">
                      <span>上次檢查 {fmtDate(e.lastCheckedAt)}</span>
                      <span className={overdue ? "text-rose-500" : ""}>下次 {fmtDate(e.nextDueAt)}</span>
                      <span>相關消息 {e.relatedCount} 則</span>
                      <button
                        onClick={() => checkNow(e)}
                        disabled={checking !== null}
                        className="ml-auto rounded-md border border-slate-200 px-2 py-0.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {checking === e.id ? "檢查中…" : "立即檢查"}
                      </button>
                    </div>
                    {e.errors.length > 0 && <p className="mt-1 text-xs text-rose-600">{e.errors[0]}</p>}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
