const fs = require("fs");
const R = "D:/U_dsh/work/game/USTC_Reincarnation/";
function editF(file, pairs) {
    let s = fs.readFileSync(R + file, "utf8");
    for (const [from, to] of pairs) {
        const n = s.split(from).length - 1;
        if (n !== 1) { console.error("!! " + file + " 命中 " + n + "：" + from.slice(0, 40)); process.exit(1); }
        s = s.replace(from, to);
    }
    fs.writeFileSync(R + file, s, "utf8");
    console.log("ok " + file);
}

// 1) buff 支持“经验”乘区
editF("src/stats.js", [
    ['            if (kind === "stress" && Number.isFinite(b.stress)) m *= b.stress;',
     '            if (kind === "stress" && Number.isFinite(b.stress)) m *= b.stress;\n            if (kind === "exp" && Number.isFinite(b.exp)) m *= b.exp;'],
    ["exp_mult: () => upgrade_mul(\"exp\"),", "exp_mult: () => upgrade_mul(\"exp\") * buff_mul(\"exp\"),"],
]);
editF("src/display.js", [
    ["            eff: c.buff.eff,\n            stress: c.buff.stress,",
     "            eff: c.buff.eff,\n            stress: c.buff.stress,\n            exp: c.buff.exp,"],
]);

// 2) 课程详情：精力消耗改成“每 100 游戏小时”
editF("src/courseview.js", [
    ['            // 只显示整数部分：按“每 10 秒”换算，否则每门课都显示 0\n            const cost10 = Math.trunc(D.course_energy_cost(c) * 10);\n            lines.push("精力消耗：" + Math.max(1, cost10) + " / 10 秒（学习时）");',
     '            // 精力消耗现在是“每游戏小时”，数字太小，所以按 100 小时折算显示\n            const cost100 = Math.max(1, Math.round(D.course_energy_cost(c) * 100));\n            lines.push("精力消耗：约 " + cost100 + " / 100 游戏小时（学习时）");'],
]);

// 3) dev 面板：速率单位改成“每游戏小时”
editF("src/devtool.js", [
    ['                h.push(`每秒 ${sgn(per(S.energy_delta))} 精力　${sgn(per(S.stress_delta))} 压力　${sgn(per(S.mood_delta))} 情绪`);',
     '                h.push(`每小时 ${sgn(per(S.energy_delta))} 精力　${sgn(per(S.stress_delta))} 压力　${sgn(per(S.mood_delta))} 情绪`);'],
    ['                h.push(`每秒 ${sgn(per(S.sanity_delta), 3)} 稳定度　${sgn(per(S.drive_delta))} 内驱力　${sgn(per(S.health_delta))} 健康　${sgn(per(S.intel_exp_delta))} 智力经验`);',
     '                h.push(`每小时 ${sgn(per(S.sanity_delta), 3)} 稳定度　${sgn(per(S.drive_delta))} 内驱力　${sgn(per(S.health_delta))} 健康　${sgn(per(S.intel_exp_delta))} 智力经验`);'],
]);
console.log("done");
