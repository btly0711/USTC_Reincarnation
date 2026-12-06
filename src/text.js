/* ============================================================
   text.js —— 游戏里的“说话”统一走这里
   ============================================================
   两种播放方式：
     ① 行内（默认）：显示在课程视图顶部的那块空间里（index.html 的 #course_text）。
        文字从正中开始逐字出现，每多一个字整句重新居中，
        于是看起来是“从中间向两边展开”。没有光标。
     ② 弹窗（popup）：浮在屏幕中间的小窗，留给“成就/提示”这类要打断视线的消息。
        不想用行内时（比如玩家正停在别的选项卡上）也会自动退回这个。

   用法：
     USTC.text.say("智力 +1。");                          // 行内
     USTC.text.say("压力有点大了。", {speaker:"你"});       // 行内，带抬头
     USTC.text.popup("解锁成就：数分之神");                 // 弹窗（成就）
     USTC.text.play(["第一句", "第二句"], {hold:1500});     // 一串
     USTC.text.skip();                                    // 立刻显示完整当前句
     USTC.text.clear();                                   // 清空队列

   选项（都不传也行）：
     speaker  : 上方的小字（如“你”“系统”“旁白”）
     char     : 每个字的间隔毫秒数，默认 32
     hold     : 打完后停留毫秒数；默认按字数自动算（900 ~ 4000）
     fade     : 淡出毫秒数，默认 260
     cls      : 额外加在盒子上的 class（可以换配色）
     onDone   : 这一条播完后的回调

   ★ 想改文案别改这个文件：所有对白/提示都写在 data.js 的 TEXT 里。
   ============================================================ */
