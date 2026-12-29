# Complete Store Form-Fill Sheet — Atelier Studio Pro v2.1.0

Ready-to-paste reference covering every field, dropdown, radio button, checkbox, and Reviewer Note across Smart TV storefronts.
Localized titles, descriptions, and keywords for all 6 locales are in [STORE_LISTINGS_RU_EN.md](STORE_LISTINGS_RU_EN.md).

---

## 1. Universal Identification Block

| Field | Value |
|---|---|
| **App Name** | `Atelier Studio` |
| **Screensaver Name** | `Atelier Ambient` |
| **Package / Bundle ID** | `com.atelier.studio` |
| **Version Name** | `2.1.0` |
| **Version Code / Build** | `210` |
| **Primary Category** | `Lifestyle` / `Photography` (per storefront) |
| **Secondary Category** | `Utilities` / `Tools` |
| **Default Language** | `en-US` (additional: `es-ES`, `de-DE`, `pt-BR`, `fr-FR`, `ru-RU`) |
| **Contact / Support Email** | `rudenko.slk@gmail.com` |
| **Website / Marketing URL** | `https://silka96.github.io/atelier-studio-tv/about.html` |
| **Privacy Policy URL** | `https://silka96.github.io/atelier-studio-tv/privacy.html` |
| **Terms of Service URL** | `https://silka96.github.io/atelier-studio-tv/terms.html` |
| **Age Rating (Target)** | `Everyone / 0+ / PEGI 3 / 4+` |
| **Reviewer Promo Code** | `ATELIER-PRO-2026` |

---

## 2. In-App Purchases & Subscriptions Table

> **Free trial setup:** enable a **7-day free trial** (Introductory Offer / Free Trial Base Plan) for `atelier_pro_annual` on every storefront that supports it.

| SKU / Product ID | Type | Suggested Price | Title (`<= 55 chars`) | Benefit Description (`<= 200 chars`) |
|---|---|---|---|---|
| `atelier_pro_monthly` | Auto-renewing Subscription | `$2.99 / mo` | `Atelier Pro Monthly` | `Unlock Window & Gobos, Sunset presets, 3x3 VFX tracking markers, 18% grey card, OLED care tools, and mirror TV teleprompter. Cancel anytime.` |
| `atelier_pro_annual` | Auto-renewing Subscription (**7-day free trial**) | `$19.99 / yr` | `Atelier Pro Annual (7-Day Free Trial)` | `Save over 44% vs monthly. Full access to all studio lighting, gobo shadows, display tests, VFX key, art frame, and teleprompter modes after 7-day trial.` |
| `atelier_pro_lifetime` | Non-Consumable (One-Time) | `$29.99` | `Atelier Pro Lifetime` | `Pay once and keep Atelier Pro forever. All current and future ambient lamps, studio presets, screen calibration tools, chroma key, and teleprompter features.` |

---

## 3. Google Play Console (Android TV / Google TV)

### Store settings
- **App or game:** `App`
- **Category:** `Photography` (alternative: `Lifestyle` or `Tools`)
- **Tags (choose up to 5):** `Ambient display`, `Photography tools`, `Utilities`, `Smart TV`, `Video & Photo` (if exact labels are unavailable, pick the closest matches: `Photography`, `Tools`, `Lifestyle`).
- **Store listing contact details:** Email `rudenko.slk@gmail.com`, Website `https://silka96.github.io/atelier-studio-tv/about.html`.

### Data safety
- **Does your app collect or share any of the required user data types?** → **No**
- **Is all of the user data collected by your app encrypted in transit?** → *(N/A, data collection = No)*
- **Do you provide a way for users to request that their data is deleted?** → *(N/A, no accounts or data collection)*
- **Explanation (if prompted):**
  > `Atelier Studio collects zero personal data, requires no account login, contains no third-party analytics SDKs, and operates offline on the TV device. Purchases are processed strictly by Google Play Billing.`

