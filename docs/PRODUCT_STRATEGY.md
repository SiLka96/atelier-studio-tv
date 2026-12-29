# Atelier Studio Pro — Product Strategy

**Atelier Studio Pro** is a multi-platform studio display app for Smart TVs (Android TV / Google TV, Amazon Fire TV, Samsung Tizen, LG webOS, Roku) and Web/PWA that transforms any existing 4K/OLED television into a controllable softbox fill light panel, studio backdrop, chroma key, window shadow (gobo) projector, teleprompter, calibration utility, and minimalist ambient clock — instantly controllable from your phone over local Wi-Fi via QR code, with no account registration and no cloud dependency.

The visual identity is built around calm, matte-pastel minimalism (`#EAE7E1` Light Alabaster and `#1C1B19` Warm Charcoal), frosted glass surfaces, zero neon, zero advertisements, and zero third-party trademarks.

---

## 1. Product Positioning

### Why Atelier Studio Pro Beats Conventional Alternatives

| Alternative | Limitations | Atelier Studio Pro Advantage |
| :--- | :--- | :--- |
| **USB drive with static images** | Static assets only; no color temperature control (`2700–6500K`), brightness, anti-flicker tuning, or animated reflections; requires walking to the TV for every change | Live parametric scenes, accurate Kelvin tuning, smooth Light Sweeps, instant phone adjustments without switching inputs |
| **HDMI cable from a laptop** | Occupies a port and desk space, introduces fan noise, risks static UI burn-in, awkward on shoots | Standalone Smart TV app with zero-cloud architecture, OLED Guard, QR phone remote, and saved presets |
| **Free "solid color" TV apps** | Aggressive ads, harsh neon hues, no calibration tools, watermarks, broken D-pad navigation | Clean studio instrument with zero ads and zero watermarks, full D-pad navigation, 26 curated presets, and pro modes |
| **Hardware lights & backdrops ($100–300+)** | Bulky, require stands and outlets, cannot render animated sweeps or window shadows | Reuses your existing 4K screen for $0 in extra hardware; saves space while providing a large, soft diffused surface |

**Value Proposition:**
> "Turn any Smart TV into a quiet designer studio in 10 seconds — soft `2700–6500K` fill light, product photography sweeps, chroma key, window shadows, and a teleprompter controlled right from your phone."

---

## 2. Market Sizing & Target Segments

### Core Audience Segments

1. **Marketplace sellers & micro e-commerce** (highest willingness to pay and repeat usage): product photography for cosmetics, jewelry, ceramics, and electronics. Key features: `Light Sweep`, `Fill Light`, calibrated white / `18% Grey`, and repeatable catalog presets.
2. **Creators, streamers & short-form video producers**: soft key/fill lighting, aesthetic pastel backdrops (`Backdrop`), mirrored teleprompter (`Teleprompter`), and anti-flicker hints (`50/60 Hz`).
3. **Product photographers & videographers**: portable on-location studio surface on a client's TV, chroma key with tracking markers (`VFX Key`), SMPTE calibration bars, and safe-zone grids (`Calibrate`).
4. **Remote workers & home offices**: calm, minimalist video call backdrop replacing room clutter, plus an ambient clock and focus timer (`Ambient`).
5. **Small content studios & coworking spaces**: instant scene switching between clients via QR code, custom gallery media with passe-partout matte borders, and preset export/import.

### Monetization Priority by Segment

| Segment | Primary Pro Value | Willingness to Pay | Target Plan |
| :--- | :--- | :--- | :--- |
| Marketplace sellers | Dual Sweep, unlimited presets, 18% grey | High | Annual / Lifetime |
| Videographers / photographers | Gobos, Chroma markers, SMPTE/grid, export | High | Lifetime |
| Creators & streamers | Teleprompter, Split Fill, Sequencer | Medium–High | Annual |
| Remote workers | Ambient Focus Timer, pastel presets | Medium | Monthly / Annual |
| Studios | Unlimited media frames, all 26 presets | Very High | Lifetime |

---

## 3. Competitive Comparison

