import Link from "next/link";
import Watchlist from "@/components/Watchlist";

export const metadata = { title: "追蹤清單｜ESG 管理師資訊站" };

export default function SourcesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <header className="mb-8">
        <Link href="/" className="text-sm text-emerald-700 hover:underline">
          ← 回到最新消息
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">追蹤清單</h1>
        <p className="mt-2 text-slate-600">
          ESG 管理師應定期查看的網站與追蹤重點。系統依每個網站的建議頻率自動搜尋相關消息，
          找到的新消息會出現在首頁並通知你；點網站名稱可直接前往官網深入查看。
        </p>
      </header>
      <Watchlist />
    </main>
  );
}
