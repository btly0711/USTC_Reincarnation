const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const V = "0.19-dev1";

// 1) data.js：EVENTS 改成读 src/events.js
{
    const p = path.join(ROOT, "src", "data.js");
    let s = fs.readFileSync(p, "utf8");
    const start = s.indexOf("    const EVENTS = [");
    const end = s.indexOf("    window.USTC_DATA = {");
    if (start < 0 || end < 0 || end < start) throw new Error("data.js 锚点没找到");
    const decl = [
        "    // 随机事件（剧情）。数据在 src/events.js，由「剧情_示例.txt」经",
        "    // chatecnu-work/tools/txt2events.js 生成——改剧情请改 txt，不要改这里。",
        "    const EVENTS = (window.USTC_EVENTS || []);",
        "",
    ].join("\n");
    s = s.slice(0, start) + decl + s.slice(end);
    fs.writeFileSync(p, s, "utf8");
    console.log("data.js: EVENTS 改为读取 window.USTC_EVENTS");
}

// 2) index.html：在 data.js 之前引入 events.js，并统一版本号
{
    const p = path.join(ROOT, "index.html");
    let s = fs.readFileSync(p, "utf8");
    if (s.indexOf("src/events.js") < 0) {
        s = s.replace(/(\s*)(<script src="src\/data\.js\?v=[^"]*"><\/script>)/,
            "$1<script src=\"src/events.js?v=" + V + "\"></script>$1$2");
    }
    s = s.replace(/\?v=[\w.\-]+/g, "?v=" + V);
    fs.writeFileSync(p, s, "utf8");
    console.log("index.html: 引入 events.js，版本 -> " + V);
}