| Criterion | Atelier Studio Pro | Single-Platform Studio Apps | Ad-Supported Color Screens | Mobile Chroma Key Apps | Hardware LED Panel ($100–300) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Platforms** | Android TV, Fire TV, Tizen, webOS, Roku, Web/PWA | Single TV OS only | Android TV only | iOS / Android (small screen) | Physical hardware |
| **Phone Remote (QR Wi-Fi)** | Yes, zero cloud & no account | Limited | No | On-phone only | Sometimes Bluetooth remote |
| **Ads & Watermarks** | 0 ads, 0 watermarks | None | Banner / interstitial ads | Watermark on Free tier | None |
| **Color Temperature (Kelvin)** | `2700–6500K` + Split Fill | Basic | RGB sliders only | No | `2700–6500K` |
| **Light Sweep (product reflections)** | Yes, single & dual beam | No | No | No | No |
| **Window & Gobos (shadows)** | Yes, Pro mode + live demo | No | No | No | Requires modifiers ($40+) |
| **Mirrored Teleprompter** | Yes, Pro mode | No | No | Yes, but 6" display | No |
| **Calibration (SMPTE, grids, 18% grey)** | Yes | No | No | No | No |
| **OLED Guard** | Yes | No | No | No | Not applicable |
| **Pricing** | Free / $2.99 mo / $19.99 yr / $29.99 lifetime | ~$9.99–19.99 | Free w/ ads | $4.99–9.99/mo | $100–300 upfront |

---

## 4. Free → Pro Funnel

### Fair Freemium Principle
The free tier remains genuinely useful for everyday shoots **forever, with zero ads and zero watermarks**. This builds trust, drives strong store ratings, and fuels word-of-mouth referrals among creators.

### Free vs Pro Feature Matrix

| Feature / Limit | Free (Forever) | Pro |
| :--- | :--- | :--- |
| Ads & watermarks | None | None |
| Core modes: `Backdrop`, `Light Sweep`, `Fill Light`, `VFX Key`, `Calibrate`, `Ambient` | Full access | Full access |
| Built-in presets (`BUILTIN_PRESETS`) | **10 free** | **All 26** (10 free + 16 Pro) |
| Custom media uploads (`maxMedia`) | 1 file | Unlimited |
| Custom user presets (`maxUserPresets`) | 2 presets | Up to 48 presets |
| `Window & Gobos` (sunlight & shadow patterns) | Preview demo (`gobos_window_demo`) | Full access |
| `Teleprompter` (sync & horizontal mirror) | Preview (`teleprompter_preview`) | Full access |
| `Split Fill`, `Dual Light Sweep`, `Sequencer` | Locked (soft upsell) | Full access |
| Passe-partout matte (`media_matte`) & preset export (`presets_export`) | Locked | Full access |

### 15-Second Live Demo, 7-Day Trial & Channel Separation (`store` vs `direct-lan`)
1. **Soft intent-based trigger**: when a user selects a Pro preset, `Window & Gobos`, or `Teleprompter`, a calm preview dialog explains its concrete studio value.
2. **15-second live demo**: before the paywall, any Pro mode can be launched for 15 seconds at full quality directly on the TV so users can judge the lighting on their real subject. Afterward, the scene smoothly restores the previous Free state.
3. **7-Day Free Trial ($0 for 7 days, then $19.99/yr)**: removes hesitation on TV remote checkout so creators can test Pro during a real shoot.
4. **Channel separation (`store` vs `direct-lan`)**:
   - **Store builds (`isStoreChannel() === true`)**: `tizen`, `webos`, `roku`, `fire-tv`, `android-tv`, or when `window.AtelierNativeBilling` is present — purchases and `restorePurchases()` flow strictly through native platform billing (`atelier_studio_pro_monthly`, `atelier_studio_pro_yearly`, `atelier_studio_pro_lifetime`). External payment QR codes and third-party license input fields are hidden for full store policy compliance.
   - **Direct-LAN / Web build (`isStoreChannel() === false`)**: local Wi-Fi QR phone remote with optional license-key activation.
5. **Atelier ecosystem cross-promotion**: post-purchase and `About` surfaces softly highlight complementary studio/venue bundles — **Atelier Venue Pack (Signage + Score)** for cafés, salons, and venues, and **Studio Pro + Signage** for content studios and coworking spaces.
6. **Zero intrusive pressure**: no pop-ups during active shoots and no interruptions of a running scene.

---

## 5. Regional Pricing

US baseline pricing:
- **Monthly:** `$2.99 / mo`
- **Annual:** `$19.99 / yr` (`$1.67 / mo`, **44% savings** vs monthly)
- **Lifetime:** `$29.99` (one-time payment)

| Region | Monthly | Annual (−44%) | Lifetime | PPP / Currency Note |
| :--- | :--- | :--- | :--- | :--- |
| **US** | $2.99 | $19.99 | $29.99 | Baseline pricing |
| **EU** | €2.99 | €19.99 | €29.99 | VAT included |
| **UK** | £2.49 | £16.99 | £24.99 | Psychological price points |
| **CIS** | ~$1.49 | ~$9.99 | ~$14.99 | PPP-adjusted (~50% of US) |
| **LatAm** | ~$1.79 | ~$11.99 | ~$17.99 | Local Google Play tiers (~60% of US) |
| **Asia / India** | ~$0.99 | ~$6.99 | ~$10.99 | High elasticity (~33–37% of US) |

