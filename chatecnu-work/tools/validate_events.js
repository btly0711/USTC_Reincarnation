// 静态校验 src/events.js：剧情数据是否自洽
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
global.window = {};
require(path.join(ROOT, "src", "events.js"));
const list = global.window.USTC_EVENTS || [];

const RES = ["energy", "kq", "mood", "stress", "intellect", "drive", "health", "sanity"];
const COND = ["energy", "kq", "mood", "stress", "intellect", "drive", "health", "sanity"];

let bad = 0;
const err = (id, msg) => { bad++; console.log("✗", id, msg); };

for (const d of list) {
    if (!d.id || !d.title) err(d.id, "缺少 id/title");
    if (!d.lines || !d.lines.length) err(d.id, "没有台词");
    const t = d.trigger || {};
    if (!["study", "rest"].includes(t.on)) err(d.id, "trigger.on 非法: " + t.on);
    if (!(t.per_second > 0) && !(t.level_up > 0)) err(d.id, "没有任何判定概率");
    if (t.cond) {
        for (const k of Object.keys(t.cond)) {
            const base = k.replace(/_(min|max)$/, "");
            if (!k.endsWith("_min") && !k.endsWith("_max") &&
                !["exam_month", "course_kw", "year"].includes(k)) err(d.id, "未知条件 " + k);
            else if (COND.indexOf(base) < 0 && !["exam_month", "course_kw", "year"].includes(k)) err(d.id, "未知资源条件 " + k);
        }
    }
    if (!d.choices || d.choices.length < 2) err(d.id, "按钮少于 2 个");
    for (const c of d.choices) {
        if (!c.id || !c.text) err(d.id, "按钮缺 id/text");
        if (c.cost) for (const k in c.cost) if (RES.indexOf(k) < 0) err(d.id, "按钮成本键未知 " + k);
        const rows = (d.outcomes || {})[c.id];
        if (!rows || !rows.length) { err(d.id, "按钮 " + c.id + " 没有结果表"); continue; }
        let total = 0;
        for (const r of rows) { total += r[0]; if (!d.effects || !d.effects[r[1]]) err(d.id, "结果 " + r[1] + " 没有影响定义"); }
        if (Math.abs(total - 100) > 0.01) err(d.id, "按钮 " + c.id + " 概率合计 " + total + "%");
    }
    for (const k of Object.keys(d.effects || {})) {
        for (const op of d.effects[k]) {
            const keys = Object.keys(op);
            if (keys.some((x) => !["add", "lv", "lv_progress", "intel_progress"].includes(x))) err(d.id, "未知操作 " + keys.join(","));
            if (op.add) for (const r in op.add) if (RES.indexOf(r) < 0) err(d.id, "影响键未知 " + r);
        }
    }
    for (const c of d.choices) {
        const good = (d.good_by || {})[c.id];
        if (!good) err(d.id, "按钮 " + c.id + " 缺 good_by");
        if (!(d.endings || {})[c.id] && !(d.endings || {})[c.id + "_bad"]) err(d.id, "按钮 " + c.id + " 缺结局");
    }
}

console.log("事件数:", list.length, "问题:", bad);
