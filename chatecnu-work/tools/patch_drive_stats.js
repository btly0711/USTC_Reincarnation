// 把内驱力三档接进 stats.js 的各个乘区
const fs = require("fs");
const path = "src/stats.js";
let s = fs.readFileSync(path, "utf8");
const log = [];
function sub(a, b, label) {
  if (s.indexOf(a) < 0) { log.push("MISS " + label); return; }
  s = s.replace(a, b);
  log.push("ok " + label);
}

// 1) drive_stress_k：去掉低侧硬编码，保留高侧
sub(
`    function drive_stress_k() {
        const d = get("drive");
        let k = 1;
        if (d > TU.drive_high) {
            k *= Math.max(TU.drive_stress_floor, 1 - (d - TU.drive_high) * TU.drive_stress_k);
        }
        if (d < TU.drive_low) k *= TU.drive_low_stress;
        return k;
    }`,
`    function drive_stress_k() {
        const d = get("drive");
        let k = 1;
        if (d > TU.drive_high) {
            k *= Math.max(TU.drive_stress_floor, 1 - (d - TU.drive_high) * TU.drive_stress_k);
        }
        return k;
    }

    /** 当前内驱力分段（懈怠 / 消沉 / 麻木），没有就返回全 1 的空档 */
    // ★ 内驱力三档：效率、智力经验、压力、精力都是乘区；情绪、稳定度是每游戏小时加减
    function drive_zone_now() {
        const z = (D.drive_zone) ? D.drive_zone(get("drive")) : null;
        return z || { id: null, status: null, eff: 1, intel_exp: 1, stress: 1, energy: 1, mood: 0, sanity: 0 };
    }`,
"drive_stress_k"
);

// 2) drive_energy_k → 读分段
sub(
`    function drive_energy_k() {
        return get("drive") < TU.drive_low ? TU.drive_low_energy : 1;
    }`,
`    function drive_energy_k() {
        return drive_zone_now().energy;
    }`,
"drive_energy_k"
);

// 3) 学习效率 × 分段
sub(
`        return intel_factor(null) * energy_factor() * z.eff * mode_eff() * mood_eff()
             * upgrade_mul("eff") * buff_mul("eff")`,
`        return intel_factor(null) * energy_factor() * z.eff * mode_eff() * mood_eff()
             * drive_zone_now().eff
             * upgrade_mul("eff") * buff_mul("eff")`,
"efficiency"
);

// 4) 压力增长 × 分段
sub(
`        return base * intel_stress_factor(c) * energy_slow() * mood_stress_k()
                 * upgrade_mul("stress") * buff_mul("stress") * drive_stress_k() * sk * dt;`,
`        return base * intel_stress_factor(c) * energy_slow() * mood_stress_k()
                 * upgrade_mul("stress") * buff_mul("stress") * drive_stress_k()
                 * drive_zone_now().stress * sk * dt;`,
"stress"
);

// 5) 智力经验 × 分段（学习支）
sub(
`                rate += TU.intel_exp_rate * mult * intel_factor(null) * mood_intel_k()
                      * (1 - TU.sanity_intel_exp_k * sev);`,
`                rate += TU.intel_exp_rate * mult * intel_factor(null) * mood_intel_k()
                      * drive_zone_now().intel_exp
                      * (1 - TU.sanity_intel_exp_k * sev);`,
"intel_exp"
);

// 6) 情绪：分段自带的每游戏小时
sub(
`        // 兴奋 / 极度兴奋：稳定度本该掉的量，改成掉情绪`,
`        // ★ 内驱力分段自带的情绪变化（消沉 −0.005、麻木 −0.01 / 游戏小时）
        rate += drive_zone_now().mood;

        // 兴奋 / 极度兴奋：稳定度本该掉的量，改成掉情绪`,
"mood"
);

// 7) 稳定度：分段自带
sub(
`        if (rate === 0 && !is_studying() && get("sanity") > 4) rate = TU.sanity_calm;`,
`        // ★ 内驱力分段自带的稳定度变化（麻木 −0.0025 / 游戏小时）
        rate += drive_zone_now().sanity;
        if (rate === 0 && !is_studying() && get("sanity") > 4) rate = TU.sanity_calm;`,
"sanity"
);

fs.writeFileSync(path, s, "utf8");
console.log(log.join("\n"));
