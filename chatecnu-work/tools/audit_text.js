// 找出 data.js 里永远不会被调用的文本
const fs = require("fs");
const vm = require("vm");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");

const codeFiles = ["main", "display", "stats", "courseview", "text", "effects", "story", "welcome", "devtool"]
    .map(n => fs.readFileSync(path.join(ROOT, "src", n + ".js"), "utf8"));
const code = codeFiles.join("\n");

const sandbox = { console, window: {}, Date, Math, Number, JSON, Object, Array, String };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, "src/data.js"), "utf8"), sandbox, { filename: "data.js" });
const D = sandbox.window.USTC_DATA;
const TEXT = D.TEXT || {};

// 1) 顶层分组：代码里是否出现 TEXT.<key> / pick("<key>" / say_set(... TEXT.<key>
const usedGroups = new Set();
for (const m of code.matchAll(/TEXT\.([A-Za-z_][A-Za-z0-9_]*)/g)) usedGroups.add(m[1]);
for (const m of code.matchAll(/pick\(\s*["']([A-Za-z_][A-Za-z0-9_]*)["']/g)) usedGroups.add(m[1]);
// 数组字面量形式的引用：TEXT["xxx"]
for (const m of code.matchAll(/TEXT\[\s*["']([A-Za-z_][A-Za-z0-9_]*)["']\s*\]/g)) usedGroups.add(m[1]);

const groups = Object.keys(TEXT);
const unusedGroups = groups.filter(k => !usedGroups.has(k));
console.log("TEXT 分组总数:", groups.length);
console.log("代码引用到的分组:", [...usedGroups].filter(k => groups.indexOf(k) >= 0).sort().join(", "));
console.log("未被引用的分组:", unusedGroups.join(", ") || "（无）");

// 2) 状态文本：status_lines 的 key 是否可能出现在 status_list()
const statusIds = new Set((D.STATUS_DEFS || []).map(d => d.id));
const usedInList = new Set();
for (const m of code.matchAll(/ids\.push\(\s*["']([A-Za-z0-9_]+)["']/g)) usedInList.add(m[1]);
for (const m of code.matchAll(/return\s*\[\s*["']([A-Za-z0-9_]+)["']/g)) usedInList.add(m[1]);
console.log("\nSTATUS_DEFS 里的 id 数:", statusIds.size);
const sl = Object.keys(TEXT.status_lines || {});
console.log("status_lines 里没有对应 STATUS_DEFS 的 key:", sl.filter(k => !statusIds.has(k)).join(", ") || "（无）");
const neverPushed = [...statusIds].filter(id => !usedInList.has(id));
console.log("STATUS_DEFS 里 status_list 从不 push 的 id:", neverPushed.join(", ") || "（无）");

// 3) 物品文本：item_lines 的 key 是否存在于 CONSUMABLES / itemTiers
const consIds = new Set((D.CONSUMABLES || []).map(c => c.id));
const itemIds = new Set((D.RULES && D.RULES.itemTiers || []).map(t => t.id).filter(Boolean));
const il = Object.keys(TEXT.item_lines || {});
console.log("\nCONSUMABLES:", [...consIds].join(", "));
console.log("itemTiers id:", [...itemIds].join(", "));
console.log("item_lines 里既不是消耗品也不是一次性物品的 key:", il.filter(k => !consIds.has(k) && !itemIds.has(k)).join(", ") || "（无）");
console.log("缺台词的道具:", [...consIds, ...itemIds].filter(k => il.indexOf(k) < 0).join(", ") || "（无）");
