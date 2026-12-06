const fs = require("fs");
const R = "D:/U_dsh/work/game/USTC_Reincarnation/";
try { fs.unlinkSync(R + "_probe_mirror.html"); } catch (e) {}

const add = `
### 镜像翻转（稳定度 <=6）

- 实现：\`src/effects.js\` 的 \`mirror_tick(dt)\` 由 \`stats.tick()\` 每帧驱动；\`misc/style.css\` 的 \`html.mirror{transform:scaleX(-1)}\`。
- 参数（在 \`mirror_rule(s)\` 里改）：\`<=6 && >4\` → 概率 \`(8-s)%\`、翻 2~4 次、冷却 60 s；\`<=4 && >2\` → \`(10-s)%\`、翻 3~7 次、冷却 40 s；\`<=2\` 不触发。
- 一次翻转 = 镜像 t 秒 → 还原 t 秒，t 在 \`0.3~0.8\` 随机；正在翻转时忽略新触发；冷却用现实秒。
- 不翻转（做反向补偿保持可读）的层：\`#pick_overlay, #diff_overlay, #story_overlay, #text_stage, #dev_panel, #fx_end, #welcome_overlay, #tps_autosave\`。
- 轮回 / 硬重置时 \`fx.reset()\` 会清掉镜像状态。
`;
fs.appendFileSync(R + "misc/修改指南.md", add, "utf8");
console.log("guide ok");
