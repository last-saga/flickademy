# Flickademy

Penny football on a school desk. HTML5 game (three.js) in a Capacitor 8 app, with an online server that is not live yet.

- `src/`: the game (`stage.html` is the page; `coins.js`, `deskjs.js` and `langs.json` go into it)
- `npm run build`: writes `www/` (inside the app: offline, no online play), `public/` (web version for the server) and `server/core.js`
- `node scripts/fonts.mjs <@fontsource folder>`: run after changing texts, so new letters are in the bundled fonts
- `server/`, `wrangler.jsonc`: Cloudflare Worker for online matches and cups
- `docs/`: website with the privacy policy and support page
- `ios/`: Xcode project (CocoaPods), built on Codemagic. `codemagic.yaml`: `ios-release` sends the build to TestFlight, `store-metadata` uploads the store page from `fastlane/`
