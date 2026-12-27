# Шпаргалка заполнения всех полей в 6 сторах — Atelier Studio Pro v2.1.0

Готовый copy-paste справочник: каждое поле, выпадающий список, радиокнопка, чекбокс и заметка для модераторов (Reviewer Notes).
Тексты описаний, заголовков и ключевых слов на 6 языках лежат в [STORE_LISTINGS_RU_EN.md](STORE_LISTINGS_RU_EN.md).

---

## 1. Универсальный блок идентификации

| Поле | Значение |
|---|---|
| **App Name** | `Atelier Studio` |
| **Screensaver Name** | `Atelier Ambient` |
| **Package / Bundle ID** | `com.atelier.studio` |
| **Version Name** | `2.1.0` |
| **Version Code / Build** | `210` |
| **Primary Category** | `Lifestyle` / `Photography` (в зависимости от стора) |
| **Secondary Category** | `Utilities` / `Tools` |
| **Default Language** | `en-US` (дополнительно: `ru-RU`, `es-ES`, `de-DE`, `pt-BR`, `fr-FR`) |
| **Contact / Support Email** | `rudenko.slk@gmail.com` |
| **Website / Marketing URL** | `https://silka96.github.io/atelier-studio-tv/about.html` |
| **Privacy Policy URL** | `https://silka96.github.io/atelier-studio-tv/privacy.html` |
| **Terms of Service URL** | `https://silka96.github.io/atelier-studio-tv/terms.html` |
| **Age Rating (Target)** | `Everyone / 0+ / PEGI 3 / 4+` |
| **Promo Code для ревьюеров** | `ATELIER-PRO-2026` |

---

## 2. Таблица In-App Purchases / Подписок

> **Настройка бесплатного пробного периода:** для `atelier_pro_annual` включите **7-day free trial** (Introductory Offer / Free Trial Base Plan) во всех сторах, где это поддерживается.

| SKU / Product ID | Тип | Рекоменд. цена | Title EN (`<= 55 chars`) | Title RU (`<= 55 chars`) | Benefit Description EN (`<= 200 chars`) | Benefit Description RU (`<= 200 chars`) |
|---|---|---|---|---|---|---|
| `atelier_pro_monthly` | Auto-renewing Subscription | `$2.99 / mo` | `Atelier Pro Monthly` | `Atelier Pro — Месяц` | `Unlock Window & Gobos, Sunset presets, 3x3 VFX tracking markers, 18% grey card, OLED care tools, and mirror TV teleprompter. Cancel anytime.` | `Откройте тени гобо, закатный свет, VFX-маркеры 3×3, 18% серую карту, защиту OLED и зеркальный телесуфлёр. Отмена в любой момент.` |
| `atelier_pro_annual` | Auto-renewing Subscription (**7-day free trial**) | `$19.99 / yr` | `Atelier Pro Annual (7-Day Free Trial)` | `Atelier Pro — Год (7 дней бесплатно)` | `Save over 44% vs monthly. Full access to all studio lighting, gobo shadows, display tests, VFX key, art frame, and teleprompter modes after 7-day trial.` | `Выгода более 44% против помесячной оплаты. Полный доступ ко всем режимам света, гобо, тестов экрана, VFX и телесуфлёра после 7 дней бесплатно.` |
| `atelier_pro_lifetime` | Non-Consumable (One-Time) | `$29.99` | `Atelier Pro Lifetime` | `Atelier Pro — Навсегда` | `Pay once and keep Atelier Pro forever. All current and future ambient lamps, studio presets, screen calibration tools, chroma key, and teleprompter features.` | `Разовая покупка навсегда. Все текущие и будущие режимы студийного света, теней гобо, тестов экрана, хромакея и телесуфлёра без подписок.` |

---

## 3. Google Play Console (Android TV / Google TV)

### Store settings
- **App or game:** `App`
- **Category:** `Photography` (альтернатива: `Lifestyle` или `Tools`)
- **Tags (выбрать до 5):** `Ambient display`, `Photography tools`, `Utilities`, `Smart TV`, `Video & Photo` (если точного тега нет — ближайшие из списка: `Photography`, `Tools`, `Lifestyle`).
- **Store listing contact details:** Email `rudenko.slk@gmail.com`, Website `https://silka96.github.io/atelier-studio-tv/about.html`.

