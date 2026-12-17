# ESG 管理師資訊站

自動彙整 ESG 管理師應該了解的最新資訊，有新消息時主動通知。

## 功能

- **官方來源**：金管會 RSS（新聞稿、重要公告、法令函釋、法規草案預告）、環境部氣候變遷署、IFRS 基金會 ISSB
- **追蹤清單**（`/sources`）：59 個國內外網站，依建議頻率（每週／每月／每季／每年）自動搜尋相關新聞，並附年度報告行事曆
- **主題新聞**：每天用 Google 新聞搜尋法規政策、碳費、盤查、揭露、CBAM、淨零等主題
- **重要性排序**：依官方公告、法規變動、來源權威、多家報導與新近程度評分（`src/lib/importance.ts`）
- **主動通知**：網頁開著時有新消息會跳出桌面通知、分頁標題顯示未讀數
- **AI 摘要**（Claude API）：單則消息摘要、近期重點彙整與建議行動

## 啟動

```bash
npm install
npm run dev
```

開啟 http://localhost:3000 。伺服器啟動後會每小時自動檢查到期來源，資料存在 `data/`（不納入版控）。

### AI 摘要設定

在專案根目錄建立 `.env.local`（不納入版控）：

```
ANTHROPIC_API_KEY=你的金鑰
```

或安裝 Anthropic 的 `ant` CLI 後執行 `ant auth login`。

## 部署到 Vercel

1. Vercel → **Add New → Project**，匯入這個 GitHub repo
   - 若程式碼在 repo 的子資料夾（例如 `esg` repo 的 `esg-practice/`），在 **Root Directory** 選該資料夾
   - 看不到私人 repo：按「Adjust GitHub App Permissions」授權 Vercel 讀取該 repo
2. 建立儲存空間：專案 → **Storage** → Create → **Upstash for Redis**（免費方案即可）→ 連結到此專案
   （會自動加入 `KV_REST_API_URL`、`KV_REST_API_TOKEN`）
3. 專案 → **Settings → Environment Variables** 加入：

   | 名稱 | 用途 | 必要 |
   |---|---|---|
   | `SITE_PASSWORD` | 網站密碼（瀏覽器會跳出登入框，帳號任意），避免陌生人使用 AI 產生費用 | 強烈建議 |
   | `CRON_SECRET` | 任意一串亂碼，保護每日排程網址 | 建議 |
   | `ANTHROPIC_API_KEY` | AI 摘要 | 要用 AI 時 |

4. 重新部署（Deployments → 最新一筆 → Redeploy），讓環境變數生效
5. 第一次開啟網站後按「立即更新」抓第一批資料

**排程**：`vercel.json` 設定 Vercel Cron Jobs 每天 06:00（台灣時間）左右呼叫 `/api/cron`，只檢查到期的來源，
所以各網站每週／每月／每季／每年的頻率照樣運作。免費方案的 Cron 每天最多一次、時間可能在該小時內浮動。

**和本機的差異**：本機沒有 Redis 環境變數時資料存在 `data/`、每小時自動檢查；Vercel 上資料存在 Redis、每天由 Cron 檢查。

## 調整

| 想改的東西 | 檔案 |
|---|---|
| 追蹤網站、頻率、搜尋關鍵字 | `src/lib/watchlist.ts` |
| 主題與每日搜尋字串 | `src/lib/topics.ts` |
| 重要性權重 | `src/lib/importance.ts` |
| 官方來源 | `src/lib/sources/` |

> Google 新聞 RSS 僅供個人、非商業使用。