### App access
- Select: **All or some functionality is restricted** (since extended modes sit behind the Pro paywall).
- **Name:** `Atelier Pro Review Access`
- **Username / Email:** *(not required — no accounts)*
- **Password:** *(not required)*
- **Any other instructions (Reviewer Note):**
  ```
  No login or account is required to use Atelier Studio.
  All core modes (Backdrop, Light Sweep, Fill Light, Dead Pixel / SMPTE Screen Test, Ambient Clock, Chroma Key, Teleprompter) are accessible directly from the TV D-pad (Left/Right switch modes, Up/Down change presets, OK opens the dock, Back closes overlays).
  To test PRO features (Window & Gobos and extended presets):
  1. Open any PRO item or the Pro paywall from the bottom dock.
  2. Complete purchase using Google Play Billing License Tester / Sandbox (no real charge), OR enter promo code ATELIER-PRO-2026 in the built-in promo dialog if available in the build.
  ```

### Ads
- **Does your app contain ads?** → **No, my app does not contain ads**

### Content rating (IARC)
- **Email address:** `rudenko.slk@gmail.com`
- **Category:** `Utility, Productivity, Communication, or Other`
- **Questionnaire answers (Violence, Sexuality, Language, Controlled Substances, Gambling, User Interaction, Shares Location, Digital Purchases):**
  - All violence, adult content, gambling, chat/UGC, and location questions: **No**
  - **Does the app allow users to purchase digital goods?** → **Yes** (Atelier Pro subscriptions and Lifetime unlock)
- **Expected rating:** `Everyone` (ESRB) / `PEGI 3` / `0+` / `USK 0`

### Target audience and content
- **Target age group:** select **13–15, 16–17, 18 and over** (`13+ / 16+ / 18+`).
- > **IMPORTANT:** Do **NOT** select age groups under 13 (`5 and under`, `6–8`, `9–12`) to avoid extra **Families Policy** reviews, moderation delays, and strict SDK restrictions.
- **Could your store listing unintentionally appeal to children?** → **No**

### Form factors → Android TV
- Go to *Release → Setup → Advanced settings → Form factors → Add form factor → **Android TV***.
- Enable **Opt-in to Android TV**.
- **Leanback assets from `releases/store-kit/`:**
  - App Icon (512×512): `icon-512x512.png`
  - Feature Graphic (1024×500): `feature-graphic-1024x500.png`
  - TV Banner (1280×720): `tv-banner-1280x720.png`
  - TV Screenshots (1920×1080, 4 files): `screenshot-*.png`

---

## 4. Amazon Appstore (Fire TV)

| Field | Value |
|---|---|
| **App Title** | `Atelier Studio: Light & Screen` |
| **App SKU** | `com.atelier.studio` |
| **Category** | `Lifestyle` / Secondary: `Utilities` |
| **Supported Devices** | Select **Fire TV** only (Stick, Cube, Smart TV) |
| **Content Rating** | All categories: **None** → rating `All Ages / Guidance Suggested: No` |
| **Does this app contain ads?** | **No** |
| **Export Compliance** | **No** — no custom encryption (`No non-standard encryption; relies only on OS HTTPS/TLS`) |
| **Privacy Policy URL** | `https://silka96.github.io/atelier-studio-tv/privacy.html` |
| **Support Email** | `rudenko.slk@gmail.com` |
| **In-App Purchasing** | Enabled; SKUs: `atelier_pro_monthly`, `atelier_pro_annual` (7-day trial), `atelier_pro_lifetime` |

**Testing Instructions (Reviewer Note):**
```
Fire TV D-pad navigation:
- Left/Right: switch modes (Studio Fill Light, Sunset & Window Gobo, Backdrop, Clock & Art Frame, Screen Test/SMPTE/OLED, Chroma Key & VFX, Teleprompter).
- Up/Down: cycle presets within the active mode.
- Select/OK: show/hide minimal control dock.
- Back: dismiss open overlay cleanly (does not unexpectedly exit app when overlay is open).
No login required. To verify PRO features, use Amazon App Tester / Sandbox IAP or promo code ATELIER-PRO-2026.
```

---

## 5. Samsung Seller Office (Tizen Smart TV)

| Field | Value |
|---|---|
| **App Name** | `Atelier Studio` |
| **Package ID / Tizen ID** | `com.atelier.studio` |
| **Version** | `2.1.0` |
| **Category** | `Lifestyle` (alternative: `Information` / `Education`) |
| **Age Limit** | `0+ / All Ages` |
| **Target Resolution** | `1920x1080` (16:9 FHD / 4K scale) |
| **TV Remote Key Declaration** | `Arrow Left, Arrow Right, Arrow Up, Arrow Down, Enter (OK), Return (10009)` — `hwkey-event="enable"` in `config.xml` |
| **Mouse / Pointer Required?** | **No** (100% D-pad friendly) |
| **Privacy Policy URL** | `https://silka96.github.io/atelier-studio-tv/privacy.html` |
| **Support Email** | `rudenko.slk@gmail.com` |

