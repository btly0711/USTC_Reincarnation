// ============================================================
// 剧情页（story.js）
// 一页黑底 + 逐字出现的文字 + 可选按钮，像第一次进游戏时的过渡剧情。
//
// ★ 想加剧情：在 data.js 的 STORIES 里加一条（见文件末尾的说明），
//   不需要改这里的代码。
// ★ 想改样式：misc/style.css 里搜「story_overlay」。
// ============================================================
(function () {
    "use strict";

    if (!window.USTC) return;
    if (USTC.story) return;

    const U = window.USTC;

    // ============================================================
    // ★★★ 剧情演出的节奏（开场/重进过场 welcome.js 也读这里）★★★
    //   cps  ：每秒显示几个字（越大越快）
    //   gap  ：每句开始之前停多久（毫秒）
    //   hold ：每句显示完之后停多久（毫秒）
    //   slow ：慢速字（剧情里写成 { text:"…", cps:0 } 或 CFG.slow 引用）用不到时可不改
    // 单条剧情 / 单行都可以覆盖，见文件末尾与 misc/修改指南.md 第 9 节。
    // ============================================================
    const CFG = {
        story:   { cps: 28, gap: 620, hold: 900, slow: 2 },   // 剧情页（崩溃 / 死亡 / 自定义剧情）
        welcome: { cps: 10, gap: 1000, hold: 200, slow: 2 },  // 开场与每次重进的过场
    };

    // ---- 状态 ---------------------------------------------------
    let overlay = null;      // #story_overlay
    let stage = null;        // .sp_stage
    let linesEl = null;      // .sp_lines
    let btnsEl = null;       // .sp_buttons
    let playing = false;     // 正在播一页
    let skipping = false;    // 这一行被点击跳过
    let queue = [];          // 排队 [{def, resolve}]
    let pausedBefore = false;
    let pausedByUs = false;
    const seen = Object.create(null);   // id -> 已看过
    let clock = 0;           // 条件检测用的累加秒数

    // ---- 工具 ---------------------------------------------------
    function player() {
        return U.player || (U.player = {});
    }

    function now_cal() {
        const p = player();
        if (!U.minutes_to_calendar || !p.time) return null;
        return U.minutes_to_calendar(p.time.cur);
    }

    function res_val(key) {
        const p = player();
        if (key === "kq") return Number(p.resource && p.resource.kq) || 0;
        const r = p.resources || {};
        return Number(r[key]) || 0;
    }

    // "2028-03-01" / "2028-03-01 18:00" -> 与 cal 可比的一串数字
    function date_key(text) {
        const m = String(text || "").match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{1,2}))?/);
        if (!m) return null;
        return [
            Number(m[1]), Number(m[2]), Number(m[3]),
            m[4] == null ? 0 : Number(m[4]),
            m[5] == null ? 0 : Number(m[5]),
        ];
    }

    function cal_key(cal) {
        return [cal.y, cal.m, cal.d, cal.h, cal.mi];
    }

    function cmp_key(a, b) {
        for (let i = 0; i < 5; i += 1) {
            if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
        }
        return 0;
    }

    // ---- DOM ----------------------------------------------------
    function ensure_dom() {
        if (overlay && overlay.parentNode) return;
        overlay = document.createElement("div");
        overlay.id = "story_overlay";
        overlay.innerHTML = ''
            + '<div class="sp_stage">'
            + '  <div class="sp_title"></div>'
            + '  <div class="sp_lines"></div>'
            + '  <div class="sp_buttons"></div>'
            + '</div>';
        document.body.appendChild(overlay);
        stage = overlay.querySelector(".sp_stage");
        linesEl = overlay.querySelector(".sp_lines");
        btnsEl = overlay.querySelector(".sp_buttons");
        // 点页面任意处跳过当前这一行的打字
        overlay.addEventListener("click", () => { skipping = true; });
    }

    function set_paused(on) {
        const p = player();
        if (on) {
            if (!pausedByUs) {
                pausedBefore = !!p.paused;
                pausedByUs = true;
                p.paused = true;
            }
        } else if (pausedByUs) {
            pausedByUs = false;
            p.paused = pausedBefore;
        }
    }

    function sleep(ms) {
        return new Promise((r) => setTimeout(r, ms));
    }

    /** 取第一个“写了”的值（0 也算写了），都没写就用默认值 */
    function pick(a, b, dflt) {
        if (a != null) return Number(a);
        if (b != null) return Number(b);
        return Number(dflt) || 0;
    }

    /** 逐字把 text 写进 el；cps<=0 表示整句一次出现；点页面可以瞬间写完 */
    function type_line(el, text, cps) {
        return new Promise((resolve) => {
            const chars = Array.from(String(text == null ? "" : text));
            if (!chars.length) { resolve(); return; }
            const speed = (cps == null) ? CFG.story.cps : Number(cps);
            if (!(speed > 0)) {
                el.textContent = chars.join("");
                el.classList.add("on");
                setTimeout(resolve, 60);
                return;
            }
            const delay = Math.max(8, Math.round(1000 / speed));
            let i = 0;
            el.textContent = "";
            el.classList.add("on");
            skipping = false;
            const timer = setInterval(() => {
                if (skipping) {
                    el.textContent = chars.join("");
                    clearInterval(timer);
                    skipping = false;
                    setTimeout(resolve, 60);
                    return;
                }
                i += 1;
                el.textContent = chars.slice(0, i).join("");
                if (i >= chars.length) {
                    clearInterval(timer);
                    setTimeout(resolve, 220);
                }
            }, delay);
        });
    }

    /** 等一个按钮被点；没有按钮就等一次点击 */
    function wait_button(buttons) {
        return new Promise((resolve) => {
            btnsEl.innerHTML = "";
            const list = (Array.isArray(buttons) && buttons.length) ? buttons : [{ text: "继续", action: "close" }];
            for (const b of list) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "sp_button";
                btn.textContent = b.text || "继续";
                btn.addEventListener("click", (ev) => {
                    ev.stopPropagation();
                    resolve(b);
                });
                btnsEl.appendChild(btn);
            }
            btnsEl.classList.add("on");
        });
    }

    function open_page(def) {
        ensure_dom();
        skipping = false;
        overlay.classList.add("on");
        document.documentElement.classList.add("story_active");
        const title = overlay.querySelector(".sp_title");
        title.textContent = def.title || "";
        title.style.display = def.title ? "" : "none";
        linesEl.innerHTML = "";
        btnsEl.innerHTML = "";
        btnsEl.classList.remove("on");
        stage.classList.toggle("sp_center", def.align === "center");
    }

    function close_page() {
        if (!overlay) return;
        overlay.classList.remove("on");
        document.documentElement.classList.remove("story_active");
    }

    // ---- 播放 ---------------------------------------------------
    async function play_one(def) {
        open_page(def);
        set_paused(true);

        const lines = Array.isArray(def.lines) ? def.lines : (def.lines ? [def.lines] : []);
        for (const raw of lines) {
            const obj = (raw && typeof raw === "object") ? raw : null;
            const text = obj ? obj.text : raw;
            const cps = pick(obj && obj.cps, def.cps, CFG.story.cps);
            const gap = pick(obj && obj.gap, def.gap, CFG.story.gap);
            const hold = pick(obj && obj.hold, def.hold, CFG.story.hold);

            if (gap > 0) await sleep(gap);          // 句与句之间停顿
            const el = document.createElement("div");
            el.className = "sp_line";
            if (obj && obj.cls) el.classList.add(obj.cls);
            linesEl.appendChild(el);
            await type_line(el, text, cps);
            if (hold > 0) await sleep(hold);        // 这一句显示完之后停一下
        }

        //buttons 写成空数组 = 播完不出现按钮，停 hold 毫秒后自己关掉（崩溃剧情用）
        let picked = null;
        if (Array.isArray(def.buttons) && def.buttons.length === 0) {
            const wait = pick(def.end_hold, CFG.story.end_hold, 1200);
            if (wait > 0) await sleep(wait);
        } else {
            picked = await wait_button(def.buttons);
        }
        close_page();
        return picked || { action: "close", button: "" };
    }

    function run_queue() {
        if (playing) return;
        const job = queue[0];
        if (!job) { set_paused(false); return; }
        playing = true;
        play_one(job.def).then((picked) => {
            queue.shift();
            playing = false;
            // 动作交给调用方在 resolve 之后自己处理
            job.resolve({ action: picked.action, button: picked.text, id: job.def.id });
            run_queue();
        });
    }

    /** 播一页剧情；def 可以是 STORIES 里的 id，也可以直接是对象。
     *  返回 Promise<{action, button, id}>。 */
    function play(def_or_id, opts) {
        const def = (typeof def_or_id === "string")
            ? (USTC_DATA.STORIES || []).find((s) => s.id === def_or_id)
            : def_or_id;
        if (!def) {
            console.warn("[story] 找不到剧情:", def_or_id);
            return Promise.resolve(null);
        }
        const d = Object.assign({}, def, opts || {});
        if (d.id) {
            seen[d.id] = true;
            const p = player();
            // 记进存档，读档之后也不会再触发“只看一次”的剧情
            if (Array.isArray(p.story_seen)) {
                if (p.story_seen.indexOf(d.id) < 0) p.story_seen.push(d.id);
            } else {
                p.story_seen = [d.id];
            }
            if (d.cooldown_days != null && p.time) {
                p.story_last = p.story_last || {};
                p.story_last[d.id] = p.time.cur;
            }
        }
        return new Promise((resolve) => {
            queue.push({ def: d, resolve: resolve });
            run_queue();
        });
    }

    // ---- 条件触发 -----------------------------------------------
    function cond_ok(def) {
        const p = player();
        if (def.once !== false && def.id) {
            if (seen[def.id]) return false;
            if (Array.isArray(p.story_seen) && p.story_seen.indexOf(def.id) >= 0) return false;
        }
        // 重复剧情：距离上次播放至少隔 cooldown_days 游戏日
        if (def.cooldown_days != null && def.id && p.story_last && p.time) {
            const last = p.story_last[def.id];
            if (typeof last === "number" && p.time.cur - last < def.cooldown_days * 1440) return false;
        }
        if (typeof def.func === "function" && !def.func(p)) return false;

        const cal = now_cal();
        if (cal && (def.from || def.to)) {
            const k = cal_key(cal);
            if (def.from) {
                const f = date_key(def.from);
                if (f && cmp_key(k, f) < 0) return false;
            }
            if (def.to) {
                const t = date_key(def.to);
                if (t && cmp_key(k, t) > 0) return false;
            }
        }

        if (def.min) {
            for (const key of Object.keys(def.min)) {
                if (res_val(key) < def.min[key]) return false;
            }
        }
        if (def.max) {
            for (const key of Object.keys(def.max)) {
                if (res_val(key) > def.max[key]) return false;
            }
        }
        if (def.chance != null && Math.random() >= def.chance) return false;
        return true;
    }

    /** 每秒调用一次；满足条件的剧情会自动播放（一次只播一页）。 */
    function check() {
        if (playing || queue.length) return;
        const list = USTC_DATA.STORIES || [];
        for (const def of list) {
            if (def.auto === false) continue;
            if (!cond_ok(def)) continue;
            play(def);
            return;
        }
    }

    function tick(dt) {
        clock += dt;
        if (clock < 1) return;
        clock -= 1;
        check();
    }


    // ============================================================
    // ★★★ 随机事件（剧情1 那种“变体 + 按钮耗资源 + 概率表”）★★★
    //   数据在 src/data.js 的 EVENTS 里，改剧情不用动这里。
    // ============================================================
    function res_name(k) {
        const list = (USTC_DATA.RESOURCES || []);
        for (const r of list) if (r.key === k) return r.name;
        return k;
    }

    function fill_vars(text, vars) {
        return String(text == null ? "" : text).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
    }

    /** 随机抽一套变体；返回 { vars, index } */
    function pick_variant(def) {
        const list = Array.isArray(def.variants) ? def.variants : [];
        if (!list.length) return { vars: {}, index: 0 };
        const i = Math.floor(Math.random() * list.length);
        return { vars: list[i] || {}, index: i };
    }

    function can_pay(cost) {
        if (!cost) return true;
        for (const k in cost) if (res_val(k) < Number(cost[k])) return false;
        return true;
    }

    function pay(cost) {
        if (!cost || !U.stats) return;
        for (const k in cost) {
            const cur = res_val(k);
            U.stats.set(k, Math.max(0, cur - Number(cost[k])), true);
        }
        if (U.stats.render) U.stats.render(true);
    }

    /** 渲染 choices；资源不够的按钮直接 disable（点不了） */
    function wait_choice(def) {
        return new Promise((resolve) => {
            btnsEl.innerHTML = "";
            const list = Array.isArray(def.choices) ? def.choices : [];
            for (const c of list) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "sp_button";
                let label = c.text || "继续";
                const cost = c.cost || null;
                if (cost) {
                    const parts = Object.keys(cost).map((k) => res_name(k) + " " + cost[k]);
                    label += "（需 " + parts.join("、") + "）";
                }
                btn.textContent = label;
                if (!can_pay(cost)) {
                    btn.classList.add("disabled");
                    btn.disabled = true;
                } else {
                    btn.addEventListener("click", (ev) => { ev.stopPropagation(); resolve(c); });
                }
                btnsEl.appendChild(btn);
            }
            btnsEl.classList.add("on");
        });
    }

    /** 从 outcomes 里按“选择 + 变体序号”取权重表并掷骰，返回结果键（a/b/c/d…） */
    function roll_outcome(def, choice_id, vi) {
        const table = (def.outcomes || {})[choice_id];
        if (!table || !table.length) return "";
        let rows = table;
        // 形如 [[[10,"a"],[40,"b"]], [[30,"a"],...]] = 每个变体一张表
        if (Array.isArray(table[0]) && Array.isArray(table[0][0])) {
            rows = table[vi] || table[table.length - 1] || [];
        }
        let total = 0;
        for (const r of rows) total += Number(r[0]) || 0;
        if (total <= 0) return "";
        let x = Math.random() * total;
        for (const r of rows) {
            x -= Number(r[0]) || 0;
            if (x <= 0) return r[1];
        }
        return rows[rows.length - 1][1];
    }

    function current_course() {
        const p = player();
        const name = p.course && p.course.selected;
        if (!name) return null;
        const list = (U.course_list ? U.course_list() : []) || [];
        for (const c of list) if (c.name === name) return c;
        return null;
    }

    function max_level() {
        const table = (USTC_DATA.RULES && USTC_DATA.RULES.gradeTable) || [];
        return Math.max(1, table.length - 1);
    }

    function course_lv_add(c, n) {
        if (!c || !U.course_progress) return;
        const pr = U.course_progress(c);
        pr.lv = Math.min(max_level(), (pr.lv || 0) + (n || 1));
    }

    function course_bar_add(c, ratio) {
        if (!c || !U.course_progress || !U.exp_need) return;
        const pr = U.course_progress(c);
        const maxLv = max_level();
        // 负数是“掉进度”，不降等级，最多掉到本等级 0%
        if (ratio < 0) {
            pr.exp = Math.max(0, (pr.exp || 0) + U.exp_need(c, pr.lv) * ratio);
            return;
        }
        if (pr.lv >= maxLv) return;
        pr.exp = (pr.exp || 0) + U.exp_need(c, pr.lv) * ratio;
        while (pr.lv < maxLv && pr.exp >= U.exp_need(c, pr.lv)) {
            pr.exp -= U.exp_need(c, pr.lv);
            pr.lv += 1;
        }
        if (pr.lv >= maxLv) pr.exp = 0;
    }

    /** 执行一个结果键对应的操作 */
    function apply_ops(def, key, ctx) {
        const ops = (def.effects || {})[key];
        if (!Array.isArray(ops) || !ops.length) return;
        for (const op of ops) {
            if (op.add && U.stats) {
                for (const k in op.add) {
                    const cur = res_val(k);
                    U.stats.set(k, cur + Number(op.add[k]), true);
                }
            }
            if (op.lv) course_lv_add(ctx.course, Number(op.lv) || 1);
            if (op.lv_progress) course_bar_add(ctx.course, Number(op.lv_progress) || 0);
            if (op.intel_progress && U.stats && U.stats.gain_intel_exp) {
                const need = U.stats.intel_exp_need ? U.stats.intel_exp_need() : 0;
                U.stats.gain_intel_exp(need * (Number(op.intel_progress) || 0));
            }
        }
        if (U.stats && U.stats.clamp_resources) U.stats.clamp_resources();
        if (U.stats && U.stats.render) U.stats.render(true);
        if (U.renderFamily) U.renderFamily();
    }

    function ending_of(def, choice_id, key) {
        const e = def.endings || {};
        // good_by：每个按钮各自的“顺利结果键”（a/b/c/d 在不同按钮下含义不同）
        const by_btn = (def.good_by || {})[choice_id];
        const good = Array.isArray(by_btn) ? by_btn : (Array.isArray(def.good) ? def.good : null);
        const is_good = good ? good.indexOf(key) >= 0 : true;
        if (!is_good && e[choice_id + "_bad"]) return e[choice_id + "_bad"];
        return e[choice_id] || e[key] || "";
    }

    /** 等任意键（或点一下）继续；同时给一行提示 */
    function wait_any_key() {
        return new Promise((resolve) => {
            const hint = document.createElement("div");
            hint.className = "sp_line sp_hint";
            hint.textContent = "按任意键继续";
            linesEl.appendChild(hint);
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                document.removeEventListener("keydown", on_key, true);
                overlay.removeEventListener("click", finish);
                window.removeEventListener("keydown", on_key, true);
                hint.remove();
                resolve();
            };
            const on_key = (ev) => { ev.stopPropagation(); finish(); };
            document.addEventListener("keydown", on_key, true);
            window.addEventListener("keydown", on_key, true);
            // 延迟一点再允许点击，避免把“选按钮”的那一下当成继续
            setTimeout(() => { if (!done) overlay.addEventListener("click", finish); }, 220);
        });
    }

    /** 播一个事件：正文 → 选择 → 结算 → 结局 → 任意键 */
    async function play_event(def_or_id, opts) {
        const def = (typeof def_or_id === "string")
            ? (USTC_DATA.EVENTS || []).find((x) => x.id === def_or_id)
            : def_or_id;
        if (!def) { console.warn("[story] 找不到事件:", def_or_id); return null; }
        if (playing) return null;
        playing = true;
        const d = Object.assign({}, def, opts || {});
        const v = pick_variant(d);
        let out = { action: "close", button: "", id: d.id, choice: "", result: "" };
        try {
            open_page(d);
            set_paused(true);
            const lines = Array.isArray(d.lines) ? d.lines : (d.lines ? [d.lines] : []);
            for (const raw of lines) {
                const text = fill_vars(raw, v.vars);
                const el = document.createElement("div");
                el.className = "sp_line";
                linesEl.appendChild(el);
                const gap = (d.gap != null) ? Number(d.gap) : 90;
                if (gap > 0) await sleep(gap);
                await type_line(el, text, (d.cps != null) ? Number(d.cps) : CFG.story.cps);
            }
            const choice = await wait_choice(d);
            pay(choice.cost);
            const key = roll_outcome(d, choice.id, v.index);
            apply_ops(d, key, { course: current_course() });
            // 清屏，播结局
            linesEl.innerHTML = "";
            btnsEl.innerHTML = "";
            btnsEl.classList.remove("on");
            const end_text = ending_of(d, choice.id, key);
            if (end_text) {
                const el = document.createElement("div");
                el.className = "sp_line";
                linesEl.appendChild(el);
                await type_line(el, end_text, (d.cps != null) ? Number(d.cps) : CFG.story.cps);
            }
            await wait_any_key();
            out = { action: "close", button: choice.text, id: d.id, choice: choice.id, result: key };
        } finally {
            close_page();
            set_paused(false);
            playing = false;
        }
        return out;
    }

    // ---- 触发：学习时按秒判定 / 课程升级时判定 / 睡觉时按秒判定 ------------
    //   每个事件在 data.js(实际是 src/events.js) 里有自己的 trigger.cond 与冷却；
    //   这里只负责“挑一个能触发的”。
    const EV_RATE_CAP = 0.02;    // ★ 学习时每秒最多 2% 概率触发（多个事件共享，防止刷屏）
    const EV_REST_CAP = 0.01;    // ★ 睡觉/冥想时每秒最多 1%
    const EV_GAP = 6;            // ★ 一个事件结束后，至少隔 6 秒才可能再触发

    const ev_cd = Object.create(null);   // id -> 剩余冷却（现实秒）
    let ev_gap = 0;
    let study_acc = 0;
    let rest_acc = 0;

    function res_now(k) {
        if (U.stats && U.stats.get) return Number(U.stats.get(k)) || 0;
        return 0;
    }

    /** 事件自己的出现条件（trigger.cond）是否满足 */
    function cond_ok(def) {
        const c = (def.trigger && def.trigger.cond) || null;
        if (!c) return true;
        for (const k in c) {
            if (/_min$/.test(k)) { if (res_now(k.slice(0, -4)) < Number(c[k])) return false; continue; }
            if (/_max$/.test(k)) { if (res_now(k.slice(0, -4)) > Number(c[k])) return false; continue; }
        }
        if (c.exam_month) {
            const m = (USTC_DATA.RULES && USTC_DATA.RULES.examMonth) || 6;
            const cal = U.minutes_to_calendar ? U.minutes_to_calendar(player().time.cur) : null;
            if (cal && cal.m !== m + 1) return false;      // 期末在“考试月”的下一个月
        }
        if (c.course_kw) {
            const c0 = current_course();
            if (!c0 || String(c0.name || "").indexOf(c.course_kw) < 0) return false;
        }
        if (c.year) {
            if ((player().plan && player().plan.year || 1) !== Number(c.year)) return false;
        }
        return true;
    }

    function ready(source, field) {
        const out = [];
        for (const d of (USTC_DATA.EVENTS || [])) {
            const t = d.trigger;
            if (!t || t.on !== source) continue;
            if (!(Number(t[field]) > 0)) continue;
            if (ev_cd[d.id] > 0) continue;
            if (!cond_ok(d)) continue;
            out.push(d);
        }
        return out;
    }

    function pick_weighted(list, field) {
        let sum = 0;
        for (const d of list) sum += Number(d.trigger[field]) || 0;
        if (!(sum > 0)) return list[0];
        let x = Math.random() * sum;
        for (const d of list) {
            x -= Number(d.trigger[field]) || 0;
            if (x <= 0) return d;
        }
        return list[list.length - 1];
    }

    function fire(def) {
        ev_cd[def.id] = Number((def.trigger && def.trigger.cooldown) || 0);
        ev_gap = EV_GAP;
        study_acc = 0;
        rest_acc = 0;
        play_event(def);
    }

    function tick_events(dt) {
        if (!(dt > 0)) return;
        for (const id in ev_cd) if (ev_cd[id] > 0) ev_cd[id] = Math.max(0, ev_cd[id] - dt);
        if (ev_gap > 0) ev_gap = Math.max(0, ev_gap - dt);
        if (ev_gap > 0 || event_busy()) return;
    }

    function roll_source(source, cap, acc_name, dt) {
        const list = ready(source, source === "rest" ? "per_second" : "per_second");
        if (!list.length) return false;
        let sum = 0;
        for (const d of list) sum += Number(d.trigger.per_second) || 0;
        if (Math.random() >= Math.min(cap, sum)) return false;
        fire(pick_weighted(list, "per_second"));
        return true;
    }

    /** 每帧调用（dt = 现实秒）：学习状态下每秒掷一次 */
    function event_tick(dt) {
        tick_events(dt);
        if (!(dt > 0) || ev_gap > 0 || event_busy()) { study_acc = 0; return; }
        const studying = U.stats && U.stats.is_studying && U.stats.is_studying();
        if (!studying) { study_acc = 0; return; }
        study_acc += dt;
        if (study_acc < 1) return;
        study_acc -= 1;
        roll_source("study", EV_RATE_CAP, "study_acc", dt);
    }

    /** 睡觉/冥想时每帧调用（dt = 现实秒） */
    function event_rest_tick(dt) {
        tick_events(dt);
        if (!(dt > 0) || ev_gap > 0 || event_busy()) { rest_acc = 0; return; }
        rest_acc += dt;
        if (rest_acc < 1) return;
        rest_acc -= 1;
        roll_source("rest", EV_REST_CAP, "rest_acc", dt);
    }

    /** 课程升级时调用：在能触发的候选里按 level_up 概率挑一个 */
    function on_level_up() {
        if (ev_gap > 0 || event_busy()) return;
        const list = ready("study", "level_up");
        if (!list.length) return;
        let sum = 0;
        for (const d of list) sum += Number(d.trigger.level_up) || 0;
        if (Math.random() >= Math.min(1, sum)) return;
        fire(pick_weighted(list, "level_up"));
    }

    function event_busy() { return playing || queue.length > 0; }
    function event_cd_left(id) {
        if (id) return Math.max(0, ev_cd[id] || 0);
        let m = 0;
        for (const k in ev_cd) m = Math.max(m, ev_cd[k] || 0);
        return m;
    }

    U.story = {
        play: play,
        check: check,
        tick: tick,
        seen: (id) => !!seen[id],
        reset: () => { for (const k of Object.keys(seen)) delete seen[k]; },
        busy: () => playing || queue.length > 0,
        list: () => (USTC_DATA.STORIES || []).slice(),
        // 供 welcome.js 复用的节奏配置与打字工具（两边共用一套速度/停顿）
        cfg: CFG,
        sleep: sleep,
        type_text: (el, text, cps) => type_line(el, text, cps),
        // 随机事件（剧情1 那种）
        event: play_event,
        event_tick: event_tick,
        event_rest_tick: event_rest_tick,
        on_level_up: on_level_up,
        event_busy: event_busy,
        event_cd: event_cd_left,
        list_events: () => (USTC_DATA.EVENTS || []).slice(),
    };
})();
