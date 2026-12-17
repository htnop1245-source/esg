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

開啟 http://localhost:3000 。伺服器啟動後會自動排程抓取，資料存在 `data/`（不納入版控）。

### AI 摘要設定

在專案根目錄建立 `.env.local`（不納入版控）：

```
ANTHROPIC_API_KEY=你的金鑰
```

或安裝 Anthropic 的 `ant` CLI 後執行 `ant auth login`。

## 調整

| 想改的東西 | 檔案 |
|---|---|
| 追蹤網站、頻率、搜尋關鍵字 | `src/lib/watchlist.ts` |
| 主題與每日搜尋字串 | `src/lib/topics.ts` |
| 重要性權重 | `src/lib/importance.ts` |
| 官方來源 | `src/lib/sources/` |

> Google 新聞 RSS 僅供個人、非商業使用。
