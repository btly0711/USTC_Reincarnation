const fs = require("fs");
const s = fs.readFileSync("剧情_示例.txt", "utf8");
const blocks = s.split(/(?=^剧情\d+：)/m).filter(b => /^剧情\d+：/.test(b));
let bad = 0;
for (const b of blocks) {
    const title = b.split("\n")[0];
    // 只看“结果：”到“影响：”之间的行
    const rm = b.match(/结果：([\s\S]*?)影响：/);
    const used = new Set();
    if (rm) for (const m of rm[1].matchAll(/(\d+)%\s*(?:顺利|不顺)\s*([a-d])/g)) used.add(m[2]);
    const defs = new Set([...b.matchAll(/^\s{2}([a-d])：/gm)].map(m => m[1]));
    const missing = [...used].filter(k => !defs.has(k));
    const unused = [...defs].filter(k => !used.has(k));
    if (missing.length || unused.length) {
        bad++;
        console.log(title, "| 未定义:", missing.join(",") || "-", "| 未使用:", unused.join(",") || "-");
    }
}
console.log("共", blocks.length, "条，问题", bad, "条");
