// 管理後台「外部整合」分頁：服務目錄、每個整合的進度（接上 → 接通 → 開放給 AI）、登入授權、測試連線、重新授權。
// 只呼叫 kb-admin 的 API；金鑰和授權不會在瀏覽器裡留下來。
import { esc, fmt } from "./supabase.js";

// 常見服務的目錄。auth：public＝不用認證、key＝貼金鑰、oauth＝登入授權。
// risk：high＝能改資料或付款、cost＝會花錢。
// 網址以官方文件為準；找不到公開 MCP 網址的，用「自訂」接。
export const CATALOG = [
  { key: "deepwiki", name: "DeepWiki", slug: "deepwiki", url: "https://mcp.deepwiki.com/mcp", auth: "public", group: "公開資料", note: "查 GitHub 專案文件" },
  { key: "cloudflare-docs", name: "Cloudflare 文件", slug: "cfdocs", url: "https://docs.mcp.cloudflare.com/mcp", auth: "public", group: "公開資料", note: "查官方文件" },
  { key: "notion", name: "Notion", slug: "notion", url: "https://mcp.notion.com/mcp", auth: "oauth", group: "協作", note: "頁面與資料庫" },
  { key: "linear", name: "Linear", slug: "linear", url: "https://mcp.linear.app/mcp", auth: "oauth", group: "協作", note: "任務追蹤" },
  { key: "atlassian", name: "Atlassian", slug: "atlassian", url: "https://mcp.atlassian.com/v1/mcp", auth: "oauth", group: "協作", note: "Jira、Confluence" },
  { key: "canva", name: "Canva", slug: "canva", url: "https://mcp.canva.com/mcp", auth: "oauth", group: "設計與行銷", note: "設計稿" },
  { key: "figma", name: "Figma", slug: "figma", url: "https://mcp.figma.com/mcp", auth: "oauth", group: "設計與行銷", note: "設計稿" },
  { key: "resend", name: "Resend", slug: "resend", url: "https://mcp.resend.com/mcp", auth: "oauth", group: "設計與行銷", note: "寄信（會寄給真人）", risk: "high" },
  { key: "github", name: "GitHub", slug: "github", url: "https://api.githubcopilot.com/mcp/", auth: "key", group: "工程", note: "貼個人存取權杖（建議唯讀）" },
  { key: "supabase", name: "Supabase", slug: "supabase", url: "https://mcp.supabase.com/mcp", auth: "oauth", group: "工程", note: "能改資料庫", risk: "high" },
  { key: "vercel", name: "Vercel", slug: "vercel", url: "https://mcp.vercel.com", auth: "oauth", group: "工程", note: "能部署網站", risk: "high" },
  { key: "apify", name: "Apify", slug: "apify", url: "https://mcp.apify.com", auth: "oauth", group: "工程", note: "爬蟲，按用量計費", risk: "cost" },
  { key: "stripe", name: "Stripe", slug: "stripe", url: "https://mcp.stripe.com", auth: "oauth", group: "金流", note: "金流資料與操作", risk: "high" },
];

const AUTH_LABEL = { public: "不用認證", key: "貼金鑰", oauth: "登入授權" };
const RISK = { high: '<span class="tag t-bad">能改資料</span>', cost: '<span class="tag t-need">會花錢</span>' };

let group = "全部";
let query = "";
let form = null;
let pendingOauth = null;
let flash = null;

const setFlash = (text, kind = "ok") => { flash = text ? { text, kind } : null; };

function statusOf(c) {
  const authed = c.auth_type !== "oauth" || c.has_key;
  const ready = authed && !c.last_error && (c.tool_count ?? 0) > 0;
  const shared = (c.token_count ?? 0) > 0;
  if (!c.enabled) return { label: "已停用", kind: "", next: "AI 現在看不到這個服務的工具。", act: ["on", "重新啟用"], steps: [true, false, false] };
  if (!authed) return { label: "還沒登入授權", kind: "need", next: `下一步：按「登入授權」，在 ${c.name} 的頁面登入、同意，回到這裡會自動更新。`, act: ["login", "登入授權"], steps: [true, false, false] };
  if (c.last_error) return { label: "連線有問題", kind: "bad", next: c.auth_type === "key" ? "下一步：確認金鑰沒過期，換新金鑰再測一次。" : c.auth_type === "oauth" ? "下一步：先按「測試連線」；還是不行就「重新授權」。" : "下一步：按「測試連線」再試一次。", act: ["test", "測試連線"], steps: [true, false, false] };
  if (!ready) return { label: "還沒讀到工具", kind: "need", next: "下一步：按「測試連線」讓中央讀取工具清單。", act: ["test", "測試連線"], steps: [true, false, false] };
  if (!shared) return { label: "已接通，還沒開放", kind: "need", next: "下一步：到「通行碼」分頁，在要用的 AI 底下勾這個整合，按儲存。改完 AI 要開新對話才看得到。", act: ["share", "開放給 AI"], steps: [true, true, false] };
  return { label: "使用中", kind: "ok", next: "", act: null, steps: [true, true, true] };
}

