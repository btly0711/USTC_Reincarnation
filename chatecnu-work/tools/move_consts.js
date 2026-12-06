// 把散落各处的可调常量搬进 src/data.js 的 RULES / TIMING / LAYOUT / LIMITS，
// 原文件里的定义改成 `const NAME = _R.key;` 之类的引用。
// 用法：node move_consts.js [--apply]
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const APPLY = process.argv.includes("--apply");

// [原名, 文件, 组, 新键名]
const PLAN = [
  ["BASE_EXP_PER_HOUR", "src/display.js", "rules", "expPerHour"],
  ["BASE_EXP_REQ", "src/display.js", "rules", "expBase"],
  ["EXP_GROWTH", "src/display.js", "rules", "expGrowth"],
  ["YEAR_EXP_MULT", "src/display.js", "rules", "yearExp"],
  ["YEAR_KQ_MULT", "src/display.js", "rules", "yearKq"],
  ["KQ_SECTIONS", "src/display.js", "rules", "kqSections"],
  ["EFFECT_BASE", "src/display.js", "rules", "effectBase"],
  ["EFFECT_TIER", "src/display.js", "rules", "effectTier"],
  ["UNLOCK_LV", "src/display.js", "rules", "unlockLv"],
  ["UNLOCK_LV_Y2", "src/display.js", "rules", "unlockLvY2"],
  ["KQ_RATE_BASE", "src/display.js", "rules", "kqRateBase"],
  ["KQ_LV_BONUS", "src/display.js", "rules", "kqLvBonus"],
  ["HPD", "src/display.js", "rules", "hoursPerDay"],
  ["UNLOCK_DORM_START", "src/display.js", "rules", "unlockDormStart"],
  ["UNLOCK_DAYS", "src/display.js", "rules", "unlockDays"],
  ["DORM_TIERS", "src/display.js", "rules", "dormTiers"],
  ["FOOD_TIERS", "src/display.js", "rules", "foodTiers"],
  ["ITEM_TIERS", "src/display.js", "rules", "itemTiers"],
  ["ITEM_REVEAL_RATIO", "src/display.js", "rules", "itemRevealRatio"],
  ["SECOND_EFF", "src/display.js", "rules", "secondEff"],
  ["GRADE_TABLE", "src/display.js", "rules", "gradeTable"],
  ["WITHDRAW_FAIL_LIMIT", "src/display.js", "rules", "withdrawFailLimit"],
  ["RUN_MULT_ON_END", "src/display.js", "rules", "runMultOnEnd"],
  ["GRAD_YEAR", "src/display.js", "rules", "gradYear"],
  ["GRAD_MONTH", "src/display.js", "rules", "gradMonth"],
  ["GRAD_DAY", "src/display.js", "rules", "gradDay"],
  ["GRAD_GPA_CEIL", "src/display.js", "rules", "gradGpaCeil"],
  ["EXAM_MONTH", "src/display.js", "rules", "examMonth"],
  ["EXAM_DAY", "src/display.js", "rules", "examDay"],
  ["TICK_HOURS", "src/stats.js", "timing", "tickHours"],
  ["COMA_ENERGY", "src/stats.js", "timing", "comaEnergy"],
  ["SHAKE_MS", "src/stats.js", "timing", "shakeMs"],
  ["STATUS_BORN_MS", "src/stats.js", "timing", "statusBornMs"],
  ["LIMITS", "src/stats.js", "limits", "limits"],
  ["CARD_SIZE", "src/courseview.js", "layout", "cardSize"],
  ["GAP_X", "src/courseview.js", "layout", "gapX"],
  ["GAP_Y", "src/courseview.js", "layout", "gapY"],
  ["PAD", "src/courseview.js", "layout", "pad"],
];

const REF = { rules: "_R", timing: "_T", layout: "_LY", limits: "_LIM" };
const CLOSURE = {
  rules: "const _R = (window.USTC_DATA && USTC_DATA.RULES) || {}; // ★ 数值都在 data.js 的 RULES 里",
  timing: "const _T = (window.USTC_DATA && USTC_DATA.TIMING) || {}; // ★ 节奏都在 data.js 的 TIMING 里",
  layout: "const _LY = (window.USTC_DATA && USTC_DATA.LAYOUT) || {}; // ★ 尺寸都在 data.js 的 LAYOUT 里",
  limits: "const _LIM = (window.USTC_DATA && USTC_DATA.LIMITS) || {}; // ★ 资源上下限在 data.js 的 LIMITS 里",
};

const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").split(/\r?\n/);

