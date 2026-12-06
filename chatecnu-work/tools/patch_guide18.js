const fs = require("fs");
// 指南：把空闲倍率从 ×6 更正为 ×3（半速）
const p = "misc/修改指南.md";
let s = fs.readFileSync(p, "utf8");
s = s.replace("空闲时返回 `TIMING.actionSpeed / TIMING.idleSpeed`（默认 360/6 = 60）",
              "空闲时返回 `(TIMING.actionSpeed / 2) / TIMING.idleSpeed`（默认 180/6 = 30，即半速）");
s = s.replace("**空闲每现实秒的变化 = 每游戏小时的变化 × 6**",
              "**空闲每现实秒的变化 = 每游戏小时的变化 × 3**（学习流速的一半）");
s = s.replace("- 时间推进仍然是 0.1 小时/秒（顶栏显示「6 分钟/秒」），只是资源按 6 小时/秒折算。",
              "- 时间推进仍然是 0.1 小时/秒（顶栏显示「6 分钟/秒」），只是资源按 3 游戏小时/秒折算。");
fs.writeFileSync(p, s, "utf8");

// 版本号 dev18 → dev19
let h = fs.readFileSync("index.html", "utf8");
const n = (h.match(/0\.18-dev18/g) || []).length;
h = h.split("0.18-dev18").join("0.18-dev19");
fs.writeFileSync("index.html", h, "utf8");
console.log("guide ok, bumped", n);