function formHtml() {
  const e = form;
  const auth = e.auth_type;
  return `<section class="card gw-form"><h3>${e.existing ? `修改「${esc(e.name)}」` : e.key ? `連接 ${esc(e.name)}` : "自訂連接器"}</h3>
    ${e.key ? `<p class="muted">${esc(e.note)}。網址已經幫你填好。</p>` : '<p class="muted">填對方文件上的 MCP 網址（https 開頭）。代號會變成工具名稱的前綴，例如 <code>notion__search</code>。</p>'}
    <div class="row"><input id="g-name" placeholder="名稱" value="${esc(e.name)}"><input id="g-slug" placeholder="代號（小寫英數）" value="${esc(e.slug)}" ${e.existing ? "disabled" : ""}>
      <select id="g-auth">${Object.entries(AUTH_LABEL).map(([k, v]) => `<option value="${k}" ${k === auth ? "selected" : ""}>${v}</option>`).join("")}</select></div>
    <div class="row"><input id="g-url" placeholder="https://..." value="${esc(e.url)}" style="flex:1"></div>
    <div class="row" id="g-keyrow" ${auth === "key" ? "" : "hidden"}><input id="g-header" value="${esc(e.header_name ?? "Authorization")}" title="標頭名稱"><input id="g-prefix" value="${esc(e.header_prefix ?? "Bearer ")}" title="前綴"><input id="g-key" type="password" placeholder="${e.existing ? "新的金鑰（不換就留空）" : "金鑰"}" style="flex:1" autocomplete="off"></div>
    <p class="muted" id="g-oauthnote" ${auth === "oauth" ? "" : "hidden"}>儲存後會開一個新分頁到對方的登入頁；登入、同意之後回到這個分頁，就會自動更新。</p>
    <div class="row"><label><input type="checkbox" id="g-write" ${e.allow_write_tools ? "checked" : ""}> 允許會改東西的工具（發文、寄信、刪除、付款…）</label></div>
    <p class="muted">預設只開放查詢類工具。勾了之後，有 write 權限的 AI 可以直接叫對方改東西，不會經過小鎮的核准。發文請走小鎮的發文月曆，不要把發文服務的這個打勾。</p>
    <div class="row"><button class="primary" id="g-save">${auth === "oauth" && !e.existing ? "儲存並登入授權" : "儲存並測試"}</button><button id="g-cancel">取消</button></div></section>`;
}

