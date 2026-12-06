// 一次性补丁 v2：内驱力三档 + 自然衰减阈值 60（用正则，容忍缩进/空白差异）
const fs = require("fs");
const path = "src/data.js";
let s = fs.readFileSync(path, "utf8");
const log = [];

function sub(re, rep, label) {
  if (!re.test(s)) { log.push("MISS " + label); return; }
  s = s.replace(re, rep);
  log.push("ok " + label);
}

sub(/drive_high:\s*50,\s*\/\/[^\n]*/, "drive_high: 60,          // ★ 高于这个值才开始自然衰减（每游戏小时 −0.006）", "drive_high");

// 1) 内驱力分段表：插在 mood_zone 之前
const anchor = /function mood_zone\(v\)\s*\{/;
if (anchor.test(s)) {
  const block = [
    "// ★ 内驱力分段：>25~40 懈怠 / >10~25 消沉 / <=10 麻木",
    "//   eff、intel_exp：学习效率与智力经验的乘区；stress、energy：压力增长与精力消耗的乘区",
    "//   mood、sanity：每游戏小时的加减",
    "const DRIVE_ZONES = [",
    '    { id: "drive_lazy", status: "d_lazy", gt: 25, max: 40, eff: 0.90, intel_exp: 0.90, stress: 1.00, energy: 1.00, mood: 0,       sanity: 0 },',
    '    { id: "drive_down", status: "d_down", gt: 10, max: 25, eff: 0.75, intel_exp: 0.75, stress: 1.30, energy: 1.30, mood: -0.005, sanity: 0 },',
    '    { id: "drive_numb", status: "d_numb", gt: -1, max: 10, eff: 0.60, intel_exp: 0.60, stress: 1.50, energy: 1.50, mood: -0.010, sanity: -0.0025 }',
    "];",
    "function drive_zone(v) {",
    "    for (const z of DRIVE_ZONES) {",
    "        if (v > z.gt && v <= z.max) return z;",
    "    }",
    "    return null;",
    "}",
    "",
  ].join("\n");
  s = s.replace(anchor, block + "function mood_zone(v) {");
  log.push("ok zones");
} else log.push("MISS zones");

// 2) 状态定义（插在健康那组 last 行之后）
const stRe = /(\{ id: "weak_fail"[^\n]*\n)/;
if (stRe.test(s)) {
  const rows = [
    '    { id: "d_lazy", name: "懈怠", slot: "drive", order: 14, kind: "bad", level: 1, desc: "内驱力 25~40：学习效率 ×0.9，智力经验 ×0.9。" },',
    '    { id: "d_down", name: "消沉", slot: "drive", order: 14, kind: "bad", level: 3, desc: "内驱力 10~25：学习效率 ×0.75，智力经验 ×0.75，压力增长 ×1.3，精力消耗 ×1.3，情绪 −0.005/游戏小时。" },',
    '    { id: "d_numb", name: "麻木", slot: "drive", order: 14, kind: "bad", level: 4, desc: "内驱力 ≤10：学习效率 ×0.6，智力经验 ×0.6，压力增长 ×1.5，精力消耗 ×1.5，情绪 −0.01、稳定度 −0.0025/游戏小时。" },',
  ].join("\n") + "\n";
  s = s.replace(stRe, "$1" + rows);
  log.push("ok status");
} else log.push("MISS status");

// 3) 删掉旧的低内驱力硬编码
sub(/\n\s*drive_low:\s*25,[^\n]*/, "", "drive_low");
sub(/\n\s*drive_low_stress:\s*1\.50,[^\n]*/, "", "drive_low_stress");
sub(/\n\s*drive_low_energy:\s*1\.50,[^\n]*/, "", "drive_low_energy");

// 4) 导出
sub(/\n(\s*)STORIES,/, "\n$1STORIES,\n$1DRIVE_ZONES,\n$1drive_zone,", "export");

fs.writeFileSync(path, s, "utf8");
console.log(log.join("\n"));
