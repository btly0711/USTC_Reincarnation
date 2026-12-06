// ★ 这是可以改的地方：在文件里搜「★」就能找到所有数值/规则的入口。
"use strict";

// ── USTC-Reincarnation —— 主逻辑 ──

//全局命名空间：两个 js 文件靠它互相传递东西
window.USTC = window.USTC || {};

const GAME_VERSION = 'V0.15';
// ★ 逻辑帧率与自动保存间隔（一般不用动）
const _T = (window.USTC_DATA && USTC_DATA.TIMING) || {}; // ★ 流速/帧率都在 data.js 的 TIMING 里

const TICKSPEED = _T.ticksPerSecond; // ★ 逻辑帧率（data.js TIMING.ticksPerSecond）
const AUTOSAVE_INTERVAL = 30;//秒

//开局时间：2027-07-01 00:00 = 从 2027-01-01 起第 181 天
// ★ 开局时间（260640 = 2027-07-01 00:00）
const START_CUR = _T.startMinute; // ★ 开局时间（data.js TIMING.startMinute）

// ★ 时间流速：空闲 6 游戏分钟/现实秒；学习 240（1 秒 = 4 小时）
const IDLE_SPD = _T.idleSpeed; // ★ 空闲流速（data.js TIMING.idleSpeed）
const ACTION_SPD = _T.actionSpeed; // ★ 学习/睡觉流速（data.js TIMING.actionSpeed）
const ACTION_SECONDS = _T.actionSeconds; // ★ 快进时长（data.js TIMING.actionSeconds）

// ★ 当前难度（欢迎页选的；开局资源与各种乘区都读它）
function current_difficulty_key(){
    try {
        const k = localStorage.getItem("ustc_difficulty");
        if(k) return k;
    } catch(e) {}
    return "normal";
}
USTC.current_difficulty_key = current_difficulty_key;
function difficulty_preset(){
    const D = window.USTC_DATA;
    return (D && D.difficulty_of) ? D.difficulty_of(current_difficulty_key()) : {key:"normal", mood:50, drive:50, sanity:10, intel_req:1, exp_need:1, intel_exp:1, price:1};
}
USTC.difficulty_preset = difficulty_preset;

/** 难度选择界面选完之后调用：写入难度，并把“初始情绪/内驱力/稳定度”按难度设一遍。 */
function apply_difficulty(key){
    const D = window.USTC_DATA;
    const d = (D && D.difficulty_of) ? D.difficulty_of(key) : null;
    if(!d) return;
    try { localStorage.setItem("ustc_difficulty", d.key); } catch(e) {}
    const p = USTC.player;
    if(p){
        p.difficulty = d.key;
        p.resources = p.resources || {};
        p.resources.mood = d.mood;
        p.resources.drive = d.drive;
        p.resources.sanity = d.sanity;
        if(USTC.stats && USTC.stats.clamp_resources) USTC.stats.clamp_resources();
        if(USTC.save_to_local) USTC.save_to_local();
    }
}
USTC.apply_difficulty = apply_difficulty;

