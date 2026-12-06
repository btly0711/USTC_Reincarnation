// ★ 这是可以改的地方：在文件里搜「★」就能找到所有数值/规则的入口。
"use strict";

// ── USTC-Reincarnation —— 显示层 ──
// 课程经验/评级、商城、考试结算、毕业与轮回、数字与历法格式化。
// 想调数值 → 搜「★」（经验曲线、商城价格、评级表、劝退线都在本文件）。

// ── 选项卡切换 ──
function change_tab(target){
    document.getElementById(`${USTC.player.display.tab}_button`).classList.remove("tab_button_active");
    document.getElementById(`${USTC.player.display.tab}_content`).style.display = 'none';
    //卸载选项卡以及按钮激活
    USTC.player.display.tab = target;
    document.getElementById(`${USTC.player.display.tab}_button`).classList.add("tab_button_active");
    document.getElementById(`${USTC.player.display.tab}_content`).style.display = 'block';
    //加载选项卡以及按钮激活
}
USTC.change_tab = change_tab;

// ── 渲染入口 ──
function renderGame(adt){
    renderMain(adt);
    switch (USTC.player.display.tab){
        case 'family':
            renderFamily();
            break;
        case 'pick':
            // 选课页（courseview.js）：学分进度、可选课程、确认按钮
            if(USTC.courseview) USTC.courseview.render();
            break;
        case 'exam':
            renderExam();
            break;
        case 'work':
            renderWork();
            break;
        case 'upgrade':
            renderUpgrade();
            break;
        case 'settings':
            renderSettings();
            break;
    }
}//渲染当前页面
USTC.renderGame = renderGame;

function renderMain(adt){
    document.getElementById("tps_monitor").innerText = `TPS:${Math.round(1/adt)}(${Math.round(adt*1000)})`;
    document.getElementById("autosave_monitor").innerText = Math.round(USTC.player.time.save);

    document.getElementById("time_cur").innerText = format_timept(USTC.player.time.cur);
    //第X轮回（count 是已完成的轮回次数，所以首次游玩是第1轮回）
    const rebLine = document.getElementById("rebirth_count_line");
    if(rebLine) rebLine.innerText = '第' + (rebirth_count() + 1) + '轮回';
    const spd = USTC.player.time.spd;
    const spdEl = document.getElementById("time_spd");
    if(spdEl){
        if(spd <= 0) spdEl.innerText = '暂停';
        else if(spd >= 60) spdEl.innerText = Math.round(spd / 60) + ' 小时/秒';
        else spdEl.innerText = Math.round(spd) + ' 分钟/秒';
    }

    renderPause();
    renderExamCountdown();
    renderRun();
    renderResources();
    // ★ 课程图每帧刷新（进度条/评级/状态/详情都靠它），只在“课程”页可见时才刷
    if(USTC.courseview && USTC.courseview.render && USTC.player.display.tab === "family"){
        USTC.courseview.render();
    }
    // 限时道具（buff）：到期判定放在主循环，每帧都跑 —— 睡觉/冥想时 tick 会提前 return
    if(USTC.stats && USTC.stats.expire_buffs) USTC.stats.expire_buffs();
    render_buffs();
}

// ── 顶部“限时效果”小条：咖啡 / 褪黑素 / 宿醉 等，显示剩余游戏小时 ──
function render_buffs(){
    const bar = document.getElementById("buff_bar");
    if(!bar) return;
    const list = (USTC.stats && USTC.stats.buff_list) ? USTC.stats.buff_list() : [];
    const sig = list.map(b => b.id + ":" + Math.ceil(b.left)).join("|");
    if(bar.dataset.sig === sig) return;   // 只在变化时重建，避免每帧换 DOM
    bar.dataset.sig = sig;
    bar.innerHTML = list.map(b =>
        '<span class="buff_chip" title="剩余 ' + Math.ceil(b.left) + ' 游戏小时">' + b.name +
        ' <b>' + Math.ceil(b.left) + 'h</b></span>'
    ).join("");
}

//暂停按钮的文字与样式
function renderPause(){
    const paused = USTC.player.paused === true;
    const btn = document.getElementById("pause_button");
    if(btn){
        btn.innerText = paused ? '继续' : '暂停';
        btn.classList.toggle("paused", paused);
    }
    //暂停时整体变暗，一眼能看出来
    const content = document.getElementById("main_content");
    if(content) content.classList.toggle("paused_dim", paused);
}

// ── 右侧资源栏 ──
function renderResources(){
    if(USTC.stats) USTC.stats.render();
}

// ── 课程表（课程 选项卡） ──
USTC.player = USTC.player || {
    time:{cur:0, spd:300, save:0},
    resource:{kq:25},
    resources:{},
    course:{selected:"数学分析"},
    shop:{dorm:1},
    display:{tab:"family", format:0}
};

//基础经验获取速度：1/h 游戏内时间（300游戏分钟/现实秒 = 5游戏小时/现实秒）
// ★ 经验获取速度：每游戏小时涨多少经验（整体快慢改这里）
const _R = (window.USTC_DATA && USTC_DATA.RULES) || {}; // ★ 数值都在 data.js 的 RULES 里

const BASE_EXP_PER_HOUR = _R.expPerHour;
//升级所需经验 = BASE_EXP_REQ * pts * 学年倍率 * GROWTH^lv（lv 从 0 开始）
const BASE_EXP_REQ = _R.expBase;
// ★ 升级曲线：每升一级需求 ×这个数（改小 = 更好升级）
const EXP_GROWTH = _R.expGrowth;

//学年倍率：年级越高，课程越"贵"也越"值钱"
// ★ 学年倍率：高年级课程的经验需求倍数（大二以后大幅降低，保证能读到毕业）
const YEAR_EXP_MULT = _R.yearExp;
// ★ 学年倍率：科气值获取
const YEAR_KQ_MULT = _R.yearKq;

//科气值只作为货币使用，不再参与任何加成。
//（旧规则：1 + sqrt(kq)/10 的经验加成，已按 V0.16 资源栏改造删除。）
//函数名保留，方便外部仍然调用而不会报错，恒定返回 1。
function kq_bonus(kq){
    void kq;
    return 1;
}

//某个板块是否吃科气加成。水课不吃（按设定“不吃其他经验加成”）。
const KQ_SECTIONS = _R.kqSections;

function rebirth_bonus_of(c){
    const b = USTC.player.rebirth?.bonus;
    const v = b ? b[c.name] : undefined;
    return Number.isFinite(v) ? v : 1;
}
//轮回过几次
function rebirth_count(){
    return USTC.player.rebirth?.count ?? 0;
}

function course_rate_mult(c){
    let mult = USTC.stats ? USTC.stats.efficiency() : 1;
    for(const m of course_bonus_mults(c)) mult *= m;
    //道具的每个乘区各乘一次（例如笔记本的 *3 与 *2 是两个独立乘区）
    for(const m of item_rate_mults(c)) mult *= m;
    //轮回加成：逐技能，来自之前周目
    mult *= rebirth_bonus_of(c);
    return mult;
}

// ============================================================
// 技能效果的常量（必须在 COURSE_SECTIONS 之前：课程数据会引用 EFFECT_TIER）
// ============================================================
//档次 -> 指数。最终倍率 = 1 + EFFECT_BASE * 等级^指数
//例如【较多】Lv.4 = 1 + 0.10*4^1.5 = 1.8
// ★ 技能效果强度：倍率 = 1 + EFFECT_BASE × 等级^指数
const EFFECT_BASE = _R.effectBase;
// ★ 技能效果档次 → 指数（大量/较多/中量/少许/少量/没用）
const EFFECT_TIER = _R.effectTier;
//效果的“作用对象”怎么路由，以及哪些板块的效果已经实装
const EFFECT_SECTIONS = { "数学板块":true, "物理板块":true, "专业板块":true, "水课板块":true };
//【数理经验】只作用于数学、物理两类课程（水课、专业课不吃）
//文案里仍写作“理工科经验获取”，这里换算成对外的名字
const MATH_PHYS_SECTIONS = ["数学板块","物理板块"];
const EXP_TARGET = "理工科经验获取";
const EXP_TARGET_LABEL = "数理经验";
//全局经验（作用于所有课程）。注意文案里的后缀不会被剥掉，
//所以作用对象的完整写法就是“全部课程经验获取”。
const GLOBAL_EXP_TARGET = "全部课程经验获取";
const GLOBAL_EXP_LABEL = "全部课程";

//每门课的配置：
//  name / pts / effect  静态设定
//  req        解锁条件 {name:"前置课程名", lv:要求等级}；没有 req 就是一开始就开放
//  eff_over   单独覆盖某个作用对象的指数，例如力学的“数学分析”用 ^0.5 而不是 ^1.5
//  lv/exp     运行时进度，真正的数据存在 USTC.player.course.progress 里
//  section 的 year 决定这门课属于第几学年（影响经验需求、kq 获取、期末考试）
const UNLOCK_LV = _R.unlockLv;
const UNLOCK_LV_Y2 = _R.unlockLvY2;
//科气值获取：0.02/h * sqrt(学分) * (1 + 0.2*等级) * 学年倍率
// ★ 科气值收入：kq/h = KQ_RATE_BASE × √学分 × (1 + KQ_LV_BONUS×等级) × 学年倍率
const KQ_RATE_BASE = _R.kqRateBase;
const KQ_LV_BONUS = _R.kqLvBonus;
const HPD = _R.hoursPerDay;

// ★ 课程表只有一份，在 data.js 里（这里只是引用，别再复制一份）
const COURSE_SECTIONS = (window.USTC_DATA && USTC_DATA.COURSE_SECTIONS) || [];

// ============================================================
// 商城：住宿类 + 食物类（V0.05/V0.06）
// ============================================================
//price 单位 kq / 游戏日
//从第 2 档起需要“手里能付得起 100 天”的科气才解锁；
//但一旦解锁就永不回锁，所以解锁状态用 shop.*Unlocked 记最高档位，不实时判断 lv。
// ★ 商城解锁：第几档开始要科气门槛、要能付多少天的钱
const UNLOCK_DORM_START = _R.unlockDormStart;
const UNLOCK_DAYS = _R.unlockDays;

