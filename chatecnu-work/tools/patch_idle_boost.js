const fs = require("fs");
const p = "src/stats.js";
let s = fs.readFileSync(p, "utf8");
const log = [];
function rep(a, b, label) {
    if (s.indexOf(a) < 0) { log.push("MISS " + label); return; }
    s = s.replace(a, b);
    log.push("ok " + label);
}

// 1) 新增 idle_boost
rep(
`    function tick(hours) {`,
`    /** ★ 空闲时按“学习流速”结算
     *  意图：空闲每现实秒的变化 = 每游戏小时的变化 × 学习时的每小时数（actionSpeed/60）
     *  这样发呆 1 秒与学习 1 秒对资源的“手感”一致，只是空闲没有产出。
     *  学习 / 睡觉冥想 时返回 1（它们本来就用 actionSpeed 推进游戏时间）。 */
    function idle_boost() {
        const p = player();
        if (p.study && p.study.active) return 1;
        if (p.rest && p.rest.active) return 1;
        const idleMin = _T.idleSpeed || 6;
        const actMin = _T.actionSpeed || 360;
        return Math.max(1, actMin / idleMin);
    }

    function tick(hours) {`,
"idle_boost"
);

// 2) tick 里用放大后的游戏小时结算资源
rep(
`        add("energy", energy_delta(hours), true);
        add("stress", stress_delta(hours), true);
        add("mood", mood_delta(hours), true);
        add("drive", drive_delta(hours), true);
        add("sanity", sanity_delta(hours), true);
        add("health", health_delta(hours), true);

        // 智力经验条（正=涨、负=流失；摆烂会让人越来越笨）
        const ie = intel_exp_delta(hours);`,
`        // ★ 空闲时把“游戏小时”放大到学习流速，再交给各 delta
        const hres = hours * idle_boost();

        add("energy", energy_delta(hres), true);
        add("stress", stress_delta(hres), true);
        add("mood", mood_delta(hres), true);
        add("drive", drive_delta(hres), true);
        add("sanity", sanity_delta(hres), true);
        add("health", health_delta(hres), true);

        // 智力经验条（正=涨、负=流失；摆烂会让人越来越笨）
        const ie = intel_exp_delta(hres);`,
"tick hres"
);

// 3) 导出 idle_boost
rep(
`        is_studying,`,
`        idle_boost,
        is_studying,`,
"export"
);

fs.writeFileSync(p, s, "utf8");
console.log(log.join("\n"));
