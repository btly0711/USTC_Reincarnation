// 一次性脚本：把所有资源速率从“每现实秒”改成“每游戏小时”，并同步手感调整。
const fs = require("fs");
const P = "D:/U_dsh/work/game/USTC_Reincarnation/src/";

function edit(file, pairs) {
    let s = fs.readFileSync(P + file, "utf8");
    for (const [from, to, expect] of pairs) {
        const n = s.split(from).length - 1;
        if (n !== (expect || 1)) { console.error("!! " + file + " 命中 " + n + " 次：" + from.slice(0, 60)); process.exit(1); }
        s = s.split(from).join(to);
    }
    fs.writeFileSync(P + file, s, "utf8");
    console.log("ok " + file);
}

// ---------------- data.js ----------------
edit("data.js", [
    ["actionSpeed: 180,     // 行动（学习/睡觉/冥想）：180 游戏分钟 / 现实秒（1 秒 = 3 小时）",
     "actionSpeed: 360,     // 行动（学习/睡觉/冥想）：360 游戏分钟 / 现实秒（1 秒 = 6 小时）"],

    ["intel_mood_bonus: 0.10,   // ★ 智力富余时的情绪加成（/秒）",
     "intel_mood_bonus: 0.017,  // ★ 智力富余时的情绪加成（/游戏小时）"],
    ["intel_drive_bonus: 0.50,  // ★ 智力富余时的内驱力加成（/秒）",
     "intel_drive_bonus: 0.083, // ★ 智力富余时的内驱力加成（/游戏小时）"],
    ["intel_exp_rate: 0.6,      // ★ 学习时每秒涨多少智力经验（再乘学习模式与智力系数）",
     "intel_exp_rate: 0.10,     // ★ 学习时每【游戏小时】涨多少智力经验（再乘学习模式与智力系数）"],

    ["energy_recover: -0.02,    // ★ 不学习时精力的「自然变化」：-0.02/秒（自然衰减，靠睡觉恢复）",
     "energy_recover: -0.03,    // ★ 不学习时精力的「自然变化」：每【游戏小时】-0.03（自然衰减，靠睡觉恢复）"],

    ["stress_gain_k: 0.06,      // ★ 学习时每秒基础压力 = k × 学分 × 难度系数（调高过）",
     "stress_gain_k: 0.012,     // ★ 学习时每【游戏小时】基础压力 = k × 学分 × 难度系数"],

    ["sanity_delirium: 0.03,    // 神志不清（精力 ≤15）每秒掉多少",
     "sanity_delirium: 0.005,   // 神志不清（精力 ≤15）每游戏小时掉多少"],
    ["sanity_panic: 0.05,       // 病理性焦虑（压力 ≥90）每秒掉多少",
     "sanity_panic: 0.0083,     // 病理性焦虑（压力 ≥90）每游戏小时掉多少"],

    ["stress_decay_idle: 0.02,  // 不学习时每秒压力自然回落",
     "stress_decay_idle: 0.045, // 不学习时每游戏小时压力自然回落"],
    ["mood_recover_idle: 0.005, // 不学习时每秒情绪自然回升",
     "mood_recover_idle: 0.01,  // 不学习时每游戏小时情绪自然回升"],
    ["mood_natural: 0.01,       // 学习时情绪的自然回落（恒定，不随情绪高低变化）",
     "mood_natural: 0.02,       // 学习时情绪的自然回落（恒定，不随情绪高低变化；每游戏小时）"],

    ["drive_decay_base: 0.06,   // ★ 内驱力自然降速基准（>50 时再乘 drive_decay_high_k）",
     "drive_decay_base: 0.01,   // ★ 内驱力自然降速基准（每游戏小时；>50 时再乘 drive_decay_high_k）"],

    ["health_idle: 0.00,        // 空闲每秒的自然恢复（健康自然恢复大砍，靠吃好睡好）",
     "health_idle: 0.004,       // 空闲每游戏小时的自然恢复（很小；健康自然恢复大砍，靠吃好睡好）"],
    ["health_sleep: 0.30,       // 睡觉 / 冥想每秒 +0.3",
     "health_sleep: 0.05,       // 睡觉 / 冥想每游戏小时 +0.05"],
    ["health_energy_pen: -0.03, //   └ 每秒掉多少（学习时 ×health_study_k 更快一点）",
     "health_energy_pen: -0.01, //   └ 每游戏小时掉多少（学习时 ×health_study_k 更快一点）"],
    ["health_mood_pen: -0.03,", "health_mood_pen: -0.01,"],
    ["health_stress_pen: -0.03,", "health_stress_pen: -0.01,"],
    ["health_floor_pen: -0.20,  // ★ 一帧里健康最多掉这么快（防暴毙）",
     "health_floor_pen: -0.03,  // ★ 每次结算健康最多掉这么快（防暴毙）"],

    // 住宿 / 伙食的“每秒加成”改成“每游戏小时”
    ["{name:\"二人寝室\", price:1.5, rest:1.00, stress:1.05, mood: 0.010,",
     "{name:\"二人寝室\", price:1.5, rest:1.00, stress:1.05, mood: 0.002,"],
    ["{name:\"单人寝室\", price:4.3, rest:1.15, stress:0.95, mood: 0.030,",
     "{name:\"单人寝室\", price:4.3, rest:1.15, stress:0.95, mood: 0.005,"],
    ["{name:\"校外公寓\", price:12,  rest:1.30, stress:0.85, mood: 0.050,",
     "{name:\"校外公寓\", price:12,  rest:1.30, stress:0.85, mood: 0.008,"],
    ["{name:\"三室一厅\", price:30,  rest:1.50, stress:0.70, mood: 0.080,",
     "{name:\"三室一厅\", price:30,  rest:1.50, stress:0.70, mood: 0.013,"],

    ["// mood=空闲时每秒情绪加成 / health=空闲时每秒健康加成",
     "// mood=空闲时每游戏小时的情绪加成 / health=空闲时每游戏小时的健康加成（健康不加负值）"],
    ["{name:\"沿街要饭\", price:0.0, mood:-0.020, health:-0.010, note:\"科气归零就自动切换到此\"}",
     "{name:\"沿街要饭\", price:0.0, mood:-0.004, health: 0.000, note:\"科气归零就自动切换到此\"}"],
    ["{name:\"贫困补助\", price:0.5, mood: 0.000, health: 0.000,",
     "{name:\"贫困补助\", price:0.5, mood: 0.000, health: 0.000,"],
    ["{name:\"满足温饱\", price:1.2, mood: 0.020, health: 0.005,",
     "{name:\"满足温饱\", price:1.2, mood: 0.003, health: 0.001,"],
    ["{name:\"大鱼大肉\", price:3.0, mood: 0.050, health: 0.010,",
     "{name:\"大鱼大肉\", price:3.0, mood: 0.008, health: 0.002,"],
    ["{name:\"校外饭店\", price:10,  mood: 0.080, health: 0.020,",
     "{name:\"校外饭店\", price:10,  mood: 0.013, health: 0.003,"],

    // 学习模式里的“每秒”系数 → 每游戏小时
    ["energy: 0.5, stress: 0.7, mood: 0.05, drive: -0.04, intel_exp: -0.35,",
     "energy: 0.5, stress: 0.7, mood: 0.008, drive: -0.007, intel_exp: -0.058,"],
    ["energy: 0.7, stress: 0.7, mood: 0.05,", "energy: 0.7, stress: 0.7, mood: 0.008,"],
    ["energy: 0.8, stress: 0, mood: 0, sanity: -0.01,", "energy: 0.8, stress: 0, mood: 0, sanity: -0.0017,"],

    // 情绪分段：drive / mood 改成每游戏小时，并把“涨得快”压下来
    ["drive: 4,   energy: 0,    intel: 3,   mood: -2,",
     "drive: 0.04, energy: 0,   intel: 3,   mood: -0.10,"],
    ["drive: 1.5, energy: 0.5,  intel: 2,   mood: -2,",
     "drive: 0.02, energy: 0.5, intel: 2,   mood: -0.10,"],
    ["drive: 0.8, energy: 0.7,  intel: 1.4, mood: -0.8,",
     "drive: 0.01, energy: 0.7, intel: 1.4, mood: -0.05,"],
    ["drive: 0.4, energy: 0.85, intel: 1.2, mood: -0.3 },",
     "drive: 0.005, energy: 0.85, intel: 1.2, mood: -0.02 },"],
    ["{ id: \"down\",     status: \"mood_down\",     max: -10, stress: 1.3, energy: 1.3, mood: 0.3, refuse: true }",
     "{ id: \"down\",     status: \"mood_down\",     max: -10, stress: 1.3, energy: 1.3, mood: 0.02, refuse: true }"],
    ["{ id: \"sad\",      status: \"mood_sad\",      max: -30, stress: 1.4, energy: 1.4, mood: 0.8, refuse: true }",
     "{ id: \"sad\",      status: \"mood_sad\",      max: -30, stress: 1.4, energy: 1.4, mood: 0.05, refuse: true }"],
    ["{ id: \"dep1\",     status: \"mood_dep1\",     max: -50, stress: 1.8, energy: 1.8, mood: 2,   refuse: true }",
     "{ id: \"dep1\",     status: \"mood_dep1\",     max: -50, stress: 1.8, energy: 1.8, mood: 0.1, refuse: true }"],
    ["{ id: \"dep2\",     status: \"mood_dep2\",     max: -70, stress: 3,   energy: 3,   mood: 2,   refuse: true }",
     "{ id: \"dep2\",     status: \"mood_dep2\",     max: -70, stress: 3,   energy: 3,   mood: 0.1, refuse: true }"],
]);