// ★ 住宿商品表（price = 科气/游戏日）
// ★ 消耗品 / 升级：数据在 data.js，改数值去那边
const CONSUMABLES = (window.USTC_DATA && USTC_DATA.CONSUMABLES) || [];
const UPGRADES = (window.USTC_DATA && USTC_DATA.UPGRADES) || [];
const upgrade_price = (window.USTC_DATA && USTC_DATA.upgrade_price)
    || ((def, lv) => Math.round(def.price * Math.pow(def.grow || 1, lv)));

const DORM_TIERS = _R.dormTiers;

// ★ 食物商品表
const FOOD_TIERS = _R.foodTiers;

//两类的门槛规则一样：第 UNLOCK_DORM_START 档起要能付 100 天
function tier_unlock_kq(tiers, i){
    if(i < UNLOCK_DORM_START) return 0;
    return tiers[i].price * UNLOCK_DAYS;
}

// ============================================================
// 商城：其他类
// ============================================================
//type:"permanent" 买断，永久生效
//type:"yearly"    本学年有效，学年一换就失效；一学年只能买一次
// ★ 一次性道具表
const ITEM_TIERS = _R.itemTiers;
//有 1/3 的价格就能看到这件商品（看到之后就一直在，不会因为花钱又消失）
const ITEM_REVEAL_RATIO = _R.itemRevealRatio;
//【收买同学】按原来的等级下限打折扣：A- 少 4 级、A 少 8 级、A+ 少 15 级
const CLASSMATE_DISCOUNT = {40:4, 50:8, 70:15};

//板块的排列顺序（course_list 用；增删板块只要改这个数组）
const SECTION_ORDER = COURSE_SECTIONS.map(s=>s.name);

//把板块名写进每门课（course_rate_mult 要用 c.section 判断吃不吃科气加成）。
//注意：学年 year 是写在各门课自己身上的（一个板块里同时有大一和大二的课），
//所以这里只补 section。
(function init_sections(){
    for(const sec of COURSE_SECTIONS){
        for(const c of sec.courses){
            c.section = sec.name;
            if(!c.year) c.year = 1;
        }
    }
})();

//把课程表拍平成一个列表，板块顺序按 SECTION_ORDER
function course_list(){
    const list = [];
    for(const secName of SECTION_ORDER){
        const sec = COURSE_SECTIONS.find(s=>s.name === secName);
        if(!sec) continue;
        for(const c of sec.courses){
            c.section = sec.name;
            if(!c.year) c.year = 1;
            list.push(c);
        }
    }
    return list;
}

//某一学年（1=大一 2=大二 …）的全部课程
function courses_of_year(year){
    return course_list().filter(c=>c.year === year);
}
//课程名 -> 课程对象（跨学年唯一）
function course_by_name(name){
    return course_list().find(c=>c.name === name) || null;
}
//课程数据覆盖到第几学年
function max_course_year(){
    let m = 1;
    for(const c of course_list()) if(c.year > m) m = c.year;
    return m;
}
//这门课的学年倍率
function year_exp_mult(c){ return YEAR_EXP_MULT[c.year] ?? 1; }
function year_kq_mult(c){ return YEAR_KQ_MULT[c.year] ?? 1; }

// ── 课程进度：唯一数据源是 USTC.player.course.progress ──
function course_progress(c){
    USTC.player.course = USTC.player.course || {};
    const prog = USTC.player.course.progress || (USTC.player.course.progress = {});
    let p = prog[c.name];
    if(p == null || typeof p !== "object"){
        p = prog[c.name] = {lv:0, exp:0};
    }
    return p;
}

//把配置里所有课程都补上进度条目（等级0、经验0），这样后面不用到处判空
function init_progress(){
    for(const c of course_list()) course_progress(c);
}

//解锁：前置课程达到要求等级才开放
function unlock_req_text(c){
    return c.req ? ('需要 ' + c.req.name + ' Lv.' + c.req.lv) : '';
}
function is_unlocked(c){
    if(!c.req) return true;
    const pre = course_list().find(x=>x.name === c.req.name);
    return !!pre && course_progress(pre).lv >= c.req.lv;
}
function is_deep_locked(c){
    if(!c.req) return false;
    const pre = course_by_name(c.req.name);
    if(!pre) return false;
    return !is_unlocked(pre);
}

function init_courses(){
    init_progress();
    //选中的课失效（或还没解锁）时，退回到第一门已解锁的课
    const list = course_list();
    const sel = selected_course_name();
    const selCourse = list.find(c=>c.name === sel);
    if(!selCourse || !is_unlocked(selCourse)){
        const first = list.find(is_unlocked);
        set_selected_course(first ? first.name : null);
    }
}

//选中的课程名（读存档变量，不靠布尔标记）
function selected_course_name(){
    return USTC.player.course?.selected ?? null;
}
function set_selected_course(name){
    USTC.player.course = USTC.player.course || {};
    USTC.player.course.selected = name;
}

// ── 技能效果 ──
function effect_parse(text){
    if(!text) return [];
    const out = [];
    const re = /加成(大量|较多|中量|少许|少量)([^，,。]*)/g;
    let m;
    while((m = re.exec(text)) !== null){
        const exp = EFFECT_TIER[m[1]];
        let rest = m[2].replace(/[技经]能?获取$/, "").trim();
        if(!rest) continue;
        const targets = rest.split(/、|，|,/).map(s=>s.trim()).filter(Boolean);
        out.push({exp:exp, targets:targets});
    }
    return out;
}

//这门课自己的效果条目（可能有多条）
function course_effects(c){
    if(!c.__effects) c.__effects = effect_parse(c.effect);
    return c.__effects;
}

//这门课是不是数学/物理类
function is_mathphys(c){
    return MATH_PHYS_SECTIONS.includes(c.section);
}

//效果 → 当前倍率；没实装的板块返回 null
function effect_mult_for(eff){
    if(!EFFECT_SECTIONS[eff.section]) return null;//这个板块的效果还没实装
    if(!(eff.exp > 0)) return null;
    const p = eff.course ? course_progress(eff.course) : null;
    const lv = p ? p.lv : 0;
    return 1 + EFFECT_BASE * Math.pow(lv, eff.exp);
}

//某个作用对象是否真的会落到“这门课”头上
function target_applies(target, c){
    if(target === EXP_TARGET) return is_mathphys(c);//数理经验：只给数学/物理类
    if(target === GLOBAL_EXP_TARGET) return true;//全局：所有课程
    return target === c.name;//具体课程名
}

//这门课的效果 → 某个作用对象的指数（可能被 eff_over 单独覆盖）
function effect_exp_for(src, eff, target){
    if(src.eff_over && typeof src.eff_over[target] === "number") return src.eff_over[target];
    return eff.exp;
}

function course_bonus_mults(c){
    const out = [];
    for(const sec of COURSE_SECTIONS){
        if(!EFFECT_SECTIONS[sec.name]) continue;//未实装的板块不加成
        for(const src of sec.courses){
            for(const eff of course_effects(src)){
                for(const t of eff.targets){
                    if(!target_applies(t, c)) continue;
                    const mult = effect_mult_for({
                        section:sec.name,
                        exp:effect_exp_for(src, eff, t),
                        course:src,
                    });
                    if(mult != null) out.push(mult);
                }
            }
        }
    }
    return out;
}

function effect_text(c){
    const effs = course_effects(c);
    if(effs.length === 0) return '—';//水课：确实没有效果

    const labels = [];
    let has_unimplemented = false;

    for(const eff of effs){
        for(const t of eff.targets){
            //每个作用对象单独算倍率，因为指数可能被 eff_over 覆盖
            const m = effect_mult_for({
                section:c.section,
                exp:effect_exp_for(c, eff, t),
                course:c,
            });
            const name = (t === EXP_TARGET) ? EXP_TARGET_LABEL
                       : (t === GLOBAL_EXP_TARGET) ? GLOBAL_EXP_LABEL
                       : t;
            if(m == null){ labels.push(name); has_unimplemented = true; }
            else labels.push(name + (m > 1.0001 ? ' x' + format_number(m) : ''));
        }
    }
    let str = labels.join('、');
    if(has_unimplemented) str += '（未实装）';
    return str;
}

//升到下一级需要多少经验 = 5 * pts * 学年倍率 * 1.3^lv
//等级从 Lv.0 开始，所以 Lv.0 的需求就是 5*pts*学年倍率（不带 -1）
//大二课程的基础需求是大一的 10 倍（YEAR_EXP_MULT）
function exp_need(c, lv){
    //难度会整体放大/缩小课程经验需求（DIFFICULTY 的 exp_need）
    const dif = (USTC.difficulty_preset) ? USTC.difficulty_preset().exp_need : 1;
    return BASE_EXP_REQ * c.pts * year_exp_mult(c) * Math.pow(EXP_GROWTH, lv) * dif;
}

//科气值获取速度：0.02/h * sqrt(学分) * (1 + 0.2*等级) * 学年倍率，单位 kq/游戏小时
//只算“正在练的那一门”，没有选中或暂停时为 0。大二的基础获取是大一的 2 倍。
//助教岗位升级会额外乘一个系数。
function kq_rate_of(c){
    if(!c) return 0;
    const p = course_progress(c);
    const up = (USTC.stats && USTC.stats.upgrade_mul) ? USTC.stats.upgrade_mul("kq") : 1;
    return KQ_RATE_BASE * Math.sqrt(c.pts) * (1 + KQ_LV_BONUS * p.lv) * year_kq_mult(c) * up;
}
//当前选中的课程（可能为 null）
function selected_course(){
    const name = selected_course_name();
    if(!name) return null;
    return course_list().find(x=>x.name === name) || null;
}
//当前科气值获取速度（kq / 游戏小时），暂停时为 0
function kq_rate_now(){
    if(USTC.player.paused) return 0;
    return kq_rate_of(selected_course());
}

//当前每日开销（住宿 + 食物，kq / 游戏日）
function kq_cost_per_day(){
    return dorm_now().price + FOOD_TIERS[food_index()].price;
}

//净流入（kq / 游戏日）= 获取 − 开销。负数说明在亏空。
function kq_net_per_day(){
    return kq_rate_now() * HPD - kq_cost_per_day();
}

// ★ 副课（一心二用）的效率系数：同时练两门时，第二门只吃这么多
const SECOND_EFF = _R.secondEff;

