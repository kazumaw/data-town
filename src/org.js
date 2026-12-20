// 孩子們的遊樂場 Kids Playground：36 位 AI 員工、5 個部門、3 座資料塔、6 棟功能建築。
// 訪客先看這份後備組織；登入後會用 public.ai_departments / public.ai_employees 覆寫。

export const DRIVE_FOLDER = (id) => (id ? `https://drive.google.com/drive/folders/${id}` : "");

export const DEPT_ORDER = ["executive", "marketing", "video", "bizdev", "admin"];
export const TOWER_ORDER = ["social-tower", "sop", "kb"];
export const HUB_ORDER = [...DEPT_ORDER, ...TOWER_ORDER];

export const DEPT_META = {
  executive: { label: "01_總經理室", short: "總經理室", color: "#60A5FA", tower_type: "department", drive_folder_id: "19EUsDRlyvxQ7x_qNoT5yN03kdCs42ftm", description: "總經理、個人助理、治理審查員；統籌派工、待核准清單與合規把關。", sort: 1 },
  marketing: { label: "02_行銷部", short: "行銷部", color: "#22D3EE", tower_type: "department", drive_folder_id: "1I16vPZH9UNh0e7ELWcHrzwBo_459Qz1-", description: "社群內容、排程發布、數據分析、客服私訊、廣告投放、企劃與視覺設計（17 位員工）。", sort: 2 },
  video: { label: "03_影音部", short: "影音部", color: "#FBBF24", tower_type: "department", drive_folder_id: "135f2sxH-_Hd3Ydxw39id06QTzLxvHDID", description: "短影音與長影片腳本、分鏡、動態提示詞、剪輯字幕、特效與台灣中文聲音克隆配音（10 位員工）。", sort: 3 },
  bizdev: { label: "04_市場開發部", short: "市場開發部", color: "#34D399", tower_type: "department", drive_folder_id: "1I7Y7LkUm0Rk3N59iU1pflrjBhIKyEnQM", description: "市場開發、名單收集、業務開發信與 5 系列 APP 開發組（4 位員工）。", sort: 4 },
  admin: { label: "05_行政部", short: "行政部", color: "#A78BFA", tower_type: "department", drive_folder_id: "1I_6xt6zmrJ6I1uwoDmpH__nSA7bK_pCK", description: "財務收支、訂閱費用整理、報價單與行政支援（2 位員工）。", sort: 5 },
  "social-tower": { label: "社群帳號的資料塔", short: "社群資料塔", color: "#F472B6", tower_type: "tower", drive_folder_id: "1I16vPZH9UNh0e7ELWcHrzwBo_459Qz1-", description: "集中管理 Facebook、YouTube、Instagram（genkirelax168）與 Zernio 連線、排程與成效數據。", sort: 6 },
  sop: { label: "SOP 規章部", short: "SOP 規章部", color: "#FB7185", tower_type: "tower", drive_folder_id: "1-cA4Rst3NsRPr44zqfZdPlZyjbHVCPL3", description: "全公司 AI 員工必守作業規範：Drive 歸檔、Replit/GitHub 協作、Apify 確認、Zernio 審稿與授權執行。", sort: 7 },
  kb: { label: "中央知識庫", short: "中央知識庫", color: "#38BDF8", tower_type: "tower", drive_folder_id: "1-cA4Rst3NsRPr44zqfZdPlZyjbHVCPL3", description: "存放公司長期記憶（bot_memories）、44 個 Skills 技能目錄與跨部門知識卡片。", sort: 8 },
  feature: { label: "功能建築", short: "功能建築", color: "#F472B6" },
  stats: { label: "知識庫部門", short: "知識庫部門", color: "#94A3B8" },
};

