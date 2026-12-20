# 數據小鎮

孩子們的遊樂場 Kids Playground 的資料看板。首頁是力導向網路圖：35 位 AI 員工、5 個部門，以及 7 棟可點擊的功能建築。

- 訪客只看得到部門數字
- 登入使用 Supabase magic link（`signInWithOtp`）
- `/api/stats` 提供部門卡片數與 7 天活動量
- 中央知識庫管理後台在 `/kb-admin.html`

本機開發：

```bash
npm install
npm run dev
```

請在環境變數提供 `VITE_SUPABASE_URL` 與 `VITE_SUPABASE_ANON_KEY`。不要把伺服器端通行碼寫進前端。
