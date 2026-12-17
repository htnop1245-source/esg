import Link from "next/link";
import DigestPanel from "@/components/DigestPanel";
import NewsFeed from "@/components/NewsFeed";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <header className="mb-8">
        <p className="text-sm font-medium tracking-wide text-emerald-600">ESG MANAGER NEWS</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-slate-900">ESG 管理師資訊站</h1>
          <Link
            href="/sources"
            className="ml-auto rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm text-emerald-700 hover:bg-emerald-50"
          >
            📋 追蹤清單與年度報告行事曆 →
          </Link>
        </div>
        <p className="mt-2 text-slate-600">
          自動彙整金管會、氣候變遷署、ISSB 等官方公告與媒體報導，涵蓋法規政策、碳費、溫室氣體盤查、永續揭露、碳關稅、淨零、永續金融、確信評等、社會影響力與氣候風險報告。
          主題新聞每天更新；追蹤清單上的 59 個網站依建議頻率（每週／每月／每季／每年）自動檢查，有新消息時會主動通知你。
        </p>
      </header>
      <DigestPanel />
      <NewsFeed />
      <footer className="mt-12 text-center text-xs text-slate-400">
        官方來源：金管會（新聞稿、重要公告、法令函釋、法規草案預告）、環境部氣候變遷署、IFRS 基金會 ISSB
        <br />
        媒體來源：Google 新聞 RSS（僅供個人學習使用）
      </footer>
    </main>
  );
}
