const fs = require("fs");
const R = "D:/U_dsh/work/game/USTC_Reincarnation/";
function E(f, pairs) {
    let s = fs.readFileSync(R + f, "utf8");
    for (const [a, b] of pairs) {
        const k = s.split(a).length - 1;
        if (k !== 1) { console.error("hit " + k + " :: " + a.slice(0, 40)); process.exit(1); }
        s = s.replace(a, b);
    }
    fs.writeFileSync(R + f, s, "utf8");
    console.log("ok " + f);
}
E("src/data.js", [
    ["mood_natural: 0.02,       // 学习时情绪的自然回落（恒定，不随情绪高低变化；每游戏小时）",
     "mood_natural: 0.012,      // 学习时情绪的自然回落（恒定，不随情绪高低变化；每游戏小时）"],
    ["intel: 3,   mood: -0.10,", "intel: 3,   mood: -0.05,"],
    ["intel: 2,   mood: -0.10,", "intel: 2,   mood: -0.05,"],
    ["intel: 1.4, mood: -0.05,", "intel: 1.4, mood: -0.02,"],
    ["intel: 1.2, mood: -0.02 },", "intel: 1.2, mood: -0.005 },"],
]);
E("src/stats.js", [
    ['add("energy", 1.30 * hours', 'add("energy", 0.33 * hours'],
]);