const FALLBACK_EMPLOYEES = [
  { id: "gm", name: "總經理", dept: "executive", tier: 0, role: "接老闆需求、派工、追進度、每日回報", group: "總經理室" },
  { id: "pa", name: "個人助理", dept: "executive", tier: 2, parent: "gm", role: "待核准清單、行程、AI 用量提醒", group: "直屬幕僚" },
  { id: "gov", name: "治理審查員", dept: "executive", tier: 2, parent: "gm", role: "檢查員工守規矩（先草稿、不捏造、不碰金鑰）", group: "直屬幕僚" },

  { id: "vp_mkt", name: "行銷副總", dept: "marketing", tier: 1, parent: "gm", role: "統管社群、廣告、企劃、設計與客服", group: "行銷部" },
  { id: "idea", name: "點子王", dept: "marketing", tier: 2, parent: "vp_mkt", role: "用 X 和網站找最新題材、發想貼文與懶人包主題", group: "社群內容" },
  { id: "social_data", name: "社群數據分析師", dept: "marketing", tier: 2, parent: "vp_mkt", role: "每週社群數據報告，依 Zernio 數據提出調整建議", group: "數據與客服" },
  { id: "dm", name: "私訊管家", dept: "marketing", tier: 2, parent: "vp_mkt", role: "整理留言私訊、產出回覆草稿", group: "數據與客服" },
  { id: "cs", name: "客服主管", dept: "marketing", tier: 2, parent: "vp_mkt", role: "管社群客服品質與升級處理", group: "數據與客服" },
  { id: "fb_w", name: "FB 寫手", dept: "marketing", tier: 2, parent: "vp_mkt", role: "撰寫 Facebook 貼文草稿", group: "社群內容" },
  { id: "fb_s", name: "FB 排程官", dept: "marketing", tier: 2, parent: "vp_mkt", role: "把核准的 Facebook 貼文排進 Zernio 並登記", group: "排程發布" },
  { id: "yt_w", name: "YouTube 寫手", dept: "marketing", tier: 2, parent: "vp_mkt", role: "撰寫 YouTube 標題、說明與社群貼文草稿", group: "社群內容" },
  { id: "yt_s", name: "YouTube 排程官", dept: "marketing", tier: 2, parent: "vp_mkt", role: "把核准的 YouTube 內容排進 Zernio 並登記", group: "排程發布" },
  { id: "ig_w", name: "IG 寫手", dept: "marketing", tier: 2, parent: "vp_mkt", role: "撰寫 Instagram 貼文草稿", group: "社群內容" },
  { id: "ig_s", name: "IG 排程官", dept: "marketing", tier: 2, parent: "vp_mkt", role: "把核准的 Instagram 貼文排進 Zernio 並登記", group: "排程發布" },
  { id: "meta_pub", name: "Meta 發文專員", dept: "marketing", tier: 2, parent: "vp_mkt", role: "負責 FB／IG 同步發文", group: "排程發布" },
  { id: "ads", name: "廣告投放專員", dept: "marketing", tier: 2, parent: "vp_mkt", role: "建立廣告草稿（一律先暫停）", group: "廣告與企劃" },
  { id: "pmm", name: "產品市場分析經理", dept: "marketing", tier: 2, parent: "vp_mkt", role: "用 Apify 收集公開廣告數據、產出廣告投放策略", group: "廣告與企劃" },
  { id: "plan", name: "企劃部主任", dept: "marketing", tier: 2, parent: "vp_mkt", role: "專欄、銷講、劇本與短劇企劃", group: "廣告與企劃" },
  { id: "design", name: "平面設計師", dept: "marketing", tier: 2, parent: "vp_mkt", role: "社群配圖、商品攝影提示詞與品牌視覺", group: "視覺設計" },
  { id: "ec_design", name: "電商詳情頁設計師", dept: "marketing", tier: 2, parent: "vp_mkt", role: "電商詳情頁六張商品銷售圖設計", group: "視覺設計" },

  { id: "vp_vid", name: "影音副總", dept: "video", tier: 1, parent: "gm", role: "統籌短影音、長影片、剪輯、特效與配音製作", group: "影音部" },
  { id: "sv_script", name: "短影音腳本寫手", dept: "video", tier: 2, parent: "vp_vid", role: "30～75 秒直式短影音口播腳本", group: "腳本創作" },
  { id: "prod_script", name: "商品腳本寫手", dept: "video", tier: 2, parent: "vp_vid", role: "商品賣點與導購影片腳本", group: "腳本創作" },
  { id: "storyboard", name: "分鏡導演", dept: "video", tier: 2, parent: "vp_vid", role: "短影音劇本轉分鏡與畫面節奏設計", group: "畫面分鏡" },
  { id: "motion_prompt", name: "動態提示詞工程師", dept: "video", tier: 2, parent: "vp_vid", role: "圖生影片、文生影片與一鏡到底動態提示詞", group: "AI 生成" },
  { id: "lv_script", name: "長影片腳本寫手", dept: "video", tier: 2, parent: "vp_vid", role: "YouTube 長影片與深度故事腳本", group: "腳本創作" },
  { id: "lv_storyboard", name: "長影片分鏡導演", dept: "video", tier: 2, parent: "vp_vid", role: "長影片分鏡與視覺轉譯", group: "畫面分鏡" },
  { id: "editor", name: "影片剪輯與字幕師", dept: "video", tier: 2, parent: "vp_vid", role: "素材剪輯、節奏調整與繁體中文字幕", group: "後製剪輯" },
  { id: "vfx", name: "特效與動畫師", dept: "video", tier: 2, parent: "vp_vid", role: "片頭片尾、轉場動態與視覺特效", group: "後製剪輯" },
  { id: "voice_clone", name: "聲音克隆與配音師", dept: "video", tier: 2, parent: "vp_vid", role: "DeepFilterNet 去雜音、男女聲分離（吳旻賓／楊玥霈）與台灣中文免 token GPT-SoVITS 配音", group: "配音與聲線", bot_id: "dd96a931-bdf4-402a-b10b-6aadb8e16d8d" },

  { id: "vp_bd", name: "市場開發副總", dept: "bizdev", tier: 1, parent: "gm", role: "統籌陌生開發、異業合作與 5 系列 APP 商用推廣", group: "市場開發部" },
  { id: "bd_spec", name: "市場開發專員", dept: "bizdev", tier: 2, parent: "vp_bd", role: "鎖定客群、透過 Apify 整理公開名單（先經同意）與開發提案", group: "市場開發" },
  { id: "bd_asst", name: "業務開發助理", dept: "bizdev", tier: 2, parent: "vp_bd", role: "撰寫個人化開發信與第 3／7 天跟進草稿", group: "市場開發" },
  { id: "app_dev", name: "5 系列 APP 開發組", dept: "bizdev", tier: 2, parent: "vp_bd", role: "Travel 5／Fortune 5 開發上架，唯一可碰 Replit 的工程組（GitHub 分支協作）", group: "產品開發" },

  { id: "vp_adm", name: "行政副總", dept: "admin", tier: 1, parent: "gm", role: "統籌財務單據、訂閱控管與行政內控", group: "行政部" },
  { id: "fin_asst", name: "財務行政助理", dept: "admin", tier: 2, parent: "vp_adm", role: "收支整理、AI 工具訂閱費與報價單／收據草稿", group: "財務行政" },
];