// ★ 新档初始值：资源、科气、商店、学习模式、时间
function default_player(rebirth){
    const diff = difficulty_preset();
    return {
        paused:false,//暂停：时间与经验都不再增长（渲染照常跑，按钮还能点）
        time:{
            cur:START_CUR,//游戏内时间，存储单位:分钟（1天=1440分钟，公历闰年规则）
                  //0 = 2027-07-01 00:00，年级界限见 display.js 的 minutes_to_calendar
            spd:IDLE_SPD,//流速，单位:分钟/秒。空闲时 6（10 现实秒 = 1 游戏小时），学习中 240（1 现实秒 = 4 游戏小时）
            action_left:0,//操作快进还剩几现实秒；归零就回落到 IDLE_SPD
            auto:true,//true=由游戏自己决定流速（学习时快、闲着时慢）；手动 setSpeed 会关掉它
            save:0,//自动保存计数器，达到 AUTOSAVE_INTERVAL 触发保存
        },
        resource:{
            kq:25,//科气值(KeQi)，单位 kq。初始25
        },
        difficulty: diff.key,//难度：easy / normal / hard / hell
        resources:{
            intellect:10,//智力（初始 10；学习会攒经验条，满一格 +1）
            energy:100,//精力
            stress:0,//压力
            mood:diff.mood,//情绪（开局的情绪由难度决定）
            sanity:diff.sanity,//精神稳定度
            sanity_cap:10,//稳定度上限（每崩溃一次 −1，见 stats.js 的 maybe_breakdown）
            drive:diff.drive,//内驱力
            health:100,//健康
        },
        // 智力经验条：攒满「10 + 4 × 当前智力」点，智力 +1（见 stats.js 的 intel_exp_need）
        intel_exp:0,
        course:{
            selected:"数学分析",//当前正在学的课程名（新的选课系统会覆盖它）
            progress:{},//各课程的 {lv,exp}，唯一数据源，直接随存档保存
            second:"",//“一心二用”时的副课（同一时间练第二门）
            third:"",//“一心三用”时的第三门（需要 parallel 升到 2 级）
        },
        // 选课（每学年一次）：当前学年 + 这一学年选了哪些课 + 是否已确认
        plan:{
            year:1,//第几学年（1~4，5 = 大四读完等毕业）
            picked:[],//本学年选中的课程名
            confirmed:false,//是否已确认（确认后开始上课）
            revealed:[],//课程树里已经展开过的节点
        },
        // 每学年选过哪些课，期末结算时只结算这些
        year_courses:{},
        record:{},
        study:{
            mode:"normal",
            unlocked:["normal"],   // 已解锁的学习模式（解锁后永不回锁）
            active:false,//是否正在学习：true 时按学习流速走，false 就是空闲流速。只能由玩家点“开始学习”打开
        },
        shop:{
            dorm:{tier:1, days:3},//住宿：{tier:档位, days:还剩几天}（买天数，到期自动降档）
            food:{tier:1, days:3},//伙食：同上
            dormUnlocked:1,//住宿已解锁到的最高档位（永不回锁）
            foodUnlocked:1,//食物已解锁到的最高档位
            owned:{},//其他类一次性购买：{laptop:true}
            seen:{},//其他类已经“见过”的商品（有 1/3 价格就见过，之后不再隐藏）
            specials:{},//学年限定的特殊商品：{review:{year}, classmate:{year,course}}
        },
        inventory:{},//背包：{doctor:2, coffee:1}（买来的一次性商品，主界面点一下就用）
        buffs:{},//限时效果：{coffee:{until:游戏分钟, eff:1.12}}
        upgrades:{},//升级等级：{memory:2, parallel:1}
        rest:{
            active:false,//是否正在休息/冥想
            kind:"",//"rest" 睡觉 / "meditate" 冥想
        },
        coma:{
            timer:0,//精力归零后的 2 秒延迟（>0 表示正在倒计时）
        },
        achievements:{},//成就：{cleared:true} 表示已经通关过一次
        exam:{
            settled:0,//已经结算到第几个学年（0=还没结算过大一）
            results:{},//各学年结算下来的成绩：{"0":{课程名:{grade,gpa,lv}}, ...}
        },
        run:{
            status:"studying",//studying=修业 / expelled=劝退 / quit=退学 / died=死亡
            multiplier:0.10,//轮回系数（劝退或退学时记成 0.10；加成 = 1 + 最高等级 × 系数）
            spd_before:null,//退学前的流速，轮回时恢复用
        },
        mood_timer:0,//“唯我独尊”已经持续了几秒（用于 4 秒后掉回 75）
        credits_earned:0,//已经拿到的学分总数（★ 超出往年要求的部分会结转给下一学年）
        story_seen:[],//已经看过的剧情 id（只播一次的剧情靠它记住）
        story_last:{},//每条剧情上次播放的游戏时间（配合 cooldown_days）
        //轮回：跨周目保留。bonus 是每门课的轮回加成（经验乘区）
        rebirth: rebirth || {count:0, bonus:{}},
        display:{
            tab:"family",//当前选项卡
            format:0,//计数法
        }
    };
}
USTC.player = default_player();

// ============================================================
// 轮回重置
// ============================================================
//把本周目的一切重置回开局状态，只保留：
//  ·【设置】里的选项（display.tab / display.format）
//  · 跨周目的轮回数据（rebirth）
USTC.reset_after_rebirth = function(rebirth){
    const display = USTC.player.display || {tab:"family", format:0};
    USTC.player = default_player(rebirth);
    USTC.player.display = display;
    //轮回页在新周目里是进不去的，保险起见切回课程页
    if(USTC.player.display.tab === "run") USTC.player.display.tab = "family";
};

