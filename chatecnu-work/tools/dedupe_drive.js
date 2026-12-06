// 清理重复插入（第二遍补丁造成的）
const fs = require("fs");
const path = "src/data.js";
let L = fs.readFileSync(path, "utf8").split("\n");
const out = [];
let seenStatus = new Set();
let seenExport = new Set();

for (let i = 0; i < L.length; i++) {
  const line = L[i];
  if (/id: "d_(lazy|down|numb)"/.test(line)) {
    const id = (line.match(/id: "([^"]+)"/) || [])[1];
    if (seenStatus.has(id)) continue;
    seenStatus.add(id);
    out.push(line.replace(/^ {4}\{/, "        {"));
    continue;
  }
  if (/^\s{4,8}DRIVE_ZONES,\s*$/.test(line) || /^\s{4,8}drive_zone,\s*$/.test(line)) {
    const key = line.trim();
    if (seenExport.has(key)) continue;
    seenExport.add(key);
    out.push("        " + key);
    continue;
  }
  out.push(line);
}
fs.writeFileSync(path, out.join("\n"), "utf8");
console.log("status:", [...seenStatus].join(","), "| export:", [...seenExport].join(","));
