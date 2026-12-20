// 小鎮看板的公開數字（每個部門幾張卡、最近 7 天多忙）。只回數字，不回卡片標題或內容。
// 用一組只有 read 權限的通行碼（Vercel 環境變數 TOWN_VIEWER_TOKEN）去問中央知識庫，通行碼不會送到瀏覽器。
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
  const given = typeof dept?.name_zh === "string" ? dept.name_zh.trim() : "";
  if (given && given !== "undefined" && given !== code) return given;
  return code || "知識庫部門";
}

export function normalizeStatsDepartments(departments) {
  return (departments ?? [])
    .map((d) => ({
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
    });
}

export default async function handler(req, res) {
  const url = process.env.KNOWLEDGE_MCP_URL;
  const token = (process.env.TOWN_VIEWER_TOKEN ?? "").trim();
  if (!url || !token) return res.status(503).json({ error: "小鎮看板還沒設定（Vercel 環境變數 KNOWLEDGE_MCP_URL、TOWN_VIEWER_TOKEN）" });
  try {
    const call = async (id, method, params) => {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}`, "user-agent": "town-board", "x-kb-client": "town" },
        body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return (await r.json()).result;
    };
    await call(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "town-board", version: "1" } });
    const r = await call(2, "tools/call", { name: "town_stats", arguments: {} });
    if (r.isError) throw new Error("town_stats 失敗");
    const s = JSON.parse(r.content[0].text);
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json({
      total_cards: Number(s.total_cards) || 0,
      tasks_7d: Number(s.tasks_7d) || 0,
      departments: normalizeStatsDepartments(s.departments),
    });
  } catch (e) {
    return res.status(502).json({ error: "小鎮看板暫時讀不到數字" });
  }
}
