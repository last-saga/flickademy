// Builds the game from src/ into two copies:
//   www/     inside the phone app: fonts and three.js bundled, no files loaded from other servers; online matches go to api.flickademy.com
//   public/  the website, served by the Cloudflare Worker in server/ together with online play
// and writes server/core.js, the match physics that the server shares with the game.
import { readFileSync, writeFileSync, cpSync, mkdirSync, rmSync } from "node:fs";
const read = f => readFileSync(f, "utf8"), one = (s, a, b) => { if (s.split(a).length !== 2) throw new Error("expected exactly one: " + a); return s.replace(a, () => b); };
let s = one(one(one(read("src/stage.html"), "@@COINS@@", read("src/coins.js")), "@@DESK@@", read("src/deskjs.js")), "@@SHARE@@", read("src/share.js") + "\n" + one(read("src/puzzles.js"), "@@PUZZLEDATA@@", read("src/puzzles.json").trim()));
const full = s.slice(s.indexOf("const W=900")), cut = (a, z) => { const i = full.indexOf(a), j = full.indexOf(z, i); if (i < 0 || j < 0) throw new Error("missing: " + a); return full.slice(i, j); };
writeFileSync("server/core.js", "// Generated from the game: do not edit by hand.\n" + cut("const W=900", "\n") + "\nlet kp=0,sf=1;\n" + cut("function kickCoins", "\n") + "\n" + cut("const others=", "/* ---------- physics") + cut("function makeShot", "function simulate")
  + "\nexport { W,H,R,GW,VMAX,HARD,HERR,DT,GOALS,SHOTS,NEED,KM,kickCoins,isFree,makeShot,step,handOK };\n");
s = s.replace(/<meta name="claude:search"[^>]*>\n?/, "");
s = one(s, s.match(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/)[0], '<link rel="stylesheet" href="fonts/fonts.css">');
s = one(s, "https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js", "three.min.js");
const app = one(one(s, '<meta name="viewport"', '<script>window.FK_APP=1</script>\n<meta name="viewport"'), "<body>", '<body>\n<script src="lastsaga.js"></script>'); // Last Saga Games opening screen, app only
const web = one(s, "</title>", '</title>\n<meta name="description" content="Penny football on a school desk: flick a coin between the other two and score past the goalkeeper finger.">\n<link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png">');
for (const [dir, html] of [["www", app], ["public", web]]) {
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir);
  writeFileSync(dir + "/index.html", html);
  cpSync("assets/fonts", dir + "/fonts", { recursive: true }); cpSync("assets/three.min.js", dir + "/three.min.js");
  for (const f of ["langs.json", "hands.json", "wood.jpg", "woodb.jpg", "chalk.jpg", "felt.jpg", "floor.jpg"]) cpSync("src/" + f, dir + "/" + f);
}
cpSync("assets/lastsaga.js", "www/lastsaga.js");
// docs/ is the public website (GitHub Pages), next to the privacy and support pages; its online matches run on the Worker at api.flickademy.com
writeFileSync("docs/index.html", web
  .replace("</title>", '</title>\n<meta property="og:title" content="Flickademy"><meta property="og:description" content="Three coins, one school desk. Can you score past the finger?"><meta property="og:url" content="https://flickademy.com/"><meta property="og:type" content="website"><meta property="og:image" content="https://flickademy.com/cover.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n<script>if(location.protocol==="http:"&&location.hostname==="flickademy.com")location.protocol="https:"</script>'));
rmSync("docs/fonts", { recursive: true, force: true }); cpSync("www/fonts", "docs/fonts", { recursive: true });
for (const f of ["three.min.js", "langs.json", "hands.json", "wood.jpg", "woodb.jpg", "chalk.jpg", "felt.jpg", "floor.jpg"]) cpSync("www/" + f, "docs/" + f);
for (const f of ["icon-180.png", "icon-192.png"]) cpSync("docs/" + f, "public/" + f);
const ext = [...app.matchAll(/(?:src|href)=["'`]?(https?:[^"'`>\s]+)/g)].map(m => m[1]).filter(u => !u.includes("${"));
if (ext.length) throw new Error("external files in the app build: " + ext.join(", "));
console.log("www/ and public/ built");