export function renderGateway(overview) {
  const connectors = overview.connectors ?? [];
  const usedKeys = new Set(connectors.map((c) => c.catalog_key).filter(Boolean));
  const usedSlugs = new Set(connectors.map((c) => c.slug));
  const available = CATALOG.filter((c) => !usedKeys.has(c.key) && !usedSlugs.has(c.slug));
  const groups = ["全部", ...new Set(available.map((c) => c.group))];
  if (!groups.includes(group)) group = "全部";
  const q = query.trim().toLowerCase();
  const shown = available.filter((c) => (group === "全部" || c.group === group) && (!q || (c.name + c.note + c.group + c.slug).toLowerCase().includes(q)));
  const order = { bad: 0, need: 1, ok: 2, "": 3 };
  const sorted = [...connectors].sort((a, b) => Number(b.enabled) - Number(a.enabled) || order[statusOf(a).kind] - order[statusOf(b).kind]);
  return `${flash ? `<p class="flash ${flash.kind}">${esc(flash.text)}</p>` : ""}
    <section class="card"><h3>把別的 MCP 接進中央知識庫</h3>
      <div class="steps"><div><b>1 接上</b><span class="muted">從下面目錄挑服務，貼金鑰或登入授權</span></div><div><b>2 接通</b><span class="muted">中央讀到對方的工具清單</span></div><div><b>3 開放給 AI</b><span class="muted">在「通行碼」勾哪些 AI 能用</span></div></div>
      <p class="muted">接好之後，AI 只要連中央知識庫就能用，工具名稱是 <code>代號__工具</code>。用的是授權那個帳號的身分；每次呼叫都有紀錄。</p></section>
    ${form ? formHtml() : ""}
    <h3>已接上的服務（${connectors.length}）</h3>
    ${sorted.length ? sorted.map((c) => {
      const st = statusOf(c);
      const cat = CATALOG.find((x) => x.key === c.catalog_key);
      const [act, label] = st.act ?? [];
      return `<div class="card gw gw-${st.kind || "off"}"><div class="row"><b>${esc(c.name)}</b><span class="tag t-${st.kind || "off"}">${esc(st.label)}</span><span class="tag">${esc(AUTH_LABEL[c.auth_type] ?? c.auth_type)}</span>${cat && RISK[cat.risk] || ""}<span class="tag ${c.allow_write_tools ? "t-bad" : ""}">${c.allow_write_tools ? "會改東西的工具：開" : "只開查詢類工具"}</span></div>
        <div class="muted">${c.tool_count ?? 0} 個工具・${c.token_count ?? 0} 組通行碼可用・7 天呼叫 ${c.calls_7d ?? 0} 次・上次檢查 ${esc(fmt(c.tools_checked_at) || "還沒")}</div>
        <div class="muted">代號 <code>${esc(c.slug)}</code>・${esc(c.url)}</div>
        ${c.last_error ? `<p class="gw-err">${esc(c.last_error)}</p>` : ""}
        ${st.next ? `<p class="next">${esc(st.next)}</p>` : ""}
        <div class="progress"><i class="${st.steps[0] ? "on" : ""}"></i><i class="${st.steps[1] ? "on" : ""}"></i><i class="${st.steps[2] ? "on" : ""}"></i></div>
        <div class="progress-l muted"><span>接上</span><span>接通</span><span>開放給 AI</span></div>
        ${(c.tools ?? []).length ? `<details class="muted"><summary>看 ${(c.tools ?? []).length} 個工具</summary>${c.tools.map((t) => `<div><code>${esc(c.slug)}__${esc(t.name)}</code> ${esc(t.description ?? "")}</div>`).join("")}</details>` : ""}
        <div class="row">${st.act ? `<button class="primary" data-gw="${act}" data-slug="${esc(c.slug)}">${esc(label)}</button>` : ""}
          ${act !== "test" && c.enabled ? `<button data-gw="test" data-slug="${esc(c.slug)}">測試連線</button>` : ""}
          ${c.auth_type === "oauth" && c.has_key && c.enabled ? `<button data-gw="login" data-slug="${esc(c.slug)}">重新授權</button>` : ""}
          ${c.enabled ? `<button data-gw="edit" data-slug="${esc(c.slug)}">修改</button><button class="danger" data-gw="off" data-slug="${esc(c.slug)}">停用</button>` : ""}</div></div>`;
    }).join("") : '<p class="muted">還沒有任何服務接上中央。建議先接一個不用認證的（例如 DeepWiki），把整個流程走一次。</p>'}
    <h3>服務目錄</h3>
    <div class="row"><input id="gw-q" placeholder="搜尋服務" value="${esc(query)}">${groups.map((g) => `<button class="pill ${g === group ? "on" : ""}" data-group="${esc(g)}">${esc(g)}</button>`).join("")}</div>
    <div class="svc-grid">${shown.map((c) => `<div class="card svc"><b>${esc(c.name)}</b><div class="muted">${esc(c.group)}・${esc(c.note)}</div>
        <div class="row"><span class="tag">${esc(AUTH_LABEL[c.auth])}</span>${RISK[c.risk] || ""}<span style="flex:1"></span><button data-gw="add" data-key="${esc(c.key)}">連接</button></div></div>`).join("")}
      <div class="card svc"><b>自訂連接器</b><div class="muted">目錄裡沒有的服務，填對方給的 MCP 網址</div><div class="row"><span style="flex:1"></span><button data-gw="custom">自訂</button></div></div></div>`;
}

