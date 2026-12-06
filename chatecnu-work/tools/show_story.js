const fs = require("fs");
const s = fs.readFileSync("剧情_示例.txt", "utf8");
for (const n of [14, 25]) {
    const start = s.indexOf("剧情" + n + "：");
    const nextIdx = s.indexOf("剧情" + (n + 1) + "：");
    console.log(s.slice(start, nextIdx > 0 ? nextIdx : start + 900));
    console.log("=========");
}