// ---------------- stats.js ----------------
edit("stats.js", [
    // 所有 *_delta() 里的 dt：从“现实秒”改成“游戏小时”
    ["        const dt = seconds_of(hours);\n        if (!dt) return 0;",
     "        const dt = hours;                       // 每游戏小时 → 直接乘以小时数\n        if (!dt) return 0;"],

    ["if (smode === \"regen\") rate = 0.5;          // 唯我独尊：每秒回 0.5",
     "if (smode === \"regen\") rate = 0.083;        // 唯我独尊：每游戏小时回 0.083"],

    ["            rate = TU.health_idle + (food_def().health || 0);",
     "            // 没有下降因素时才回一点点；伙食只给正的健康加成，永远不会让空闲掉健康\n            rate = Math.max(0, TU.health_idle + Math.max(0, food_def().health || 0));"],

    // 睡觉 / 冥想：入参是现实秒，先换成游戏小时
    ["    function rest_tick(seconds, kind) {\n        const p = player();\n        if (!p.rest || !p.rest.active) return;\n        if (kind === \"meditate\") {\n            add(\"energy\", -0.55 * seconds, true);\n            add(\"stress\", -1.10 * seconds, true);          // ★ 冥想降压力更快\n            add(\"health\", TU.health_sleep * seconds, true);\n            if (get(\"energy\") <= 5) end_rest();\n        } else {\n            // 睡觉：精力恢复受健康影响（虚弱 ×0.7 / 严重虚弱 ×0.4 / 衰竭 ×0.1），住得越好、睡眠质量越好恢复越快\n            add(\"energy\", 2.0 * seconds * health_energy_k() * (dorm_def().rest || 1) * upgrade_mul(\"rest\"), true);\n            add(\"stress\", -0.10 * seconds, true);\n            add(\"sanity\", 0.02 * seconds, true);\n            add(\"health\", TU.health_sleep * seconds, true);\n        }\n        render();\n    }",
     "    function rest_tick(seconds, kind) {\n        const p = player();\n        if (!p.rest || !p.rest.active) return;\n        // 入参是现实秒 → 换成游戏小时（资源速率统一按“每游戏小时”算）\n        const spd = (p.time && p.time.spd) || 0;\n        const hours = seconds * (spd > 0 ? spd : 60) / 60;\n        if (kind === \"meditate\") {\n            add(\"energy\", -0.092 * hours, true);\n            add(\"stress\", -0.25 * hours, true);            // ★ 冥想降压力更快\n            add(\"health\", TU.health_sleep * hours, true);\n            if (get(\"energy\") <= 5) end_rest();\n        } else {\n            // 睡觉：精力恢复受健康影响（虚弱 ×0.7 / 严重虚弱 ×0.4 / 衰竭 ×0.1），住得越好、睡眠质量越好恢复越快\n            add(\"energy\", 1.30 * hours * health_energy_k() * (dorm_def().rest || 1) * upgrade_mul(\"rest\"), true);\n            add(\"stress\", -0.017 * hours, true);\n            add(\"sanity\", 0.0033 * hours, true);\n            add(\"health\", TU.health_sleep * hours, true);\n        }\n        render();\n    }"],

    // 资源栏 / 状态栏：每 0.3 秒刷新一次（避免数值反复横跳）
    ["    function render() {\n        if (!built) return;",
     "    let last_render_ms = 0;\n    function render(force) {\n        if (!built) return;\n        // ★ 资源栏与状态栏每 0.3 秒才刷新一次（force=true 时立刻刷新）\n        const now = (typeof performance !== \"undefined\" && performance.now) ? performance.now() : Date.now();\n        if (!force && now - last_render_ms < 300) return;\n        last_render_ms = now;"],
]);

console.log("done");
