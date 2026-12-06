"use strict";

// ============================================================
// USTC-Reincarnation —— DEV 面板（开发 / 调试工具）
// ============================================================
// 叠在 index.html 右下角的一个小窗口，用来跳过 grind 直接验证数值：
//   流速 / 暂停 · 科气 · 8 项资源 · 任意课程等级 · 时间跳转
//   强制结局 · 清成绩 · 解锁商城 · 存 / 读 / 重置存档
//
// · 只改 USTC.player 里的字段，存档格式完全不变，导出的存档照样读得回来
// · 默认不开启：在设置的「硬重置」弹窗中输入 Sayuki2026 后开启（刷新仍保持，直到真正硬重置清空存档）
// · 不想要了：删掉 index.html 里 src/devtool.js 那一行 <script> 即可
// · F2 显示 / 隐藏（开启后可用）；地址栏加 ?nodev 则这一次不自动显示
// · 控制台也能直接用：USTC.dev.setLv("数学分析", 70) 之类
// ============================================================

(function(){
    if(!window.USTC){
        console.error("[DEV] USTC 还没建好：devtool.js 必须放在 main.js / display.js 之后");
        return;
    }
    if(window.USTC.dev || window.USTC.enable_dev) return;//防止重复加载

    const U = window.USTC;
    const MPD = 1440;
    const LS_ENABLED = "USTC_Dev_Enabled";
    const LS_COLLAPSED = "USTC_Dev_Panel_Collapsed";
    const LS_VISIBLE = "USTC_Dev_Panel_Visible";
    let devEnabled = false;

    function isEnabled(){
        if(devEnabled) return true;
        try{ return localStorage.getItem(LS_ENABLED) === "1"; }catch(e){ return false; }
    }

    // ---------- 读写 player ----------
    // 读档 / 轮回会整个替换 USTC.player，所以这里每次都现取，绝不缓存引用。
    function P(){ return U.player; }

    function curCourse(){
        const p = P();
        const name = p && p.course && p.course.selected;
        return (name && U.course_by_name) ? U.course_by_name(name) : null;
    }

    function progressOf(c){
        if(U.course_progress) return U.course_progress(c);
        const prog = P().course.progress || (P().course.progress = {});
        return prog[c.name] || (prog[c.name] = {lv:0, exp:0});
    }

    //改完数值后立刻让界面同步一次（renderGame 内部会按当前选项卡分派）
    function refreshGame(){
        if(typeof U.renderGame !== "function") return;
        try{ U.renderGame(0.02); }catch(e){ console.error("[DEV] 刷新界面失败", e); }
    }

    // ---------- 格式化 ----------
    function num(v){
        if(!Number.isFinite(v)) return String(v);
        const a = Math.abs(v);
        if(a >= 1e9) return v.toExponential(2);
        if(a >= 100) return String(Math.round(v));
        if(a >= 1) return (Math.round(v * 100) / 100).toString();
        return (Math.round(v * 1000) / 1000).toString();
    }
    function kqText(v){ return (typeof U.format_number === "function") ? U.format_number(v) : num(v); }
    function dateText(cal){
        const p = n => String(n).padStart(2, "0");
        return `${cal.y}-${p(cal.m)}-${p(cal.d)}`;
    }
    const RUN_NAME = {studying:"修业中", graduated:"已毕业", expelled:"已劝退", quit:"已退学"};
    function runName(){
        const s = P().run && P().run.status;
        return RUN_NAME[s] || String(s || "?");
    }

    //把“某年某月某日”换算成开局起的天数（0 分钟 = 2027-07-01 00:00 = 第 181 天）。
    //不自己算闰年：直接用游戏自己的 minutes_to_calendar 反查，历法改了也不会错。
    function dayIndexOf(y, m, d){
        if(typeof U.minutes_to_calendar !== "function") return null;
        const want = y * 10000 + m * 100 + d;
        let lo = 0, hi = 4000;//40 年足够覆盖 2027~2037
        while(lo <= hi){
            const mid = (lo + hi) >> 1;
            const c = U.minutes_to_calendar(mid * MPD);
            const cur = c.y * 10000 + c.m * 100 + c.d;
            if(cur === want) return mid;
            if(cur < want) lo = mid + 1; else hi = mid - 1;
        }
        return null;
    }

    // ---------- 对外 API ----------
    const api = {};

    api.setSpeed = function(v){
        v = Number(v);
        if(!Number.isFinite(v) || v < 0){ note("流速需要非负数字"); return; }
        P().time.spd = v;
        refreshGame(); refresh(); note("流速 " + num(v));
    };
    api.pause = function(on){
        P().paused = (on === undefined) ? !P().paused : !!on;
        refreshGame(); refresh();
    };
    api.setKq = function(v){
        v = Number(v);
        if(!Number.isFinite(v)) return note("科气需要数字");
        P().resource.kq = Math.max(0, v);
        if(typeof U.check_unlocks === "function") U.check_unlocks();
        refreshGame(); refresh();
    };
    api.addKq = function(d){ api.setKq((P().resource.kq || 0) + Number(d || 0)); };
    api.mulKq = function(f){
        api.setKq(Math.max(1, P().resource.kq || 0) * Number(f || 1));
    };//kq 为负/为 0 时也能乘出来
    //V0.15：幸福度没了，改成直接改 8 项资源里的另外 7 项（kq 仍用上面的 setKq）
    api.setRes = function(key, v){
        if(!U.stats) return note("stats.js 还没加载");
        v = Number(v);
        if(!Number.isFinite(v)) return note("数值需要数字");
        U.stats.set(key, v);
        refreshGame(); refresh();
    };
    api.addRes = function(key, d){
        if(!U.stats) return note("stats.js 还没加载");
        api.setRes(key, U.stats.get(key) + Number(d || 0));
    };

    //设等级：经验清零，免得下一帧 while 循环立刻又跳一级
    api.setLv = function(name, lv){
        const c = (U.course_by_name && U.course_by_name(name));
        if(!c) return note("没有这门课: " + name);
        const pr = progressOf(c);
        pr.lv = Math.max(0, Math.floor(Number(lv) || 0));
        pr.exp = 0;
        refreshGame(); refresh(); syncCourseInputs();
        note(`${c.name} → Lv.${pr.lv}`);
    };
    api.addLv = function(name, d){
        const c = (U.course_by_name && U.course_by_name(name));
        if(!c) return note("没有这门课: " + name);
        const pr = progressOf(c);
        pr.lv = Math.max(0, Math.floor(pr.lv + Number(d || 0)));
        refreshGame(); refresh(); syncCourseInputs();
    };
    api.setAllLv = function(lv){
        if(!U.course_list) return note("缺少 course_list");
        for(const c of U.course_list()){
            const pr = progressOf(c);
            pr.lv = Math.max(0, Math.floor(Number(lv) || 0));
            pr.exp = 0;
        }
        refreshGame(); refresh(); syncCourseInputs();
        note("全部课程 → Lv." + Math.floor(Number(lv) || 0));
    };
    api.addAllLv = function(d){
        if(!U.course_list) return note("缺少 course_list");
        for(const c of U.course_list()){
            const pr = progressOf(c);
            pr.lv = Math.max(0, Math.floor(pr.lv + Number(d || 0)));
        }
        refreshGame(); refresh(); syncCourseInputs();
        note("全部课程 " + (d > 0 ? "+" : "") + d + " 级");
    };

    //选课：绕过“锁定的课不能选”这层限制，方便直接试后面几年的课
    api.selectCourse = function(name){
        const c = (U.course_by_name && U.course_by_name(name));
        if(!c) return note("没有这门课: " + name);
        P().course.selected = c.name;
        refreshGame(); refresh(); syncCourseInputs();
    };

    api.jumpTo = function(y, m, d){
        const day = dayIndexOf(y, m, d);
        if(day === null) return note(`找不到日期 ${y}-${m}-${d}`);
        P().time.cur = day * MPD;
        //立刻照 updateGame 的顺序跑一次，暂停状态下也能看到结算 / 结局
        if(typeof U.check_unlocks === "function") U.check_unlocks();
        if(typeof U.settle_exams === "function") U.settle_exams();
        if(typeof U.check_withdrawal === "function") U.check_withdrawal();
        if(typeof U.check_graduation === "function") U.check_graduation();
        refreshGame(); refresh();
        note(`时间 → ${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`);
    };

    api.forceEnd = function(status){
        if(typeof U.is_run_over === "function" && U.is_run_over()) return note("本周目已经结束了");
        U.end_run(status);
        refreshGame(); refresh();
        note("本周目结束：" + runName());
    };

    api.clearExam = function(){
        if(!confirm("清空已结算的期末成绩？\n（当前周目进度不变，已经过去的学年不会重新冻结）")) return;
        const cal = U.minutes_to_calendar ? U.minutes_to_calendar(P().time.cur) : {grade:0};
        P().exam = {settled: Math.min(Math.max(cal.grade, 0), 4), results: {}};
        refreshGame(); refresh();
        note("期末成绩已清空");
    };

    api.unlockShop = function(){
        const s = P().shop;
        if(U.DORM_TIERS) s.dormUnlocked = U.DORM_TIERS.length - 1;
        if(U.FOOD_TIERS) s.foodUnlocked = U.FOOD_TIERS.length - 1;
        refreshGame(); refresh();
        note("住宿 / 食物全部档位已解锁");
    };
    api.ownAllItems = function(){
        const s = P().shop;
        s.owned = s.owned || {};
        s.seen = s.seen || {};
        for(const it of (U.ITEM_TIERS || [])){
            s.seen[it.kind] = true;
            if(it.type === "permanent") s.owned[it.kind] = true;
        }
        refreshGame(); refresh();
        note("一次性商品已全部买下（学年限定的没动）");
    };
    api.clearSpecials = function(){
        P().shop.specials = {};
        refreshGame(); refresh();
        note("本学年特殊商品记录已清空");
    };

    api.clearRebirthBonus = function(){
        if(!confirm("清空全部轮回加成？这是多周目的核心进度，删了不可恢复。")) return;
        const reb = P().rebirth || (P().rebirth = {count:0, bonus:{}});
        reb.bonus = {};
        refreshGame(); refresh();
        note("轮回加成已清空（周目数保留）");
    };
    api.rebirth = function(){
        if(typeof U.do_rebirth !== "function") return;
        U.do_rebirth();//内部有 confirm，且会重建三张表
        refresh(); syncCourseInputs();
    };

    api.save = function(){
        if(typeof U.save_to_local === "function") U.save_to_local();
        note("已保存到本地");
    };
    api.reloadPage = function(){ location.reload(); };
    api.hardReset = function(){
        if(!confirm("硬重置：清空所有存档并刷新页面，确定？")) return;
        try{ localStorage.clear(); }catch(e){ console.error(e); }
        location.reload();
    };
    api.refresh = refresh;

    // ---------- 界面 ----------
    const ui = {};
    let noteTimer = null;

    function note(msg){
        if(!ui.note) return;
        ui.note.textContent = msg;
        ui.note.style.opacity = "1";
        clearTimeout(noteTimer);
        noteTimer = setTimeout(()=>{ ui.note.style.opacity = "0"; }, 2000);
    }

    function mk(tag, cls, text){
        const e = document.createElement(tag);
        if(cls) e.className = cls;
        if(text !== undefined && text !== null) e.textContent = text;
        return e;
    }

    function button(label, fn, cls){
        const b = mk("button", cls || "", label);
        b.type = "button";
        b.addEventListener("click", (ev)=>{
            ev.preventDefault();
            ev.stopPropagation();
            try{ fn(); }catch(e){ console.error("[DEV] 操作失败", e); note("出错：" + e.message); }
        });
        return b;
    }

    function numberInput(value, step){
        const i = mk("input");
        i.type = "number";
        i.step = String(step || 1);
        i.value = String(value);
        return i;
    }

    function injectStyle(){
        const css = `
#dev_panel{
    position:fixed; right:6px; bottom:40px; z-index:8500;
    width:332px; max-height:78vh; display:flex; flex-direction:column;
    font-family:"Segoe UI",system-ui,sans-serif; font-size:12px; line-height:1.45;
    color:#e6e6e6; background:rgba(18,18,18,.95);
    border:1px solid #6d6d6d; border-radius:6px;
    box-shadow:0 8px 28px rgba(0,0,0,.6); overflow:hidden;
}
#dev_panel.dev_collapsed{ width:auto; }
#dev_panel.dev_collapsed #dev_body{ display:none; }
#dev_panel .dev_head{
    display:flex; align-items:center; gap:8px; padding:3px 8px;
    background:#2c2c2c; border-bottom:1px solid #4a4a4a;
    cursor:move; user-select:none;
}
#dev_panel .dev_title{ font-weight:bold; letter-spacing:1px; color:#7fd4ff; }
#dev_panel .dev_head .dev_spacer{ flex:1; }
#dev_panel .dev_head button{ padding:0 6px; }
#dev_panel .dev_body{ padding:6px 8px 8px; overflow-y:auto; }
#dev_panel .dev_sec{
    margin:6px 0 3px; color:#8f8f8f; font-size:11px;
    border-bottom:1px solid #333; padding-bottom:2px;
}
#dev_panel .dev_row{ display:flex; flex-wrap:wrap; gap:4px; align-items:center; }
#dev_panel button{
    font-family:inherit; font-size:11px; line-height:16px;
    color:#e6e6e6; background:#3a3a3a; border:1px solid #666;
    border-radius:3px; padding:1px 7px; cursor:pointer;
}
#dev_panel button:hover{ background:#4d4d4d; }
#dev_panel button.dev_warn{ border-color:#c0664a; color:#ffb9a0; }
#dev_panel button.dev_warn:hover{ background:#5a2f22; }
#dev_panel input, #dev_panel select{
    font-family:inherit; font-size:11px; color:#fff;
    background:#111; border:1px solid #555; border-radius:3px; padding:1px 4px;
}
#dev_panel input[type=number]{ width:74px; }
#dev_panel select{ max-width:100%; }
#dev_panel .dev_readout{
    white-space:pre-line; color:#cfcfcf; background:#111;
    border:1px solid #3d3d3d; border-radius:3px; padding:4px 6px; margin-top:2px;
}
#dev_panel .dev_hidden_readout{
    margin-top:4px; color:#9fd7ff; background:#0e1417;
    border:1px solid #2e4750; border-left:2px solid #3f8fa8;
}
#dev_panel .dev_note{
    margin-top:6px; min-height:15px; color:#8ee08e; opacity:0;
    transition:opacity .25s ease; font-size:11px;
}
`;
        const st = document.createElement("style");
        st.textContent = css;
        document.head.appendChild(st);
    }

    function section(title){
        if(title) ui.body.appendChild(mk("div", "dev_sec", title));
        const row = mk("div", "dev_row");
        ui.body.appendChild(row);
        return row;
    }

    function buildPanel(){
        const root = mk("div");
        root.id = "dev_panel";

        const head = mk("div", "dev_head");
        head.title = "拖动标题栏可移动 · F2 显示/隐藏";
        head.appendChild(mk("span", "dev_title", "DEV"));
        head.appendChild(mk("span", "dev_spacer"));
        const collapseBtn = button("—", ()=>toggleCollapsed());
        head.appendChild(collapseBtn);
        root.appendChild(head);

        const body = mk("div", "dev_body");
        body.id = "dev_body";
        root.appendChild(body);

        ui.root = root;
        ui.head = head;
        ui.body = body;

        // ---- 状态读数 ----
        ui.readout = mk("div", "dev_readout");
        body.appendChild(ui.readout);

        // ---- 隐藏数值读数（界面上不显示的：稳定度 / 内驱力 / 健康 / 智力经验 / 每秒速率） ----
        ui.hiddenReadout = mk("div", "dev_readout dev_hidden_readout");
        ui.hiddenReadout.id = "dev_hidden_readout";
        body.appendChild(ui.hiddenReadout);

        // ---- 流速 ----
        let row = section("时间流速（游戏分钟 / 现实秒）");
        ui.pauseBtn = button("暂停", ()=>api.pause(), "");
        row.appendChild(ui.pauseBtn);
        for(const [label, v] of [["0", 0], ["300", 300], ["3千", 3000], ["1万", 1e4], ["10万", 1e5], ["100万", 1e6]]){
            row.appendChild(button(label, ()=>api.setSpeed(v)));
        }
        row = section("");
        ui.spdInput = numberInput(300, 100);
        row.appendChild(ui.spdInput);
        row.appendChild(button("应用", ()=>api.setSpeed(ui.spdInput.value)));
        row.appendChild(button("×10", ()=>api.setSpeed(P().time.spd * 10)));
        row.appendChild(button("÷10", ()=>api.setSpeed(P().time.spd / 10)));

        // ---- 资源 ----
        row = section("科气值 kq");
        ui.kqInput = numberInput(1000, 100);
        row.appendChild(ui.kqInput);
        row.appendChild(button("设为", ()=>api.setKq(ui.kqInput.value)));
        row.appendChild(button("+100", ()=>api.addKq(100)));
        row.appendChild(button("×2", ()=>api.mulKq(2)));
        row.appendChild(button("×10", ()=>api.mulKq(10)));
        row.appendChild(button("归零", ()=>api.setKq(0), "dev_warn"));

        row = section("其它资源（智力 / 精力 / 压力 / 情绪 / 健康 / 稳定度 / 内驱力）");
        ui.resSel = mk("select");
        for(const r of ((window.USTC_DATA && window.USTC_DATA.RESOURCES) || [])){
            if(r.key === "kq") continue;
            const o = mk("option", null, r.name);
            o.value = r.key;
            ui.resSel.appendChild(o);
        }
        row.appendChild(ui.resSel);

        row = section("");
        ui.resInput = numberInput(0, 10);
        row.appendChild(ui.resInput);
        row.appendChild(button("设为", ()=>api.setRes(ui.resSel.value, ui.resInput.value)));
        row.appendChild(button("+10", ()=>api.addRes(ui.resSel.value, 10)));
        row.appendChild(button("归零", ()=>api.setRes(ui.resSel.value, 0), "dev_warn"));

        // ---- 课程 ----
        row = section("课程等级（下拉即切换正在练的课）");
        ui.courseSel = mk("select");
        ui.courseSel.addEventListener("change", ()=>{ api.selectCourse(ui.courseSel.value); });
        row.appendChild(ui.courseSel);

        row = section("");
        ui.gradeSel = mk("select");
        const opt0 = mk("option", null, "按评级设…");
        opt0.value = "";
        ui.gradeSel.appendChild(opt0);
        for(const g of (U.GRADE_TABLE || [])){
            const o = mk("option", null, `${g.name}（Lv.${g.lv}）`);
            o.value = String(g.lv);
            ui.gradeSel.appendChild(o);
        }
        ui.gradeSel.addEventListener("change", ()=>{
            if(ui.gradeSel.value === "") return;
            api.setLv(ui.courseSel.value, Number(ui.gradeSel.value));
            ui.gradeSel.value = "";
        });
        row.appendChild(ui.gradeSel);

        row = section("");
        ui.lvInput = numberInput(0, 1);
        row.appendChild(ui.lvInput);
        row.appendChild(button("设为", ()=>api.setLv(ui.courseSel.value, ui.lvInput.value)));
        row.appendChild(button("+1", ()=>api.addLv(ui.courseSel.value, 1)));
        row.appendChild(button("+5", ()=>api.addLv(ui.courseSel.value, 5)));
        row.appendChild(button("经验清零", ()=>{
            const c = U.course_by_name && U.course_by_name(ui.courseSel.value);
            if(!c) return;
            progressOf(c).exp = 0;
            refreshGame(); refresh();
        }));

        row = section("批量");
        row.appendChild(button("全部 +1", ()=>api.addAllLv(1)));
        row.appendChild(button("全部 +5", ()=>api.addAllLv(5)));
        row.appendChild(button("全部设为输入值", ()=>api.setAllLv(ui.lvInput.value)));
        row.appendChild(button("给到 A+", ()=>api.setAllLv(70), "dev_warn"));

        // ---- 时间 ----
        row = section("时间跳转");
        row.appendChild(button("回开局", ()=>api.jumpTo(2027, 7, 1)));
        row.appendChild(button("结算大一", ()=>api.jumpTo(2028, 7, 1)));
        row.appendChild(button("结算大二", ()=>api.jumpTo(2029, 7, 1)));
        row.appendChild(button("结算大三", ()=>api.jumpTo(2030, 7, 1)));
        row.appendChild(button("结算大四", ()=>api.jumpTo(2031, 7, 1)));
        row.appendChild(button("毕业那天", ()=>api.jumpTo(2031, 8, 30)));

        // ---- 本周目 ----
        row = section("本周目 / 成绩");
        row.appendChild(button("强制毕业", ()=>api.forceEnd("graduated")));
        row.appendChild(button("强制劝退", ()=>api.forceEnd("expelled")));
        row.appendChild(button("清空成绩", ()=>api.clearExam(), "dev_warn"));
        row.appendChild(button("进入轮回", ()=>api.rebirth()));

        // ---- 商城 / 轮回 ----
        row = section("商城 / 轮回");
        row.appendChild(button("解锁全部档位", ()=>api.unlockShop()));
        row.appendChild(button("买下一次性商品", ()=>api.ownAllItems()));
        row.appendChild(button("清学年特殊商品", ()=>api.clearSpecials()));
        row.appendChild(button("清空轮回加成", ()=>api.clearRebirthBonus(), "dev_warn"));

        // ---- 存档 ----
        row = section("存档");
        row.appendChild(button("立即保存", ()=>api.save()));
        row.appendChild(button("刷新页面", ()=>api.reloadPage()));
        row.appendChild(button("硬重置", ()=>api.hardReset(), "dev_warn"));

        ui.note = mk("div", "dev_note");
        body.appendChild(ui.note);

        document.body.appendChild(root);
        ui.root = root;

        //拖拽：抓住标题栏移动（拖过之后就不再贴右下角）
        let drag = null;
        head.addEventListener("pointerdown", (ev)=>{
            if(ev.target && ev.target.tagName === "BUTTON") return;
            const r = root.getBoundingClientRect();
            drag = {dx: ev.clientX - r.left, dy: ev.clientY - r.top};
            root.style.left = r.left + "px";
            root.style.top = r.top + "px";
            root.style.right = "auto";
            root.style.bottom = "auto";
            if(head.setPointerCapture) head.setPointerCapture(ev.pointerId);
        });
        head.addEventListener("pointermove", (ev)=>{
            if(!drag) return;
            const w = root.offsetWidth || 340;
            const maxX = Math.max(0, window.innerWidth - w - 2);
            const maxY = Math.max(0, window.innerHeight - 40);
            root.style.left = Math.min(maxX, Math.max(0, ev.clientX - drag.dx)) + "px";
            root.style.top = Math.min(maxY, Math.max(0, ev.clientY - drag.dy)) + "px";
        });
        head.addEventListener("pointerup", ()=>{ drag = null; });

        buildCourseOptions();
        syncCourseInputs();
    }

    function buildCourseOptions(){
        if(!ui.courseSel) return;
        ui.courseSel.textContent = "";
        if(!U.course_list){
            const o = mk("option", null, "（缺少 course_list）");
            ui.courseSel.appendChild(o);
            return;
        }
        const list = U.course_list();
        let curSection = null, group = null;
        for(const c of list){
            if(c.section !== curSection){
                curSection = c.section;
                group = mk("optgroup");
                group.label = curSection;
                ui.courseSel.appendChild(group);
            }
            const o = mk("option", null, `${c.name}（${c.year}年 · ${c.pts}学分）`);
            o.value = c.name;
            (group || ui.courseSel).appendChild(o);
        }
    }

    function syncCourseInputs(){
        const p = P();
        if(!p || !p.course) return;
        const name = p.course.selected;
        if(ui.courseSel && name) ui.courseSel.value = name;
        const c = curCourse();
        if(c && ui.lvInput) ui.lvInput.value = String(progressOf(c).lv);
    }

    function refresh(){
        const p = P();
        if(!p || !p.time || !ui.readout) return;

        const cal = U.minutes_to_calendar ? U.minutes_to_calendar(p.time.cur) : null;
        const c = curCourse();
        const pr = c ? progressOf(c) : null;
        const mult = (c && U.course_rate_mult) ? U.course_rate_mult(c) : null;
        const need = (c && pr && U.exp_need) ? U.exp_need(c, pr.lv) : null;
        const gpa = (typeof U.total_gpa === "function") ? U.total_gpa() : null;
        const fails = (typeof U.fail_credits === "function") ? U.fail_credits() : null;
        const over = (typeof U.is_run_over === "function") ? U.is_run_over() : false;

        const lines = [];
        lines.push(`流速 ${num(p.time.spd)}${p.paused ? "（已暂停）" : ""} → ${(p.time.spd / 60).toFixed(2)} 游戏时/秒`);
        if(cal) lines.push(`${cal.gradeName} ${dateText(cal)}　科气 ${kqText(p.resource.kq)}`);
        if(c) lines.push(`${c.name} Lv.${pr.lv}　exp ${num(Math.floor(pr.exp))}/${need === null ? "?" : num(need)}　乘区 ×${mult === null ? "?" : mult.toFixed(2)}`);
        lines.push(`GPA ${gpa === null || gpa === undefined ? "—" : gpa.toFixed(2)}　挂科 ${fails === null ? "—" : fails} 学分　周目 ${(p.rebirth && p.rebirth.count) || 0}　${over ? runName() : "修业中"}`);
        ui.readout.textContent = lines.join("\n");

        // ---- 隐藏数值（稳定度 / 内驱力 / 健康 / 智力经验 + 每秒速率 + 模式/分段/buff） ----
        if(ui.hiddenReadout){
          try{
            const S = U.stats;
            const R = p.resources || {};
            const D = window.USTC_DATA || {};
            const h1 = (p.time.spd || 60) / 60;          // 1 现实秒 = 多少游戏小时（时间推进）
            // ★ 资源结算用的“游戏小时/现实秒”：空闲时被放大到学习流速（见 stats.idle_boost）
            const hRate = (p.study && p.study.active) || (p.rest && p.rest.active)
                ? h1
                : ((D.TIMING && D.TIMING.actionSpeed) ? D.TIMING.actionSpeed / 60 : h1);
            const per = (fn)=>{ try{ const v = fn(hRate); return Number.isFinite(v) ? v : 0; }catch(e){ return 0; } };
            const sgn = (v, d = 2)=> (v >= 0 ? "+" : "") + v.toFixed(d);
            const one = (v)=> String(Math.round((v || 0) * 100) / 100);

            const h = [];
            const ieNeed = S && S.intel_exp_need ? S.intel_exp_need(R.intellect || 0) : null;
            h.push(`隐藏 稳定度 ${one(R.sanity)}　内驱力 ${one(R.drive)}　健康 ${one(R.health)}　智力经验 ${one(p.intel_exp)}${ieNeed ? "/" + num(ieNeed) : ""}`);
            h.push(`原始值 精力 ${one(R.energy)}　情绪 ${one(R.mood)}　压力 ${one(R.stress)}　智力 ${one(R.intellect)}　科气 ${kqText((p.resource || {}).kq)}`);

            if(S && S.effective_mode){
                let m = null;
                try{ m = S.effective_mode(); }catch(e){}
                let ul = [];
                try{ ul = S.unlocked_modes() || []; }catch(e){}
                h.push(`模式 ${m ? m.name : "?"}${m && m.forced ? "（压力强制）" : ""}　已解锁 ${ul.join("/") || "?"}　在学 ${p.study && p.study.active ? "是" : "否"}`);
            }

            if(S && S.stress_zone){
                let z = null;
                try{ z = S.stress_zone(); }catch(e){}
                let mz = null;
                try{ mz = D.mood_zone ? D.mood_zone(R.mood) : null; }catch(e){}
                let sz = null;
                try{ sz = D.sanity_zone ? D.sanity_zone(R.sanity) : null; }catch(e){}
                h.push(`分段 压力 ${z ? z.id : "—"}　情绪 ${mz ? mz.id : "—"}　稳定度 ${sz ? sz.id : "—"}`);
            }

            if(S){
                const hr = (fn)=>{ try{ const v = fn(1); return Number.isFinite(v) ? v : 0; }catch(e){ return 0; } };
                h.push(`每游戏小时 ${sgn(hr(S.energy_delta))} 精力　${sgn(hr(S.stress_delta))} 压力　${sgn(hr(S.mood_delta))} 情绪`);
                h.push(`每游戏小时 ${sgn(hr(S.sanity_delta), 3)} 稳定度　${sgn(hr(S.drive_delta))} 内驱力　${sgn(hr(S.health_delta))} 健康　${sgn(hr(S.intel_exp_delta))} 智力经验`);
                h.push(`每现实秒（按 ×${hRate.toFixed(2)} 游戏时/秒 结算） ${sgn(per(S.energy_delta))} 精力　${sgn(per(S.stress_delta))} 压力　${sgn(per(S.mood_delta))} 情绪　${sgn(per(S.health_delta))} 健康`);
                if(S.efficiency){ try{ h.push(`效率乘区 ×${S.efficiency().toFixed(2)}`); }catch(e){} }
            }

            if(p.rest && p.rest.active) h.push(`休息中：${p.rest.kind}`);
            if(p.coma && p.coma.timer > 0) h.push(`昏迷倒计时 ${p.coma.timer.toFixed(1)} 秒`);

            let bl = [];
            try{ bl = (S && S.buff_list) ? S.buff_list() : []; }catch(e){ bl = []; }
            h.push(`buff ${bl.length ? bl.map(b => b.name + " " + Math.max(0, Math.round(b.left)) + "h").join(" · ") : "（无）"}`);

            ui.hiddenReadout.textContent = h.join("\n");
          }catch(err){
            ui.hiddenReadout.textContent = "（隐藏数值读取失败：" + (err && err.message) + "）";
          }
        }

        if(ui.pauseBtn) ui.pauseBtn.textContent = p.paused ? "继续" : "暂停";
    }

    // ---------- 显示 / 折叠 ----------
    function toggleCollapsed(force){
        const root = ui.root;
        if(!root) return;
        const next = (force === undefined) ? !root.classList.contains("dev_collapsed") : !!force;
        root.classList.toggle("dev_collapsed", next);
        try{ localStorage.setItem(LS_COLLAPSED, next ? "1" : "0"); }catch(e){}
    }

    function setVisible(show){
        if(!ui.root) return;
        ui.root.style.display = show ? "" : "none";
        try{ localStorage.setItem(LS_VISIBLE, show ? "1" : "0"); }catch(e){}
    }

    function toggleVisible(){
        if(!ui.root) return;
        setVisible(ui.root.style.display === "none");
    }

    //F2 显示 / 隐藏（开启 DEV 后才响应，游戏里没有别的键盘操作，不会冲突）
    window.addEventListener("keydown", (ev)=>{
        if(ev.key === "F2"){
            if(!isEnabled()) return;
            ev.preventDefault();
            toggleVisible();
        }
    });

    function init(){
        if(document.getElementById("dev_panel")) return;
        injectStyle();
        buildPanel();
        refresh();

        //折叠状态记住
        try{ if(localStorage.getItem(LS_COLLAPSED) === "1") toggleCollapsed(true); }catch(e){}

        //?nodev：这一次不显示（方便截图 / 出正式版）
        const noDev = /(^|[?&])nodev(=|&|$)/.test(location.search);
        if(noDev){
            setVisible(false);
        }else{
            try{ if(localStorage.getItem(LS_VISIBLE) === "0") setVisible(false); }catch(e){}
        }

        setInterval(refresh, 200);
    }

    function tryInit(){
        if(!isEnabled()) return;
        U.dev = api;
        init();
    }

    function enable(){
        devEnabled = true;
        try{ localStorage.setItem(LS_ENABLED, "1"); }catch(e){}
        U.dev = api;
        init();
        setVisible(true);
    }
    U.enable_dev = enable;

    if(document.readyState === "loading"){
        document.addEventListener("DOMContentLoaded", tryInit);
    }else{
        tryInit();
    }
})();