// ── 启动与主循环 ──
function prepareGame(){
    //读取本地存档
    try{load_from_local()}
    catch(error) {console.error("加载本地存档时出错！");
        console.error(error);}

    //?tab=exam …：调试用，直接打开某个选项卡（不影响存档里的选项卡）
    const tabParam = /[?&]tab=([a-z]+)/.exec(location.search);
    const TAB_NAMES = ["family", "exam", "work", "upgrade", "settings"];
    if(tabParam && TAB_NAMES.includes(tabParam[1])) USTC.player.display.tab = tabParam[1];

    //恢复选项卡显示状态
    document.getElementById(`${USTC.player.display.tab}_button`).classList.add("tab_button_active");
    document.getElementById(`${USTC.player.display.tab}_content`).style.display = 'block';

    document.getElementById("cur_version").innerText = GAME_VERSION;
    document.getElementById("loading_screen").style.display='none';

    if(USTC.stats && USTC.stats.load) USTC.stats.load();
    if(USTC.courseview && USTC.courseview.load) USTC.courseview.load();

    USTC.renderGame(0.02);//先刷一次，暂停按钮的初始文字才对
    // 上一局已经结束（劝退/退学/死亡/毕业）：刷新后把结局面板重新摆出来
    if(USTC.show_end_of_run) USTC.show_end_of_run();

    let lastTime = Date.now();
    let cnt_t = 0,sum_t = 0,adt = 0.2;
    setInterval(()=>{
        let now = Date.now();
        let dt = (now - lastTime);
        cnt_t += 1,sum_t += dt;
        if(cnt_t >= 10){
            cnt_t = 0;
            adt = sum_t;
            sum_t = 0;
        }//每10帧统计一次实际耗时，用于TPS监测
        lastTime = now;
        updateGame(Math.min(dt / 1000, 0.25));
        USTC.renderGame(adt / 10000);
    },1000/TICKSPEED);
}
USTC.prepareGame = prepareGame;

// 流速常量（courseview.js 在选课/总结界面关闭时要恢复流速，需要这两个数）
USTC.SPEED = { idle: IDLE_SPD, action: ACTION_SPD };

// ============================================================
// 游戏更新
// ============================================================
function updateGame(dt){
    //dt:现实中实际经过的秒数
    //暂停时不推进时间、也不给经验。渲染仍然每帧执行，所以按钮和界面都正常。
    if(USTC.player.paused){
        USTC.player.time.save = 0;//暂停期间不累计自动保存计时
        return;
    }

    // 睡觉 / 冥想期间时间照常流动（和学习同流速），但资源交给 courseview 的 rest_tick
    const sleeping = !!(USTC.player.rest && USTC.player.rest.active);

    USTC.player.time.cur += USTC.player.time.spd * dt;

    // 操作快进的计时：到点了就回落到空闲流速（10 现实秒 = 1 游戏小时）
    const tm = USTC.player.time;
    if(tm.action_left > 0){
        tm.action_left -= dt;
        if(tm.action_left <= 0){
            tm.action_left = 0;
            tm.spd = IDLE_SPD;
        }
    }

    // 自动流速：只有玩家点了“开始学习”才加速（1 现实秒 = 4 游戏小时）；
    // 停止学习、还没选课、学期结束时都回到空闲流速（10 现实秒 = 1 游戏小时）。
    // 手动 setSpeed 之后 auto 会关掉，这里不再覆盖。
    if(tm.auto){
        tm.spd = (sleeping || (USTC.player.study && USTC.player.study.active)) ? ACTION_SPD : IDLE_SPD;
    }

    //选中课程的等级/经验累积（display.js 里实现）
    if(!sleeping) USTC.gain_exp(dt);

    // 昏迷倒计时：精力归零后 2 秒强制进入睡觉界面（这 2 秒里会挂上“昏迷”状态）
    if(!sleeping && USTC.player.coma && USTC.player.coma.timer > 0){
        USTC.player.coma.timer -= dt;
        if(USTC.player.coma.timer <= 0){
            USTC.player.coma.timer = 0;
            if(USTC.courseview && USTC.courseview.force_sleep) USTC.courseview.force_sleep();
        }
    }
    // 休息 / 冥想：由 courseview 自己的循环接管（时间照走，房租照扣），其它模拟先停
    if(sleeping){
        USTC.update_dorm(dt);
        return;
    }

    //新系统（V0.16）：按游戏内小时推进 精力/压力/情绪/内驱力/稳定度/健康 与智力经验条。
    //tick 内部会把“游戏小时”换算成现实秒，所以所有公式都按“每秒”写就行。
    if(USTC.stats && USTC.stats.tick){
        USTC.stats.tick(USTC.player.time.spd * dt / 60);
    }

    //商城的房租/饭钱结算（按游戏内时间扣 kq，归零自动退回免费档）
    USTC.update_dorm(dt);
    //解锁标记：科气够了就把档位记下来，永不回锁
    USTC.check_unlocks();
    //期末考试：学年一结束就把成绩结算并冻结
    USTC.settle_exams();
    //学年结束：弹总结，点“继续”才进入下一学年（选课）
    if(USTC.courseview && USTC.courseview.check_year_end){
        USTC.courseview.check_year_end();
    }
    // 选课 / 学年总结界面开着的时候先不判定劝退与毕业，
    // 否则总结还没看完就跳出“你被劝退了”的弹窗。
    const overlayOpen = !!(USTC.courseview &&
        ((USTC.courseview.pick_visible && USTC.courseview.pick_visible()) ||
         (USTC.courseview.summary_visible && USTC.courseview.summary_visible())));

    //劝退判定：不及格学分超过 20 就退学（结算之后才可能触发）
    if(!overlayOpen) USTC.check_withdrawal();
    //毕业判定：到 2031-08-30 时间钉住（没被劝退才有资格）
    if(!overlayOpen) USTC.check_graduation();

    // ↓↓↓ 玩法更新待填充，例如：
    // updateKq(dt);

    USTC.player.time.save += dt;
    if(USTC.player.time.save >= AUTOSAVE_INTERVAL) save_to_local();
}