//练一门课：加经验、够经验就升级、同时产科气
function train_course(c, game_hours, eff){
    if(!c || !is_unlocked(c)) return;
    const p = course_progress(c);
    p.exp += BASE_EXP_PER_HOUR * game_hours * course_rate_mult(c) * eff;
    while(p.exp >= exp_need(c, p.lv)){
        p.exp -= exp_need(c, p.lv);
        p.lv += 1;
        if (USTC.story && USTC.story.on_level_up) USTC.story.on_level_up(c);
    }
    USTC.player.resource.kq = (USTC.player.resource.kq ?? 0) + kq_rate_of(c) * game_hours * eff;
}

function gain_exp(dt){
    if(!USTC.player.study || !USTC.player.study.active) return;
    const game_hours = (USTC.player.time.spd * dt) / 60;//游戏小时
    const exp_mult = (USTC.stats && USTC.stats.exp_mult) ? USTC.stats.exp_mult() : 1;
    const hrs = game_hours * exp_mult;

    const main = selected_course();
    train_course(main, hrs, 1);

    //副课：相当于“一心二用 / 一心三用”，只有买了 parallel 升级才生效
    const par = (USTC.stats && USTC.stats.upgrade_mul) ? USTC.stats.upgrade_mul("parallel") : 0;
    const extras = [USTC.player.course.second, USTC.player.course.third];
    for (let i = 0; i < extras.length; i++) {
        const nm = extras[i];
        if (!nm || (main && nm === main.name) || par < i + 1) continue;
        const c = course_by_name(nm);
        if (!c) continue;
        // 第二门 0.75 效率，第三门 0.6 效率
        train_course(c, hrs, i === 0 ? SECOND_EFF : SECOND_EFF * 0.8);
    }
}
USTC.gain_exp = gain_exp;
USTC.reload_courses = function(){
    //读档后调用：补进度条目 + 刷新显示（进度本来就在 player 上，不用搬）
    init_progress();
    renderFamily();
};

function select_course(name){
    const c = course_list().find(x=>x.name === name);
    if(!c || !is_unlocked(c)) return;
    set_selected_course(name);
    renderFamily();
}
USTC.select_course = select_course;

//经验获取速度（现实时间）：基础 1/h 游戏时间 -> 换算成 /现实秒
function exp_per_real_sec(spd){
    return BASE_EXP_PER_HOUR * (spd * 60) / 3600;
}

//学分方块：学年:学分，两个数字用不同颜色区分。
function pts_box_html(c){
    return '<span class="course_pts_box">'
         + '<span class="pts_year">' + c.year + '</span>'
         + ':<span class="pts_credit">' + c.pts + '</span>'
         + '</span>';
}

// ── 课程表：建表（只在加载时做一次） ──
function loadFamily(){
    if(USTC.courseview) USTC.courseview.load();
}

// ── 课程表：每帧刷新（只改值，不动结构） ──
function renderFamily(){
    // 课程图每帧刷新交给 courseview.js（卡片状态、评级、进度条、详情面板）。
    if(USTC.courseview) USTC.courseview.render();
}

// ── 商城：当前档位 / 剩余天数 ──
function tier_of(kind){
    const s = USTC.player.shop && USTC.player.shop[kind];
    const i = (s && typeof s === "object") ? s.tier : 0;
    const tiers = kind === "dorm" ? DORM_TIERS : FOOD_TIERS;
    return (Number.isInteger(i) && i >= 0 && i < tiers.length) ? i : 0;
}
function days_of(kind){
    const s = USTC.player.shop && USTC.player.shop[kind];
    return (s && typeof s === "object" && Number.isFinite(s.days)) ? s.days : 0;
}
function dorm_index(){ return tier_of("dorm"); }
function food_index(){ return tier_of("food"); }
function dorm_now(){
    return DORM_TIERS[dorm_index()];
}
/** 难度对价格的影响（购买与升级都乘这个）。 */
function diff_price(){
    return (USTC.difficulty_preset) ? USTC.difficulty_preset().price : 1;
}

// ── 商城：解锁标记（一经解锁永不回锁） ──
function tier_max_unlocked(kind){
    const shop = USTC.player.shop = USTC.player.shop || {};
    const key = kind === "dorm" ? "dormUnlocked" : "foodUnlocked";
    if(typeof shop[key] !== "number") shop[key] = 1;//前两档白送
    return shop[key];
}
function set_tier_max_unlocked(kind, v){
    const shop = USTC.player.shop = USTC.player.shop || {};
    shop[kind === "dorm" ? "dormUnlocked" : "foodUnlocked"] = v;
}
function tier_unlocked(kind, i){
    return i <= tier_max_unlocked(kind) && i >= 0;
}

//把当前科气能解锁的档位记下来（只在上升时改标记，永不下降）
function check_unlocks(){
    const kq = USTC.player.resource?.kq ?? 0;
    for(const kind of ["dorm","food"]){
        const tiers = (kind === "dorm") ? DORM_TIERS : FOOD_TIERS;
        let top = tier_max_unlocked(kind);
        while(top + 1 < tiers.length && kq >= tier_unlock_kq(tiers, top + 1)){
            top += 1;
            set_tier_max_unlocked(kind, top);
        }
    }
}
USTC.check_unlocks = check_unlocks;

// ── 商城：其他类（一次性购买的拥有状态与效果） ──
function owned_map(){
    const shop = USTC.player.shop = USTC.player.shop || {};
    if(shop.owned == null || typeof shop.owned !== "object") shop.owned = {};
    return shop.owned;
}
function owned(kind){
    return owned_map()[kind] === true;
}
//是否已经“见过”这件商品（有 1/3 的价格就见过；见过就不再消失）
function item_seen(i){
    const shop = USTC.player.shop = USTC.player.shop || {};
    if(shop.seen == null || typeof shop.seen !== "object") shop.seen = {};
    const it = ITEM_TIERS[i];
    if(shop.seen[it.kind] === true) return true;
    const kq = USTC.player.resource?.kq ?? 0;
    if(kq >= it.price * ITEM_REVEAL_RATIO){
        shop.seen[it.kind] = true;//记下来，之后科气花掉也还看得见
        return true;
    }
    return false;
}

// ── 商城：学年限定的特殊商品（干涉评课 / 收买同学） ──
function specials_map(){
    const shop = USTC.player.shop = USTC.player.shop || {};
    if(shop.specials == null || typeof shop.specials !== "object") shop.specials = {};
    return shop.specials;
}
function special_of(kind){
    const s = specials_map()[kind];
    return (s && typeof s === "object") ? s : null;
}
//当前学年编号（0=大一 1=大二 …；毕业后是 4）
function current_academic_year(){
    return Math.max(0, minutes_to_calendar(USTC.player.time.cur).grade);
}
//这件特殊商品在指定学年是否生效
function special_active_in(kind, year){
    const s = special_of(kind);
    return !!s && s.year === year;
}
//这件特殊商品在本学年是否仍然生效
function special_active(kind){
    return special_active_in(kind, current_academic_year());
}

//一次性购买（purchase）：永久道具记进 owned，学年商品记进 specials
function buy_item(i){
    const it = ITEM_TIERS[i];
    if(!it) return;
    const kq = USTC.player.resource?.kq ?? 0;

    if(it.type === "yearly"){
        if(special_active(it.kind)) return;//本学年已经买过了
        if(kq < it.price) return;//钱不够

        const rec = {year: current_academic_year()};
        if(it.kind === "classmate"){
            //“某学科”——暂时定为当前正在练的那门课
            const c = selected_course();
            if(!c) return;
            rec.course = c.name;
        }
        USTC.player.resource.kq = kq - it.price;
        specials_map()[it.kind] = rec;
        renderWork();
        // 一次性 / 学年级物品没有“使用”这一步，买到就算到手，这里播它自己的台词
        if (USTC.text && USTC.text.pick_item) USTC.text.pick_item(it.id || it.kind, { speaker: "获得" });
        return;
    }

    //永久道具
    if(owned(it.kind)) return;//已经买过了
    if(kq < it.price) return;//钱不够
    USTC.player.resource.kq = kq - it.price;
    owned_map()[it.kind] = true;
    renderWork();
    if (USTC.text && USTC.text.pick_item) USTC.text.pick_item(it.id || it.kind, { speaker: "获得" });
}
USTC.buy_item = buy_item;

function item_rate_mults(c){
    const out = [];
    if(owned("laptop")){
        if(c.name === "程序设计") out.push(3);
        if(is_mathphys(c)) out.push(2);
    }
    return out;
}

// ★ 买住宿 / 伙食的天数：先付钱，之后按游戏日消耗（到期自动降到最便宜的档）
function buy_days(kind, i, days){
    const tiers = kind === "dorm" ? DORM_TIERS : FOOD_TIERS;
    const t = tiers[i];
    if(!t) return;
    if(!tier_unlocked(kind, i)) return;

    const s = USTC.player.shop[kind] = USTC.player.shop[kind] || {tier:0, days:0};
    if(s.tier !== i){ s.tier = i; s.days = 0; }
    const price = t.price * days * diff_price();
    const kq = USTC.player.resource?.kq ?? 0;
    if(price > kq) return;
    USTC.player.resource.kq = kq - price;
    s.days += days;
    renderWork();
}
USTC.buy_days = buy_days;

//沿街要饭 / 16人寝：随时可以切回去（不花钱）
function free_tier(kind){
    const s = USTC.player.shop[kind] = USTC.player.shop[kind] || {tier:0, days:0};
    s.tier = 0;
    s.days = 0;
    renderWork();
}
USTC.free_tier = free_tier;

//每帧结算：只扣“天数”，钱在买的时候已经付过了。科气归零就落到免费档。
function update_dorm(dt){
    USTC.player.shop = USTC.player.shop || {};
    const game_days = (USTC.player.time.spd * dt) / 60 / HPD;
    for(const kind of ["dorm","food"]){
        const s = USTC.player.shop[kind];
        if(!s || typeof s !== "object") continue;
        if(s.tier <= 0) continue;
        s.days = Math.max(0, (s.days || 0) - game_days);
        if(s.days <= 0){ s.tier = 0; s.days = 0; }
    }
    if((USTC.player.resource?.kq ?? 0) <= 0){
        for(const kind of ["dorm","food"]){
            const s = USTC.player.shop[kind];
            if(s && s.tier > 0){ s.tier = 0; s.days = 0; }
        }
    }
}
USTC.update_dorm = update_dorm;

