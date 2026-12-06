// 空闲状态下的资源变化明细（每游戏小时 / 每现实秒）
const fs = require("fs");
const vm = require("vm");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");

const player = {
    time: { cur: 260640, spd: 360, auto: true },
    resource: { kq: 100 },
    resources: { intellect: 10, energy: 80, stress: 20, mood: 0, sanity: 10, drive: 50, health: 100 },
    intel_exp: 0, intel_cap: 10,
    study: { mode: "normal", active: false, unlocked: ["normal"] },
    course: { selected: "", second: "", third: "" },
    plan: { year: 1, picked: [], confirmed: true, revealed: [] },
    record: {}, shop: { dorm: { tier: 1, days: 3 }, food: { tier: 1, days: 3 } },
    coma: { timer: 0, asleep: false }, rest: { active: false, kind: "" }, buffs: {}, upgrades: {}, achieved: {},
    sanity_cap: 10, achievements: {},
};

const sandbox = { console, window: {}, performance: { now: () => Date.now() }, Date, Math, Number, JSON, Object };
sandbox.window.USTC = {
    player, course_list: () => [], course_by_name: () => null,
    grade_of_course: () => ({ name: "B", gpa: 3 }),
    course_progress: () => ({ lv: 0, exp: 0 }),
    exp_need: () => 30, reload_courses(){}, save_to_local(){},
    text: { pick_status(){}, busy(){ return true; } },
};
sandbox.USTC = sandbox.window.USTC;
vm.createContext(sandbox);
for (const f of ["src/data.js", "src/stats.js"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), sandbox, { filename: f });
    for (const k of ["USTC_DATA", "USTC"]) sandbox[k] = sandbox.window[k];
}
const D = sandbox.window.USTC_DATA, S = sandbox.window.USTC.stats, P = sandbox.window.USTC.player;
const h1 = P.time.spd / 60;

const keys = ["energy", "stress", "mood", "sanity", "drive", "health", "intellect"];
const fns = { energy: S.energy_delta, stress: S.stress_delta, mood: S.mood_delta, sanity: S.sanity_delta,
              drive: S.drive_delta, health: S.health_delta };

function block(title) {
    const h1 = (P.study.active || P.rest.active) ? P.time.spd / 60 : ((D.TIMING.actionSpeed/2) / 60);
    const rows = [];
    for (const k of ["energy", "stress", "mood", "sanity", "drive", "health"]) {
        const perH = fns[k](1);
        rows.push(`${k.padEnd(8)} ${perH >= 0 ? "+" : ""}${perH.toFixed(4)} /游戏小时    ${(perH * h1 >= 0 ? "+" : "")}${(perH * h1).toFixed(4)} /现实秒`);
    }
    const ie = S.intel_exp_delta(1);
    rows.push(`intel_exp ${ie >= 0 ? "+" : ""}${ie.toFixed(4)} /游戏小时    ${(ie * h1 >= 0 ? "+" : "")}${(ie * h1).toFixed(4)} /现实秒`);
    console.log(`\n== ${title} ==  流速 ${P.time.spd} = ${h1} 游戏小时/现实秒`);
    console.log(rows.join("\n"));
}

P.time.spd = 6;                   // 空闲：时间 0.1 游戏小时/秒
block("空闲（中性情绪 0、内驱力 50）");
P.resources.mood = -30;
block("空闲 + 情绪 −30（沮丧）");
P.resources.mood = 0;
P.resources.drive = 70;
block("空闲 + 内驱力 70（自然衰减）");
P.resources.energy = 20;
P.resources.drive = 50;
block("空闲 + 精力 20（健康惩罚）");

console.log("\n住宿/伙食加成：dorm.tier1 =", JSON.stringify(D.RULES.dormTiers[1]), "\nfood.tier1 =", JSON.stringify(D.RULES.foodTiers[1]));
console.log("\n阈值：stress_decay_idle", D.TUNING.stress_decay_idle, "| mood_recover_idle", D.TUNING.mood_recover_idle,
            "| energy_recover", D.TUNING.energy_recover, "| drive_decay_high", D.TUNING.drive_decay_high);

