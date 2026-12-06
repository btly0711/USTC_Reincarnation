// 无头验算：按“每游戏小时”检查各资源在 6 小时/秒 下的手感
const fs = require("fs"), vm = require("vm");
const R = "D:/U_dsh/work/game/USTC_Reincarnation/src/";
const ctx = { console, Math, Date, JSON, Number, Object, Array, parseInt, parseFloat, isFinite };
ctx.window = ctx; ctx.globalThis = ctx; ctx.setTimeout = setTimeout; ctx.clearTimeout = clearTimeout;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R + "data.js", "utf8"), ctx);
const D = ctx.USTC_DATA;

const p = {
    time: { cur: 260640, spd: 360 }, paused: false,
    resource: { kq: 500 },
    resources: { intellect: 10, energy: 100, stress: 0, mood: 50, sanity: 10, drive: 50, health: 100 },
    intel_exp: 0, study: { mode: "normal", active: true, unlocked: ["normal"] },
    course: { selected: "数学分析", second: "", third: "" }, plan: { year: 1, picked: [], confirmed: true, revealed: [] },
    record: {}, shop: { dorm: { tier: 1, days: 3 }, food: { tier: 1, days: 3 } }, buffs: {}, upgrades: {},
    rest: { active: false, kind: "" }, coma: { timer: 0, asleep: false }, difficulty: "normal",
};
ctx.USTC = {
    player: p, DATA: D, data: D,
    format_int: (v) => String(Math.round(v)),
    course_list: () => { const out = []; for (const s of D.COURSE_SECTIONS) for (const c of s.courses) out.push(c); return out; },
    course_by_name: (n) => ctx.USTC.course_list().find(c => c.name === n),
    grade_of_course: () => ({ name: "F", gpa: 0 }),
    course_progress: () => ({ lv: 0, exp: 0 }),
    exp_need: () => 30,
    difficulty_preset: () => D.difficulty_of("normal"),
    kq_rate_of: () => 1, kq_cost_per_day: () => 1.7,
    text: { say: () => {}, popup: () => {} },
    fx: { edge: () => {}, corrupt: () => {}, blackout: () => {}, endScreen: () => {} },
    story: { tick: () => {}, play: () => {} },
    save_to_local: () => {}, renderGame: () => {},
};
vm.runInContext(fs.readFileSync(R + "stats.js", "utf8"), ctx);
const S = ctx.USTC.stats;

const SP = 6;                       // 6 小时/秒
const per = (fn) => fn(SP);         // 一现实秒 = 6 游戏小时
const f = (v, d = 3) => (v >= 0 ? "+" : "") + v.toFixed(d);

function show(tag) {
    console.log(tag.padEnd(14),
        "精力", f(per(S.energy_delta)), "压力", f(per(S.stress_delta)),
        "情绪", f(per(S.mood_delta)), "内驱", f(per(S.drive_delta)),
        "健康", f(per(S.health_delta)), "稳定", f(per(S.sanity_delta)), "(每现实秒)");
}
show("学习中");
p.study.active = false; p.resources.stress = 40; p.resources.energy = 60; p.resources.mood = 30;
show("空闲@6h/s");
p.time.spd = 6;
console.log("空闲@0.1h/s 精力", f(perALS(S => S.energy_delta(6 / 60))), "(每现实秒)");

function perALS(fn) { return fn(S); }
// 睡觉 / 冥想
p.time.spd = 360; p.rest = { active: true, kind: "rest" };
p.resources.energy = 40;
S.rest_tick(1, "rest");
console.log("睡 1 秒：精力", f(p.resources.energy - 40), "压力", f(p.resources.stress - 40), "健康", f(p.resources.health - 100));
p.rest = { active: true, kind: "meditate" };
const e0 = p.resources.energy, s0 = p.resources.stress;
S.rest_tick(1, "meditate");
console.log("冥想 1 秒：精力", f(p.resources.energy - e0), "压力", f(p.resources.stress - s0));
// 健康：无坏因素时必须不为负
p.rest = { active: false, kind: "" }; p.study.active = false;
p.resources = { intellect: 10, energy: 50, stress: 10, mood: 10, sanity: 10, drive: 50, health: 50 };
console.log("健康空闲（无坏因素）", f(per(S.health_delta)));
p.resources.energy = 20;
console.log("健康空闲（精力20）", f(per(S.health_delta)));
// 数值合理性
p.resources = { intellect: 10, energy: 100, stress: 0, mood: 50, sanity: 10, drive: 50, health: 100 };
p.study.active = true;
console.log("数分满精力：学习 1 秒扣精力", f(per(S.energy_delta)), "→ 满格能学", (100 / -per(S.energy_delta)).toFixed(0), "秒");
console.log("数分压力：1 秒 +", f(per(S.stress_delta)), "→ 到 90 要", (90 / per(S.stress_delta)).toFixed(0), "秒");
console.log("效率 ×", S.efficiency().toFixed(2), " 智力经验 1 秒", f(per(S.intel_exp_delta)));
console.log("buff exp 乘区（无）", S.exp_mult().toFixed(2));
p.buffs = { cram: { id: "cram", name: "期末抱佛脚", exp: 1.35, until: 1e9 } };
console.log("buff exp 乘区（有）", S.exp_mult().toFixed(2));
