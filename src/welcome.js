/* ============================================================
   welcome.js —— 开始界面（开场演出）
   ============================================================
   两种进入方式：

   1) 第一次打开（本机还没存过名字）
      先出一个“你是谁？”的输入框（HTML 元素，不是 alert），
      输入名字并确认 → 淡出输入框 → 逐句播放开场文本（不可跳过）→
      播完后提示“按任意键开始” → 整块淡出，露出主界面。

   2) 重新打开页面（本机已存过名字）
      直接播放“醒醒……”三句（不可跳过）→ 稍等 → 自动淡出并进入游戏，不需要按键。

   文本与显示规则来自 welcome.txt：
       >     一个分句；一个分句一次性显示，分句之间有小段延时
       {}    逐字缓慢显示
       ()    逐字显示
       ++    引用变量（这里只有重新打开时的 +name+）

   说明：
   - 遮罩在脚本执行时（</body> 之前）就建好，而且一出现就是不透明的，不做淡入——
      否则主界面会先从半透明的遮罩底下透出来，看着像“闪了一下”。
      演出期间 <html> 上还挂着 welcome_active，把 #global_content 藏起来，双保险。
    - 游戏在 prepareGame 读完存档的那一刻就被钩子暂停，演出期间不推进时间、不掉科气；
      结束时先恢复游戏、遮罩再淡出（两者重叠），所以主界面出现的第一帧时间就在走。
    - 逐字显示没有光标；文本不可跳过，演出期间按键 / 点击都没有任何作用。
    - 只有第一次打开会在文本播完后提示“按任意键开始”；重新打开是自动进入的。
   - 想临时跳过：在地址栏加 ?nowelcome
     想强制重看：?welcome=first（重问名字）、?welcome=again（用已存的名字重播）、
                ?welcome=text（只播开场文本，不弹名字框）
   - 名字存在 localStorage 的 USTC_Reincarnation_Player_Name 里。
     游戏里的“硬重置”会清空 localStorage，所以硬重置之后会重新问名字。
   - 演出节奏都在下面的 CFG 里；也可以在控制台改 USTC_WELCOME.config。
   ============================================================ */
