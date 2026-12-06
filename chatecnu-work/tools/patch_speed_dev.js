const fs = require("fs");

// 1) 流速回到 6 游戏小时/秒
let d = fs.readFileSync("src/data.js", "utf8");
const before = d;
d = d.replace(/actionSpeed:\s*240/, "actionSpeed: 360");
if (d === before) console.log("MISS actionSpeed");
else console.log("ok actionSpeed");

// 2) dev 面板把“每游戏小时 / 每现实秒”分开写清楚
let s = fs.readFileSync("src/devtool.js", "utf8");
const oldA = `                h.push(\`每小时 \${sgn(per(S.energy_delta))} 精力　\${sgn(per(S.stress_delta))} 压力　\${sgn(per(S.mood_delta))} 情绪\`);
                h.push(\`每小时 \${sgn(per(S.sanity_delta), 3)} 稳定度　\${sgn(per(S.drive_delta))} 内驱力　\${sgn(per(S.health_delta))} 健康　\${sgn(per(S.intel_exp_delta))} 智力经验\`);`;
const newA = `                const hr = (fn)=>{ try{ const v = fn(1); return Number.isFinite(v) ? v : 0; }catch(e){ return 0; } };
                h.push(\`每游戏小时 \${sgn(hr(S.energy_delta))} 精力　\${sgn(hr(S.stress_delta))} 压力　\${sgn(hr(S.mood_delta))} 情绪\`);
                h.push(\`每游戏小时 \${sgn(hr(S.sanity_delta), 3)} 稳定度　\${sgn(hr(S.drive_delta))} 内驱力　\${sgn(hr(S.health_delta))} 健康　\${sgn(hr(S.intel_exp_delta))} 智力经验\`);
                h.push(\`每现实秒 ×\${h1.toFixed(2)}h \${sgn(per(S.energy_delta))} 精力　\${sgn(per(S.stress_delta))} 压力　\${sgn(per(S.mood_delta))} 情绪\`);`;
if (s.indexOf(oldA) < 0) { console.log("MISS devtool"); } else { s = s.replace(oldA, newA); console.log("ok devtool"); }

fs.writeFileSync("src/data.js", d, "utf8");
fs.writeFileSync("src/devtool.js", s, "utf8");
