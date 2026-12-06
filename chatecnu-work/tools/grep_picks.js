const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const files = ["main", "display", "stats", "courseview", "text", "effects", "story", "welcome", "devtool"];
console.log("--- pick(...) 调用点 ---");
for (const n of files) {
    const src = fs.readFileSync(path.join(ROOT, "src", n + ".js"), "utf8").split("\n");
    src.forEach((line, i) => {
        if (/\.(pick|pick_item|pick_status|say_set)\s*\(/.test(line)) console.log(`${n}.js:${i + 1}: ${line.trim()}`);
    });
}
console.log("\n--- data.js 里 STORIES 的 lines ---");
const d = fs.readFileSync(path.join(ROOT, "src/data.js"), "utf8").split("\n");
d.forEach((line, i) => {
    if (/lines\s*:/.test(line)) console.log(`${i + 1}: ${line.trim()}`);
});