// ── 商城：建表（只在加载时做一次） ──
//住宿和食物共用一套建表/刷新逻辑，只是 kind 不同
const SHOP_KINDS = [
    {kind:"dorm", tiers:()=>DORM_TIERS, board:"shop_board_dorm"},
    {kind:"food", tiers:()=>FOOD_TIERS, board:"shop_board_food"},
];

function build_shop_board(cfg){
    const board = document.getElementById(cfg.board);
    if(!board) return;
    const tiers = cfg.tiers();
    let rows = '';
    for(let i=0;i<tiers.length;i+=1){
        const t = tiers[i];
        const k = cfg.kind;
        rows += '<div class="shop_row" id="shop_' + k + '_' + i + '">'
              + '<span class="shop_price">' + format_number(t.price) + '/天</span>'
              + '<span class="course_name">' + t.name + '</span>'
              + '<span class="shop_held" id="shop_' + k + '_held_' + i + '"></span>'
              + '<span class="shop_buys">'
              +   '<button type="button" class="shop_buy_btn" onclick="USTC.buy_days(\'' + k + '\',' + i + ',1)">1天</button>'
              +   '<button type="button" class="shop_buy_btn" onclick="USTC.buy_days(\'' + k + '\',' + i + ',7)">7天</button>'
              +   '<button type="button" class="shop_buy_btn" onclick="USTC.buy_days(\'' + k + '\',' + i + ',30)">30天</button>'
              + '</span>'
              + '</div>';
    }
    board.innerHTML = '<div class="shop_head">'
      + '<span>KQ/天</span><span>商品</span>'
      + '<span>持有</span><span>买</span>'
      + '</div>' + rows;
}
function loadWork(){
    for(const cfg of SHOP_KINDS) build_shop_board(cfg);
    build_item_board();
    build_use_board();
}

// ── 商城：其他类的表（一次性购买，4 列） ──
function build_item_board(){
    const board = document.getElementById("shop_board_item");
    if(!board) return;
    let rows = '';
    for(let i=0;i<ITEM_TIERS.length;i+=1){
        const t = ITEM_TIERS[i];
        rows += '<div class="item_row" id="shop_item_' + i + '"'
              + ' onclick="USTC.buy_item(' + i + ')">'
              + '<span class="shop_price">' + format_number(t.price) + '</span>'
              + '<span class="course_name">' + t.name + '</span>'
              + '<span class="item_state" id="shop_item_state_' + i + '"></span>'
              + '<span class="shop_note">' + t.note + '</span>'
              + '</div>';
    }
    board.innerHTML = '<div class="item_head">'
      + '<span>KQ</span><span>商品</span><span>状态</span><span>说明</span>'
      + '</div>' + rows;
}

//其他类每帧刷新：没见过的商品整个隐藏
function render_item_board(){
    for(let i=0;i<ITEM_TIERS.length;i+=1){
        const row = document.getElementById("shop_item_" + i);
        if(!row) continue;
        const t = ITEM_TIERS[i];

        if(!item_seen(i)){
            row.style.display = 'none';
            continue;
        }
        row.style.display = '';

        const stateEl = document.getElementById("shop_item_state_" + i);

        //学年限定的商品：本学年生效，学年一换就失效（可以再买一次）
        if(t.type === "yearly"){
            if(special_active(t.kind)){
                row.classList.remove("locked");
                row.classList.add("owned");
                const s = special_of(t.kind);
                stateEl.innerText = (t.kind === "classmate")
                    ? '本学年：' + (s.course || '—')
                    : '本学年有效';
            }else{
                const kq = USTC.player.resource?.kq ?? 0;
                row.classList.toggle("locked", kq < t.price);
                row.classList.remove("owned");
                stateEl.innerText = kq >= t.price ? '可购买' : 'KQ不足';
            }
            continue;
        }

        //永久道具
        if(owned(t.kind)){
            row.classList.remove("locked");
            row.classList.add("owned");
            stateEl.innerText = '已拥有';
        }else{
            const kq = USTC.player.resource?.kq ?? 0;
            row.classList.toggle("locked", kq < t.price);
            row.classList.remove("owned");
            stateEl.innerText = kq >= t.price ? '可购买' : 'KQ不足';
        }
    }
}

// ── 商城：每帧刷新（只改值） ──
function render_shop_kind(cfg){
    const tiers = cfg.tiers();
    const top = tier_max_unlocked(cfg.kind);
    const cur = tier_of(cfg.kind);
    const held = days_of(cfg.kind);
    const kq = USTC.player.resource?.kq ?? 0;

    for(let i=0;i<tiers.length;i+=1){
        const row = document.getElementById("shop_" + cfg.kind + "_" + i);
        if(!row) continue;

        //已解锁 -> 正常显示；差一级 -> 暗色显示需求；差两级及以上 -> 整个隐藏
        const unlocked = i <= top;
        const is_next = i === top + 1;
        if(!unlocked && !is_next){
            row.style.display = 'none';
            continue;
        }
        row.style.display = '';
        row.classList.toggle("locked", !unlocked);

        const need = tier_unlock_kq(tiers, i);
        const heldEl = document.getElementById("shop_" + cfg.kind + "_held_" + i);
        if(heldEl){
            if(i === cur && held > 0){
                heldEl.innerHTML = '剩 ' + format_number(held) + ' 天'
                  + ' <button type="button" class="shop_buy_btn shop_free_btn"'
                  + ' onclick="USTC.free_tier(\'' + cfg.kind + '\')">退掉</button>';
            }else{
                heldEl.innerText = unlocked ? '—' : '需 ' + format_number(need) + ' kq';
            }
        }
        row.classList.toggle("selected", i === cur && held > 0);

        //买不起 / 没解锁 -> 按钮置灰
        const price = tiers[i].price * diff_price();
        for(const b of row.querySelectorAll(".shop_buy_btn")){
            if(b.classList.contains("shop_free_btn")) continue;
            b.disabled = !unlocked || (price > 0 && kq < price);
        }
    }
}

// ── 商城：消耗品（买进背包，回课程页用） ──
function build_use_board(){
    const board = document.getElementById("shop_board_use");
    if(!board) return;
    let rows = '';
    for(let i=0;i<CONSUMABLES.length;i+=1){
        const c = CONSUMABLES[i];
        rows += '<div class="item_row" id="shop_use_' + i + '"'
              + ' onclick="USTC.buy_consumable(\'' + c.id + '\')">'
              + '<span class="shop_price">' + format_number(c.price * diff_price()) + '</span>'
              + '<span class="course_name">' + c.name + '</span>'
              + '<span class="item_state" id="shop_use_state_' + i + '"></span>'
              + '<span class="shop_note">' + c.desc + '</span>'
              + '</div>';
    }
    // ★ 一次性物品（原来是单独的“其他类”一栏，现在并进这条列表）
    rows += '<div class="item_head item_head_sub">'
      + '<span>KQ</span><span>一次性物品</span><span>状态</span><span>说明</span>'
      + '</div>';
    for(let i=0;i<ITEM_TIERS.length;i+=1){
        const t = ITEM_TIERS[i];
        rows += '<div class="item_row" id="shop_once_' + i + '"'
              + ' onclick="USTC.buy_item(' + i + ')">'
              + '<span class="shop_price">' + format_number(t.price) + '</span>'
              + '<span class="course_name">' + t.name + '</span>'
              + '<span class="item_state" id="shop_once_state_' + i + '"></span>'
              + '<span class="shop_note">' + (t.note || '') + '</span>'
              + '</div>';
    }
    board.innerHTML = '<div class="item_head">'
      + '<span>KQ</span><span>商品</span><span>持有</span><span>说明</span>'
      + '</div>' + rows;
}
function render_use_board(){
    const inv = USTC.player.inventory || {};
    const kq = USTC.player.resource?.kq ?? 0;
    for(let i=0;i<CONSUMABLES.length;i+=1){
        const c = CONSUMABLES[i];
        const row = document.getElementById("shop_use_" + i);
        if(!row) continue;
        const st = document.getElementById("shop_use_state_" + i);
        if(st) st.innerText = '×' + (inv[c.id] || 0);
        row.classList.toggle("locked", kq < c.price * diff_price());
    }
    // ★ 一次性物品的状态（已拥有 / 本学年有效 / KQ不足）
    for(let i=0;i<ITEM_TIERS.length;i+=1){
        const row = document.getElementById("shop_once_" + i);
        if(!row) continue;
        const t = ITEM_TIERS[i];
        row.style.display = item_seen(i) ? '' : 'none';
        const st = document.getElementById("shop_once_state_" + i);
        const yearly = t.type === "yearly" && special_active(t.kind);
        const own = owned(t.kind);
        row.classList.toggle("owned", !!(yearly || own));
        row.classList.toggle("locked", !(yearly || own) && kq < t.price);
        if(st){
            st.innerText = yearly ? '本学年有效' : (own ? '已拥有' : (kq >= t.price ? '可购买' : 'KQ不足'));
        }
    }
}
function buy_consumable(id){
    const c = CONSUMABLES.find(x => x.id === id);
    if(!c) return;
    const price = c.price * diff_price();
    const kq = USTC.player.resource?.kq ?? 0;
    // 买不起：给一句提示，别静默失败（以前点了完全没反应）
    if(kq < price){
        if(USTC.text && USTC.text.say){
            USTC.text.say({ speaker: "科气不足", text: "「" + c.name + "」要 " + format_number(price) + " 科气，你现在只有 " + format_number(kq) + "。" });
        }
        return;
    }
    USTC.player.resource.kq = kq - price;
    const inv = USTC.player.inventory = USTC.player.inventory || {};
    const had = inv[id] || 0;
    inv[id] = had + 1;
    renderWork();
    if(USTC.courseview && USTC.courseview.render_inventory) USTC.courseview.render_inventory();
    // ★ 背包里本来就有 → 直接买下并用掉；本来没有 → 只买进背包
    if(had > 0){
        use_consumable(id);
        return;
    }
    if(USTC.text && USTC.text.pick){
    }
}
USTC.buy_consumable = buy_consumable;

/** 效果表：数字 = 加多少；0~1 之间的小数 = 乘多少（0.5 表示减半）；"to_zero" = 若是正数就归零 */
// 执行道具的“立刻效果”。格式见 data.js CONSUMABLES：{ add } / { scale } / { zero_if }
function apply_effect(obj){
    if(!obj) return;
    for(const k of Object.keys(obj)){
        const op = obj[k];
        if(!op || typeof op !== "object") continue;
        const cur = USTC.stats.get(k) || 0;
        if(typeof op.add === "number") USTC.stats.set(k, cur + op.add, true);
        else if(typeof op.scale === "number") USTC.stats.set(k, cur * op.scale, true);
        else if(op.zero_if === "negative"){ if(cur < 0) USTC.stats.set(k, 0, true); }
        else if(op.zero_if === "positive"){ if(cur > 0) USTC.stats.set(k, 0, true); }
    }
}