export const EMPLOYEES = FALLBACK_EMPLOYEES.map((e) => ({ ...e }));

export const FEATURES = [
  { key: "boss", name: "市政廳｜老闆待辦", color: "#ffb454", need: "owner" },
  { key: "calendar", name: "廣播站｜發文月曆", color: "#6cc3ff", need: "member" },
  { key: "replies", name: "郵局｜審批中心", color: "#c792ea", need: "owner" },
  { key: "metrics", name: "觀測台｜社群數據", color: "#5fd39a", need: "member" },
  { key: "expenses", name: "銀行｜AI 支出", color: "#f78c6c", need: "owner" },
  { key: "reports", name: "布告欄｜回報牆", color: "#ffe082", need: "owner" },
];

export const TOWERS = [
  { key: "social-tower", name: "社群帳號的資料塔", color: "#F472B6", need: "member" },
  { key: "sop", name: "SOP 規章部", color: "#FB7185", need: "member" },
  { key: "kb", name: "中央知識庫", color: "#38BDF8", need: "member" },
];

export const COLLAB_EDGES = [
  { from: "vp_vid", to: "design", label: "影片封面支援" },
  { from: "editor", to: "vfx", label: "後製剪輯與動畫交接" },
  { from: "lv_script", to: "lv_storyboard", label: "長片腳本轉分鏡" },
  { from: "lv_storyboard", to: "editor", label: "長片素材送剪輯" },
  { from: "editor", to: "yt_s", label: "成片交 YouTube 排程" },
  { from: "sv_script", to: "storyboard", label: "短影音腳本轉分鏡" },
  { from: "storyboard", to: "motion_prompt", label: "分鏡轉 AI 生片" },
  { from: "motion_prompt", to: "editor", label: "生成片段進後製" },
  { from: "voice_clone", to: "editor", label: "配音交剪輯對字幕" },
  { from: "pmm", to: "ads", label: "數據策略轉廣告草稿" },
  { from: "plan", to: "lv_script", label: "企劃轉長片腳本" },
  { from: "app_dev", to: "vp_mkt", label: "新功能上架行銷需求" },
  { from: "app_dev", to: "vp_vid", label: "APP 宣傳片需求" },
];

export const FEATURE_LINKS = [
  { from: "gm", to: "feat_boss", label: "老闆待辦" },
  { from: "gm", to: "feat_calendar", label: "發文月曆" },
  { from: "gm", to: "feat_replies", label: "審批中心" },
  { from: "gm", to: "feat_metrics", label: "社群數據" },
  { from: "gm", to: "feat_expenses", label: "AI 支出" },
  { from: "gm", to: "feat_reports", label: "回報牆" },
  { from: "gm", to: "tower_social-tower", label: "社群資料塔" },
  { from: "gm", to: "tower_sop", label: "SOP 規章部" },
  { from: "gm", to: "tower_kb", label: "中央知識庫" },
];