export function bindGateway(root, overview, { callFn, reload, rerender, goTab }) {
  const connectors = overview.connectors ?? [];
  const find = (slug) => connectors.find((c) => c.slug === slug);
  const fail = (err) => { setFlash(err?.message ?? String(err), "bad"); rerender(); };

  async function startOauth(slug) {
    const win = window.open("about:blank", "_blank");
    try {
      const res = await callFn("kb-admin", { action: "oauth_start", slug });
      if (win) { win.opener = null; win.location = res.authorize_url; } else location.href = res.authorize_url;
      pendingOauth = slug;
      setFlash(`已開啟 ${find(slug)?.name ?? "對方"} 的登入頁。在那邊同意授權後回到這個分頁，會自動更新。`, "ok");
      rerender();
    } catch (err) {
      win?.close();
      fail(err);
    }
  }

  root.querySelector("#gw-q")?.addEventListener("input", (e) => {
    query = e.target.value;
    rerender();
    root.querySelector("#gw-q")?.focus();
  });
  root.querySelectorAll("[data-group]").forEach((b) => b.onclick = () => { group = b.dataset.group; rerender(); });
  root.querySelector("#g-auth")?.addEventListener("change", (e) => {
    root.querySelector("#g-keyrow").hidden = e.target.value !== "key";
    root.querySelector("#g-oauthnote").hidden = e.target.value !== "oauth";
  });
  root.querySelector("#g-cancel")?.addEventListener("click", () => { form = null; rerender(); });
  root.querySelector("#g-save")?.addEventListener("click", async (e) => {
    const val = (sel) => root.querySelector(sel)?.value ?? "";
    const auth = val("#g-auth");
    const body = {
      action: "save_connector",
      slug: form.existing ? form.slug : val("#g-slug").trim(),
      name: val("#g-name").trim(),
      url: val("#g-url").trim(),
      auth_type: auth,
      header_name: val("#g-header") || "Authorization",
      header_prefix: val("#g-prefix"),
      key: (auth === "key" && val("#g-key")) || undefined,
      allow_write_tools: root.querySelector("#g-write").checked,
      catalog_key: form.key || undefined,
    };
    e.target.disabled = true;
    try {
      const res = await callFn("kb-admin", body);
      form = null;
      if (res.needs_login) { await reload(); return startOauth(body.slug); }
      setFlash(res.ok ? `已接通，讀到 ${res.tools?.length ?? 0} 個工具。最後一步：到「通行碼」勾選哪些 AI 能用。` : `設定已存，但連線測試失敗：${res.error}`, res.ok ? "ok" : "bad");
      await reload();
    } catch (err) {
      e.target.disabled = false;
      fail(err);
    }
  });
  root.querySelectorAll("[data-gw]").forEach((b) => b.onclick = async () => {
    const act = b.dataset.gw;
    const conn = find(b.dataset.slug);
    if (act === "custom") { form = { name: "", slug: "", url: "", auth_type: "public" }; return rerender(); }
    if (act === "add") {
      const cat = CATALOG.find((c) => c.key === b.dataset.key);
      form = { key: cat.key, note: cat.note, name: cat.name, slug: cat.slug, url: cat.url, auth_type: cat.auth };
      return rerender();
    }
    if (act === "edit") { form = { ...conn, existing: true, key: conn.catalog_key }; return rerender(); }
    if (act === "login") return startOauth(conn.slug);
    if (act === "share") { setFlash(`在要用的 AI 底下勾「${conn.name}」，按儲存。改完 AI 要開新對話才看得到。`, "ok"); return goTab("tokens"); }
    b.disabled = true;
    try {
      if (act === "test") {
        const res = await callFn("kb-admin", { action: "test_connector", slug: conn.slug });
        setFlash(res.ok ? `${conn.name} 連線正常，${res.tools?.length ?? 0} 個工具` : `${conn.name} 連線失敗：${res.error}`, res.ok ? "ok" : "bad");
      }
      if (act === "off") {
        if (!confirm(`停用「${conn.name}」？所有 AI 馬上不能用它的工具。`)) { b.disabled = false; return; }
        await callFn("kb-admin", { action: "connector_enable", slug: conn.slug, enabled: false });
        setFlash(`已停用 ${conn.name}`);
      }
      if (act === "on") {
        await callFn("kb-admin", { action: "connector_enable", slug: conn.slug, enabled: true });
        setFlash(`已啟用 ${conn.name}`);
      }
      await reload();
    } catch (err) {
      fail(err);
    }
  });
}

export function watchOauthReturn(reload, getOverview) {
  window.addEventListener("focus", async () => {
    if (!pendingOauth) return;
    const slug = pendingOauth;
    await reload();
    const conn = (getOverview()?.connectors ?? []).find((c) => c.slug === slug);
    if (conn?.has_key) {
      pendingOauth = null;
      setFlash(conn.tool_count ? `${conn.name} 已授權並接通，讀到 ${conn.tool_count} 個工具。最後一步：到「通行碼」勾選哪些 AI 能用。` : `${conn.name} 已授權，但還沒讀到工具，請按「測試連線」。`, conn.tool_count ? "ok" : "bad");
      await reload();
    }
  });
}
