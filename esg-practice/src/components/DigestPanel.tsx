"use client";

import { useEffect, useState } from "react";

type Digest = {
  headline: string;
  sections: { topic: string; points: string[] }[];
  actions: string[];
  itemCount: number;
  rangeDays: number;
  generatedAt: string;
};

const RANGES = [3, 7, 14];

export default function DigestPanel() {
  const [digest, setDigest] = useState<Digest | null>(null);
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    fetch("/api/digest")
      .then((r) => r.json() as Promise<{ digest: Digest | null }>)
      .then((d) => setDigest(d.digest))
      .catch(() => {});
  }, []);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/digest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days }),
      });
      const data = (await res.json()) as { digest?: Digest; error?: string };
      if (!res.ok || !data.digest) throw new Error(data.error ?? "產生失敗");
      setDigest(data.digest);
      setOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-6 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold text-slate-900">✨ AI 重點彙整</h2>
        {digest && (
          <span className="text-xs text-slate-500">
            最近 {digest.rangeDays} 天・{digest.itemCount} 則・產生於{" "}
            {new Date(digest.generatedAt).toLocaleString("zh-TW", {
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            disabled={busy}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
          >
            {RANGES.map((d) => (
              <option key={d} value={d}>
                最近 {d} 天
              </option>
            ))}
          </select>
          <button
            onClick={generate}
            disabled={busy}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-60"
          >
            {busy ? "AI 彙整中…（約 1 分鐘）" : digest ? "重新彙整" : "產生彙整"}
          </button>
          {digest && (
            <button
              onClick={() => setOpen((o) => !o)}
              className="rounded-lg px-2 py-1.5 text-sm text-slate-500 hover:bg-white"
            >
              {open ? "收合" : "展開"}
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      {!digest && !error && (
        <p className="mt-3 text-sm text-slate-500">
          讓 AI 讀過最近的官方公告與新聞，整理成依主題分類的重點與建議行動。
        </p>
      )}

      {digest && open && (
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
          <p className="rounded-xl bg-white p-3 font-medium text-slate-900 shadow-sm">{digest.headline}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {digest.sections.map((s) => (
              <div key={s.topic} className="rounded-xl border border-slate-100 bg-white p-3">
                <h3 className="mb-1.5 font-semibold text-emerald-700">{s.topic}</h3>
                <ul className="list-disc space-y-1 pl-5">
                  {s.points.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {digest.actions.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <h3 className="mb-1.5 font-semibold text-amber-800">📌 建議行動</h3>
              <ol className="list-decimal space-y-1 pl-5">
                {digest.actions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ol>
            </div>
          )}
          <p className="text-xs text-slate-400">AI 產生內容可能有誤，重要決策請點開原文確認。</p>
        </div>
      )}
    </section>
  );
}
