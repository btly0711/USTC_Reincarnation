const fs = require("fs");
const path = "src/stats.js";
let s = fs.readFileSync(path, "utf8");
const anchor = `        const z = stress_zone();
        if (z.id) ids.push(z.id);`;
const add = `        // 2e. 内驱力三档：懈怠 / 消沉 / 麻木（低于 40 才出现）
        const dz = drive_zone_now();
        if (dz.status) ids.push(dz.status);

        const z = stress_zone();
        if (z.id) ids.push(z.id);`;
if (s.indexOf(anchor) < 0) { console.log("MISS status_list"); process.exit(0); }
s = s.replace(anchor, add);
fs.writeFileSync(path, s, "utf8");
console.log("ok status_list");
