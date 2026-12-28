(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AtelierI18n = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const SUPPORTED_LANGS = ['ru', 'en'];
  const DEFAULT_LANG = 'ru';

  const STRINGS = {
    ru: {
      // Brand
      brand_badge: 'Studio TV',

      // Primary 4 Hero Modes + Secondary 5 Modes / Tools
      mode_backdrop_title: 'Фон и боке',
      mode_backdrop_subtitle: 'Мягкие пастельные сцены',
      mode_backdrop_benefit: '',

      mode_sweep_title: 'Световой блик',
      mode_sweep_subtitle: 'Живые отражения для съёмки',
      mode_sweep_benefit: '',

      mode_fill_title: 'Мягкий свет',
      mode_fill_subtitle: 'Панель 2700–6500K',
      mode_fill_benefit: '',

      mode_gobos_title: 'Окна и тени',
      mode_gobos_subtitle: 'Жалюзи, арка и силуэты листвы',
      mode_gobos_benefit: 'Заменяет проектор Гобо за $200',

      mode_vfx_title: 'Хромакей VFX',
      mode_vfx_subtitle: 'Зелёный/синий экран и трекинг 3×3',
      mode_vfx_benefit: 'Reels 9:16 и 18% Grey в Pro',

      mode_teleprompter_title: 'Телесуфлёр',
      mode_teleprompter_subtitle: 'Бегущий текст со смартфона и зеркало',
      mode_teleprompter_benefit: 'Зеркальный режим для стекла',

      mode_media_title: 'Мои фото и видео',
      mode_media_subtitle: 'По Wi-Fi со смартфона + Паспарту',
      mode_media_benefit: 'Музейная рамка Паспарту в Pro',

      mode_ambient_title: 'Интерьер и часы',
      mode_ambient_subtitle: 'Галерейная заставка и таймер сна',
      mode_ambient_benefit: '',

      mode_calibrate_title: 'Калибровка экрана',
      mode_calibrate_subtitle: 'SMPTE-полосы, сетка, проверка пикселей',
      mode_calibrate_benefit: '',

      // Topbar
      more_btn: 'Ещё',
      more_badge: '+4 режима · 26 сцен',
      qr_btn: 'Пульт',
      qr_pair: 'Подключить',
      qr_connected: 'Онлайн · {{count}}',
      pro_cta: '✦ Atelier Pro · 7 дней бесплатно',
      pro_active: '✦ PRO Активен',
      theme_light: 'Светлая тема',
      theme_dark: 'Тёмная тема',

      // Quick Strip & Legend
      quick_strip_label: 'Быстрый старт',
      open_library_btn: 'Все режимы и сцены (26) ▸',
      remote_hint_arrows: 'Выбор',
      remote_hint_ok: 'Открыть',
      remote_hint_back: 'Меню / Назад',
      live_demo_cta: 'Живое демо 15 сек',

      // Secondary Menu Drawer (#more-drawer-backdrop)
      drawer_tab_modes: 'Все режимы и утилиты',
      drawer_tab_presets: 'Коллекция сцен (26)',
      drawer_tab_settings: 'Настройки ТВ',
      drawer_close: 'Закрыть',

      // Preset filters
      filter_all: 'Все',
      filter_free: 'Бесплатные',
      filter_pro: '✦ PRO',
      filter_user: 'Мои',
      sequencer_label: 'Авто-смена сцен ✦ PRO',

      // Settings rows
      set_theme: 'Оформление',
      set_sleep: 'Таймер сна',
      set_sleep_off: 'Выкл',
      set_hz: 'Частота кадров',
      set_oled: 'Защита OLED',
      set_grain: 'Плёночное зерно',
      set_sound: 'Тихий звук UI',
      set_lang: 'Язык интерфейса',
      on: 'Вкл',
      off: 'Выкл',

      // Pro Showcase / 15-Second Live Preview Bar (#pro-preview-bar)
      preview_title: '✦ Демо Atelier Pro · «{{name}}»',
      preview_timer: '{{sec}} сек',
      preview_value_default: 'Разблокируйте 16 Pro-сцен, Окна и Гобо, Split-свет и Телесуфлёр — заменяет свет на $150+',
      preview_trial_btn: 'Попробовать 7 дней бесплатно',
      preview_plans_btn: 'Все плюсы Pro и QR',
      preview_exit_btn: 'Назад',

      // Upgrade Modal (#pro-modal-backdrop)
      pro_modal_eyebrow: '✦ Atelier Studio Pro',
      pro_modal_title: 'Свет, фоны и телесуфлёр в одном ТВ',
      pro_modal_lead: 'Расширьте студию до полного набора: живые тени Гобо, Split-свет, 26 пастельных сцен и зеркальный суфлёр без лишних приборов.',
      free_col_title: 'Бесплатно',
      pro_col_title: '✦ Atelier Pro',
      free_b1: 'Базовые фоны, блики и мягкий свет',
      free_b2: '10 готовых студийных сцен',
      free_b3: 'Пульт со смартфона по Wi-Fi',
      free_b4: 'Часы интерьера и калибровка экрана',
      pro_b1: 'Окна и Гобо: жалюзи, арка, живая листва',
      pro_b2: 'Все 26 сцен, Split-свет и Dual-светофор',
      pro_b3: 'Телесуфлёр с зеркалом и Reels 9:16',
      pro_b4: 'Рамка Паспарту и авто-смена сцен',
      plan_monthly: 'Месяц',
      plan_annual: 'Год',
      plan_lifetime: 'Навсегда',
      plan_badge_save: 'Выгода 48%',
      plan_badge_best: 'Лучший выбор',
      btn_trial: 'Попробовать 7 дней бесплатно',
      btn_buy_sandbox: 'Активировать демо-доступ',
      btn_close: 'Закрыть',
      qr_upgrade_caption: 'Наведите камеру смартфона, чтобы открыть тарифы и оплату без ввода на ТВ.',
      pro_active_note: 'Atelier Pro активен — все 26 сцен и инструменты открыты.',

      // Remote Pro Banner & Feature Notes
      remote_pro_banner_title: 'Откройте Atelier Pro · 7 дней бесплатно',
      remote_pro_banner_sub: 'Гобо, 26 сцен, Split-свет, Паспарту и Телесуфлёр',
      remote_pro_banner_cta: 'Смотреть ▸',
      pro_split_note: 'Split-свет (две зоны 2700–6500K) доступен в Pro',
      pro_dual_note: 'Dual-блик с независимыми оттенками доступен в Pro',
      pro_matte_note: 'Музейная рамка Паспарту доступна в Pro',
      pro_sequencer_note: 'Авто-смена сцен по таймеру доступна в Pro',

      // Live HUD & Overlays
      hud_autohide: 'Скрывается автоматически',
      hud_more: 'Ещё режимы',
      hud_home: 'Главная',
      hud_remote: 'Пульт',
      hud_locked: 'Экран зафиксирован',
      hud_locked_hint: 'Экран заблокирован — нажмите Back ещё раз (1/2)',
      hud_unlocked: 'Управление разблокировано',
      qr_standalone_title: 'Автономный ТВ-режим',
      qr_standalone_desc: 'Локальный Wi-Fi сервер не обнаружен. Пульт со смартфона по QR доступен на Android TV / Apple TV или при запуске локального сервера.',
      qr_wifi_tips: '1. Отключите 4G/5G и VPN · 2. Не гостевой Wi-Fi (AP Isolation) · 3. Одна сеть с ТВ',
      panel_cal_title: 'Калибровка панели ТВ',
      panel_profile_label: 'Профиль панели',
      panel_profile_neutral: 'Нейтральный',
      panel_profile_warm_oled: 'Warm OLED',
      panel_profile_cool_led: 'Cool LED',
      temp_offset_label: 'Смещение температуры',
      gm_shift_label: 'Green / Magenta',
      vfx_spill_label: 'Рамка VFX (Spill)',
      hud_brightness_toast: 'Яркость панели: {{value}}%',
      oled_title: 'Бережный режим OLED',
      oled_body: 'Лёгкое смещение и мягкое зерно защищают матрицу при длительной работе.',
      media_empty_title: 'Фото и видео не загружены',
      media_empty_sub: 'Откройте пульт на смартфоне по QR, чтобы передать файлы по Wi-Fi.',

      // Wave 2A: Teleprompter cues, Sequencer pool/favorites, VFX opacity, Slideshow, PIN
      filter_favorites: 'Избранное',
      seq_source_label: 'Источник сцен',
      seq_source_all: 'Все',
      seq_source_favorites: 'Избранное',
      seq_source_user: 'Мои',
      fav_add: 'В избранное',
      fav_remove: 'Убрать из избранного',
      prompter_words: '{{count}} слов',
      prompter_prev_cue: '← Пред. метка',
      prompter_next_cue: 'След. метка →',
      vfx_marker_opacity_label: 'Прозрачность маркеров',
      media_slideshow_label: 'Слайд-шоу',
      media_slideshow_off: 'Выкл',
      media_deleted_toast: 'Активный файл удалён',
      pin_title: 'Требуется PIN студии',
      pin_placeholder: 'Введите STUDIO_PIN',
      pin_submit: 'Войти',
      pin_error: 'Неверный PIN-код',
      pin_rate_limited: 'Слишком много попыток. Подождите {{sec}} с.'
    },

    en: {
      // Brand
      brand_badge: 'Studio TV',

      // Primary 4 Hero Modes + Secondary 5 Modes / Tools
      mode_backdrop_title: 'Backdrop',
      mode_backdrop_subtitle: 'Soft pastel scenes',
      mode_backdrop_benefit: '',

      mode_sweep_title: 'Light Sweep',
      mode_sweep_subtitle: 'Live reflections for shoots',
      mode_sweep_benefit: '',

      mode_fill_title: 'Fill Light',
      mode_fill_subtitle: '2700–6500K matte panel',
      mode_fill_benefit: '',

      mode_gobos_title: 'Window & Gobos',
      mode_gobos_subtitle: 'Blinds, arch & swaying leaves',
      mode_gobos_benefit: 'Replaces a $200 gobo projector',

      mode_vfx_title: 'VFX Chroma',
      mode_vfx_subtitle: 'Green/blue screen & 3×3 tracking',
      mode_vfx_benefit: 'Reels 9:16 & 18% Grey in Pro',

      mode_teleprompter_title: 'Teleprompter',
      mode_teleprompter_subtitle: 'Phone-synced scroll & mirror mode',
      mode_teleprompter_benefit: 'Mirror mode for beam-splitter glass',

      mode_media_title: 'My Media',
      mode_media_subtitle: 'Wi-Fi upload from phone + Passe-partout',
      mode_media_benefit: 'Museum passe-partout frame in Pro',

      mode_ambient_title: 'Ambient Clock',
      mode_ambient_subtitle: 'Gallery screensaver & sleep timer',
      mode_ambient_benefit: '',

      mode_calibrate_title: 'Calibration',
      mode_calibrate_subtitle: 'SMPTE bars, grid & pixel check',
      mode_calibrate_benefit: '',

      // Topbar
      more_btn: 'More',
      more_badge: '+4 modes · 26 scenes',
      qr_btn: 'Remote',
      qr_pair: 'Pair',
      qr_connected: 'Online · {{count}}',
      pro_cta: '✦ Atelier Pro · 7 days free',
      pro_active: '✦ PRO Active',
      theme_light: 'Light theme',
      theme_dark: 'Dark theme',

      // Quick Strip & Legend
      quick_strip_label: 'Quick start',
      open_library_btn: 'All modes & scenes (26) ▸',
      remote_hint_arrows: 'Navigate',
      remote_hint_ok: 'Open',
      remote_hint_back: 'Menu / Back',
      live_demo_cta: '15s live demo',

      // Secondary Menu Drawer (#more-drawer-backdrop)
      drawer_tab_modes: 'All Modes & Tools',
      drawer_tab_presets: 'Scene Library (26)',
      drawer_tab_settings: 'TV Settings',
      drawer_close: 'Close',

      // Preset filters
      filter_all: 'All',
      filter_free: 'Free',
      filter_pro: '✦ PRO',
      filter_user: 'Saved',
      sequencer_label: 'Auto-cycle scenes ✦ PRO',

      // Settings rows
      set_theme: 'Appearance',
      set_sleep: 'Sleep timer',
      set_sleep_off: 'Off',
      set_hz: 'Frame rate',
      set_oled: 'OLED protection',
      set_grain: 'Film grain',
      set_sound: 'Subtle UI sound',
      set_lang: 'Interface language',
      on: 'On',
      off: 'Off',

      // Pro Showcase / 15-Second Live Preview Bar (#pro-preview-bar)
      preview_title: '✦ Atelier Pro Demo · “{{name}}”',
      preview_timer: '{{sec}}s left',
      preview_value_default: 'Unlock 16 Pro scenes, Window & Gobos, Split Light, and Teleprompter — replaces $150+ of gear',
      preview_trial_btn: 'Try 7 days free',
      preview_plans_btn: 'Pro benefits & QR',
      preview_exit_btn: 'Back',

      // Upgrade Modal (#pro-modal-backdrop)
      pro_modal_eyebrow: '✦ Atelier Studio Pro',
      pro_modal_title: 'Studio light, backdrops & prompter in one TV',
      pro_modal_lead: 'Expand your screen into a complete studio: live gobo shadows, split lighting, 26 pastel scenes, and mirror prompter.',
      free_col_title: 'Free',
      pro_col_title: '✦ Atelier Pro',
      free_b1: 'Core backdrops, sweeps & matte fill light',
      free_b2: '10 curated studio scenes',
      free_b3: 'Wi-Fi web remote on your phone',
      free_b4: 'Ambient clock & display calibration',
      pro_b1: 'Window & Gobos: blinds, arch & swaying leaves',
      pro_b2: 'All 26 scenes, Split light & Dual sweeps',
      pro_b3: 'Mirror teleprompter & Reels 9:16 guides',
      pro_b4: 'Museum passe-partout & scene sequencer',
      plan_monthly: 'Monthly',
      plan_annual: 'Annual',
      plan_lifetime: 'Lifetime',
      plan_badge_save: 'Save 48%',
      plan_badge_best: 'Best value',
      btn_trial: 'Start 7-day free trial',
      btn_buy_sandbox: 'Activate sandbox Pro',
      btn_close: 'Close',
      qr_upgrade_caption: 'Scan with your phone to view plans and upgrade without typing on the TV.',
      pro_active_note: 'Atelier Pro is active — all 26 scenes and tools are unlocked.',

      // Remote Pro Banner & Feature Notes
      remote_pro_banner_title: 'Unlock Atelier Pro · 7 days free',
      remote_pro_banner_sub: 'Gobos, 26 scenes, Split light, Matte frame & Prompter',
      remote_pro_banner_cta: 'Explore ▸',
      pro_split_note: 'Split light (dual 2700–6500K zones) is included in Pro',
      pro_dual_note: 'Dual sweep with independent tones is included in Pro',
      pro_matte_note: 'Museum passe-partout frame is included in Pro',
      pro_sequencer_note: 'Automatic scene cycling is included in Pro',

      // Live HUD & Overlays
      hud_autohide: 'Auto-hides shortly',
      hud_more: 'More modes',
      hud_home: 'Home',
      hud_remote: 'Remote',
      hud_locked: 'Screen locked',
      hud_locked_hint: 'Screen locked — press Back again (1/2)',
      hud_unlocked: 'Controls unlocked',
      qr_standalone_title: 'Standalone TV Mode',
      qr_standalone_desc: 'No local Wi-Fi server detected. Smartphone QR remote is available on Android TV / Apple TV or with the local LAN server.',
      qr_wifi_tips: '1. Disable 4G/5G & VPN · 2. Avoid guest Wi-Fi (AP Isolation) · 3. Same network as TV',
      panel_cal_title: 'TV Panel Calibration',
      panel_profile_label: 'Panel Profile',
      panel_profile_neutral: 'Neutral',
      panel_profile_warm_oled: 'Warm OLED',
      panel_profile_cool_led: 'Cool LED',
      temp_offset_label: 'Temp Offset',
      gm_shift_label: 'Green / Magenta',
      vfx_spill_label: 'VFX Spill Border',
      hud_brightness_toast: 'Panel brightness: {{value}}%',
      oled_title: 'OLED Care Active',
      oled_body: 'Gentle pixel shift and soft grain help protect your display during long sessions.',
      media_empty_title: 'No photos or videos yet',
      media_empty_sub: 'Open the phone remote via QR to upload files over Wi-Fi.',

      // Wave 2A: Teleprompter cues, Sequencer pool/favorites, VFX opacity, Slideshow, PIN
      filter_favorites: 'Favorites',
      seq_source_label: 'Sequencer pool',
      seq_source_all: 'All',
      seq_source_favorites: 'Favorites',
      seq_source_user: 'Saved',
      fav_add: 'Add to favorites',
      fav_remove: 'Remove from favorites',
      prompter_words: '{{count}} words',
      prompter_prev_cue: '← Prev Cue',
      prompter_next_cue: 'Next Cue →',
      vfx_marker_opacity_label: 'Marker Opacity',
      media_slideshow_label: 'Slideshow',
      media_slideshow_off: 'Off',
      media_deleted_toast: 'Active media removed',
      pin_title: 'Studio PIN Required',
      pin_placeholder: 'Enter STUDIO_PIN',
      pin_submit: 'Unlock',
      pin_error: 'Invalid PIN code',
      pin_rate_limited: 'Too many attempts. Wait {{sec}}s.'
    }
  };

  function resolveKey(dict, key) {
    if (!dict || !key) return undefined;
    if (Object.prototype.hasOwnProperty.call(dict, key)) {
      return dict[key];
    }
    if (key.indexOf('.') !== -1) {
      const parts = key.split('.');
      let cur = dict;
      for (let i = 0; i < parts.length; i += 1) {
        if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, parts[i])) {
          cur = cur[parts[i]];
        } else {
          return undefined;
        }
      }
      return typeof cur === 'string' ? cur : undefined;
    }
    return undefined;
  }

  function t(lang, key, vars) {
    const active = STRINGS[lang] || STRINGS[DEFAULT_LANG];
    let raw = resolveKey(active, key);
    if (raw === undefined) raw = resolveKey(STRINGS.ru, key);
    if (raw === undefined) raw = resolveKey(STRINGS.en, key);
    if (raw === undefined) return String(key);
    if (!vars || typeof vars !== 'object') return raw;
    return raw.replace(/\{\{\s*(\w+)\s*\}\}/g, function (_, name) {
      return Object.prototype.hasOwnProperty.call(vars, name) && vars[name] !== undefined && vars[name] !== null
        ? String(vars[name])
        : '';
    });
  }

  function getModeCopy(lang, modeId) {
    const safeId = String(modeId || 'backdrop').toLowerCase();
    return {
      title: t(lang, 'mode_' + safeId + '_title'),
      subtitle: t(lang, 'mode_' + safeId + '_subtitle'),
      benefit: t(lang, 'mode_' + safeId + '_benefit')
    };
  }

  return {
    SUPPORTED_LANGS,
    DEFAULT_LANG,
    STRINGS,
    t,
    getModeCopy
  };
});
