const fs = require("fs");
const R = "D:/U_dsh/work/game/USTC_Reincarnation/";
fs.unlinkSync(R + "_probe_ui.html");

const add = `
## 13. 每游戏小时（V0.18-dev5）

从这一版开始，**所有资源的自然变化量都是“每游戏小时”**，不再是“每现实秒”。

- 好处：改流速（\`ustc_data.TIMING.actionSpeed\` / \`idleSpeed\`）时，一学年内的资源曲线不变，只是快进快退。
- 读取方式：\`stats.energy_delta(hours)\` 等返回“这段时间内变化多少”，\`hours\` 就是游戏小时。
- 想改手感：直接改 \`data.js\` 的 \`TUNING\`（注释里都写了“每游戏小时”）；乘 1 小时 = 乘 1 个游戏小时。
- 睡觉/冥想的 \`rest_tick(seconds, kind)\` 仍接收现实秒，内部先换成游戏小时（\`seconds × spd / 60\`）。

### 当前流速

| 项 | 值 |
| --- | --- |
| 行动（学习/睡觉/冥想） | 6 游戏小时 / 秒（\`actionSpeed: 360\`） |
| 空闲 | 0.1 游戏小时 / 秒（\`idleSpeed: 6\`） |

### 资源栏 / 状态栏刷新

- \`stats.render()\` 默认 **300 ms 节流**（\`render(true)\` 可强制立刻刷新），避免每帧重写导致的数字横跳。
- 状态出现前的空位延时 \`TIMING.statusBornMs = 80\`；消失后的收位延时 200 ms；CSS 过渡 0.18 s。

### 商城定价原则

- **纯加值**（没有负面效果）的东西卖贵：心理医生 320、褪黑素 40、咖啡 30、奶茶 28、鸡腿 20。
- **有正有负** 的东西便宜：泡面 6、能量饮料 16、耳机 16、通宵自习 25、期末抱佛脚 30、网吧 35、学生会 20。
- 带“比例乘区”的效果写在 \`buff.eff\`（效率）或 \`buff.exp\`（经验）里，\`buff.days\` 是持续的游戏天数。
`;
fs.appendFileSync(R + "misc/修改指南.md", add, "utf8");
console.log("guide ok");
