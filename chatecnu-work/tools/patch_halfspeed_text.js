const fs = require("fs");

// ---------- 1) 空闲半速 ----------
let st = fs.readFileSync("src/stats.js", "utf8");
const b0 = st;
st = st.replace(
`        const idleMin = _T.idleSpeed || 6;
        const actMin = _T.actionSpeed || 360;
        return Math.max(1, actMin / idleMin);`,
`        const idleMin = _T.idleSpeed || 6;
        const actMin = _T.actionSpeed || 360;
        // ★ 空闲半速：学习流速的一半（360 → 180 分钟/秒 = 3 游戏小时/现实秒）
        return Math.max(1, (actMin / 2) / idleMin);`);
console.log(st === b0 ? "MISS idle_boost" : "ok idle_boost");

// ---------- 2) 拒绝学习的台词：refuse1 / refuse2 按情绪分档 ----------
const oldRefuse = `                    if (U.text && D.TEXT && Array.isArray(D.TEXT.refuse) && D.TEXT.refuse.length) {
                        const s = D.TEXT.refuse[Math.floor(Math.random() * D.TEXT.refuse.length)];`;
const newRefuse = `                    const group = (get("mood") > -50) ? D.TEXT.refuse1 : D.TEXT.refuse2;
                    if (U.text && Array.isArray(group) && group.length) {
                        const s = group[Math.floor(Math.random() * group.length)];`;
const n = st.split(oldRefuse).length - 1;
st = st.split(oldRefuse).join(newRefuse);
console.log("ok refuse x" + n);

fs.writeFileSync("src/stats.js", st, "utf8");

// ---------- 3) 删除永不调用的 TEXT 分组 ----------
const p = "src/data.js";
let d = fs.readFileSync(p, "utf8");
const drop = ["buy", "buff", "study_start", "study_stop"];
for (const key of drop) {
    // 匹配 “        key: [ ... ],” 整块（含前面紧邻的注释行）
    const re = new RegExp("(?:^[ \\t]*//[^\\n]*\\n)*^ {8}" + key + ": \\[\\n[\\s\\S]*?^ {8}\\],\\n", "m");
    const before = d.length;
    d = d.replace(re, "");
    console.log(key, d.length < before ? "removed" : "MISS");
}
fs.writeFileSync(p, d, "utf8");
