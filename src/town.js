// 力導向網路圖小鎮：36 位 AI 員工、5 個部門、3 座資料塔、6 棟功能建築。
// 沒登入只看得到部門數字與後備組織；點私人資料要先登入（owner／staff 權限不同）。
import { supabase } from "./supabase.js";
import { openPanel, closePanel } from "./panels.js";
import { createTownGraph } from "./graph.js";
import {
  COLLAB_EDGES, DEPT_META, DEPT_ORDER, EMPLOYEES, FEATURES, HUB_ORDER, TOWERS,
  collabsOf, deptMeta, employeeById, hydrateOrgFromSupabase, normalizeStats, reportsOf, resetOrgFallback, statsDeptNameZh,
} from "./org.js";

const host = document.getElementById("town");
const tip = document.getElementById("tip");
let me = { role: null };
let latestStats = { departments: [], total_cards: 0, tasks_7d: 0 };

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

function hubPayload(code, graph) {
  const meta = deptMeta(code);
  const agg = graph.statsForDept(code);
  const statsLabel = agg
    ? `${meta.label}｜${agg.cards} 張卡｜7 天內 ${agg.busy_7d} 次更新`
    : `${meta.label}｜尚無知識庫部門數字`;
  return { code, label: meta.label, statsLabel, cards: agg?.cards || 0, busy_7d: agg?.busy_7d || 0 };
}

function deptPayloadFromNode(node, graph) {
  if (node.kind === "stats") {
    return { kind: "dept", code: node.code, label: node.statsLabel || `${statsDeptNameZh(node)}｜${node.cards || 0} 張卡｜7 天內 ${node.busy || 0} 次更新` };
  }
  return { kind: "dept", ...hubPayload(node.dept, graph) };
}

function employeeInfo(node) {
  const emp = employeeById(node.id);
  if (!emp) return { name: node.name || node.id, deptLabel: "", group: "", manager: "", reports: [], role: "", collabs: [] };
  const manager = emp.parent ? employeeById(emp.parent)?.name : "";
  return {
    name: emp.name,
    deptLabel: deptMeta(emp.dept).label,
    group: emp.group,
    manager,
    reports: reportsOf(emp.id).map((r) => r.name),
    role: emp.role,
    collabs: collabsOf(emp.id),
  };
}

function openHub(code, graph) {
  const payload = hubPayload(code, graph);
  if (code === "marketing") return openPanel("marketing", me, payload);
  if (code === "social-tower") return openPanel("socialTower", me, payload);
  if (code === "sop") return openPanel("sop", me, payload);
  if (code === "kb") return openPanel("kb", me, payload);
  return openPanel("department", me, payload);
}

function handleSelect(node, graph) {
  if (!node) return closePanel();
  if (node.kind === "stats") {
    openPanel("dept", me, deptPayloadFromNode(node, graph));
    return;
  }
  if (node.kind === "tower") {
    openHub(node.key, graph);
    return;
  }
  if (node.kind === "employee" && (node.tier === 0 || node.tier === 1)) {
    openHub(node.dept, graph);
    return;
  }
  if (node.kind === "employee") {
    openPanel("employee", me, employeeInfo(node));
    return;
  }
  if (node.kind === "feature") {
    const feature = featurePayload(node);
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

function mountHub() {
  const hub = document.getElementById("hub");
  if (!hub) return;
  hub.innerHTML = HUB_ORDER.map((code) => {
    const meta = deptMeta(code);
    return `<button type="button" class="hub-btn" data-hub="${code}" style="--hub:${meta.color}">${meta.short || meta.label}</button>`;
  }).join("");
  hub.querySelectorAll("[data-hub]").forEach((btn) => {
    btn.onclick = () => openHub(btn.dataset.hub, graph);
  });
}

function mountToolbar() {
  const filters = document.getElementById("dept-filters");
  const items = [
    { id: "all", label: "全部" },
    { id: "feature", label: "功能建築" },
    { id: "executive", label: "總經理室" },
    { id: "marketing", label: "行銷部" },
    { id: "video", label: "影音部" },
    { id: "bizdev", label: "市場開發" },
    { id: "admin", label: "行政部" },
    { id: "social-tower", label: "社群資料塔" },
    { id: "sop", label: "SOP" },
    { id: "kb", label: "知識庫" },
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
  refreshLegend();
}

function refreshLegend() {
  const legend = document.getElementById("legend");
  const counts = Object.fromEntries(DEPT_ORDER.map((id) => [id, 0]));
  for (const e of EMPLOYEES) if (counts[e.dept] != null) counts[e.dept] += 1;
  legend.innerHTML = [
    ...DEPT_ORDER.map((id) => `<span><i style="background:${DEPT_META[id].color}"></i>${DEPT_META[id].label}（${counts[id]}）</span>`),
    `<span><i class="sq" style="background:${DEPT_META["social-tower"].color}"></i>資料塔（${TOWERS.length}）</span>`,
    `<span><i class="sq" style="background:${DEPT_META.feature.color}"></i>功能建築（${FEATURES.length}）</span>`,
    `<span>員工 ${EMPLOYEES.length} 位　實線：回報／建築連結　虛線：跨部門協作（${COLLAB_EDGES.length}）</span>`,
    latestStats.total_cards ? `<span>知識庫卡片 ${latestStats.total_cards}｜7 天任務 ${latestStats.tasks_7d}</span>` : "",
  ].join("");
}

async function refreshMe() {
  const { data } = await supabase.auth.getSession();
  const who = document.getElementById("who");
  document.getElementById("login").hidden = !!data.session;
  document.getElementById("logout").hidden = !data.session;
  if (!data.session) {
    me = { role: null };
    resetOrgFallback();
    graph.reloadOrg();
    mountHub();
    refreshLegend();
    who.textContent = "訪客（看得到小鎮總覽與部門數字；私人資料請先登入）";
    return;
  }
  const { data: mine } = await supabase.rpc("town_me");
  me = mine ?? { role: null };
  who.textContent = `${data.session.user.email}｜${me.role === "owner" ? "老闆" : me.role === "staff" ? "員工" : "不在名單（請老闆把你加進 dashboard_allowlist）"}`
    + (me.role === "owner" ? `｜待決定 ${me.pending_decisions}、待審回覆 ${me.pending_replies}` : "");
  if (me.role === "owner" || me.role === "staff") {
    const hydrated = await hydrateOrgFromSupabase(supabase);
    if (hydrated) {
      graph.reloadOrg();
      mountHub();
      refreshLegend();
    }
  }
}

document.getElementById("login").onclick = () => openPanel("login", me);
document.getElementById("logout").onclick = async () => { await supabase.auth.signOut(); closePanel(); refreshMe(); };
supabase.auth.onAuthStateChange(() => refreshMe());

mountHub();
mountToolbar();
loadStats().then((stats) => {
  latestStats = stats;
  graph.setStats(stats);
  refreshLegend();
});
refreshMe();
