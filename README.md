# 數據小鎮

孩子們的遊樂場 Kids Playground 的 AI 公司營運中樞。首頁是力導向網路圖：36 位 AI 員工、5 個部門、3 座資料塔，以及 6 棟可點擊的功能建築。

- 訪客看得到小鎮總覽、後備組織與 `/api/stats` 部門數字
- 登入使用 Supabase magic link（`signInWithOtp`）
- 登入後會從 `public.ai_departments`、`public.ai_employees` 同步最新組織
- 行銷部、社群帳號的資料塔、SOP 規章部、中央知識庫都可直接點開
- `/api/stats` 提供部門卡片數與 7 天活動量
- 中央知識庫管理後台在 `/kb-admin.html`

本機開發：

```bash
npm install
npm run dev
```

請在環境變數提供 `VITE_SUPABASE_URL` 與 `VITE_SUPABASE_ANON_KEY`。不要把伺服器端通行碼寫進前端。資料能不能看、能不能改，由資料庫 RLS 決定。
