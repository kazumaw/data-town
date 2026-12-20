// 2D 力導向網路圖：HiDPI canvas、拖曳、平移、縮放、部門篩選、協作虛線與派工脈衝。
import { COLLAB_EDGES, DEPT_META, DEPT_ORDER, EMPLOYEES, FEATURE_LINKS, FEATURES, STATS_DEPT_MAP, TOWERS, normalizeStats, statsDeptNameZh } from "./org.js";

const FONT = 'system-ui, "PingFang TC", "Noto Sans TC", sans-serif';

function radiusFor(node) {
  if (node.kind === "feature") return 16;
  if (node.kind === "tower") return node.key === "kb" ? 22 : 18;
  if (node.kind === "stats") return 14;
  if (node.tier === 0) return 24;
  if (node.tier === 1) return 18;
  return 11;
}

export function createTownGraph({ host, tip, onSelect, onHover }) {
  const canvas = document.createElement("canvas");
  canvas.id = "graph";
  canvas.setAttribute("aria-label", "數據小鎮力導向網路圖");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const state = {
    filter: "all",
    showCollab: true,
    showPulses: true,
    zoom: 1,
    panX: 0,
    panY: 0,
    hoverId: null,
    selectedId: null,
    draggingId: null,
    panning: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    width: 1,
    height: 1,
    dpr: 1,
    tick: 0,
    stats: { departments: [], total_cards: 0, tasks_7d: 0 },
  };

  let nodes = [];
  let nodeById = new Map();
  let raf = 0;

  function viewport() {
    return { w: host.clientWidth || innerWidth, h: host.clientHeight || innerHeight };
  }

  function resize() {
    const { w, h } = viewport();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = w;
    state.height = h;
    state.dpr = dpr;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function seedPosition(node, index, total) {
    const cx = state.width / 2;
    const cy = state.height / 2 + 12;
    const scale = Math.min(1, Math.max(0.55, state.width / 1100));
    const deptAngles = { executive: -Math.PI / 2, marketing: -0.2, video: 2.25, bizdev: 1.05, admin: -2.3, feature: Math.PI / 2, tower: -0.9, stats: 0.4 };
    if (node.kind === "employee" && node.tier === 0) return { x: cx, y: cy };
    if (node.kind === "feature") {
      const i = FEATURES.findIndex((f) => `feat_${f.key}` === node.id);
      const a = -Math.PI * 0.85 + (i / Math.max(FEATURES.length - 1, 1)) * Math.PI * 1.7;
      return { x: cx + Math.cos(a) * 150 * scale, y: cy + Math.sin(a) * 70 * scale - 90 * scale };
    }
    if (node.kind === "tower") {
      const i = TOWERS.findIndex((t) => `tower_${t.key}` === node.id);
      const a = Math.PI * 0.15 + (i / Math.max(TOWERS.length - 1, 1)) * Math.PI * 0.7;
      return { x: cx + Math.cos(a) * 210 * scale, y: cy + Math.sin(a) * 150 * scale + 40 * scale };
    }
    if (node.kind === "stats") {
      const mapped = node.dept && node.dept !== "stats" ? node.dept : null;
      const base = mapped ? (deptAngles[mapped] ?? 0.4) : 0.4;
      const a = base + 0.35 + index * 0.18;
      return { x: cx + Math.cos(a) * 300 * scale, y: cy + Math.sin(a) * 210 * scale };
    }
    const base = deptAngles[node.dept] ?? 0;
    if (node.tier === 1) return { x: cx + Math.cos(base) * 150 * scale, y: cy + Math.sin(base) * 120 * scale };
    const siblings = EMPLOYEES.filter((e) => e.dept === node.dept && e.tier === 2);
    const idx = Math.max(0, siblings.findIndex((e) => e.id === node.id));
    const spread = (idx - (siblings.length - 1) / 2) * 0.22;
    const dist = (node.dept === "executive" ? 120 : 250 + (idx % 3) * 18) * scale;
    return { x: cx + Math.cos(base + spread) * dist, y: cy + Math.sin(base + spread) * dist * 0.82 };
  }

  function rebuildNodes(keep = true) {
    const prev = keep ? nodeById : new Map();
    const next = [];
    EMPLOYEES.forEach((emp, i) => {
      const old = prev.get(emp.id);
      const pos = old ?? seedPosition({ ...emp, kind: "employee" }, i, EMPLOYEES.length);
      next.push({
        ...emp,
        kind: "employee",
        x: pos.x, y: pos.y, vx: old?.vx ?? 0, vy: old?.vy ?? 0,
        radius: radiusFor({ ...emp, kind: "employee" }),
      });
    });
    FEATURES.forEach((f, i) => {
      const id = `feat_${f.key}`;
      const old = prev.get(id);
      const pos = old ?? seedPosition({ id, kind: "feature" }, i, FEATURES.length);
      next.push({
        id, name: f.name, dept: "feature", kind: "feature", key: f.key, need: f.need, color: f.color,
        x: pos.x, y: pos.y, vx: old?.vx ?? 0, vy: old?.vy ?? 0, radius: radiusFor({ kind: "feature", key: f.key }),
      });
    });
    TOWERS.forEach((t, i) => {
      const id = `tower_${t.key}`;
      const old = prev.get(id);
      const pos = old ?? seedPosition({ id, kind: "tower", key: t.key }, i, TOWERS.length);
      next.push({
        id, name: t.name, dept: t.key, kind: "tower", key: t.key, need: t.need, color: t.color,
        x: pos.x, y: pos.y, vx: old?.vx ?? 0, vy: old?.vy ?? 0, radius: radiusFor({ kind: "tower", key: t.key }),
      });
    });
    (state.stats.departments ?? []).forEach((d, i) => {
      const mapped = STATS_DEPT_MAP[d.code] || STATS_DEPT_MAP[statsDeptNameZh(d)];
      if (mapped && mapped !== "stats") return;
      const id = `stats_${d.code}`;
      const old = prev.get(id);
      const name = statsDeptNameZh(d);
      const pos = old ?? seedPosition({ id, kind: "stats", dept: mapped || "stats" }, i, 4);
      next.push({
        id, name, dept: mapped || "stats", kind: "stats", code: d.code,
        cards: Number(d.cards) || 0, busy_7d: Number(d.busy_7d) || 0,
        x: pos.x, y: pos.y, vx: old?.vx ?? 0, vy: old?.vy ?? 0, radius: radiusFor({ kind: "stats" }),
      });
    });
    nodes = next;
    nodeById = new Map(nodes.map((n) => [n.id, n]));
    applyStatsToNodes();
  }

  function statsForDept(deptId) {
    const rows = (state.stats.departments ?? []).filter((d) => (STATS_DEPT_MAP[d.code] || STATS_DEPT_MAP[statsDeptNameZh(d)]) === deptId);
    if (!rows.length) return null;
    return {
      cards: rows.reduce((s, d) => s + (d.cards || 0), 0),
      busy_7d: rows.reduce((s, d) => s + (d.busy_7d || 0), 0),
      rows,
    };
  }

  function applyStatsToNodes() {
    for (const n of nodes) {
      n.busy = 0;
      n.statsLabel = "";
      if (n.kind === "stats") {
        n.cards = Number(n.cards) || 0;
        n.busy = Number(n.busy_7d) || 0;
        n.statsLabel = `${n.name}｜${n.cards} 張卡｜7 天內 ${n.busy} 次更新`;
      } else {
        n.cards = 0;
      }
    }
    for (const deptId of [...DEPT_ORDER, "social-tower", "sop", "kb"]) {
      const agg = statsForDept(deptId);
      if (!agg) continue;
      const targets = nodes.filter((n) => (
        (n.kind === "employee" && n.dept === deptId && (n.tier === 0 || n.tier === 1))
        || (n.kind === "tower" && n.key === deptId)
      ));
      for (const n of targets) {
        n.cards = agg.cards;
        n.busy = agg.busy_7d;
        n.statsLabel = `${DEPT_META[deptId]?.label || n.name}｜${agg.cards} 張卡｜7 天內 ${agg.busy_7d} 次更新`;
      }
    }
  }

  function reportingEdges() {
    const edges = [];
    for (const n of nodes) {
      if (n.parent) {
        const p = nodeById.get(n.parent);
        if (p) edges.push({ source: p, target: n, kind: "report" });
      }
    }
    for (const link of FEATURE_LINKS) {
      const a = nodeById.get(link.from);
      const b = nodeById.get(link.to);
      if (a && b) edges.push({ source: a, target: b, kind: "feature", label: link.label });
    }
    for (const n of nodes) {
      if (n.kind === "stats") {
        const gm = nodeById.get("gm");
        if (gm) edges.push({ source: gm, target: n, kind: "stats" });
      }
    }
    return edges;
  }

  function isVisible(n) {
    if (state.filter === "all") return true;
    if (state.filter === "feature") return n.kind === "feature" || n.kind === "tower" || n.id === "gm";
    if (state.filter === "tower") return n.kind === "tower" || n.id === "gm";
    if (n.id === "gm") return true;
    if (n.kind === "feature") return false;
    if (n.kind === "tower") return n.key === state.filter;
    if (n.kind === "stats") {
      const mapped = STATS_DEPT_MAP[n.code] || STATS_DEPT_MAP[statsDeptNameZh(n)];
      return !mapped || mapped === state.filter;
    }
    return n.dept === state.filter;
  }

  function neighborsOf(id) {
    const set = new Set([id]);
    for (const e of reportingEdges()) {
      if (e.source.id === id) set.add(e.target.id);
      if (e.target.id === id) set.add(e.source.id);
    }
    if (state.showCollab) {
      for (const c of COLLAB_EDGES) {
        if (c.from === id) set.add(c.to);
        if (c.to === id) set.add(c.from);
      }
    }
    return set;
  }

  function toWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cx = state.width / 2;
    const cy = state.height / 2;
    return {
      x: (sx - cx - state.panX) / state.zoom + cx,
      y: (sy - cy - state.panY) / state.zoom + cy,
    };
  }

  function findNodeAt(x, y) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (!isVisible(n)) continue;
      const dx = x - n.x;
      const dy = y - n.y;
      const hit = n.radius + 8;
      if (dx * dx + dy * dy <= hit * hit) return n;
    }
    return null;
  }

  function stepPhysics() {
    const cx = state.width / 2;
    const cy = state.height / 2 + 10;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy + 36;
        const dist = Math.sqrt(distSq);
        const same = a.dept === b.dept;
          const force = (same ? 2800 : 4300) / distSq;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        a.vx -= fx; a.vy -= fy; b.vx += fx; b.vy += fy;
      }
    }
    for (const e of reportingEdges()) {
      const dx = e.target.x - e.source.x;
      const dy = e.target.y - e.source.y;
      const dist = Math.hypot(dx, dy) || 1;
      const target = e.kind === "feature" ? 168 : e.source.tier === 0 && e.target.tier === 1 ? 150 : e.target.dept === "marketing" ? 112 : 98;
      const k = e.kind === "feature" ? 0.018 : 0.03;
      const stretch = (dist - target) * k;
      const fx = (dx / dist) * stretch;
      const fy = (dy / dist) * stretch;
      e.source.vx += fx; e.source.vy += fy; e.target.vx -= fx; e.target.vy -= fy;
    }
    if (state.showCollab) {
      for (const c of COLLAB_EDGES) {
        const a = nodeById.get(c.from);
        const b = nodeById.get(c.to);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const stretch = (dist - 170) * 0.004;
        const fx = (dx / dist) * stretch;
        const fy = (dy / dist) * stretch;
        a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
      }
    }
    const compact = state.width < 720;
    const padX = compact ? 28 : 56;
    const padTop = 108;
    const padBottom = compact ? 250 : 168;
    for (const n of nodes) {
      if (state.draggingId === n.id) { n.vx = 0; n.vy = 0; continue; }
      const pull = n.tier === 0 ? 0.02 : n.kind === "feature" || n.kind === "tower" ? 0.01 : 0.006;
      n.vx += (cx - n.x) * pull;
      n.vy += (cy - n.y) * pull;
      n.vx *= 0.84;
      n.vy *= 0.84;
      n.x += n.vx;
      n.y += n.vy;
      n.x = Math.min(state.width - padX, Math.max(padX, n.x));
      n.y = Math.min(state.height - padBottom, Math.max(padTop, n.y));
    }
  }

  function draw() {
    const dpr = state.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0f1420";
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.fillStyle = "rgba(148,163,184,0.12)";
    for (let gx = 28; gx < state.width; gx += 36) {
      for (let gy = 28; gy < state.height; gy += 36) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const cx = state.width / 2;
    const cy = state.height / 2;
    ctx.save();
    ctx.translate(cx + state.panX, cy + state.panY);
    ctx.scale(state.zoom, state.zoom);
    ctx.translate(-cx, -cy);

    const activeId = state.hoverId || state.selectedId;
    const neighborSet = activeId ? neighborsOf(activeId) : null;
    const edges = reportingEdges();

    for (const e of edges) {
      const vis = isVisible(e.source) && isVisible(e.target);
      const hi = activeId && (e.source.id === activeId || e.target.id === activeId);
      ctx.beginPath();
      ctx.moveTo(e.source.x, e.source.y);
      ctx.lineTo(e.target.x, e.target.y);
      ctx.strokeStyle = !vis ? "rgba(148,163,184,0.06)" : hi ? (DEPT_META[e.target.dept]?.color || "#93c5fd") : "rgba(148,163,184,0.32)";
      ctx.lineWidth = hi ? 2.2 : 1.25;
      ctx.stroke();
    }

    if (state.showCollab) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      for (const c of COLLAB_EDGES) {
        const a = nodeById.get(c.from);
        const b = nodeById.get(c.to);
        if (!a || !b) continue;
        const vis = isVisible(a) && isVisible(b);
        const hi = activeId && (a.id === activeId || b.id === activeId);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = !vis ? "rgba(251,191,36,0.05)" : hi ? "rgba(251,191,36,0.9)" : "rgba(251,191,36,0.32)";
        ctx.lineWidth = hi ? 2 : 1.15;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (state.showPulses) {
      COLLAB_EDGES.forEach((c, i) => {
        const a = nodeById.get(c.from);
        const b = nodeById.get(c.to);
        if (!a || !b || !isVisible(a) || !isVisible(b)) return;
        const t = (state.tick * 0.008 + i * 0.19) % 1;
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 3.1, 0, Math.PI * 2);
        ctx.fillStyle = "#FBBF24";
        ctx.fill();
      });
      edges.forEach((e, i) => {
        if (i % 3 !== 0 || !isVisible(e.source) || !isVisible(e.target)) return;
        const t = (state.tick * 0.006 + i * 0.13) % 1;
        ctx.beginPath();
        ctx.arc(e.source.x + (e.target.x - e.source.x) * t, e.source.y + (e.target.y - e.source.y) * t, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = DEPT_META[e.target.dept]?.color || "#93c5fd";
        ctx.fill();
      });
    }

    for (const n of nodes) {
      const vis = isVisible(n);
      const inFocus = !neighborSet || neighborSet.has(n.id);
      const selected = n.id === state.selectedId;
      const hovered = n.id === state.hoverId;
      const color = n.kind === "feature" || n.kind === "tower" ? n.color : DEPT_META[n.dept]?.color || "#94a3b8";
      ctx.save();
      ctx.globalAlpha = !vis ? 0.12 : inFocus ? 1 : 0.28;

      if (n.busy > 0 || n.cards > 0) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius + 6 + Math.min(n.busy, 12) * 0.4, 0, Math.PI * 2);
        ctx.strokeStyle = n.busy > 0 ? "rgba(95,211,154,0.85)" : "rgba(108,195,255,0.55)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (selected || hovered) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius + 7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fill();
      }
      ctx.beginPath();
      if (n.kind === "feature" || n.kind === "tower") {
        const s = n.radius;
        ctx.roundRect(n.x - s, n.y - s, s * 2, s * 2, 6);
      } else {
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      }
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = selected ? 3 : 1.6;
      ctx.strokeStyle = selected ? "#fff" : "#0f1420";
      ctx.stroke();

      if ((n.cards > 0 || n.busy > 0) && vis) {
        const badge = String(n.cards);
        ctx.font = `700 10px ${FONT}`;
        const tw = ctx.measureText(badge).width;
        const bx = n.x + n.radius - 2;
        const by = n.y - n.radius - 2;
        ctx.fillStyle = "#0f1420";
        ctx.beginPath();
        ctx.roundRect(bx - 4, by - 8, tw + 8, 14, 7);
        ctx.fill();
        ctx.fillStyle = "#e8ecf4";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badge, bx + tw / 2, by - 1);
      }

      const compactView = state.width < 720;
      const showLabel = vis && (
        compactView
          ? (n.tier <= 1 || n.kind !== "employee" || hovered || selected)
          : (n.tier <= 1 || n.kind !== "employee" || inFocus || state.zoom >= 1.1 || state.filter !== "all")
      );
      if (showLabel) {
        ctx.font = n.tier === 0 || n.kind === "feature" || n.kind === "tower" ? `600 12px ${FONT}` : `500 11px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#e8ecf4";
        const label = n.kind === "feature" ? n.name.split("｜")[0] : (n.name || "");
        ctx.fillText(label, n.x, n.y + n.radius + 5);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function loop() {
    state.tick += 1;
    stepPhysics();
    draw();
    raf = requestAnimationFrame(loop);
  }

  function tooltipFor(n) {
    if (!n) return "";
    if (n.kind === "feature" || n.kind === "tower") return n.statsLabel || n.name;
    if (n.kind === "stats" || n.statsLabel) return n.statsLabel || `${n.name}｜${n.cards || 0} 張卡｜7 天內 ${n.busy || 0} 次更新`;
    const dept = DEPT_META[n.dept]?.label ?? "";
    return `${n.name}｜${dept}`;
  }

  function pointerDown(ev) {
    canvas.setPointerCapture(ev.pointerId);
    const p = toWorld(ev.clientX, ev.clientY);
    const hit = findNodeAt(p.x, p.y);
    state.moved = false;
    state.lastX = ev.clientX;
    state.lastY = ev.clientY;
    if (hit) {
      state.draggingId = hit.id;
      state.selectedId = hit.id;
      canvas.style.cursor = "grabbing";
    } else {
      state.panning = true;
      canvas.style.cursor = "grabbing";
    }
  }

  function pointerMove(ev) {
    const p = toWorld(ev.clientX, ev.clientY);
    if (state.draggingId) {
      const n = nodeById.get(state.draggingId);
      if (n) {
        n.x = p.x; n.y = p.y; n.vx = 0; n.vy = 0;
      }
      if (Math.hypot(ev.clientX - state.lastX, ev.clientY - state.lastY) > 3) state.moved = true;
      return;
    }
    if (state.panning) {
      state.panX += ev.clientX - state.lastX;
      state.panY += ev.clientY - state.lastY;
      state.lastX = ev.clientX;
      state.lastY = ev.clientY;
      state.moved = true;
      return;
    }
    const hit = findNodeAt(p.x, p.y);
    state.hoverId = hit?.id ?? null;
    canvas.style.cursor = hit ? "grab" : "default";
    if (hit) {
      tip.style.display = "block";
      tip.textContent = tooltipFor(hit);
      tip.style.left = `${ev.clientX + 12}px`;
      tip.style.top = `${ev.clientY + 12}px`;
    } else {
      tip.style.display = "none";
    }
    onHover?.(hit);
  }

  function pointerUp(ev) {
    const dragged = state.draggingId ? nodeById.get(state.draggingId) : null;
    const wasMoved = state.moved;
    state.draggingId = null;
    state.panning = false;
    canvas.style.cursor = "default";
    if (canvas.hasPointerCapture?.(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId);
    if (!wasMoved) {
      const p = toWorld(ev.clientX, ev.clientY);
      const hit = dragged || findNodeAt(p.x, p.y);
      onSelect?.(hit || null);
    }
  }

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointerleave", () => { tip.style.display = "none"; state.hoverId = null; });
  canvas.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const next = Math.min(2.2, Math.max(0.45, state.zoom * (ev.deltaY > 0 ? 0.92 : 1.08)));
    state.zoom = next;
  }, { passive: false });

  resize();
  rebuildNodes(false);
  addEventListener("resize", () => { resize(); });
  raf = requestAnimationFrame(loop);

  return {
    setStats(stats) {
      state.stats = normalizeStats(stats);
      rebuildNodes(true);
    },
    reloadOrg() { rebuildNodes(false); },
    setFilter(filter) { state.filter = filter; },
    setShowCollab(v) { state.showCollab = v; },
    setShowPulses(v) { state.showPulses = v; },
    zoomBy(factor) { state.zoom = Math.min(2.2, Math.max(0.45, state.zoom * factor)); },
    reheat() {
      for (const n of nodes) {
        n.vx += (Math.random() - 0.5) * 16;
        n.vy += (Math.random() - 0.5) * 16;
      }
    },
    resetView() {
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      rebuildNodes(false);
    },
    getNode(id) { return nodeById.get(id); },
    statsForDept,
    destroy() { cancelAnimationFrame(raf); canvas.remove(); },
  };
}
