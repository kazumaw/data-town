// 小鎮右側面板。所有讀寫都透過 Supabase（RLS 把關權限）或 social-send（只有 owner 能核准送出）。
// 這支不會自動核准或發送任何東西：只有老闆按「核准」才會送出。
import { callFn, esc, fmt, supabase } from "./supabase.js";
import { DRIVE_FOLDER, deptMeta, employeesInDept } from "./org.js";

const panel = document.getElementById("panel");
export function closePanel() { panel.classList.remove("open"); panel.innerHTML = ""; }
const show = (html) => { panel.innerHTML = `<div class="row" style="justify-content:space-between"><span></span><button data-close>關閉</button></div>${html}`; panel.classList.add("open"); };
panel.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closePanel(); });
const msg = (text, bad = false) => `<p class="${bad ? "warn" : "muted"}">${esc(text)}</p>`;
const STATUS = { draft: "草稿", scheduling: "送出中", scheduled: "已排程", published: "已發布", failed: "失敗", rejected: "退回", cancelled: "已撤回", superseded: "已改期",
  pending: "待審", approved: "已核准", sent: "已送出", decided: "已決定" };
const tone = (s) => (["published", "sent", "decided", "scheduled"].includes(s) ? "ok" : ["failed", "rejected"].includes(s) ? "bad" : "warn");
const ENFORCE = { mandatory: "強制", recommended: "建議", advisory: "參考" };
const MEMORY_CAT = { user_profile: "老闆檔案", world: "世界觀", behavior: "行為規範", workstream: "工作進度" };
const PLATFORM = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", threads: "Threads", x: "X", linkedin: "LinkedIn", tiktok: "TikTok" };

