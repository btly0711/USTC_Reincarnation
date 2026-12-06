const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const names = ["main", "display", "stats", "courseview", "text", "effects", "story", "welcome", "devtool"];
for (const n of names) {
    const src = fs.readFileSync(path.join(ROOT, "src", n + ".js"), "utf8").split("\n");
    src.forEach((line, i) => {
        if (/refuse|breakdown|death|TEXT\.buff|"buff"|'buff'/.test(line)) {
            console.log(`${n}.js:${i + 1}: ${line.trim()}`);
        }
    });
}
const d = fs.readFileSync(path.join(ROOT, "src/data.js"), "utf8").split("\n");
console.log("\n--- data.js TEXT 顶层键 ---");
d.forEach((line, i) => {
    const m = line.match(/^    ([a-zA-Z_][a-zA-Z0-9_]*)\s*:/);
    if (m) console.log(`${i + 1}: ${m[1]}`);
});
