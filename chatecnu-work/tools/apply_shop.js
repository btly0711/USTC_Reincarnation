// 商城重定价 + 新增“有正有负”的道具；状态栏时序调快；版本号 dev5
const fs = require("fs");
const R = "D:/U_dsh/work/game/USTC_Reincarnation/";

function editF(file, pairs) {
    let s = fs.readFileSync(R + file, "utf8");
    for (const [from, to] of pairs) {
        const n = s.split(from).length - 1;
        if (n !== 1) { console.error("!! " + file + " 命中 " + n + "：" + from.slice(0, 50)); process.exit(1); }
        s = s.replace(from, to);
    }
    fs.writeFileSync(R + file, s, "utf8");
    console.log("ok " + file);
}

// 1) 状态出现/消失的延时调小
editF("src/data.js", [
    ["statusBornMs: 200,", "statusBornMs: 80,"],
]);
editF("src/stats.js", [
    ["        }, 380);", "        }, 200);"],
]);
editF("misc/style.css", [
    ["transition:opacity .3s ease, transform .3s ease, color .3s ease, background-color .3s ease;",
     "transition:opacity .18s ease, transform .18s ease, color .18s ease, background-color .18s ease;"],
]);

// 2) 商城：无副作用的“纯加值”涨价；补一批有正有负的道具
const oldItems = [
    ["{ id: \"doctor\", name: \"去看一趟心理医生\", price: 200,", "{ id: \"doctor\", name: \"去看一趟心理医生\", price: 320,"],
    ["{ id: \"coffee\", name: \"一杯咖啡\", price: 20,", "{ id: \"coffee\", name: \"一杯咖啡\", price: 30,"],
    ["{ id: \"melatonin\", name: \"褪黑素\", price: 25,", "{ id: \"melatonin\", name: \"褪黑素\", price: 40,"],
    ["{ id: \"drink\", name: \"深夜买醉\", price: 60,", "{ id: \"drink\", name: \"深夜买醉\", price: 45,"],
    ["{ id: \"sausage\", name: \"楼下烤肠\", price: 8,", "{ id: \"sausage\", name: \"楼下烤肠\", price: 12,"],
    ["{ id: \"chicken\", name: \"食堂加个鸡腿\", price: 12,", "{ id: \"chicken\", name: \"食堂加个鸡腿\", price: 20,"],
    ["{ id: \"milktea\", name: \"奶茶续命\", price: 18,", "{ id: \"milktea\", name: \"奶茶续命\", price: 28,"],
    ["{ id: \"music\", name: \"戴上耳机听会儿歌\", price: 10,", "{ id: \"music\", name: \"戴上耳机听会儿歌\", price: 16,"],
    ["{ id: \"run\", name: \"去操场跑两圈\", price: 15,", "{ id: \"run\", name: \"去操场跑两圈\", price: 14,"],
    ["{ id: \"sleepin\", name: \"翘掉一次早八\", price: 40,", "{ id: \"sleepin\", name: \"翘掉一次早八\", price: 35,"],
    ["{ id: \"callhome\", name: \"给家里打个电话\", price: 5,", "{ id: \"callhome\", name: \"给家里打个电话\", price: 12,"],
];
editF("src/data.js", oldItems);

const mixed = [
    '        // ---- 下面这批都是“有正有负”的，便宜、但会带来代价 ----',
    '        { id: "noodle", name: "泡面套餐", price: 6,',
    '          desc: "精力 +8；健康 −2。",',
    '          effect: { energy: { add: 8 }, health: { add: -2 } } },',
    '        { id: "energydrink", name: "能量饮料", price: 16,',
    '          desc: "精力 +25；稳定度 −1、健康 −1。",',
    '          effect: { energy: { add: 25 }, sanity: { add: -1 }, health: { add: -1 } } },',
    '        { id: "allnight", name: "通宵自习", price: 25,',
    '          desc: "6 小时内学习效率 +20%；健康 −3、压力 +10。",',
    '          buff: { id: "allnight", days: 0.25, eff: 1.2 },',
    '          effect: { health: { add: -3 }, stress: { add: 10 } } },',
    '        { id: "cram", name: "期末抱佛脚", price: 30,',
    '          desc: "12 小时内课程经验 +35%；内驱力 −4、情绪 −4。",',
    '          buff: { id: "cram", days: 0.5, exp: 1.35 },',
    '          effect: { drive: { add: -4 }, mood: { add: -4 } } },',
    '        { id: "internet", name: "逃课去网吧", price: 35,',
    '          desc: "情绪 +20、压力 −8；内驱力 −6、健康 −2。",',
    '          effect: { mood: { add: 20 }, stress: { add: -8 }, drive: { add: -6 }, health: { add: -2 } } },',
    '        { id: "meeting", name: "学生会开会", price: 20,',
    '          desc: "内驱力 +8；压力 +8、精力 −6。",',
    '          effect: { drive: { add: 8 }, stress: { add: 8 }, energy: { add: -6 } } },',
    '        { id: "treat", name: "请室友吃顿饭", price: 30,',
    '          desc: "情绪 +14、压力 −6；精力 −4。",',
    '          effect: { mood: { add: 14 }, stress: { add: -6 }, energy: { add: -4 } } },',
    '        { id: "gym", name: "体测前加练", price: 12,',
    '          desc: "健康 +5；精力 −15。",',
    '          effect: { health: { add: 5 }, energy: { add: -15 } } },',
];
editF("src/data.js", [
    ["    ];\n\n    // ============================================================\n    // ★★★ 升级（用 kq 买的永久能力）★★★",
     mixed.join("\n") + "\n    ];\n\n    // ============================================================\n    // ★★★ 升级（用 kq 买的永久能力）★★★"],
]);

// 3) 版本号
let idx = fs.readFileSync(R + "index.html", "utf8");
idx = idx.split("0.18-dev4").join("0.18-dev5");
fs.writeFileSync(R + "index.html", idx, "utf8");
console.log("dev5 ok");