// ── 暂停 / 调速（dev） ──
function toggle_pause(){
    USTC.player.paused = !USTC.player.paused;
    USTC.renderGame(0.02);//立刻刷新一次按钮文字
    return USTC.player.paused;
}
USTC.toggle_pause = toggle_pause;

function setSpeed(x){
    if(x === undefined) return USTC.player.time.spd;
    const v = Number(x);
    if(!Number.isFinite(v) || v < 0){
        console.warn("setSpeed: 需要一个非负数字，例如 USTC.setSpeed(3000)");
        return USTC.player.time.spd;
    }
    USTC.player.time.spd = v;
    //手动设流速时把“操作快进”的计时清掉，免得下一帧又被拉回空闲流速
    USTC.player.time.action_left = 0;
    //手动设过流速就关掉自动流速，不然 updateGame 每帧都会把它覆盖回去
    USTC.player.time.auto = false;
    console.log("流速已设为 " + v + " 游戏分钟/现实秒（现实1秒 = " + (v/60).toFixed(2) + " 游戏小时）");
    return v;
}
USTC.setSpeed = setSpeed;
USTC.speed = setSpeed;//简写：USTC.speed(600)

function act(seconds){
    const t = USTC.player.time;
    t.auto = true;//交回给游戏自己调度
    const s = (seconds === undefined) ? ACTION_SECONDS : Number(seconds);
    if(!Number.isFinite(s) || s <= 0){
        t.action_left = 0;
        t.spd = IDLE_SPD;
        return IDLE_SPD;
    }
    t.spd = ACTION_SPD;
    t.action_left = Math.max(t.action_left, s);
    return t.spd;
}
USTC.act = act;
console.log("可用命令：USTC.toggle_pause()  暂停/继续　USTC.setSpeed(3000)  改流速　USTC.act(1)  操作快进");

