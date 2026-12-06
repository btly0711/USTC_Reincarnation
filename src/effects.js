// ★ 屏幕特效（红边、黑屏、文字乱码）——想改颜色/速度看 misc/style.css 里的 #fx_edge / #fx_black，时长改这里的数字
(function () {
    "use strict";

    const U = window.USTC = window.USTC || {};

    // ★ 乱码字符集：想换花样直接改这个字符串
    const CHAOS = "▓▒░█▚▞◤◥◇◆†‡¤§¶øæß∂∆√∞≈≠∴※";
    // ★ 特效层：红边 / 黑屏
    let edge_el = null;
    let black_el = null;

    function gibberish(n) {
        const len = Math.max(1, Math.floor(n) || 1);
        let s = "";
        for (let i = 0; i < len; i++) s += CHAOS[Math.floor(Math.random() * CHAOS.length)];
        return s;
    }

    function ensure_el(id) {
        let el = document.getElementById(id);
        if (!el) {
            el = document.createElement("div");
            el.id = id;
            document.body.appendChild(el);
        }
        return el;
    }

    // ── 屏幕四周闪红 ──
    function edge(on) {
        if (!edge_el) edge_el = ensure_el("fx_edge");
        edge_el.classList.toggle("on", !!on);
    }

    // ── 黑屏 ──
    function blackout(opts) {
        const o = opts || {};
        const fade = typeof o.fade === "number" ? o.fade : 1200;
        const hold = typeof o.hold === "number" ? o.hold : 0;
        if (!black_el) black_el = ensure_el("fx_black");
        black_el.style.transitionDuration = fade + "ms";
        black_el.classList.add("on");
        document.body.classList.add("fx_blackout");
        return new Promise((resolve) => {
            setTimeout(resolve, fade + hold);
        });
    }

    /** 黑屏淡出（画面缓慢恢复） */
    function blackout_end(fade) {
        if (!black_el) return Promise.resolve();
        const ms = typeof fade === "number" ? fade : 1500;
        black_el.style.transitionDuration = ms + "ms";
        black_el.classList.remove("on");
        setTimeout(() => {
            if (!black_el.classList.contains("on")) document.body.classList.remove("fx_blackout");
        }, ms);
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    // ── 串行播放几句（黑屏剧情用） ──
    function say_all(lines, opts) {
        const arr = Array.isArray(lines) ? lines.slice() : [lines];
        const o = Object.assign({ speaker: "", popup: true }, opts || {});
        return new Promise((resolve) => {
            if (!U.text || !arr.length) { setTimeout(resolve, 600); return; }
            let i = 0;
            const step = () => {
                if (i >= arr.length) { resolve(); return; }
                const text = String(arr[i++] || "");
                U.text.popup(text, Object.assign({}, o, { onDone: step }));
            };
            step();
        });
    }

    // ── 文字乱码 ──
    // 规则：每秒判定一次——这一秒里每个字“变不变乱码、变成哪个字”都定死，
    // 一秒内所有帧都用同一个结果盖住原文，所以不会闪。
    // 但页面随时会把文字重写（资源数值涨了），所以每帧检查：
    //   只要节点内容不是我们写的那串乱码，就用“这一秒的判定结果”重新盖一遍。
    // 判定结果只跟“字的位置 + 本秒随机种子”有关，所以数值变了也从同一个位置继续乱码。
    let corrupt_raf = 0;
    let corrupt_until = 0;
    let corrupt_pct = 0;
    let second_seed = 0;        // 本秒的随机种子：每秒换一次
    let second_start = 0;       // 本秒开始的时间
    const corrupt_nodes = new Map();   // 文本节点 -> { orig, out, seed }

    function collect_text_nodes() {
        const out = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                const p = node.parentElement;
                if (!p) return NodeFilter.FILTER_REJECT;
                // 乱码不碰：特效层、调试面板、脚本样式、剧情页、悬浮说明
                // 选课/难度界面也要排除：否则开局稳定度低（如地狱难度 6）时，选课弹窗会被整屏乱码
                if (p.closest("#fx_black, #fx_edge, #dev_panel, #story_overlay, #text_stage, #pick_overlay, #diff_overlay, script, style, .status_tip_box")) {
                    return NodeFilter.FILTER_REJECT;
                }
                const v = node.nodeValue;
                if (!v || !v.trim()) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            },
        });
        let n;
        while ((n = walker.nextNode())) out.push(n);
        return out;
    }

    // 稳定的伪随机：同一个 (种子, 位置, 用途) 永远得到同一个数
    function mix32(n) {
        n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
        n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
        return (n ^ (n >>> 16)) >>> 0;
    }
    function rnd(seed, index, salt) {
        return mix32(seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b));
    }

    /** 按本秒的判定结果把 text 变成乱码（结果只由位置与种子决定，可重复计算） */
    function scramble(text, seed) {
        let s = "";
        let i = 0;
        for (const ch of text) {
            if (ch === " " || ch === "\n" || ch === "\t") { s += ch; i += 1; continue; }
            const pick = rnd(seed, i, 1);
            if (pick % 1000 < corrupt_pct * 10) {
                s += CHAOS[rnd(seed, i, 2) % CHAOS.length];
            } else {
                s += ch;
            }
            i += 1;
        }
        return s;
    }

    function corrupt_frame(now) {
        if (!corrupt_until) return;
        // 每一秒重掷一次判定
        if (now - second_start >= 300) {
            second_start = now;
            second_seed = (Math.random() * 0x7fffffff) | 0;
        }

        const nodes = collect_text_nodes();
        const alive = new Set();
        for (const node of nodes) {
            alive.add(node);
            let rec = corrupt_nodes.get(node);
            if (!rec) {
                rec = { orig: node.nodeValue, out: "", seed: -1, src: "" };
                corrupt_nodes.set(node, rec);
            } else if (node.nodeValue !== rec.out) {
                // 游戏刷新了这里的文字（数值变了 / 文案换了）：以新内容为原文
                rec.orig = node.nodeValue;
            }
            // 本秒还没算过、或原文变了，才重新算；同一秒里判定结果不变，所以不会闪
            if (rec.seed !== second_seed || rec.src !== rec.orig) {
                rec.out = scramble(rec.orig, second_seed);
                rec.seed = second_seed;
                rec.src = rec.orig;
            }
            if (node.nodeValue !== rec.out) node.nodeValue = rec.out;
        }
        for (const node of Array.from(corrupt_nodes.keys())) {
            if (!alive.has(node) || !node.isConnected) corrupt_nodes.delete(node);
        }

        if (corrupt_until !== Infinity && Date.now() > corrupt_until) { stop_corrupt(); return; }
        corrupt_raf = requestAnimationFrame(corrupt_frame);
    }

    /** 进入结局 / 轮回重开时先清掉“盖住画面”的持续效果：乱码、镜像、红边。
 *  黑屏与结局面板由 endScreen/blackout 自己管理，这里不动。 */