function use_consumable(id){
    const c = CONSUMABLES.find(x => x.id === id);
    const inv = USTC.player.inventory || {};
    if(!c) return;
    if(!(inv[id] > 0)){
        if(USTC.text && USTC.text.say) USTC.text.say({ speaker: "背包", text: "背包里已经没有「" + c.name + "」了。" });
        return;
    }
    inv[id] -= 1;
    if(inv[id] <= 0) delete inv[id];

    apply_effect(c.effect);
    if(c.buff){
        const buffs = USTC.player.buffs = USTC.player.buffs || {};
        buffs[c.buff.id] = {
            id: c.buff.id,
            name: c.name,
            eff: c.buff.eff,
            stress: c.buff.stress,
            exp: c.buff.exp,
            until: USTC.player.time.cur + c.buff.days * HPD * 60,
        };
    }
    USTC.stats.render();
    renderWork();
    // 主界面（课程页）的背包条要立刻刷新：数量 −1 / 用光了就消失
    if(USTC.courseview && USTC.courseview.render_inventory) USTC.courseview.render_inventory();
    if(USTC.courseview && USTC.courseview.render) USTC.courseview.render();
    // 给一句反馈，否则“喝咖啡”这种只加 buff 的道具点了像没反应
    if(USTC.text && USTC.text.pick){
        // ★ 每种物品用自己那套台词（TEXT.item_lines[id]），buff 类也一样
        if (USTC.text.pick_item) USTC.text.pick_item(c.id, { speaker: "使用" }, { e: c.name });
        else USTC.text.pick("item_use", { speaker: "使用" }, { e: c.name });
    }
}
USTC.use_consumable = use_consumable;

function renderWork(){
    render_shop_kind(SHOP_KINDS[0]);
    render_shop_kind(SHOP_KINDS[1]);
    render_use_board();
}//刷新 商城 选项卡

// ── 升级页：用 kq 买永久能力 ──
function loadUpgrade(){
    const board = document.getElementById("upgrade_board");
    if(!board) return;
    let rows = '';
    for(let i=0;i<UPGRADES.length;i+=1){
        const u = UPGRADES[i];
        rows += '<div class="upg_row" id="upg_' + i + '">'
              + '<span class="upg_name">' + u.name + '</span>'
              + '<span class="upg_desc">' + u.desc + '</span>'
              + '<span class="upg_lv" id="upg_lv_' + i + '"></span>'
              + '<span class="upg_buy">'
              +   '<button type="button" class="upg_btn" id="upg_btn_' + i
              +     '" onclick="USTC.buy_upgrade(\'' + u.id + '\')"></button>'
              + '</span>'
              + '</div>';
    }
    board.innerHTML = '<div class="upg_head">'
      + '<span>能力</span><span>效果</span><span>等级</span><span>购买</span>'
      + '</div>' + rows;
}

function renderUpgrade(){
    if(!document.getElementById("upgrade_board") || !document.getElementById("upg_0")) loadUpgrade();
    const kq = USTC.player.resource?.kq ?? 0;
    const ups = USTC.player.upgrades || {};
    for(let i=0;i<UPGRADES.length;i+=1){
        const u = UPGRADES[i];
        const lv = Math.max(0, Math.min(u.max, Math.floor(Number(ups[u.id]) || 0)));
        const lvEl = document.getElementById("upg_lv_" + i);
        if(lvEl) lvEl.innerText = 'Lv.' + lv + ' / ' + u.max;
        const btn = document.getElementById("upg_btn_" + i);
        if(!btn) continue;
        if(lv >= u.max){
            btn.innerText = '已满级';
            btn.disabled = true;
            continue;
        }
        const price = upgrade_price(u, lv) * diff_price();
        const text = (typeof u.text === "function") ? u.text(lv + 1) : '';
        btn.innerText = format_number(price) + ' kq' + (text ? '（' + text + '）' : '');
        btn.disabled = kq < price;
    }
}

function buy_upgrade(id){
    const u = UPGRADES.find(x => x.id === id);
    if(!u) return;
    const ups = USTC.player.upgrades = USTC.player.upgrades || {};
    const lv = Math.max(0, Math.min(u.max, Math.floor(Number(ups[id]) || 0)));
    if(lv >= u.max) return;
    const price = upgrade_price(u, lv) * diff_price();
    const kq = USTC.player.resource?.kq ?? 0;
    if(kq < price) return;
    USTC.player.resource.kq = kq - price;
    ups[id] = lv + 1;
    USTC.stats.render();
    renderUpgrade();
}
USTC.buy_upgrade = buy_upgrade;

const FORMATS = ["科学","标准","中文"];
function renderSettings(){
    document.getElementById("format_chosen").innerText = FORMATS[USTC.player.display.format];
    document.getElementById("format_eg").innerText = format_number(1234567);
    //计数法
}

function switch_format(){
    USTC.player.display.format += 1;
    USTC.player.display.format %= FORMATS.length;
}
USTC.switch_format = switch_format;

// ── 格式化工具 ──
//把数值拆成 [尾数, 指数]，使 n = ma * 10^ex
function split_exp(n){
    let ex = Math.floor(Math.log10(n));
    let ma = n / Math.pow(10,ex);
    if(ma >= 10){ma /= 10; ex += 1;}//浮点误差兜底
    if(ma < 1){ma *= 10; ex -= 1;}
    return [ma,ex];
}

function format_number(n){
    if(!Number.isFinite(n)) return n > 0 ? 'Infinity' : (n < 0 ? '-Infinity' : 'NaN');
    const sig = n < 0 ? '-' : '';
    n = Math.abs(n);

    if(n < 1e9){
        if(n < 1e3){
            if(Math.abs(n - Math.round(n)) <= 0.005) return sig + n.toFixed(0);
            return sig + n.toFixed(2);
        }
        return sig + Math.round(n).toLocaleString('en-US');
    }//不足1e9的数直接显示

    //超过1e21之后 double 已无法精确表示整数，一律用科学计数法
    if(n >= 1e21){
        const [ma,ex] = split_exp(n);
        return sig + ma.toFixed(3) + 'e' + (ex >= 0 ? '+' : '') + ex;
    }

    const [ma,ex] = split_exp(n);
    let tr,un;//中文/标准计数法

    if(USTC.player.display.format==2){
        tr = Math.floor(ex/4);
        const CN_units=['','万','亿','兆','京','垓','秭','穰','沟','涧','正','载','极'];
        un = CN_units[tr%12];
        if(tr>=12) un+='极';
        if(tr>=24) un+='^'+Math.floor(tr/12);
        return sig + (ma * Math.pow(10,ex - tr*4)).toFixed(3) + un;

    }//中文计数法

    if(USTC.player.display.format==1){
        const grp = Math.floor(ex/3);//千分组的组号，也等于单位下标
        const ls_units = ['','K','M','B','T','Qa','Qi','Sx','Sp','Oc','No'];
        const S1_units = ['','U','D','T','Qa','Qi','Sx','Sp','Oc','No'];
        const S2_units = ['','Dc','Vg','Tg','Qd','Qn','Se','St','Og','Nn','Ct'];
        if(grp<=10) un=ls_units[grp];
        else{
            //11组之后砍掉 M，用 U/D/T... 接 Dc/Vg/Tg...
            const u = grp - 1;
            un = S1_units[u%10]+S2_units[Math.floor(u/10)];
        }
        return sig + (ma * Math.pow(10,ex - grp*3)).toFixed(3) + un;

    }//标准计数法

    //科学计数法
    return sig + ma.toFixed(3) + 'e' + (ex >= 0 ? '+' : '') + ex;
}

function format_int(n){
    if(!Number.isFinite(n)) return format_number(n);
    return format_number(Math.trunc(n));
}
USTC.format_int = format_int;

// ── 历法 ──
const MPD = 1440;//minutes per day
const START_YEAR = 2027;//开局年份
const START_MONTH = 7;//开局月份（该月1日 00:00 开局，同时是升级的界）
const MONTH_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31];
//年级名。索引0=大一；4以后理论上已经毕业，这里只作兜底
const GRADE_NAMES = ['大一','大二','大三','大四','毕业'];

