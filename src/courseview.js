// ★ 这是可以改的地方：在文件里搜「★」就能找到所有数值/规则的入口。
// ── courseview.js —— 课程图 + 选课弹窗 + 开始/停止学习 + 学年总结 ──
// 卡片大小与间距在文件开头的 CARD_SIZE / GAP_X / GAP_Y。
(function () {
    "use strict";

    if (!window.USTC || !window.USTC_DATA) {
        console.error("[courseview] 需要先加载 main.js / display.js / data.js");
        return;
    }
    const U = window.USTC;
    const D = window.USTC_DATA;
    if (U.courseview) return;

    // 卡片尺寸与间距（和 Preview 一致）
    // ★ 课程图卡片大小与间距（GAP_X / GAP_Y）
    const _LY = (window.USTC_DATA && USTC_DATA.LAYOUT) || {}; // ★ 尺寸都在 data.js 的 LAYOUT 里

    const CARD_SIZE = _LY.cardSize;
    const GAP_X = _LY.gapX;
    const GAP_Y = _LY.gapY;
    const PAD = _LY.pad;

    const SVG_NS = "http://www.w3.org/2000/svg";
    const GRADE_ORDER = ["F", "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+"];

    // 左上角的板块徽标（Preview 里只有“数”，这里四个板块各一个颜色）
    const SECTION_BADGE = {
        "数学板块": { text: "数", cls: "badge_mat" },
        "物理板块": { text: "物", cls: "badge_phy" },
        "专业板块": { text: "专", cls: "badge_pro" },
        "水课板块": { text: "水", cls: "badge_lib" },
    };

    // ============================================================
    // 课程数据：以 display.js 的课程表为准，再并入 data.js 的 term / intel / repeatable
    // ============================================================
    const FLAT = [];
    const BY_NAME = {};

    const EXTRA = {};
    for (const sec of D.COURSE_SECTIONS) {
        for (const c of sec.courses) {
            EXTRA[c.name] = {
                term: (c.term === 0 || c.term === 1) ? c.term : 0,
                intel: (typeof c.intel === "number") ? c.intel : 10,
                diff: c.diff || "",
                repeatable: !!c.repeatable,
                en: (typeof c.en === "number") ? c.en : undefined,   // ★ 单门精力消耗覆盖
            };
        }
    }

    const BASE = (typeof U.course_list === "function") ? U.course_list() : [];
    for (const c of BASE) {
        const ex = EXTRA[c.name] || {};
        const item = Object.assign({}, c, {
            term: (ex.term === 0 || ex.term === 1) ? ex.term : 0,
            intel: (typeof ex.intel === "number") ? ex.intel : 10,
            diff: ex.diff || "",
            repeatable: !!ex.repeatable,
            section: c.section || "",
        });
        if (typeof ex.en === "number") item.en = ex.en;   // ★ 单门精力消耗覆盖
        FLAT.push(item);
        BY_NAME[c.name] = item;
    }

    function all_courses() { return FLAT; }
    function course_by_name(n) { return BY_NAME[n] || null; }
    function short_name(n) { return D.COURSE_SHORT_NAMES[n] || n; }
    function courses_of(year) { return FLAT.filter(c => c.year === year); }

    // ============================================================
    // 存档字段
    // ============================================================
    function plan() {
        const p = U.player;
        if (!p.plan || typeof p.plan !== "object") p.plan = {};
        const pl = p.plan;
        if (typeof pl.year !== "number" || pl.year < 1) pl.year = 1;
        if (!Array.isArray(pl.picked)) pl.picked = [];
        if (typeof pl.confirmed !== "boolean") pl.confirmed = false;
        if (!Array.isArray(pl.revealed)) pl.revealed = [];
        return pl;
    }

    function record() {
        const p = U.player;
        if (!p.record || typeof p.record !== "object") p.record = {};
        U.player.record = p.record;
        return p.record;
    }

    // ============================================================
    // 判定
    // ============================================================
    function result_of(name) {
        const r = record()[name];
        if (!r) return null;
        if (typeof r === "string") return { grade: r, gpa: 0, lv: 0 };
        return r;
    }

    /** 这门课算不算“学过”（可以不再出现、前置可以用）。
     *  体育 / 形势与政策 / 大学生心理 是可以每年重选的水课：永远当作没学过。 */
    function is_passed(name) {
        const c = course_by_name(name);
        if (c && c.repeatable) return false;
        const r = result_of(name);
        if (!r || !r.grade) return false;
        return GRADE_ORDER.indexOf(r.grade) >= GRADE_ORDER.indexOf(D.PASS_GRADE);
    }

    function is_failed(name) {
        const c = course_by_name(name);
        if (c && c.repeatable) return false;
        const r = result_of(name);
        return !!(r && r.grade && !is_passed(name));
    }

    /** 这门课“学过没有”（有成绩记录，不管过没过）。
     *  选课界面只分三色，所以挂科的也算学过（卡片上会带 F 之类的评级）。
     *  体育 / 形势与政策 / 大学生心理 是每年都能重选的水课：永远当作没学过，
     *  这样新学年的选课界面里它们是灰色未学态，也不会挂上一年的评级。 */
    function is_studied(name) {
        const c = course_by_name(name);
        if (c && c.repeatable) return false;
        const r = result_of(name);
        return !!(r && r.grade);
    }

    /** 这门课“这一学年”是否已经出过成绩（可重选课只认本年度的记录）。 */
    function year_result_of(name) {
        const c = course_by_name(name);
        const r = result_of(name);
        if (!r || !r.grade) return null;
        if (c && c.repeatable) {
            return (r.year === plan().year) ? r : null;
        }
        return r;
    }

    function in_plan(name) { return plan().picked.indexOf(name) >= 0; }

    /** 前置满足：前置“学过”，或者这次已经把它选上了。 */
    // 先修课“上过”就算解锁（哪怕挂了）——否则一次挂科会把整条课程链永久锁死
    function prereq_ok(c) {
        if (!c || !c.req || !c.req.name) return true;
        return is_studied(c.req.name) || in_plan(c.req.name);
    }

    function intel_ok(c) {
        const need = U.stats ? U.stats.intel_need(c) : (c.intel || 0);
        const have = U.stats ? U.stats.get("intellect") : (U.player.resources ? U.player.resources.intellect : 0);
        return have >= need;
    }

    /** 能不能选：没学过、没选过、前置满足。**不限学年**——
     *  想的话可以第一天就把一整条课程路径点满，只是前置得按顺序来。 */
    // ★ 选课条件：没学过、没被选过、前置进过（想加限制改这里）
    function can_pick(c) {
        if (!c) return false;
        if (is_passed(c.name)) return false;
        if (in_plan(c.name)) return false;
        if (!prereq_ok(c)) return false;
        return true;
    }

    function pick_reason(c) {
        if (is_passed(c.name)) return "已学过";
        if (in_plan(c.name)) return "已选";
        if (!prereq_ok(c)) return "需要先修 " + c.req.name;
        return "";
    }

    function picked_credits() {
        let s = 0;
        for (const n of plan().picked) {
            const c = course_by_name(n);
            if (c) s += c.pts;
        }
        return s;
    }

    /** 本学年还需要多少学分（★ 超出往年要求的部分会结转，见 credits_earned）：
     *  累计要求 = 大一到大四每年要求之和；减去已经拿到手的学分就是今年要补的量。 */
    function credit_need() {
        const y = plan().year;
        let total = 0;
        for (let i = 1; i <= y; i++) {
            const q = D.CREDIT_REQ[i];
            if (q) total += (q[0] || 0) + (q[1] || 0);
        }
        const earned = (U.player && U.player.credits_earned) || 0;
        return Math.max(0, total - earned);
    }

    /** 往年结转过来的富余学分（显示用）。 */
    function credit_carry() {
        const earned = (U.player && U.player.credits_earned) || 0;
        let before = 0;
        for (let i = 1; i < plan().year; i++) {
            const q = D.CREDIT_REQ[i];
            if (q) before += (q[0] || 0) + (q[1] || 0);
        }
        return Math.max(0, earned - before);
    }

    function credit_ok() { return picked_credits() >= credit_need() - 1e-9; }

// ── 课程树：展开 / 收起 ──
    function roots() {
        return FLAT.filter(c => !c.req || !c.req.name);
    }

    function children_of(name) {
        return FLAT.filter(c => c.req && c.req.name === name);
    }

    function is_revealed(name) { return plan().revealed.indexOf(name) >= 0; }

    function reveal(name) {
        const pl = plan();
        if (pl.revealed.indexOf(name) >= 0) return false;
        pl.revealed.push(name);
        return true;
    }

    function collapse(name) {
        const pl = plan();
        const kids = children_of(name).map(k => k.name);
        const drop = [name].concat(kids);
        for (const k of kids) {
            for (const kk of children_of(k)) drop.push(kk.name);
        }
        pl.revealed = pl.revealed.filter(n => drop.indexOf(n) < 0);
    }

    // ★ 选课界面显示哪些课（根 + 已学过 + 已选 + 一层子节点）
    function visible_courses() {
        const base = {};
        for (const c of FLAT) {
            if (is_passed(c.name) || in_plan(c.name) || is_revealed(c.name)
                || !c.req || !c.req.name) base[c.name] = true;
        }
        const keep = {};
        for (const k in base) keep[k] = true;
        for (const c of FLAT) {
            if (c.req && c.req.name && base[c.req.name]) keep[c.name] = true;
        }
        return FLAT.filter(c => keep[c.name]);
    }

    function toggle_pick(name) {
        const c = course_by_name(name);
        if (!c) return false;
        const pl = plan();
        const i = pl.picked.indexOf(name);
        if (i >= 0) {
            pl.picked.splice(i, 1);
            return true;
        }
        if (!can_pick(c)) return false;
        pl.picked.push(name);
        return true;
    }

    function clear_picks() {
        plan().picked = [];
        render();
    }

// ── 课程图（主界面与选课界面共用） ──
    function el(tag, cls) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        return n;
    }

    function make_view(host, markerId, mode) {
        host.innerHTML = "";

        const viewport = el("div", "course_viewport");
        if (mode) viewport.classList.add("course_view_" + mode);
        const world = el("div", "course_world");
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("class", "course_edges");
        svg.innerHTML = '<defs><marker id="' + markerId + '" viewBox="0 0 10 10" refX="9" refY="5"'
            + ' markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
            + '<path d="M 0 0 L 10 5 L 0 10 z" fill="#91a3ba"/></marker></defs>';

        world.appendChild(svg);
        viewport.appendChild(world);
        host.appendChild(viewport);

        const st = { host, viewport, world, svg, markerId, nodes: {}, x: 0, y: 0, scale: 1, sig: "" };
        bind_view(st);
        return st;
    }

    function apply_transform(st) {
        st.world.style.transform = "translate(" + st.x + "px," + st.y + "px) scale(" + st.scale + ")";
        st.viewport.classList.toggle("zoomed-out", st.scale < 0.65);
    }

    function bind_view(st) {
        let dragging = false, lastX = 0, lastY = 0;

        st.viewport.addEventListener("wheel", (e) => {
            e.preventDefault();
            const old = st.scale;
            const next = Math.min(1.8, Math.max(0.35, old * Math.exp(-Math.sign(e.deltaY) * 0.14)));
            if (next === old) return;
            const rect = st.viewport.getBoundingClientRect();
            const px = e.clientX - rect.left, py = e.clientY - rect.top;
            st.x = px - (px - st.x) * (next / old);
            st.y = py - (py - st.y) * (next / old);
            st.scale = next;
            apply_transform(st);
        }, { passive: false });

        st.viewport.addEventListener("pointerdown", (e) => {
            if (e.target.closest && e.target.closest(".course_card")) return;
            dragging = true;
            lastX = e.clientX; lastY = e.clientY;
            st.viewport.setPointerCapture && st.viewport.setPointerCapture(e.pointerId);
            st.viewport.classList.add("panning");
        });
        st.viewport.addEventListener("pointermove", (e) => {
            if (!dragging) return;
            st.x += e.clientX - lastX;
            st.y += e.clientY - lastY;
            lastX = e.clientX; lastY = e.clientY;
            apply_transform(st);
        });
        const stop = () => { dragging = false; st.viewport.classList.remove("panning"); };
        st.viewport.addEventListener("pointerup", stop);
        st.viewport.addEventListener("pointercancel", stop);
        st.viewport.addEventListener("lostpointercapture", stop);
    }

    function layout_tree(list) {
        const inSet = {};
        for (const c of list) inSet[c.name] = true;

        const depth = {};
        const depth_of = (c, guard) => {
            if (depth[c.name] !== undefined) return depth[c.name];
            guard = guard || {};
            if (guard[c.name]) return 0;
            guard[c.name] = true;
            const p = (c.req && c.req.name && inSet[c.req.name]) ? BY_NAME[c.req.name] : null;
            const d = p ? depth_of(p, guard) + 1 : 0;
            depth[c.name] = d;
            return d;
        };

        const order = [];
        const seen = {};
        const walk = (c) => {
            if (seen[c.name]) return;
            seen[c.name] = true;
            depth_of(c);
            order.push(c);
            for (const k of list) {
                if (k.req && k.req.name === c.name) walk(k);
            }
        };
        for (const c of list) if (!c.req || !c.req.name || !inSet[c.req.name]) walk(c);
        for (const c of list) walk(c);   // 兜底：环或者孤立的课也要画出来

        const rows = {};
        const pos = {};
        let maxCol = 0, maxRow = 0;
        for (const c of order) {
            const col = depth[c.name] || 0;
            const row = rows[col] || 0;
            rows[col] = row + 1;
            pos[c.name] = { left: PAD + col * GAP_X, top: PAD + row * GAP_Y };
            if (col > maxCol) maxCol = col;
            if (row > maxRow) maxRow = row;
        }
        return { pos, maxCol, maxRow };
    }

    function badge_of(c) {
        const b = SECTION_BADGE[c.section];
        if (!b) return null;
        const s = el("span", "math_badge " + b.cls);
        s.textContent = b.text;
        s.title = c.section;
        return s;
    }

    function build_cards(st, list, opts) {
        // 箭头是 svg 里的 <path>，world.innerHTML="" 不会清掉它们，要单独清
        const defs = st.svg.querySelector("defs");
        st.svg.innerHTML = "";
        if (defs) st.svg.appendChild(defs);

        st.world.innerHTML = "";
        st.world.appendChild(st.svg);
        st.nodes = {};

        if (!list.length) {
            const empty = el("div", "course_empty");
            empty.textContent = opts.emptyText || "这里还没有课。";
            st.world.appendChild(empty);
            st.world.style.width = "100%";
            st.world.style.height = "100%";
            st.svg.setAttribute("width", "0");
            st.svg.setAttribute("height", "0");
            apply_transform(st);
            return;
        }

        const { pos, maxCol, maxRow } = layout_tree(list);
        const width = PAD * 2 + maxCol * GAP_X + CARD_SIZE;
        const height = PAD * 2 + maxRow * GAP_Y + CARD_SIZE;
        st.world.style.width = width + "px";
        st.world.style.height = height + "px";
        st.svg.setAttribute("width", width);
        st.svg.setAttribute("height", height);

        for (const c of list) {
            const p = pos[c.name];
            if (!p) continue;

            const card = el("button", "course_card");
            card.type = "button";
            card.style.left = p.left + "px";
            card.style.top = p.top + "px";
            card.title = c.name;

            const badge = badge_of(c);
            if (badge) card.appendChild(badge);

            const name = el("span", "card_name");
            name.textContent = short_name(c.name);
            const grade = el("span", "card_grade");
            const state = el("span", "card_state");
            const track = el("span", "card_track");
            const fill = el("span");
            track.appendChild(fill);

            card.appendChild(name);
            card.appendChild(grade);
            card.appendChild(state);
            card.appendChild(track);
            card.onclick = () => opts.onClick(c);
            if (opts.onDblClick) card.ondblclick = (ev) => opts.onDblClick(c, !!(ev && ev.shiftKey));

            st.world.appendChild(card);
            st.nodes[c.name] = { c, card, name, grade, state, fill, pos: p };
        }

        for (const c of list) {
            const node = st.nodes[c.name];
            if (!node) continue;
            if (!c.req || !c.req.name) continue;
            const parent = st.nodes[c.req.name];
            if (!parent) continue;
            const x1 = parent.pos.left + CARD_SIZE, y1 = parent.pos.top + CARD_SIZE / 2;
            const x2 = node.pos.left, y2 = node.pos.top + CARD_SIZE / 2;
            const mx = (x1 + x2) / 2;
            const path = document.createElementNS(SVG_NS, "path");
            path.setAttribute("d", "M " + x1 + " " + y1 + " C " + mx + " " + y1 + ", " + mx + " " + y2 + ", " + x2 + " " + y2);
            path.setAttribute("marker-end", "url(#" + st.markerId + ")");
            st.svg.appendChild(path);
        }

        if (!st.fitted) {
            st.fitted = true;
            const vh = st.viewport.clientHeight || 0;
            st.scale = (vh > 0 && height > vh - 6) ? Math.max(0.6, (vh - 6) / height) : 1;
            st.x = 0;
            st.y = 0;
        }
        apply_transform(st);
    }

    function grade_band(grade) {
        if (!grade) return "";
        if (grade === "F") return "f";
        if (grade[0] === "D") return "d";
        if (grade[0] === "C") return "c";
        if (grade[0] === "B") return "b";
        if (grade === "A-") return "a-minus";
        if (grade === "A") return "a";
        if (grade === "A+") return "a-plus";
        return "";
    }

    function grade_of(c, lv, year) {
        if (typeof U.grade_of_course === "function") return U.grade_of_course(c, lv, year);
        return { name: "F", gpa: 0 };
    }

// ── 主界面课程图 ──
    let study = null;
    let built = false;
    let selected_card = null;

    function shown_courses() {
        const pl = plan();
        if (!pl.confirmed) return [];
        const out = [];
        for (const n of pl.picked) {
            const c = course_by_name(n);
            if (c) out.push(c);
        }
        return out;
    }

    function load_graph() {
        const board = document.getElementById("course_board");
        if (!board) return;

        board.innerHTML = "";
        const tools = el("div", "course_map_tools");
        const reset = el("button", "map_reset");
        reset.type = "button";
        reset.textContent = "复位视图";
        tools.appendChild(reset);
        const hint = el("span", "map_hint");
        hint.textContent = "双击课程开始学习 · Shift+双击设为副课（需“一心二用”）· 滚轮缩放 · 拖动空白处平移";
        tools.appendChild(hint);
        board.appendChild(tools);

        const host = el("div");
        host.id = "course_view_host";
        board.appendChild(host);

        // 学习模式（摆烂 / 轻松 / 认真 / 深度 / 疯狂）：放在课程视图下方
        const modes = el("div", "study_modes");
        modes.id = "study_modes";
        for (const m of (D.STUDY_MODES || [])) {
            const b = el("button", "mode_btn");
            b.type = "button";
            b.dataset.key = m.key;
            b.textContent = m.name;
            b.title = m.desc || "";
            b.onclick = () => set_mode(m.key);
            modes.appendChild(b);
        }
        board.appendChild(modes);

        // 学习开关 + 休息 + 冥想：放在课程视图下方。点了才加速，不再自动进入学习。
        const bar = el("div", "course_study_bar");
        bar.innerHTML = '<button type="button" class="study_toggle" id="study_toggle">开始学习</button>'
            + '<button type="button" class="act_btn" id="rest_button">休息</button>'
            + '<button type="button" class="act_btn" id="meditate_button">冥想</button>'
            + '<button type="button" class="act_btn" id="grad_jump">跳到毕业那天</button>'
            + '<span class="study_now" id="study_now"></span>';
        board.appendChild(bar);

        // 背包：商城买的消耗品在这里点着用
        const inv = el("div", "inventory_bar");
        inv.id = "inventory_bar";
        board.appendChild(inv);

        const detail = el("div", "course_detail");
        detail.id = "course_detail";
        detail.textContent = "点一张卡片看详情。";
        // 详情放到右栏的 #course_detail_host 里；没有这个容器时退回课程图下方
        const detail_host = document.getElementById("course_detail_host");
        if (detail_host) detail_host.innerHTML = "";
        (detail_host || board).appendChild(detail);

        study = make_view(host, "course_arrow", "study");
        bar.querySelector("#study_toggle").onclick = toggle_study;
        bar.querySelector("#rest_button").onclick = () => open_sleep("rest");
        bar.querySelector("#meditate_button").onclick = () => open_sleep("meditate");
        bar.querySelector("#grad_jump").onclick = jump_to_graduation;
        reset.onclick = () => {
            if (!study) return;
            study.x = 0; study.y = 0; study.scale = 1;
            apply_transform(study);
        };
        built = true;
        render_study(true);
    }

    // ============================================================
    // 学习开关（开始 / 停止）
    // ============================================================
    /** 是否正在学习：只有它为 true 时时间才加速、经验才增长。 */
    function is_studying() {
        return !!(U.player.study && U.player.study.active);
    }

    function set_studying(on) {
        const p = U.player;
        p.study = p.study || {};
        p.study.active = !!on;
        //立刻反映到流速上，不等下一帧
        if (p.time && p.time.auto) {
            const sp = U.SPEED || { idle: 6, action: 240 };
            p.time.spd = p.study.active ? sp.action : sp.idle;
        }
        if (U.save_to_local) U.save_to_local();
        // ★ 开始 / 结束学习时随机播一句（句子写在 src/data.js 的 TEXT.study_start / TEXT.study_stop）
    }

    /** 开始学习：没指定课程时，优先当前选中，其次本学年已选的第一门。
     *  as_second = true 时设成副课（需要“一心二用”升级），Shift+双击触发。 */
    // 开始学一门课。as_extra = true 表示 shift+双击：塞进「副课」槽位
    //   副课槽：course.second（一心二用）→ course.third（一心三用，需要 parallel ≥ 2）
    //   再 shift+双击 同一门课 = 把它从副课里拿掉
    function start_course(name, as_extra) {
        const p = U.player;
        p.course = p.course || { selected: "", second: "", third: "" };
        const par = (U.stats && U.stats.upgrade_mul) ? U.stats.upgrade_mul("parallel") : 0;

        if (as_extra) {
            if (!name || par < 1) return false;
            if (p.course.second === name) { p.course.second = ""; }
            else if (p.course.third === name) { p.course.third = ""; }
            else if (!p.course.second) { p.course.second = name; }
            else if (par >= 2) { p.course.third = name; }
            else { p.course.second = name; }
            set_studying(true);
            render();
            return true;
        }
        if (name) {
            p.course = p.course || {};
            if (p.course.selected !== name) {
                p.course.selected = name;
                if (U.reload_courses) U.reload_courses();
            }
        }
        if (!p.course || !p.course.selected) return false;
        // 情绪太差时可能拒绝学习（概率见 stats.js 的 refuse_prob）
        if (U.stats && U.stats.can_study && !U.stats.can_study()) {
            render();
            return false;
        }
        set_studying(true);
        render();
        return true;
    }

    function toggle_study() {
        if (is_studying()) {
            set_studying(false);
            render();
            return;
        }
        const p = U.player;
        let name = (p.course && p.course.selected) || null;
        if (!name || !in_plan(name)) name = plan().picked[0] || null;
        if (!name) return;
        start_course(name);
    }

    function study_state_text(c) {
        const cc = U.player.course || {};
        const sel = cc.selected === c.name;
        const extra = cc.second === c.name || cc.third === c.name;
        if (sel && is_studying()) return "学习中";
        if (extra && is_studying()) return "副课";
        if (sel || extra) return "已选";
        if (in_plan(c.name)) return "已选";
        if (is_studied(c.name)) return "已学过";
        return "";
    }

    // ============================================================
    // 学习模式（按钮在课程图下方）
    // ============================================================
    function set_mode(key) {
        const p = U.player;
        p.study = p.study || {};
        const eff = U.stats && U.stats.effective_mode ? U.stats.effective_mode() : null;
        if (eff && eff.forced) return; // 摆烂是强制的，点别的没用
        p.study.mode = key;
        if (U.save_to_local) U.save_to_local();
        render();
    }

    function render_modes() {
        const box = document.getElementById("study_modes");
        if (!box) return;
        const p = U.player;
        const cur = (p.study && p.study.mode) || "normal";
        const forced = (U.stats && U.stats.effective_mode) ? !!U.stats.effective_mode().forced : false;
        // 未解锁的模式不显示；解锁过的记进 study.unlocked，以后不会再隐藏
        const unlocked = (U.stats && U.stats.unlocked_modes) ? U.stats.unlocked_modes() : ["normal"];
        const list = (D.STUDY_MODES || []).filter(m => unlocked.indexOf(m.key) >= 0);
        const sig = list.map(m => m.key).join(",");
        if (box.dataset.sig !== sig) {
            box.dataset.sig = sig;
            box.innerHTML = list.map(m =>
                '<button type="button" class="mode_btn" data-key="' + m.key + '" title="'
                + String(m.desc || "").replace(/"/g, "&quot;") + '">' + m.name + "</button>"
            ).join("");
        }
        for (const btn of box.children) {
            btn.onclick = () => set_mode(btn.dataset.key);
            btn.classList.toggle("on", !forced && btn.dataset.key === cur);
            btn.disabled = forced;
        }
    }

    // ============================================================
    // 背包（消耗品）
    // ============================================================
    function render_inventory() {
        const bar = document.getElementById("inventory_bar");
        if (!bar) return;
        const inv = U.player.inventory || {};
        const list = (D.CONSUMABLES || []).filter(c => (inv[c.id] || 0) > 0);
        // 内容没变就不要重建 DOM：render() 每帧都会走到这里，
        // 每帧换掉按钮节点会让真实鼠标的“按下→抬起”落在两个不同元素上，click 永远不会触发。
        const sig = list.map(c => c.id + "×" + (inv[c.id] || 0)).join("|");
        if (bar.dataset.sig === sig) return;
        bar.dataset.sig = sig;
        if (!list.length) {
            bar.innerHTML = '<span class="inv_empty">背包是空的：在【商城】买消耗品，回到这里点着用</span>';
            return;
        }
        bar.innerHTML = '<span class="inv_label">背包</span>' + list.map(c =>
            '<button type="button" class="inv_item" title="' + String(c.desc || "").replace(/"/g, "&quot;") + '"'
            + ' onclick="USTC.use_consumable(\'' + c.id + '\')">'
            + c.name + ' ×' + (inv[c.id] || 0) + '</button>'
        ).join("");
    }

    // ============================================================
    // 睡觉 / 休息 / 冥想 / 昏迷
    // ============================================================
    let sleep_raf = 0;
    let sleep_last = 0;

    function energy_pct() {
        const st = U.stats;
        if (!st) return 0;
        const max = st.energy_max ? st.energy_max() : 100;
        return max > 0 ? Math.max(0, Math.min(100, st.get("energy") / max * 100)) : 0;
    }

    function paint_ring() {
        const p = U.player;
        const kind = (p.rest && p.rest.kind) || "rest";
        const st = U.stats;
        // 睡觉 / 昏迷看精力；冥想看压力
        // 外环永远是精力（睡觉回、冥想耗）
        const pct = energy_pct();
        const fill = document.getElementById("rest_fill");
        if (fill) fill.style.setProperty("--p", pct.toFixed(1));
        const txt = document.getElementById("rest_pct");
        if (txt) txt.textContent = Math.round(pct) + "%";
        // 环里面：冥想时竖条的高度与文字都表示压力百分比
        const inner = document.getElementById("rest_inner");
        const bar = document.getElementById("rest_bar_fill");
        if (kind === "meditate") {
            const sv = st ? Math.max(0, Math.min(100, st.get("stress"))) : 0;
            if (inner) inner.textContent = "压力 " + Math.round(sv) + "%";
            if (bar) bar.style.height = sv.toFixed(1) + "%";
        } else {
            if (inner) inner.textContent = "";
            if (bar) bar.style.height = "0%";
        }
    }

    function sleep_loop(ts) {
        const p = U.player;
        if (!p.rest || !p.rest.active) { sleep_raf = 0; sleep_last = 0; return; }
        const dt = sleep_last ? Math.min(0.2, (ts - sleep_last) / 1000) : 0;
        sleep_last = ts;
        if (dt > 0 && U.stats && U.stats.rest_tick) U.stats.rest_tick(dt, p.rest.kind);
        if (dt > 0 && U.story && U.story.event_rest_tick) U.story.event_rest_tick(dt);
        paint_ring();
        const e = U.stats ? U.stats.get("energy") : 0;
        const max = (U.stats && U.stats.energy_max) ? U.stats.energy_max() : 100;
        const done = (p.rest.kind === "meditate") ? (e <= 5.5) : (e >= max - 0.5);
        if (done) { close_sleep(); return; }
        sleep_raf = requestAnimationFrame(sleep_loop);
    }

    /** 进入睡觉界面：rest = 回精力，meditate = 耗精力降压力，coma = 昏迷。 */
    function open_sleep(kind) {
        const p = U.player;
        if (p.rest && p.rest.active) return;
        if (!U.stats) return;
        if (kind === "rest" && U.stats.get("energy") >= (U.stats.energy_max ? U.stats.energy_max() : 100) - 0.5) return;

        if (is_studying()) set_studying(false);
        p.paused = false;   // 睡觉/冥想时时间照常流动（和学习同流速）
        p.rest = { active: true, kind: kind };

        if (kind === "coma") {
            p.coma = p.coma || {};
            p.coma.asleep = true;
            p.coma.timer = 0;
            if (U.fx && U.fx.edge) U.fx.edge(true);
        }
        const ov = document.getElementById("rest_overlay");
        if (ov) {
            ov.classList.remove("sleep", "meditate", "coma");
            ov.classList.add(kind === "meditate" ? "meditate" : kind === "coma" ? "coma" : "sleep");
            ov.classList.add("on");
            // 点一下屏幕可以提前结束（昏迷除外：昏迷必须睡到精力回满）
            ov.onclick = () => { if (kind !== "coma") close_sleep(); };
        }
        document.body.classList.add("sleeping");
        const hint = document.getElementById("rest_hint");
        if (hint) {
            hint.textContent = kind === "meditate" ? "压力降到 0 或精力耗尽后自动结束"
                : kind === "coma" ? "昏迷中……精力回满后醒来"
                : "精力回满后自动醒来";
        }
        paint_ring();
        sleep_last = 0;
        if (!sleep_raf) sleep_raf = requestAnimationFrame(sleep_loop);
        render();
    }

    function close_sleep() {
        const p = U.player;
        const kind = (p.rest && p.rest.kind) || "";
        sleep_raf = 0;
        sleep_last = 0;
        if (U.stats && U.stats.wake_up) U.stats.wake_up();
        if (p.coma) { p.coma.asleep = false; p.coma.timer = 0; }
        if (U.fx && U.fx.edge && kind === "coma") U.fx.edge(false);
        p.paused = false;
        const ov = document.getElementById("rest_overlay");
        if (ov) {
            ov.classList.remove("on");
            // 淡出 .9s 内保留“冥想/昏迷/睡觉”的样式，否则关掉的一瞬间会变回三个 Z
            const keep = kind || "sleep";
            setTimeout(() => {
                if (!ov.classList.contains("on")) ov.classList.remove("sleep", "meditate", "coma");
            }, 1000);
        }
        document.body.classList.remove("sleeping");
        // ★ 睡醒 / 昏迷醒来 / 冥想结束各播一句（TEXT.wake / TEXT.coma_wake / TEXT.meditate_end）
        if (U.text && U.text.pick) {
            const g = kind === "coma" ? "coma_wake" : (kind === "meditate" ? "meditate_end" : "wake");
            U.text.pick(g, { speaker: kind === "coma" ? "清醒" : "醒来" });
        }
        render();
    }

    /** 精力归零 2 秒后由 main.js 调用：强制黑屏进入昏迷。 */
    function force_sleep() {
        const p = U.player;
        if (p.rest && p.rest.active) return;
        open_sleep("coma");
    }

    /** 学习视图下方那一行：开始/停止按钮 + 当前状态。 */
    // 大四期末结算后到毕业那天之间是一段空窗期：给一个按钮直接跳到毕业时刻
    function grad_blank_window() {
        const p = U.player;
        if (!plan().confirmed || plan().year < 4) return false;
        if (U.is_run_over && U.is_run_over()) return false;
        const ex = p.exam || {};
        if ((ex.settled || 0) < 4) return false;          // 大四期末还没考完
        const limit = U.graduation_minute ? U.graduation_minute() : 0;
        if (!limit) return false;
        return p.time.cur < limit;
    }

    function jump_to_graduation() {
        if (!grad_blank_window()) return;
        U.player.time.cur = U.graduation_minute();
        if (U.save_to_local) U.save_to_local();
        render();
        if (U.renderGame) U.renderGame(0.02);
    }

    function render_study_bar() {
        const btn = document.getElementById("study_toggle");
        const now = document.getElementById("study_now");
        const sel = (U.player.course && U.player.course.selected) || "";
        const on = is_studying();
        if (btn) {
            btn.textContent = on ? "停止学习" : "开始学习";
            btn.classList.toggle("on", on);
            btn.disabled = !on && (!plan().confirmed || !plan().picked.length);
        }
        const gj = document.getElementById("grad_jump");
        if (gj) gj.style.display = grad_blank_window() ? "" : "none";
        if (now) {
            if (on) now.textContent = "学习中：" + (sel ? short_name(sel) : "—") + "（1 秒 = 4 小时）";
            else if (sel) now.textContent = "已选中：" + short_name(sel) + "（点“开始学习”或双击卡片）";
            else now.textContent = "还没有选课";
        }
    }

    function render_study(force) {
        if (!study || !built) return;
        const list = shown_courses();
        const sig = "s|" + list.map(c => c.name).join("|");
        if (force || sig !== study.sig) {
            study.sig = sig;
            build_cards(study, list, {
                emptyText: "本学年还没有选课。",
                onClick: (c) => select_card(c.name),
                onDblClick: (c, shift) => start_course(c.name, shift),
            });
        }

        for (const c of list) {
            const node = study.nodes[c.name];
            if (!node) continue;

            const r = year_result_of(c.name);
            let grade = (r && r.grade) ? r.grade : "";
            if (!grade && U.course_progress) {
                try {
                    const p = U.course_progress(c);
                    if (p.lv > 0) grade = grade_of(c, p.lv).name;
                } catch (err) { grade = ""; }
            }
            node.grade.textContent = grade;
            const band = grade_band(grade);
            if (band) node.card.dataset.gradeBand = band;
            else delete node.card.dataset.gradeBand;

            node.state.textContent = study_state_text(c);

            // 进度条：每门课都显示它自己的进度（不再只有“正在学”的那门）
            let pct = 0;
            if (U.course_progress) {
                try {
                    const p = U.course_progress(c);
                    const need = U.exp_need ? U.exp_need(c, p.lv) : 1;
                    pct = (need > 0 && Number.isFinite(need)) ? Math.min(100, p.exp / need * 100) : 0;
                } catch (err) { pct = 0; }
            }
            node.fill.style.width = pct + "%";
            node.card.dataset.pct = pct.toFixed(0);

            const cc = U.player.course || {};
            const on = (cc.selected === c.name || cc.second === c.name || cc.third === c.name);
            node.card.classList.toggle("selected", on);
            node.card.classList.toggle("studying", on && is_studying());
            node.card.classList.toggle("passed", is_passed(c.name));
            node.card.classList.toggle("failed", is_failed(c.name));
        }
        render_detail();
        render_study_bar();
        render_modes();
        render_inventory();
    }

    function select_card(name) {
        selected_card = name;
        if (in_plan(name)) {
            U.player.course.selected = name;
            if (U.reload_courses) U.reload_courses();
        }
        render();
    }

    function render_detail() {
        if (!study) return;
        const box = document.getElementById("course_detail");
        if (!box) return;
        const c = selected_card ? course_by_name(selected_card) : null;
        if (!c) { box.textContent = "点一张卡片看详情。"; return; }

        const lines = [];
        lines.push(c.name + "  ·  " + D.YEAR_NAME[c.year - 1] + D.TERM_NAME[c.term] + "  ·  " + fmt(c.pts) + " 学分");
        lines.push("智力要求：" + fmt(c.intel || 0)
            + (intel_ok(c) ? "" : "（不足，效率 " + intel_factor_text(c) + "）")
            + "　难度：" + (c.diff || "—"));
        if (D.course_energy_cost) {
            // 精力消耗现在是“每游戏小时”，数字太小，所以按 100 小时折算显示
            const cost100 = Math.max(1, Math.round(D.course_energy_cost(c) * 100));
            lines.push("精力消耗：约 " + cost100 + " / 100 游戏小时（学习时）");
        }
        lines.push("前置：" + (c.req && c.req.name ? c.req.name : "无"));
        lines.push("效果：" + (c.effect || "—"));
        const r = year_result_of(c.name);
        if (r && r.grade) lines.push("评级：" + r.grade);
        if (U.player.course && U.player.course.selected === c.name && U.course_progress) {
            try {
                const p = U.course_progress(c);
                lines.push("Lv." + p.lv + "　经验 " + fmt(p.exp) + " / " + fmt(U.exp_need ? U.exp_need(c, p.lv) : 0));
            } catch (err) { /* 忽略 */ }
        }
        if (in_plan(c.name) && U.player.course && U.player.course.selected === c.name) {
            lines.push(is_studying() ? "正在学习（点下方按钮或双击卡片可停止）"
                                     : "已选中但没在学（点“开始学习”或双击卡片）");
        }
        box.textContent = lines.join("\n");
    }

// ── 选课界面（整页盖住，不是选项卡） ──
    let pick_ui = null;
    let pick_view = null;

    function build_pick_ui() {
        const ov = el("div", "overlay");
        ov.id = "pick_overlay";
        ov.innerHTML = ''
            + '<div class="ov_panel ov_wide">'
            + '  <div class="ov_head">'
            + '    <span class="ov_title" id="pick_title">选课</span>'
            + '    <span class="ov_credit" id="pick_credit">学分 0 / 0</span>'
            + '  </div>'
            + '  <div class="ov_hint" id="pick_hint">绿 = 已经学过，蓝 = 这次选中，灰 = 还没学。'
            + '点一下选中（同时露出它的后续课程），再点一下取消。不限学年，可以顺着一条路径一路点下去。</div>'
            + '  <div id="pick_view" class="pick_view"></div>'
            + '  <div class="ov_actions">'
            + '    <button type="button" class="ov_btn" id="pick_clear">清空</button>'
            + '    <button type="button" class="ov_btn ov_primary" id="pick_confirm">确认选课</button>'
            + '  </div>'
            + '</div>';
        document.body.appendChild(ov);

        pick_ui = {
            ov: ov,
            title: ov.querySelector("#pick_title"),
            credit: ov.querySelector("#pick_credit"),
            host: ov.querySelector("#pick_view"),
            clear: ov.querySelector("#pick_clear"),
            confirm: ov.querySelector("#pick_confirm"),
        };
        pick_ui.clear.onclick = clear_picks;
        pick_ui.confirm.onclick = confirm_picks;

        pick_view = make_view(pick_ui.host, "pick_arrow", "pick");
    }

    function show_pick() {
        if (!pick_ui) build_pick_ui();
        pick_ui.ov.classList.add("open");
        pause_game();
        render_pick(true);
    }

    function hide_pick() {
        if (pick_ui) pick_ui.ov.classList.remove("open");
    }

    function pick_visible() {
        return !!(pick_ui && pick_ui.ov.classList.contains("open"));
    }

    function on_pick_card(c) {
        if (!c) return;
        if (is_passed(c.name)) {
            if (is_revealed(c.name)) collapse(c.name);
            else reveal(c.name);
            render_pick(true);
            return;
        }
        if (in_plan(c.name)) {
            toggle_pick(c.name);
            collapse(c.name);
            render_pick(true);
            return;
        }
        if (can_pick(c)) {
            toggle_pick(c.name);
            reveal(c.name);
            render_pick(true);
        }
    }

    function pick_state_text(c) {
        if (in_plan(c.name)) return "已选";
        if (is_passed(c.name)) return "已学过";
        if (is_studied(c.name)) return "挂科 · 可重修";
        const why = pick_reason(c);
        if (why) return why;
        return c.pts + " 学分";
    }

    function render_pick(force) {
        if (!pick_ui || !pick_view) return;
        const pl = plan();

        pick_ui.title.textContent = D.YEAR_NAME[pl.year - 1] + " · 选课";
        pick_ui.credit.textContent = "学分 " + fmt(picked_credits()) + " / " + fmt(credit_need())
            + (credit_carry() > 0 ? "（往年结余 " + fmt(credit_carry()) + "）" : "");
        pick_ui.credit.classList.toggle("bad", !credit_ok());
        pick_ui.confirm.disabled = !credit_ok();
        pick_ui.confirm.classList.toggle("disabled", !credit_ok());

        const list = visible_courses();
        const sig = "p|" + list.map(c => c.name + (in_plan(c.name) ? "*" : "")).join("|");
        if (force || sig !== pick_view.sig) {
            pick_view.sig = sig;
            build_cards(pick_view, list, {
                emptyText: "没有可以选的课。",
                onClick: on_pick_card,
            });
        }

        for (const c of list) {
            const node = pick_view.nodes[c.name];
            if (!node) continue;

            // 只有三种颜色：学过且通过（绿）/ 选定（蓝）/ 其余（灰，含挂科可重修）。
            const picked = in_plan(c.name);
            const studied = is_studied(c.name);
            const passed = is_passed(c.name);

            // 可重选的课（体育/政治/心理）不挂评级，永远显示成“没学过”。
            node.grade.textContent = studied ? ((result_of(c.name) || {}).grade || "") : "";

            node.state.textContent = pick_state_text(c);

            node.fill.style.width = studied ? "100%" : (picked ? "100%" : "0%");
            node.card.classList.toggle("state_passed", passed && !picked);
            node.card.classList.toggle("state_picked", picked);
            node.card.classList.toggle("state_unlearned", !passed && !picked);
            node.card.classList.toggle("blocked", !picked && !can_pick(c));
        }
    }

    function confirm_picks() {
        const pl = plan();
        if (!credit_ok()) return false;
        pl.confirmed = true;
        U.player.year_courses = U.player.year_courses || {};
        U.player.year_courses[pl.year] = pl.picked.slice();
        if (pl.picked.length && !(U.player.course && U.player.course.selected)) {
            U.player.course.selected = pl.picked[0];
        }
        U.player.study = U.player.study || {};
        U.player.study.active = false;
        if (U.reload_courses) U.reload_courses();
        if (U.save_to_local) U.save_to_local();
        hide_pick();
        resume_game();
        render();
        return true;
    }

// ── 暂停 / 恢复（选课与总结界面弹出时游戏停下来） ──
    function pause_game() {
        const p = U.player;
        if (!p) return;
        if (!p.__paused_by_overlay) {
            p.__paused_by_overlay = true;
            p.__paused_before = p.paused;
        }
        p.paused = true;
        p.time.spd = 0;
    }

    function resume_game() {
        const p = U.player;
        if (!p || !p.__paused_by_overlay) return;
        p.paused = !!p.__paused_before;
        delete p.__paused_by_overlay;
        delete p.__paused_before;
        //恢复流速：按“是否真的在学”决定，而不是按有没有选过课
        if (p.time && p.time.auto) {
            const sp = U.SPEED || { idle: 6, action: 240 };
            p.time.spd = is_studying() ? sp.action : sp.idle;
        }
        if (U.renderGame) U.renderGame(0.02);
    }

    // ============================================================
    // 学年总结界面
    // ============================================================
    let sum_ui = null;

    function build_summary_ui() {
        const ov = el("div", "overlay");
        ov.id = "summary_overlay";
        ov.innerHTML = ''
            + '<div class="ov_panel ov_narrow">'
            + '  <div class="ov_head"><span class="ov_title" id="sum_title">学年总结</span></div>'
            + '  <div class="sum_body" id="sum_body"></div>'
            + '  <div class="ov_actions"><button type="button" class="ov_btn ov_primary" id="sum_next">继续</button></div>'
            + '</div>';
        document.body.appendChild(ov);
        sum_ui = {
            ov: ov,
            title: ov.querySelector("#sum_title"),
            body: ov.querySelector("#sum_body"),
            next: ov.querySelector("#sum_next"),
        };
        sum_ui.next.onclick = next_year;
    }

    /** 学年结算：把这一学年的成绩写进 record，并准备总结内容。 */
    function settle_year() {
        const pl = plan();
        const y = pl.year;
        const ex = U.player.exam = U.player.exam || {};
        ex.results = ex.results || {};

        // display.js 的 settle_exams() 会在跨学年时自动冻结成绩；
        // 如果它还没跑（比如读档后直接到结算点），这里补一份。
        if (!ex.results[y - 1]) {
            const snap = {};
            for (const name of pl.picked) {
                const c = course_by_name(name);
                if (!c) continue;
                const lv = U.course_progress ? U.course_progress(c).lv : 0;
                const g = grade_of(c, lv, y - 1);
                snap[name] = { grade: g.name, gpa: g.gpa, lv: lv };
            }
            ex.results[y - 1] = snap;
            ex.settled = Math.max(ex.settled || 0, y);
        }

        const snap = ex.results[y - 1] || {};
        let pass = 0, fail = 0, pts = 0, gpaSum = 0;
        const names = Object.keys(snap);
        for (const name of names) {
            const r = snap[name];
            // year 用来区分“可重选课”的年度成绩：上一年的评级不会带到新学年。
            record()[name] = { grade: r.grade, gpa: r.gpa, lv: r.lv, year: y };
            const c = course_by_name(name);
            if (!c) continue;
            if (r.grade === "F") { fail += c.pts; } else { pass += c.pts; }
            pts += c.pts;
            gpaSum += c.pts * (typeof r.gpa === "number" ? r.gpa : 0);
        }
        // ★ 本年通过的学分累计进 credits_earned：超出当年要求的部分自动结转给下一学年
        const p = U.player;
        p.credits_earned = (p.credits_earned || 0) + pass;
        return { year: y, names: names, snap: snap, pass: pass, fail: fail, pts: pts,
                 gpa: pts > 0 ? gpaSum / pts : null };
    }

    function show_summary(info) {
        if (!sum_ui) build_summary_ui();
        sum_ui.title.textContent = D.YEAR_NAME[info.year - 1] + " · 学年总结";

        const head = [];
        head.push("选了 " + info.names.length + " 门课，共 " + fmt(info.pts) + " 学分");
        head.push("通过 " + fmt(info.pass) + " 学分，不及格 " + fmt(info.fail) + " 学分");
        head.push("本学年 GPA " + (info.gpa == null ? "N/A" : info.gpa.toFixed(2)));

        sum_ui.body.innerHTML = "";
        const p1 = el("div", "sum_line");
        p1.textContent = head.join("\n");
        sum_ui.body.appendChild(p1);

        const table = el("div", "sum_table");
        for (const name of info.names) {
            const r = info.snap[name];
            const row = el("div", "sum_row");
            const a = el("span", "sum_name");
            a.textContent = name;
            const b = el("span", "sum_grade grade_" + String(r.grade).replace("+", "p").replace("-", "m"));
            b.textContent = r.grade;
            const cc = el("span", "sum_lv");
            cc.textContent = "Lv." + r.lv;
            row.appendChild(a);
            row.appendChild(b);
            row.appendChild(cc);
            table.appendChild(row);
        }
        sum_ui.body.appendChild(table);

        sum_ui.ov.classList.add("open");
        pause_game();
        summary_open = true;
    }

    let summary_open = false;

    /** 学年总结界面是不是正开着（main.js 用它避免总结还没看就弹出劝退/毕业） */
    function summary_visible() { return !!summary_open; }

    function next_year() {
        const pl = plan();
        pl.year += 1;
        pl.picked = [];
        pl.confirmed = false;
        pl.revealed = [];
        summary_open = false;
        // 换学年就停下来，等玩家重新选课、自己点“开始学习”
        U.player.study = U.player.study || {};
        U.player.study.active = false;
        if (sum_ui) sum_ui.ov.classList.remove("open");

        if (pl.year > 4) {
            // 大四读完：交给 display.js 的毕业流程（到 2031-08-30 弹毕业）
            resume_game();
            return;
        }
        if (U.save_to_local) U.save_to_local();
        show_pick();
    }

    /** 每帧调用：学年过完就结算 + 弹总结。 */
    function check_year_end() {
        const pl = plan();
        if (summary_open) return;
        if (!pl.confirmed || pl.year > 4) return;
        const cal = U.minutes_to_calendar ? U.minutes_to_calendar(U.player.time.cur) : null;
        if (!cal) return;
        if (cal.grade < pl.year) return;
        // 学年结束：先停下学习，结算完再让玩家决定下一年学什么
        U.player.study = U.player.study || {};
        U.player.study.active = false;
        const info = settle_year();
        show_summary(info);
    }

// ── 对外 ──
    function fmt(v) {
        // 数值统一取整显示
        if (U.format_int) return U.format_int(v);
        if (U.format_number) return U.format_number(Math.round(v));
        return String(Math.round(v));
    }

    function intel_factor_text(c) {
        try {
            if (U.stats && U.stats.intel_factor) return Math.round(U.stats.intel_factor(c) * 100) + "%";
        } catch (e) { /* 忽略 */ }
        return "100%";
    }

    function load() {
        load_graph();
        render();
        // 本局已经结束（劝退/退学/死亡/毕业）时不再弹选课
        if (!plan().confirmed && plan().year <= 4 && !(U.is_run_over && U.is_run_over())) show_pick();
    }

    let last_ms = 0;
    function render() {
        if (!built) return;
        render_study(false);
        const now = Date.now();
        if (now - last_ms < 150) return;
        last_ms = now;
        if (pick_visible()) render_pick(false);
    }

    U.courseview = {
        // 数据
        all_courses, course_by_name, courses_of, short_name,
        // 存档
        plan, record,
        // 判定
        result_of, is_passed, is_failed, in_plan,
        prereq_ok, intel_ok, can_pick, pick_reason,
        picked_credits, credit_need, credit_ok, credit_carry,
        // 课程树
        roots, children_of, is_revealed, reveal, collapse, visible_courses,
        toggle_pick, clear_picks, on_pick_card,
        // 选课界面
        show_pick, hide_pick, pick_visible, summary_visible, confirm_picks,
        // 学习开关
        is_studying, set_studying, start_course, toggle_study,
        // 背包 / 大四后的空窗期
        render_inventory, jump_to_graduation,
        // 学习模式 / 休息 / 冥想 / 昏迷
        set_mode, open_sleep, close_sleep, force_sleep,
        // 学年
        check_year_end, settle_year, next_year,
        // 课程图
        load, render, select_card,
        get selected() { return selected_card; },
    };
})();
