# Atelier Studio Pro v2.1 — Студийный фон, свет и VFX-экран для Smart TV

**Atelier Studio Pro** — минималистичное zero-dependency приложение для Smart TV (Samsung Tizen, LG webOS, Android TV / Google TV / Fire TV) и Web/PWA, превращающее телевизор в матовый пастельный студийный фон, мягкую световую панель `2700–6500K`, проектор оконных теней (gobos), телесуфлёр и VFX-хромакей с управлением со смартфона по локальной Wi-Fi сети — без облаков и без установки второго приложения.

Стратегия продукта и документация:
- **Web/PWA (Live):** https://silka96.github.io/atelier-studio-tv/
- **SEO Landing & Downloads (Live):** https://silka96.github.io/atelier-studio-tv/about.html
- **Privacy Policy:** https://silka96.github.io/atelier-studio-tv/privacy.html
- **Terms of Service:** https://silka96.github.io/atelier-studio-tv/terms.html
- **Релизы (APK / AAB / IPK / WGT / Roku / tvOS):** https://github.com/SiLka96/atelier-studio-tv/releases/tag/v2.1.0
- **Гайд публикации в сторах:** [docs/STORE_SUBMISSION_PLAYBOOK.md](docs/STORE_SUBMISSION_PLAYBOOK.md)
- **Complete Store Form-Fill Sheet:** [docs/STORE_FIELDS_COMPLETE.md](docs/STORE_FIELDS_COMPLETE.md)
- **Wide-Net ASO Pack (6 locales):** [docs/STORE_LISTINGS_RU_EN.md](docs/STORE_LISTINGS_RU_EN.md)
- **SMM & Community Launch Playbook:** [docs/SMM_GROWTH_PLAYBOOK.md](docs/SMM_GROWTH_PLAYBOOK.md)
- **Стратегия продукта:** [docs/PRODUCT_STRATEGY.md](docs/PRODUCT_STRATEGY.md)

## Быстрый старт

Требуется только Node.js (`>= 18`). Внешних npm-зависимостей нет.

```powershell
cd c:\Project\wallpaper
npm start
```

После запуска сервер выведет адреса:
- **TV Display:** `http://localhost:3737/`
- **Phone Remote (LAN):** `http://<ваш-IP>:3737/remote`
- **Local Remote:** `http://localhost:3737/remote`

Команды разработки и проверки:

```powershell
npm test          # Запуск полного набора тестов (tests/verify-all.js)
npm run package:all  # Сборка пакетов для Web/PWA, Tizen, webOS и Android TV в dist/
```

> На Windows, чтобы открыть `/remote` с реального телефона в той же Wi-Fi сети, убедитесь, что порт `3737` разрешён в брандмауэре Windows.

## 10-футовый ТВ-интерфейс v2.1

Интерфейс оптимизирован для чтения и управления с дивана на расстоянии 3 метров:

- **Двухуровневое меню:** чистый главный экран **`1×4`** с 4 ключевыми режимами (`Фон и боке`, `Световой блик`, `Мягкий свет`, `Окна и тени`) и дополнительное меню-дровер **«Ещё»** с тремя вкладками: **«Все режимы и утилиты»**, **«Коллекция сцен (26)»** и **«Настройки ТВ»**.
- **Выделение Atelier Pro и 15-секундное живое демо:** платные функции и сцены оформлены в шампань-золотом стиле (`#C9A46B`). Перед показом модалки сравнения **Free vs Pro** любую Pro-функцию можно запустить в **15-секундном живом демо** прямо на экране ТВ с таймером и быстрой кнопкой перехода к тарифам/QR.
- **Полная навигация пультом ТВ и двуязычность:** поддержка стрелок `▲ ▼ ◀ ▶`, `OK` (`Enter`), `Назад` (`Esc`/`Backspace`), аппаратных кнопок **Back** на **Samsung Tizen** (`10009`) и **LG webOS** (`461`), а также мгновенного переключения языка **`Русский / English`** (синхронизируется через `POST /api/state` и `public/i18n-tv.js`).

## 8 студийных режимов

1. **Backdrop** — мягкие пастельные градиенты с настраиваемым размытием и плотностью боке.
2. **Light Sweep** — диагональный световой блик для предметной съёмки (регулировка скорости вплоть до `0` для ручного позиционирования, ширины, угла и двойного луча `sweepDual`).
3. **Fill Light** — матовая световая панель с точной формулой Кельвинов `2700–6500K`, примесью пастельного тона и раздельным двухцветным режимом (`fillSplit`).
4. **VFX Key** — матовый зелёный, синий, чёрный, белый и `18% Grey` фон с трекинг-маркерами (`none`, `3×3`, `5×5`, `corners`, `reels916`), регулировкой `Gain`, подсказкой анти-фликера (`50 / 60 Hz`) и **OLED Guard**.
5. **Window & Gobos** *(PRO)* — проекции оконных теней и света (`blinds`, `window`, `arch`, `botanical`, `prism`) с мягкостью, углом и лёгким дрейфом.
6. **Teleprompter** *(PRO)* — телесуфлёр с синхронизацией текста между смартфоном и ТВ (`/api/teleprompter`), регулировкой скорости, размера шрифта и зеркального режима (`mirror`).
7. **Calibrate** — эталонные таблицы для камеры и монитора (`bars` SMPTE, `grayscale`, `grid`, `solidcycle`, `safezones`).
8. **Ambient** — галерейный режим / скринсейвер (`clock`, `passepartout`, `minimal`) со встроенным таймером сна (`sleepTimerMinutes`).

