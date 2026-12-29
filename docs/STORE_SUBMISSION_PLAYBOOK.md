# Atelier Studio Pro v2.1.0 — Store Submission Playbook

Step-by-step upload checklists for all 5 supported Smart TV storefronts.
Items marked **👤 Owner** require your direct action (2FA, registration fees, KYC, tax forms, certificate signing).

Before submitting, make sure both scripts have been run cleanly:
```powershell
python scripts/generate-store-assets.py
python scripts/build-all-releases.py
```
All ready-to-upload packages, store art, and checksums are located in `releases/` (`releases/SHA256SUMS.txt`).

Canonical URLs for all stores:
- **Privacy Policy:** `https://silka96.github.io/atelier-studio-tv/privacy.html`
- **Terms of Service:** `https://silka96.github.io/atelier-studio-tv/terms.html`
- **Support Email:** `rudenko.slk@gmail.com`
- **Store Listings & ASO (6 languages):** [STORE_LISTINGS_RU_EN.md](STORE_LISTINGS_RU_EN.md)
- **Complete Store Form-Fill Sheet & Reviewer Notes:** [STORE_FIELDS_COMPLETE.md](STORE_FIELDS_COMPLETE.md)
- **SMM & Community Launch Playbook:** [SMM_GROWTH_PLAYBOOK.md](SMM_GROWTH_PLAYBOOK.md)

---

## 1. Google Play Console (Android TV)

- **👤 Owner:** Register developer account ($25 one-time fee), complete **KYC** identity verification, and enable **2FA**.
- **👤 Owner:** New personal Google Play accounts require closed testing: **at least 12 testers × 14 consecutive days** before production rollout unlocks.
- **👤 Owner:** Sign the AAB/APK with your release keystore (if Play App Signing is not already configured).
- Submission steps:
  1. Create app `Atelier Studio` (ID `com.atelier.studio`).
  2. Enable the **TV** (Android TV) form factor under *Advanced settings → Form factors*.
  3. Upload icon `releases/store-kit/icon-512x512.png`, Feature Graphic `feature-graphic-1024x500.png`, TV Banner `tv-banner-1280x720.png`, and 4 screenshots `screenshot-*.png` (`1920×1080`).
  4. Paste localized descriptions from `STORE_LISTINGS_RU_EN.md` (`en-US` first, plus additional locales).
  5. Set Privacy Policy URL, complete Data Safety (data collected: None), and submit Content Rating (`0+ / Everyone`).
  6. Create In-App products & subscriptions: `atelier_pro_monthly`, `atelier_pro_annual`, `atelier_pro_lifetime`.
  7. Upload the signed `.aab` to the closed testing track, then promote to production.

---

## 2. Amazon Appstore (Fire TV)

- **👤 Owner:** Register on [Amazon Developer Portal](https://developer.amazon.com/), enable **2FA**, complete the **Tax Identity Interview** (W-8BEN/W-9), and configure payout details.
- Submission steps:
  1. Add a new Android / Fire TV app (`com.atelier.studio`).
  2. Upload the signed Fire TV-compatible APK/AAB.
  3. Attach `icon-512x512.png`, `tv-banner-1280x720.png`, and 4 screenshots (`1920×1080`).
  4. Enter descriptions, keywords, Privacy Policy URL, and content rating.
  5. Configure Amazon IAP with matching SKUs: `atelier_pro_monthly`, `atelier_pro_annual`, `atelier_pro_lifetime`.
  6. Run App Testing Service (automated D-pad navigation & Back-button check) and submit for review.

---

## 3. Samsung Seller Office (Tizen Smart TV)

- **👤 Owner:** Register on [Samsung Seller Office](https://seller.samsungapps.com/), enable **2FA**, complete tax forms, and apply for partner status (if required for paid IAP).
- **👤 Owner:** Generate an **Author & Distributor Certificate** in **Tizen Studio → Certificate Manager** (Samsung Distributor Certificates bind to your account and, for local testing, your TV's DUID).
- Signing & upload:
  1. Sign the widget locally:
     ```powershell
     .\platforms\tizen\sign-tizen.ps1 -ProfileName <YourProfile>
     ```
  2. Confirm `config.xml` has version `2.1.0`, `hwkey-event="enable"`, and `icon.png` (pre-configured).
  3. Upload the signed `AtelierStudio-2.1.0.wgt`, `icon-512x512.png`, and 4 screenshots (`1920×1080`).
  4. Fill in descriptions, Privacy Policy URL, and QA test instructions (D-pad arrows + Back key `10009`).
  5. Submit for **Seller QA / Pre-Test**.

---

## 4. LG Seller Lounge (webOS Smart TV)

- **👤 Owner:** Register on [LG Seller Lounge](https://seller.lgappstv.com/), enable **2FA**, and verify developer/company identity and tax information.
- Submission steps:
  1. Verify `releases/com.atelier.studio_2.1.0_all.ipk` (standard Unix `ar` package containing `debian-binary`, `control.tar.gz`, `data.tar.gz`).
  2. Set App ID `com.atelier.studio`, Version `2.1.0`, Resolution `1920x1080`.
  3. Upload `.ipk`, icons `webos-icon-80x80.png` and `webos-large-icon-130x130.png`, background `tv-banner-1280x720.png`, and 4 screenshots (`1920×1080`).
  4. Add Privacy Policy URL and complete the UX/QA questionnaire (Back-key handling via `disableBackHistoryAPI: true` is pre-configured).
  5. Submit for **LG QA** certification.

---

## 5. Roku Developer Dashboard

- **👤 Owner:** Register on [Roku Developer Dashboard](https://developer.roku.com/), enable **2FA**, accept developer agreements, and complete tax forms (for Roku Pay monetization).
- Submission steps:
  1. Create a new **Public Channel** (`Atelier Studio`, version `2.1.0`).
  2. Upload `releases/atelier-roku-channel-v2.1.0.zip` — `manifest` is strictly at the archive root.
  3. Upload posters `roku-poster-hd-540x405.png`, `roku-poster-fhd-1080x720.png`, splash `roku-splash-fhd-1920x1080.png`, and 4 screenshots (`1920×1080`).
  4. Add In-Channel Products for Roku Pay: `atelier_pro_monthly`, `atelier_pro_annual`, `atelier_pro_lifetime`.
  5. Run **Static Analysis** in the Dashboard (SceneGraph/BrightScript validation), then submit for certification.
  6. For local verification, enable Developer Mode on a Roku device and sideload the same ZIP.
