# Atelier Studio Pro v2.1 — Studio Backdrop, Lighting & VFX Display for Smart TV

**Atelier Studio Pro** is a minimalist, zero-dependency app for Smart TVs (Samsung Tizen, LG webOS, Android TV / Google TV / Fire TV, Roku) and Web/PWA that turns your television into a matte pastel studio backdrop, soft `2700–6500K` fill light panel, window shadow (gobo) projector, teleprompter, and VFX chroma key — controllable from your phone over local Wi-Fi with zero cloud services and no second app install.

Product strategy and documentation:
- **Web/PWA (Live):** https://silka96.github.io/atelier-studio-tv/
- **SEO Landing & Downloads (Live):** https://silka96.github.io/atelier-studio-tv/about.html
- **Direct TV Install & Sideload Hub:** https://silka96.github.io/atelier-studio-tv/install.html
- **Privacy Policy:** https://silka96.github.io/atelier-studio-tv/privacy.html
- **Terms of Service:** https://silka96.github.io/atelier-studio-tv/terms.html
- **Releases (APK / AAB / IPK / WGT / Roku / PWA):** https://github.com/SiLka96/atelier-studio-tv/releases/tag/v2.1.0
- **Store Submission Playbook:** [docs/STORE_SUBMISSION_PLAYBOOK.md](docs/STORE_SUBMISSION_PLAYBOOK.md)
- **Complete Store Form-Fill Sheet:** [docs/STORE_FIELDS_COMPLETE.md](docs/STORE_FIELDS_COMPLETE.md)
- **Wide-Net ASO Pack (6 locales):** [docs/STORE_LISTINGS_RU_EN.md](docs/STORE_LISTINGS_RU_EN.md)
- **SMM & Community Launch Playbook:** [docs/SMM_GROWTH_PLAYBOOK.md](docs/SMM_GROWTH_PLAYBOOK.md)
- **Product Strategy:** [docs/PRODUCT_STRATEGY.md](docs/PRODUCT_STRATEGY.md)

## Quick Start

Only Node.js (`>= 18`) is required. There are zero external npm dependencies.

```powershell
cd c:\Project\wallpaper
npm start
```

After startup, the server prints:
- **TV Display:** `http://localhost:3737/`
- **Phone Remote (LAN):** `http://<your-IP>:3737/remote`
- **Local Remote:** `http://localhost:3737/remote`

Development and verification commands:

```powershell
npm test             # Run the full verification suite (tests/verify-all.js)
npm run package:all  # Build packages for Web/PWA, Tizen, webOS, and Android TV into dist/
```

> On Windows, to open `/remote` from a physical phone on the same Wi-Fi network, ensure port `3737` is allowed through Windows Firewall.

## 10-Foot TV Interface v2.1

Designed for effortless reading and remote navigation from 3 meters (10 feet) away:

- **Two-tier menu:** a clean **`1×4`** home screen featuring the 4 core modes (`Backdrop & Bokeh`, `Light Sweep`, `Fill Light`, `Window & Gobos`) plus a **"More"** drawer with three tabs: **All Modes & Utilities**, **Scene Collection (26)**, and **TV Settings**.
- **Atelier Pro styling & 15-second live demo:** Pro features and scenes use a subtle champagne-gold accent (`#C9A46B`). Before showing the **Free vs Pro** comparison modal, any Pro feature can be launched in a **15-second live demo** directly on the TV screen with a countdown timer and quick upgrade/QR action.
- **Full TV remote navigation & bilingual UI:** supports D-pad arrows `▲ ▼ ◀ ▶`, `OK` (`Enter`), `Back` (`Esc`/`Backspace`), hardware **Back** keys on **Samsung Tizen** (`10009`) and **LG webOS** (`461`), and instant **`English / Russian`** language switching (synced via `POST /api/state` and `public/i18n-tv.js`).

## 8 Studio Modes

1. **Backdrop** — soft pastel gradients with adjustable blur and bokeh density.
2. **Light Sweep** — diagonal specular highlight sweep for product photography (speed adjustable down to `0` for manual positioning, plus width, angle, and dual-beam `sweepDual`).
3. **Fill Light** — matte softbox light panel with an accurate `2700–6500K` Kelvin formula, pastel tint blending, and split two-tone mode (`fillSplit`).
4. **VFX Key** — matte green, blue, black, white, and `18% Grey` fields with tracking markers (`none`, `3×3`, `5×5`, `corners`, `reels916`), `Gain` control, anti-flicker hint (`50 / 60 Hz`), and **OLED Guard**.
5. **Window & Gobos** *(PRO)* — projected window shadows and daylight shapes (`blinds`, `window`, `arch`, `botanical`, `prism`) with softness, angle, and gentle drift.
6. **Teleprompter** *(PRO)* — TV teleprompter with live phone-to-TV script sync (`/api/teleprompter`), speed and font size controls, and horizontal mirror mode (`mirror`).
7. **Calibrate** — reference test patterns for cameras and displays (`bars` SMPTE, `grayscale`, `grid`, `solidcycle`, `safezones`).
8. **Ambient** — gallery frame / screensaver mode (`clock`, `passepartout`, `minimal`) with built-in sleep timer (`sleepTimerMinutes`).