## Сравнение Free и Pro

| Возможность | Free | Atelier Pro |
| --- | --- | --- |
| Режимы `Backdrop`, `Light Sweep`, `Fill Light`, `VFX Key`, `Calibrate`, `Ambient` | Да | Да |
| Встроенные пресеты (`BUILTIN_PRESETS`) | 10 бесплатных | Все 26 (10 + 16 PRO) |
| Загрузка медиа по Wi-Fi (`/api/upload`) | До 1 файла | Без ограничений |
| Пользовательские пресеты | До 2 пресетов | До 48 пресетов |
| Экспорт / импорт пресетов (`atelier-presets.json`) | Ограничено лимитом Free | Да |
| Режимы `Window & Gobos` и `Teleprompter` | Предпросмотр | Полный доступ |
| `Fill Split` и `Dual Sweep` | — | Да |

## Мультиплатформенная сборка (`npm run package:all`)

Скрипт [scripts/package-platforms.js](scripts/package-platforms.js) формирует готовые артефакты в `dist/` и файл `dist/BUILD_MANIFEST.json`:

- **Web / PWA** (`dist/web-pwa/`) — автономное веб-приложение с `manifest.json` и `sw.js`.
- **Samsung Tizen** (`dist/tizen/`) — веб-приложение с `config.xml`.
- **LG webOS** (`dist/webos/`) — веб-приложение с `appinfo.json`.
- **Android TV / Google TV / Fire TV** (`dist/android-tv-assets/` + нативная обёртка `platforms/android-tv/`):
  - `AtelierDreamService.kt` — системный скринсейвер (Daydream) для ТВ.
  - `BillingBridge.kt` — мост **Google Play Billing v7** для подписок и разовой покупки Lifetime.
  - `MainActivity.kt` и `AndroidManifest.xml` — контейнер WebView с поддержкой D-pad и полноэкранного режима.

## Управление с клавиатуры и пульта ТВ

- **Стрелки** — навигация по карточкам/категориям/пресетам на главном экране; яркость (`↑/↓`) и цветовая температура (`←/→`) внутри активного режима.
- **Enter** — вход в режим / показ автоскрывающейся панели HUD.
- **Esc / Backspace** и аппаратные кнопки **Back** на пультах **Samsung Tizen** (`10009`) / **LG webOS** (`461`) — возврат в меню (при блокировке экрана со смартфона двойное нажатие снимает блокировку).
- **`#ambient`** — прямой запуск галерейного режима/скринсейвера по хешу URL (`http://localhost:3737/#ambient`).

## Структура проекта

```
c:\Project\wallpaper\
├── server.js                  # HTTP + SSE + подписки + загрузка файлов + пресеты + телесуфлёр
├── package.json
├── docs/
│   └── PRODUCT_STRATEGY.md    # Продуктовая стратегия и монетизация
├── scripts/
│   └── package-platforms.js   # Сборщик для Web/PWA, Tizen, webOS, Android TV
├── platforms/
│   ├── tizen/config.xml
│   ├── webos/appinfo.json
│   └── android-tv/            # AndroidManifest.xml, MainActivity.kt, AtelierDreamService.kt, BillingBridge.kt
├── tests/
│   └── verify-all.js          # Автотесты (синтаксис, домен, QR ISO/IEC 18004, API/безопасность, сборка)
└── public/
    ├── index.html             # TV Display App
    ├── remote.html            # Mobile Web Remote
    ├── styles.css             # Дизайн-система Matte Pastel (Light & Dark темы)
    ├── shared.js              # Палитры, режимы, 26 пресетов, формула Кельвин → RGB
    ├── billing.js             # Тарифы, определение платформы и клиент биллинга
    ├── renderer.js            # 60fps Canvas-рендерер всех 8 режимов
    ├── tv.js                  # Логика ТВ, D-pad, HUD, OLED Guard, секвенсор
    ├── remote.js              # Логика веб-пульта и живой SSE-синхронизации
    ├── i18n-tv.js             # Локализация интерфейса ТВ и пульта (Русский / English)
    ├── qr.js                  # Офлайн-генератор QR-кодов в SVG (ISO/IEC 18004)
    ├── manifest.json          # PWA манифест
    ├── sw.js                  # Service Worker
    └── icon.svg               # Иконка приложения
```
