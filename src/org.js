// 孩子們的遊樂場 Kids Playground：35 位 AI 員工、5 個部門、7 棟功能建築。
export const DEPT_META = {
  core: { label: "核心與幕僚", short: "核心幕僚", color: "#60A5FA" },
  mkt: { label: "行銷部", short: "行銷部", color: "#22D3EE" },
  vid: { label: "影音部", short: "影音部", color: "#FBBF24" },
  bd: { label: "市場開發部", short: "市場開發", color: "#34D399" },
  adm: { label: "行政部", short: "行政部", color: "#A78BFA" },
  feature: { label: "功能建築", short: "功能建築", color: "#F472B6" },
  stats: { label: "知識庫部門", short: "知識庫部門", color: "#94A3B8" },
};

export const EMPLOYEES = [
  { id: "gm", name: "總經理", dept: "core", tier: 0, role: "接老闆需求、派給對的員工、追進度、每日回報", group: "總經理室" },
  { id: "pa", name: "個人助理", dept: "core", tier: 2, parent: "gm", role: "整理老闆的待核准清單、行程和 AI 用量提醒", group: "直屬幕僚" },
  { id: "gov", name: "治理審查員", dept: "core", tier: 2, parent: "gm", role: "檢查員工是否守規矩（先草稿、不捏造、不碰金鑰）", group: "直屬幕僚" },

  { id: "vp_mkt", name: "行銷副總", dept: "mkt", tier: 1, parent: "gm", role: "統管社群、廣告、企劃、設計與客服", group: "行銷部" },
  { id: "idea", name: "點子王", dept: "mkt", tier: 2, parent: "vp_mkt", role: "用 X 和網站找最新題材、發想貼文與懶人包主題", group: "社群內容" },
  { id: "social_data", name: "社群數據分析師", dept: "mkt", tier: 2, parent: "vp_mkt", role: "每週社群數據報告，依 Zernio 數據提出調整建議", group: "數據與客服" },
  { id: "dm", name: "私訊管家", dept: "mkt", tier: 2, parent: "vp_mkt", role: "整理留言私訊、產出回覆草稿", group: "數據與客服" },
  { id: "cs", name: "客服主管", dept: "mkt", tier: 2, parent: "vp_mkt", role: "管社群客服品質與升級處理", group: "數據與客服" },
  { id: "fb_w", name: "FB 寫手", dept: "mkt", tier: 2, parent: "vp_mkt", role: "撰寫 Facebook 貼文草稿", group: "社群內容" },
  { id: "fb_s", name: "FB 排程官", dept: "mkt", tier: 2, parent: "vp_mkt", role: "把核准的 Facebook 貼文排進 Zernio 並登記", group: "排程發布" },
  { id: "yt_w", name: "YouTube 寫手", dept: "mkt", tier: 2, parent: "vp_mkt", role: "撰寫 YouTube 標題、說明與社群貼文草稿", group: "社群內容" },
  { id: "yt_s", name: "YouTube 排程官", dept: "mkt", tier: 2, parent: "vp_mkt", role: "把核准的 YouTube 內容排進 Zernio 並登記", group: "排程發布" },
  { id: "ig_w", name: "IG 寫手", dept: "mkt", tier: 2, parent: "vp_mkt", role: "撰寫 Instagram 貼文草稿", group: "社群內容" },
  { id: "ig_s", name: "IG 排程官", dept: "mkt", tier: 2, parent: "vp_mkt", role: "把核准的 Instagram 貼文排進 Zernio 並登記", group: "排程發布" },
  { id: "meta_pub", name: "Meta 發文專員", dept: "mkt", tier: 2, parent: "vp_mkt", role: "負責 FB／IG 同步發文", group: "排程發布" },
  { id: "ads", name: "廣告投放專員", dept: "mkt", tier: 2, parent: "vp_mkt", role: "建立廣告草稿（一律先暫停）", group: "廣告與企劃" },
  { id: "pmm", name: "產品市場分析經理", dept: "mkt", tier: 2, parent: "vp_mkt", role: "用 Apify 收集公開廣告數據、產出廣告投放策略", group: "廣告與企劃" },
  { id: "plan", name: "企劃部主任", dept: "mkt", tier: 2, parent: "vp_mkt", role: "專欄、銷講、劇本與短劇企劃", group: "廣告與企劃" },
  { id: "design", name: "平面設計師", dept: "mkt", tier: 2, parent: "vp_mkt", role: "懶人包圖文、商品視覺，並跨部門支援影片封面", group: "視覺設計" },
  { id: "ec_design", name: "電商詳情頁設計師", dept: "mkt", tier: 2, parent: "vp_mkt", role: "電商詳情頁六張圖設計", group: "視覺設計" },

  { id: "vp_vid", name: "影音副總", dept: "vid", tier: 1, parent: "gm", role: "統管短影音組、長影片組與共用後製組", group: "影音部" },
  { id: "sv_script", name: "短影音腳本寫手", dept: "vid", tier: 2, parent: "vp_vid", role: "短影音口播腳本", group: "短影音組" },
  { id: "prod_script", name: "商品腳本寫手", dept: "vid", tier: 2, parent: "vp_vid", role: "商品介紹腳本與商品攝影提示詞", group: "短影音組" },
  { id: "shot_dir", name: "分鏡導演", dept: "vid", tier: 2, parent: "vp_vid", role: "把短影音腳本拆成分鏡", group: "短影音組" },
  { id: "motion_prompt", name: "動態提示詞工程師", dept: "vid", tier: 2, parent: "vp_vid", role: "寫 AI 影片生成提示詞", group: "短影音組" },
  { id: "lv_script", name: "長影片腳本寫手", dept: "vid", tier: 2, parent: "vp_vid", role: "寫 YouTube 長片結構、章節節奏、口播稿與對白腳本", group: "長影片組" },
  { id: "lv_dir", name: "長影片分鏡導演", dept: "vid", tier: 2, parent: "vp_vid", role: "把長影片腳本拆成分鏡、B-roll 素材表與畫面轉譯", group: "長影片組" },
  { id: "editor", name: "影片剪輯與字幕師", dept: "vid", tier: 2, parent: "vp_vid", role: "負責長短片剪輯、配音配樂、對白搭配字幕同步", group: "共用後製組" },
  { id: "vfx", name: "特效與動畫師", dept: "vid", tier: 2, parent: "vp_vid", role: "片頭片尾、轉場特效、動態字卡、MG/Remotion 動畫", group: "共用後製組" },

  { id: "vp_bd", name: "市場開發副總", dept: "bd", tier: 1, parent: "gm", role: "找新客戶、新合作", group: "市場開發部" },
  { id: "bd_spec", name: "市場開發專員", dept: "bd", tier: 2, parent: "vp_bd", role: "開發名單草稿與銷講腳本", group: "市場開發部" },
  { id: "bda", name: "業務開發助理", dept: "bd", tier: 2, parent: "vp_bd", role: "找客戶名單、寫個人化開發信與跟進信草稿", group: "市場開發部" },
  { id: "app_dev", name: "5 系列 APP 開發組", dept: "bd", tier: 2, parent: "vp_bd", role: "Travel 5、Fortune 5 從開發規劃、上架到商用販售", group: "產品開發" },

  { id: "vp_adm", name: "行政副總", dept: "adm", tier: 1, parent: "gm", role: "管收支與行政", group: "行政部" },
  { id: "fin", name: "財務行政助理", dept: "adm", tier: 2, parent: "vp_adm", role: "收支與單據整理", group: "行政部" },
];

