const fs = require("fs");
const p = "D:/U_dsh/work/game/USTC_Reincarnation/misc/修改指南.md";
let t = fs.readFileSync(p, "utf8");
if (t.includes("## 14.")) {
    console.log("already has 14");
} else {
    const lines = [
        "",
        "## 14. 台词集（状态 / 物品说什么话）",
        "",
        "位置：`src/data.js` 里的 `status_lines` 与 `item_lines` 两块（文件末尾、`TEXT` 下方）。",
        "",
        "- `status_lines` 的 key = `STATUS_DEFS` 里的 `id`（如 `slack` 摆烂、`anxious_1` 轻度焦虑、`mood_happy` 开心）。",
        "- `item_lines` 的 key = `CONSUMABLES` 的 `id`（如 `coffee`）或 `RULES.itemTiers` 的 `id`（`laptop` / `review` / `classmate`）。",
        "- 往数组里加字符串即可，每次随机抽一条；空数组 = 这个状态/物品不说话。",
        "- 写作风格：第一人称“我”，短句、具体动作；除非叙述更有张力，才用旁观口吻。",
        "- 什么时候播：状态 → 处于该状态、且最近 10 秒没播过任何文本时随机一条（`src/stats.js` 的 `STATUS_TEXT_GAP`）；物品 → 使用消耗品时、购买一次性物品时；开始/停止学习与购买消耗品不播。",
        "- 想写更长的剧情，用 `TEXT.stories` + `src/story.js`（见第 9 节）。",
        ""
    ];
    t = t.replace(/\s*$/, "\n") + lines.join("\n");
    fs.writeFileSync(p, t, "utf8");
    console.log("guide appended, bytes", Buffer.byteLength(t));
}
