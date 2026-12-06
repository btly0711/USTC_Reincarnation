// 把 剧情_示例.txt 转成 src/events.js（游戏直接读这个文件）
// 用法：node chatecnu-work/tools/txt2events.js
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");

const SRC = path.join(ROOT, "剧情_示例.txt");
const OUT = path.join(ROOT, "src", "events.js");

const RES_KEYS = {
    "精力": "energy", "科气": "kq", "情绪": "mood", "压力": "stress",
    "智力": "intellect", "内驱力": "drive", "健康": "health", "稳定度": "sanity",
};
const YEARS = { "大一": 1, "大二": 2, "大三": 3, "大四": 4 };

const unknown = [];
function note(kind, text) { unknown.push(kind + " :: " + text); }

function num(s) { return Number(String(s).replace(/[−–—]/g, "-")); }

function parse_cond(text, trig) {
    // text 形如：学习时 / 空闲、压力 >60 / 考试月 / 学习时、内驱力 <40 / 课程含“实验”
    const cond = {};
    const parts = String(text).split(/[、,，]/).map((s) => s.trim()).filter(Boolean);
    for (const raw of parts) {
        if (/^(空闲|学习)时?$/.test(raw)) continue;
        if (raw === "睡觉时") { trig.on = "rest"; continue; }
        if (raw === "考试月") { cond.exam_month = true; continue; }
        let m;
        if ((m = raw.match(/^(压力|情绪|稳定度|内驱力|智力|健康|科气|精力)\s*(>|<|≥|≤)\s*([\d.]+)$/))) {
            const key = RES_KEYS[m[1]];
            const v = num(m[3]);
            const high = (m[2] === ">" || m[2] === "≥");
            cond[key + (high ? "_min" : "_max")] = v;
            continue;
        }
        if ((m = raw.match(/^课程含[“"]([^”"]+)[”"]$/))) { cond.course_kw = m[1]; continue; }
        if (YEARS[raw]) { cond.year = YEARS[raw]; continue; }
        note("condition", raw);
    }
    return cond;
}

function parse_trigger(line) {
    const trig = { on: "study" };
    const cd = line.match(/冷却\s*([\d.]+)\s*秒/);
    if (cd) trig.cooldown = num(cd[1]);
    const per = line.match(/每秒\s*([\d.]+)\s*%/);
    if (per) trig.per_second = num(per[1]) / 100;
    const lv = line.match(/lv\s*上升时[：:]\s*([\d.]+)\s*%/);
    if (lv) trig.level_up = num(lv[1]) / 100;

    // 条件：冒号前面那一段（去掉“触发：”，以及“某一课程 lv 上升时：X%”这种判定）
    let head = line.replace(/^触发[：:]/, "");
    head = head.split(/[。；]/)[0];
    head = head.replace(/某一课程\s*lv\s*上升时[：:]\s*[\d.]+\s*%/g, "")
               .replace(/每秒\s*[\d.]+\s*%/g, "");
    const cidx = head.lastIndexOf("：");
    if (cidx > 0) head = head.slice(0, cidx);
    const cond = parse_cond(head, trig);
    if (Object.keys(cond).length) trig.cond = cond;
    if (!trig.per_second && !trig.level_up) note("trigger", line);
    return trig;
}

function parse_cost(text) {
    const cost = {};
    const re = /需\s*([\d.]+)\s*(精力|科气|情绪|压力|智力|内驱力|健康|稳定度)/g;
    let m;
    while ((m = re.exec(text))) cost[RES_KEYS[m[2]]] = num(m[1]);
    return Object.keys(cost).length ? cost : null;
}

function parse_ops(text) {
    const ops = [];
    const add = {};
    for (const raw of String(text).split("&&")) {
        const t = raw.trim().replace(/^[+＋]/, "+").replace(/^[−–—-]/, "-");
        let m;
        if ((m = t.match(/^([+-])\s*当前课程\s*([\d.]+)\s*%\s*进度$/))) {
            ops.push({ lv_progress: (num(m[2]) / 100) * (m[1] === "-" ? -1 : 1) });
            continue;
        }
        if ((m = t.match(/^([+-])\s*(?:当前课程\s*)?([\d.]+)\s*%?\s*课程进度$/))) {
            ops.push({ lv_progress: (num(m[2]) / 100) * (m[1] === "-" ? -1 : 1) });
            continue;
        }
        if ((m = t.match(/^\+?当前智力\s*([\d.]+)\s*%\s*进度$/))) { ops.push({ intel_progress: num(m[1]) / 100 }); continue; }
        if (/^\+?(当前课程|lv)?等级\s*\+?\s*1$/.test(t) || /^\+?lv\s*\+?\s*1$/i.test(t)) { ops.push({ lv: 1 }); continue; }
        if ((m = t.match(/^([+-])\s*([\d.]+)\s*(精力|科气|情绪|压力|智力|内驱力|健康|稳定度)$/))) {
            const k = RES_KEYS[m[3]];
            const v = num(m[2]) * (m[1] === "-" ? -1 : 1);
            add[k] = (add[k] || 0) + v;
            continue;
        }
        note("effect", t);
    }
    if (Object.keys(add).length) ops.unshift({ add });
    return ops;
}

function parse_block(block) {
    const lines = block.split(/\r?\n/);
    const title = (lines[0].match(/^剧情(\d+)：(.+)$/) || []);
    if (!title[2]) return null;
    const no = Number(title[1]);
    const ev = { id: "ev" + no, name: title[2].trim(), title: title[2].trim(), trigger: null, lines: [], choices: [], outcomes: {}, effects: {}, good: [], endings: {} };
    let mode = "";
    for (let i = 1; i < lines.length; i++) {
        const raw = lines[i];
        const line = raw.trim();
        if (!line) continue;
        if (/^触发[：:]/.test(line)) { ev.trigger = parse_trigger(line); mode = ""; continue; }
        if (/^台词[：:]/.test(line)) { mode = "lines"; continue; }
        if (/^变体/.test(line)) { mode = "variants"; ev.variants = []; continue; }
        if (/^按钮[：:]/.test(line)) { mode = "choices"; continue; }
        if (/^结果[：:]/.test(line)) { mode = "outcomes"; continue; }
        if (/^影响[：:]/.test(line)) { mode = "effects"; continue; }
        if (/^结局[：:]/.test(line)) { mode = "endings"; continue; }

        if (mode === "lines") {
            const m = line.match(/^\[(.*)\]$/);
            if (m) ev.lines.push(m[1]); else if (!/^变体/.test(line)) note("line", line);
            continue;
        }
        if (mode === "variants") {
            const m = line.match(/^\d+[：:]\s*[“"](.*)[”"]$/);
            if (m) {
                const key = (lines.slice(1).join("\n").match(/变体（\{(\w+)\}/) || [])[1] || "a";
                ev.variants.push({ [key]: m[1] });
            } else note("variant", line);
            continue;
        }
        if (mode === "choices") {
            const m = line.match(/^([ABC])[：:]\s*(.+)$/);
            if (m) {
                const text = m[2].replace(/（需[^）]*）/, "").trim();
                const cost = parse_cost(m[2]);
                const c = { id: m[1], text };
                if (cost) c.cost = cost;
                ev.choices.push(c);
            } else note("choice", line);
            continue;
        }
        if (mode === "outcomes") {
            const m = line.match(/^([ABC])[：:]\s*(.+)$/);
            if (m) {
                const rows = [];
                const re = /([\d.]+)\s*%\s*(?:顺利|不顺)\s*([a-d])/g;
                let r;
                while ((r = re.exec(m[2]))) rows.push([num(r[1]), r[2]]);
                if (!rows.length) note("outcome", line);
                ev.outcomes[m[1]] = rows;
                (ev.good_by = ev.good_by || {})[m[1]] = m[2].match(/顺利/g) ? Array.from(m[2].matchAll(/([\d.]+)%\s*顺利\s*([a-d])/g)).map(x=>x[2]) : [];
            } else note("outcome", line);
            continue;
        }
        if (mode === "effects") {
            const m = line.match(/^([a-d])[：:]\s*(.+)$/);
            if (m) ev.effects[m[1]] = parse_ops(m[2]); else note("effect-line", line);
            continue;
        }
        if (mode === "endings") {
            const m = line.match(/^([ABC])\s*(顺利|不顺)[：:]\s*\[(.*)\]$/);
            if (m) {
                const key = m[1] + (m[2] === "顺利" ? "" : "_bad");
                ev.endings[key] = m[3];
            } else note("ending", line);
            continue;
        }
        note("stray", line);
    }
    // good：a / b 视为“顺利”
    const good = new Set();
    for (const cid of Object.keys(ev.outcomes)) {
        for (const [, key] of ev.outcomes[cid]) if (key === "a" || key === "b") good.add(key);
    }
    ev.good = [...good];
    if (!ev.trigger) note("missing-trigger", ev.id);
    if (!ev.lines.length) note("missing-lines", ev.id);
    return ev;
}

const txt = fs.readFileSync(SRC, "utf8");
const blocks = txt.split(/(?=^剧情\d+：)/m).filter((b) => /^剧情\d+：/.test(b));
const events = blocks.map(parse_block).filter(Boolean);

const src = [
    "// 本文件由 chatecnu-work/tools/txt2events.js 从「剧情_示例.txt」自动生成，不要手改。",
    "// 改剧情：编辑 剧情_示例.txt，然后在项目根目录跑",
    "//   node chatecnu-work/tools/txt2events.js",
    "(function () {",
    "    window.USTC_EVENTS = " + JSON.stringify(events, null, 4).replace(/\n/g, "\n    ") + ";",
    "})();",
    "",
].join("\n");
fs.writeFileSync(OUT, src, "utf8");

console.log("生成事件:", events.length, "->", path.relative(ROOT, OUT));
if (unknown.length) {
    console.log("\n未识别（需要补规则）:");
    const uniq = [...new Set(unknown)];
    for (const u of uniq) console.log("  " + u);
} else {
    console.log("全部解析成功");
}