function clear_effects(){
    try { stop_corrupt(); } catch(err) {}
    try { mirror_reset(); } catch(err) {}
    const edge = document.getElementById("fx_edge");
    if (edge) edge.classList.remove("on");
    document.body.classList.remove("sleeping");
}

//把上一局遗留的所有特效一次性关掉（轮回重开 / 硬重置时用）
//包括：常驻乱码、屏幕红边、黑屏、结局面板、剧情页
function reset_fx(){
    try { stop_corrupt(); } catch(err) {}
    try { mirror_reset(); } catch(err) {}
    const edge = document.getElementById("fx_edge");
    if(edge) edge.classList.remove("on");
    const black = document.getElementById("fx_black");
    if(black){ black.classList.remove("on"); black.style.opacity = ""; }
    document.body.classList.remove("fx_blackout");
    document.body.classList.remove("sleeping");
    const end = document.getElementById("fx_end");
    if(end) end.remove();
    const diff = document.getElementById("diff_overlay");
    if(diff) diff.remove();
    const story = document.getElementById("story_overlay");
    if(story){ story.classList.remove("on"); story.style.opacity = ""; }
    document.documentElement.classList.remove("story_active");
}

function stop_corrupt() {
        if (corrupt_raf) { cancelAnimationFrame(corrupt_raf); corrupt_raf = 0; }
        corrupt_until = 0;
        for (const [node, rec] of corrupt_nodes) {
            if (node.isConnected) node.nodeValue = rec.orig;
        }
        corrupt_nodes.clear();
    }

    /** pct：每个字被替换的概率（%）；seconds：持续几秒；endless：一直持续（要 stop_corrupt 才停） */
    function corrupt(opts) {
        const o = opts || {};
        const pct = Math.max(0, Math.min(100, Number(o.pct) || 0));
        const seconds = Number(o.seconds) || 3;
        corrupt_pct = pct;
        corrupt_until = (o.endless || seconds <= 0) ? Infinity : Date.now() + seconds * 1000;
        second_start = 0;           // 立刻掷一次
        second_seed = 0;
        if (!corrupt_raf) corrupt_raf = requestAnimationFrame(corrupt_frame);
    }

    /** 结局面板：黑屏之上给一句交代 + 一个按钮（默认是“重来”）。
     *  ★ 按钮文字、标题都在调用处改（见 stats.js 的 die() 与 display.js 的 show_fail_screen()）
     *  opts = { title, lines:[], button, onButton }，点按钮后 resolve。 */
    let end_box = null;
    function end_screen(opts) {
        const o = opts || {};
        return new Promise((resolve) => {
            if (end_box && end_box.parentNode) end_box.parentNode.removeChild(end_box);
            const box = document.createElement("div");
            box.id = "fx_end";
            box.innerHTML = '<div class="fx_end_box">'
                + '  <div class="fx_end_title"></div>'
                + '  <div class="fx_end_lines"></div>'
                + '  <button class="fx_end_btn" type="button"></button>'
                + '</div>';
            box.querySelector(".fx_end_title").textContent = o.title || "";
            const lines = box.querySelector(".fx_end_lines");
            const list = Array.isArray(o.lines) ? o.lines : (o.lines ? [o.lines] : []);
            for (const line of list) {
                const p = document.createElement("p");
                p.className = "fx_end_line";
                p.textContent = line;
                lines.appendChild(p);
            }
            const btn = box.querySelector(".fx_end_btn");
            btn.textContent = o.button || "重来";
            btn.addEventListener("click", () => {
                box.classList.remove("on");
                setTimeout(() => { if (box.parentNode) box.parentNode.removeChild(box); }, 420);
                end_box = null;
                resolve();
                if (typeof o.onButton === "function") o.onButton();
            });
            document.body.appendChild(box);
            end_box = box;
            requestAnimationFrame(() => box.classList.add("on"));
        });
    }

    // ── 镜像翻转 ──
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

    U.fx = {
        edge,
        blackout,
        blackoutEnd: blackout_end,
        sayAll: say_all,
        corrupt,
        stopCorrupt: stop_corrupt,
        gibberish,
        endScreen: end_screen,
        reset: reset_fx,
        clearEffects: clear_effects,
        mirrorTick: mirror_tick,
        mirrorReset: mirror_reset,
    };
})();
