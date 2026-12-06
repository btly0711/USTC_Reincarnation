const fs = require("fs");
const R = "D:/U_dsh/work/game/USTC_Reincarnation/";

// ---------- 1) effects.js：加镜像翻转 ----------
let e = fs.readFileSync(R + "src/effects.js", "utf8");

const anchor = "    U.fx = {";
if (e.split(anchor).length - 1 !== 1) { console.error("effects anchor miss"); process.exit(1); }

const mirror = `    // ── 镜像翻转 ──
    // 稳定度 <=6 时按概率把整屏左右镜像；和乱码完全独立，可以同时出现。
    //   稳定度 <=6 && >4：每秒 (8 - 稳定度)% 触发，翻转 2~4 次，冷区 60 秒
    //   稳定度 <=4 && >2：每秒 (10 - 稳定度)% 触发，翻转 3~7 次，冷却 40 秒
    //   稳定度 <=2：不触发（那一档已经是永久乱码）
    // 一次翻转 = 镜像 t 秒 → 还原 t 秒（同一个 t，0.3~0.8 随机小数），重复 n 次。
    let mirror_acc = 0;      // 判定用的累计现实秒
    let mirror_cd = 0;       // 剩余冷却（现实秒）
    let mirror_busy = false; // 正在翻转中（此时忽略新的触发）
    const mirror_timers = [];

    function mirror_sanity() {
        const p = window.USTC && USTC.player;
        if (!p || !p.resources) return 100;
        const v = Number(p.resources.sanity);
        return isFinite(v) ? v : 100;
    }

    function mirror_rule(s) {
        if (s <= 2) return null;
        if (s <= 4) return { p: (10 - s) / 100, nMin: 3, nMax: 7, cd: 40 };
        if (s <= 6) return { p: (8 - s) / 100, nMin: 2, nMax: 4, cd: 60 };
        return null;
    }

    function mirror_set(on) {
        if (on) document.documentElement.classList.add("mirror");
        else document.documentElement.classList.remove("mirror");
    }

    function mirror_clear_timers() {
        for (const id of mirror_timers) clearTimeout(id);
        mirror_timers.length = 0;
    }

    function mirror_start_burst(rule) {
        mirror_busy = true;
        mirror_cd = rule.cd;   // 触发即进入冷却，翻转过程中冷却同时走
        const n = rule.nMin + Math.floor(Math.random() * (rule.nMax - rule.nMin + 1));
        const t = (0.3 + Math.random() * 0.5) * 1000;   // 毫秒
        let i = 0;
        const step = () => {
            if (i >= n) {
                mirror_set(false);
                mirror_busy = false;
                return;
            }
            i++;
            mirror_set(true);
            mirror_timers.push(setTimeout(() => {
                mirror_set(false);
                mirror_timers.push(setTimeout(step, t));
            }, t));
        };
        step();
    }

    /** 每帧调用一次（dt = 现实秒）。没在学习/暂停时也会走，但规则为空就只清计时。 */
    function mirror_tick(dt) {
        if (!(dt > 0)) return;
        if (mirror_cd > 0) mirror_cd = Math.max(0, mirror_cd - dt);
        if (mirror_busy) return;
        const rule = mirror_rule(mirror_sanity());
        if (!rule) { mirror_acc = 0; return; }
        mirror_acc += dt;
        while (mirror_acc >= 1) {
            mirror_acc -= 1;
            if (mirror_cd > 0) continue;
            if (Math.random() < rule.p) { mirror_start_burst(rule); return; }
        }
    }

    function mirror_reset() {
        mirror_clear_timers();
        mirror_set(false);
        mirror_busy = false;
        mirror_cd = 0;
        mirror_acc = 0;
    }

    U.fx = {`;

e = e.replace(anchor, mirror);
e = e.replace("        reset: reset_fx,", "        reset: reset_fx,\n        mirrorTick: mirror_tick,\n        mirrorReset: mirror_reset,");
e = e.replace("    try { stop_corrupt(); } catch(err) {}",
    "    try { stop_corrupt(); } catch(err) {}\n    try { mirror_reset(); } catch(err) {}");
fs.writeFileSync(R + "src/effects.js", e, "utf8");
console.log("effects.js ok");

// ---------- 2) stats.js：在 tick 里驱动 ----------
let s = fs.readFileSync(R + "src/stats.js", "utf8");
const t1 = `        // 稳定度后果（低语 / 乱码 / 死亡）
        sanity_consequences(dt);`;
if (s.split(t1).length - 1 !== 1) {
    // 兼容不同写法：找 sanity_consequences(dt); 调用
    const m = s.match(/^[ \t]*sanity_consequences\(dt\);[ \t]*$/m);
    if (!m) { console.error("stats anchor miss"); process.exit(1); }
    const line = m[0];
    s = s.replace(line, line + `\n        // 镜像翻转（稳定度 <=6 时按概率触发，与乱码独立）\n        if (U.fx && U.fx.mirrorTick) U.fx.mirrorTick(dt);`);
} else {
    s = s.replace(t1, t1 + `\n        if (U.fx && U.fx.mirrorTick) U.fx.mirrorTick(dt);`);
}
fs.writeFileSync(R + "src/stats.js", s, "utf8");
console.log("stats.js ok");

// ---------- 3) style.css ----------
const css = `
/* ── 镜像翻转：稳定度 <=6 时按概率触发（effects.js 的 mirror_tick） ── */
html.mirror { transform: scaleX(-1); }
/* 剧情相关 / 需要阅读的界面做一次反向翻转，保持正向可读 */
html.mirror :is(#pick_overlay, #diff_overlay, #story_overlay, #text_stage,
                #dev_panel, #fx_end, #welcome_overlay, #tps_autosave) {
    transform: scaleX(-1);
}
`;
const cssPath = R + "misc/style.css";
fs.appendFileSync(cssPath, css, "utf8");
console.log("style.css ok");

// ---------- 4) 版本号 ----------
let h = fs.readFileSync(R + "index.html", "utf8");
const n = (h.match(/0\.18-dev5/g) || []).length;
h = h.split("0.18-dev5").join("0.18-dev6");
fs.writeFileSync(R + "index.html", h, "utf8");
console.log("index.html ok, bumped " + n);
