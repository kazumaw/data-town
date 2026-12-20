import { defineConfig } from "vite";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

async function localStats(_req, res) {
  try {
    const live = await fetch("https://data-town-ten.vercel.app/api/stats");
    const payload = await live.json();
    const mod = await import(pathToFileURL(resolve(__dirname, "api/stats.js")).href);
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({
      total_cards: Number(payload.total_cards) || 0,
      tasks_7d: Number(payload.tasks_7d) || 0,
      departments: mod.normalizeStatsDepartments(payload.departments),
    }));
  } catch {
    res.statusCode = 502;
    res.end(JSON.stringify({ error: "小鎮看板暫時讀不到數字" }));
  }
}

// 兩個頁面：小鎮（index.html）和中央知識庫大樓（kb-admin.html）
export default defineConfig({
  envPrefix: "VITE_",
  build: { rollupOptions: { input: { town: resolve(__dirname, "index.html"), kbAdmin: resolve(__dirname, "kb-admin.html") } } },
  plugins: [{
    name: "local-stats-preview",
    configureServer(server) { server.middlewares.use("/api/stats", localStats); },
    configurePreviewServer(server) { server.middlewares.use("/api/stats", localStats); },
  }],
});

