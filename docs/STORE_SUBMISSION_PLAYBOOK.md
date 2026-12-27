# Плейбук публикации Atelier Studio Pro v2.1.0 в сторах

Пошаговые чек-листы загрузки для всех 6 платформ Smart TV.
Шаги, помеченные как **👤 Владелец**, требуют вашего личного участия (2FA, оплата пошлин, KYC, налоговые формы, подпись сертификатами).

Перед отправкой убедитесь, что выполнены:
```powershell
python scripts/generate-store-assets.py
python scripts/build-all-releases.py
```
Все готовые пакеты, графика и контрольные суммы находятся в папке `releases/` (`releases/SHA256SUMS.txt`).

Ссылки для всех сторов:
- **Privacy Policy:** `https://silka96.github.io/atelier-studio-tv/privacy.html`
- **Terms of Service:** `https://silka96.github.io/atelier-studio-tv/terms.html`
- **Email поддержки:** `rudenko.slk@gmail.com`
- **Тексты описаний и ASO (6 языков):** [STORE_LISTINGS_RU_EN.md](STORE_LISTINGS_RU_EN.md)
- **Шпаргалка всех полей и ответов ревьюерам (6 сторов):** [STORE_FIELDS_COMPLETE.md](STORE_FIELDS_COMPLETE.md)
- **План продвижения и SMM:** [SMM_GROWTH_PLAYBOOK.md](SMM_GROWTH_PLAYBOOK.md)

---

## 1. Google Play Console (Android TV)

- **👤 Владелец:** Регистрация аккаунта разработчика ($25 единоразово), прохождение **KYC** (подтверждение личности) и включение **2FA**.
- **👤 Владелец:** Для новых личных аккаунтов Google Play требуется закрытое тестирование: **минимум 12 тестеров × 14 дней подряд** до открытия кнопки публикации в продакшн.
- **👤 Владелец:** Подписание AAB/APK релизным keystore (если ещё не настроено Play App Signing).
- Загрузка:
  1. Создайте приложение `Atelier Studio` (ID `com.atelier.studio`).
  2. Включите форм-фактор **TV** (Android TV) в *Advanced settings → Form factors*.
  3. Загрузите иконку `releases/store-kit/icon-512x512.png`, Feature Graphic `feature-graphic-1024x500.png`, TV Banner `tv-banner-1280x720.png` и 4 скриншота `screenshot-*.png` (1920×1080).
  4. Вставьте описания из `STORE_LISTINGS_RU_EN.md` (EN + RU).
  5. Укажите Privacy Policy URL, заполните Data Safety (сбор данных: нет) и Content Rating (0+/Everyone).
  6. Создайте In-App товары и подписки: `atelier_pro_monthly`, `atelier_pro_annual`, `atelier_pro_lifetime`.
  7. Загрузите подписанный `.aab` в трек закрытого тестирования, затем в продакшн.

---

## 2. Amazon Appstore (Fire TV)