export const FEATURES = [
  { key: "boss", name: "市政廳｜老闆待辦", color: "#ffb454", need: "owner" },
  { key: "calendar", name: "廣播站｜發文月曆", color: "#6cc3ff", need: "member" },
  { key: "replies", name: "郵局｜審批中心", color: "#c792ea", need: "owner" },
  { key: "metrics", name: "觀測台｜社群數據", color: "#5fd39a", need: "member" },
  { key: "expenses", name: "銀行｜AI 支出", color: "#f78c6c", need: "owner" },
  { key: "reports", name: "布告欄｜回報牆", color: "#ffe082", need: "owner" },
  { key: "kb", name: "中央知識庫大樓", color: "#82aaff", need: "any" },
];

export const COLLAB_EDGES = [
  { from: "vp_vid", to: "design", label: "影片封面支援" },
  { from: "editor", to: "vfx", label: "後製剪輯與動畫交接" },
  { from: "lv_script", to: "lv_dir", label: "長片腳本轉分鏡" },
  { from: "lv_dir", to: "editor", label: "長片素材送剪輯" },
  { from: "editor", to: "yt_s", label: "成片交 YouTube 排程" },
  { from: "sv_script", to: "shot_dir", label: "短影音腳本轉分鏡" },
  { from: "shot_dir", to: "motion_prompt", label: "分鏡轉 AI 生片" },
  { from: "motion_prompt", to: "editor", label: "生成片段進後製" },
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
  { from: "gm", to: "feat_kb", label: "中央知識庫" },
];

// 把 /api/stats 的知識庫部門對到組織圖部門，方便在對應節點顯示即時數字。
export const STATS_DEPT_MAP = {
  marketing: "mkt",
  行銷: "mkt",
  course: "core",
  課程: "core",
  service: "mkt",
  客服: "mkt",
  general: "adm",
  總務: "adm",
};

// /api/stats 可能只回部門代碼、不帶 name_zh；這裡補上繁中名稱，未知代碼也不會變成 undefined。
export const STATS_DEPT_NAME_ZH = {
  marketing: "行銷",
  course: "課程",
  service: "客服",
  general: "總務",
};

export function statsDeptNameZh(dept) {
  for (const key of ["name_zh", "name"]) {
    const given = typeof dept?.[key] === "string" ? dept[key].trim() : "";
    if (given && given !== "undefined") return given;
  }
  const code = typeof dept?.code === "string" ? dept.code.trim() : "";
  return STATS_DEPT_NAME_ZH[code] || code || "知識庫部門";
}

export function normalizeStats(stats) {
  const src = stats && typeof stats === "object" ? stats : {};
  return {
    total_cards: Number(src.total_cards) || 0,
    tasks_7d: Number(src.tasks_7d) || 0,
    departments: (src.departments ?? []).map((d) => ({
      ...d,
      code: d?.code,
      name_zh: statsDeptNameZh(d),
      cards: Number(d?.cards) || 0,
      busy_7d: Number(d?.busy_7d) || 0,
    })),
  };
}

export function employeeById(id) {
  return EMPLOYEES.find((e) => e.id === id);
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