export const STATS_DEPT_MAP = {
  executive: "executive",
  "01_總經理室": "executive",
  總經理室: "executive",
  marketing: "marketing",
  "02_行銷部": "marketing",
  行銷: "marketing",
  行銷部: "marketing",
  video: "video",
  "03_影音部": "video",
  影音部: "video",
  bizdev: "bizdev",
  "04_市場開發部": "bizdev",
  市場開發部: "bizdev",
  admin: "admin",
  "05_行政部": "admin",
  行政部: "admin",
  "social-tower": "social-tower",
  社群帳號資料塔: "social-tower",
  社群帳號的資料塔: "social-tower",
  sop: "sop",
  "SOP 規章部": "sop",
  kb: "kb",
  中央知識庫: "kb",
  general: "stats",
  總務: "stats",
  course: "executive",
  課程: "executive",
  service: "marketing",
  客服: "marketing",
};

export const STATS_DEPT_NAME_ZH = {
  executive: "01_總經理室",
  marketing: "02_行銷部",
  video: "03_影音部",
  bizdev: "04_市場開發部",
  admin: "05_行政部",
  "social-tower": "社群帳號資料塔",
  sop: "SOP 規章部",
  kb: "中央知識庫",
  general: "總務",
};

const LEGACY_EMPTY_CODES = new Set(["course", "service"]);

export function statsDeptNameZh(dept) {
  const code = typeof dept?.code === "string" ? dept.code.trim() : "";
  if (STATS_DEPT_NAME_ZH[code]) return STATS_DEPT_NAME_ZH[code];
  for (const key of ["name_zh", "name"]) {
    const given = typeof dept?.[key] === "string" ? dept[key].trim() : "";
    if (given && given !== "undefined" && given !== code) return given;
  }
  return code || "知識庫部門";
}

export function normalizeStats(stats) {
  const src = stats && typeof stats === "object" ? stats : {};
  return {
    total_cards: Number(src.total_cards) || 0,
    tasks_7d: Number(src.tasks_7d) || 0,
    departments: (src.departments ?? [])
      .map((d) => ({
        ...d,
        code: d?.code,
        name_zh: statsDeptNameZh(d),
        cards: Number(d?.cards) || 0,
        busy_7d: Number(d?.busy_7d) || 0,
      }))
      .filter((d) => {
        const code = typeof d.code === "string" ? d.code : "";
        if (LEGACY_EMPTY_CODES.has(code) && d.cards === 0) return false;
        if (code === "general" && d.cards === 0) return false;
        return Boolean(code);
      }),
  };
}

export function employeeById(id) {
  return EMPLOYEES.find((e) => e.id === id);
}

export function employeesInDept(dept) {
  return EMPLOYEES.filter((e) => e.dept === dept);
}

export function reportsOf(id) {
  return EMPLOYEES.filter((e) => e.parent === id);
}

export function collabsOf(id) {
  return COLLAB_EDGES.filter((c) => c.from === id || c.to === id).map((c) => {
    const otherId = c.from === id ? c.to : c.from;
    const other = employeeById(otherId);
    return {
      otherName: other ? other.name : otherId,
      label: c.label,
      direction: c.from === id ? "送出協作" : "接收協作",
    };
  });
}

export function deptMeta(code) {
  return DEPT_META[code] || { label: code || "部門", short: code || "部門", color: "#94A3B8" };
}

function replaceEmployees(next) {
  EMPLOYEES.splice(0, EMPLOYEES.length, ...next);
}

export function resetOrgFallback() {
  replaceEmployees(FALLBACK_EMPLOYEES.map((e) => ({ ...e })));
}

export async function hydrateOrgFromSupabase(supabase) {
  try {
    const [{ data: depts, error: deptError }, { data: emps, error: empError }] = await Promise.all([
      supabase.from("ai_departments").select("code, name_zh, short_name, tower_type, color, drive_folder_id, description, sort").order("sort"),
      supabase.from("ai_employees").select("id, bot_id, name, dept_code, tier, parent_id, group_name, role_summary, status").eq("status", "active"),
    ]);
    if (deptError || empError || !depts?.length || !emps?.length) return false;
    for (const d of depts) {
      DEPT_META[d.code] = {
        ...(DEPT_META[d.code] || {}),
        label: d.name_zh || DEPT_META[d.code]?.label || d.code,
        short: d.short_name || d.name_zh || d.code,
        color: d.color || DEPT_META[d.code]?.color || "#94A3B8",
        tower_type: d.tower_type || "department",
        drive_folder_id: d.drive_folder_id || DEPT_META[d.code]?.drive_folder_id || "",
        description: d.description || "",
        sort: Number(d.sort) || 10,
      };
    }
    for (const t of TOWERS) {
      const meta = DEPT_META[t.key];
      if (meta) {
        t.name = meta.label;
        t.color = meta.color;
      }
    }
    replaceEmployees(emps.map((e) => ({
      id: e.id,
      name: e.name,
      dept: e.dept_code,
      tier: Number(e.tier) || 2,
      parent: e.parent_id || undefined,
      role: e.role_summary || "",
      group: e.group_name || "",
      bot_id: e.bot_id,
      status: e.status,
    })));
    return true;
  } catch {
    return false;
  }
}