**Pre-Test / QA Note:**
```
Full TV remote navigation verified:
- Arrow Left / Right: switch modes.
- Arrow Up / Down: switch presets.
- Enter: toggle bottom control dock.
- Return (keyCode 10009): closes active overlay/modal first; exits cleanly when pressed on root screen.
No external login, no network dependency for core modes, no advertisements.
Signed widget package: AtelierStudio-2.1.0.wgt. Promo code for PRO QA: ATELIER-PRO-2026.
```

---

## 6. LG Seller Lounge (webOS Smart TV)

| Field | Value |
|---|---|
| **App Title** | `Atelier Studio` |
| **App ID** | `com.atelier.studio` |
| **Version** | `2.1.0` |
| **Resolution** | `1920x1080` |
| **Category** | `Life` / `Lifestyle` |
| **Age Rating** | `All Ages / 0+` |
| **Magic Remote Pointer** | Supported optionally; primary control is D-pad arrows + OK + Back |
| **Icons** | `webos-icon-80x80.png`, `webos-large-icon-130x130.png`, background `tv-banner-1280x720.png` |
| **Package** | `releases/com.atelier.studio_2.1.0_all.ipk` |

**UX / QA Back-Button Note:**
```
Back button handling uses webOS keyCode 461 with disableBackHistoryAPI: true in appinfo.json.
Pressing Back closes any open dock/modal/paywall overlay first, and returns to the webOS Home launcher when pressed on the main fullscreen surface.
D-pad: Left/Right switches modes, Up/Down cycles presets, OK toggles minimal control dock.
No login required. No ads. Zero personal data collected. Promo code for PRO review: ATELIER-PRO-2026.
```

---

## 7. Roku Developer Dashboard

| Field | Value |
|---|---|
| **Channel Name** | `Atelier Studio` |
| **Screensaver Name** | `Atelier Ambient` |
| **Version** | `2.1.0` |
| **Channel Store Category** | `Utilities` or `Lifestyle` (Secondary: `Themes` / `Screensavers`) |
| **Screensaver Declaration** | **Yes** — channel includes a native BrightScript/SceneGraph screensaver (`Atelier Ambient`) |
| **Monetization** | **In-Channel Purchases (Roku Pay)** |
| **Roku Pay Product IDs** | `atelier_pro_monthly`, `atelier_pro_annual` (7-day free trial), `atelier_pro_lifetime` |
| **Parental Rating** | `All Ages` |
| **Contains Ads?** | **No** |
| **Package** | `releases/atelier-roku-channel-v2.1.0.zip` (`manifest` at archive root) |
| **Art Assets** | `roku-poster-hd-540x405.png`, `roku-poster-fhd-1080x720.png`, `roku-splash-fhd-1920x1080.png`, 4 screenshots `1920×1080` |

**Static Analysis & Certification Notes:**
```
Native SceneGraph / BrightScript channel and screensaver package.
All D-pad navigation (Left, Right, Up, Down, OK, Back) operates smoothly within 10-foot safe zones.
No login required. No third-party ads or trackers.
Before submission: run Roku Static Analysis in Dashboard and test sideloaded ZIP with Developer Mode.
To verify Roku Pay SKUs during review, use a Roku test user account (promo reference: ATELIER-PRO-2026).
```

---

## 8. Additional Storefront Compatibility Notes (Future Reference)

If expanding to additional TV storefronts later, keep these core invariants consistent:
- **App Name (`<= 30 chars`):** `Atelier Studio: Light & Screen`
- **Subtitle (`<= 30 chars`):** `Softbox, TV Test, Teleprompter`
- **Bundle / App ID:** `com.atelier.studio`
- **Age Rating:** `4+ / Everyone / 0+`
- **Copyright:** `© 2026 Atelier Studio`
- **Support URL:** `https://silka96.github.io/atelier-studio-tv/about.html`
- **Privacy Policy URL:** `https://silka96.github.io/atelier-studio-tv/privacy.html`
- **App Privacy:** Data Not Collected (zero analytics, zero ads, zero account login)
- **Contact:** `rudenko.slk@gmail.com`
