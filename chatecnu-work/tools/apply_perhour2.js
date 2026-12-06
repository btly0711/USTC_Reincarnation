// stats.js：改成按游戏小时结算 + 0.3s 刷新节流
const fs = require("fs");
const F = "D:/U_dsh/work/game/USTC_Reincarnation/src/stats.js";
let s = fs.readFileSync(F, "utf8");
function rep(from, to, expect) {
    if (expect === undefined) expect = 1;
    const n = s.split(from).length - 1;
    if (n !== expect) { console.error("!! 命中 " + n + " 次（期望 " + expect + "）：" + from.slice(0, 50)); process.exit(1); }
    s = s.split(from).join(to);
}
rep("        const dt = seconds_of(hours);\n        if (!dt) return 0;",
    "        const dt = hours;                       // 每游戏小时 → 直接乘小时数\n        if (!dt) return 0;", 7);
rep("if (smode === \"regen\") rate = 0.5;          // 唯我独尊：每秒回 0.5",
    "if (smode === \"regen\") rate = 0.083;        // 唯我独尊：每游戏小时回 0.083");
rep("            rate = TU.health_idle + (food_def().health || 0);",
    "            // 没有下降因素时才回一点点；伙食只给正的健康加成，永远不会让空闲掉健康\n            rate = Math.max(0, TU.health_idle + Math.max(0, food_def().health || 0));");
rep("            add(\"energy\", -0.55 * seconds, true);\n            add(\"stress\", -1.10 * seconds, true);          // ★ 冥想降压力更快\n            add(\"health\", TU.health_sleep * seconds, true);",
    "            add(\"energy\", -0.092 * hours, true);\n            add(\"stress\", -0.25 * hours, true);            // ★ 冥想降压力更快\n            add(\"health\", TU.health_sleep * hours, true);");
rep("        const p = player();\n        if (!p.rest || !p.rest.active) return;\n        if (kind === \"meditate\") {",
    "        const p = player();\n        if (!p.rest || !p.rest.active) return;\n        // 入参是现实秒 → 换成游戏小时（资源速率统一按“每游戏小时”算）\n        const spd = (p.time && p.time.spd) || 0;\n        const hours = seconds * (spd > 0 ? spd : 60) / 60;\n        if (kind === \"meditate\") {");
rep("            add(\"energy\", 2.0 * seconds * health_energy_k() * (dorm_def().rest || 1) * upgrade_mul(\"rest\"), true);\n            add(\"stress\", -0.10 * seconds, true);\n            add(\"sanity\", 0.02 * seconds, true);\n            add(\"health\", TU.health_sleep * seconds, true);",
    "            add(\"energy\", 1.30 * hours * health_energy_k() * (dorm_def().rest || 1) * upgrade_mul(\"rest\"), true);\n            add(\"stress\", -0.017 * hours, true);\n            add(\"sanity\", 0.0033 * hours, true);\n            add(\"health\", TU.health_sleep * hours, true);");
rep("    function render() {\n        if (!built) return;",
    "    let last_render_ms = 0;\n    function render(force) {\n        if (!built) return;\n        // ★ 资源栏与状态栏每 0.3 秒才刷新一次（force=true 立刻刷新）\n        const now = (typeof performance !== \"undefined\" && performance.now) ? performance.now() : Date.now();\n        if (!force && now - last_render_ms < 300) return;\n        last_render_ms = now;");
fs.writeFileSync(F, s, "utf8");
console.log("ok stats.js");