// ============================================================
// 存档：序列化 / 反序列化
// ============================================================
function get_save_string() {
    //课程进度本来就存在 USTC.player.course.progress 上，直接序列化即可
    return btoa(encodeURIComponent(JSON.stringify(USTC.player)));
}
function load_from_save(save) {
    const json = decodeURIComponent(atob(save));
    const loaded = JSON.parse(json);
    validate_player(loaded);
    USTC.player = loaded;
    //给读进来的进度补齐缺失的课程条目，并刷新显示
    USTC.reload_courses();
}
//检查存档是否含有必备字段，避免读到不完整/不匹配的存档后游戏直接崩掉
function validate_player(p){
    const TABS = ["family","exam","work","upgrade","settings"];
    if(!p || typeof p !== "object") throw new Error("存档内容不是对象");
    if(p.time == null || typeof p.time !== "object") throw new Error("存档缺少 time 字段");
    if(!Number.isFinite(p.time.cur) || !Number.isFinite(p.time.spd)) throw new Error("存档的 time 字段不是合法数值");
    if(typeof p.time.save !== "number") p.time.save = 0;
    //操作快进的剩余时间（旧存档没有这个字段）
    if(!Number.isFinite(p.time.action_left) || p.time.action_left < 0) p.time.action_left = 0;
    if(typeof p.time.auto !== "boolean") p.time.auto = true;
    if(p.display == null || typeof p.display !== "object") p.display = {};
    if(!TABS.includes(p.display.tab)) p.display.tab = "family";
    if(typeof p.display.format !== "number") p.display.format = 0;
    if(typeof p.paused !== "boolean") p.paused = false;
    //选课/总结界面弹出时是“临时暂停”，存档里不该带着这个临时状态
    if(p.__paused_by_overlay){
        p.paused = !!p.__paused_before;
    }
    delete p.__paused_by_overlay;
    delete p.__paused_before;
    //商城的住宿档位
    if(p.shop == null || typeof p.shop !== "object") p.shop = {};
    //住宿 / 伙食：新格式是 {tier, days}；老存档是数字（档位）→ 迁移成 3 天
    for(const kind of ["dorm","food"]){
        let v = p.shop[kind];
        if(typeof v === "number"){
            v = {tier: Number.isInteger(v) && v >= 0 ? v : 1, days: 3};
        }
        if(v == null || typeof v !== "object") v = {tier: 1, days: 3};
        v.tier = (Number.isInteger(v.tier) && v.tier >= 0) ? v.tier : 1;
        v.days = Number.isFinite(v.days) && v.days > 0 ? v.days : 0;
        p.shop[kind] = v;
    }
    //背包 / 身上的限时效果 / 已买的升级
    if(p.inventory == null || typeof p.inventory !== "object") p.inventory = {};
    for(const k of Object.keys(p.inventory)){
        const n = Math.floor(p.inventory[k]);
        if(!Number.isFinite(n) || n <= 0) delete p.inventory[k];
        else p.inventory[k] = n;
    }
    if(p.buffs == null || typeof p.buffs !== "object") p.buffs = {};
    for(const k of Object.keys(p.buffs)){
        const b = p.buffs[k];
        if(b == null || typeof b !== "object" || !Number.isFinite(b.until)) delete p.buffs[k];
    }
    if(p.upgrades == null || typeof p.upgrades !== "object") p.upgrades = {};
    for(const k of Object.keys(p.upgrades)){
        const lv = Math.floor(p.upgrades[k]);
        if(!Number.isFinite(lv) || lv <= 0) delete p.upgrades[k];
        else p.upgrades[k] = lv;
    }
    //难度 / 休息 / 昏迷 / 成就
    if(typeof p.difficulty !== "string") p.difficulty = current_difficulty_key();
    if(p.rest == null || typeof p.rest !== "object") p.rest = {active:false, kind:""};
    if(typeof p.rest.active !== "boolean") p.rest.active = false;
    if(p.rest.kind !== "rest" && p.rest.kind !== "meditate") p.rest.kind = "";
    if(p.rest.active && !p.rest.kind) p.rest.active = false;
    if(p.coma == null || typeof p.coma !== "object") p.coma = {timer:0};
    if(!Number.isFinite(p.coma.timer) || p.coma.timer < 0) p.coma.timer = 0;
    //刷新/读档时如果正卡在睡觉界面，直接醒过来，避免存档被“锁死”
    if(p.rest && p.rest.active){ p.rest.active = false; p.rest.kind = ""; p.paused = false; }
    if(p.achievements == null || typeof p.achievements !== "object") p.achievements = {};
    //“一心二用”的副课
    //先保证 course 是对象，再补 second / third（老存档可能没有 course）
    if(p.course == null || typeof p.course !== "object") p.course = {};
    if(typeof p.course.second !== "string") p.course.second = "";
    if(typeof p.course.third !== "string") p.course.third = "";
    if(!Number.isInteger(p.shop.dormUnlocked) || p.shop.dormUnlocked < 0) p.shop.dormUnlocked = 1;
    if(!Number.isInteger(p.shop.foodUnlocked) || p.shop.foodUnlocked < 0) p.shop.foodUnlocked = 1;
    if(p.shop.owned == null || typeof p.shop.owned !== "object") p.shop.owned = {};
    if(p.shop.seen == null || typeof p.shop.seen !== "object") p.shop.seen = {};
    if(p.shop.specials == null || typeof p.shop.specials !== "object") p.shop.specials = {};
    //期末考试成绩：结算进度 + 各学年存下来的成绩
    if(p.exam == null || typeof p.exam !== "object") p.exam = {};
    if(!Number.isInteger(p.exam.settled) || p.exam.settled < 0) p.exam.settled = 0;
    if(p.exam.results == null || typeof p.exam.results !== "object") p.exam.results = {};
    //学业状态（修业/劝退/退学）与轮回系数
    if(p.run == null || typeof p.run !== "object") p.run = {};
    if(!["studying","expelled","quit","graduated","died"].includes(p.run.status)) p.run.status = "studying";
    //轮回系数：JSON 存不了 Infinity（会变成 null），读回来时还原
    if(p.run.multiplier === null) p.run.multiplier = Infinity;
    else if(typeof p.run.multiplier !== "number" || Number.isNaN(p.run.multiplier)) p.run.multiplier = 0.10;
    if(!Number.isFinite(p.run.spd_before)) p.run.spd_before = null;
    //“唯我独尊”计时（秒）
    if(typeof p.mood_timer !== "number" || !Number.isFinite(p.mood_timer) || p.mood_timer < 0) p.mood_timer = 0;
    //已拿到手的学分（学分结转用）
    if(typeof p.credits_earned !== "number" || !Number.isFinite(p.credits_earned) || p.credits_earned < 0) p.credits_earned = 0;
    //剧情：看过哪些（只播一次的剧情靠它记住）、每条上次播放的时间
    if(!Array.isArray(p.story_seen)) p.story_seen = [];
    p.story_seen = p.story_seen.filter(x => typeof x === "string");
    if(p.story_last == null || typeof p.story_last !== "object") p.story_last = {};
    //轮回：跨周目保留的次数与逐技能加成
    if(p.rebirth == null || typeof p.rebirth !== "object") p.rebirth = {count:0, bonus:{}};
    if(!Number.isInteger(p.rebirth.count) || p.rebirth.count < 0) p.rebirth.count = 0;
    if(p.rebirth.bonus == null || typeof p.rebirth.bonus !== "object") p.rebirth.bonus = {};
    //修业状态是进不去轮回页的，存档里万一是 run 就退回课程页
    if(p.display.tab === "run" && p.run.status === "studying") p.display.tab = "family";
    //老存档没有 resource / course 字段，用默认值补上
    if(p.resource == null || typeof p.resource !== "object") p.resource = {};
    if(!Number.isFinite(p.resource.kq)) p.resource.kq = 25;
    //8 项资源里的另外 7 项
    if(p.resources == null || typeof p.resources !== "object") p.resources = {};
    for(const r of (window.USTC_DATA ? USTC_DATA.RESOURCES : [])){
        if(r.key === "kq") continue;
        if(!Number.isFinite(p.resources[r.key])) p.resources[r.key] = r.init;
    }
    //智力经验条（老存档补 0）
    if(!Number.isFinite(p.intel_exp) || p.intel_exp < 0) p.intel_exp = 0;
    //稳定度上限：每崩溃一次 −1，老存档默认 10
    if(!Number.isFinite(p.sanity_cap) || p.sanity_cap <= 0 || p.sanity_cap > 10) p.sanity_cap = 10;
    //选课：当前学年 + 已选 + 是否确认
    if(p.plan == null || typeof p.plan !== "object") p.plan = {};
    if(!Number.isInteger(p.plan.year) || p.plan.year < 1 || p.plan.year > 5) p.plan.year = 1;
    if(!Array.isArray(p.plan.picked)) p.plan.picked = [];
    p.plan.picked = p.plan.picked.filter(n => typeof n === "string");
    if(typeof p.plan.confirmed !== "boolean") p.plan.confirmed = false;
    //课程树里展开过的节点（点过哪些灰框）
    if(!Array.isArray(p.plan.revealed)) p.plan.revealed = [];
    p.plan.revealed = p.plan.revealed.filter(n => typeof n === "string");
    //每学年选过哪些课（期末结算时只结算这些）
    if(p.year_courses == null || typeof p.year_courses !== "object") p.year_courses = {};
    for(const k of Object.keys(p.year_courses)){
        if(!Array.isArray(p.year_courses[k])) delete p.year_courses[k];
    }
    //成绩记录（新系统）
    if(p.record == null || typeof p.record !== "object") p.record = {};
    //学习模式 +“是否正在学习”（由玩家点“开始学习”开关）
    if(p.study == null || typeof p.study !== "object") p.study = {};
    if(typeof p.study.mode !== "string") p.study.mode = "normal";
    if(typeof p.study.active !== "boolean") p.study.active = false;
    if(!Array.isArray(p.study.unlocked)) p.study.unlocked = ["normal"];
    p.study.unlocked = p.study.unlocked.filter(function (k) { return typeof k === "string"; });
    if(p.study.unlocked.indexOf("normal") < 0) p.study.unlocked.push("normal");
    //没确认选课（或本年一门课都没选）就不该在“学习中”状态里
    if(!p.plan.confirmed || !p.plan.picked.length) p.study.active = false;
    if(p.course == null || typeof p.course !== "object") p.course = {};
    if(typeof p.course.selected !== "string") p.course.selected = "数学分析";
    //老存档没有 progress：留空对象，display.js 会按 Lv.0 初始化
    if(p.course.progress == null || typeof p.course.progress !== "object") p.course.progress = {};
    //顺手把进度里的脏数据洗一遍，免得坏存档把 Lv.0 之类的写进去
    for(const k of Object.keys(p.course.progress)){
        const e = p.course.progress[k];
        if(e == null || typeof e !== "object"){ delete p.course.progress[k]; continue; }
        e.lv  = (typeof e.lv === "number" && e.lv >= 0) ? Math.floor(e.lv) : 0;
        e.exp = (typeof e.exp === "number" && e.exp >= 0) ? e.exp : 0;
    }
    return p;
}