(function () {
    "use strict";

    if (!window.USTC) return;
    if (USTC.text) return;

    // ---- 默认值 -------------------------------------------------
    // ★ 播放节奏：char = 每字间隔毫秒；hold = 打完后停留（-1 自动）；fade = 淡出毫秒
    let last_activity_at = 0;   // ★ 最近一次真正显示/结束文本的时间，用于“安静 10 秒才说话”

    const DEFAULTS = {
        speaker: "",
        char: 32,
        hold: 5000,      // ★ 默认停留 5 秒；传 -1 = 按字数自动算
        fade: 260,
        cls: "",
        onDone: null,
    };
    // 标点后面多停一会儿，读起来才像话
    const PAUSE = { "，": 160, "、": 120, "。": 260, "！": 260, "？": 300, "…": 220, "；": 160, "：": 140, "\n": 220 };

    // ---- 状态 ---------------------------------------------------
    const queue = [];        // 排队中的文本 {text, opts}
    let playing = false;     // 是否正在播
    let current = null;      // { text, opts, shown, timer, done, kind, el, box }
    let bubble = null;       // 弹窗 DOM（#text_stage）
    const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // ============================================================
    // DOM
    // ============================================================
    /** 行内舞台：#course_text（课程视图顶部那块空间）。没被创建就返回 null */
    function inline_host() {
        const host = document.getElementById("course_text");
        if (!host) return null;
        if (!host.dataset.ready) {
            host.dataset.ready = "1";
            host.innerHTML = '<div class="ct_inner">'
                + '  <div class="ct_speaker"></div>'
                + '  <div class="ct_line"><span class="ct_text"></span></div>'
                + '</div>';
            host.addEventListener("click", () => skip());
        }
        return host;
    }

    /** 行内舞台现在看得见吗（在别的选项卡上就看不清，得退回弹窗） */
    function inline_visible() {
        const host = inline_host();
        if (!host) return false;
        return !!(host.offsetWidth || host.offsetHeight || host.getClientRects().length);
    }

    /** 弹窗舞台：懒创建，直接挂在 body 上（黑屏剧情时才能盖在黑幕上面） */
    function bubble_stage() {
        if (bubble && bubble.parentNode) return bubble;
        bubble = document.getElementById("text_stage");
        if (!bubble) {
            bubble = document.createElement("div");
            bubble.id = "text_stage";
            document.body.appendChild(bubble);
        }
        bubble.addEventListener("click", () => skip());
        bubble.addEventListener("mouseenter", () => bubble.classList.add("ts_hover"));
        bubble.addEventListener("mouseleave", () => bubble.classList.remove("ts_hover"));
        return bubble;
    }

    function bubble_html() {
        return '<div class="ts_box">'
             + '  <div class="ts_speaker"></div>'
             + '  <div class="ts_body"><span class="ts_text"></span></div>'
             + '</div>';
    }

    // ============================================================
    // 队列
    // ============================================================
    function normalise(item) {
        if (typeof item === "string") return { text: item, opts: {} };
        if (item && typeof item === "object") {
            return { text: String(item.text != null ? item.text : ""), opts: item };
        }
        return { text: "", opts: {} };
    }

    // ★ 队列里已经排着同一个文本集时，当前这句最多再显示多少毫秒
    const SET_HOLD = 2000;

    /** 把当前这句的停留时间压到 ms 以内（已经超过 ms 就立刻换下一条） */
    function shorten_current(ms) {
        if (!current) return;
        if (!current.done) {
            current.cap = Math.min(current.cap == null ? Infinity : current.cap, ms);
            return;
        }
        const elapsed = Date.now() - (current.start || Date.now());
        const left = ms - elapsed;
        if (current.timer) { clearTimeout(current.timer); current.timer = 0; }
        if (left <= 0) { end_line(); return; }
        current.timer = setTimeout(end_line, left);
    }

    function enqueue(item, opts, force_kind) {
        const it = normalise(item);
        const merged = Object.assign({}, DEFAULTS, it.opts, opts || {});
        const set = merged.set || "";

        // ★ 规则 1：同一个文本集正在显示 → 不算新文本，只把显示时间重置回 5 秒
        if (set && current && current.opts.set === set) { reset_hold(merged); return 0; }

        // ★ 规则 2：队列里已经排着同一个文本集 → 当前这句最多再显示 2 秒
        if (set && queue.some(j => j.opts && j.opts.set === set)) shorten_current(SET_HOLD);

        // ★ 规则 3：队尾待显示的也是同一个文本集 → 合并成一条，不再入队
        if (set && queue.length && queue[queue.length - 1].opts && queue[queue.length - 1].opts.set === set) {
            return queue.length + (playing ? 1 : 0);
        }

        queue.push({ text: it.text, opts: merged, kind: force_kind || "" });
        if (!playing) next();
        return queue.length + (playing ? 1 : 0);
    }

    /** 正在显示的这句话：只把计时器重置（不重播、不入队） */
    function reset_hold(opts) {
        if (!current) return;
        const hold = (opts && opts.hold >= 0) ? opts.hold : DEFAULTS.hold;
        current.opts.hold = hold;
        if (current.done) {
            if (current.timer) clearTimeout(current.timer);
            current.start = Date.now();
            current.timer = setTimeout(end_line, hold);
        }
    }

    /** 从数组里随机抽一句，替换 {e} 之类的占位符后播放 */
    function say_set(arr, opts, vars) {
        if (!Array.isArray(arr) || !arr.length) return 0;
        let line = arr[Math.floor(Math.random() * arr.length)];
        if (vars) line = String(line).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
        line = String(line).replace(/\{[^}]*\}/g, "");
        return say(line, opts);
    }

    /** ★ 按“组名”播一句（TEXT[group]），组名同时就是文本集 */
    function pick(group, opts, vars) {
        const D = window.USTC_DATA || {};
        const o = Object.assign({ set: group }, opts || {});
        return say_set((D.TEXT && D.TEXT[group]) || [], o, vars);
    }

    /** ★ 按“物品 id”播一句（TEXT.item_lines[id]），没有就用 buy 兜底 */
    function pick_item(id, opts, vars) {
        const D = window.USTC_DATA || {};
        const map = (D.TEXT && D.TEXT.item_lines) || {};
        const o = Object.assign({ set: "item:" + id }, opts || {});
        if (Array.isArray(map[id]) && map[id].length) return say_set(map[id], o, vars);
        return say_set((D.TEXT && D.TEXT.buy) || [], o, vars);
    }

    /** ★ 按“状态 id”播一句（TEXT.status_lines[id]），没写就静默 */
    function pick_status(id, opts) {
        const D = window.USTC_DATA || {};
        const map = (D.TEXT && D.TEXT.status_lines) || {};
        const o = Object.assign({ set: "status:" + id }, opts || {});
        if (Array.isArray(map[id]) && map[id].length) return say_set(map[id], o);
        return 0;
    }

    /** 行内播放（默认） */
    function say(item, opts) {
        return enqueue(item, opts, "inline");
    }

    /** 弹窗播放（留给成就/需要打断的消息） */
    function popup(item, opts) {
        return enqueue(item, opts, "popup");
    }

    function play(list, opts) {
        const arr = Array.isArray(list) ? list : [list];
        for (const item of arr) enqueue(item, opts, "");
    }

    function next() {
        if (!queue.length) {
            playing = false;
            if (bubble) bubble.classList.remove("on");
            return;
        }
        playing = true;
        const job = queue.shift();
        show(job.text, job.opts, job.kind);
    }

    // ============================================================
    // 播放
    // ============================================================
    function show(text, opts, kind) {
        // 行内要求：指定了行内 + 舞台可见；否则用弹窗
        const use_inline = (kind !== "popup") && inline_visible();
        if (use_inline) show_inline(text, opts);
        else show_popup(text, opts);
    }

    function show_inline(text, opts) {
        last_activity_at = Date.now();
        const host = inline_host();
        host.classList.remove("on");

        const sp = host.querySelector(".ct_speaker");
        sp.textContent = opts.speaker || "";
        sp.style.display = opts.speaker ? "" : "none";

        const el = host.querySelector(".ct_text");
        el.textContent = "";
        host.classList.toggle("ct_multiline", text.indexOf("\n") >= 0);
        apply_cls(host, opts.cls);

        current = { text: String(text), opts, shown: 0, timer: 0, done: false, kind: "inline", el, box: host };

        void host.offsetWidth;   // 让过渡生效
        host.classList.add("on");

        if (reduceMotion) { finish_typing(); return; }
        type_step();
    }

    function show_popup(text, opts) {
        last_activity_at = Date.now();
        const stage = bubble_stage();
        stage.innerHTML = bubble_html();
        const box = stage.querySelector(".ts_box");

        apply_cls(stage, opts.cls);

        const sp = stage.querySelector(".ts_speaker");
        sp.textContent = opts.speaker || "";
        sp.style.display = opts.speaker ? "" : "none";

        const body = stage.querySelector(".ts_body");
        body.classList.toggle("ts_multiline", text.indexOf("\n") >= 0);

        const el = stage.querySelector(".ts_text");
        current = { text: String(text), opts, shown: 0, timer: 0, done: false, kind: "popup", el, box: stage, body };

        void stage.offsetWidth;
        stage.classList.add("on");

        if (reduceMotion) { finish_typing(); return; }
        type_step();
    }

    /** cls 加在外层盒子上（CSS 里写 .xxx .ts_box / .xxx .ct_text 即可换配色） */
    function apply_cls(box, cls) {
        if (box.dataset.cls) {
            box.classList.remove(box.dataset.cls);
            box.dataset.cls = "";
        }
        if (cls) {
            box.classList.add(cls);
            box.dataset.cls = cls;
        }
    }

    function type_step() {
        if (!current || current.done) return;
        const el = current.el;
        if (!el) return;

        if (current.shown >= current.text.length) {
            finish_typing();
            return;
        }
        const ch = current.text[current.shown];
        current.shown += 1;
        // 只改文字：行内盒子是 flex 居中，每加一个字整句重新居中 → 从中间向两边展开
        el.textContent = current.text.slice(0, current.shown);

        let delay = current.opts.char;
        if (PAUSE[ch] != null) delay += PAUSE[ch];
        current.timer = setTimeout(type_step, delay);
    }

    function finish_typing() {
        if (!current || current.done) return;
        current.done = true;
        if (current.timer) { clearTimeout(current.timer); current.timer = 0; }

        if (current.el) current.el.textContent = current.text;
        if (current.kind === "popup" && current.body) current.body.classList.add("ts_done");

        let hold = current.opts.hold;
        if (hold === -1) hold = Math.max(900, Math.min(4000, 600 + current.text.length * 55));
        if (!(hold >= 0)) hold = DEFAULTS.hold;
        if (current.cap != null) hold = Math.min(hold, current.cap);
        current.start = Date.now();
        current.timer = setTimeout(end_line, hold);
    }

    function end_line() {
        last_activity_at = Date.now();
        if (!current) return;
        const opts = current.opts;
        const kind = current.kind;
        const box = current.box;
        const done = current.done;
        current = null;

        if (!done) return;

        if (box) box.classList.remove("on");
        const fade = opts.fade;
        setTimeout(() => {
            // 行内：把上一句清掉，下一句从正中重新开始
            if (kind === "inline" && box) {
                const el = box.querySelector(".ct_text");
                if (el) el.textContent = "";
            }
            if (opts.onDone) { try { opts.onDone(); } catch (e) { console.error(e); } }
            next();
        }, fade);
    }

    function skip() {
        if (!current) return;
        if (!current.done) {
            finish_typing();
            return;
        }
        if (current.timer) { clearTimeout(current.timer); current.timer = 0; }
        current.opts.hold = 0;
        end_line();
    }

    function clear() {
        queue.length = 0;
        if (current && current.timer) clearTimeout(current.timer);
        const box = current && current.box;
        current = null;
        playing = false;
        if (box) box.classList.remove("on");
        if (bubble) { bubble.classList.remove("on"); bubble.innerHTML = ""; }
        const host = document.getElementById("course_text");
        if (host && host.dataset.ready) {
            const el = host.querySelector(".ct_text");
            if (el) el.textContent = "";
        }
    }

    USTC.text = {
        say, popup, pick, pick_item, pick_status, play, skip, clear,
        last_at: () => last_activity_at,
        busy: () => playing,
        queue_len: () => queue.length,
        inline_available: inline_visible,
    };
})();
