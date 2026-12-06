// 内驱力三档校验：乘区 + 状态
const fs = require("fs");
const vm = require("vm");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");

const player = {
    time: { cur: 260640, spd: 240, auto: true },
    resource: { kq: 100 },
    resources: { intellect: 10, energy: 90, stress: 20, mood: 20, sanity: 10, drive: 50, health: 100 },
    intel_exp: 0, intel_cap: 10,
    study: { mode: "normal", active: true, unlocked: ["normal", "easy", "deep", "crazy"] },
    course: { selected: "数学分析", second: "", third: "" },
    plan: { year: 1, picked: [], confirmed: true, revealed: [] },
    record: {}, shop: { dorm: { tier: 1, days: 3 }, food: { tier: 1, days: 3 } },
    coma: { timer: 0, asleep: false }, rest: { active: false, kind: "" }, buffs: {}, upgrades: {}, achieved: {},
};

const sandbox = { console, window: {}, performance: { now: () => Date.now() }, Date, Math, Number, JSON };
sandbox.window.USTC = {
    player, course_list: () => [], course_by_name: () => null,
    grade_of_course: () => ({ name: "B", gpa: 3 }),
    course_progress: () => ({ lv: 5, exp: 10 }),
    exp_need: () => 100, reload_courses(){}, save_to_local(){},
    text: { pick_status(){}, busy(){ return true; } },
};
sandbox.USTC = sandbox.window.USTC;
sandbox.window.USTC_DATA = null;
vm.createContext(sandbox);
for (const f of ["src/data.js", "src/stats.js"]) {
    const code = fs.readFileSync(path.join(ROOT, f), "utf8");
    vm.runInContext(code, sandbox, { filename: f });
    for (const k of ["USTC_DATA", "USTC"]) sandbox[k] = sandbox.window[k];
}
const D = sandbox.window.USTC_DATA;
const S = sandbox.window.USTC.stats;

const rows = [];
for (const d of [45, 40, 35, 25, 20, 10, 5]) {
    sandbox.window.USTC.player.resources.drive = d;
    const z = D.drive_zone(d) || {};
    const st = S.status_list();
    rows.push([
        d, z.id || "-", z.eff, z.intel_exp, z.stress, z.energy,
        S.drive_stress_k().toFixed(3), S.drive_energy_k().toFixed(2),
        S.efficiency().toFixed(3),
        S.mood_delta(1).toFixed(4), S.sanity_delta(1).toFixed(4),
        st.filter(x => x.indexOf("d_") === 0).join("|") || "-",
    ].join("  "));
}
console.log("drive zone eff intel stressEng stressK engK eff mood sanity statusIds");
console.log(rows.join("\n"));

// 自然衰减换算
const spd = sandbox.window.USTC.player.time.spd;
console.log("\n自然衰减（drive>60）：", (D.TUNING.drive_decay_base * D.TUNING.drive_decay_high_k).toFixed(4),
    "/游戏小时 =", (D.TUNING.drive_decay_base * D.TUNING.drive_decay_high_k * spd / 60).toFixed(4), "/现实秒");
console.log("drive_high =", D.TUNING.drive_high);
