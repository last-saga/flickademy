// Collects the font files the game needs into assets/fonts, so the app loads none from the internet.
// Run again after changing texts: node scripts/fonts.mjs <folder that holds @fontsource packages>
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
const from = process.argv[2], src = ["stage.html", "coins.js", "deskjs.js", "share.js", "puzzles.js", "langs.json"].map(f => readFileSync("src/" + f, "utf8")).join("");
const used = new Set([...src].map(c => c.codePointAt(0)));
for (let i = 32; i < 384; i++) used.add(i);            // Latin letters people may type as their name
for (let i = 0x400; i < 0x460; i++) used.add(i);       // Cyrillic
const F = [["baloo-2", ["800", "devanagari-500", "devanagari-800"]], ["luckiest-guy", ["400"]], ["mali", ["500", "700"]], ["m-plus-rounded-1c", ["500", "800"]],
  ["zcool-kuaile", ["400"]], ["jua", ["400"]], ["baloo-bhaijaan-2", ["500", "800"]]];
rmSync("assets/fonts", { recursive: true, force: true }); mkdirSync("assets/fonts", { recursive: true });
let css = "", seen = new Set(), lic = "";
for (const [d, fs] of F) {
  lic += `===== ${d} =====\n` + readFileSync(`${from}/${d}/LICENSE`, "utf8") + "\n\n";
  for (const f of fs) for (const m of readFileSync(`${from}/${d}/${f}.css`, "utf8").matchAll(/@font-face \{[^}]*\}/g)) {
    const b = m[0], url = b.match(/url\(\.\/files\/([^)]+\.woff2)\)/)[1];
    const ranges = (b.match(/unicode-range: ([^;]+);/) || [, "U+0-10FFFF"])[1].split(",").map(x => x.trim().slice(2).split("-").map(h => parseInt(h, 16)));
    if (seen.has(url) || ![...used].some(c => ranges.some(([a, z = a]) => c >= a && c <= z))) continue;
    seen.add(url); copyFileSync(`${from}/${d}/files/${url}`, "assets/fonts/" + url);
    css += b.replace(/src:[^;]+;/, `src: url(${url}) format('woff2');`).replace(/\s+/g, " ") + "\n";
  }
}
writeFileSync("assets/fonts/fonts.css", css); writeFileSync("assets/fonts/LICENSES.txt", lic);
console.log(seen.size, "font files");
