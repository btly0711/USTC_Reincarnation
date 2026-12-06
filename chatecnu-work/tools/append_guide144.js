const fs = require("fs");
const p = "D:/U_dsh/work/game/USTC_Reincarnation/misc/修改指南.md";
let t = fs.readFileSync(p, "utf8");
const mark = "## 13. 台词 / 文本集";
if (t.includes("### 14.4")) { console.log("already"); process.exit(0); }
const add = [
    "### 14.4 状态 / 物品专属台词集（V0.18-dev10）",
    "",
    "位置：`src/data.js` 末尾的 `status_lines` 与 `item_lines`。",
    "",
    "- `status_lines` 的 key 必须等于 `STATUS_DEFS` 里的 `id`（`slack`、`anxious_1`、`mood_happy`…），否则永远不会播。",
    "- `item_lines` 的 key 必须等于 `CONSUMABLES[].id` 或 `RULES.itemTiers[].id`（`laptop` / `review` / `classmate`）。",
    "- 写法：第一人称、短句、具体动作；叙述口吻留给更适合的句子。数组里直接加字符串即可。",
    "- 播放时机：状态 → 处于该状态且最近 10 秒没播过文本时随机一条（`src/stats.js` 的 `STATUS_TEXT_GAP`）；物品 → 使用消耗品、购买一次性物品；开始/停止学习不播。",
    "",
    ""
].join("\n");
t = t.replace(mark, add + mark);
fs.writeFileSync(p, t, "utf8");
console.log("inserted 14.4, bytes", Buffer.byteLength(t));