- **👤 Владелец:** Регистрация в [Amazon Developer Portal](https://developer.amazon.com/), **2FA**, заполнение налоговой анкеты (**Tax Identity Interview** — W-8BEN/W-9) и платёжных реквизитов.
- Загрузка:
  1. Добавьте новое приложение типа Android / Fire TV (`com.atelier.studio`).
  2. Загрузите подписанный APK/AAB, совместимый с Fire TV.
  3. Добавьте иконку `icon-512x512.png`, баннер `tv-banner-1280x720.png` и 4 скриншота 1920×1080.
  4. Введите описания, ключевые слова, Privacy Policy URL и возрастной рейтинг.
  5. Настройте Amazon IAP с теми же SKU: `atelier_pro_monthly`, `atelier_pro_annual`, `atelier_pro_lifetime`.
  6. Пройдите проверку App Testing Service (автоматическая проверка D-pad навигации и кнопки Back) и отправьте на ревью.

---

## 3. Samsung Seller Office (Tizen Smart TV)

- **👤 Владелец:** Регистрация в [Samsung Seller Office](https://seller.samsungapps.com/), **2FA**, налоговые формы и статус партнёра (при необходимости публикации платных функций/IAP).
- **👤 Владелец:** Создание **Author & Distributor Certificate** в **Tizen Studio → Certificate Manager** (Samsung Distributor Certificate привязывается к вашему аккаунту и, для локальных тестов, к DUID телевизора).
- Подпись и загрузка:
  1. Подпишите виджет локально одной командой:
     ```powershell
     .\platforms\tizen\sign-tizen.ps1 -ProfileName <ВашПрофиль>
     ```
  2. Проверьте, что в `config.xml` версия `2.1.0`, `hwkey-event="enable"` и `icon.png` на месте (уже настроено).
  3. Загрузите подписанный `AtelierStudio-2.1.0.wgt`, иконку `icon-512x512.png` и 4 скриншота `1920×1080`.
  4. Заполните описания, политику конфиденциальности и тест-инструкцию (управление стрелками пульта + Back).
  5. Отправьте на **Seller QA / Pre-Test**.

---

## 4. LG Seller Lounge (webOS Smart TV)

- **👤 Владелец:** Регистрация в [LG Seller Lounge](https://seller.lgappstv.com/), **2FA**, верификация компании/разработчика и налоговых данных.
- Загрузка:
  1. Проверьте готовый архив `releases/com.atelier.studio_2.1.0_all.ipk` (уже собран по стандарту Unix `ar`: `debian-binary`, `control.tar.gz`, `data.tar.gz`).
  2. В карточке приложения укажите App ID `com.atelier.studio`, Version `2.1.0`, Resolution `1920x1080`.
  3. Загрузите `.ipk`, иконки `webos-icon-80x80.png`, `webos-large-icon-130x130.png`, фоновый арт `tv-banner-1280x720.png` и 4 скриншота `1920×1080`.
  4. Укажите Privacy Policy URL и заполните UX/QA анкету (проверка кнопки Back через `disableBackHistoryAPI: true` уже включена).
  5. Отправьте на сертификацию **LG QA**.

---

## 5. Roku Developer Dashboard

- **👤 Владелец:** Регистрация в [Roku Developer Dashboard](https://developer.roku.com/), **2FA**, подписание соглашения разработчика и налоговых форм (для монетизации Roku Pay).
- Загрузка:
  1. Создайте новый **Public Channel** (`Atelier Studio`, версия `2.1.0`).
  2. Загрузите пакет `releases/atelier-roku-channel-v2.1.0.zip` — файл `manifest` находится строго в корне архива.
  3. Загрузите постеры `roku-poster-hd-540x405.png`, `roku-poster-fhd-1080x720.png`, splash `roku-splash-fhd-1920x1080.png` и 4 скриншота `1920×1080`.
  4. Добавьте In-Channel Products для Roku Pay: `atelier_pro_monthly`, `atelier_pro_annual`, `atelier_pro_lifetime`.
  5. Запустите **Static Analysis** в дашборде (проверка SceneGraph/BrightScript), затем отправьте на сертификацию.
  6. Для локального теста включите Developer Mode на приставке Roku и загрузите тот же ZIP.

---

## 6. Apple App Store Connect (tvOS)

- **👤 Владелец:** Активная подписка **Apple Developer Program ($99/год)**, **2FA**, принятие соглашений и заполнение налоговых/банковских форм в App Store Connect.
- **👤 Владелец:** Сборка и загрузка `.ipa` выполняются на **macOS с Xcode** (из архива `releases/atelier-tvos-project-v2.1.0.zip`, если проект tvOS подготовлен).
- Загрузка:
  1. Создайте запись приложения `Atelier Studio` с Bundle ID `com.atelier.studio` и платформой **tvOS**.
  2. Настройте **Top Shelf** / иконку (Layered Image), описания EN/RU, Privacy Policy URL и 4 скриншота `1920×1080`.
  3. Заведите In-App Purchases: `atelier_pro_monthly`, `atelier_pro_annual`, `atelier_pro_lifetime`.
  4. Загрузите сборку через Xcode Organizer / Transporter и отправьте на **TestFlight** → **App Review**.