function findStmt(lines, name) {
  const re = new RegExp("^\\s*const\\s+" + name + "\\s*=");
  for (let i = 0; i < lines.length; i++) {
    if (!re.test(lines[i])) continue;
    let depth = 0, end = i;
    for (let k = i; k < lines.length; k++) {
      const line = k === i ? lines[i].slice(lines[i].indexOf("=") + 1) : lines[k];
      for (const ch of line) {
        if ("([{".includes(ch)) depth++;
        else if (")]}".includes(ch)) depth--;
      }
      if (depth <= 0 && /;\s*(\/\/.*)?$/.test(line)) { end = k; break; }
    }
    const stmt = lines.slice(i, end + 1).join("\n");
    const body = stmt.slice(stmt.indexOf("=") + 1).replace(/;\s*(\/\/.*)?$/, "").trim();
    return { start: i, end, body, stmt };
  }
  return null;
}

// 统一缩进写入
function indentBody(body, pad) {
  return body
    .split("\n")
    .map((l, idx) => (idx === 0 ? l : l.replace(/^\s{0,12}/, "")))
    .join("\n" + pad)
    .replace(/^\{\s*\n/, "{\n" + pad)
    .trim();
}

const found = [];
for (const [name, file, group, key] of PLAN) {
  const lines = read(file);
  const at = findStmt(lines, name);
  if (!at) { console.log("MISS " + name + " @ " + file); continue; }
  found.push({ name, file, group, key, ...at });
}

if (!APPLY) {
  for (const f of found) console.log(f.group.padEnd(7) + f.name.padEnd(22) + f.file + ":" + (f.start + 1) + "-" + (f.end + 1));
  console.log("共 " + found.length + " 个（加 --apply 执行）");
  process.exit(0);
}

// ---------- 1) 生成 data.js 的四组常量 ----------
const P = "        "; // RULES 内部缩进
function entry(obj, pad) {
  const body = indentBody(obj.body, pad + "    ");
  return pad + obj.key + ": " + body + ",";
}

const out = [];
out.push("    // ============================================================");
out.push("    // ★ 一、可调数值 RULES");
out.push("    //    经验曲线 / 科气收支 / 技能效果 / 解锁门槛 / 商城档位 / 评级表");
out.push("    //    / 劝退线 / 毕业与轮回 / 副课效率 —— 想改强度，全在这里");
out.push("    // ============================================================");
out.push("    const RULES = {");
for (const f of found.filter((x) => x.group === "rules")) out.push(entry(f, P));
out.push("    };");
out.push("");
out.push("    // ============================================================");
out.push("    // ★ 二、节奏与尺寸 TIMING / LAYOUT");
out.push("    //    多久结算一次资源、昏迷阈值、状态抖动周期、课程卡片大小与间距");
out.push("    // ============================================================");
out.push("    const TIMING = {");
for (const f of found.filter((x) => x.group === "timing")) out.push(entry(f, P));
out.push("    };");
out.push("");
out.push("    const LAYOUT = {");
for (const f of found.filter((x) => x.group === "layout")) out.push(entry(f, P));
out.push("    };");
out.push("");
out.push("    // ============================================================");
out.push("    // ★ 三、资源上下限 LIMITS（0~100 还是 -100~100 改这里）");
out.push("    // ============================================================");
out.push("    const LIMITS = " + indentBody(found.find((x) => x.group === "limits").body, "    ") + ";");
out.push("");

let dataLines = read("src/data.js");
let anchor = dataLines.findIndex((l) => /^    \/\/ ★ 课程表/.test(l));
if (anchor < 0) anchor = dataLines.findIndex((l) => /^    const COURSE_SECTIONS = \[/.test(l));
if (anchor < 0) throw new Error("找不到 data.js 里的课程表锚点");
dataLines = dataLines.slice(0, anchor).concat(out, dataLines.slice(anchor));
fs.writeFileSync(path.join(ROOT, "src/data.js"), dataLines.join("\n"));
console.log("data.js 已插入 " + out.length + " 行");

// ---------- 2) 各文件把定义换成引用 ----------
const byFile = {};
for (const f of found) (byFile[f.file] = byFile[f.file] || []).push(f);

for (const file of Object.keys(byFile)) {
  let lines = read(file);
  const items = byFile[file].slice().sort((a, b) => b.start - a.start);
  const used = new Set(byFile[file].map((f) => f.group));
  for (const f of items) {
    const expr = f.group === "limits" ? "_LIM" : REF[f.group] + "." + f.key;
    const indent = (lines[f.start].match(/^\s*/) || [""])[0];
    lines.splice(f.start, f.end - f.start + 1, indent + "const " + f.name + " = " + expr + ";");
  }
  const first = Math.min.apply(null, byFile[file].map((f) => f.start));
  const head = [...used].map((g) => (lines[first] || "").match(/^\s*/)[0] + CLOSURE[g]);
  lines.splice(first, 0, ...head, "");
  fs.writeFileSync(path.join(ROOT, file), lines.join("\n"));
  console.log(file + "：替换 " + byFile[file].length + " 处");
}
console.log("OK");
