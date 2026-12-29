#!/bin/bash
# Builds the iPhone app on a Mac and sends it to TestFlight, without Codemagic. It never submits to App Store review.
# Run:  bash <(curl -fsSL https://raw.githubusercontent.com/last-saga/flickademy/main/scripts/mac-testflight.sh)
# Needs Xcode 26 or newer, signed in to the developer account (Xcode > Settings > Accounts). Messages are in Turkish for the owner.
set -uo pipefail
DIR="$HOME/Flickademy"; LOG="$HOME/Flickademy-log.txt"; TEAMF="$HOME/.flickademy-team"; : > "$LOG"
say(){ printf '\n\033[1;33m▶ %s\033[0m\n' "$1"; }
die(){ printf '\n\033[1;31m✖ %s\033[0m\n' "$1"; echo "Ayrıntılar: $LOG (takılırsan bu dosyanın son kısmını Claude'a yapıştır)"; exit 1; }
run(){ "$@" >> "$LOG" 2>&1; }

[ "$(uname)" = Darwin ] || die "Bu komut yalnızca Mac'te çalışır."
[ -d /Applications/Xcode.app ] || { open "macappstore://apps.apple.com/app/id497799835" 2>/dev/null; die "Xcode kurulu değil. App Store'dan kur, bir kez aç, sonra bu komutu yeniden çalıştır."; }
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
if ! run xcodebuild -checkFirstLaunchStatus; then say "Xcode ilk kurulumunu bitiriyor. Mac şifreni isteyebilir (yazarken görünmez)."; sudo xcodebuild -license accept && sudo xcodebuild -runFirstLaunch || die "Xcode ilk kurulumu bitmedi. Xcode'u bir kez açıp yeniden dene."; fi
V=$(xcodebuild -version | awk 'NR==1{print int($2)}'); [ "${V:-0}" -ge 26 ] || die "Xcode sürümün eski ($V). App Store'dan 26 ya da daha yenisine güncelle."
xcodebuild -showsdks 2>/dev/null | grep -q iphoneos || { say "iPhone bileşenleri iniyor (birkaç GB)…"; xcodebuild -downloadPlatform iOS || die "iPhone bileşenleri inmedi."; }

for b in /opt/homebrew/bin /usr/local/bin; do [ -x "$b/brew" ] && eval "$("$b/brew" shellenv)"; done
NODE=$(node -v 2>/dev/null | sed 's/^v//;s/\..*//')
if [ "${NODE:-0}" -lt 22 ] || ! command -v pod >/dev/null; then
  if ! command -v brew >/dev/null; then
    say "Homebrew kuruluyor. Mac şifreni ve Enter tuşunu isteyecek."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" || die "Homebrew kurulamadı."
    for b in /opt/homebrew/bin /usr/local/bin; do [ -x "$b/brew" ] && eval "$("$b/brew" shellenv)"; done
  fi
  say "Gerekli araçlar kuruluyor (node, cocoapods)…"
  [ "${NODE:-0}" -ge 22 ] || run brew install node || die "Node kurulamadı."
  command -v pod >/dev/null || run brew install cocoapods || die "CocoaPods kurulamadı."
fi

# The developer team: read from Xcode, or asked once and remembered
TEAM=$(cat "$TEAMF" 2>/dev/null)
if [ -z "$TEAM" ]; then
  IDS=$(defaults read com.apple.dt.Xcode 2>/dev/null | awk '/isFreeProvisioningTeam/{free=$0~/= *(1|YES)/} /teamID *=/{gsub(/[^A-Z0-9]/,"",$3); if(!free&&length($3)==10)print $3}' | sort -u)
  if [ "$(echo "$IDS" | grep -c .)" = 1 ]; then TEAM=$IDS; else
    [ -n "$IDS" ] && echo "Bulunan takımlar: $(echo $IDS)"
    echo "Team ID'ni yaz (10 harf/rakam). Şurada yazar: https://developer.apple.com/account  → Membership details"
    read -r -p "Team ID: " TEAM; TEAM=$(echo "$TEAM" | tr -d '[:space:]' | tr '[:lower:]' '[:upper:]')
  fi
  echo "$TEAM" | grep -qE '^[A-Z0-9]{10}$' || die "Team ID 10 harf/rakam olmalı."
fi

say "Oyunun son hali alınıyor…"
if [ -d "$DIR/.git" ]; then run git -C "$DIR" fetch origin main && run git -C "$DIR" checkout -f main && run git -C "$DIR" reset --hard origin/main || die "Son sürüm alınamadı."
elif [ -e "$DIR" ]; then die "$DIR adında başka bir klasör var. Adını değiştirip yeniden dene."
else run git clone https://github.com/last-saga/flickademy.git "$DIR" || die "Oyun indirilemedi."; fi
cd "$DIR" || exit 1
say "Oyun hazırlanıyor…"
export LANG=en_US.UTF-8
run npm ci || die "npm ci başarısız."; run npm run build || die "Oyun derlenemedi."; run npx cap sync ios || die "iOS projesi hazırlanamadı."

OUT=$(mktemp -d); A="$OUT/Flickademy.xcarchive"
arch(){ run xcodebuild -workspace ios/App/App.xcworkspace -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath "$A" "$@" archive; }
say "Uygulama derleniyor (5-15 dakika sürebilir)…"
# Without a registered iPhone the first way has no development profile; the upload step signs the second one
arch -allowProvisioningUpdates DEVELOPMENT_TEAM="$TEAM" CURRENT_PROJECT_VERSION=105 || { rm -rf "$A"; arch CODE_SIGNING_ALLOWED=NO DEVELOPMENT_TEAM="$TEAM" CURRENT_PROJECT_VERSION=105; } || die "Derleme başarısız."
cat > "$OUT/export.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>signingStyle</key><string>automatic</string>
<key>teamID</key><string>$TEAM</string>
<key>manageAppVersionAndBuildNumber</key><true/>
<key>uploadSymbols</key><true/>
</dict></plist>
P
say "TestFlight'a yükleniyor…"
run xcodebuild -exportArchive -archivePath "$A" -exportOptionsPlist "$OUT/export.plist" -exportPath "$OUT/export" -allowProvisioningUpdates || {
  grep -E 'error:|Error ' "$LOG" | tail -5
  die "Yükleme olmadı. Xcode > Settings > Accounts içinde geliştirici hesabınla giriş yaptığından emin ol, sonra yeniden dene."; }
echo "$TEAM" > "$TEAMF"
printf '\n\033[1;32m✔ Yüklendi! Apple 5-30 dakika işler, sonra TestFlight'"'"'ta görünür.\033[0m\n'
