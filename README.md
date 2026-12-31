# Flickademy

Penny football on a school desk. HTML5 game (three.js) in a Capacitor 8 app, with an online server at api.flickademy.com.

- `src/`: the game (`stage.html` is the page; `coins.js`, `deskjs.js`, `share.js` and `langs.json` go into it)
- `src/share.js`: the picture after a match and the challenge link (`#c=…`), which holds the score and best goal; no server involved
- `npm run build`: writes `www/` (inside the app: plays offline, online through api.flickademy.com), `public/` (web version for the server) and `server/core.js`
- `node scripts/fonts.mjs <@fontsource folder>`: run after changing texts, so new letters are in the bundled fonts
- `server/`, `wrangler.jsonc`: Cloudflare Worker for online matches and cups
- `docs/`: public website (GitHub Pages): the playable web version, written by the build, plus the privacy and support pages
- `ios/`: Xcode project (CocoaPods), built on Codemagic. `codemagic.yaml`: `ios-release` sends the build to TestFlight, `store-metadata` uploads the store page from `fastlane/`
- `scripts/mac-testflight.sh`: the same upload from a Mac with Xcode, without Codemagic
