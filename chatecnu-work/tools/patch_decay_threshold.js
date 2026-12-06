const fs = require("fs");
const d = "src/data.js", st = "src/stats.js";
let a = fs.readFileSync(d, "utf8");
a = a.replace(
`        drive_high: 60,          // ★ 高于这个值才开始自然衰减（每游戏小时 −0.006）`,
`        drive_high: 50,          // ★ 内驱力 >50：每 10 点降低课程智力需求、压力增长开始打折
        drive_decay_high: 60,    // ★ 自然衰减的阈值（>60 才开始缓慢掉，每游戏小时 −0.006）`);
fs.writeFileSync(d, a, "utf8");

let s = fs.readFileSync(st, "utf8");
s = s.replace(
`        // ★ 内驱力的自然变化：>50 时缓慢掉（再乘自我驱动升级）；<=50 不再自然降低
        if (get("drive") > TU.drive_high) {`,
`        // ★ 内驱力的自然变化：>60 时缓慢掉（再乘自我驱动升级）；<=60 不再自然降低
        if (get("drive") > (TU.drive_decay_high || 50)) {`);
fs.writeFileSync(st, s, "utf8");
console.log("ok");