function is_leap(y){
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
function days_in_year(y){
    return is_leap(y) ? 366 : 365;
}
function days_in_month(y,m){
    return (m===2 && is_leap(y)) ? 29 : MONTH_DAYS[m-1];
}
function days_to_date(total_days){
    let y = START_YEAR;
    while(total_days >= days_in_year(y)){
        total_days -= days_in_year(y);
        y += 1;
    }
    let m = 1;
    for(;;){
        const dim = days_in_month(y,m);
        if(total_days < dim) break;
        total_days -= dim;
        m += 1;
    }
    return {y:y, m:m, d:total_days+1};
}

//把分钟数拆成 第n学年 / 年级 / 日历日期
function minutes_to_calendar(minutes){
    const total_days = Math.floor(minutes / MPD);
    const in_day = minutes - total_days * MPD;
    const date = days_to_date(total_days);
    let grade = date.y - START_YEAR;
    if(date.m < START_MONTH) grade -= 1;
    return {
        ay:grade+1,//第几学年（1-based）
        grade:grade,//0=大一 1=大二 2=大三 3=大四
        gradeName:GRADE_NAMES[grade] ?? GRADE_NAMES[GRADE_NAMES.length-1],
        y:date.y, m:date.m, d:date.d,
        h:Math.floor(in_day / 60),
        mi:Math.floor(in_day) % 60,
    };
}

// ── 期末考试倒计时 ──
const EXAM_MONTH = _R.examMonth;
const EXAM_DAY = _R.examDay;

//某个日期距离 START_YEAR-01-01 有多少天（和 Math.floor(minutes/MPD) 同一把尺子）
function date_to_day_index(y,m,d){
    let idx = 0;
    for(let yy=START_YEAR; yy<y; yy+=1) idx += days_in_year(yy);
    for(let mm=1; mm<m; mm+=1) idx += days_in_month(y,mm);
    return idx + (d-1);
}

//当前学年的考试信息；已经毕业（grade>=4）时返回 null
function exam_info(){
    const c = minutes_to_calendar(USTC.player.time.cur);
    if(c.grade >= 4) return null;//毕业了，没有下一场期末考试
    const examYear = START_YEAR + c.grade + 1;
    const examDay = date_to_day_index(examYear, EXAM_MONTH, EXAM_DAY);
    const nowDay = Math.floor(USTC.player.time.cur / MPD);
    return {
        gradeName: c.gradeName,
        days: examDay - nowDay,
        date: examYear + '-' + String(EXAM_MONTH).padStart(2,'0') + '-' + EXAM_DAY,
    };
}

//左上角那行「距离 大X 期末考试还有 X 天」；毕业后把整行隐藏
function renderExamCountdown(){
    const line = document.getElementById("exam_countdown_line");
    if(!line) return;
    const info = exam_info();
    if(info == null){
        line.style.display = 'none';//毕业之后不显示
        return;
    }
    line.style.display = '';
    document.getElementById("exam_countdown").innerText =
        '距离 ' + info.gradeName + ' 期末考试还有 ' + format_number(Math.max(0, info.days)) + ' 天';
}

// ============================================================
// 等级 → 评价 → 绩点
// ============================================================
//等级下限升序排列；某等级的评价 = 下限不超过它的最高一档。
//注：高绩点（A/A+）在目前版本基本达不到，这是有意为之 ——
//    否则以后的转生机制没有生存空间。
// ★ 等级 → 评价 → 绩点表（想让 A+ 更难/更易改这里）
const GRADE_TABLE = _R.gradeTable;

//某门课在“指定学年”的评价等级表。year 省略时按当前学年算。
//【干涉评课】让全科的下限都 -2；【收买同学】只对本学年那门指定课，
//并且只降 A-/A/A+ 三档（分别 -4/-8/-15）。两张表都保持升序。
function grade_table_for(c, year){
    const yr = (year === undefined) ? current_academic_year() : year;
    const review = special_active_in("review", yr);
    const cm = special_active_in("classmate", yr)
            && special_of("classmate").course === c.name;
    return GRADE_TABLE.map(t=>{
        let need = t.lv;
        if(review) need -= 2;
        if(cm && CLASSMATE_DISCOUNT[t.lv] != null) need -= CLASSMATE_DISCOUNT[t.lv];
        return {name:t.name, gpa:t.gpa, lv:Math.max(0, need)};
    });
}

//某门课在某等级下的评价档位
function grade_of_course(c, lv, year){
    const table = grade_table_for(c, year);
    let cur = table[0];
    for(const t of table){
        if(lv >= t.lv) cur = t;
    }
    return cur;
}
//某门课升到下一档评价需要的等级；已是最高档返回 null（显示 N/A）
function next_grade_of_course(c, lv, year){
    const table = grade_table_for(c, year);
    for(const t of table){
        if(lv < t.lv) return t;
    }
    return null;
}

// ============================================================
// 期末考试结算
// ============================================================
//每个学年的最后一天（06-30 结束、07-01 换学年）结算一次，把当时的成绩冻结进存档。
//冻结之后再去练大一课程也不会改动大一的成绩。
//注意：结算发生在学年已经翻过去之后，所以必须显式传“被结算的那个学年”，
//否则那一年的学年商品会因为 year 对不上而失效。
function snapshot_grades(year){
    const out = {};
    //只结算这一学年【选过】的课（没选的课不应该记一笔 0 分）。
    //选课现在不限学年：这一年选了哪几门就考哪几门，提前选的高年级课一样要考。
    let names = null;
    const yc = USTC.player.year_courses;
    if(yc && Array.isArray(yc[year + 1])) names = yc[year + 1];
    const list = [];
    if(names){
        for(const name of names){
            const c = course_by_name(name);
            if(c) list.push(c);
        }
    }else{
        for(const c of courses_of_year(year + 1)) list.push(c);
    }
    for(const c of list){
        const lv = course_progress(c).lv;
        const g = grade_of_course(c, lv, year);
        out[c.name] = {grade:g.name, gpa:g.gpa, lv:lv};
    }
    return out;
}

function settle_exams(){
    const cal = minutes_to_calendar(USTC.player.time.cur);
    const cur = Math.min(Math.max(cal.grade, 0), 4);//0~4，4=已毕业
    //只结算“有课程数据”的学年（目前有大一、大二两年）
    const limit = Math.min(cur, max_course_year());
    const ex = USTC.player.exam = USTC.player.exam || {};
    if(typeof ex.settled !== "number") ex.settled = 0;
    if(ex.results == null || typeof ex.results !== "object") ex.results = {};

    //每跨过一个学年就结算一次；一次跨多年（调速/读档）也能补齐
    while(ex.settled < limit && ex.settled < 4){
        ex.results[ex.settled] = snapshot_grades(ex.settled);
        ex.settled += 1;
        console.log('期末考试结算：' + GRADE_NAMES[ex.settled - 1] + '学年成绩已记录');
    }
}
USTC.settle_exams = settle_exams;

// ── 考试页 ──
function exam_years(){
    const cal = minutes_to_calendar(USTC.player.time.cur);
    const cur = Math.min(Math.max(cal.grade, 0), max_course_year() - 1);
    const ys = [];
    for(let y=cur;y>=0;y-=1) ys.push(y);
    return ys;
}
//这个学年是否已经结算过（有存下来的成绩）
function exam_settled(y){
    const ex = USTC.player.exam || {};
    return !!ex.results && ex.results[y] != null;
}

//这个学年要列哪些课：结算过就列当时录下的那些课；当前学年列选过的课
function exam_courses(y){
    const ex = USTC.player.exam || {};
    const frozen = ex.results && ex.results[y];
    if(frozen){
        const out = [];
        for(const name of Object.keys(frozen)){
            const c = course_by_name(name);
            if(c) out.push(c);
        }
        return out;
    }
    const cv = USTC.courseview;
    if(cv){
        const pl = cv.plan();
        if(pl && pl.year === y + 1){
            const out = [];
            for(const name of pl.picked){
                const c = course_by_name(name);
                if(c) out.push(c);
            }
            return out;
        }
    }
    return courses_of_year(y + 1);
}

//建表：学年数量变了才重建（结构变了，值每次刷新）
let exam_layout_sig = null;
function build_exam_boards(years){
    const box = document.getElementById("exam_container");
    if(!box) return;
    let html = '';
    for(const y of years){
        const settled = exam_settled(y);
        //当前学年（也就是列表里的第一个）标出来，放最上面
        const isCur = (y === years[0] && !settled);
        html += '<div class="exam_board' + (isCur ? ' exam_board_cur' : '') + '">'
              + '<div class="exam_head">'
              +   '[' + GRADE_NAMES[y] + '学年]期末考试 '
              +   (settled ? '实际成绩' : (isCur ? '进行中（未结算）' : '未结算'))
              + '</div>'
              + '<div class="exam_grid exam_head_row">'
              +   '<span>学分</span><span>学科</span><span>评价</span>'
              +   '<span>目前等级/下一评价需要等级</span>'
              + '</div>';
        //这一学年的表只列这一学年选过的课
        for(const c of exam_courses(y)){
            html += '<div class="exam_grid exam_row">'
                  + pts_box_html(c)
                  + '<span class="exam_name">' + c.name + '</span>'
                  + '<span class="exam_grade" id="exam_' + y + '_grade_' + c.name + '"></span>'
                  + '<span class="exam_lv" id="exam_' + y + '_lv_' + c.name + '"></span>'
                  + '</div>';
        }
        html += '</div>';
    }
    box.innerHTML = html;
}

function total_gpa(){
    const ex = USTC.player.exam || {};
    const results = ex.results || {};

    let sum_weighted = 0, sum_pts = 0;
    for(const key of Object.keys(results)){
        const snap = results[key];
        if(!snap || typeof snap !== "object") continue;
        //每个学年的成绩只包含那一学年的课程
        for(const name of Object.keys(snap)){
            const r = snap[name];
            const c = course_by_name(name);
            if(!c || !r || typeof r.gpa !== "number") continue;
            sum_weighted += c.pts * r.gpa;
            sum_pts += c.pts;
        }
    }
    if(sum_pts <= 0) return null;//一门都没结算 -> N/A
    return sum_weighted / sum_pts;
}

function fail_credits(){
    const ex = USTC.player.exam || {};
    const results = ex.results || {};

    let sum = 0;
    for(const key of Object.keys(results)){
        const snap = results[key];
        if(!snap || typeof snap !== "object") continue;
        for(const name of Object.keys(snap)){
            const r = snap[name];
            if(!r || r.grade !== "F") continue;
            const c = course_by_name(name);
            if(c) sum += c.pts;
        }
    }
    return sum;
}

function renderExam(){
    const years = exam_years();
    const sig = years.join(',');
    if(sig !== exam_layout_sig){
        build_exam_boards(years);
        exam_layout_sig = sig;
    }

    //抬头：当前学年 + 目前总GPA（大一结算前是 N/A）
    const cal = minutes_to_calendar(USTC.player.time.cur);
    const pageGrade = (cal.grade >= 4) ? GRADE_NAMES[3] : cal.gradeName;//毕业后停在大四
    document.getElementById("exam_cur_year").innerText = pageGrade + '学年';
    const gpa = total_gpa();
    document.getElementById("exam_total_gpa").innerText =
        (gpa == null) ? 'N/A' : gpa.toFixed(2);
    //不及格（F）的学分数：只在学年结算后才登记，所以当年未结算时为 0
    document.getElementById("exam_fail_pts").innerText = fail_credits();

    const ex = USTC.player.exam || {};
    for(const y of years){
        //已结算的学年用冻结的成绩；当前未结算的学年用实时推算
        const frozen = exam_settled(y) ? (ex.results[y] || {}) : null;

        for(const c of exam_courses(y)){
            const gEl = document.getElementById('exam_' + y + '_grade_' + c.name);
            const lvEl = document.getElementById('exam_' + y + '_lv_' + c.name);
            if(!gEl || !lvEl) continue;

            if(frozen){
                const r = frozen[c.name];
                if(!r){ gEl.innerText = '—'; lvEl.innerText = '—'; continue; }
                gEl.innerHTML = r.grade
                    + ' <span class="exam_gpa">' + r.gpa.toFixed(1) + '</span>';
                //成绩已经定死，这里显示结算当时的等级
                lvEl.innerText = 'Lv.' + r.lv + '（结算时）';
            }else{
                const lv = course_progress(c).lv;
                const cur = grade_of_course(c, lv, y);
                const next = next_grade_of_course(c, lv, y);
                gEl.innerHTML = cur.name
                    + ' <span class="exam_gpa">' + cur.gpa.toFixed(1) + '</span>';
                lvEl.innerText = 'Lv.' + lv + ' / ' + (next ? 'Lv.' + next.lv : 'N/A');
            }
        }
    }
}

// ============================================================
// 学业状态：修业 / 劝退 / 退学 / 毕业，以及轮回系数
// ============================================================
// ★ 劝退线：不及格学分超过这个数就劝退
const WITHDRAW_FAIL_LIMIT = _R.withdrawFailLimit;
// ★ 劝退 / 退学时的轮回系数
const RUN_MULT_ON_END = _R.runMultOnEnd;
const RUN_STATUS_NAME = {studying:"修业", expelled:"劝退", quit:"退学", graduated:"毕业", died:"死亡"};

//毕业时刻：2031-08-30 00:00。到点就强制暂停。
// ★ 毕业时间（2031-08-30）
const GRAD_YEAR = _R.gradYear;
const GRAD_MONTH = _R.gradMonth;
const GRAD_DAY = _R.gradDay;
function graduation_minute(){
    return date_to_day_index(GRAD_YEAR, GRAD_MONTH, GRAD_DAY) * MPD;
}

function run_status(){
    const s = USTC.player.run?.status;
    return (s === "expelled" || s === "quit" || s === "graduated" || s === "died") ? s : "studying";
}
//这一周目是否已经结束（劝退/退学/毕业）
function is_run_over(){
    return run_status() !== "studying";
}

//毕业轮回的系数：0.1 * e^(2/(4.31-GPA))
//GPA 逼近 4.31 时指数爆炸——这是有意为之，4.30 已经是 endgame。
// ★ 毕业轮回系数 = 0.1 × e^(2/(4.31 − GPA))
const GRAD_GPA_CEIL = _R.gradGpaCeil;
function graduation_mult(){
    const gpa = total_gpa();
    if(gpa == null) return RUN_MULT_ON_END;
    const denom = GRAD_GPA_CEIL - gpa;
    if(!(denom > 0)) return Infinity;//已经贴到上限，直接爆表
    const v = 0.1 * Math.exp(2 / denom);
    return Number.isFinite(v) ? v : Infinity;
}

//结束本周目：记下状态与轮回系数，并把时间流速强制归零。
//流速归零之后时间/经验/收支全部停摆，只剩【轮回】菜单可用。
function end_run(status){
    if(is_run_over()) return;//已经结束了就不重复触发
    const run = USTC.player.run = USTC.player.run || {};
    run.status = status;
    //毕业用 GPA 算出来的系数，劝退/退学是固定 0.10
    run.multiplier = (status === "graduated") ? graduation_mult() : RUN_MULT_ON_END;
    run.spd_before = USTC.player.time.spd;//记下原流速，轮回时好恢复
    USTC.player.time.spd = 0;
    renderRun();
    USTC.renderGame(0.02);//立刻刷新流速显示
}
USTC.end_run = end_run;

//毕业判定：到 2031-08-30 就把时间钉住、结束本周目。
//本轮没被劝退（不及格学分没超标）才有资格毕业。
//大四期末结算后直接进毕业结算画面：及格 = 通关（首次通关记成就）
function check_graduation(){
    if(is_run_over()) return;
    const limit = graduation_minute();
    if(USTC.player.time.cur < limit) return;

    USTC.player.time.cur = limit;//时间钉在毕业时刻
    end_run("graduated");
    // ★ 进入结局先清掉乱码 / 镜像 / 红边，别让它们盖在结算画面上
    if(USTC.fx && USTC.fx.clearEffects) USTC.fx.clearEffects();

    const fx = USTC.fx;
    const gpa = total_gpa();
    const cleared = (gpa != null && gpa >= 1.0);
    const ach = USTC.player.achievements = USTC.player.achievements || {};
    const first = cleared && !ach.cleared;
    if(cleared) ach.cleared = true;

    const lines = [
        "2031-08-30，你毕业了。",
        "总 GPA：" + (gpa == null ? 'N/A' : gpa.toFixed(2)) + "　不及格学分：" + fail_credits(),
        "毕业轮回系数：" + format_run_mult(USTC.player.run.multiplier),
        cleared ? "★ 通关：这一世你拿到了毕业证。" : "没能及格毕业，下一世再来。",
    ];
    if(first) lines.push("【首次通关成就】已记录。");
    lines.push("第 " + (rebirth_count() + 2) + " 局即将开始。");

    if(!fx || !fx.blackout || !fx.endScreen){
        alert("【毕业】\n\n" + lines.join("\n"));
        return;
    }
    const panel = () => fx.endScreen({
        title: "毕业结算",
        lines: lines,
        button: "开始新的轮回",
        onButton: () => { if(USTC.do_rebirth_now) USTC.do_rebirth_now(); },
    });
    const done = () => { if(fx.blackoutEnd) fx.blackoutEnd(1000); };

    fx.blackout({ hold: 200, fade: 900 }).then(() => {
        // 首次通关：用“弹窗播放文本”的样式弹一个成就，播完再出结算面板
        if(first && USTC.text && USTC.text.popup){
            USTC.text.popup({
                speaker: "成就",
                text: "解锁成就：顺利毕业",
                cls: "ts_ach",
                onDone: () => { panel().then(done); },
            });
        }else{
            panel().then(done);
        }
    });
}
USTC.check_graduation = check_graduation;
// 供其它模块判断“本局是否已经结束 / 什么结局”
USTC.is_run_over = is_run_over;
USTC.run_status = run_status;
USTC.graduation_minute = graduation_minute;

//把一个轮回系数格式化成字符串（可能是 Infinity）
function format_run_mult(v){
    if(!Number.isFinite(v)) return '∞';
    if(v >= 1e6) return v.toExponential(3);
    return v.toFixed(3);
}

//刷新页面 / 重新进入时：如果上一局已经结束（劝退/退学/死亡/毕业），把结局面板再摆出来
//（否则玩家会停在一个“时间不动、也不能选课”的空转界面里）
function show_end_of_run(){
    const st = run_status();
    if (st === "studying") return;
    // ★ 刷新页面后重新摆出结局面板时，同样先清掉乱码 / 镜像 / 红边
    if(USTC.fx && USTC.fx.clearEffects) USTC.fx.clearEffects();
    const fx = USTC.fx;
    const gpa = total_gpa();
    if(st === "graduated"){
        if(!fx || !fx.blackout || !fx.endScreen){ alert("【毕业】\n\n总 GPA：" + (gpa == null ? "N/A" : gpa.toFixed(2))); return; }
        const cleared = (gpa != null && gpa >= 1.0);
        fx.blackout({ hold: 200, fade: 900 })
            .then(() => fx.endScreen({
                title: "毕业结算",
                lines: [
                    "2031-08-30，你毕业了。",
                    "总 GPA：" + (gpa == null ? "N/A" : gpa.toFixed(2)) + "　不及格学分：" + fail_credits(),
                    cleared ? "★ 通关：这一世你拿到了毕业证。" : "没能及格毕业，下一世再来。",
                    "第 " + (rebirth_count() + 2) + " 局即将开始。",
                ],
                button: "开始新的轮回",
                onButton: () => { if(USTC.do_rebirth_now) USTC.do_rebirth_now(); },
            }))
            .then(() => { if(fx.blackoutEnd) fx.blackoutEnd(1000); });
        return;
    }
    if(st === "expelled"){
        show_fail_screen("劝退", [
            "不及格学分累计 " + fail_credits() + "，超过了 " + WITHDRAW_FAIL_LIMIT + "。",
            "学院把你请出了教室。",
        ]);
        return;
    }
    if(st === "quit"){
        show_fail_screen("退学", ["你把学生证交回了教务处。", "从此这里再没有你的名字。"]);
        return;
    }
    show_fail_screen("这一轮结束了", ["故事在这里停住了。", "下一世，重新开始。"]);
}
USTC.show_end_of_run = show_end_of_run;

//难度选择界面：重新开始一局（含轮回后的新局）时，先让玩家选一次难度。
//opts.resume = true 时选完直接继续游戏（轮回后走这里）。
//★ 想改难度名称/数值：改 data.js 的 DIFFICULTY 表，这里只负责画。
function show_difficulty(opts){
    const o = opts || {};
    return new Promise(resolve => {
        const list = (window.USTC_DATA && USTC_DATA.DIFFICULTY) || [];
        const ov = document.createElement("div");
        ov.id = "diff_overlay";
        ov.innerHTML = '<div class="diff_panel">'
            + '<div class="diff_title">选择难度</div>'
            + '<div class="diff_sub">决定初始情绪 / 内驱力 / 稳定度、课程智力要求、课程经验与智力经验、物价。</div>'
            + '<div class="diff_cards"></div>'
            + '<div class="diff_start_bar"><button type="button" class="diff_start" id="diff_start">开学</button></div>'
            + '</div>';
        const cards = ov.querySelector(".diff_cards");
        const startBtn = ov.querySelector("#diff_start");
        let curKey = (USTC.current_difficulty_key ? USTC.current_difficulty_key() : "normal");

        // 点卡片只“选中”，不立刻开始；选好之后点下面的「开学」才真正进入游戏
        const mark = () => {
            for(const b of cards.querySelectorAll(".diff_card")) b.classList.toggle("on", b.dataset.key === curKey);
        };
        for(const d of list){
            const b = document.createElement("button");
            b.type = "button";
            b.dataset.key = d.key;
            b.className = "diff_card" + (d.key === curKey ? " on" : "");
            b.innerHTML = '<span class="diff_name">' + d.name + '</span>'
                + '<span class="diff_desc">' + d.desc + '</span>'
                + '<span class="diff_nums">情绪 ' + d.mood + ' · 内驱力 ' + d.drive + ' · 稳定度 ' + d.sanity
                + '<br>课程经验 ×' + d.exp_need + ' · 智力经验 ×' + d.intel_exp + ' · 物价 ×' + d.price + '</span>';
            b.onclick = () => { curKey = d.key; mark(); };
            cards.appendChild(b);
        }
        startBtn.onclick = () => {
            startBtn.disabled = true;
            if(USTC.apply_difficulty) USTC.apply_difficulty(curKey);
            ov.classList.remove("on");
            setTimeout(() => { try { ov.remove(); } catch(e) {} }, 260);
            if(o.resume && USTC.player) USTC.player.paused = false;
            resolve(curKey);
        };
        document.body.appendChild(ov);
        requestAnimationFrame(() => ov.classList.add("on"));
    });
}
USTC.show_difficulty = show_difficulty;

//失败（劝退 / 退学 / 死亡）时的黑屏交代 + “重来”按钮
function show_fail_screen(title, lines){
    const fx = USTC.fx;
    if(!fx || !fx.blackout || !fx.endScreen) return;
    fx.blackout({ hold: 200, fade: 900 })
        .then(() => fx.endScreen({
            title: title,
            lines: lines,
            button: "重来",
            onButton: () => { if(USTC.do_rebirth_now) USTC.do_rebirth_now(); }
        }))
        .then(() => { if(fx.blackoutEnd) fx.blackoutEnd(1000); });
}
USTC.show_fail_screen = show_fail_screen;

//劝退判定：不及格学分超过 20
function check_withdrawal(){
    if(is_run_over()) return;
    const fails = fail_credits();
    if(fails > WITHDRAW_FAIL_LIMIT){
        end_run("expelled");
        show_fail_screen("劝退", [
            "不及格学分累计 " + fails + "，超过了 " + WITHDRAW_FAIL_LIMIT + "。",
            "学院把你请出了教室。"
        ]);
    }
}
USTC.check_withdrawal = check_withdrawal;

//主动退学（设置里点的那颗按钮）
function quit_school(){
    if(is_run_over()){
        alert("你现在已经是【" + RUN_STATUS_NAME[run_status()] + "】状态了。");
        return;
    }
    if(!confirm("确定要主动退学吗？\n\n退学后游戏时间会停止，本轮学业就此结束。\n只能进入【轮回】。")) return;
    end_run("quit");
    show_fail_screen("退学", ["你把学生证交回了教务处。", "从此这里再没有你的名字。"]);
}
USTC.quit_school = quit_school;

//切到【轮回】页。修业状态下点不了（按钮置灰，点了也不进去）。
function open_run_tab(){
    if(!is_run_over()) return;
    change_tab('run');
}
USTC.open_run_tab = open_run_tab;

//【轮回】页已删除：只保留顶栏的“第X轮回”与结局面板里的重来按钮。
function renderRun(){
    const statusEl = document.getElementById("run_status");
    if(statusEl) statusEl.innerText = RUN_STATUS_NAME[run_status()];
    const multEl = document.getElementById("run_mult");
    if(multEl){
        const m = USTC.player.run?.multiplier ?? RUN_MULT_ON_END;
        multEl.innerText = format_run_mult(m);
    }
}

//【轮回】：结算本周目的轮回加成，然后把一切重置。
//逐技能加成 = 1 + 本轮回该技能最高等级 × 轮回系数（系数 0.10）。
//加成只增不减：取「已有加成」和「本轮回新算出的加成」里较大的那个。
//难度不重置（下一局从难度选择界面开始），轮回次数 = 游玩次数。
function do_rebirth(skip_confirm){
    if(!is_run_over()) return;//还没结束本周目
    if(!skip_confirm && !confirm(
        "确定要轮回吗？\n\n"
      + "本轮回的课程等级、科气值、期末成绩、商城内容都会重置。\n"
      + "【设置】里的选项与轮回加成会保留（加成只增不减）。"
    )) return;

    //先清掉上一局遗留的特效（常驻乱码 / 屏幕红边 / 黑屏 / 剧情页 / 结局面板），
    //否则新的一局会带着上一局的乱码和红边继续跑。
    if(USTC.fx && USTC.fx.clearEffects) USTC.fx.clearEffects();
    if(USTC.fx && USTC.fx.reset) USTC.fx.reset();
    if(USTC.stats && USTC.stats.reset_effect_state) USTC.stats.reset_effect_state();

    const mult = Number.isFinite(USTC.player.run?.multiplier) ? USTC.player.run.multiplier : RUN_MULT_ON_END;

    //1)结算：逐技能算出本轮回的加成，取和已有加成里较大的那个
    const reb = USTC.player.rebirth || (USTC.player.rebirth = {count:0, bonus:{}});
    if(reb.bonus == null || typeof reb.bonus !== "object") reb.bonus = {};
    for(const c of course_list()){
        const lv = course_progress(c).lv;
        const add = 1 + lv * mult;//例如 Lv.20 + 系数0.10 -> 3.00
        const prev = Number.isFinite(reb.bonus[c.name]) ? reb.bonus[c.name] : 1;
        reb.bonus[c.name] = Math.max(prev, add);//只增不减
    }
    reb.count = (reb.count ?? 0) + 1;

    //2)先正常切回课程页（此时 player 还是旧的，change_tab 才能正确清掉轮回页的状态）
    change_tab("family");

    //3)重建 player：除了 display 和 rebirth，其余全部回到初始值
    USTC.reset_after_rebirth(reb);

    //4)重建两张表，并让考试页下次重排
    exam_layout_sig = null;
    init_courses();
    loadFamily();
    loadWork();
    loadUpgrade();
    renderFamily();

    save_to_local();//立刻存一次，免得刷新后回到结束状态

    //下一局从难度选择界面开始（welcome.js 提供；没有就静默跳过）
    if(USTC.show_difficulty) USTC.show_difficulty({ resume: true });
}
USTC.do_rebirth = do_rebirth;
// 结局面板上的“重来”按钮走这个：不再弹 confirm
USTC.do_rebirth_now = function(){ do_rebirth(true); };

//时间间隔：分钟 / 小时 / 天
function format_timedur(minutes){
    if(!Number.isFinite(minutes)) return 'Infinity';
    const sig = minutes < 0 ? '-' : '';
    const a = Math.abs(minutes);
    if(a < 60) return sig + format_number(a) + 'm';
    if(a < MPD) return sig + format_number(a / 60) + 'h';
    return sig + format_number(a / MPD) + 'd';
}//时间间隔

//时刻：年级 + 公历日期 + 时（不显示分钟）
//（原来前面还有 #01/#02 的学年第号，已取消 —— 大一大二的描述已经够了）
function format_timept(minutes){
    const c = minutes_to_calendar(minutes);
    const p = (n)=>String(n).padStart(2,'0');
    return c.gradeName + ' ' + c.y + '-' + p(c.m) + '-' + p(c.d)
         + ' ' + p(c.h) + '时';
}//时刻

function format_chance_time(per_minute){
    if(per_minute > 1) return format_number(per_minute) + ' /m';
    if(per_minute > 1/60) return format_number(per_minute * 60) + ' /h';
    if(per_minute > 1/MPD) return format_number(per_minute * MPD) + ' /d';
    if(per_minute <= 0) return '0';
    return '(' + format_timedur(1/per_minute) + ')⁻¹';
}//期望事件频率

//对外暴露（供后续玩法模块 / 控制台调用）
USTC.format_number = format_number;
USTC.format_timedur = format_timedur;
USTC.format_timept = format_timept;
USTC.format_chance_time = format_chance_time;
USTC.minutes_to_calendar = minutes_to_calendar;

// ── 历法自检 ──
USTC.testCalendar = function(){
    const day = 1440;//一天多少分钟
    const cases = [
        [181,        "2027-07-01", "大一"],// 开局当天
        [182,        "2027-07-02", "大一"],
        [365,        "2028-01-01", "大一"],// 跨年，但学年还没结束
        [424,        "2028-02-29", "大一"],// 闰日
        [425,        "2028-03-01", "大一"],
        [546,        "2028-06-30", "大一"],// 学年最后一天
        [547,        "2028-07-01", "大二"],// 升级当天
        [912,        "2029-07-01", "大三"],
        [1277,       "2030-07-01", "大四"],
        [1642,       "2031-07-01", "毕业"],
    ];
    let bad = 0;
    const p = (n)=>String(n).padStart(2,'0');
    for(const [d,wantDate,wantGrade] of cases){
        const c = minutes_to_calendar(d*day);
        const gotDate = `${c.y}-${p(c.m)}-${p(c.d)}`;
        if(gotDate !== wantDate || c.gradeName !== wantGrade){
            bad += 1;
            console.error(`历法自检 失败: 第${d}天 期望 ${wantDate} ${wantGrade}，实际 ${gotDate} ${c.gradeName}`);
        }
    }
    console.log(bad===0 ? "历法自检：全部通过 ✓" : `历法自检：${bad} 项失败 ✗`);
    return bad === 0;
};

// ============================================================
// 对外暴露：课程与商城数据（DEV 面板 / 控制台 / 以后的玩法模块用）
// ============================================================
//注意：暴露的是内部函数与只读配置表，别在外部改表里的数值（会污染全局设定）；
//      要改玩家数据请改 USTC.player。
USTC.course_list      = course_list;
USTC.course_by_name   = course_by_name;
USTC.course_progress  = course_progress;
USTC.is_unlocked      = is_unlocked;
USTC.exp_need         = exp_need;
USTC.course_rate_mult = course_rate_mult;
USTC.kq_rate_of = kq_rate_of;
USTC.kq_net_per_day = kq_net_per_day;
USTC.kq_cost_per_day = kq_cost_per_day;
USTC.grade_of_course  = grade_of_course;
USTC.courses_of_year  = courses_of_year;
USTC.current_academic_year = current_academic_year;
USTC.total_gpa        = total_gpa;
USTC.fail_credits     = fail_credits;
USTC.GRADE_TABLE      = GRADE_TABLE;
USTC.DORM_TIERS       = DORM_TIERS;
USTC.FOOD_TIERS       = FOOD_TIERS;
USTC.ITEM_TIERS       = ITEM_TIERS;
USTC.CONSUMABLES      = CONSUMABLES;
USTC.UPGRADES         = UPGRADES;

// ── 启动（必须放在文件最末尾） ──
init_courses();//选中项定下来
loadFamily();//建课程表
loadWork();//建商城的表（住宿 / 食物 / 其他 / 消耗品）
loadUpgrade();//建升级表
//考试页的表结构在第一次打开时才建（学年数量会变，由 renderExam 自己重建）
