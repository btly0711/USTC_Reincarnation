const fs = require("fs");
const path = "src/data.js";
let s = fs.readFileSync(path, "utf8");
const anchor = `        // ── 压力 ──
        anxious_1: [`;
const add = `        // ── 内驱力（懈怠 / 消沉 / 麻木）──
        d_lazy: [
            "知道该做什么，就是提不起劲。",
            "我把任务清单看了两遍，还是先打开了手机。",
            "算了，明天再说吧。",
        ],
        d_down: [
            "做什么都没意思。",
            "我坐在桌前很久，一个字的没写。",
            "连喜欢的东西也不想碰了。",
        ],
        d_numb: [
            "就这么坐着。窗外是白天还是晚上，我也不太在意。",
            "没有想做的事，也没有不想做的事。",
            "我好像很久没有认真想过以后了。",
        ],
        // ── 压力 ──
        anxious_1: [`;
if (s.indexOf(anchor) < 0) { console.log("MISS status_lines"); process.exit(1); }
s = s.replace(anchor, add);
fs.writeFileSync(path, s, "utf8");
console.log("ok status_lines");