### Data safety
- **Does your app collect or share any of the required user data types?** → **No**
- **Is all of the user data collected by your app encrypted in transit?** → *(не применимо, сбор данных = No)*
- **Do you provide a way for users to request that their data is deleted?** → *(не применимо, аккаунтов и сбора данных нет)*
- **Пояснение (если требуется):**
  > `Atelier Studio collects zero personal data, requires no account login, contains no third-party analytics SDKs, and operates offline on the TV device. Purchases are processed strictly by Google Play Billing.`

### App access
- Выберите: **All or some functionality is restricted** (т.к. часть режимов находится за Pro-пейволлом).
- **Name:** `Atelier Pro Review Access`
- **Username / Email:** *(не требуется — аккаунтов нет)*
- **Password:** *(не требуется)*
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
- **Ответы на все вопросы анкеты (Violence, Sexuality, Language, Controlled Substances, Gambling, User Interaction, Shares Location, Digital Purchases):**
  - Все вопросы о насилии, взрослом контенте, азартных играх, чатах/UGC и геолокации: **No**
  - **Does the app allow users to purchase digital goods?** → **Yes** (подписки и Lifetime-покупка Atelier Pro)
- **Ожидаемый рейтинг:** `Everyone` (ESRB) / `PEGI 3` / `0+` (Россия) / `USK 0`

### Target audience and content
- **Target age group:** отметьте **13–15, 16–17, 18 and over** (`13+ / 16+ / 18+`).
- > **ВАЖНО:** **НЕ отмечайте** возрастные группы младше 13 лет (`5 and under`, `6–8`, `9–12`), чтобы не попасть под дополнительные проверки **Families Policy**, задержки модерации и строгие требования к SDK.
- **Could your store listing unintentionally appeal to children?** → **No**

### Form factors → Android TV
- Перейдите в *Release → Setup → Advanced settings → Form factors → Add form factor → **Android TV***.
- Отметьте **Opt-in to Android TV**.
- **Leanback assets из `releases/store-kit/`:**
  - App Icon (512×512): `icon-512x512.png`
  - Feature Graphic (1024×500): `feature-graphic-1024x500.png`
  - TV Banner (1280×720): `tv-banner-1280x720.png`
  - TV Screenshots (1920×1080, 4 шт.): `screenshot-*.png`

---

## 4. Amazon Appstore (Fire TV)

| Поле | Значение |
|---|---|
| **App Title** | `Atelier Studio: Light & Screen` |
| **App SKU** | `com.atelier.studio` |
| **Category** | `Lifestyle` / Secondary: `Utilities` |
| **Supported Devices** | Отметьте только **Fire TV** (Stick, Cube, Smart TV) |
| **Content Rating** | Все категории: **None** → рейтинг `All Ages / Guidance Suggested: No` |
| **Does this app contain ads?** | **No** |
| **Export Compliance** | **No** — приложение не использует нестандартное шифрование (`No non-standard encryption; relies only on OS HTTPS/TLS`) |
| **Privacy Policy URL** | `https://silka96.github.io/atelier-studio-tv/privacy.html` |
| **Support Email** | `rudenko.slk@gmail.com` |
| **In-App Purchasing** | Включено; SKU: `atelier_pro_monthly`, `atelier_pro_annual` (7-day trial), `atelier_pro_lifetime` |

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

| Поле | Значение |
|---|---|
| **App Name** | `Atelier Studio` |
| **Package ID / Tizen ID** | `com.atelier.studio` |
| **Version** | `2.1.0` |
| **Category** | `Lifestyle` (альтернатива: `Information` / `Education`) |
| **Age Limit** | `0+ / All Ages` |
| **Target Resolution** | `1920x1080` (16:9 FHD / 4K scale) |
| **TV Remote Key Declaration** | `Arrow Left, Arrow Right, Arrow Up, Arrow Down, Enter (OK), Return (10009)` — `hwkey-event="enable"` в `config.xml` |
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

