// ★ 这是可以改的地方：在文件里搜「★」就能找到所有数值/规则的入口。
/* ============================================================
   data.js —— 重构版静态数据（数值都在这里）
   ============================================================
   这个文件只放“数据”，不放逻辑：
     · RESOURCES      资源栏的属性定义（初始值、颜色、说明）
     · COURSE_SECTIONS 课程表（学年/学期/学分/智力要求/前置/效果）
     · CREDIT_REQ     每学期要求的最低学分
     · STUDY_MODES    学习模式（摆烂 ~ 疯狂学习）
     · STATUS_DEFS    状态标签（认真/摸鱼/严肃/魔怔/内卷/工作日…）
     · SEMESTER       学期编号约定（0=秋季，1=春季）

   要调数值，改这里就行；计算逻辑在 stats.js 的空壳函数里
   （那些函数现在都返回占位值，等你来填）。
   ============================================================ */
(function () {
    "use strict";

    if (window.USTC_DATA) return;   // 防重复引入

    // ============================================================
    // 学期
    // ============================================================
    // 学年从 1 开始（大一=1），term 0=秋季 1=春季
    const TERM_NAME = ["秋季", "春季"];
    const YEAR_NAME = ["大一", "大二", "大三", "大四"];

    // 每学期要求的最低学分。数值按“本学期全部课程学分之和”填的，
    // 想让它变成真正的取舍就把数字调小。
    // ★ 每学年两个学期要求的最低学分（合计：大一 18、大二 20.5、大三 21、大四 17）
    //   超出当年要求的部分会自动累积到下一学年（见 courseview.js 的 credit_need）
    const CREDIT_REQ = {
        1: { 0: 10, 1: 8 },
        2: { 0: 11.5, 1: 9 },
        3: { 0: 11, 1: 10 },
        4: { 0: 12, 1: 5 },
    };

    // ============================================================
    // 资源（右侧资源栏，顺序就是显示顺序）
    // ============================================================
    // key    : 存档里的字段名
    // init   : 初始值
    // color  : 样式用的颜色类名（见 style.css 里的 .res_*）
    // rate   : 是否在数值下面显示一行“每秒/每天变化”
    // hidden : true 表示先不显示（想藏起来可以打开）
    // 资源栏只显示这 4 项（科气值 / 精力 / 情绪 / 压力），顺序就是显示顺序。
    // 其余 4 项（智力 / 精神稳定度 / 内驱力 / 健康）仍然在存档里计算，
    // 只是不占资源栏；想显示就把 hidden 改成 false（智力另有自己的一条经验条）。
    // ★ 资源栏：前 4 项显示，后 4 项 hidden（想显示就把 hidden 删掉）
    const RESOURCES = [
        { key: "kq",        name: "科气值",     short: "kq",  init: 25,  color: "kq",   rate: true,  desc: "货币。只能用来买东西，不再提供任何加成。" },
        { key: "energy",    name: "精力",       short: "en",  init: 100, color: "en",   rate: false, desc: "学习消耗精力，休息恢复。高精力提升效率、减缓压力与情绪下降。" },
        { key: "mood",      name: "情绪",       short: "mo",  init: 50,  color: "mo",   rate: false, desc: "范围 −100~+100。越高效率/内驱力/智力越高；负到一定程度会拒绝学习。" },
        { key: "stress",    name: "压力",       short: "st",  init: 0,   color: "st",   rate: false, desc: "适量压力提高效率；过量则降低效率与情绪。" },
        { key: "intellect", name: "智力",       short: "int", init: 10,  color: "int",  rate: false, hidden: true, desc: "决定课程学习效率。智力的经验条另有一条，满一格 +1 智力。" },
        { key: "sanity",    name: "精神稳定度", short: "sa",  init: 10,  color: "sa",   rate: false, hidden: true, desc: "越低越会出现乱码、幻听与错误的状态名；低于 2 时每秒 5% 概率走向结局。" },
        { key: "drive",     name: "内驱力",     short: "dr",  init: 50,  color: "dr",   rate: false, hidden: true, desc: "高内驱力降低课程属性需求与压力；低内驱力增加精力消耗。" },
        { key: "health",    name: "健康",       short: "he",  init: 100, color: "he",   rate: false, hidden: true, desc: "低健康会影响精力恢复。" },
    ];

    // ============================================================
    // 课程表
    // ============================================================
    // 字段：
    //   name    课程名（存档里的 key，不要随便改）
    //   year    第几学年（1~4）
    //   term    学期：0=秋季 1=春季
    //   pts     学分
    //   intel   智力要求（新增；具体怎么判定在 stats.js 的空壳里）
    //   diff    难度标签，先只用于显示
    //   effect  技能效果文案（旧的加成系统，暂时保留）
    //   req     前置课程 {name, lv}：lv 是旧系统的等级要求，
    //           新规则“选过/修过前置课即可”，见 courseview.js 的 can_pick()
    // ============================================================
    // ★ 一、可调数值 RULES
    //    经验曲线 / 科气收支 / 技能效果 / 解锁门槛 / 商城档位 / 评级表
    //    / 劝退线 / 毕业与轮回 / 副课效率 —— 想改强度，全在这里
    // ============================================================
    const RULES = {
        expPerHour: 3,
        expBase: 5,
        expGrowth: 1.15,
        yearExp: {1:1, 2:2.5, 3:4.5, 4:7},
        yearKq: {1:1, 2:2, 3:4, 4:8},
        kqSections: { "数学板块":true, "物理板块":true, "专业板块":true, "水课板块":false },
        effectBase: 0.10,
        effectTier: {"大量":2, "较多":1.5, "中量":1, "少许":0.5, "少量":0.25, "没用":0},
        unlockLv: 5,
        unlockLvY2: 15,
        kqRateBase: 0.10,
        kqLvBonus: 0.2,
        hoursPerDay: 24,
        unlockDormStart: 2,
        unlockDays: 100,
        dormTiers: [
            // rest=睡觉回精力的倍率 / stress=压力自然回落的倍率 / mood=空闲时每秒情绪加成
            {name:"16人寝",   price:0.0, rest:0.70, stress:1.30, mood:-0.020, note:"科气归零就自动切换到此"},
            {name:"普通寝室", price:0.3, rest:0.85, stress:1.15, mood: 0.000, note:"不也挺好吗.jpg"},
            {name:"二人寝室", price:0.9, rest:1.00, stress:1.05, mood: 0.002, note:"博士待遇了属于是"},
            {name:"单人寝室", price:2.4, rest:1.15, stress:0.95, mood: 0.005, note:"根本没有这样的寝室！"},
            {name:"校外公寓", price:6.5, rest:1.30, stress:0.85, mood: 0.008, note:"os:比上面那个现实"},
            {name:"三室一厅", price:16,  rest:1.50, stress:0.70, mood: 0.013, note:"不会解锁恋爱婚姻系统。否则和学校性质背道而驰。"},
            ],
        foodTiers: [
            // mood=空闲时每游戏小时的情绪加成 / health=空闲时每游戏小时的健康加成（健康不加负值）
            {name:"沿街要饭", price:0.0, mood:-0.004, health: 0.000, note:"科气归零就自动切换到此"},
            {name:"贫困补助", price:0.5, mood: 0.000, health: 0.000, note:"你吃过七毛钱的包子五毛钱的米饭吗?"},
            {name:"满足温饱", price:1.2, mood: 0.003, health: 0.001, note:"隔一顿可以吃一份瓦香鸡米饭"},
            {name:"大鱼大肉", price:3.0, mood: 0.008, health: 0.002, note:"科大糕点18块的绿豆糕当饭吃的来"},
            {name:"校外饭店", price:10,  mood: 0.013, health: 0.003, note:"必胜客79块披萨自助耍起呀"},
            ],
        itemTiers: [
            {name:"高配笔记本", id:"laptop", price:1000, kind:"laptop", type:"permanent",
            note:"编程有关经验获取*3，数学物理经验获取*2"},
            {name:"干涉评课", id:"review", price:12000, kind:"review", type:"yearly",
            note:"评课社区就是你这种人干的乌烟瘴气！本学年任何绩点需要等级-2.（一学年只能买一次）"},
            {name:"收买同学", id:"classmate", price:50000, kind:"classmate", type:"yearly",
            note:"听说优秀率是40%?简单，我让60%的人不来就完了。本学年某学科3.7/4.0/4.3需要技能等级-4/-8/-15."},
            ],
        itemRevealRatio: 1/3,
        secondEff: 0.75,
        gradeTable: [
            {lv:0,  name:"F",  gpa:0.0},
            {lv:5,  name:"D-", gpa:1.0},
            {lv:6,  name:"D",  gpa:1.3},
            {lv:8,  name:"D+", gpa:1.5},
            {lv:10, name:"C-", gpa:1.7},
            {lv:13, name:"C",  gpa:2.0},
            {lv:16, name:"C+", gpa:2.3},
            {lv:20, name:"B-", gpa:2.7},
            {lv:24, name:"B",  gpa:3.0},
            {lv:30, name:"B+", gpa:3.3},
            {lv:40, name:"A-", gpa:3.7},
            {lv:50, name:"A",  gpa:4.0},
            {lv:70, name:"A+", gpa:4.3},
            ],
        withdrawFailLimit: 20,
        runMultOnEnd: 0.10,
        gradYear: 2031,
        gradMonth: 8,
        gradDay: 30,
        gradGpaCeil: 4.31,
        examMonth: 6, // 期末考试月（7 月开局，考试在第 2 年 6 月 = 开局月份 - 1）
        examDay: 30,
    };

    // ============================================================
    // ★ 二、节奏与尺寸 TIMING / LAYOUT
    //    多久结算一次资源、昏迷阈值、状态抖动周期、课程卡片大小与间距
    // ============================================================
    const TIMING = {
        tickHours: 1,
        comaEnergy: 5,
        shakeMs: 1600,
        statusBornMs: 80,
        // —— 时间流速（改这里就能整体调快/调慢）——
        ticksPerSecond: 50,   // 逻辑帧率：50 帧/秒
        startMinute: 260640,  // 开局时刻：2027-07-01 00:00（距公元 0 年的分钟数）
        idleSpeed: 6,         // 空闲：6 游戏分钟 / 现实秒（10 秒 = 1 小时）
        actionSpeed: 360,     // 行动（学习/睡觉/冥想）：360 游戏分钟 / 现实秒（1 秒 = 6 小时）
        actionSeconds: 1,     // 一次“快进操作”默认跳几现实秒
    };

    const LAYOUT = {
        cardSize: 100,
        gapX: 142,
        gapY: 124,
        pad: 20,
    };

    // ============================================================
    // ★ 三、资源上下限 LIMITS（0~100 还是 -100~100 改这里）
    // ============================================================
    const LIMITS = {
        kq:        { min: 0, max: Infinity },
    intellect: { min: 0, max: Infinity },
    energy:    { min: 0, max: 100 },
    stress:    { min: 0, max: 100 },
    mood:      { min: -100, max: 100 },
    sanity:    { min: 0, max: 100 },
    drive:     { min: 0, max: 100 },
    health:    { min: 0, max: 100 },
    };

    // ★ 课程表：学分 pts / 智力要求 intel / 前置 req / 难度 diff / 单门精力消耗 en
    // ★ 课程表：这是唯一一份课程数据（display.js 也读它，不要再复制一份）
    //   name 课程名（存档 key，别改） / year 1~4 / term 0=秋 1=春 / pts 学分
    //   intel 智力要求 / diff 难度（低/中/高/很高） / effect 技能效果文案
    //   req 前置 {name,lv} / eff_over 单独改某个对象的指数 / repeatable 可重选 / en 精力系数
    const COURSE_SECTIONS = [
        {
            name: "数学板块",
            courses: [
                { name: "数学分析", year: 1, term: 0, pts: 6, intel: 18, diff: "高", effect: "加成中量理工科经验获取" },
                { name: "线性代数", year: 1, term: 1, pts: 4, intel: 21, diff: "中", effect: "加成中量理工科经验获取", req: { name: "数学分析", lv: 5 } },
                { name: "概率论与数理统计B", year: 2, term: 0, pts: 3, intel: 26, diff: "中", effect: "加成少许全部课程经验获取" },
                { name: "复变函数A", year: 2, term: 0, pts: 3, intel: 28, diff: "高", effect: "加成较多数理方程A技能获取", req: { name: "数学分析", lv: 15 } },
                { name: "数理方程A", year: 2, term: 1, pts: 3, intel: 32, diff: "高", effect: "加成中量理工科经验获取", req: { name: "复变函数A", lv: 15 } },
                { name: "张量分析和连续介质力学概论", year: 3, term: 0, pts: 2, intel: 42, diff: "高", effect: "加成较多弹性力学、流体力学基础技能获取", req: { name: "数理方程A", lv: 15 } },
            ],
        },
        {
            name: "物理板块",
            courses: [
                { name: "力学", year: 1, term: 0, pts: 4, intel: 17, diff: "中", effect: "加成较多数学分析、电磁学技能获取", eff_over: { "数学分析": 0.5 } },
                { name: "电磁学", year: 1, term: 1, pts: 4, intel: 20, diff: "中", effect: "加成较多数学分析、力学技能获取", req: { name: "力学", lv: 5 }, eff_over: { "数学分析": 0.5 } },
                { name: "理论力学", year: 2, term: 0, pts: 6, intel: 27, diff: "高", effect: "加成较多材料力学、工程热力学A技能获取", req: { name: "力学", lv: 15 } },
                { name: "材料力学", year: 2, term: 1, pts: 4, intel: 32, diff: "中", effect: "加成少许全部课程经验获取", req: { name: "理论力学", lv: 15 } },
                { name: "工程热力学A", year: 2, term: 1, pts: 4, intel: 32, diff: "中", effect: "加成少许理工科经验获取", req: { name: "力学", lv: 15 } },
                { name: "弹性力学", year: 3, term: 0, pts: 4, intel: 43, diff: "高", effect: "加成较多计算力学基础、塑性力学技能获取", req: { name: "材料力学", lv: 15 } },
                { name: "流体力学基础", year: 3, term: 0, pts: 4, intel: 44, diff: "高", effect: "加成较多计算力学基础技能获取", req: { name: "理论力学", lv: 15 } },
                { name: "振动理论", year: 3, term: 0, pts: 3, intel: 44, diff: "中", effect: "加成中量实验力学技能获取", req: { name: "理论力学", lv: 15 } },
                { name: "计算力学基础", year: 3, term: 1, pts: 4, intel: 49, diff: "高", effect: "加成中量理工科经验获取", req: { name: "弹性力学", lv: 15 } },
                { name: "实验力学", year: 3, term: 1, pts: 4, intel: 48, diff: "中", effect: "加成少许理工科经验获取", req: { name: "材料力学", lv: 15 } },
                { name: "塑性力学", year: 3, term: 1, pts: 2, intel: 50, diff: "高", effect: "加成少许全部课程经验获取", req: { name: "弹性力学", lv: 15 } },
                { name: "量子力学B", year: 3, term: 0, pts: 4, intel: 46, diff: "高", effect: "加成较多热力学与统计物理A技能获取", req: { name: "数理方程A", lv: 15 } },
                { name: "热力学与统计物理A", year: 3, term: 1, pts: 4, intel: 51, diff: "高", effect: "加成少许全部课程经验获取", req: { name: "工程热力学A", lv: 15 } },
                { name: "粘性流体力学", year: 4, term: 0, pts: 2, intel: 58, diff: "高", effect: "加成较多多相流体力学技能获取", req: { name: "流体力学基础", lv: 15 } },
                { name: "复合材料力学", year: 4, term: 0, pts: 2, intel: 57, diff: "高", effect: "加成较多结构静力学技能获取", req: { name: "弹性力学", lv: 15 } },
                { name: "结构静力学", year: 4, term: 0, pts: 2, intel: 59, diff: "中", effect: "加成中量理工科经验获取", req: { name: "材料力学", lv: 15 } },
                { name: "细观实验力学", year: 4, term: 0, pts: 2, intel: 60, diff: "高", effect: "加成少许全部课程经验获取", req: { name: "实验力学", lv: 15 } },
                { name: "多相流体力学", year: 4, term: 0, pts: 2, intel: 62, diff: "高", effect: "加成中量理工科经验获取", req: { name: "流体力学基础", lv: 15 } },
                { name: "气体爆炸与工业安全", year: 4, term: 0, pts: 2, intel: 56, diff: "中", effect: "加成少许全部课程经验获取", req: { name: "工程热力学A", lv: 15 } },
            ],
        },
        {
            name: "专业板块",
            courses: [
                { name: "程序设计", year: 1, term: 0, pts: 4, intel: 16, diff: "中", effect: "加成少许理工科经验获取" },
                { name: "基础体育", year: 1, term: 1, pts: 2, intel: 16, diff: "低", effect: "加成少许全部课程经验获取", repeatable: true },
                { name: "电路基本理论", year: 2, term: 0, pts: 3, intel: 25, diff: "中", effect: "加成较多信号与系统技能获取", req: { name: "电磁学", lv: 15 } },
                { name: "信号与系统", year: 2, term: 1, pts: 4, intel: 33, diff: "中", effect: "加成少许全部课程经验获取", req: { name: "电路基本理论", lv: 15 } },
                { name: "数据结构及其算法", year: 2, term: 0, pts: 3.5, intel: 24, diff: "中", effect: "加成少许理工科经验获取", req: { name: "程序设计", lv: 15 } },
                { name: "微机原理与嵌入式系统", year: 3, term: 1, pts: 3.5, intel: 52, diff: "中", effect: "加成少许理工科经验获取", req: { name: "电路基本理论", lv: 15 } },
                { name: "集成电路设计", year: 4, term: 0, pts: 5, intel: 66, diff: "很高", effect: "加成较多数字图像处理技能获取", req: { name: "信号与系统", lv: 15 } },
                { name: "数字图像处理", year: 4, term: 0, pts: 3, intel: 61, diff: "中", effect: "加成中量理工科经验获取", req: { name: "信号与系统", lv: 15 } },
                { name: "环境工程学", year: 4, term: 0, pts: 2, intel: 54, diff: "低", effect: "加成少许理工科经验获取", req: { name: "工程热力学A", lv: 15 } },
                { name: "毕业论文", year: 4, term: 1, pts: 8, intel: 70, diff: "很高", effect: "加成少许全部课程经验获取", req: { name: "计算力学基础", lv: 15 } },
            ],
        },
        {
            name: "水课板块",
            courses: [
                { name: "形势与政策", year: 1, term: 1, pts: 3, intel: 0, diff: "低", effect: "没用，而且不吃其他经验加成。", repeatable: true },
                { name: "大学生心理", year: 1, term: 0, pts: 2, intel: 0, diff: "低", effect: "没用，而且不吃其他经验加成。", repeatable: true },
            ],
        },
    ];

    // 卡片上的短名（太长会撑破 100px 的卡片）
    const COURSE_SHORT_NAMES = {
        "数学分析": "数分", "线性代数": "线代", "概率论与数理统计B": "概率统计",
        "张量分析和连续介质力学概论": "张量分析", "流体力学基础": "流体力学",
        "计算力学基础": "计算力学", "工程热力学A": "工程热力学",
        "热力学与统计物理A": "热统", "数据结构及其算法": "数据结构",
        "微机原理与嵌入式系统": "微机原理", "气体爆炸与工业安全": "工业安全",
        "复变函数A": "复变函数", "数理方程A": "数理方程", "电路基本理论": "电路",
        "量子力学B": "量子力学", "集成电路设计": "集成电路", "数字图像处理": "图像处理",
        "细观实验力学": "细观实验", "多相流体力学": "多相流体", "粘性流体力学": "粘性流体",
        "复合材料力学": "复合材料", "结构静力学": "结构静力", "塑性力学": "塑性力学",
        "振动理论": "振动理论", "实验力学": "实验力学", "环境工程学": "环境工程",
        "毕业论文": "毕业论文", "信号与系统": "信号与系统", "微机原理与嵌入式系统": "微机原理",
        "基础体育": "体育", "形势与政策": "形势政策", "大学生心理": "心理",
        "程序设计": "程序设计", "力学": "力学", "电磁学": "电磁学",
        "理论力学": "理论力学", "材料力学": "材料力学", "弹性力学": "弹性力学",
    };

    // ============================================================
    // 每门课的「每秒精力消耗」
    // ============================================================
    // 没有在课程表里写 en 的课，用 学分 × 难度系数 估一个；
    // 想单独调某门课，就在 COURSE_SECTIONS 里给它加 en: 0.5 这样的字段。
    // ★ 每门课每秒精力消耗 = ENERGY_PER_PTS × 学分 × 难度系数（想单门调就给它加 en: 0.5）
    const DIFF_ENERGY = { "低": 0.6, "中": 1.0, "高": 1.3, "很高": 1.6 };
    const ENERGY_PER_PTS = 0.02;

    function course_energy_cost(c) {
        if (!c) return 0;
        if (typeof c.en === "number") return c.en;
        const f = DIFF_ENERGY[c.diff] != null ? DIFF_ENERGY[c.diff] : 1;
        return ENERGY_PER_PTS * (c.pts || 2) * f;
    }

    // ============================================================
    // 数值调节表（所有公式里的常数都放这里，方便你改）
    // ============================================================
    // ★ = 我暂定的示例值（你的需求里没给具体数字），随便改。
    // ★ 数值调节总表：所有公式里的常数都在这儿（改这里最省事）
    const TUNING = {
        // ---- 智力：学习效率 / 智力获取 / 情绪 / 内驱力 / 压力 ----
        intel_step: 0.2,          // 每 1 点「智力 − 课程要求」换算成 0.2
        intel_cap: 0.5,           // 乘区上限 ±0.5（即 0.5x ~ 1.5x）
        intel_mood_bonus: 0.017,  // ★ 智力富余时的情绪加成（/游戏小时）
        intel_drive_bonus: 0.083, // ★ 智力富余时的内驱力加成（/游戏小时）
        intel_stress_min: 0.2,    // ★ 压力系数的下限（纯公式会算出负数/极大值，这里保护一下）
        intel_stress_max: 2.0,    // ★ 压力系数的上限

        // ---- 智力经验条（满一格 +1 智力） ----
        intel_exp_base: 10,       // ★ 升级所需 = base + per * 当前智力
        intel_exp_per: 4,         // ★
        intel_exp_rate: 0.10,     // ★ 学习时每【游戏小时】涨多少智力经验（再乘学习模式与智力系数）

        // ---- 精力 ----
        energy_high: 70,          // 精力 ≥ 这个值时才有「高精力」加成
        energy_eff_k: 0.02,       // 效率 +（精力−70）×0.02
        energy_slow_k: 0.01,      // 压力/情绪/内驱力 的「变化减缓」系数 = 1−（精力−70）×0.01
        energy_slow_floor: 0.30,  // ★ 减缓系数不低于这个值
        energy_cost_ref: 55,      // 消耗缩放基准：1 −（精力−55）×0.008
        energy_cost_k: 0.008,
        energy_recover: -0.03,    // ★ 不学习时精力的「自然变化」：每【游戏小时】-0.03（自然衰减，靠睡觉恢复）
        energy_full_stop: 100,    // ★ 恢复上限（到顶就不再涨）

        // ---- 压力 ----
        stress_gain_k: 0.012,     // ★ 学习时每【游戏小时】基础压力 = k × 学分 × 难度系数
        stress_bonus_lo: 20,      // 20 ≤ 压力 < 50：效率与内驱力加成
        stress_bonus_hi: 50,
        stress_eff_k: 0.015,      // 效率 ×(1 +（压力−20）×0.015)
        stress_drive_k: 0.003,    // 内驱力 +（压力−20）×0.003 /游戏小时（与 stress_zone 其它项同单位）

        // ---- 精神稳定度 ----
        sanity_delirium: 0.005,   // 神志不清（精力 ≤15）每游戏小时掉多少
        sanity_panic: 0.0083,     // 病理性焦虑（压力 ≥90）每游戏小时掉多少
    sanity_bliss: 0.003,      // 唯我独尊：每游戏小时回多少（= +0.012/现实秒，4h/s）
    sanity_sleep: 0.0015,     // 睡觉：每游戏小时回多少（= +0.006/现实秒）
    sanity_calm: 0.00075,     // 稳定度>4 且没有任何下降因素时：每游戏小时回多少（= +0.003/现实秒）
    sanity_sev_span: 6,       // 稳定度 8→2 之间线性拉满“神志崩坏程度”
    sanity_energy_k: 0.6,     // 崩坏放大精力消耗（满级 ×1.6）
    sanity_eff_k: 0.5,        // 崩坏打折学习效率（满级 ×0.5）
    sanity_intel_exp_k: 0.5,  // 崩坏打折智力经验获取（满级 ×0.5）
    sanity_intel_idle: 0.05,  // 崩坏时，不学习每小时掉多少智力经验（满级）
    sanity_health_pen: 0.01,  // 崩坏被动掉健康（满级，每游戏小时）
    sanity_drive_pen: 0.02,   // 崩坏被动掉内驱力（满级，每游戏小时）

        // ---- ★ 下面几条是“没有其它因素时的自然变化量”（都很小） ----
        stress_decay_idle: 0.045, // 不学习时每游戏小时压力自然回落
        mood_recover_idle: 0.01,  // 不学习时每游戏小时情绪自然回升
        mood_natural: 0.012,      // 学习时情绪的自然回落（恒定，不随情绪高低变化；每游戏小时）
        drive_decay_idle: 0.00,   // 闲着时额外的内驱力损失（自然降速已由 drive_decay_base 负责）
        drive_decay_study: 0.00,  // 学习但没有任何加成时的额外损失

        // ---- ★ 内驱力（>50 减免智力需求与压力；<25 增压加耗） ----
        drive_decay_base: 0.01,   // ★ 内驱力自然降速基准（每游戏小时；>50 时再乘 drive_decay_high_k）
        drive_decay_high_k: 0.60, // ★ 内驱力 >50 时自然降速减半多一点（0.06×0.6≈0.036/秒）
        drive_high: 50,          // ★ 内驱力 >50：每 10 点降低课程智力需求、压力增长开始打折
        drive_decay_high: 60,    // ★ 自然衰减的阈值（>60 才开始缓慢掉，每游戏小时 −0.006）
        drive_intel_step: 10,     // ★ 每 10 点内驱力
        drive_intel_need: 2,      // ★ 每 10 点内驱力减少 2 点课程智力需求（所有课程）
        drive_stress_k: 0.01,     // 压力增长 ×(1 −（内驱力−50）×0.01)
        drive_stress_floor: 0.30, // ★ 上面那个系数的下限

        // ---- ★ 健康（精力/情绪过低、压力过高都会缓慢掉健康；自然恢复很慢） ----
        health_idle: 0.004,       // 空闲每游戏小时的自然恢复（很小；健康自然恢复大砍，靠吃好睡好）
        health_sleep: 0.05,       // 睡觉 / 冥想每游戏小时 +0.05
        health_energy_low: 30,    // 精力低于这个值：健康开始缓慢下降
        health_energy_pen: -0.01, //   └ 每游戏小时掉多少（学习时 ×health_study_k 更快一点）
        health_study_k: 1.6,      //   └ 学习时低精力惩罚倍率
        health_mood_low: -40,     // 情绪低于这个值：健康开始缓慢下降
        health_mood_pen: -0.01,
        health_stress_high: 60,   // 压力高于这个值：健康开始缓慢下降
        health_stress_pen: -0.01,
        health_floor_pen: -0.03,  // ★ 每次结算健康最多掉这么快（防暴毙）
        health_weak: 60,          // 健康 < 60：虚弱，精力恢复 ×0.7
        health_weak_k: 0.70,
        health_bad: 30,           // 健康 < 30：严重虚弱，精力恢复 ×0.4
        health_bad_k: 0.40,
        health_fail: 10,          // 健康 < 10：衰竭，精力恢复 ×0.1
        health_fail_k: 0.10,
    };

    // ============================================================
    // 顶部逐字播放的文本（{v} 会被替换成实际数值）
    // ============================================================
    // {v} 会被替换成实际数值；想加句子直接往数组里加。
    // ★ 顶部逐字文本（{v} 会替换成实际数值）
    const TEXT = {
        intel_up: [
            "好痒......感觉要......长脑子了？",
            "等一下，不对不对......嘶，真的不对吗？不！对的对的！",
            "我悟了！",
            "嗯...有什么说法吗？这可太有说法了！",
            "原来如此！",
            "哦对对对对对，就是这样！好呀哈哈哈！现在的我强得可怕！",
        ],
        // ★ 压力 ≥90 被强制摆烂时随机播一条（想加句子直接往数组里加）
        slack_kick: [
            "不，不不不不不不不......",
            "有什么用！到底有什么用！！！",
            "烦！烦！！烦！！！烦死了！！！！！",
            "妈的不管了，摆了。",
        ],
        // ★ 情绪低落到“拒绝学习”时随机播一条（情绪>-50时）
        refuse1: [
            "我一个字也看不进去......",
            "算了，今天就这样吧",
            "还是先刷一会手机吧",
            "胸口疼......好疼......",
            "我真的，真的学不进去了",
            "要不，休息一下吧，我有点难过",
        ],
	//拒绝学习，情绪<-50
        refuse2: [
            "不要！我不要！！滚开！！！",
            "我想回家...我不想呆在这了",
            "喘不上气......",
            "啊啊啊啊啊啊啊啊啊啊！！！！",
            "别强迫自己了，你什么都学不懂，你什么都做不好",
            "我...我....求你了，休息会吧，求...你...了...",
        ],
        // ★ 情绪 < -90 崩溃时的黑屏文本（按顺序播放）
        breakdown: [
            "你听见自己的呼吸。",
            "台灯的光在桌面上散开，像一层化不掉的霜。",
            "课本上的字开始游动，一个接一个地沉下去。",
            "你张了张嘴，没有发出声音。",
            "呼吸又粗又重，你感觉到有什么东西在脸颊上滑动",
            "咸的，还是苦的？你有点分辨不清",
            "你只感觉一阵恍惚。",
            "……",
        ],
        // ★ 精神稳定度低时随机冒出的低语
        whisper: [
            "谁？谁在叫我？......有人吗？",
            "你好......你好...你还好吗？",
            "我想回家...我这是在哪？",
            "今天是星期几？...现在是白天还是晚上？...好困......",
            "一，二，三，四....四，四.........这是几？",
            "我好像...看见我太奶了",
            "是风...在吹吗？好冷......",
            "四十二号混凝土就应该拌意大利面?",
            "你们，为什么，都在倒着走路？......哦不......",
        ],
        // ★ 稳定度 < 2 时的结局文本
        death: [
            "你已经分不清这是第几个夜晚。",
            "耳边的低语逐渐变得模糊，嗡嗡连成一片。",
            "时间在房间里对折，又对折。",
            "循环，再循环。",
            "有人把灯关掉了。",
            "这一次，你没有再睁开眼。",
        ],

        // ── 以下都是“日常反馈文本”，每次从对应组里随机抽一条播放 ──
        // {e} 会被替换成道具名字。想加句子直接往数组里加。

        // ★ 用掉一件道具（没有 buff 的那种，比如烤肠）
        item_use: [
            "（{e}下肚，人缓过来一点。）",
            "（{e}，至少这一刻是舒服的。）",
            "（你用掉了{e}。）",
        ],
        // ★ 睡觉醒来
        wake: [
            "睁开眼，天已经亮了。",
            "睡得还行，脑子清楚了一点。",
            "闹钟没响，但你已经醒了。",
            "“早安！”",
        ],
        // ★ 昏迷醒来
        coma_wake: [
            "你猛地坐起来，心跳得厉害。",
            "有人在叫你名字……你睁开眼，好在只是虚惊一场。",
            "你撑着桌子站起来，手还在抖。",
        ],
        // ★ 冥想结束
        meditate_end: [
            "呼——肩膀松下来了一点。",
            "睁开眼，呼吸慢下来了。",
            "脑子里的杂音少了些。",
        ],
    };

    // ============================================================
    // ★★★ 剧情（story.js 播放，一页黑底 + 逐字文字 + 按钮）★★★
    //
    // 每条剧情可以用的字段：
    //   id            唯一名字（存档里靠它记住“看过没有”），必填
    //   title         顶部小标题，可省略
    //   lines         文字数组，一句一屏（按顺序逐字出现）
    //   buttons       按钮数组 [{ text:"继续", action:"close" }]
    //                 action: "close" 关掉继续玩 / "rebirth" 结算并重开一轮
    //   auto          是否自动检测触发（默认 true；崩溃/死亡这类手动播的写 false）
    //   once          是否只播一次（默认 true；写成 false 就可以反复触发）
    //   cooldown_days 重复剧情两次之间至少隔多少游戏日（配合 once:false）
    //   chance        每次检测时的触发概率（0.02 = 每秒 2%）
    //   from / to     游戏内日期区间，如 "2028-03-01"、"2028-03-01 18:00"
    //   min / max     资源门槛，键名见 RESOURCES：kq / mood / stress / energy /
    //                 sanity / intellect / drive / health（低于 min 或高于 max 就不触发）
    //   func          自定义条件：func(player) 返回 true 才触发
    // ============================================================
    const STORIES = [
        {
            id: "breakdown",
            title: "崩溃",
            auto: false,
            lines: TEXT.breakdown,
            // buttons 写成空数组：播完不出现按钮，等 end_hold 毫秒后自动关掉
            buttons: [],
            end_hold: 2000,
        },
        {
            id: "death",
            title: "结局",
            auto: false,
            lines: TEXT.death,
            buttons: [{ text: "重来", action: "rebirth" }],
        },
        // ---- 下面是给别人抄的骨架，想用就把 auto 改成 true ----
        {
            id: "example_first_month",
            title: "开学一个月",
            auto: false,
            lines: [
                "一个月过去了，你已经记住了从宿舍到教学楼的路。",
                "晚自习的教室里，灯一直亮到很晚。",
            ],
            buttons: [{ text: "继续", action: "close" }],
        },
        {
            id: "example_stress",
            title: "喘不过气",
            auto: false,
            once: false,
            cooldown_days: 7,
            chance: 0.2,
            min: { stress: 80 },
            lines: [
                "你盯着同一行公式看了很久，忽然觉得它在嘲笑你。",
                "你把书合上，又打开，又合上。",
            ],
            buttons: [{ text: "……", action: "close" }],
        },
    ];

    // ============================================================
    // 学习模式（数值门槛先按计划表填，具体效果在 stats.js 的空壳里）
    // ============================================================
    // eff        : 学习效率乘区（进入 stats.efficiency()）
    // intel_mult : 智力经验条的获取速度乘区
    // ★ 学习模式：eff = 效率乘区，intel_mult = 智力经验乘区
    const STUDY_MODES = [
        { key: "slack",    name: "摆烂",     unlock_stress: 90, forced: true,  eff: 0,   intel_mult: 0,
          energy: 0.5, stress: 0.7, mood: 0.008, drive: -0.02, intel_exp: -0.058,
          desc: "压力≥90 解锁（解锁前不显示）并强制进入。降低压力、缓慢提升情绪、恢复精力，但降低内驱力和智力经验，无法学习。" },
        { key: "easy",     name: "轻松学习", unlock_stress: 40, forced: false, eff: 0.6, intel_mult: 0.5,
          energy: 0.7, stress: 0.7, mood: 0.008,
          desc: "压力≥40 解锁。压力上升减缓、精力消耗减缓、情绪缓慢上升，学习效率降低。" },
        { key: "normal",   name: "认真学习", unlock_stress: 0,  forced: false, eff: 1,   intel_mult: 1,
          energy: 1, stress: 1,
          desc: "默认模式。" },
        { key: "deep",     name: "深度学习", unlock_stress: 20, forced: false, eff: 1.5, intel_mult: 1.4,
          energy: 1.3, stress: 1.25,
          desc: "压力≥20 解锁。提高学习效率，增加精力消耗。" },
        { key: "crazy",    name: "疯狂学习", unlock_stress: 60, forced: false, eff: 2.5, intel_mult: 2,
          energy: 0.8, stress: 0, mood: 0, sanity: -0.0017,
          desc: "压力≥60 解锁。锁定压力与情绪，精力消耗减缓，效率与智力获取大幅提高，缓慢降低精神稳定度。" },
    ];

    // ============================================================
    // 状态标签（右侧状态栏）
    // ============================================================
    // slot：同一个 slot 里只会显示一个状态；等级高的覆盖等级低的，
    //       于是“内卷 → 严重内卷 → 疯狂内卷”会在同一行原地替换。
    // order：状态之间的上下顺序（数字小的排在上面）。
    // kind/level：good = 普通/正面（蓝色）；bad 按 level 上色
    //       1 黄、2 橙、3 红、4 红 + 抖动 + 右侧红色尖锥闪烁。
    // ★ 状态标签：新增状态就在这个数组里加一条（slot 相同只显示等级最高的）
    const STATUS_DEFS = [
        { id: "serious",   name: "认真",     slot: "study", order: 10, kind: "good", level: 0, desc: "学习中 · 认真学习：默认模式，效率与消耗都居中。" },
        { id: "slacking",  name: "摸鱼",     slot: "study", order: 10, kind: "bad",  level: 1, desc: "学习中 · 摆烂/轻松学习：效率下降，但压力与精力消耗变缓。" },
        { id: "stern",     name: "严肃",     slot: "study", order: 10, kind: "good", level: 0, desc: "学习中 · 深度学习：效率提高，精力消耗增加。" },
        { id: "mad",       name: "魔怔",     slot: "study", order: 10, kind: "bad",  level: 2, desc: "学习中 · 疯狂学习：效率与智力获取大幅提高，但压力、情绪被锁定，精神稳定度缓慢下降。" },
        // ★ 摆烂模式单独给一个状态（黄）
        { id: "slack",     name: "摆烂",     slot: "slack", order: 11, kind: "bad",  level: 1, desc: "摆烂模式：不学习，压力慢慢回落、精力缓慢恢复，内驱力与智力下降。" },
        { id: "inv_a",     name: "内卷",     slot: "invol", order: 20, kind: "bad",  level: 1, desc: "当前课程已达 A-：你练得比自己需要的还多。" },
        { id: "inv_s",     name: "严重内卷", slot: "invol", order: 20, kind: "bad",  level: 3, desc: "当前课程已达 A：这段时间基本只有这门课。" },
        { id: "inv_ss",    name: "疯狂内卷", slot: "invol", order: 20, kind: "bad",  level: 4, desc: "当前课程已达 A+：再往上没有了，但你还停不下来。" },

        // 精力四档：只是显示，没有额外加成（神志不清除外：会掉精神稳定度）
        { id: "tired",     name: "疲惫",     slot: "energy", order: 15, kind: "bad", level: 1, desc: "精力 ≤55：有点累了，但还能学。" },
        { id: "drowsy",    name: "困倦",     slot: "energy", order: 15, kind: "bad", level: 2, desc: "精力 ≤40：眼皮开始打架。" },
        { id: "exhausted", name: "极度困倦", slot: "energy", order: 15, kind: "bad", level: 3, desc: "精力 ≤30：随时可能趴下去睡着。" },
        { id: "delirium",  name: "神志不清", slot: "energy", order: 15, kind: "bad", level: 4, desc: "精力 ≤15：精神稳定度正在以 0.03/秒 的速度下降。" },

        // ★ 健康三档（order 18）：只影响精力恢复速度
        { id: "weak",      name: "虚弱",     slot: "health", order: 18, kind: "bad", level: 2, desc: "健康 <60：精力恢复速度 ×0.7。" },
        { id: "weak_bad",  name: "严重虚弱", slot: "health", order: 18, kind: "bad", level: 3, desc: "健康 <30：精力恢复速度 ×0.4。" },
        { id: "weak_fail", name: "衰竭",     slot: "health", order: 18, kind: "bad", level: 4, desc: "健康 <10：精力恢复速度 ×0.1。" },
        { id: "d_lazy", name: "懈怠", slot: "drive", order: 14, kind: "bad", level: 1, desc: "内驱力 25~40：学习效率 ×0.9，智力经验 ×0.9。" },
        { id: "d_down", name: "消沉", slot: "drive", order: 14, kind: "bad", level: 3, desc: "内驱力 10~25：学习效率 ×0.75，智力经验 ×0.75，压力增长 ×1.3，精力消耗 ×1.3，情绪 −0.005/游戏小时。" },
        { id: "d_numb", name: "麻木", slot: "drive", order: 14, kind: "bad", level: 4, desc: "内驱力 ≤10：学习效率 ×0.6，智力经验 ×0.6，压力增长 ×1.5，精力消耗 ×1.5，情绪 −0.01、稳定度 −0.0025/游戏小时。" },

        // 压力四档：50 以下没有状态；从轻度焦虑开始逐步锁死学习效率
        { id: "anxious_1", name: "轻度焦虑", slot: "anxiety", order: 25, kind: "bad", level: 1, desc: "压力 50~65：效率加成取消，暂时没有惩罚。" },
        { id: "anxious_2", name: "中度焦虑", slot: "anxiety", order: 25, kind: "bad", level: 2, desc: "压力 65~75：学习效率 ×0.8，情绪 −0.3/秒，内驱力 −1/秒。" },
        { id: "anxious_3", name: "重度焦虑", slot: "anxiety", order: 25, kind: "bad", level: 3, desc: "压力 75~90：学习效率 ×0.4，情绪 −0.5/秒，内驱力 −1.5/秒。" },
        { id: "anxious_4", name: "病理性焦虑", slot: "anxiety", order: 25, kind: "bad", level: 4, desc: "压力 ≥90：学习效率 ×0.1，情绪 −1/秒，内驱力 −2.5/秒，精神稳定度 −0.05/秒。" },

        // ★ 精神稳定度（order 5，最上面一排；level 越高越严重）
        { id: "st_trance", name: "恍惚",     slot: "sanity", order: 5, kind: "bad", level: 2, desc: "稳定度 ≤8：眼前的字偶尔会变成别的东西，每秒可能听见低语。" },
        { id: "st_crisis", name: "危机",     slot: "sanity", order: 5, kind: "bad", level: 3, desc: "稳定度 ≤6：乱码出现得更频繁，持续时间更长。" },
        { id: "st_mad",    name: "精神错乱", slot: "sanity", order: 5, kind: "bad", level: 4, desc: "稳定度 ≤4：文字几乎挡不住了。" },
        { id: "st_void",   name: "……",       slot: "sanity", order: 5, kind: "bad", level: 4, solo: true, desc: "稳定度 <2：每秒 5% 概率走向结局。" },
        { id: "coma",      name: "昏迷",     slot: "coma",   order: 1, kind: "bad", level: 4, solo: true, desc: "精力归零：你昏了过去，屏幕闪红。" },

        { id: "workday",   name: "工作日",   slot: "day",   order: 30, kind: "good", level: 0, desc: "周一 ~ 周五：学习效率提高，休息效率降低。" },
        { id: "weekend",   name: "休息日",   slot: "day",   order: 30, kind: "good", level: 0, desc: "周六 ~ 周日：休息效率提高，学习效率略降。" },

        // ★ 情绪（order 12，绿色 = 正面 buff，st_buff 配色）
        { id: "mood_bliss",    name: "唯我独尊",   slot: "mood", order: 12, kind: "buff", level: 0, desc: "情绪 >90：效率 ×3、内驱力 +4/秒、不消耗精力、智力 ×3、稳定度 +0.5/秒；4 秒后情绪掉到 75。" },
        { id: "mood_ecstatic", name: "极度兴奋",   slot: "mood", order: 12, kind: "buff", level: 0, desc: "情绪 60~90：效率 ×2、内驱力 +1.5/秒、精力消耗 ×0.5、智力 ×2；稳定度下降改成情绪减少。" },
        { id: "mood_excited",  name: "兴奋",       slot: "mood", order: 12, kind: "buff", level: 0, desc: "情绪 30~60：效率 ×1.4、内驱力 +0.8/秒、精力 ×0.7、智力 ×1.4；稳定度下降改成情绪减少。" },
        { id: "mood_happy",    name: "开心",       slot: "mood", order: 12, kind: "buff", level: 0, desc: "情绪 10~30：效率 ×1.2、内驱力 +0.4/秒、精力 ×0.85、智力 ×1.2。" },
        { id: "mood_down",     name: "沮丧",       slot: "mood", order: 12, kind: "bad", level: 1, desc: "情绪 −10~−30：压力 ×1.3、精力 ×1.3；有概率拒绝开始学习。" },
        { id: "mood_sad",      name: "难过",       slot: "mood", order: 12, kind: "bad", level: 2, desc: "情绪 −30~−50：压力 ×1.4、精力 ×1.4；有概率拒绝开始学习。" },
        { id: "mood_dep1",     name: "轻度抑郁",   slot: "mood", order: 12, kind: "bad", level: 3, desc: "情绪 −50~−70：压力 ×1.8、精力 ×1.8；有概率拒绝开始学习。" },
        { id: "mood_dep2",     name: "重度抑郁",   slot: "mood", order: 12, kind: "bad", level: 4, desc: "情绪 −70~−90：压力 ×3、精力 ×3；有概率拒绝开始学习。" },
        { id: "mood_break",    name: "崩溃",       slot: "mood", order: 12, kind: "bad", level: 4, solo: true, desc: "情绪 <−90：暂时屏蔽其他状态，屏幕闪红后黑屏。" },
    ];

    // ============================================================
    // 学期 / 成绩
    // ============================================================
    // 期末评级达到这个档位才算“通过”，通过的课不会再出现在选课列表里
    // ★ 及格线：评级到这一档才算通过
    const PASS_GRADE = "C+";

    // ============================================================
    // ★★★ 情绪分段（情绪范围 −100 ~ +100）★★★
    //   min：情绪“大于”这个值才进入；max：情绪“小于等于”这个值才进入
    //   eff 效率乘区 / drive 内驱力每秒 / energy 精力消耗乘区 / intel 智力获取乘区
    //   stress 压力增长乘区 / mood 情绪每秒变化
    //   sanity:"regen" 稳定度每秒 +0.5；sanity:"mood" 稳定度下降改成情绪减少（系数 sanity_to_mood）
    //   refuse:true → 有概率拒绝学习；breakdown:true → 触发崩溃剧情
    // ============================================================
    const MOOD_ZONES = [
        { id: "bliss",    status: "mood_bliss",    min: 90,  eff: 3,   drive: 0.06,  energy: 0,   intel: 3,   mood: -0.05,   sanity: "regen" },
        { id: "ecstatic", status: "mood_ecstatic", min: 60,  eff: 2,   drive: 0.03,  energy: 0.5, intel: 2,   mood: -0.05,   sanity: "mood", sanity_to_mood: 40 },
        { id: "excited",  status: "mood_excited",  min: 30,  eff: 1.4, drive: 0.015, energy: 0.7, intel: 1.4, mood: -0.02, sanity: "mood", sanity_to_mood: 80 },
        { id: "happy",    status: "mood_happy",    min: 10,  eff: 1.2, drive: 0.008, energy: 0.85, intel: 1.2, mood: -0.005 },
        { id: "down",     status: "mood_down",     max: -10, stress: 1.3, energy: 1.3, mood: 0.02, refuse: true },
        { id: "sad",      status: "mood_sad",      max: -30, stress: 1.4, energy: 1.4, mood: 0.05, refuse: true },
        { id: "dep1",     status: "mood_dep1",     max: -50, stress: 1.8, energy: 1.8, mood: 0.1, refuse: true },
        { id: "dep2",     status: "mood_dep2",     max: -70, stress: 3,   energy: 3,   mood: 0.1, refuse: true },
        { id: "break",    status: "mood_break",    max: -90, breakdown: true },
    ];

    /** 情绪 → 分段（没有匹配就是中性，返回 null） */
    // ★ 内驱力分段：>25~40 懈怠 / >10~25 消沉 / <=10 麻木
//   eff、intel_exp：学习效率与智力经验的乘区；stress、energy：压力增长与精力消耗的乘区
//   mood、sanity：每游戏小时的加减
const DRIVE_ZONES = [
    { id: "drive_lazy", status: "d_lazy", gt: 25, max: 40, eff: 0.90, intel_exp: 0.90, stress: 1.00, energy: 1.00, mood: 0,       sanity: 0 },
    { id: "drive_down", status: "d_down", gt: 10, max: 25, eff: 0.75, intel_exp: 0.75, stress: 1.30, energy: 1.30, mood: -0.005, sanity: 0 },
    { id: "drive_numb", status: "d_numb", gt: -1, max: 10, eff: 0.60, intel_exp: 0.60, stress: 1.50, energy: 1.50, mood: -0.010, sanity: -0.0025 }
];
function drive_zone(v) {
    for (const z of DRIVE_ZONES) {
        if (v > z.gt && v <= z.max) return z;
    }
    return null;
}
function mood_zone(v) {
        const x = Number(v) || 0;
        let pos = null;
        let neg = null;
        for (const z of MOOD_ZONES) {
            if (typeof z.min === "number") {
                // 正面：> 门槛里最高的那一段
                if (x > z.min && (!pos || z.min > pos.min)) pos = z;
            } else if (typeof z.max === "number") {
                // 负面：<= 门槛里最低的那一段
                if (x <= z.max && (!neg || z.max < neg.max)) neg = z;
            }
        }
        return pos || neg;
    }

    // ============================================================
    // ★★★ 精神稳定度分段（0 ~ 100，越低越糟）★★★
    //   lt: 稳定度低于它就进入；max: 小于等于它进入
    //   judge：每秒“判定成功”的概率（成功才会开始一次乱码）
    //   chance(s)：判定成功后，每个字被替换成乱码的概率（%）
    //   dur(s)：这次乱码持续几秒
    //   cooldown(s)：判定成功后，接下来这么多秒不会再判定（一定不触发）
    //   whisper：每秒再播一条低语的概率；death：每秒触发死亡结局的概率
    //   solo：为 true 时这一档“独占”状态栏 —— 其他状态全部不显示
    // ============================================================
    const SANITY_ZONES = [
        { id: "void",   status: "st_void",   lt: 2,  gibber: true, death: 0.05, solo: true, pct: 30 },
        { id: "mad",    status: "st_mad",    max: 4, judge: 0.20, chance: (s) => 20 + (s - 4), dur: (s) => 8 + (s - 4), cooldown: (s) => 16 + (s - 2) * 2,  whisper: 0.05 },
        { id: "crisis", status: "st_crisis", max: 6, judge: 0.15, chance: (s) => 10 + (s - 4), dur: (s) => 5 + (s - 4), cooldown: (s) => 28 + (s - 4) * 2, whisper: 0.05 },
        { id: "trance", status: "st_trance", max: 8, judge: 0.10, chance: (s) => 5 + (s - 6),  dur: (s) => 3 + (s - 6), cooldown: (s) => 36 + (s - 6) * 2, whisper: 0.05 },
    ];

    /** 稳定度 → 分段（没有匹配就是正常，返回 null） */
    function sanity_zone(v) {
        const x = Number(v) || 0;
        for (const z of SANITY_ZONES) {
            if (typeof z.lt === "number" ? x < z.lt : x <= z.max) return z;
        }
        return null;
    }
    // 参与毕业/劝退判定的学分来源（暂未接入）

    // ============================================================
    // ★★★ 难度（开局在欢迎页选择）★★★
    //   mood / drive : 开局的情绪与内驱力
    //   sanity       : 开局的稳定度
    //   intel_req    : 课程智力要求乘区
    //   exp_need     : 课程升级所需经验乘区
    //   intel_exp    : 智力经验获取乘区（越大越容易 +1 智力）
    //   price        : 购买与升级价格乘区
    // ============================================================
    const DIFFICULTY = [
        { key: "easy",   name: "轻松", mood: 70, drive: 70, sanity: 20, intel_req: 0.8,  exp_need: 0.85, intel_exp: 1.25, price: 0.9,  desc: "情绪与内驱力更高，课程要求更低，物价更便宜。" },
        { key: "normal", name: "普通", mood: 50, drive: 50, sanity: 10, intel_req: 1.0,  exp_need: 1.0,  intel_exp: 1.0,  price: 1.0,  desc: "标准难度。" },
        { key: "hard",   name: "困难", mood: 30, drive: 30, sanity: 6,  intel_req: 1.25, exp_need: 1.25, intel_exp: 0.8,  price: 1.15, desc: "情绪更低、课程要求更高、物价更贵。" },
        { key: "hell",   name: "地狱", mood: 10, drive: 10, sanity: 3,  intel_req: 1.5,  exp_need: 1.5,  intel_exp: 0.65, price: 1.3,  desc: "开学第一天就想退学。" },
    ];
    function difficulty_of(key) {
        for (const d of DIFFICULTY) if (d.key === key) return d;
        return DIFFICULTY[1];
    }

    // ============================================================
    // ★★★ 一次性商品（买进背包，在主界面点一下使用）★★★
    //   effect：立刻改数值（mood:"to_zero" = 负数清零；正数/负数都是直接加）
    //   buff  ：挂一个限时效果（eff = 效率乘区，stress = 压力增速乘区）
    //   after ：buff 结束时的追加效果
    // ============================================================
    // ============================================================
    // ★★★ 一次性道具（商城买 → 背包里用）★★★
    //   effect 的每一项都要写成明确的操作，不要再用“数字大小猜含义”：
    //     { add: n }          资源直接加 n（负数就是减）
    //     { scale: k }        资源乘以 k（压力减半 = { scale: 0.5 }）
    //     { zero_if: "negative" | "positive" }  满足条件时清零
    //   buff = 限时效果：eff 效率乘区 / stress 压力乘区 / days 持续游戏天
    //   after = buff 结束时执行的操作（同样用 add / scale 写）
    // ============================================================
    const CONSUMABLES = [
        { id: "doctor", name: "去看一趟心理医生", price: 320,
          desc: "稳定度 +1；情绪为负则清零；压力减半。",
          effect: { sanity: { add: 1 }, mood: { zero_if: "negative" }, stress: { scale: 0.5 } } },
        { id: "coffee", name: "一杯咖啡", price: 30,
          desc: "6 小时内学习效率 +12%，结束后精力 −15。",
          buff: { id: "coffee", days: 0.25, eff: 1.12 }, after: { energy: { add: -15 } } },
        { id: "melatonin", name: "褪黑素", price: 40,
          desc: "立刻精力 +25；4 小时内压力增速 −20%。",
          effect: { energy: { add: 25 } }, buff: { id: "melatonin", days: 1 / 6, stress: 0.8 } },
        { id: "drink", name: "深夜买醉", price: 45,
          desc: "压力 −30、情绪 +15；稳定度 −0.5，接下来一天效率 −10%。",
          effect: { stress: { add: -30 }, mood: { add: 15 }, sanity: { add: -0.5 } },
          buff: { id: "hangover", days: 1, eff: 0.9 } },

        // ---- 下面这些是补齐“每个数值都有道具可用”的一批，价格都很便宜 ----
        { id: "sausage", name: "楼下烤肠", price: 12,
          desc: "情绪 +6。", effect: { mood: { add: 6 } } },
        { id: "chicken", name: "食堂加个鸡腿", price: 20,
          desc: "精力 +12、健康 +1。", effect: { energy: { add: 12 }, health: { add: 1 } } },
        { id: "milktea", name: "奶茶续命", price: 28,
          desc: "精力 +10、情绪 +8；4 小时内学习效率 +5%。",
          effect: { energy: { add: 10 }, mood: { add: 8 } },
          buff: { id: "milktea", days: 1 / 6, eff: 1.05 } },
        { id: "music", name: "戴上耳机听会儿歌", price: 16,
          desc: "压力 −12、情绪 +4。", effect: { stress: { add: -12 }, mood: { add: 4 } } },
        { id: "run", name: "去操场跑两圈", price: 14,
          desc: "健康 +4、压力 −8、精力 −6。",
          effect: { health: { add: 4 }, stress: { add: -8 }, energy: { add: -6 } } },
        { id: "sleepin", name: "翘掉一次早八", price: 35,
          desc: "精力 +20、压力 +6；内驱力 −3。",
          effect: { energy: { add: 20 }, stress: { add: 6 }, drive: { add: -3 } } },
        { id: "callhome", name: "给家里打个电话", price: 12,
          desc: "情绪 +10；内驱力 +4。", effect: { mood: { add: 10 }, drive: { add: 4 } } },
        { id: "parttime", name: "周末去当家教", price: 0,
          desc: "科气 +120；精力 −18、压力 +12、情绪 −4。",
          effect: { kq: { add: 120 }, energy: { add: -18 }, stress: { add: 12 }, mood: { add: -4 } } },
        // ---- 下面这批都是“有正有负”的，便宜、但会带来代价 ----
        { id: "noodle", name: "泡面套餐", price: 6,
          desc: "精力 +8；健康 −2。",
          effect: { energy: { add: 8 }, health: { add: -2 } } },
        { id: "energydrink", name: "能量饮料", price: 16,
          desc: "精力 +25；健康 −5。",
          effect: { energy: { add: 25 },  health: { add: -5 } } },
        { id: "allnight", name: "通宵自习", price: 25,
          desc: "6 小时内学习效率 +20%；健康 −3、压力 +10。",
          buff: { id: "allnight", days: 0.25, eff: 1.2 },
          effect: { health: { add: -3 }, stress: { add: 10 } } },
        { id: "cram", name: "期末抱佛脚", price: 30,
          desc: "12 小时内课程经验 +35%；内驱力 −4、情绪 −4。",
          buff: { id: "cram", days: 0.5, exp: 1.35 },
          effect: { drive: { add: -4 }, mood: { add: -4 } } },
        { id: "internet", name: "逃课去网吧", price: 35,
          desc: "情绪 +20、压力 −8；内驱力 −6、健康 −2。",
          effect: { mood: { add: 20 }, stress: { add: -8 }, drive: { add: -6 }, health: { add: -2 } } },
        { id: "meeting", name: "学生会开会", price: 20,
          desc: "内驱力 +8；压力 +8、精力 −6。",
          effect: { drive: { add: 8 }, stress: { add: 8 }, energy: { add: -6 } } },
        { id: "treat", name: "请室友吃顿饭", price: 30,
          desc: "情绪 +14、压力 −6；精力 −4。",
          effect: { mood: { add: 14 }, stress: { add: -6 }, energy: { add: -4 } } },
        { id: "gym", name: "体测前加练", price: 12,
          desc: "健康 +5；精力 −15。",
          effect: { health: { add: 5 }, energy: { add: -15 } } },
    ];

    // ============================================================
    // ★★★ 升级（用 kq 买的永久能力）★★★
    //   price 是 1 级的价格，grow 是每级涨价倍数：price × grow^(lv)
    //   slot 决定效果加在哪（见 stats.js 的 upgrade_mul）
    // ============================================================
    const UPGRADES = [
        { id: "memory",    name: "记忆强化", slot: "exp",      max: 5, price: 360,  grow: 2.2, desc: "每级：课程经验 +8%",  text: (lv) => "经验 +" + (lv * 8) + "%" },
        { id: "focus",     name: "专注力",   slot: "eff",      max: 5, price: 480,  grow: 2.2, desc: "每级：学习效率 +5%",  text: (lv) => "效率 +" + (lv * 5) + "%" },
        { id: "stress",    name: "抗压训练", slot: "stress",   max: 5, price: 300,  grow: 2.2, desc: "每级：压力增长 −10%", text: (lv) => "压力增长 −" + (lv * 10) + "%" },
        { id: "energy",    name: "精力上限", slot: "energy",   max: 5, price: 600, grow: 2.0, desc: "每级：精力上限 +15",  text: (lv) => "精力上限 +" + (lv * 15) },
        { id: "parallel",  name: "一心二用", slot: "parallel", max: 2, price: 1200, grow: 4.5, desc: "可同时学 2 门课，再升一级 3 门（副课效率 ×0.75 / 第三门 ×0.6，精力消耗 ×1.6 / ×2.2）", text: (lv) => "同时学 " + (lv + 1) + " 门" },
        { id: "assistant", name: "助教岗位", slot: "kq",       max: 1, price: 1800, grow: 1,   desc: "科气获取 +25%",       text: (lv) => (lv ? "科气 +25%" : "") },

        // ---- 补齐“每个数值都有升级”的一批 ----
        { id: "rest",   name: "睡眠质量", slot: "rest",   max: 4, price: 420,  grow: 2.0, desc: "每级：睡觉回精力 +15%", text: (lv) => "睡觉回精力 +" + (lv * 15) + "%" },
        { id: "health", name: "健身习惯", slot: "health", max: 3, price: 240,  grow: 2.2, desc: "每级：健康下降 −15%", text: (lv) => "健康下降 −" + (lv * 15) + "%" },
        { id: "mood",   name: "社交充电", slot: "mood",   max: 3, price: 360,  grow: 2.2, desc: "每级：空闲时情绪 +0.01/秒", text: (lv) => "空闲情绪 +" + (lv * 0.01).toFixed(2) },
        { id: "drive",  name: "自我驱动", slot: "drive",  max: 3, price: 540,  grow: 2.4, desc: "每级：内驱力自然降速 −20%", text: (lv) => "内驱力降速 −" + (lv * 20) + "%" },
        { id: "sanity", name: "心理韧性", slot: "sanity", max: 2, price: 900, grow: 3.0, desc: "每级：稳定度下降 −25%", text: (lv) => "稳定度下降 −" + (lv * 25) + "%" },
    ];
    /** 升级到「当前等级 lv」时的价格（lv 从 0 开始算下一级） */
    function upgrade_price(def, lv) {
        return Math.round(def.price * Math.pow(def.grow, lv));
    }

    // ============================================================
    // ★ 台词集：每个状态一条、每个物品一条（出现 / 使用时随机播一句）
    //    key = STATUS_DEFS 的 id、CONSUMABLES 的 id、RULES.itemTiers 的 id
    //    想加句子直接往数组里加字符串；想改哪句就改哪句。
    // ============================================================
    const status_lines = {
        // ── 学习模式 ──
        serious: [
            "今天必须做完这些习题。",
            "我把手机翻过去扣在桌上，屏幕朝下。",
            "这章还剩两节，看完再走。",
            "笔尖在纸上停了一下，你又接着写下去。",
        ],
        slacking: [
            "手机刷了十分钟，书还在第一页。",
            "学习五分钟，休息两小时。",
            "你对自己说再看一页，然后就没有然后了。",
            "笔记摊开着，你盯着同一行看了很久。",
        ],
        stern: [
            "“保持专注！不要玩手机。”",
            "“嗯，这题还好。”",
            "你把袖子往上挽了挽，坐直了一点。",
        ],
        mad: [
            "“只要学不死，就往死里学！”",
            "“不，不不！现在还不能休息。”",
            "台灯照得眼睛发酸，但你还是把下一页翻开了。",
        ],
        slack: [
            "你把书合上了，不想看。",
            "你就这样躺着，什么也不想做。",
            "你把闹钟按掉了，又缩回被子里。",
            "“今天就这样吧”，你对自己说。",
        ],
        // ── 内卷 ──
        inv_a: [
            "A-，还行。可名次还是不够理想。",
            "明明成绩已经够了，还是觉得心里堵得慌。",
            "你把分数看了三遍，还是不太满意。",
        ],
        inv_s: [
            "你这一周除了这门课，没干别的事。",
            "不够，还是不够！",
            "你开始算，如果每天再多两小时，能不能追上去。",
        ],
        inv_ss: [
            "彻底疯狂！",
            "你已经记不清上一次走出这栋楼是什么时候的事了。",
            "书桌上的纸堆得比台灯还高，你却还在往里填。",
        ],
        // ── 精力 ──
        tired: [
            "眼睛有点干。",
            "“我想去床上躺一会。”",
            "你眨了眨眼，屏幕上的字才重新对上焦。",
        ],
        drowsy: [
            "你感觉眼前的字开始重影。",
            "“困。”",
            "你掐了一下自己的手臂，没什么用。",
        ],
        exhausted: [
            "“我去……我怎么在课上睡着了？”",
            "“不能睡……”",
            "你扶着桌子站起来，腿有点发软。",
        ],
        delirium: [
            "（哈欠）~，（哈欠），坚持……不住了……",
            "几乎要昏厥。",
            "你听见有人在叫我的名字，过了很久才反应过来是在叫我。",
        ],
        // ── 健康 ──
        weak: [
            "上楼梯有点喘。",
            "最近总觉得没力气。",
            "你趴在桌上歇了一会儿，才继续看书。",
        ],
        weak_bad: [
            "站起来眼前突然黑了一下。",
            "手有点抖。",
            "你扶着墙站了几秒，等那阵眩晕过去。",
        ],
        weak_fail: [
            "心跳得不太对。",
            "得去趟医院。",
            "你把手按在胸口，能感觉到它在乱跳。",
        ],
        // ── 内驱力（懈怠 / 消沉 / 麻木）──
        d_lazy: [
            "知道该做什么，就是提不起劲。",
            "你把任务清单看了两遍，还是先打开了手机。",
            "算了，明天再说吧。",
        ],
        d_down: [
            "做什么都没意思......",
            "你坐在桌前很久，一个字也没写。",
            "连喜欢的东西也不想碰了......",
        ],
        d_numb: [
            "你就这么坐着。窗外是白天还是晚上，也不太在意。",
            "没有想做的事，也没有不想做的事。",
            "“我好像很久没有认真想过以后了。”",
        ],
        // ── 压力 ──
        anxious_1: [
            "你总觉得有件事没做完。",
            "明明没人在催......",
            "你合上书，又想不起来自己刚才在担心什么。",
        ],
        anxious_2: [
            "在同一个细节上反复查看，不想停下。",
            "就算躺下了，你的脑子里还在蹦迪。",
            "你想让自己平静下来，但很难。",
        ],
        anxious_3: [
            "你的肩膀一直紧绷着。",
            "深呼吸也不太管用。",
            "你试着放松手指，它们还是紧紧地扣在桌沿上。",
        ],
        anxious_4: [
            "能听见自己的心跳在肆虐。",
            "你感觉自己要崩溃了。",
            "你站起来走了两步，又坐回去，什么也没做成。",
        ],
        // ── 精神稳定度 ──
        st_trance: [
            "刚才那行字好像动了一下？",
            "铃声似乎隔着很远。",
            "你盯着黑板，字迹像浸了水。",
        ],
        st_crisis: [
            "你不小心名字写错了，写成了别人的。",
            "你感觉镜子里你的表情诡异地僵硬。",
            "你数了数手指，数完又忘了是几根。",
        ],
        st_mad: [
            "你感觉纸上的字在爬。",
            "你不太分得清哪句话是刚想到的。",
            "你听见自己在说话，但不确定是说给谁听的。",
        ],
        st_void: [
            "……",
            "别看了。",
        ],
        coma: [
            "眼前一黑。",
            "什么也听不见。",
        ],
        // ── 星期（不在状态栏里显示，留着备用） ──
        workday: [
            "周一，先熬过去。",
            "教室里的人比上周少。",
        ],
        weekend: [
            "周六，宿舍一如既往地安静。",
            "太阳挺好，不过你没出去。",
        ],
        // ── 情绪 ──
        mood_bliss: [
            "“已经没有什么能阻止我了。”",
            "你感觉自己如在云端。",
            "你几乎想笑出声，又忍住了。",
        ],
        mood_ecstatic: [
            "心里高兴得在冒泡。",
            "我哼了几句瞎编的旋律。",
            "你觉得看什么都顺眼，连楼道里的灯都是暖的。",
        ],
        mood_excited: [
            "今天的字看着顺眼。",
            "状态不错。",
            "你伸了个懒腰，觉得还能再学一会儿。",
        ],
        mood_happy: [
            "阳光很暖和。",
            "心里挺平静的。",
            "你把窗户开了一条缝，风正好。",
        ],
        mood_down: [
            "提不起劲。",
            "算了。",
            "你把书翻到下一页，看了两眼又翻了回去。",
        ],
        mood_sad: [
            "你不想说话。",
            "你感觉心里空了一块。",
            "你戴上耳机，实际上什么歌也没放。",
        ],
        mood_dep1: [
            "你感觉自己已经很久没认真笑过了。",
            "“真希望今天能快点过去。”",
            "你把自己裹进被子里，但还是觉得冷。",
        ],
        mood_dep2: [
            "内心一片灰暗。",
            "“我想逃离这里。”",
            "你趴在桌上，听着走廊的脚步声来来回回。",
        ],
        mood_break: [
            "有什么紧绷着的东西断掉了。",
            "你好像听到有谁在哭，好远好远。",
            "你张了张嘴，没发出声音，然后就不记得了。",
        ],
    };

    const item_lines = {
        // ── 消耗品 ──
        doctor: [
            "医生看了看，说先别把自己逼太紧。",
            "诊室很安静，你的情绪稍微平复了些。",
            "你把那几句“多休息”记下来，不过出门就忘了一半。",
        ],
        coffee: [
            "好苦……",
            "有点烧心。",
            "嘶……又要睡不了觉了。",
        ],
        melatonin: [
            "困意上来得很快。",
            "想睡觉了。",
            "躺下没多久，你的眼皮就撑不住了。",
        ],
        drink: [
            "嗓子烧起来。",
            "明天的事明天再说。",
            "你把空罐推远，趴在桌上笑了一声。",
        ],
        sausage: [
            "烫！但是好香。",
            "几口吃完。",
            "再来点！",
        ],
        chicken: [
            "今天的鸡腿比平时大诶！",
            "吃完能再学两小时。",
            "你把骨头啃得干干净净，心情好了不少。",
        ],
        milktea: [
            "全糖，加冰，加珍珠。",
            "感觉自己要长胖了。",
            "你插上吸管，第一口下去整个人都放松了。",
        ],
        music: [
            "耳机音量调到最响。",
            "与世隔绝……什么都不用想。",
            "你静静的躺在床上，让那首歌循环又循环。",
        ],
        run: [
            "呼……呼……呼……",
            "至少有一年的运动量了。",
            "跑到第二圈你就后悔了，但最终还是跑完了。",
        ],
        sleepin: [
            "今天没有早八。",
            "就算是翘课，我也要多睡这两个小时。",
            "你把手机闹钟关掉，翻个身又睡过去了。",
        ],
        callhome: [
            "“吃饭了没？”",
            "“好……嗯，嗯……知道了……对，肯定会的……哎呀，我考虑考虑……好，挂了。”",
            "挂掉电话，你盯着屏幕愣了一会儿。",
        ],
        parttime: [
            "找小登爆点金币。",
            "有点理解当初老师为什么要骂我笨了……",
            "你仔细衡量了下课时费，赚的真的很多。",
        ],
        noodle: [
            "豪赤！",
            "吸溜~",
            "你把面汤喝了个精光",
        ],
        energydrink: [
            "心跳加速。",
            "感觉充满了活力！",
            "你活动了一下手腕，觉得自己能熬到天亮。",
        ],
        allnight: [
            "灯亮到天亮。",
            "你听见了第一声鸟叫。",
            "你抬头看了看窗外，天已经开始发白了。",
        ],
        cram: [
            "临时抱佛脚。",
            "还有十分钟，还有得救！",
            "你把划过的重点又看了一遍，感觉知识丝滑地从脑袋里溜走。",
        ],
        internet: [
            "诶？卡了！兄弟！我卡了！",
            "额，怎么已经天黑了，我玩了多久？",
            "你摘下耳机，宿舍里安静得有点陌生。",
        ],
        meeting: [
            "刚好开会，补个觉。",
            "说了一堆废话。",
            "你在本子上画了半天小人，散会时鼓掌鼓地最响。",
        ],
        treat: [
            "一起去吃个饭！",
            "有空？有空！",
            "你抢着把单买了，回宿舍路上心情很好。",
        ],
        gym: [
            "至少比窝在宿舍里发霉强。",
            "今晚必须得洗澡了。",
            "你洗了把脸，对着镜子看了看，觉得自己精神了点。",
        ],
        // ── 一次性物品 ──
        laptop: [
            "终于不需要学校的古董了！",
            "你把新电脑开机，风扇声安静得让你有些受宠若惊。",
        ],
        review: [
            "这次轮到别人看你的脸色。",
            "你把评语写完，又读了一遍，觉得还挺公道的。",
        ],
        classmate: [
            "“帮帮我，就这一次。”",
            "你点头应下来，心里已经开始算这笔账怎么还。",
        ],
    };

    TEXT.status_lines = status_lines;
    TEXT.item_lines = item_lines;


    // ============================================================
    // ★★★ 随机事件（剧情）★★★
    //   一次“触发 → 播文本 → 选按钮（可能耗资源）→ 掷骰 → 结算 → 播结局”
    //
    //   ★ 不要在这里手写剧情。剧情写在项目根目录的「剧情_示例.txt」，
    //     改完在项目根目录跑一次：
    //         node .chatecnu-work/tools/txt2events.js
    //     会自动生成 src/events.js（本文件只是把它取过来用）。
    //
    //   trigger.on      : "study"（学习时每秒判定）/"rest"（睡觉、冥想时每秒判定）
    //   trigger.per_second / level_up : 判定概率（多个事件按这个权重挑一个）
    //   trigger.cooldown: 这个事件自己的冷却（现实秒）
    //   trigger.cond    : 出现条件 {energy_min:30, stress_min:60, mood_max:0,
    //                     sanity_max:6, drive_max:40, exam_month:true,
    //                     course_kw:"实验", year:1}
    //   variants        : 正文里的 {a} {b} 会被随机一套替换（每套是一个对象）
    //   choices         : id / text / cost（不够就灰掉、点不了）
    //   outcomes        : 按“选择 → 权重表”取 [[权重, 结果], ...]
    //                     （每个变体一张表时写成嵌套数组）
    //   effects         : 结果 → 一组操作
    //                     { add:{key:值} }       直接加减
    //                     { lv: 1 }               课程等级 +1（到顶就不加）
    //                     { lv_progress: 0.5 }    当前等级进度 +50%（负数=掉进度）
    //                     { intel_progress: 0.5 } 智力经验条 +50%
    //   good_by         : 每个按钮各自的“顺利结果键”，决定播哪句结尾
    //   endings         : 'A' / 'A_bad' / 'B' / 'B_bad' / 'C' / 'C_bad' 结尾句
    // ============================================================
    // 随机事件（剧情）。数据在 src/events.js，由「剧情_示例.txt」经
    // .chatecnu-work/tools/txt2events.js 生成——改剧情请改 txt，不要改这里。
    const EVENTS = (window.USTC_EVENTS || []);
    window.USTC_DATA = {
        TERM_NAME, YEAR_NAME,
        CREDIT_REQ,
        // ★ 全部可调数值 / 节奏 / 尺寸 / 资源上下限（其它文件都从这里取）
        RULES,
        TIMING,
        LAYOUT,
        LIMITS,
        RESOURCES,
        COURSE_SECTIONS,
        COURSE_SHORT_NAMES,
        STUDY_MODES,
        STATUS_DEFS,
        PASS_GRADE,
        // V0.16 数值体系
        TUNING,
        TEXT,
        DIFF_ENERGY,
        course_energy_cost,
        // V0.16 情绪 / 精神稳定度
        MOOD_ZONES,
        mood_zone,
        SANITY_ZONES,
        sanity_zone,
        // V0.16 剧情
        STORIES,
        DRIVE_ZONES,
        drive_zone,
        // V0.18 随机事件
        EVENTS,
        // V0.17 难度 / 商城 / 升级
        DIFFICULTY,
        difficulty_of,
        CONSUMABLES,
        UPGRADES,
        upgrade_price,
    };
})();