## Free vs Pro Comparison

| Feature | Free | Atelier Pro |
| --- | --- | --- |
| `Backdrop`, `Light Sweep`, `Fill Light`, `VFX Key`, `Calibrate`, `Ambient` modes | Yes | Yes |
| Built-in presets (`BUILTIN_PRESETS`) | 10 free | All 26 (10 + 16 PRO) |
| Local Wi-Fi media uploads (`/api/upload`) | Up to 1 file | Unlimited |
| Custom user presets | Up to 2 presets | Up to 48 presets |
| Export / import presets (`atelier-presets.json`) | Free limit applies | Yes |
| `Window & Gobos` and `Teleprompter` modes | Preview | Full access |
| `Fill Split` and `Dual Sweep` | — | Yes |

## Multi-Platform Build (`npm run package:all`)

The [scripts/package-platforms.js](scripts/package-platforms.js) script generates ready-to-deploy artifacts in `dist/` along with `dist/BUILD_MANIFEST.json`:

- **Web / PWA** (`dist/web-pwa/`) — offline-capable web app with `manifest.json` and `sw.js`.
- **Samsung Tizen** (`dist/tizen/`) — Smart TV widget with `config.xml`.
- **LG webOS** (`dist/webos/`) — Smart TV app with `appinfo.json`.
- **Android TV / Google TV / Fire TV** (`dist/android-tv-assets/` + native wrapper `platforms/android-tv/`):
  - `AtelierDreamService.kt` — system screensaver (Daydream) for Android TV.
  - `BillingBridge.kt` — **Google Play Billing v7** bridge for subscriptions and one-time Lifetime purchase.
  - `MainActivity.kt` and `AndroidManifest.xml` — fullscreen WebView host with D-pad navigation support.

## Keyboard & TV Remote Controls

- **Arrow keys** — navigate cards, categories, and presets on the home screen; adjust brightness (`↑/↓`) and color temperature (`←/→`) inside an active mode.
- **Enter** — enter a mode / toggle the auto-hiding HUD bar.
- **Esc / Backspace** and hardware **Back** keys on **Samsung Tizen** (`10009`) / **LG webOS** (`461`) — return to the menu (when screen lock is active from the phone remote, double-press unlocks it).
- **`#ambient`** — direct launch into gallery/screensaver mode via URL hash (`http://localhost:3737/#ambient`).

## Project Structure

```
c:\Project\wallpaper\
├── server.js                  # HTTP + SSE + subscriptions + uploads + presets + teleprompter
├── package.json
├── docs/
│   └── PRODUCT_STRATEGY.md    # Product strategy & monetization
├── scripts/
│   └── package-platforms.js   # Packager for Web/PWA, Tizen, webOS, Android TV
├── platforms/
│   ├── tizen/config.xml
│   ├── webos/appinfo.json
│   └── android-tv/            # AndroidManifest.xml, MainActivity.kt, AtelierDreamService.kt, BillingBridge.kt
├── tests/
│   └── verify-all.js          # Automated checks (syntax, domain, QR ISO/IEC 18004, API/security, build)
└── public/
    ├── index.html             # TV Display App
    ├── remote.html            # Mobile Web Remote
    ├── styles.css             # Matte Pastel design system (Light & Dark themes)
    ├── shared.js              # Palettes, modes, 26 presets, Kelvin -> RGB formula
    ├── billing.js             # Plans, platform detection & billing client
    ├── renderer.js            # 60fps Canvas renderer for all 8 modes
    ├── tv.js                  # TV controller, D-pad, HUD, OLED Guard, sequencer
    ├── remote.js              # Web remote logic & live SSE sync
    ├── i18n-tv.js             # Runtime TV & remote localization (English / Russian)
    ├── qr.js                  # Offline SVG QR generator (ISO/IEC 18004)
    ├── manifest.json          # PWA manifest
    ├── sw.js                  # Service Worker
    └── icon.svg               # App icon
```
