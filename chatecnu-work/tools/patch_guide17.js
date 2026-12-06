const fs = require("fs");
const p = "misc/修改指南.md";
let s = fs.readFileSync(p, "utf8");
if (s.indexOf("空闲结算按学习流速") < 0) {
    s += [
        "",
        "",
        "## 17. 空闲结算按学习流速（V0.18-dev18）",
        "",
        "- `src/stats.js` 的 `idle_boost()`：空闲时返回 `TIMING.actionSpeed / TIMING.idleSpeed`（默认 360/6 = 60），学习/睡觉/冥想时返回 1。",
        "- `tick()` 里 `const hres = hours * idle_boost();`，六个资源和智力经验都用 `hres` 结算 → 空闲每现实秒的变化 = 每游戏小时的变化 × 6。",
        "- 时间推进仍然是 0.1 小时/秒（顶栏显示「6 分钟/秒」），只是资源按 6 小时/秒折算。",
        "- 想改“空闲有多费” → 改 `TIMING.actionSpeed`（同时影响学习流速），或给 `idle_boost()` 直接返回常数。",
        "- dev 面板第三行「每现实秒」已按这个倍率换算（`hRate`）。",
        "",
    ].join("\n");
    fs.writeFileSync(p, s, "utf8");
    console.log("guide updated");
} else {
    console.log("already");
}