// ============================================================
// 本地存档
// ============================================================
// ★ 存档名（改掉等于换一个存档槽）
const SAVE_KEY = 'USTC_Reincarnation_Local_Save';
function save_to_local(){
    USTC.player.time.save = 0;
    localStorage.setItem(SAVE_KEY,get_save_string());
}
USTC.save_to_local = save_to_local;
function load_from_local(){
    let item = localStorage.getItem(SAVE_KEY);
    if(item == null) return;
    load_from_save(item);
}

// ── 硬重置 ──
function hard_reset() {
    const CONFIRM_TEXT = "Goodbye,USTC_Reincarnation";
    const input = prompt(
        `确定要硬重置吗？\n所有进度将永久丢失，无法恢复。\n\n输入 "dev" 或 "${CONFIRM_TEXT}" 以确认：`
    );
    if (input === null) return;
    if (input === "Sayuki2026") {
        if (typeof USTC.enable_dev === "function") {
            USTC.enable_dev();
            alert("DEV 功能已开启（按 F2 可显示/隐藏面板）。");
        } else {
            alert("DEV 模块未加载。");
        }
        return;
    }
    //后门：dev 三个字母直接过，省得每次手打那一长串
    if (input !== "dev" && input !== CONFIRM_TEXT) {
        alert("已取消硬重置。");
        return;
    }
    try {
        localStorage.clear();
        //硬重置/刷新之前，先把页面上的特效关掉（乱码、红边、黑屏、剧情页）
        if(USTC.fx && USTC.fx.reset) USTC.fx.reset();
    } catch (e) {
        console.error("硬重置失败:", e);
        alert("清空存档失败，请手动清除浏览器数据。");
        return;
    }
    location.reload();
}
USTC.hard_reset = hard_reset;

// ── 导出 / 导入存档文件 ──
function format_timestamp(d = new Date()) {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
         + `_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}
function save_to_file() {
    const data = get_save_string();
    const blob = new Blob([data], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `USTC_Reincarnation ${GAME_VERSION} ${format_timestamp()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}
USTC.save_to_file = save_to_file;

document.getElementById("load-file-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            load_from_save(reader.result);
            console.log("读档成功");
        } catch (err) {
            console.error(err);
            alert("存档无效");
        }
    };
    reader.readAsText(file);
});