| Поле | Значение |
|---|---|
| **App Title** | `Atelier Studio` |
| **App ID** | `com.atelier.studio` |
| **Version** | `2.1.0` |
| **Resolution** | `1920x1080` |
| **Category** | `Life` / `Lifestyle` |
| **Age Rating** | `All Ages / 0+` |
| **Magic Remote Pointer** | Поддерживается как опция; основное управление — стрелки пульта + OK + Back |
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

| Поле | Значение |
|---|---|
| **Channel Name** | `Atelier Studio` |
| **Screensaver Name** | `Atelier Ambient` |
| **Version** | `2.1.0` |
| **Channel Store Category** | `Utilities` или `Lifestyle` (Secondary: `Themes` / `Screensavers`) |
| **Screensaver Declaration** | **Yes** — канал включает нативный BrightScript/SceneGraph скринсейвер (`Atelier Ambient`) |
| **Monetization** | **In-Channel Purchases (Roku Pay)** |
| **Roku Pay Product IDs** | `atelier_pro_monthly`, `atelier_pro_annual` (7-day free trial), `atelier_pro_lifetime` |
| **Parental Rating** | `All Ages` |
| **Contains Ads?** | **No** |
| **Package** | `releases/atelier-roku-channel-v2.1.0.zip` (`manifest` в корне архива) |
| **Art Assets** | `roku-poster-hd-540x405.png`, `roku-poster-fhd-1080x720.png`, `roku-splash-fhd-1920x1080.png`, 4 скриншота `1920×1080` |

**Static Analysis & Certification Notes:**
```
Native SceneGraph / BrightScript channel and screensaver package.
All D-pad navigation (Left, Right, Up, Down, OK, Back) operates smoothly within 10-foot safe zones.
No login required. No third-party ads or trackers.
Before submission: run Roku Static Analysis in Dashboard and test sideloaded ZIP with Developer Mode.
To verify Roku Pay SKUs during review, use a Roku test user account (promo reference: ATELIER-PRO-2026).
```

---

## 8. Apple App Store Connect (tvOS)

| Поле | Значение |
|---|---|
| **App Name (`<= 30 chars`)** | `Atelier Studio: Light & Screen` |
| **Subtitle (`<= 30 chars`)** | `Softbox, TV Test, Teleprompter` |
| **Bundle ID** | `com.atelier.studio` |
| **Version / Build** | `2.1.0` / `210` |
| **Primary Category** | `Photo & Video` (альтернатива: `Lifestyle`) |
| **Secondary Category** | `Utilities` |
| **Age Rating** | `4+` (все ответы `None` / `No`) |
| **Copyright** | `© 2026 Atelier Studio` |
| **Support URL** | `https://silka96.github.io/atelier-studio-tv/about.html` |
| **Privacy Policy URL** | `https://silka96.github.io/atelier-studio-tv/privacy.html` |
| **App Privacy** | **Data Not Collected** (отметьте *No, we do not collect data from this app*) |
| **In-App Purchases** | `atelier_pro_monthly`, `atelier_pro_annual` (**7-day free trial** Introductory Offer), `atelier_pro_lifetime` |
| **Keyword Field** | Скопировать из [STORE_LISTINGS_RU_EN.md](STORE_LISTINGS_RU_EN.md) (`<= 100 chars`, без пробелов после запятых) |

**App Review Notes:**
```
Thank you for reviewing Atelier Studio Pro v2.1.0 for tvOS.
• No account login or registration is required.
• Core modes (Studio Fill Light, Backdrop, Light Sweep, Ambient Clock, Dead Pixel & SMPTE Screen Test, Chroma Key, Teleprompter) work offline immediately upon launch.
• Siri Remote navigation: Swipe/Click Left & Right switches modes; Up & Down cycles presets; Click/Select toggles the minimal bottom dock; Menu/Back dismisses overlays cleanly.
• PRO features (Window & Gobos, extended presets) can be unlocked via StoreKit Sandbox using atelier_pro_monthly, atelier_pro_annual (7-day free trial), or atelier_pro_lifetime, or tested with promo code ATELIER-PRO-2026 where supported.
• Zero third-party ads and zero user data collection.
Contact: rudenko.slk@gmail.com
```