---

## 6. Unit Economics & LTV

### Key Assumptions
- **Store fee:** **15%** (Google Play / Amazon Appstore small-business programs; blended net proceeds ≈ 85% of gross).
- **Infrastructure & CDN:** near **$0.00 / user**, because all scenes render procedurally on the TV (Canvas/CSS) and the remote operates over local Wi-Fi with zero cloud video streaming.
- **Target Pro mix:** 25% Monthly, 50% Annual, 25% Lifetime.
- **Blended Year-1 net ARPU per paying user:**
  - Monthly (5-month average retention): `$2.99 × 5 × 0.85 = $12.71`
  - Annual: `$19.99 × 0.85 = $16.99`
  - Lifetime: `$29.99 × 0.85 = $25.49`
  - **Weighted Year-1 payer LTV:** `0.25×12.71 + 0.50×16.99 + 0.25×25.49 ≈ $18.05` (with Year-2 Annual renewals, LTV expands to ~$23–25).

### Revenue Scenarios (Net, after 15% store fee)

| Metric | 1,000 MAU (Launch) | 10,000 MAU (Growth) | 50,000 MAU (Scale) |
| :--- | :--- | :--- | :--- |
| Free → Pro conversion | 2.0% | 3.5% | 5.0% |
| Paying users | 20 | 350 | 2,500 |
| **Net Revenue (Year 1 / blended LTV $18.05)** | **$361** | **$6,318** | **$45,125** |
| **Gross margin (infra ≈ $0)** | >95% | >95% | >95% |

*Even the conservative 2% scenario at 1K MAU covers hosting and certificates; reaching 3.5–5% conversion at 10K–50K MAU builds a durable, high-margin product.*

---

## 7. Platform ASO Strategy

Each storefront tailors its subtitle, D-pad-focused screenshots, and keyword pool (with zero third-party brand names).

| Platform | Positioning Focus | Primary Keywords (EN) |
| :--- | :--- | :--- |
| **Google Play TV (Android TV)** | All-in-one TV studio + QR phone remote | `studio light tv`, `chroma key tv`, `softbox screen`, `fill light 2700k 6500k`, `product photography sweep`, `teleprompter tv`, `smpte calibration`, `ambient clock` |
| **Amazon Fire TV** | Easy home lighting & backdrop for creators and sellers | `photo studio background`, `green screen tv`, `video call backdrop`, `warm light panel`, `window shadow gobo`, `desk lamp tv`, `focus timer` |
| **Samsung Tizen** | Ambient interior light & 4K/OLED display calibration | `ambient mode light`, `art gallery clock`, `monitor calibration`, `soft studio backdrop`, `light sweep reflection`, `gobo shadows`, `smpte test pattern` |
| **LG webOS** | OLED-safe lighting (OLED Guard) & VFX tools | `oled safe studio`, `chroma key screen`, `18 grey reference`, `color temperature panel`, `video background tv`, `quiet ambient clock`, `safe zone grid` |
| **Roku** | Instant remote launch for photos, calls & calm interiors | `soft light screen`, `photo backdrop tv`, `green screen studio`, `warm ambient light`, `clock screensaver`, `fill light panel`, `studio sweep` |

---

## 8. Store Policy Safety Checklist

- [x] **Zero third-party brands or trademarks:** names, descriptions, presets, and UI omit third-party TV, software, and lighting brand names.
- [x] **Protection against Repetitive Content policies:** a single multi-mode studio app (8 modes + QR remote), not separate single-color utility clones.
- [x] **Zero interstitial ads on TV:** zero ad load (0 interstitial, 0 banner, 0 rewarded video), critical for Google Play TV / Roku certification.
- [x] **OLED Guard notice:** built-in pixel micro-shift and guidance for long static bright scenes in `Calibrate`, `Fill Light`, and `Ambient`.
- [x] **Transparent subscription terms:** paywall clearly displays price, billing period, annual savings (−44%), 7-day trial terms (`Then $19.99/yr or cancel anytime`), and cancellation via store settings.
- [x] **Native platform billing (`store` vs `direct-lan`):** store builds (`isStoreChannel() === true`) process purchases and `restorePurchases()` exclusively through official platform billing; external QR/license inputs are hidden in store channels and reserved for `direct-lan`/web builds.
- [x] **Local-first privacy (Zero-Cloud):** user media and teleprompter scripts stay on the local home network with zero unnecessary personal data collection.