(function () {
    "use strict";

    if (window.USTC_WELCOME) return;   // 防止脚本被重复引入

    // ============================================================
    // 配置
    // ============================================================
    const NAME_KEY = "USTC_Reincarnation_Player_Name";
    const NAME_MAX = 12;

    // 打字速度 / 句间停顿与剧情页共用一套：都在 src/story.js 顶部的 CFG.welcome 里
    const SHARED = (window.USTC && USTC.story && USTC.story.cfg && USTC.story.cfg.welcome) || {};
    function shared(key, dflt) {
        return (SHARED[key] != null) ? SHARED[key] : dflt;
    }

    // 时间单位：毫秒
    const CFG = {
        cardFadeOut  : 460,                    // 名字框淡出到文本开始的间隔
        clauseGap    : shared("gap", 1000),    // 分句之间的延时（story.js 的 CFG.welcome.gap）
        lineHold     : shared("hold", 200),    // 分句显示完停多久（story.js 的 CFG.welcome.hold）
        typeCps      : shared("cps", 10),      // 逐字显示速度（字/秒；story.js 的 CFG.welcome.cps）
        slowCps      : shared("slow", 2),      // 慢速显示的速度（story.js 的 CFG.welcome.slow）
        reopenHold   : 600,                    // 重新打开时，文本播完到自动淡出的间隔
        fadeOut      : 1000,                   // 淡出时长（要和 CSS 里的过渡时间一致）
    };

    const REDUCED = !!(window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // ?nowelcome / ?welcome=skip 直接不演出；?welcome=first 强制重来
    const QS = location.search || "";
    const FORCE = (/[?&]welcome=([a-z]+)/i.exec(QS) || [])[1] || "";
    if (/(^|[?&])nowelcome(=|&|$)/.test(QS) || /^(skip|off|no)$/i.test(FORCE)) return;

    // ============================================================
    // 文本（与 welcome.txt 一一对应）
    // ============================================================
    // 分句：segs = [{ t: 文本, cps: 0 表示整句一次性出现，>0 表示逐字显示的速度 }]
    // cls  : 附加样式；hold: 这一句停留时间
    const FIRST_BEATS = [
        { segs: [{ t: "你是一个刚刚结束了高中循环的准大学生，", cps: 0 }] },
        { segs: [{ t: "无数次痛苦的循环最终让你考出了难以置信的高分，", cps: 0 }] },
        { segs: [{ t: "你考入了中科大，", cps: 0 }] },
        //{ segs: [{ t: "", cps: 5 }, { t: "...", cps: CFG.slowCps }] },
        //{ segs: [{ t: "", cps: 0 }] },
        //{ segs: [{ t: "", cps: 2 }], cls: "w_last", hold: 1400 },
    ];

    function reopenBeats(name) {
        return [
            { segs: [{ t: "醒醒... " + name, cps: CFG.typeCps }] },
            { segs: [{ t: "你GPA才多少，就敢睡觉？", cps: CFG.typeCps }] },
            { segs: [{ t: "起来学习！", cps: CFG.typeCps }], hold: 900 },
        ];
    }

    // ============================================================
    // 小工具
    // ============================================================
    function el(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function rawSleep(ms) {
        return new Promise(res => setTimeout(res, ms));
    }
    // 单纯等待。文本演出是“不可跳过”的，所以这里没有留给任何按键的中断口。
    function sleep(ms) {
        if (REDUCED || ms <= 0) return Promise.resolve();
        return rawSleep(ms);
    }
    function readName() {
        try { return String(localStorage.getItem(NAME_KEY) || "").trim(); }
        catch (e) { return ""; }
    }
    function writeName(v) {
        try { localStorage.setItem(NAME_KEY, v); } catch (e) {}
    }
    function normalizeName(v) {
        return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
    }

    // ============================================================
    // 状态
    // ============================================================
    let phase = "idle";       // idle → name → text → waitkey → done
    let booted = false;
    let keyWaiter = null;     // “按任意键开始”的 resolve
    let pausedBefore = false;
    let pausedByUs = false;
    let UI = {};

    // ============================================================
    // 样式（全部注入，不碰 misc/style.css）
    // ============================================================
    const CSS = `
#welcome_overlay{
    position:fixed; inset:0; z-index:99998;
    display:flex; align-items:center; justify-content:center;
    background:radial-gradient(130% 100% at 50% 40%, #171b22 0%, #0b0d10 55%, #040506 100%);
    color:#E9EEF6;
    font-family:"Microsoft YaHei","PingFang SC","Hiragino Sans GB",system-ui,sans-serif;
    -webkit-font-smoothing:antialiased;
    user-select:none;
    opacity:1;                 /* 一出现就是不透明的：不要淡入，否则会先透出下面的主界面 */
}
#welcome_overlay.on{opacity:1}
#welcome_overlay.leaving{opacity:0; transition:opacity 1s ease}
/* 演出期间把游戏主体藏起来。遮罩本身已经不透明了，这一条是保险：
   万一浏览器先画了主界面，也不会被看见。 */
html.welcome_active #global_content{visibility:hidden}

#welcome_overlay .w_stage{
    position:absolute; inset:0;
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    padding:10vh 7vw;
}
#welcome_overlay .w_lines{
    display:flex; flex-direction:column; align-items:center; gap:.5em;
    max-width:min(1040px,94vw); text-align:center;
}
#welcome_overlay .w_line{
    font-size:clamp(17px,1.72vw,29px);
    line-height:1.95; letter-spacing:.06em; color:#DCE4F0;
    opacity:0; transform:translateY(8px);
    transition:opacity .55s ease, transform .55s ease;
    text-shadow:0 0 22px rgba(110,165,240,.10);
    min-height:1.95em;
}
#welcome_overlay .w_line.on{opacity:1; transform:none}
#welcome_overlay .w_line.w_last{
    color:#FFE9A8;
    font-size:clamp(20px,2.05vw,34px);
    letter-spacing:.24em;
    text-shadow:0 0 30px rgba(255,233,168,.22);
}
#welcome_overlay .w_hint{
    position:absolute; left:0; right:0; bottom:30px;
    text-align:center; font-size:13px; letter-spacing:.26em;
    color:#9aa5b6; opacity:0; transition:opacity .7s ease;
}
#welcome_overlay .w_hint.on{opacity:1}
#welcome_overlay .w_hint.pulse.on{animation:w_pulse 2.6s ease-in-out infinite}
@keyframes w_pulse{0%,100%{opacity:.55}50%{opacity:1}}

/* ---- 名字输入框（不是 alert，是页面里的一块面板） ---- */
#welcome_overlay .w_card{
    position:absolute; inset:0;
    display:flex; align-items:center; justify-content:center;
    opacity:0; pointer-events:none;
    transition:opacity .45s ease;
}
#welcome_overlay .w_card.on{opacity:1; pointer-events:auto}
#welcome_overlay .w_box{
    width:min(440px,88vw);
    padding:24px 30px 20px;
    background:linear-gradient(180deg, rgba(23,26,32,.97), rgba(12,14,18,.98));
    border:1px solid rgba(150,185,235,.38);
    border-top:2px solid rgba(111,174,228,.8);
    box-shadow:0 18px 70px rgba(0,0,0,.7), inset 0 0 70px rgba(70,110,180,.05);
    transform:translateY(12px) scale(.985);
    transition:transform .5s cubic-bezier(.2,.9,.2,1);
}
#welcome_overlay .w_card.on .w_box{transform:none}
#welcome_overlay .w_kicker{
    font-size:11px; letter-spacing:.42em; color:#6b7484; margin-bottom:14px;
}
#welcome_overlay .w_title{
    font-size:24px; font-weight:bold; letter-spacing:.08em; margin-bottom:10px;
}
#welcome_overlay .w_desc{
    font-size:12.5px; line-height:1.9; color:#8d99ab; margin-bottom:18px;
}
#welcome_overlay .w_input{
    display:block; width:100%; box-sizing:border-box;
    padding:9px 10px;
    background:#0e1014; color:#EAF0F8;
    border:1px solid #46505f; outline:none;
    font-family:inherit; font-size:20px; letter-spacing:.14em; text-align:center;
    transition:border-color .25s ease, box-shadow .25s ease;
}
#welcome_overlay .w_input::placeholder{color:#4b535f; letter-spacing:0; font-size:13.5px}
#welcome_overlay .w_input:focus{border-color:#6FAEE4; box-shadow:0 0 0 3px rgba(111,174,228,.14)}
#welcome_overlay .w_row{display:flex; justify-content:space-between; align-items:center; margin-top:16px}
#welcome_overlay .w_tip{font-size:11.5px; letter-spacing:.14em; color:#5d6675}
#welcome_overlay .w_ok{
    padding:5px 22px; font-size:14px; letter-spacing:.16em;
    background:#656565; border:1px solid #fff; border-radius:3px;
    cursor:pointer; transition:transform .15s ease, background .2s ease;
}
#welcome_overlay .w_ok:hover{transform:scale(1.06); background:#7a7a7a}
#welcome_overlay .w_ok:active{transform:scale(.97)}
#welcome_overlay .w_err{
    min-height:18px; margin-top:10px;
    font-size:12px; letter-spacing:.06em; color:#FF6B6B;
}
#welcome_overlay .w_box.shake{animation:w_shake .42s}
@keyframes w_shake{
    0%,100%{transform:translateX(0)}
    15%{transform:translateX(-7px)} 30%{transform:translateX(6px)}
    45%{transform:translateX(-4px)} 60%{transform:translateX(3px)}
    80%{transform:translateX(-2px)}
}

@media (prefers-reduced-motion: reduce){
    #welcome_overlay,
    #welcome_overlay .w_line,
    #welcome_overlay .w_card,
    #welcome_overlay .w_box,
    #welcome_overlay .w_hint{transition:none !important; animation:none !important}
}
`;

    // ============================================================
    // 建立界面
    // ============================================================
    function buildUI() {
        const style = el("style");
        style.id = "welcome_style";
        style.textContent = CSS;
        document.head.appendChild(style);

        const ov = el("div");
        ov.id = "welcome_overlay";

        const stage = el("div", "w_stage");
        const lines = el("div", "w_lines");
        const hint = el("div", "w_hint");
        stage.appendChild(lines);
        stage.appendChild(hint);

        // 名字框
        const card = el("div", "w_card");
        const box = el("div", "w_box");
        box.appendChild(el("div", "w_kicker", "USTC · 新生登记"));
        box.appendChild(el("div", "w_title", "你是谁？"));
        box.appendChild(el("div", "w_desc", "把名字写在这里。接下来的四年，它会一直跟着你。"));

        const input = el("input", "w_input");
        input.type = "text";
        input.maxLength = NAME_MAX;
        input.autocomplete = "off";
        input.spellcheck = false;
        input.placeholder = "（不超过 " + NAME_MAX + " 个字）";
        box.appendChild(input);

        const row = el("div", "w_row");
        row.appendChild(el("span", "w_tip", "Enter 确认"));
        const ok = el("div", "w_ok", "报名");
        ok.setAttribute("role", "button");
        ok.tabIndex = 0;
        row.appendChild(ok);
        box.appendChild(row);

        const err = el("div", "w_err", "");
        box.appendChild(err);

        card.appendChild(box);
        ov.appendChild(stage);
        ov.appendChild(card);
        document.body.appendChild(ov);

        UI = { overlay: ov, stage, lines, hint, card, box, input, ok, err };
        // 遮罩本身不做淡入（CSS 里就是不透明的），这里只补一个 .on 标记状态。
        // 当初踩过的坑：不要用行内 style.opacity 覆盖靠 class 切换的属性。
        ov.classList.add("on");
    }

    // ============================================================
    // 输入
    // ============================================================
    function onAnyInput() {
        // 文本阶段：什么都不做——对话不可跳过。
        // 只有“按任意键开始”（waitkey）会响应，而且是任意键 / 点一下都行。
        if (phase !== "waitkey") return;
        if (keyWaiter) { const r = keyWaiter; keyWaiter = null; r(); }
    }
    document.addEventListener("keydown", onAnyInput, true);
    document.addEventListener("pointerdown", onAnyInput, true);

    function waitAnyKey() {
        return new Promise(res => { keyWaiter = res; });
    }

    function setHint(text, pulse) {
        UI.hint.className = "w_hint" + (text ? " on" : "") + (pulse ? " pulse" : "");
        UI.hint.textContent = text || "";
    }

    // ============================================================
    // 暂停 / 恢复：演出期间游戏不推进
    // ============================================================
    function pauseGame() {
        const U = window.USTC;
        if (!U || !U.player) return;
        if (pausedByUs) return;                 // 已经被 prepareGame 的钩子停过一次了
        pausedBefore = !!U.player.paused;
        U.player.paused = true;
        pausedByUs = true;
        try { U.renderGame(0.02); } catch (e) {}
    }
    function resumeGame() {
        const U = window.USTC;
        if (!pausedByUs || !U || !U.player) return;
        U.player.paused = pausedBefore;
        pausedByUs = false;
        try { U.renderGame(0.02); } catch (e) {}
    }

    // ============================================================
    // 播放
    // ============================================================
    async function typeInto(node, text, cps) {
        // cps 为 0 表示整句一次出现（开场前三句就是这种）
        if (REDUCED || !(cps > 0)) { node.textContent = text; return; }
        // 逐字显示和剧情页共用同一个工具（src/story.js 的 type_text）
        if (window.USTC && USTC.story && USTC.story.type_text) {
            await USTC.story.type_text(node, text, cps);
            return;
        }
        const step = 1000 / cps;
        for (let i = 1; i <= text.length; i++) {
            node.textContent = text.slice(0, i);
            await sleep(step);
        }
        node.textContent = text;
    }

    async function playBeat(beat, isFirst) {
        await sleep(isFirst ? 140 : CFG.clauseGap);

        const line = el("div", "w_line" + (beat.cls ? " " + beat.cls : ""));
        UI.lines.appendChild(line);

        void line.offsetWidth;            // 强制一次重排，让淡入过渡生效
        line.classList.add("on");

        for (const seg of beat.segs) {
            const s = el("span", "");
            line.appendChild(s);
            await typeInto(s, seg.t, seg.cps);
        }
        await sleep(beat.hold != null ? beat.hold : CFG.lineHold);
    }

    async function playBeats(beats) {
        phase = "text";
        for (let i = 0; i < beats.length; i++) {
            await playBeat(beats[i], i === 0);
            if (phase === "done") return;
        }
    }

    // 名字框：返回玩家输入的名字
    function askName() {
        phase = "name";
        setHint("", false);
        UI.card.classList.add("on");
        setTimeout(function () { try { UI.input.focus(); } catch (e) {} }, 80);

        return new Promise(resolve => {
            function submit() {
                const v = normalizeName(UI.input.value);
                if (!v) {
                    UI.err.textContent = "总得有个名字吧。";
                    UI.box.classList.remove("shake");
                    void UI.box.offsetWidth;
                    UI.box.classList.add("shake");
                    try { UI.input.focus(); } catch (e) {}
                    return;
                }
                UI.err.textContent = "";
                writeName(v);
                try { UI.input.blur(); } catch (e) {}
                UI.card.classList.remove("on");
                resolve(v);
            }
            UI.ok.addEventListener("click", submit);
            UI.ok.addEventListener("keydown", function (e) {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); submit(); }
            });
            UI.input.addEventListener("keydown", function (e) {
                if (e.key === "Enter") { e.preventDefault(); submit(); }
                else if (e.key === "Escape") { UI.input.value = ""; }
                e.stopPropagation();   // 输入框里的按键不要漏到底下的“任意键开始”
            });
        });
    }

    // 结束：先让游戏跑起来，遮罩再淡出 → 移除
    async function finish() {
        if (phase === "done") return;
        phase = "done";
        setHint("", false);
        document.removeEventListener("keydown", onAnyInput, true);
        document.removeEventListener("pointerdown", onAnyInput, true);

        // 关键顺序：先把游戏主体放出来、把游戏恢复运行，遮罩才开始淡出。
        // 这样主界面出现的第一帧时间就已经在走了，淡出和“开始计时”是重叠的，
        // 不会出现“淡完了、停一下、时间才开始动”的那种延迟感。
        document.documentElement.classList.remove("welcome_active");
        document.documentElement.style.overflow = "";
        resumeGame();

        UI.overlay.classList.add("leaving");
        await rawSleep(CFG.fadeOut + 40);
        try { UI.overlay.remove(); } catch (e) { if (UI.overlay.parentNode) UI.overlay.parentNode.removeChild(UI.overlay); }
        const st = document.getElementById("welcome_style");
        if (st) st.remove();
        document.dispatchEvent(new CustomEvent("ustc:welcome-done"));
    }

    // ============================================================
    // 两种流程
    // ============================================================
    async function runFirstOpen() {
        await askName();
        await rawSleep(CFG.cardFadeOut);   // 等名字框淡出
        await playFirstText();
    }

    // 开场文本 + 难度选择 + 等任意键开始
    async function playFirstText() {
        await playBeats(FIRST_BEATS);
        setHint("按任意键开始", true);
        phase = "waitkey";
        await waitAnyKey();
        setHint("", false);
        await showDifficulty({});   // 按过键之后再选难度
        await finish();
    }

    // 重新打开：文本自己播完，稍停一下自动进入（不给按键提示）
    async function runReopen(name) {
        setHint("", false);
        await playBeats(reopenBeats(name));
        await sleep(CFG.reopenHold);
        await finish();
    }

    // ============================================================
    // 启动
    // ============================================================
    // 把 prepareGame 包一层：存档一读完就立刻暂停，一个 tick 都不让它跑。
    // （放在 load 监听里再暂停的话，onload 与监听之间那一下有可能已经推进过了。）
    function hookPrepareGame() {
        const U = window.USTC;
        if (!U || typeof U.prepareGame !== "function" || U.__welcomeHooked) return;
        const orig = U.prepareGame;
        U.prepareGame = function () {
            const out = orig.apply(this, arguments);
            pauseGame();                 // 此时 validate_player 已经跑完，paused 是存档里的真实值
            return out;
        };
        U.__welcomeHooked = true;
    }

    function boot() {
        // 第一件事：把游戏主体藏掉 + 立刻盖上一层不透明的遮罩。
        // 脚本在 </body> 之前执行，所以这一帧就是浏览器第一次画出来的样子，中间不会闪到主界面。
        document.documentElement.classList.add("welcome_active");
        buildUI();
        // 演出期间不让底下的页面滚动
        document.documentElement.style.overflow = "hidden";
        hookPrepareGame();
        window.addEventListener("load", onWindowLoad, { once: true });
        if (document.readyState === "complete") onWindowLoad();
    }

    // 万一演出中途抛错，也要把遮罩撤掉、把游戏放出来（不然就卡在黑屏里了）
    function safeRun(p) {
        Promise.resolve(p).catch(function (err) {
            console.error("[welcome]", err);
            try { finish(); } catch (e) {}
        });
    }

    function onWindowLoad() {
        if (booted) return;
        booted = true;
        pauseGame();
        const name = readName();
        if (FORCE === "text") { safeRun(playFirstText()); return; }        // 只预览开场文本（调试用）
        if (FORCE === "again") { safeRun(runReopen(name || "同学")); return; }  // 强制重播“重新打开”文本
        if (FORCE === "first" || !name) safeRun(runFirstOpen());
        else safeRun(runReopen(name));
    }

    if (document.body) boot();
    else document.addEventListener("DOMContentLoaded", boot, { once: true });

    // ============================================================
    // 难度选择（名字 + 开场剧情之后出现；每次轮回重开也走这里）
    // ============================================================
    //难度选择界面放在 display.js（USTC.show_difficulty），这里只转发，
    //这样 ?nowelcome 跳过欢迎演出时轮回重开也能选难度。
    function showDifficulty(opts){ return USTC.show_difficulty(opts); }

    // ============================================================
    // 对外暴露（方便调试 / 测试）
    // ============================================================
    window.USTC_WELCOME = {
        config: CFG,
        name: readName,
        get phase() { return phase; },
        // 文本不可跳过，所以没有 skip / skipAll 这类入口。
        finish: finish,
        // 轮回重开时单独弹一次难度选择（isplaying 由 story 负责，这里只管选）
        show_difficulty: showDifficulty,
        // 清掉名字，下次打开就重新问
        forget: function () { try { localStorage.removeItem(NAME_KEY); } catch (e) {} },
    };
})();
