// 力導向網路圖小鎮：35 位 AI 員工、5 個部門、7 棟功能建築。
// 沒登入只看得到部門數字；點功能建築要先登入（owner／staff 權限不同）。
import { supabase } from "./supabase.js";
import { openPanel, closePanel } from "./panels.js";
import { createTownGraph } from "./graph.js";
import { COLLAB_EDGES, DEPT_META, EMPLOYEES, FEATURES, collabsOf, employeeById, normalizeStats, reportsOf, statsDeptNameZh } from "./org.js";

const host = document.getElementById("town");
const tip = document.getElementById("tip");
let me = { role: null };

async function loadStats() {
  try {
    const r = await fetch("/api/stats");
    if (!r.ok) throw new Error();
    return normalizeStats(await r.json());
  } catch {
    return { departments: [], total_cards: 0, tasks_7d: 0 };
  }
}

function featurePayload(node) {
  const f = FEATURES.find((x) => x.key === node.key);
  return { kind: "feature", ...f };
}

function deptPayloadFromNode(node, graph) {
  if (node.kind === "stats") {
    return { kind: "dept", code: node.code, label: node.statsLabel || `${statsDeptNameZh(node)}｜${node.cards || 0} 張卡｜7 天內 ${node.busy || 0} 次更新` };
  }
  const deptId = node.dept;
  const agg = graph.statsForDept(deptId);
  const primaryCode = { mkt: "marketing", adm: "general", core: "course", vid: "marketing", bd: "general" }[deptId];
  const primary = agg?.rows?.find((d) => d.code === primaryCode) ?? agg?.rows?.[0];
  if (primary) {
    return { kind: "dept", code: primary.code, label: `${statsDeptNameZh(primary)}｜${primary.cards} 張卡｜7 天內 ${primary.busy_7d} 次更新` };
  }
  return { kind: "dept", code: deptId, label: `${DEPT_META[deptId]?.label || node.name}｜尚無知識庫部門數字` };
}

function employeeInfo(node) {
  const emp = employeeById(node.id);
  const manager = emp.parent ? employeeById(emp.parent)?.name : "";
  return {
    name: emp.name,
    deptLabel: DEPT_META[emp.dept].label,
    group: emp.group,
    manager,
    reports: reportsOf(emp.id).map((r) => r.name),
    role: emp.role,
    collabs: collabsOf(emp.id),
  };
}

function handleSelect(node, graph) {
  if (!node) return closePanel();
  if (node.kind === "stats" || (node.kind === "employee" && node.tier === 1)) {
    openPanel("dept", me, deptPayloadFromNode(node, graph));
    return;
  }
  if (node.kind === "employee") {
    openPanel("employee", me, employeeInfo(node));
    return;
  }
  if (node.kind === "feature") {
    const feature = featurePayload(node);
    if (feature.key === "kb") { location.href = "/kb-admin.html"; return; }
    if (!me.role) return openPanel("login", me);
    if (feature.need === "owner" && me.role !== "owner") return openPanel("denied", me, feature);
    openPanel(feature.key, me);
  }
}

const graph = createTownGraph({
  host,
  tip,
  onSelect: (node) => handleSelect(node, graph),
});

function mountToolbar() {
  const filters = document.getElementById("dept-filters");
  const items = [
    { id: "all", label: "全部" },
    { id: "feature", label: "功能建築" },
    { id: "core", label: "核心幕僚" },
    { id: "mkt", label: "行銷部" },
    { id: "vid", label: "影音部" },
    { id: "bd", label: "市場開發" },
    { id: "adm", label: "行政部" },
  ];
  filters.innerHTML = items.map((it) => `<button type="button" class="pill${it.id === "all" ? " on" : ""}" data-filter="${it.id}">${it.label}</button>`).join("");
  filters.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.onclick = () => {
      graph.setFilter(btn.dataset.filter);
      filters.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("on", b === btn));
    };
  });
  document.getElementById("toggle-collab").onchange = (e) => graph.setShowCollab(e.target.checked);
  document.getElementById("toggle-pulses").onchange = (e) => graph.setShowPulses(e.target.checked);
  document.getElementById("zoom-in").onclick = () => graph.zoomBy(1.15);
  document.getElementById("zoom-out").onclick = () => graph.zoomBy(1 / 1.15);
  document.getElementById("reheat").onclick = () => graph.reheat();
  document.getElementById("reset-view").onclick = () => graph.resetView();

  const legend = document.getElementById("legend");
  const counts = { core: 0, mkt: 0, vid: 0, bd: 0, adm: 0 };
  for (const e of EMPLOYEES) counts[e.dept] += 1;
  legend.innerHTML = [
    ...["core", "mkt", "vid", "bd", "adm"].map((id) => `<span><i style="background:${DEPT_META[id].color}"></i>${DEPT_META[id].label}（${counts[id]}）</span>`),
    `<span><i class="sq" style="background:${DEPT_META.feature.color}"></i>功能建築（${FEATURES.length}）</span>`,
    `<span>實線：回報／建築連結　虛線：跨部門協作（${COLLAB_EDGES.length}）</span>`,
  ].join("");
}

async function refreshMe() {
  const { data } = await supabase.auth.getSession();
  const who = document.getElementById("who");
  document.getElementById("login").hidden = !!data.session;
  document.getElementById("logout").hidden = !data.session;
  if (!data.session) { me = { role: null }; who.textContent = "訪客（只看得到部門數字）"; return; }
  const { data: mine } = await supabase.rpc("town_me");
  me = mine ?? { role: null };
  who.textContent = `${data.session.user.email}｜${me.role === "owner" ? "老闆" : me.role === "staff" ? "員工" : "不在名單（請老闆把你加進 dashboard_allowlist）"}`
    + (me.role === "owner" ? `｜待決定 ${me.pending_decisions}、待審回覆 ${me.pending_replies}` : "");
}

document.getElementById("login").onclick = () => openPanel("login", me);
document.getElementById("logout").onclick = async () => { await supabase.auth.signOut(); closePanel(); refreshMe(); };
supabase.auth.onAuthStateChange(() => refreshMe());

mountToolbar();
loadStats().then((stats) => graph.setStats(stats));
refreshMe();