function signedIn(me) { return me?.role === "owner" || me?.role === "staff"; }
function loginHint() {
  return `<div class="card"><p>登入後才能讀取私人 Supabase 資料（員工名單細節、草稿、SOP、記憶與技能）。</p><button class="primary" data-login>登入小鎮</button></div>`;
}
function bindLogin() {
  panel.querySelector("[data-login]")?.addEventListener("click", () => views.login());
}
function driveLink(code) {
  const id = deptMeta(code).drive_folder_id;
  return id ? `<p><a href="${esc(DRIVE_FOLDER(id))}" target="_blank" rel="noopener">開啟 Google Drive 資料夾</a></p>` : "";
}
function employeeCards(dept) {
  const rows = employeesInDept(dept);
  if (!rows.length) return `<p class="muted">這個部門目前沒有員工。</p>`;
  return rows.map((e) => `<div class="card"><div class="row"><b>${esc(e.name)}</b><span class="tag">${esc(e.group || "")}</span></div><p class="muted">${esc(e.role || "")}</p></div>`).join("");
}
async function safeSelect(query) {
  try {
    const { data, error } = await query;
    if (error) return { data: [], error };
    return { data: data ?? [], error: null };
  } catch (e) {
    return { data: [], error: e };
  }
}
function renderMarkdown(src) {
  const lines = String(src ?? "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inCode = false;
  let list = false;
  const flushList = () => { if (list) { out.push("</ul>"); list = false; } };
  for (const raw of lines) {
    if (raw.startsWith("```")) {
      flushList();
      if (inCode) { out.push("</code></pre>"); inCode = false; }
      else { out.push("<pre><code>"); inCode = true; }
      continue;
    }
    if (inCode) { out.push(`${esc(raw)}\n`); continue; }
    if (/^\s*[-*] /.test(raw)) {
      if (!list) { out.push("<ul>"); list = true; }
      out.push(`<li>${inlineMd(raw.replace(/^\s*[-*] /, ""))}</li>`);
      continue;
    }
    flushList();
    if (!raw.trim()) { out.push(""); continue; }
    if (raw.startsWith("### ")) out.push(`<h4>${inlineMd(raw.slice(4))}</h4>`);
    else if (raw.startsWith("## ")) out.push(`<h3>${inlineMd(raw.slice(3))}</h3>`);
    else if (raw.startsWith("# ")) out.push(`<h3>${inlineMd(raw.slice(2))}</h3>`);
    else out.push(`<p>${inlineMd(raw)}</p>`);
  }
  flushList();
  if (inCode) out.push("</code></pre>");
  return `<div class="md">${out.join("")}</div>`;
}
function inlineMd(text) {
  return esc(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

async function guard(fn, after) {
  try { await fn(); } catch (e) { alert(e.message ?? String(e)); }
  after?.();
}

const views = {
  login() {
    show(`<h2>登入小鎮</h2><p class="muted">用老闆加進名單的 Email 登入，會寄一封登入連結給你。</p>
      <div class="row"><input id="email" type="email" placeholder="you@example.com" style="flex:1"><button class="primary" id="send">寄登入連結</button></div><div id="out"></div>`);
    panel.querySelector("#send").onclick = async () => {
      const email = panel.querySelector("#email").value.trim();
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin } });
      panel.querySelector("#out").innerHTML = error ? msg(`寄不出去：${error.message}`, true) : msg("已寄出，去信箱點連結就會回到小鎮。");
    };
  },
  denied(me, feature) { show(`<h2>${esc(feature.name)}</h2>${msg("這棟只有老闆（owner）能進。")}`); },
  dept(me, d) {
    show(`<h2>${esc((d.label || "").split("｜")[0])}</h2><p>${esc(d.label)}</p><p class="muted">這裡只顯示公開數字。要看卡片內容，請登入後用對應資料塔，或用 Claude Code／Grok Bot 連中央知識庫查。</p>`);
  },
  employee(me, info) {
    const reports = info.reports?.length ? info.reports.map(esc).join("、") : "無（一線執行角色）";
    const collabs = info.collabs?.length
      ? info.collabs.map((c) => `<div class="card"><div class="row"><b>${esc(c.otherName)}</b><span class="tag">${esc(c.direction)}</span></div><p class="muted">${esc(c.label)}</p></div>`).join("")
      : `<p class="muted">此角色目前以垂直回報為主。</p>`;
    show(`<h2>${esc(info.name)}</h2>
      <p class="muted">${esc(info.deptLabel)}｜${esc(info.group)}</p>
      <div class="card"><p><b>所屬部門</b>　${esc(info.deptLabel)}</p>
      <p><b>向誰報告</b>　${esc(info.manager || "老闆（最高層）")}</p>
      <p><b>直屬下屬</b>　${esc(reports)}</p>
      <p><b>核心職責</b>　${esc(info.role)}</p></div>
      <h3>跨部門協作</h3>${collabs}`);
  },

  async boss() {
    const { data, error } = await supabase.from("boss_pending").select("*").order("status").order("due_at", { nullsFirst: false }).limit(50);
    if (error) return show(msg(error.message, true));
    show(`<h2>老闆待辦</h2><p class="muted">過了期限也不會自動決定，一定要你按。</p>` + (data.length ? data.map((d) => `
      <div class="card"><div class="row"><b>${esc(d.title)}</b><span class="tag ${tone(d.status)}">${STATUS[d.status] ?? d.status}</span></div>
      ${d.description ? `<p>${esc(d.description)}</p>` : ""}<p class="muted">期限：${fmt(d.due_at) || "未定"}｜提出：${esc(d.proposed_by ?? "")}</p>
      ${d.status === "pending" ? `<div class="row">${(d.options.length ? d.options : ["同意"]).map((o) => `<button data-decide="${d.id}" data-choice="${esc(o)}">${esc(o)}</button>`).join("")}<button class="danger" data-cancel="${d.id}">取消這件</button></div>` : `<p>決定：${esc(d.decision ?? "（取消）")}｜${fmt(d.decided_at)}</p>`}
      </div>`).join("") : msg("目前沒有待決定的事。")));
    panel.querySelectorAll("[data-decide]").forEach((b) => b.onclick = () => guard(async () => {
      const { error } = await supabase.rpc("decide_pending", { p_id: Number(b.dataset.decide), p_choice: b.dataset.choice, p_cancel: false });
      if (error) throw error;
    }, views.boss));
    panel.querySelectorAll("[data-cancel]").forEach((b) => b.onclick = () => confirm("確定取消這件？") && guard(async () => {
      const { error } = await supabase.rpc("decide_pending", { p_id: Number(b.dataset.cancel), p_choice: null, p_cancel: true });
      if (error) throw error;
    }, views.boss));
  },

  async calendar(me) {
    const [{ data: drafts, error }, { data: accounts }] = await Promise.all([
      supabase.from("drafts").select("*").not("status", "in", "(superseded)").order("scheduled_at", { nullsFirst: true }).limit(100),
      supabase.from("social_accounts").select("platform, account_name, zernio_account_id"),
    ]);
    if (error) return show(msg(error.message, true));
    const owner = me.role === "owner";
    show(`<h2>發文月曆</h2><p class="muted">${owner ? "按「核准排程」才會送到 Zernio。發布前 10 分鐘內不能撤回。" : "你可以新增草稿；核准、改期只有老闆能做。"}</p>
      <details class="card"><summary>新增草稿</summary>
        <div class="row"><select id="acc">${(accounts ?? []).map((a) => `<option value="${esc(a.zernio_account_id)}|${esc(a.platform)}">${esc(a.platform)}｜${esc(a.account_name)}</option>`).join("")}</select>
        <input id="when" type="datetime-local"></div><textarea id="content" placeholder="貼文內容"></textarea>
        <input id="img" placeholder="圖片網址（https，Instagram 一定要）" style="width:100%"><button class="primary" id="add">存成草稿</button></details>
      ${drafts.map((d) => `<div class="card"><div class="row"><b>${esc(d.platform)}</b><span class="tag ${tone(d.status)}">${STATUS[d.status] ?? d.status}</span>
        <span class="muted">${fmt(d.scheduled_at) || "還沒排時間"}｜第 ${d.revision} 版</span></div>
        <p style="white-space:pre-wrap">${esc(d.content)}</p>${d.image_url ? `<p class="muted">圖：${esc(d.image_url)}</p>` : ""}
        ${d.send_result ? `<p class="muted">${esc(d.send_result)}</p>` : ""}${d.reject_reason ? `<p class="muted">退回原因：${esc(d.reject_reason)}</p>` : ""}
        ${owner ? `<div class="row">
          ${["draft", "failed"].includes(d.status) ? `<button class="primary" data-act="approve_draft" data-id="${d.id}">核准排程</button><button data-act="reject_draft" data-id="${d.id}">退回</button>` : ""}
          ${d.status === "scheduled" ? `<button data-act="withdraw_draft" data-id="${d.id}">撤回</button>` : ""}
          ${["draft", "failed", "scheduled", "rejected"].includes(d.status) ? `<button data-act="reschedule_draft" data-id="${d.id}">改期</button>` : ""}
        </div>` : ""}</div>`).join("") || msg("還沒有草稿。")}`);
    panel.querySelector("#add").onclick = () => guard(async () => {
      const [acc, platform] = panel.querySelector("#acc").value.split("|");
      const when = panel.querySelector("#when").value;
      const { error } = await supabase.from("drafts").insert({ platform, zernio_account_id: acc || null, content: panel.querySelector("#content").value,
        image_url: panel.querySelector("#img").value.trim() || null, scheduled_at: when ? new Date(when).toISOString() : null, status: "draft" });
      if (error) throw error;
    }, () => views.calendar(me));
    panel.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => {
      const action = b.dataset.act, id = Number(b.dataset.id);
      const body = { action, id };
      if (action === "reject_draft" && !(body.reason = prompt("退回原因？"))) return;
      if (action === "reschedule_draft") {
        const t = prompt("新的時間（例如 2026-12-20 20:00，台北時間）");
        if (!t) return;
        body.when = new Date(t.replace(" ", "T") + "+08:00").toISOString();
      }
      if (action === "approve_draft" && !confirm("確定核准？核准後會送到 Zernio 排程。")) return;
      b.disabled = true;
      guard(async () => { if ((await callFn("social-send", body)).dry_run) alert("試跑模式：沒有真的送出。"); }, () => views.calendar(me));
    });
  },

  async replies() {
    const { data, error } = await supabase.from("reply_approvals").select("*").in("status", ["pending", "failed", "approved"]).order("created_at", { ascending: false }).limit(50);
    if (error) return show(msg(error.message, true));
    show(`<h2>審批中心</h2><p class="muted">留言和私訊的回覆都要你按「核准送出」才會發。</p>` + (data.map((r) => `
      <div class="card"><div class="row"><b>${esc(r.platform)}｜${r.kind === "dm" ? "私訊" : "留言"}</b><span class="tag ${tone(r.status)}">${STATUS[r.status] ?? r.status}</span><span class="muted">${esc(r.target_name ?? "")}</span></div>
      <p>對方：${esc(r.original_text)}</p><textarea data-reply="${r.id}">${esc(r.ai_reply ?? "")}</textarea>
      ${r.send_result ? `<p class="muted">${esc(r.send_result)}</p>` : ""}
      ${["pending", "failed"].includes(r.status) ? `<div class="row"><button data-save="${r.id}">存回覆</button><button class="primary" data-approve="${r.id}">核准送出</button><button data-reject="${r.id}">不回</button></div>` : ""}</div>`).join("") || msg("沒有待審的回覆。")));
    const text = (id) => panel.querySelector(`[data-reply="${id}"]`).value;
    panel.querySelectorAll("[data-save]").forEach((b) => b.onclick = () => guard(async () => {
      const { error } = await supabase.from("reply_approvals").update({ ai_reply: text(b.dataset.save) }).eq("id", b.dataset.save);
      if (error) throw error;
    }, views.replies));
    panel.querySelectorAll("[data-approve]").forEach((b) => b.onclick = () => confirm("確定送出這則回覆？") && guard(async () => {
      b.disabled = true;
      await callFn("social-send", { action: "approve_reply", id: Number(b.dataset.approve), text: text(b.dataset.approve) });
    }, views.replies));
    panel.querySelectorAll("[data-reject]").forEach((b) => b.onclick = () => guard(() => callFn("social-send", { action: "reject_reply", id: Number(b.dataset.reject) }), views.replies));
  },

  async metrics() {
    const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const { data, error } = await supabase.from("platform_daily_metrics").select("*").gte("day", since).order("day", { ascending: false });
    if (error) return show(msg(error.message, true));
    show(`<h2>社群數據（14 天）</h2><table><tr><th>日期</th><th>平台</th><th>帳號</th><th>粉絲</th><th>觸及</th><th>互動</th></tr>
      ${data.map((m) => `<tr><td>${m.day}</td><td>${esc(m.platform)}</td><td>${esc(m.account)}</td><td>${m.followers ?? ""}</td><td>${m.reach ?? ""}</td><td>${m.engagement ?? ""}</td></tr>`).join("")}</table>
      ${data.length ? "" : msg("還沒有數據。Zernio 接好之後，每小時會自動更新。")}`);
  },

  async expenses() {
    const { data, error } = await supabase.from("ai_expenses").select("*").order("day", { ascending: false }).limit(100);
    if (error) return show(msg(error.message, true));
    const twd = data.reduce((s, r) => s + (r.currency === "TWD" ? Number(r.amount) : 0), 0);
    show(`<h2>AI 支出</h2><p>最近 100 筆裡台幣合計：<b>${twd.toLocaleString("zh-TW")}</b></p>
      <div class="row card"><input id="tool" placeholder="工具"><input id="amt" type="number" min="0" step="0.01" placeholder="金額"><input id="cur" value="TWD" size="4"><input id="why" placeholder="用途"><button class="primary" id="add">新增</button></div>
      <table><tr><th>日期</th><th>工具</th><th>金額</th><th>用途</th></tr>${data.map((r) => `<tr><td>${r.day}</td><td>${esc(r.tool_name)}</td><td>${r.amount} ${esc(r.currency)}</td><td>${esc(r.purpose ?? "")}</td></tr>`).join("")}</table>`);
    panel.querySelector("#add").onclick = () => guard(async () => {
      const { error } = await supabase.from("ai_expenses").insert({ tool_name: panel.querySelector("#tool").value, amount: Number(panel.querySelector("#amt").value),
        currency: panel.querySelector("#cur").value.toUpperCase(), purpose: panel.querySelector("#why").value || null });
      if (error) throw error;
    }, views.expenses);
  },

  async reports() {
    const { data, error } = await supabase.rpc("town_reports", { p_limit: 50 });
    if (error) return show(msg(error.message, true));
    const label = { done: "完成", partial: "部分完成", blocked: "卡住", failed: "失敗" };
    show(`<h2>回報牆</h2><p class="muted">Claude Code、Grok Bot 每做完一件事都要回報在這裡（誰交辦、結果、沒做完的）。</p>` + (data.map((r) => `
      <div class="card"><div class="row"><b>${esc(r.task)}</b><span class="tag ${r.status === "done" ? "ok" : r.status === "partial" ? "warn" : "bad"}">${label[r.status] ?? r.status}</span></div>
      <p class="muted">${fmt(r.created_at)}｜${esc(r.client ?? r.agent)}${r.assigned_by ? `｜交辦：${esc(r.assigned_by)}` : ""}</p>
      ${r.result ? `<p>${esc(r.result)}</p>` : ""}${r.not_done ? `<p class="muted">沒做完：${esc(r.not_done)}</p>` : ""}
      ${r.entry_slugs?.length ? `<p class="muted">相關卡片：${r.entry_slugs.map(esc).join("、")}</p>` : ""}</div>`).join("") || msg("還沒有回報。")));
  },

  department(me, d) {
    const meta = deptMeta(d.code);
    show(`<h2>${esc(meta.label)}</h2>
      <p>${esc(d.statsLabel || meta.description || "")}</p>
      <p class="muted">${esc(meta.description || "")}</p>
      ${driveLink(d.code)}
      <h3>部門員工（${employeesInDept(d.code).length}）</h3>
      ${employeeCards(d.code)}
      ${signedIn(me) ? "" : loginHint()}`);
    bindLogin();
  },

  async marketing(me, d) {
    const meta = deptMeta("marketing");
    show(`<h2>${esc(meta.label)}</h2>
      <p>${esc(d?.statsLabel || meta.description)}</p>
      ${driveLink("marketing")}
      <h3>行銷部員工（${employeesInDept("marketing").length}）</h3>
      ${employeeCards("marketing")}
      <h3>發文草稿</h3><div id="mkt-drafts">${signedIn(me) ? `<p class="muted">讀取草稿中…</p>` : loginHint()}</div>
      <h3>待審回覆</h3><div id="mkt-replies">${me?.role === "owner" ? `<p class="muted">讀取中…</p>` : `<p class="muted">${signedIn(me) ? "待審回覆只有老闆看得到。" : "登入後由老闆查看待審回覆。"}</p>`}</div>
      <div class="row"><button data-open="calendar">打開廣播站｜發文月曆</button>${me?.role === "owner" ? `<button data-open="replies">打開郵局｜審批中心</button>` : ""}</div>`);
    bindLogin();
    panel.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => {
      if (!signedIn(me)) return views.login();
      if (b.dataset.open === "replies" && me.role !== "owner") return views.denied(me, { name: "郵局｜審批中心" });
      views[b.dataset.open](me);
    });
    if (!signedIn(me)) return;
    const drafts = await safeSelect(supabase.from("drafts").select("id, platform, content, status, scheduled_at, revision").not("status", "in", "(superseded)").order("scheduled_at", { nullsFirst: true }).limit(20));
    const draftBox = panel.querySelector("#mkt-drafts");
    if (draftBox) {
      draftBox.innerHTML = drafts.error
        ? msg("目前讀不到草稿，請確認登入身分。", true)
        : `<p>草稿 ${drafts.data.length} 筆</p>${drafts.data.map((row) => `<div class="card"><div class="row"><b>${esc(PLATFORM[row.platform] || row.platform)}</b><span class="tag ${tone(row.status)}">${STATUS[row.status] ?? row.status}</span></div><p>${esc((row.content || "").slice(0, 140))}</p></div>`).join("") || msg("還沒有草稿。")}`;
    }
    if (me.role === "owner") {
      const replies = await safeSelect(supabase.from("reply_approvals").select("id, platform, kind, status, target_name, original_text").in("status", ["pending", "failed", "approved"]).order("created_at", { ascending: false }).limit(20));
      const replyBox = panel.querySelector("#mkt-replies");
      if (replyBox) {
        replyBox.innerHTML = replies.error
          ? msg("目前讀不到待審回覆。", true)
          : `<p>待處理 ${replies.data.length} 筆</p>${replies.data.map((row) => `<div class="card"><div class="row"><b>${esc(PLATFORM[row.platform] || row.platform)}｜${row.kind === "dm" ? "私訊" : "留言"}</b><span class="tag ${tone(row.status)}">${STATUS[row.status] ?? row.status}</span></div><p>${esc((row.original_text || "").slice(0, 140))}</p></div>`).join("") || msg("沒有待審的回覆。")}`;
      }
    }
  },

  async socialTower(me, d) {
    const meta = deptMeta("social-tower");
    show(`<h2>${esc(meta.label)}</h2>
      <p>${esc(d?.statsLabel || meta.description)}</p>
      <div id="social-body">${signedIn(me) ? `<p class="muted">讀取社群帳號中…</p>` : loginHint()}</div>
      <div class="row"><button data-open="calendar">發文月曆</button><button data-open="metrics">社群數據</button>${me?.role === "owner" ? `<button data-open="replies">審批中心</button>` : ""}</div>`);
    bindLogin();
    panel.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => {
      if (!signedIn(me)) return views.login();
      if (b.dataset.open === "replies" && me.role !== "owner") return views.denied(me, { name: "郵局｜審批中心" });
      views[b.dataset.open](me);
    });
    if (!signedIn(me)) return;
    const [accounts, metrics, drafts] = await Promise.all([
      safeSelect(supabase.from("social_accounts").select("platform, account_name, zernio_account_id").order("platform")),
      safeSelect(supabase.from("platform_daily_metrics").select("*").order("day", { ascending: false }).limit(30)),
      safeSelect(supabase.from("drafts").select("id, status").not("status", "in", "(superseded)")),
    ]);
    const body = panel.querySelector("#social-body");
    if (!body) return;
    const accountHtml = accounts.data.map((a) => {
      const connected = Boolean(a.zernio_account_id);
      const ig = a.platform === "instagram" && a.account_name === "genkirelax168";
      return `<div class="card"><div class="row"><b>${esc(PLATFORM[a.platform] || a.platform)}</b>
        <span class="tag ${connected ? "ok" : "warn"}">${connected ? "已接 Zernio" : "待綁 Zernio"}</span>
        ${ig ? `<span class="tag ok">IG ${esc(a.account_name)}</span>` : ""}</div>
        <p>${esc(a.account_name)}</p></div>`;
    }).join("") || msg("還沒有社群帳號資料。");
    const metricHtml = metrics.data.length
      ? `<table><tr><th>日期</th><th>平台</th><th>帳號</th><th>粉絲</th><th>觸及</th><th>互動</th></tr>${metrics.data.map((m) => `<tr><td>${esc(m.day)}</td><td>${esc(m.platform)}</td><td>${esc(m.account)}</td><td>${m.followers ?? ""}</td><td>${m.reach ?? ""}</td><td>${m.engagement ?? ""}</td></tr>`).join("")}</table>`
      : msg("還沒有每日成效。Zernio 接好之後會自動更新。");
    body.innerHTML = `${accounts.error ? msg("目前讀不到社群帳號。", true) : accountHtml}
      <p class="muted">草稿 ${drafts.data.length} 筆</p>
      <h3>近 30 筆每日成效</h3>${metrics.error ? msg("目前讀不到成效數據。", true) : metricHtml}`;
  },

  async sop(me, d) {
    const meta = deptMeta("sop");
    const owner = me?.role === "owner";
    show(`<h2>${esc(meta.label)}</h2>
      <p>${esc(d?.statsLabel || meta.description)}</p>
      ${driveLink("sop")}
      <div class="row"><select id="sop-cat"><option value="">全部類別</option></select></div>
      <div id="sop-list">${signedIn(me) ? `<p class="muted">讀取規章中…</p>` : loginHint()}</div>
      ${owner ? `<details class="card"><summary>新增或修改規章</summary>
        <div class="row"><input id="sop-code" placeholder="代碼，例如 SOP-006"><input id="sop-title" placeholder="標題" style="flex:1"></div>
        <div class="row"><input id="sop-category" placeholder="類別"><input id="sop-dept" placeholder="部門代碼">
        <select id="sop-enf"><option value="mandatory">強制</option><option value="recommended">建議</option><option value="advisory">參考</option></select>
        <select id="sop-status"><option value="active">生效</option><option value="draft">草稿</option><option value="archived">封存</option></select></div>
        <input id="sop-summary" placeholder="摘要" style="width:100%">
        <textarea id="sop-detail" placeholder="詳細條文"></textarea>
        <button class="primary" id="sop-save">儲存規章</button></details>` : ""}`);
    bindLogin();
    if (!signedIn(me)) return;
    const rules = await safeSelect(supabase.from("sop_rules").select("*").order("code"));
    const list = panel.querySelector("#sop-list");
    const cat = panel.querySelector("#sop-cat");
    if (!list) return;
    if (rules.error) { list.innerHTML = msg("目前讀不到 SOP 規章。", true); return; }
    const cats = [...new Set(rules.data.map((r) => r.category).filter(Boolean))];
    cat.innerHTML = `<option value="">全部類別</option>${cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}`;
    const paint = () => {
      const selected = cat.value;
      const rows = rules.data.filter((r) => !selected || r.category === selected);
      list.innerHTML = rows.map((r) => `<div class="card"><div class="row"><b>${esc(r.code)}｜${esc(r.title)}</b>
        <span class="tag ${r.enforcement === "mandatory" ? "bad" : r.enforcement === "recommended" ? "warn" : ""}">${ENFORCE[r.enforcement] || r.enforcement}</span>
        <span class="tag">${esc(r.status)}</span></div>
        <p class="muted">${esc(r.category)}${r.department_code ? `｜${esc(deptMeta(r.department_code).label)}` : ""}</p>
        <p>${esc(r.rule_summary)}</p>${r.rule_detail ? `<p class="muted" style="white-space:pre-wrap">${esc(r.rule_detail)}</p>` : ""}
        ${owner ? `<button data-edit="${esc(r.code)}">修改</button>` : ""}</div>`).join("") || msg("這個類別還沒有規章。");
      list.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => {
        const row = rules.data.find((x) => x.code === b.dataset.edit);
        if (!row) return;
        panel.querySelector("#sop-code").value = row.code;
        panel.querySelector("#sop-title").value = row.title || "";
        panel.querySelector("#sop-category").value = row.category || "";
        panel.querySelector("#sop-dept").value = row.department_code || "";
        panel.querySelector("#sop-enf").value = row.enforcement || "mandatory";
        panel.querySelector("#sop-status").value = row.status || "active";
        panel.querySelector("#sop-summary").value = row.rule_summary || "";
        panel.querySelector("#sop-detail").value = row.rule_detail || "";
      });
    };
    cat.onchange = paint;
    paint();
    panel.querySelector("#sop-save")?.addEventListener("click", () => guard(async () => {
      const payload = {
        code: panel.querySelector("#sop-code").value.trim(),
        title: panel.querySelector("#sop-title").value.trim(),
        category: panel.querySelector("#sop-category").value.trim() || "operations",
        department_code: panel.querySelector("#sop-dept").value.trim() || null,
        rule_summary: panel.querySelector("#sop-summary").value.trim(),
        rule_detail: panel.querySelector("#sop-detail").value.trim(),
        enforcement: panel.querySelector("#sop-enf").value,
        status: panel.querySelector("#sop-status").value,
        updated_at: new Date().toISOString(),
      };
      if (!payload.code || !payload.title || !payload.rule_summary) throw new Error("代碼、標題、摘要都要填。");
      const { error } = await supabase.from("sop_rules").upsert(payload);
      if (error) throw error;
    }, () => views.sop(me, d)));
  },

  async kb(me, d) {
    const meta = deptMeta("kb");
    show(`<h2>${esc(meta.label)}</h2>
      <p>${esc(d?.statsLabel || meta.description)}</p>
      ${driveLink("kb")}
      <p><a href="/kb-admin.html">打開中央知識庫管理後台</a></p>
      <div class="tabs"><button data-kb="mem" class="on">長期記憶</button><button data-kb="skills">技能目錄</button></div>
      <div id="kb-body">${signedIn(me) ? `<p class="muted">讀取知識庫中…</p>` : loginHint()}</div>`);
    bindLogin();
    if (!signedIn(me)) return;
    const [memories, skills] = await Promise.all([
      safeSelect(supabase.from("bot_memories").select("*").order("category").order("title")),
      safeSelect(supabase.from("skills_catalog").select("slug, name, description, category, byte_size, content_md, updated_at").order("category").order("name")),
    ]);
    let tab = "mem";
    let memCat = "";
    let skillCat = "";
    let skillQ = "";
    let openSkill = "";
    const body = panel.querySelector("#kb-body");
    const paint = () => {
      panel.querySelectorAll("[data-kb]").forEach((b) => b.classList.toggle("on", b.dataset.kb === tab));
      if (!body) return;
      if (tab === "mem") {
        if (memories.error) { body.innerHTML = msg("目前讀不到長期記憶。", true); return; }
        const rows = memories.data.filter((m) => !memCat || m.category === memCat);
        body.innerHTML = `<div class="row">${["", "user_profile", "world", "behavior", "workstream"].map((c) => `<button class="pill${memCat === c ? " on" : ""}" data-mem="${c}">${c ? MEMORY_CAT[c] : "全部"}</button>`).join("")}</div>
          ${rows.map((m) => `<div class="card"><div class="row"><b>${esc(m.title)}</b><span class="tag">${esc(MEMORY_CAT[m.category] || m.category)}</span></div>
            <p class="muted">${esc(m.memory_key)}｜${esc(m.source || "")}｜${esc(m.learned_at || "")}</p>
            <p style="white-space:pre-wrap">${esc(m.content)}</p>
            ${(m.tags || []).length ? `<p class="muted">${m.tags.map(esc).join("、")}</p>` : ""}</div>`).join("") || msg("這個分類還沒有記憶。")}`;
        body.querySelectorAll("[data-mem]").forEach((b) => b.onclick = () => { memCat = b.dataset.mem; paint(); });
        return;
      }
      if (skills.error) { body.innerHTML = msg("目前讀不到技能目錄。", true); return; }
      const cats = [...new Set(skills.data.map((s) => s.category).filter(Boolean))];
      const q = skillQ.trim().toLowerCase();
      const rows = skills.data.filter((s) => (!skillCat || s.category === skillCat) && (!q || `${s.name} ${s.slug} ${s.description}`.toLowerCase().includes(q)));
      const current = skills.data.find((s) => s.slug === openSkill);
      body.innerHTML = `<div class="row"><input id="skill-q" placeholder="搜尋技能" value="${esc(skillQ)}"><select id="skill-cat"><option value="">全部類別</option>${cats.map((c) => `<option value="${esc(c)}" ${c === skillCat ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
        <p class="muted">${rows.length} / ${skills.data.length} 個技能</p>
        ${rows.map((s) => `<button class="card skill-btn" data-skill="${esc(s.slug)}"><b>${esc(s.name)}</b><div class="muted">${esc(s.category)}｜${s.byte_size || 0} bytes</div><div>${esc(s.description)}</div></button>`).join("") || msg("沒有符合的技能。")}
        ${current ? `<section class="card"><h3>${esc(current.name)}</h3>${renderMarkdown(current.content_md)}</section>` : ""}`;
      body.querySelector("#skill-q")?.addEventListener("input", (e) => { skillQ = e.target.value; paint(); body.querySelector("#skill-q")?.focus(); });
      body.querySelector("#skill-cat")?.addEventListener("change", (e) => { skillCat = e.target.value; paint(); });
      body.querySelectorAll("[data-skill]").forEach((b) => b.onclick = () => { openSkill = b.dataset.skill; paint(); });
    };
    panel.querySelectorAll("[data-kb]").forEach((b) => b.onclick = () => { tab = b.dataset.kb; paint(); });
    paint();
  },
};

export function openPanel(name, me, arg) { views[name]?.(me, arg); }
