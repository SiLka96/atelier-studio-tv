(function () {
  'use strict';

  const {
    BUILTIN_PRESETS,
    MODES,
    VFX_COLORS,
    lerp,
    canAccessFeature,
    isProPreset,
    resolveSequencerPool,
    parseTeleprompterCues,
  } = window.AtelierShared;
  const { renderStudioFrame } = window.AtelierRenderer;
  const Billing = window.AtelierBilling;
  const I18n = window.AtelierI18n;

  // Quietly register service worker when supported
  if ('serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Primary 4 hero cards on Home + 5 secondary modes/tools in Drawer
  const HERO_MODE_IDS = ['backdrop', 'sweep', 'fill', 'gobos'];
  const DRAWER_MODE_IDS = ['vfx', 'teleprompter', 'media', 'ambient', 'calibrate'];
  const QUICK_PRESET_IDS = [
    'morning-mist',
    'pearl-4800',
    'warm-ceramic',
    'split-sunset-panel',
    'dual-chrome-sweep',
  ];
  const SLEEP_STEPS = [0, 15, 30, 60, 120];
  const PRO_PREVIEW_SECONDS = 15;

  // DOM references
  const canvas = document.getElementById('studio-canvas');
  const ctx = canvas.getContext('2d');
  const brandBadge = document.getElementById('brand-badge');
  const modeGrid = document.getElementById('mode-grid');
  const quickStrip = document.getElementById('quick-strip');
  const moreOpenBtn = document.getElementById('more-open-btn');
  const moreOpenLabel = document.getElementById('more-open-label');
  const moreBadgeSub = document.getElementById('more-badge-sub');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');
  const qrOpenBtn = document.getElementById('qr-open-btn');
  const qrBtnLabel = document.getElementById('qr-btn-label');
  const remoteDot = document.getElementById('remote-dot');
  const remoteStatusText = document.getElementById('remote-status-text');
  const proPillBtn = document.getElementById('pro-pill-btn');
  const proPillLabel = document.getElementById('pro-pill-label');
  const proCheckDot = document.getElementById('pro-check-dot');

  const hintArrowsLabel = document.getElementById('hint-arrows-label');
  const hintOkLabel = document.getElementById('hint-ok-label');
  const hintBackKey = document.getElementById('hint-back-key');
  const hintBackLabel = document.getElementById('hint-back-label');

  const liveHudBar = document.getElementById('live-hud-bar');
  const hudSegments = document.getElementById('hud-segments');
  const hudMetric1 = document.getElementById('hud-metric-1');
  const hudMetric2 = document.getElementById('hud-metric-2');
  const hudCountdownText = document.getElementById('hud-countdown-text');
  const hudMoreBtn = document.getElementById('hud-more-btn');
  const hudHomeBtn = document.getElementById('hud-home-btn');
  const hudQrBtn = document.getElementById('hud-qr-btn');
  const hudQrLabel = document.getElementById('hud-qr-label');

  const mediaStage = document.getElementById('media-stage');
  const mediaEmpty = document.getElementById('media-empty');
  const mediaEmptyTitle = document.getElementById('media-empty-title');
  const mediaEmptySub = document.getElementById('media-empty-sub');
  const mediaImg = document.getElementById('media-img');
  const mediaVideo = document.getElementById('media-video');
  const prompterScroller = document.getElementById('teleprompter-scroller');
  const prompterTextEl = document.getElementById('teleprompter-text');
  const grainOverlay = document.getElementById('grain-overlay');
  const oledToast = document.getElementById('oled-toast');
  const oledToastTitle = document.getElementById('oled-toast-title');
  const oledToastBody = document.getElementById('oled-toast-body');
  const lockFlash = document.getElementById('lock-flash');

  // Drawer DOM
  const moreDrawerBackdrop = document.getElementById('more-drawer-backdrop');
  const drawerTabsWrap = document.getElementById('drawer-tabs');
  const drawerTabModes = document.getElementById('drawer-tab-modes');
  const drawerTabPresets = document.getElementById('drawer-tab-presets');
  const drawerTabSettings = document.getElementById('drawer-tab-settings');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerPanelModes = document.getElementById('drawer-panel-modes');
  const drawerPanelPresets = document.getElementById('drawer-panel-presets');
  const drawerPanelSettings = document.getElementById('drawer-panel-settings');
  const drawerModesGrid = document.getElementById('drawer-modes-grid');
  const drawerFilterRow = document.getElementById('drawer-filter-row');
  const drawerSeqSourceRow = document.getElementById('drawer-seq-source-row');
  const drawerSequencerBtn = document.getElementById('drawer-sequencer-btn');
  const presetGalleryGrid = document.getElementById('preset-gallery-grid');
  const settingsGrid = document.getElementById('settings-grid');

  // 15-Second Live Pro Preview DOM
  const proPreviewBar = document.getElementById('pro-preview-bar');
  const previewTitle = document.getElementById('preview-title');
  const previewCountdown = document.getElementById('preview-countdown');
  const previewValueText = document.getElementById('preview-value-text');
  const previewTrialBtn = document.getElementById('preview-trial-btn');
  const previewPlansBtn = document.getElementById('preview-plans-btn');
  const previewExitBtn = document.getElementById('preview-exit-btn');

  // QR Modal DOM
  const qrBackdrop = document.getElementById('qr-modal-backdrop');
  const qrModalTitle = document.getElementById('qr-modal-title');
  const qrModalDesc = document.getElementById('qr-modal-desc');
  const qrFrame = document.getElementById('qr-frame');
  const qrUrlBox = document.getElementById('qr-url-box');
  const qrCloseBtn = document.getElementById('qr-close-btn');

  // Pro Upgrade Modal DOM
  const proBackdrop = document.getElementById('pro-modal-backdrop');
  const proModalEyebrow = document.getElementById('pro-modal-eyebrow');
  const proModalTitle = document.getElementById('pro-modal-title');
  const proModalLead = document.getElementById('pro-modal-lead');
  const proFreeColTitle = document.getElementById('pro-free-col-title');
  const proPaidColTitle = document.getElementById('pro-paid-col-title');
  const proQrFrame = document.getElementById('pro-qr-frame');
  const proQrCaption = document.getElementById('pro-qr-caption');
  const proStatusNote = document.getElementById('pro-status-note');
  const proTrialBtn = document.getElementById('pro-trial-btn');
  const proBuyBtn = document.getElementById('pro-buy-btn');
  const proCloseBtn = document.getElementById('pro-close-btn');

  // Canonical TV state
  let targetState = {
    lang: 'ru',
    screen: 'home',
    theme: 'light',
    locked: false,
    brightness: 82,
    colorTemp: 4200,
    tintPreset: 'mist',
    blur: 64,
    vignette: 18,
    sweepSpeed: 35,
    sweepPosition: 50,
    sweepWidth: 38,
    sweepAngle: 32,
    sweepDual: false,
    bokehDensity: 45,
    fillTintMix: 18,
    fillSplit: false,
    fillRightTemp: 5600,
    fillRightTint: 'mist',
    vfxColor: 'green',
    vfxMarkers: '3x3',
    vfxGain: 80,
    vfxMarkerOpacity: 55,
    goboPattern: 'blinds',
    goboSoftness: 48,
    goboAngle: -14,
    goboDrift: 28,
    calibratePattern: 'bars',
    ambientStyle: 'clock',
    ambientShowClock: true,
    sleepTimerMinutes: 0,
    sleepEndsAt: null,
    prompterPlaying: false,
    prompterSpeed: 36,
    prompterFontSize: 46,
    prompterMirror: false,
    prompterResetSeq: 0,
    prompterCueIndex: 0,
    prompterJumpSeq: 0,
    sequencerActive: false,
    sequencerIntervalSec: 15,
    sequencerSource: 'all',
    favoritePresets: [],
    filmGrain: true,
    hzMode: 50,
    oledGuard: true,
    soundClick: false,
    planTier: 'free',
    activePresetId: 'morning-mist',
    activeMedia: null,
    mediaFit: 'cover',
    mediaSlideshowSec: 0,
    connectedClients: 0,
  };

  const smoothState = { ...targetState };

  let userPresets = [];
  let mediaItems = [];
  let activeDrawerTab = 'modes'; // 'modes' | 'presets' | 'settings'
  let activePresetFilter = 'all'; // 'all' | 'free' | 'pro' | 'user'
  let selectedPlan = 'annual';

  // D-pad focus state
  let homeZone = 'cards'; // 'topbar' | 'cards' | 'quick'
  let topbarFocusIdx = 0;
  let heroFocusIdx = 1;
  let quickFocusIdx = 0;

  let drawerZone = 'tabs'; // 'tabs' | 'content' | 'filter'
  let drawerTabFocusIdx = 0;
  let drawerModeFocusIdx = 0;
  let drawerFilterFocusIdx = 0;
  let drawerPresetFocusIdx = 0;
  let drawerSettingFocusIdx = 0;

  let previewFocusIdx = 0;
  let proModalZone = 'actions'; // 'plans' | 'actions'
  let proPlanFocusIdx = 1;
  let proActionFocusIdx = 0;
  let hudFocusIdx = 0;

  // Live 15s Pro Preview state
  let proPreviewActive = false;
  let prePreviewState = null;
  let proPreviewRemaining = PRO_PREVIEW_SECONDS;
  let proPreviewTimer = null;

  // Timers & animation bookkeeping
  let hudTimer = null;
  let hudCountdownTimer = null;
  let oledTimer = null;
  let lockTimer = null;
  let sequencerTimer = null;
  let sequencerIndex = 0;
  let mediaSlideshowTimer = null;
  let mediaSlideshowKey = '';
  let lastResetSeq = 0;
  let lastJumpSeq = 0;
  let prompterOffsetY = 0;
  let lastFrameMs = performance.now();
  let audioCtx = null;
  let escTapCount = 0;
  let escTapTimer = null;

  const homeMiniCanvases = [];
  const drawerMiniCanvases = [];

  function t(key, vars) {
    return I18n ? I18n.t(targetState.lang || 'ru', key, vars) : key;
  }

  function modeCopy(modeId) {
    if (I18n && typeof I18n.getModeCopy === 'function') {
      return I18n.getModeCopy(targetState.lang || 'ru', modeId);
    }
    const found = MODES.find((m) => m.id === modeId);
    return {
      title: found ? found.title : modeId,
      subtitle: found ? found.subtitle : '',
      benefit: '',
    };
  }

  function isPro() {
    return targetState.planTier === 'pro';
  }

  function normalizePresetConfig(cfg) {
    if (window.AtelierShared && typeof window.AtelierShared.normalizePresetConfig === 'function') {
      return window.AtelierShared.normalizePresetConfig(cfg);
    }
    const out = { ...(cfg || {}) };
    if (out.goboPattern === 'foliage') out.goboPattern = 'botanical';
    if (out.calibratePattern === 'smpte') out.calibratePattern = 'bars';
    if (out.fillSplitTemp && !out.fillRightTemp) {
      out.fillRightTemp = out.fillSplitTemp;
    }
    return out;
  }

  function playSubtleClick() {
    if (!targetState.soundClick) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 540;
      gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    } catch {
      // ignore autoplay block
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function patchServerState(patch) {
    targetState = { ...targetState, ...patch };
    applyUiState();
    fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }).then(async (res) => {
      if (res.status === 402 && !proPreviewActive) {
        openProModal(t('pro_modal_lead'));
      }
    }).catch(() => {});
  }

  function getTopbarButtons() {
    return [moreOpenBtn, themeToggleBtn, qrOpenBtn, proPillBtn];
  }

  function getQuickStripButtons() {
    return Array.from(quickStrip.querySelectorAll('button'));
  }

  function getHeroCardButtons() {
    return Array.from(modeGrid.querySelectorAll('.mode-card'));
  }

  function getDrawerTabRowButtons() {
    return [drawerTabModes, drawerTabPresets, drawerTabSettings, drawerCloseBtn];
  }

  function getDrawerModeButtons() {
    return Array.from(drawerModesGrid.querySelectorAll('.drawer-mode-card'));
  }

  function getDrawerFilterRowButtons() {
    return [
      ...Array.from(drawerFilterRow.querySelectorAll('button')),
      drawerSequencerBtn,
    ];
  }

  function getDrawerPresetCards() {
    return Array.from(presetGalleryGrid.querySelectorAll('.preset-gallery-card'));
  }

  function getDrawerSettingButtons() {
    return Array.from(settingsGrid.querySelectorAll('.setting-row'));
  }

  function getPreviewBarButtons() {
    return [previewTrialBtn, previewPlansBtn, previewExitBtn];
  }

  function getProPlanButtons() {
    return Array.from(document.querySelectorAll('#tv-plan-grid .plan-card'));
  }

  function getProActionButtons() {
    return [proTrialBtn, proBuyBtn, proCloseBtn];
  }

  function getHudFocusableButtons() {
    return Array.from(liveHudBar.querySelectorAll('button'));
  }

  function clearAllFocusClasses() {
    document.querySelectorAll('.is-focused').forEach((el) => el.classList.remove('is-focused'));
  }

  function applyFocusTo(el, shouldScroll) {
    if (!el) return;
    el.classList.add('is-focused');
    if (shouldScroll && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  function updateFocusVisuals() {
    clearAllFocusClasses();

    if (proBackdrop.classList.contains('is-open')) {
      const plans = getProPlanButtons();
      const actions = getProActionButtons();
      if (proModalZone === 'plans') {
        proPlanFocusIdx = Math.max(0, Math.min(plans.length - 1, proPlanFocusIdx));
        applyFocusTo(plans[proPlanFocusIdx], false);
      } else {
        proActionFocusIdx = Math.max(0, Math.min(actions.length - 1, proActionFocusIdx));
        applyFocusTo(actions[proActionFocusIdx], false);
      }
      return;
    }

    if (qrBackdrop.classList.contains('is-open')) {
      applyFocusTo(qrCloseBtn, false);
      return;
    }

    if (proPreviewActive) {
      const btns = getPreviewBarButtons();
      previewFocusIdx = Math.max(0, Math.min(btns.length - 1, previewFocusIdx));
      applyFocusTo(btns[previewFocusIdx], false);
      return;
    }

    if (moreDrawerBackdrop.classList.contains('is-open')) {
      if (drawerZone === 'tabs') {
        const tabs = getDrawerTabRowButtons();
        drawerTabFocusIdx = Math.max(0, Math.min(tabs.length - 1, drawerTabFocusIdx));
        applyFocusTo(tabs[drawerTabFocusIdx], false);
        return;
      }

      if (activeDrawerTab === 'modes') {
        const cards = getDrawerModeButtons();
        drawerModeFocusIdx = Math.max(0, Math.min(cards.length - 1, drawerModeFocusIdx));
        applyFocusTo(cards[drawerModeFocusIdx], true);
      } else if (activeDrawerTab === 'presets') {
        if (drawerZone === 'filter') {
          const filters = getDrawerFilterRowButtons();
          drawerFilterFocusIdx = Math.max(0, Math.min(filters.length - 1, drawerFilterFocusIdx));
          applyFocusTo(filters[drawerFilterFocusIdx], false);
        } else {
          const cards = getDrawerPresetCards();
          if (cards.length > 0) {
            drawerPresetFocusIdx = Math.max(0, Math.min(cards.length - 1, drawerPresetFocusIdx));
            applyFocusTo(cards[drawerPresetFocusIdx], true);
          } else {
            drawerZone = 'filter';
            applyFocusTo(getDrawerFilterRowButtons()[drawerFilterFocusIdx], false);
          }
        }
      } else if (activeDrawerTab === 'settings') {
        const rows = getDrawerSettingButtons();
        drawerSettingFocusIdx = Math.max(0, Math.min(rows.length - 1, drawerSettingFocusIdx));
        applyFocusTo(rows[drawerSettingFocusIdx], true);
      }
      return;
    }

    if (targetState.screen === 'home') {
      if (homeZone === 'topbar') {
        const btns = getTopbarButtons();
        topbarFocusIdx = Math.max(0, Math.min(btns.length - 1, topbarFocusIdx));
        applyFocusTo(btns[topbarFocusIdx], false);
      } else if (homeZone === 'cards') {
        const cards = getHeroCardButtons();
        heroFocusIdx = Math.max(0, Math.min(cards.length - 1, heroFocusIdx));
        applyFocusTo(cards[heroFocusIdx], false);
      } else {
        const quick = getQuickStripButtons();
        quickFocusIdx = Math.max(0, Math.min(quick.length - 1, quickFocusIdx));
        applyFocusTo(quick[quickFocusIdx], true);
      }
      return;
    }

    if (document.body.classList.contains('hud-open')) {
      const hudBtns = getHudFocusableButtons();
      if (hudBtns.length > 0) {
        hudFocusIdx = Math.max(0, Math.min(hudBtns.length - 1, hudFocusIdx));
        applyFocusTo(hudBtns[hudFocusIdx], true);
      }
    }
  }

  // Static & localized labels refresh
  function applyLocalizedText() {
    const lang = targetState.lang === 'en' ? 'en' : 'ru';
    document.documentElement.lang = lang;

    brandBadge.textContent = t('brand_badge');
    moreOpenLabel.textContent = t('more_btn');
    moreBadgeSub.textContent = t('more_badge');
    qrBtnLabel.textContent = t('qr_btn');
    hintArrowsLabel.textContent = t('remote_hint_arrows');
    hintOkLabel.textContent = t('remote_hint_ok');
    hintBackKey.textContent = lang === 'ru' ? 'Назад' : 'Back';
    hintBackLabel.textContent = t('remote_hint_back');

    themeToggleBtn.title = targetState.theme === 'dark' ? t('theme_light') : t('theme_dark');
    themeToggleBtn.setAttribute('aria-label', themeToggleBtn.title);

    drawerTabModes.textContent = t('drawer_tab_modes');
    drawerTabPresets.textContent = t('drawer_tab_presets');
    drawerTabSettings.textContent = t('drawer_tab_settings');
    drawerCloseBtn.textContent = t('drawer_close');
    drawerSequencerBtn.textContent = t('sequencer_label');

    hudMoreBtn.textContent = t('hud_more');
    hudHomeBtn.textContent = t('hud_home');
    hudQrLabel.textContent = t('hud_remote');
    hudCountdownText.textContent = t('hud_autohide');

    oledToastTitle.textContent = t('oled_title');
    oledToastBody.textContent = t('oled_body');
    mediaEmptyTitle.textContent = t('media_empty_title');
    mediaEmptySub.textContent = t('media_empty_sub');

    previewValueText.textContent = t('preview_value_default');
    previewTrialBtn.textContent = t('preview_trial_btn');
    previewPlansBtn.textContent = t('preview_plans_btn');
    previewExitBtn.textContent = t('preview_exit_btn');

    if (lang === 'en') {
      qrModalTitle.textContent = 'Control from your phone';
      qrModalDesc.textContent = 'Scan with your phone camera on the same Wi-Fi network. No app install needed.';
      qrCloseBtn.textContent = 'Done';
      document.getElementById('plan-monthly-note').textContent = 'per month';
      document.getElementById('plan-annual-note').textContent = '$1.67 / mo';
      document.getElementById('plan-lifetime-note').textContent = 'one-time';
    } else {
      qrModalTitle.textContent = 'Управление со смартфона';
      qrModalDesc.textContent = 'Наведите камеру телефона в той же сети Wi-Fi. Установка приложения не требуется.';
      qrCloseBtn.textContent = 'Готово';
      document.getElementById('plan-monthly-note').textContent = '/ мес';
      document.getElementById('plan-annual-note').textContent = '$1.67 / мес';
      document.getElementById('plan-lifetime-note').textContent = 'один платёж';
    }

    proModalEyebrow.textContent = t('pro_modal_eyebrow');
    proModalTitle.textContent = t('pro_modal_title');
    proModalLead.textContent = t('pro_modal_lead');
    proFreeColTitle.textContent = t('free_col_title');
    proPaidColTitle.textContent = t('pro_col_title');
    document.getElementById('pro-free-b1').textContent = t('free_b1');
    document.getElementById('pro-free-b2').textContent = t('free_b2');
    document.getElementById('pro-free-b3').textContent = t('free_b3');
    document.getElementById('pro-free-b4').textContent = t('free_b4');
    document.getElementById('pro-paid-b1').textContent = t('pro_b1');
    document.getElementById('pro-paid-b2').textContent = t('pro_b2');
    document.getElementById('pro-paid-b3').textContent = t('pro_b3');
    document.getElementById('pro-paid-b4').textContent = t('pro_b4');
    document.getElementById('plan-monthly-name').textContent = t('plan_monthly');
    document.getElementById('plan-annual-name').textContent = t('plan_annual');
    document.getElementById('plan-lifetime-name').textContent = t('plan_lifetime');
    document.getElementById('plan-annual-badge').textContent = t('plan_badge_save');
    document.getElementById('plan-lifetime-badge').textContent = t('plan_badge_best');
    proTrialBtn.textContent = t('btn_trial');
    proBuyBtn.textContent = t('btn_buy_sandbox');
    proCloseBtn.textContent = t('btn_close');
    proQrCaption.textContent = t('qr_upgrade_caption');
  }

  // Build 4-card single-row Home Grid
  function buildHeroModeCards() {
    modeGrid.textContent = '';
    homeMiniCanvases.length = 0;

    HERO_MODE_IDS.forEach((modeId, idx) => {
      const copy = modeCopy(modeId);
      const lockedPro = !canAccessFeature(modeId, targetState.planTier);
      const isProMode = modeId === 'gobos';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mode-card' + (isProMode ? ' is-pro-card' : '');
      btn.dataset.mode = modeId;

      const wrap = document.createElement('div');
      wrap.className = 'card-preview-wrap';
      const mc = document.createElement('canvas');
      mc.className = 'card-preview-canvas';
      mc.width = 480;
      mc.height = 300;
      wrap.appendChild(mc);
      homeMiniCanvases.push({ canvas: mc, ctx: mc.getContext('2d'), mode: modeId });

      if (lockedPro) {
        const tag = document.createElement('span');
        tag.className = 'pro-demo-tag';
        tag.textContent = '✦ PRO';
        wrap.appendChild(tag);
      }

      const metaRow = document.createElement('div');
      metaRow.className = 'card-meta-row';

      const title = document.createElement('h2');
      title.className = 'card-title';
      title.textContent = copy.title;
      metaRow.appendChild(title);

      if (isProMode && isPro()) {
        const badge = document.createElement('span');
        badge.className = 'pro-badge is-unlocked';
        badge.textContent = 'PRO';
        metaRow.appendChild(badge);
      }

      const sub = document.createElement('p');
      sub.className = 'card-subtitle';
      sub.textContent = copy.subtitle;

      btn.appendChild(wrap);
      btn.appendChild(metaRow);
      btn.appendChild(sub);

      if (lockedPro && copy.benefit) {
        const benefit = document.createElement('div');
        benefit.className = 'pro-benefit-line';
        benefit.textContent = copy.benefit;
        btn.appendChild(benefit);
      }

      btn.addEventListener('mouseenter', () => {
        homeZone = 'cards';
        heroFocusIdx = idx;
        updateFocusVisuals();
      });
      btn.addEventListener('click', () => {
        playSubtleClick();
        enterMode(modeId);
      });

      modeGrid.appendChild(btn);
    });
  }

  // Build bottom Quick Strip (3 Free + 2 Pro showcase + Library CTA)
  function buildQuickStrip() {
    quickStrip.textContent = '';
    const list = QUICK_PRESET_IDS
      .map((id) => BUILTIN_PRESETS.find((p) => p.id === id))
      .filter(Boolean);

    list.forEach((preset, idx) => {
      const proLocked = isProPreset(preset) && !isPro();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-pill' + (isProPreset(preset) ? ' is-pro-pill' : '');

      if (preset.swatch) {
        const dot = document.createElement('span');
        dot.className = 'preset-chip-swatch';
        dot.style.background = preset.swatch;
        btn.appendChild(dot);
      }

      const label = document.createElement('span');
      label.textContent = isProPreset(preset) ? `✦ ${preset.name}` : preset.name;
      btn.appendChild(label);

      if (proLocked) {
        const tag = document.createElement('span');
        tag.className = 'pro-badge';
        tag.textContent = 'PRO';
        btn.appendChild(tag);
      }

      btn.addEventListener('mouseenter', () => {
        homeZone = 'quick';
        quickFocusIdx = idx;
        updateFocusVisuals();
      });
      btn.addEventListener('click', () => {
        playSubtleClick();
        applyPreset(preset);
      });

      quickStrip.appendChild(btn);
    });

    const libBtn = document.createElement('button');
    libBtn.type = 'button';
    libBtn.id = 'open-library-btn';
    libBtn.className = 'quick-pill library-cta-pill';
    libBtn.textContent = t('open_library_btn');
    libBtn.addEventListener('mouseenter', () => {
      homeZone = 'quick';
      quickFocusIdx = list.length;
      updateFocusVisuals();
    });
    libBtn.addEventListener('click', () => {
      playSubtleClick();
      openMoreDrawer('presets');
    });
    quickStrip.appendChild(libBtn);
  }

  // Build Drawer 5-card Secondary Modes Grid
  function buildDrawerModesGrid() {
    drawerModesGrid.textContent = '';
    drawerMiniCanvases.length = 0;

    DRAWER_MODE_IDS.forEach((modeId, idx) => {
      const copy = modeCopy(modeId);
      const isProMode = modeId === 'teleprompter';
      const lockedPro = !canAccessFeature(modeId, targetState.planTier);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drawer-mode-card' + (isProMode ? ' is-pro-card' : '');
      btn.dataset.mode = modeId;

      const wrap = document.createElement('div');
      wrap.className = 'drawer-mode-preview';
      const mc = document.createElement('canvas');
      mc.width = 480;
      mc.height = 240;
      wrap.appendChild(mc);
      drawerMiniCanvases.push({ canvas: mc, ctx: mc.getContext('2d'), mode: modeId });

      if (lockedPro) {
        const tag = document.createElement('span');
        tag.className = 'pro-demo-tag';
        tag.textContent = '✦ PRO';
        wrap.appendChild(tag);
      }

      const metaRow = document.createElement('div');
      metaRow.className = 'card-meta-row';
      const title = document.createElement('div');
      title.className = 'preset-gallery-name';
      title.textContent = copy.title;
      metaRow.appendChild(title);

      if (isProMode && isPro()) {
        const badge = document.createElement('span');
        badge.className = 'pro-badge is-unlocked';
        badge.textContent = 'PRO';
        metaRow.appendChild(badge);
      }

      const sub = document.createElement('div');
      sub.className = 'preset-gallery-meta';
      sub.textContent = copy.subtitle;

      btn.appendChild(wrap);
      btn.appendChild(metaRow);
      btn.appendChild(sub);

      if (copy.benefit && (lockedPro || modeId === 'vfx' || modeId === 'media')) {
        const benefit = document.createElement('div');
        benefit.className = 'pro-benefit-line';
        benefit.textContent = copy.benefit;
        btn.appendChild(benefit);
      }

      btn.addEventListener('mouseenter', () => {
        drawerZone = 'content';
        drawerModeFocusIdx = idx;
        updateFocusVisuals();
      });
      btn.addEventListener('click', () => {
        playSubtleClick();
        closeMoreDrawer();
        enterMode(modeId);
      });

      drawerModesGrid.appendChild(btn);
    });
  }

  function getAllPresetsCombined() {
    return [
      ...BUILTIN_PRESETS,
      ...userPresets.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category || 'editorial',
        tier: 'free',
        isUser: true,
        swatch: p.swatch || '#D8D2DF',
        config: p.config,
      })),
    ];
  }

  function getFavoriteSet() {
    return new Set(Array.isArray(targetState.favoritePresets) ? targetState.favoritePresets : []);
  }

  function toggleFavoritePreset(presetId) {
    if (!presetId) return;
    const favs = new Set(Array.isArray(targetState.favoritePresets) ? targetState.favoritePresets : []);
    if (favs.has(presetId)) {
      favs.delete(presetId);
    } else {
      favs.add(presetId);
    }
    const nextFavs = Array.from(favs).slice(0, 64);
    targetState.favoritePresets = nextFavs;
    patchServerState({ favoritePresets: nextFavs });
    if (moreDrawerBackdrop.classList.contains('is-open') && activeDrawerTab === 'presets') {
      buildPresetGalleryGrid();
      updateFocusVisuals();
    }
  }

  function getDrawerFilteredPresets() {
    const all = getAllPresetsCombined();
    if (activePresetFilter === 'free') return all.filter((p) => !isProPreset(p) && !p.isUser);
    if (activePresetFilter === 'pro') return all.filter((p) => isProPreset(p));
    if (activePresetFilter === 'user') return all.filter((p) => p.isUser);
    if (activePresetFilter === 'favorites') {
      const favs = getFavoriteSet();
      return all.filter((p) => favs.has(p.id));
    }
    return all;
  }

  function buildDrawerFilters() {
    drawerFilterRow.textContent = '';
    const defs = [
      ['all', t('filter_all')],
      ['free', t('filter_free')],
      ['pro', t('filter_pro')],
      ['favorites', t('filter_favorites')],
      ['user', t('filter_user')],
    ];

    defs.forEach(([id, label], idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-pill-btn' + (activePresetFilter === id ? ' is-active' : '');
      btn.textContent = label;
      btn.addEventListener('mouseenter', () => {
        drawerZone = 'filter';
        drawerFilterFocusIdx = idx;
        updateFocusVisuals();
      });
      btn.addEventListener('click', () => {
        playSubtleClick();
        activePresetFilter = id;
        drawerPresetFocusIdx = 0;
        buildDrawerFilters();
        buildPresetGalleryGrid();
        updateFocusVisuals();
      });
      drawerFilterRow.appendChild(btn);
    });

    if (drawerSeqSourceRow) {
      drawerSeqSourceRow.textContent = '';
      const curSrc = targetState.sequencerSource || 'all';
      const srcDefs = [
        ['all', t('seq_source_all')],
        ['favorites', t('seq_source_favorites')],
        ['user', t('seq_source_user')],
      ];
      srcDefs.forEach(([id, label]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cat-pill-btn' + (curSrc === id ? ' is-active' : '');
        btn.textContent = label;
        btn.title = t('seq_source_label');
        btn.addEventListener('click', () => {
          playSubtleClick();
          targetState.sequencerSource = id;
          patchServerState({ sequencerSource: id });
          buildDrawerFilters();
          syncSequencer();
        });
        drawerSeqSourceRow.appendChild(btn);
      });
    }

    drawerSequencerBtn.classList.toggle('is-active', Boolean(targetState.sequencerActive && isPro()));
  }

  function buildPresetGalleryGrid() {
    presetGalleryGrid.textContent = '';
    const list = getDrawerFilteredPresets();

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'preset-gallery-meta';
      empty.style.gridColumn = '1 / -1';
      empty.style.padding = '28px 8px';
      empty.textContent = targetState.lang === 'en'
        ? 'No saved presets yet. Save one from the phone remote.'
        : 'Сохранённых сцен пока нет. Сохраните сцену с пульта на смартфоне.';
      presetGalleryGrid.appendChild(empty);
      return;
    }

    list.forEach((preset, idx) => {
      const proCard = isProPreset(preset);
      const lockedPro = proCard && !isPro();
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'preset-gallery-card' + (proCard ? ' is-pro-card' : '');

      const top = document.createElement('div');
      top.className = 'preset-gallery-top';
      const sw = document.createElement('span');
      sw.className = 'preset-gallery-swatch';
      sw.style.background = preset.swatch || '#E8E3DA';
      top.appendChild(sw);

      if (proCard) {
        const badge = document.createElement('span');
        badge.className = 'pro-badge' + (isPro() ? ' is-unlocked' : '');
        badge.textContent = lockedPro ? '✦ PRO' : 'PRO';
        top.appendChild(badge);
      }

      const isFav = getFavoriteSet().has(preset.id);
      const favBtn = document.createElement('span');
      favBtn.className = 'preset-fav-btn' + (isFav ? ' is-fav' : '');
      favBtn.setAttribute('role', 'button');
      favBtn.setAttribute('tabindex', '0');
      favBtn.setAttribute('aria-label', isFav ? t('fav_remove') : t('fav_add'));
      favBtn.setAttribute('title', isFav ? t('fav_remove') : t('fav_add'));
      favBtn.textContent = isFav ? '★' : '☆';
      favBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        playSubtleClick();
        toggleFavoritePreset(preset.id);
      });
      favBtn.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          ev.stopPropagation();
          playSubtleClick();
          toggleFavoritePreset(preset.id);
        }
      });
      top.appendChild(favBtn);

      const name = document.createElement('div');
      name.className = 'preset-gallery-name';
      name.textContent = preset.name;

      const meta = document.createElement('div');
      meta.className = 'preset-gallery-meta';
      const targetScreen = (preset.config && preset.config.screen) || 'backdrop';
      const mc = modeCopy(targetScreen);
      meta.textContent = lockedPro
        ? `${mc.title} · ${t('live_demo_cta')}`
        : `${mc.title}`;

      card.appendChild(top);
      card.appendChild(name);
      card.appendChild(meta);

      card.addEventListener('mouseenter', () => {
        drawerZone = 'content';
        drawerPresetFocusIdx = idx;
        updateFocusVisuals();
      });
      card.addEventListener('click', () => {
        playSubtleClick();
        closeMoreDrawer();
        applyPreset(preset);
      });

      presetGalleryGrid.appendChild(card);
    });
  }

  function cycleSleepTimer() {
    const cur = Number(targetState.sleepTimerMinutes) || 0;
    const nextIdx = (SLEEP_STEPS.indexOf(cur) + 1) % SLEEP_STEPS.length;
    const nextMin = SLEEP_STEPS[nextIdx];
    patchServerState({
      sleepTimerMinutes: nextMin,
      sleepEndsAt: nextMin > 0 ? Date.now() + nextMin * 60000 : null,
    });
  }

  function buildSettingsGrid() {
    settingsGrid.textContent = '';
    const sleepVal = Number(targetState.sleepTimerMinutes) || 0;
    const rows = [
      {
        title: t('set_theme'),
        sub: targetState.lang === 'en' ? 'Light Alabaster / Warm Charcoal' : 'Светлый алебастр / Тёплый уголь',
        value: targetState.theme === 'dark' ? (targetState.lang === 'en' ? 'Dark' : 'Тёмная') : (targetState.lang === 'en' ? 'Light' : 'Светлая'),
        action: () => patchServerState({ theme: targetState.theme === 'dark' ? 'light' : 'dark' }),
      },
      {
        title: t('set_sleep'),
        sub: targetState.lang === 'en' ? 'Auto-dim screen after timer' : 'Плавное затемнение по таймеру',
        value: sleepVal > 0 ? `${sleepVal} min` : t('set_sleep_off'),
        action: cycleSleepTimer,
      },
      {
        title: t('set_hz'),
        sub: targetState.lang === 'en' ? 'Anti-flicker shutter sync' : 'Защита от мерцания на камере',
        value: `${targetState.hzMode === 60 ? 60 : 50} Hz`,
        action: () => patchServerState({ hzMode: targetState.hzMode === 60 ? 50 : 60 }),
      },
      {
        title: t('set_oled'),
        sub: targetState.lang === 'en' ? 'Gentle shift & protection hints' : 'Бережное смещение и напоминания',
        value: targetState.oledGuard ? t('on') : t('off'),
        action: () => patchServerState({ oledGuard: !targetState.oledGuard }),
      },
      {
        title: t('set_grain'),
        sub: targetState.lang === 'en' ? 'Prevents 8-bit gradient banding' : 'Сглаживает переходы градиента',
        value: targetState.filmGrain !== false ? t('on') : t('off'),
        action: () => patchServerState({ filmGrain: targetState.filmGrain === false }),
      },
      {
        title: t('set_sound'),
        sub: targetState.lang === 'en' ? 'Soft tactile D-pad clicks' : 'Тихий отклик при нажатии кнопок',
        value: targetState.soundClick ? t('on') : t('off'),
        action: () => patchServerState({ soundClick: !targetState.soundClick }),
      },
      {
        title: t('set_lang'),
        sub: 'Русский / English',
        value: targetState.lang === 'en' ? 'English' : 'Русский',
        action: () => patchServerState({ lang: targetState.lang === 'en' ? 'ru' : 'en' }),
      },
    ];

    rows.forEach((row, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'setting-row';

      const copy = document.createElement('div');
      copy.className = 'setting-row-copy';
      const strong = document.createElement('strong');
      strong.textContent = row.title;
      const small = document.createElement('small');
      small.textContent = row.sub;
      copy.appendChild(strong);
      copy.appendChild(small);

      const pill = document.createElement('span');
      pill.className = 'setting-value-pill';
      pill.textContent = row.value;

      btn.appendChild(copy);
      btn.appendChild(pill);

      btn.addEventListener('mouseenter', () => {
        drawerZone = 'content';
        drawerSettingFocusIdx = idx;
        updateFocusVisuals();
      });
      btn.addEventListener('click', () => {
        playSubtleClick();
        row.action();
      });

      settingsGrid.appendChild(btn);
    });
  }

  // Secondary Drawer open/close/tab
  function setDrawerTab(tabName) {
    activeDrawerTab = tabName;
    [
      [drawerTabModes, drawerPanelModes, 'modes'],
      [drawerTabPresets, drawerPanelPresets, 'presets'],
      [drawerTabSettings, drawerPanelSettings, 'settings'],
    ].forEach(([tabBtn, panel, name]) => {
      const active = name === tabName;
      tabBtn.classList.toggle('is-active', active);
      tabBtn.setAttribute('aria-selected', active ? 'true' : 'false');
      panel.classList.toggle('is-hidden', !active);
    });

    if (tabName === 'modes') buildDrawerModesGrid();
    if (tabName === 'presets') {
      buildDrawerFilters();
      buildPresetGalleryGrid();
    }
    if (tabName === 'settings') buildSettingsGrid();
    updateFocusVisuals();
  }

  function openMoreDrawer(initialTab) {
    closeQrModal();
    closeProModal();
    moreDrawerBackdrop.classList.add('is-open');
    const tab = initialTab || activeDrawerTab || 'modes';
    drawerTabFocusIdx = tab === 'modes' ? 0 : tab === 'presets' ? 1 : 2;
    drawerZone = 'content';
    setDrawerTab(tab);
  }

  function closeMoreDrawer() {
    moreDrawerBackdrop.classList.remove('is-open');
    updateFocusVisuals();
  }

  // 15-Second Live Pro Preview Engine
  function snapshotForPreview() {
    return {
      screen: targetState.screen,
      theme: targetState.theme,
      brightness: targetState.brightness,
      colorTemp: targetState.colorTemp,
      tintPreset: targetState.tintPreset,
      blur: targetState.blur,
      vignette: targetState.vignette,
      sweepSpeed: targetState.sweepSpeed,
      sweepPosition: targetState.sweepPosition,
      sweepWidth: targetState.sweepWidth,
      sweepAngle: targetState.sweepAngle,
      sweepDual: targetState.sweepDual,
      bokehDensity: targetState.bokehDensity,
      fillTintMix: targetState.fillTintMix,
      fillSplit: targetState.fillSplit,
      fillRightTemp: targetState.fillRightTemp,
      fillRightTint: targetState.fillRightTint,
      vfxColor: targetState.vfxColor,
      vfxMarkers: targetState.vfxMarkers,
      vfxGain: targetState.vfxGain,
      goboPattern: targetState.goboPattern,
      goboSoftness: targetState.goboSoftness,
      goboAngle: targetState.goboAngle,
      goboDrift: targetState.goboDrift,
      calibratePattern: targetState.calibratePattern,
      ambientStyle: targetState.ambientStyle,
      ambientShowClock: targetState.ambientShowClock,
      activePresetId: targetState.activePresetId,
      prompterPlaying: targetState.prompterPlaying,
    };
  }

  function startProPreview(demoPatch, demoLabel) {
    if (!proPreviewActive) {
      prePreviewState = snapshotForPreview();
    }
    clearInterval(proPreviewTimer);
    proPreviewActive = true;
    proPreviewRemaining = PRO_PREVIEW_SECONDS;
    previewFocusIdx = 0;

    // Apply locally so free users get a true live full-screen preview with no 402 error
    targetState = { ...targetState, ...normalizePresetConfig(demoPatch), locked: false };
    document.body.classList.remove('hud-open');

    previewTitle.textContent = t('preview_title', { name: demoLabel });
    previewCountdown.textContent = t('preview_timer', { sec: proPreviewRemaining });
    proPreviewBar.classList.add('is-open');

    applyUiState();
    updateFocusVisuals();

    proPreviewTimer = setInterval(() => {
      proPreviewRemaining -= 1;
      if (proPreviewRemaining > 0) {
        previewCountdown.textContent = t('preview_timer', { sec: proPreviewRemaining });
      } else {
        stopProPreview(true);
      }
    }, 1000);
  }

  function stopProPreview(openUpgradeAfter) {
    clearInterval(proPreviewTimer);
    proPreviewTimer = null;
    proPreviewBar.classList.remove('is-open');
    const wasActive = proPreviewActive;
    proPreviewActive = false;

    if (wasActive && prePreviewState) {
      const restore = { ...prePreviewState };
      prePreviewState = null;
      targetState = { ...targetState, ...restore };
      applyUiState();
    }

    if (openUpgradeAfter) {
      openProModal(t('pro_modal_lead'));
    } else {
      updateFocusVisuals();
    }
  }

  // Mode & Preset actions
  function enterMode(modeId) {
    if (!canAccessFeature(modeId, targetState.planTier)) {
      const copy = modeCopy(modeId);
      const demoPatch = modeId === 'gobos'
        ? {
            screen: 'gobos',
            brightness: 88,
            colorTemp: 3900,
            tintPreset: 'peach',
            goboPattern: 'blinds',
            goboSoftness: 46,
            goboAngle: -14,
            goboDrift: 30,
          }
        : {
            screen: 'teleprompter',
            brightness: 80,
            prompterPlaying: true,
            prompterSpeed: 28,
            prompterFontSize: 48,
            prompterResetSeq: (targetState.prompterResetSeq || 0) + 1,
          };
      startProPreview(demoPatch, copy.title);
      return;
    }

    if (proPreviewActive) stopProPreview(false);
    patchServerState({ screen: modeId, locked: false });
    showHudTemporarily();
    if (modeId === 'vfx' || (modeId === 'fill' && targetState.brightness >= 85)) {
      if (targetState.oledGuard) showOledToast();
    }
  }

  function applyPreset(preset) {
    if (!preset) return;
    const cfg = normalizePresetConfig(preset.config);
    if (isProPreset(preset) && !isPro()) {
      startProPreview({ ...cfg, activePresetId: preset.id }, preset.name);
      return;
    }
    if (proPreviewActive) stopProPreview(false);
    patchServerState({ ...cfg, activePresetId: preset.id });
    showHudTemporarily();
  }

  // Toasts & Live HUD
  function showOledToast() {
    clearTimeout(oledTimer);
    oledToast.classList.add('is-visible');
    oledTimer = setTimeout(() => oledToast.classList.remove('is-visible'), 4200);
  }

  function flashLockMessage(text) {
    clearTimeout(lockTimer);
    lockFlash.textContent = text;
    lockFlash.classList.add('is-visible');
    lockTimer = setTimeout(() => lockFlash.classList.remove('is-visible'), 2000);
  }

  function showHudTemporarily() {
    if (targetState.screen === 'home' || targetState.locked || proPreviewActive) {
      document.body.classList.remove('hud-open');
      return;
    }
    clearTimeout(hudTimer);
    clearInterval(hudCountdownTimer);
    document.body.classList.add('hud-open');
    hudCountdownText.textContent = t('hud_autohide');
    hudTimer = setTimeout(() => {
      document.body.classList.remove('hud-open');
      updateFocusVisuals();
    }, 3600);
    updateFocusVisuals();
  }

  function addHudSeg(label, isActive, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hud-seg-btn' + (isActive ? ' is-active' : '');
    b.textContent = label;
    b.addEventListener('click', () => {
      playSubtleClick();
      onClick();
      showHudTemporarily();
    });
    hudSegments.appendChild(b);
  }

  function updateHudContents() {
    hudSegments.textContent = '';
    const screen = targetState.screen;

    if (screen === 'vfx') {
      Object.values(VFX_COLORS).forEach((v) => {
        addHudSeg(v.label, targetState.vfxColor === v.id, () => {
          patchServerState({ vfxColor: v.id });
        });
      });
      hudMetric1.textContent = `${targetState.vfxMarkers} · ${targetState.vfxGain}%`;
      hudMetric2.textContent = `${targetState.hzMode} Hz`;
    } else if (screen === 'gobos') {
      [
        ['blinds', 'Blinds'],
        ['window', 'Window'],
        ['arch', 'Arch'],
        ['botanical', 'Botanical'],
        ['prism', 'Prism'],
      ].forEach(([id, label]) => {
        addHudSeg(label, targetState.goboPattern === id, () => {
          patchServerState({ goboPattern: id });
        });
      });
      hudMetric1.textContent = `${targetState.colorTemp}K · ${targetState.brightness}%`;
      hudMetric2.textContent = `Soft ${targetState.goboSoftness}%`;
    } else if (screen === 'teleprompter') {
      addHudSeg(targetState.prompterPlaying ? 'Pause' : 'Play', targetState.prompterPlaying, () => {
        patchServerState({ prompterPlaying: !targetState.prompterPlaying });
      });
      addHudSeg('Reset', false, () => {
        prompterOffsetY = 0;
        patchServerState({ prompterResetSeq: (targetState.prompterResetSeq || 0) + 1 });
      });
      addHudSeg('Mirror', Boolean(targetState.prompterMirror), () => {
        patchServerState({ prompterMirror: !targetState.prompterMirror });
      });
      hudMetric1.textContent = `${targetState.prompterFontSize}px`;
      hudMetric2.textContent = `Speed ${targetState.prompterSpeed}%`;
    } else if (screen === 'calibrate') {
      [
        ['bars', 'SMPTE'],
        ['grayscale', 'Gray'],
        ['grid', 'Grid'],
        ['solidcycle', 'Pixels'],
        ['safezones', 'Safe'],
      ].forEach(([id, label]) => {
        addHudSeg(label, (targetState.calibratePattern || 'bars') === id, () => {
          patchServerState({ calibratePattern: id });
        });
      });
      hudMetric1.textContent = modeCopy('calibrate').title;
      hudMetric2.textContent = `${targetState.hzMode} Hz`;
    } else if (screen === 'ambient') {
      [
        ['clock', 'Clock'],
        ['passepartout', 'Matte'],
        ['minimal', 'Minimal'],
      ].forEach(([id, label]) => {
        addHudSeg(label, (targetState.ambientStyle || 'clock') === id, () => {
          patchServerState({ ambientStyle: id });
        });
      });
      hudMetric1.textContent = `${targetState.brightness}%`;
      hudMetric2.textContent = targetState.sleepEndsAt ? 'Sleep' : 'Ambient';
    } else if (screen === 'media') {
      [
        ['cover', 'Fill'],
        ['contain', 'Fit'],
        ['matte', 'Matte'],
      ].forEach(([fit, label]) => {
        addHudSeg(label, targetState.mediaFit === fit, () => {
          if (fit === 'matte' && !isPro()) {
            openProModal(t('pro_matte_note'));
            return;
          }
          patchServerState({ mediaFit: fit });
        });
      });
      hudMetric1.textContent = targetState.activeMedia ? targetState.activeMedia : '—';
      hudMetric2.textContent = `${targetState.brightness}%`;
    } else {
      HERO_MODE_IDS.forEach((id) => {
        addHudSeg(modeCopy(id).title, targetState.screen === id, () => {
          enterMode(id);
        });
      });
      hudMetric1.textContent = `${targetState.colorTemp}K · ${targetState.brightness}%`;
      hudMetric2.textContent = `${targetState.hzMode} Hz`;
    }
  }

  function applyMediaStage() {
    mediaStage.classList.toggle('fit-contain', targetState.mediaFit === 'contain');
    mediaStage.classList.toggle('fit-matte', targetState.mediaFit === 'matte');
    const selected = mediaItems.find((m) => m.name === targetState.activeMedia) || mediaItems[0] || null;
    if (!selected) {
      mediaEmpty.classList.remove('is-hidden');
      mediaImg.classList.add('is-hidden');
      mediaVideo.classList.add('is-hidden');
      return;
    }
    mediaEmpty.classList.add('is-hidden');
    const brightCss = `brightness(${(0.25 + (targetState.brightness / 100) * 0.75).toFixed(2)})`;
    if (selected.type === 'video') {
      mediaImg.classList.add('is-hidden');
      mediaVideo.classList.remove('is-hidden');
      mediaVideo.style.filter = brightCss;
      if (mediaVideo.dataset.src !== selected.url) {
        mediaVideo.dataset.src = selected.url;
        mediaVideo.src = selected.url;
        mediaVideo.play().catch(() => {});
      }
    } else {
      mediaVideo.classList.add('is-hidden');
      mediaImg.classList.remove('is-hidden');
      mediaImg.style.filter = brightCss;
      if (mediaImg.dataset.src !== selected.url) {
        mediaImg.dataset.src = selected.url;
        mediaImg.src = selected.url;
      }
    }
  }

  function applyTeleprompterUi() {
    const fontSize = Math.max(24, Math.min(88, Number(targetState.prompterFontSize) || 46));
    prompterTextEl.style.fontSize = `${fontSize}px`;
    if ((targetState.prompterResetSeq || 0) !== lastResetSeq) {
      lastResetSeq = targetState.prompterResetSeq || 0;
      prompterOffsetY = 0;
    }
    if ((targetState.prompterJumpSeq || 0) !== lastJumpSeq) {
      lastJumpSeq = targetState.prompterJumpSeq || 0;
      const script = prompterTextEl.textContent || '';
      const parsed = typeof parseTeleprompterCues === 'function'
        ? parseTeleprompterCues(script)
        : { cues: [] };
      const cueIdx = Math.max(0, Number(targetState.prompterCueIndex) || 0);
      const cue = parsed.cues && parsed.cues[cueIdx];
      if (cue && script.length > 0) {
        const ratio = Math.max(0, Math.min(1, cue.charOffset / script.length));
        const maxScroll = Math.max(0, prompterScroller.scrollHeight - window.innerHeight * 0.45);
        prompterOffsetY = ratio * maxScroll;
      } else {
        prompterOffsetY = 0;
      }
    }
    const mirror = targetState.prompterMirror ? 'scaleX(-1) ' : '';
    prompterScroller.style.transform = `${mirror}translateY(${-prompterOffsetY.toFixed(1)}px)`;
  }

  function syncSequencer() {
    clearInterval(sequencerTimer);
    sequencerTimer = null;
    if (!targetState.sequencerActive || !isPro()) return;
    const sec = Math.max(5, Math.min(120, Number(targetState.sequencerIntervalSec) || 15));
    sequencerTimer = setInterval(() => {
      if (!targetState.sequencerActive || !isPro() || proPreviewActive) {
        clearInterval(sequencerTimer);
        sequencerTimer = null;
        return;
      }
      const pool = typeof resolveSequencerPool === 'function'
        ? resolveSequencerPool(
            BUILTIN_PRESETS,
            userPresets,
            targetState.favoritePresets,
            targetState.sequencerSource || 'all',
            isPro()
          )
        : BUILTIN_PRESETS.filter(
            (p) => p.config && p.config.screen !== 'teleprompter' && p.config.screen !== 'calibrate'
          );
      if (pool.length === 0) return;
      sequencerIndex = (sequencerIndex + 1) % pool.length;
      const next = pool[sequencerIndex];
      const cfg = normalizePresetConfig(next.config);
      patchServerState({ ...cfg, activePresetId: next.id });
    }, sec * 1000);
  }

  function syncMediaSlideshow() {
    const sec = Math.max(0, Math.min(300, Number(targetState.mediaSlideshowSec) || 0));
    const shouldRun = targetState.screen === 'media' && sec > 0 && mediaItems.length > 1;
    const key = shouldRun ? `${sec}:${mediaItems.length}` : '';
    if (key === mediaSlideshowKey) return;
    mediaSlideshowKey = key;
    if (mediaSlideshowTimer) {
      clearInterval(mediaSlideshowTimer);
      mediaSlideshowTimer = null;
    }
    if (!shouldRun) return;
    mediaSlideshowTimer = setInterval(() => {
      if (targetState.screen !== 'media' || mediaItems.length <= 1) return;
      const curIdx = mediaItems.findIndex((m) => m.name === targetState.activeMedia);
      const nextIdx = (curIdx + 1) % mediaItems.length;
      const nextItem = mediaItems[nextIdx];
      if (nextItem && nextItem.name) {
        targetState.activeMedia = nextItem.name;
        applyMediaStage();
        patchServerState({ activeMedia: nextItem.name });
      }
    }, sec * 1000);
  }

  function applyThemeIcon() {
    const isDark = targetState.theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    themeIcon.textContent = '';
    const ns = 'http://www.w3.org/2000/svg';
    if (isDark) {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', '12');
      c.setAttribute('cy', '12');
      c.setAttribute('r', '4');
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41');
      themeIcon.appendChild(c);
      themeIcon.appendChild(p);
    } else {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z');
      themeIcon.appendChild(p);
    }
  }

  function applyProPillUi() {
    const pro = isPro();
    proPillBtn.classList.toggle('is-pro', pro);
    proPillBtn.classList.toggle('pro-cta-pill', !pro);
    proCheckDot.classList.toggle('is-hidden', !pro);
    proPillLabel.textContent = pro ? t('pro_active') : t('pro_cta');
  }

  function applyPresenceUi() {
    const count = Number(targetState.connectedClients) || 0;
    const connected = count > 0;
    remoteDot.classList.toggle('is-connected', connected);
    remoteStatusText.textContent = connected
      ? t('qr_connected', { count })
      : t('qr_pair');
  }

  function applyUiState() {
    const isLive = targetState.screen !== 'home' && targetState.screen !== 'media';
    const isMedia = targetState.screen === 'media';
    const isPrompter = targetState.screen === 'teleprompter';

    document.body.classList.toggle('is-live', isLive);
    document.body.classList.toggle('is-media', isMedia);
    document.body.classList.toggle('is-teleprompter', isPrompter);
    document.body.classList.toggle('is-locked', Boolean(targetState.locked));
    grainOverlay.classList.toggle('is-off', targetState.filmGrain === false);

    if (targetState.screen === 'home' || targetState.locked || proPreviewActive) {
      document.body.classList.remove('hud-open');
    }

    applyLocalizedText();
    applyThemeIcon();
    applyProPillUi();
    applyPresenceUi();
    buildHeroModeCards();
    buildQuickStrip();
    if (moreDrawerBackdrop.classList.contains('is-open')) {
      setDrawerTab(activeDrawerTab);
    }
    updateHudContents();
    applyMediaStage();
    applyTeleprompterUi();
    syncSequencer();
    syncMediaSlideshow();
    updateFocusVisuals();
  }

  function isStaticRemoteHost() {
    return typeof location !== 'undefined' &&
      (location.protocol === 'file:' || (location.hostname && location.hostname.endsWith('.github.io')));
  }

  async function renderQrInto(container, suffix) {
    if (isStaticRemoteHost()) {
      if (container === qrFrame) {
        qrUrlBox.textContent = `${t('qr_standalone_title')} — ${t('qr_standalone_desc')}`;
      }
      container.innerHTML = `<div style="padding:18px;font-size:13px;line-height:1.45;text-align:center;color:#4a4640;"><strong>${t('qr_standalone_title')}</strong><br>${t('qr_standalone_desc')}</div>`;
      return;
    }
    try {
      const res = await fetch('/api/info');
      if (!res.ok) throw new Error('offline');
      const info = await res.json();
      const base = info.remoteUrl || info.localhostRemoteUrl || new URL('./remote.html', window.location.href).href;
      const targetUrl = suffix ? `${base}${suffix}` : base;
      if (container === qrFrame) {
        qrUrlBox.innerHTML = `${targetUrl}<div style="margin-top:6px;font-size:11px;opacity:0.78;">${t('qr_wifi_tips')}</div>`;
      }
      container.innerHTML = window.AtelierQR.toSvgString(targetUrl, {
        margin: 2,
        fg: '#262523',
        bg: '#FFFFFF',
      });
    } catch {
      if (container === qrFrame) {
        qrUrlBox.textContent = `${t('qr_standalone_title')} — ${t('qr_standalone_desc')}`;
      }
      container.innerHTML = `<div style="padding:18px;font-size:13px;line-height:1.45;text-align:center;color:#4a4640;"><strong>${t('qr_standalone_title')}</strong><br>${t('qr_standalone_desc')}</div>`;
    }
  }

  function openQrModal() {
    closeMoreDrawer();
    qrBackdrop.classList.add('is-open');
    renderQrInto(qrFrame, '');
    updateFocusVisuals();
  }

  function closeQrModal() {
    qrBackdrop.classList.remove('is-open');
    updateFocusVisuals();
  }

  function isStoreChannelMode() {
    return Boolean(
      window.AtelierBilling &&
      typeof window.AtelierBilling.isStoreChannel === 'function' &&
      window.AtelierBilling.isStoreChannel()
    );
  }

  function ensureProRestoreButton() {
    if (!proBuyBtn || !proBuyBtn.parentElement) return null;
    let btn = document.getElementById('pro-restore-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'pro-restore-btn';
      btn.className = 'btn-ghost-pill';
      btn.textContent = targetState.lang === 'en' ? 'Restore Purchases' : 'Восстановить покупки';
      btn.addEventListener('click', async () => {
        if (!Billing || typeof Billing.restorePurchases !== 'function') return;
        playSubtleClick();
        proStatusNote.textContent = targetState.lang === 'en' ? 'Restoring…' : 'Восстановление…';
        try {
          const res = await Billing.restorePurchases();
          const nextTier = (res && (res.planTier || (res.subscription && res.subscription.planTier))) || '';
          if (nextTier) {
            targetState.planTier = nextTier;
            applyUiState();
          }
          proStatusNote.textContent = nextTier === 'pro'
            ? t('pro_active_note')
            : (targetState.lang === 'en' ? 'No active purchases found.' : 'Активные покупки не найдены.');
        } catch {
          proStatusNote.textContent = targetState.lang === 'en' ? 'Could not restore purchases.' : 'Не удалось восстановить покупки.';
        }
      });
      proBuyBtn.parentElement.appendChild(btn);
    } else {
      btn.textContent = targetState.lang === 'en' ? 'Restore Purchases' : 'Восстановить покупки';
    }
    return btn;
  }

  function openProModal(message) {
    closeMoreDrawer();
    const storeMode = isStoreChannelMode();
    const qrSide = proBackdrop ? proBackdrop.querySelector('.pro-qr-side') : null;
    if (qrSide) {
      qrSide.style.display = storeMode ? 'none' : '';
    }
    const restoreBtn = ensureProRestoreButton();
    if (restoreBtn) {
      restoreBtn.style.display = storeMode ? '' : 'none';
    }
    proStatusNote.textContent = message || (isPro() ? t('pro_active_note') : '');
    proModalZone = 'actions';
    proActionFocusIdx = 0;
    proBackdrop.classList.add('is-open');
    if (!storeMode) {
      renderQrInto(proQrFrame, '#upgrade');
    }
    updateFocusVisuals();
  }

  function closeProModal() {
    proBackdrop.classList.remove('is-open');
    updateFocusVisuals();
  }

  async function handlePlanActivate(planType) {
    if (!Billing) return;
    proStatusNote.textContent = targetState.lang === 'en' ? 'Activating…' : 'Активация…';
    try {
      const res = await Billing.activatePlan(planType);
      const nextTier = res.planTier || (res.subscription && res.subscription.planTier) || 'pro';
      targetState.planTier = nextTier;
      applyUiState();
      proStatusNote.textContent = nextTier === 'pro' ? t('pro_active_note') : 'OK';
      setTimeout(closeProModal, 850);
    } catch {
      targetState.planTier = 'pro';
      applyUiState();
      proStatusNote.textContent = t('pro_active_note');
      setTimeout(closeProModal, 850);
    }
  }

  // Click bindings
  moreOpenBtn.addEventListener('click', () => {
    playSubtleClick();
    openMoreDrawer('modes');
  });
  drawerCloseBtn.addEventListener('click', () => {
    playSubtleClick();
    closeMoreDrawer();
  });
  moreDrawerBackdrop.addEventListener('click', (e) => {
    if (e.target === moreDrawerBackdrop) closeMoreDrawer();
  });
  drawerTabsWrap.querySelectorAll('.drawer-tab-btn').forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      playSubtleClick();
      drawerTabFocusIdx = idx;
      setDrawerTab(btn.dataset.tab);
    });
  });
  drawerSequencerBtn.addEventListener('click', () => {
    playSubtleClick();
    if (!isPro()) {
      openProModal(t('pro_sequencer_note'));
      return;
    }
    patchServerState({ sequencerActive: !targetState.sequencerActive });
  });

  themeToggleBtn.addEventListener('click', () => {
    playSubtleClick();
    patchServerState({ theme: targetState.theme === 'dark' ? 'light' : 'dark' });
  });
  proPillBtn.addEventListener('click', () => {
    playSubtleClick();
    openProModal(isPro() ? t('pro_active_note') : '');
  });
  qrOpenBtn.addEventListener('click', openQrModal);
  hudQrBtn.addEventListener('click', openQrModal);
  qrCloseBtn.addEventListener('click', closeQrModal);
  qrBackdrop.addEventListener('click', (e) => {
    if (e.target === qrBackdrop) closeQrModal();
  });

  hudMoreBtn.addEventListener('click', () => {
    playSubtleClick();
    openMoreDrawer('modes');
  });
  hudHomeBtn.addEventListener('click', () => {
    playSubtleClick();
    patchServerState({ screen: 'home', locked: false });
  });

  previewTrialBtn.addEventListener('click', () => {
    playSubtleClick();
    stopProPreview(false);
    handlePlanActivate('trial');
  });
  previewPlansBtn.addEventListener('click', () => {
    playSubtleClick();
    stopProPreview(true);
  });
  previewExitBtn.addEventListener('click', () => {
    playSubtleClick();
    stopProPreview(false);
  });

  proCloseBtn.addEventListener('click', closeProModal);
  proBackdrop.addEventListener('click', (e) => {
    if (e.target === proBackdrop) closeProModal();
  });
  proTrialBtn.addEventListener('click', () => handlePlanActivate('trial'));
  proBuyBtn.addEventListener('click', () => handlePlanActivate(selectedPlan || 'lifetime'));

  document.querySelectorAll('#tv-plan-grid .plan-card').forEach((card, idx) => {
    card.addEventListener('click', () => {
      selectedPlan = card.dataset.plan;
      proPlanFocusIdx = idx;
      document.querySelectorAll('#tv-plan-grid .plan-card').forEach((c) => {
        c.classList.toggle('is-selected', c.dataset.plan === selectedPlan);
      });
    });
  });

  // Wake HUD gently on mouse movement
  let lastMouseMove = 0;
  window.addEventListener('mousemove', () => {
    if (
      targetState.screen === 'home' ||
      targetState.locked ||
      proPreviewActive ||
      moreDrawerBackdrop.classList.contains('is-open') ||
      qrBackdrop.classList.contains('is-open') ||
      proBackdrop.classList.contains('is-open')
    ) {
      return;
    }
    const now = performance.now();
    if (now - lastMouseMove > 220) {
      lastMouseMove = now;
      showHudTemporarily();
    }
  });

  // Deterministic D-pad Spatial Navigation (Tizen 10009, webOS 461, Escape/Backspace)
  window.addEventListener('keydown', (e) => {
    const isBack =
      e.key === 'Escape' ||
      e.key === 'Backspace' ||
      e.keyCode === 10009 ||
      e.keyCode === 461;

    // 1. Pro Modal
    if (proBackdrop.classList.contains('is-open')) {
      const plans = getProPlanButtons();
      const actions = getProActionButtons();
      if (isBack) {
        e.preventDefault();
        closeProModal();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        playSubtleClick();
        if (proModalZone === 'plans') proPlanFocusIdx = (proPlanFocusIdx + 1) % plans.length;
        else proActionFocusIdx = (proActionFocusIdx + 1) % actions.length;
        updateFocusVisuals();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playSubtleClick();
        if (proModalZone === 'plans') proPlanFocusIdx = (proPlanFocusIdx - 1 + plans.length) % plans.length;
        else proActionFocusIdx = (proActionFocusIdx - 1 + actions.length) % actions.length;
        updateFocusVisuals();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        playSubtleClick();
        proModalZone = 'plans';
        updateFocusVisuals();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        playSubtleClick();
        proModalZone = 'actions';
        updateFocusVisuals();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        playSubtleClick();
        if (proModalZone === 'plans' && plans[proPlanFocusIdx]) plans[proPlanFocusIdx].click();
        else if (actions[proActionFocusIdx]) actions[proActionFocusIdx].click();
      }
      return;
    }

    // 2. QR Modal
    if (qrBackdrop.classList.contains('is-open')) {
      if (isBack || e.key === 'Enter') {
        e.preventDefault();
        closeQrModal();
      }
      return;
    }

    // 3. 15-Second Live Pro Preview
    if (proPreviewActive) {
      const btns = getPreviewBarButtons();
      if (isBack) {
        e.preventDefault();
        playSubtleClick();
        stopProPreview(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        playSubtleClick();
        previewFocusIdx = (previewFocusIdx + 1) % btns.length;
        updateFocusVisuals();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playSubtleClick();
        previewFocusIdx = (previewFocusIdx - 1 + btns.length) % btns.length;
        updateFocusVisuals();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        playSubtleClick();
        if (btns[previewFocusIdx]) btns[previewFocusIdx].click();
      }
      return;
    }

    // 4. Secondary Menu Drawer
    if (moreDrawerBackdrop.classList.contains('is-open')) {
      if (isBack) {
        e.preventDefault();
        playSubtleClick();
        closeMoreDrawer();
        return;
      }

      if (drawerZone === 'tabs') {
        const tabs = getDrawerTabRowButtons();
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          playSubtleClick();
          drawerTabFocusIdx = (drawerTabFocusIdx + 1) % tabs.length;
          if (drawerTabFocusIdx < 3) setDrawerTab(tabs[drawerTabFocusIdx].dataset.tab);
          else updateFocusVisuals();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          playSubtleClick();
          drawerTabFocusIdx = (drawerTabFocusIdx - 1 + tabs.length) % tabs.length;
          if (drawerTabFocusIdx < 3) setDrawerTab(tabs[drawerTabFocusIdx].dataset.tab);
          else updateFocusVisuals();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          playSubtleClick();
          drawerZone = activeDrawerTab === 'presets' ? 'filter' : 'content';
          updateFocusVisuals();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          playSubtleClick();
          if (tabs[drawerTabFocusIdx]) tabs[drawerTabFocusIdx].click();
        }
        return;
      }

      if (activeDrawerTab === 'modes') {
        const cards = getDrawerModeButtons();
        const cols = 3;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          playSubtleClick();
          drawerModeFocusIdx = (drawerModeFocusIdx + 1) % cards.length;
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          playSubtleClick();
          drawerModeFocusIdx = (drawerModeFocusIdx - 1 + cards.length) % cards.length;
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          playSubtleClick();
          if (drawerModeFocusIdx + cols < cards.length) drawerModeFocusIdx += cols;
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          playSubtleClick();
          if (drawerModeFocusIdx - cols >= 0) drawerModeFocusIdx -= cols;
          else drawerZone = 'tabs';
        } else if (e.key === 'Enter') {
          e.preventDefault();
          playSubtleClick();
          if (cards[drawerModeFocusIdx]) cards[drawerModeFocusIdx].click();
          return;
        }
        updateFocusVisuals();
        return;
      }

      if (activeDrawerTab === 'presets') {
        const filters = getDrawerFilterRowButtons();
        const cards = getDrawerPresetCards();
        const cols = 3;
        if (drawerZone === 'filter') {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            playSubtleClick();
            drawerFilterFocusIdx = (drawerFilterFocusIdx + 1) % filters.length;
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            playSubtleClick();
            drawerFilterFocusIdx = (drawerFilterFocusIdx - 1 + filters.length) % filters.length;
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            playSubtleClick();
            drawerZone = 'tabs';
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            playSubtleClick();
            if (cards.length > 0) drawerZone = 'content';
          } else if (e.key === 'Enter') {
            e.preventDefault();
            playSubtleClick();
            if (filters[drawerFilterFocusIdx]) filters[drawerFilterFocusIdx].click();
            return;
          }
          updateFocusVisuals();
          return;
        }

        if (e.key === 'ArrowRight') {
          e.preventDefault();
          playSubtleClick();
          if (cards.length) drawerPresetFocusIdx = (drawerPresetFocusIdx + 1) % cards.length;
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          playSubtleClick();
          if (cards.length) drawerPresetFocusIdx = (drawerPresetFocusIdx - 1 + cards.length) % cards.length;
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          playSubtleClick();
          if (drawerPresetFocusIdx + cols < cards.length) drawerPresetFocusIdx += cols;
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          playSubtleClick();
          if (drawerPresetFocusIdx - cols >= 0) drawerPresetFocusIdx -= cols;
          else drawerZone = 'filter';
        } else if (e.key === 'Enter') {
          e.preventDefault();
          playSubtleClick();
          if (cards[drawerPresetFocusIdx]) cards[drawerPresetFocusIdx].click();
          return;
        }
        updateFocusVisuals();
        return;
      }

      if (activeDrawerTab === 'settings') {
        const rows = getDrawerSettingButtons();
        const cols = 2;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          playSubtleClick();
          drawerSettingFocusIdx = (drawerSettingFocusIdx + 1) % rows.length;
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          playSubtleClick();
          drawerSettingFocusIdx = (drawerSettingFocusIdx - 1 + rows.length) % rows.length;
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          playSubtleClick();
          if (drawerSettingFocusIdx + cols < rows.length) drawerSettingFocusIdx += cols;
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          playSubtleClick();
          if (drawerSettingFocusIdx - cols >= 0) drawerSettingFocusIdx -= cols;
          else drawerZone = 'tabs';
        } else if (e.key === 'Enter') {
          e.preventDefault();
          playSubtleClick();
          if (rows[drawerSettingFocusIdx]) rows[drawerSettingFocusIdx].click();
          return;
        }
        updateFocusVisuals();
        return;
      }
      return;
    }

    // 5. Locked screen
    if (targetState.locked) {
      if (isBack) {
        e.preventDefault();
        escTapCount += 1;
        clearTimeout(escTapTimer);
        if (escTapCount >= 2) {
          escTapCount = 0;
          patchServerState({ locked: false });
          showHudTemporarily();
          flashLockMessage(t('hud_unlocked'));
        } else {
          flashLockMessage(t('hud_locked_hint'));
          escTapTimer = setTimeout(() => { escTapCount = 0; }, 1800);
        }
      } else {
        flashLockMessage(t('hud_locked_hint'));
      }
      return;
    }

    // 6. Home (Level 1)
    if (targetState.screen === 'home') {
      const topbar = getTopbarButtons();
      const cards = getHeroCardButtons();
      const quick = getQuickStripButtons();

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        playSubtleClick();
        if (homeZone === 'topbar') topbarFocusIdx = (topbarFocusIdx + 1) % topbar.length;
        else if (homeZone === 'cards') heroFocusIdx = (heroFocusIdx + 1) % cards.length;
        else if (quick.length) quickFocusIdx = (quickFocusIdx + 1) % quick.length;
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playSubtleClick();
        if (homeZone === 'topbar') topbarFocusIdx = (topbarFocusIdx - 1 + topbar.length) % topbar.length;
        else if (homeZone === 'cards') heroFocusIdx = (heroFocusIdx - 1 + cards.length) % cards.length;
        else if (quick.length) quickFocusIdx = (quickFocusIdx - 1 + quick.length) % quick.length;
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        playSubtleClick();
        if (homeZone === 'topbar') homeZone = 'cards';
        else if (homeZone === 'cards') homeZone = 'quick';
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        playSubtleClick();
        if (homeZone === 'quick') homeZone = 'cards';
        else if (homeZone === 'cards') homeZone = 'topbar';
      } else if (e.key === 'Enter') {
        e.preventDefault();
        playSubtleClick();
        if (homeZone === 'topbar' && topbar[topbarFocusIdx]) topbar[topbarFocusIdx].click();
        else if (homeZone === 'cards' && cards[heroFocusIdx]) cards[heroFocusIdx].click();
        else if (homeZone === 'quick' && quick[quickFocusIdx]) quick[quickFocusIdx].click();
        return;
      }
      updateFocusVisuals();
      return;
    }

    // 7. Live Stage
    const hudOpen = document.body.classList.contains('hud-open');
    if (isBack) {
      e.preventDefault();
      playSubtleClick();
      if (hudOpen) {
        clearTimeout(hudTimer);
        document.body.classList.remove('hud-open');
        updateFocusVisuals();
      } else {
        patchServerState({ screen: 'home', locked: false });
      }
      return;
    }

    if (hudOpen) {
      const hudBtns = getHudFocusableButtons();
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        playSubtleClick();
        hudFocusIdx = (hudFocusIdx + 1) % hudBtns.length;
        showHudTemporarily();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playSubtleClick();
        hudFocusIdx = (hudFocusIdx - 1 + hudBtns.length) % hudBtns.length;
        showHudTemporarily();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const nextB = Math.min(100, Math.round(targetState.brightness + 5));
        patchServerState({ brightness: nextB });
        flashLockMessage(t('hud_brightness_toast', { value: nextB }));
        showHudTemporarily();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextB = Math.max(10, Math.round(targetState.brightness - 5));
        patchServerState({ brightness: nextB });
        flashLockMessage(t('hud_brightness_toast', { value: nextB }));
        showHudTemporarily();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        playSubtleClick();
        if (hudBtns[hudFocusIdx]) hudBtns[hudFocusIdx].click();
      }
      return;
    }

    // HUD closed in live mode
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      playSubtleClick();
      hudFocusIdx = 0;
      showHudTemporarily();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextB = Math.min(100, Math.round(targetState.brightness + 5));
      patchServerState({ brightness: nextB });
      flashLockMessage(t('hud_brightness_toast', { value: nextB }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextB = Math.max(10, Math.round(targetState.brightness - 5));
      patchServerState({ brightness: nextB });
      flashLockMessage(t('hud_brightness_toast', { value: nextB }));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (targetState.screen === 'vfx') {
        const order = Object.keys(VFX_COLORS);
        const next = order[(order.indexOf(targetState.vfxColor) + dir + order.length) % order.length];
        patchServerState({ vfxColor: next });
      } else if (targetState.screen === 'gobos') {
        const order = ['blinds', 'window', 'arch', 'botanical', 'prism'];
        const cur = order.indexOf(targetState.goboPattern);
        const next = order[(cur + dir + order.length) % order.length];
        patchServerState({ goboPattern: next });
      } else if (targetState.screen === 'calibrate') {
        const order = ['bars', 'grayscale', 'grid', 'solidcycle', 'safezones'];
        const cur = order.indexOf(targetState.calibratePattern || 'bars');
        const next = order[(cur + dir + order.length) % order.length];
        patchServerState({ calibratePattern: next });
      } else {
        const nextTemp = Math.max(2700, Math.min(6500, targetState.colorTemp + dir * 200));
        patchServerState({ colorTemp: nextTemp });
      }
      showHudTemporarily();
    }
  });

  // Live SSE sync
  function connectEvents() {
    const es = new EventSource('/api/events?role=tv');
    es.addEventListener('state', (ev) => {
      try {
        const incoming = JSON.parse(ev.data);
        if (proPreviewActive) {
          stopProPreview(false);
        }
        const wasLocked = targetState.locked;
        targetState = { ...targetState, ...incoming };
        applyUiState();
        if (!wasLocked && targetState.locked) {
          flashLockMessage(t('hud_locked'));
        }
        if (wasLocked && !targetState.locked) {
          flashLockMessage(t('hud_unlocked'));
          showHudTemporarily();
        }
      } catch {
        // ignore
      }
    });
    es.addEventListener('presence', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        targetState.connectedClients = data.connectedRemotes || 0;
        applyPresenceUi();
      } catch {
        // ignore
      }
    });
    es.addEventListener('media', (ev) => {
      try {
        const nextItems = JSON.parse(ev.data) || [];
        const prevActive = targetState.activeMedia;
        if (prevActive && !nextItems.some((m) => m.name === prevActive)) {
          flashLockMessage(t('media_deleted_toast'));
          targetState.activeMedia = nextItems[0] ? nextItems[0].name : null;
        }
        mediaItems = nextItems;
        applyMediaStage();
        syncMediaSlideshow();
      } catch {
        // ignore
      }
    });
    es.addEventListener('presets', (ev) => {
      try {
        userPresets = JSON.parse(ev.data) || [];
        if (moreDrawerBackdrop.classList.contains('is-open') && activeDrawerTab === 'presets') {
          buildPresetGalleryGrid();
          updateFocusVisuals();
        }
      } catch {
        // ignore
      }
    });
    es.addEventListener('teleprompter', (ev) => {
      try {
        const data = JSON.parse(ev.data) || {};
        if (typeof data.script === 'string') {
          prompterTextEl.textContent = data.script;
        }
      } catch {
        // ignore
      }
    });
    es.addEventListener('subscription', (ev) => {
      try {
        const sub = JSON.parse(ev.data) || {};
        if (sub.planTier) {
          targetState.planTier = sub.planTier;
          applyUiState();
        }
      } catch {
        // ignore
      }
    });
  }

  function renderMiniPreview(entry, tSec) {
    const mode = entry.mode;
    const previewCfg = {
      ...smoothState,
      brightness: 95,
      tintPreset:
        mode === 'backdrop' ? 'blush'
          : mode === 'sweep' ? 'mist'
          : mode === 'fill' ? 'cream'
          : mode === 'gobos' ? 'peach'
          : mode === 'ambient' ? 'lavender'
          : 'sage',
      colorTemp: mode === 'fill' ? 3500 : mode === 'sweep' ? 4600 : mode === 'gobos' ? 3900 : 4100,
      vfxColor: 'green',
      vfxMarkers: '3x3',
      vfxGain: 92,
      sweepSpeed: 28,
      sweepDual: false,
      bokehDensity: 55,
      goboPattern: 'blinds',
      goboSoftness: 46,
      goboAngle: -16,
      goboDrift: 26,
      calibratePattern: 'bars',
      ambientStyle: 'clock',
      ambientShowClock: true,
    };

    renderStudioFrame(entry.ctx, entry.canvas.width, entry.canvas.height, previewCfg, tSec, {
      forceMode: mode,
      isMini: true,
    });
  }

  // Smooth 60fps loop
  function frame(nowMs) {
    const dt = Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;
    const tSec = nowMs * 0.001;

    // Sleep Timer dim check
    const sleeping = Boolean(targetState.sleepEndsAt && Date.now() >= Number(targetState.sleepEndsAt));
    document.body.classList.toggle('is-sleeping', sleeping);

    // Smooth interpolation for sliders
    smoothState.brightness = lerp(smoothState.brightness, targetState.brightness, 0.16);
    smoothState.colorTemp = lerp(smoothState.colorTemp, targetState.colorTemp, 0.16);
    smoothState.blur = lerp(smoothState.blur, targetState.blur, 0.18);
    smoothState.vignette = lerp(smoothState.vignette, targetState.vignette ?? 18, 0.18);
    smoothState.sweepSpeed = lerp(smoothState.sweepSpeed, targetState.sweepSpeed, 0.18);
    smoothState.sweepPosition = lerp(smoothState.sweepPosition, targetState.sweepPosition ?? 50, 0.2);
    smoothState.sweepWidth = lerp(smoothState.sweepWidth, targetState.sweepWidth, 0.18);
    smoothState.sweepAngle = lerp(smoothState.sweepAngle, targetState.sweepAngle, 0.18);
    smoothState.bokehDensity = lerp(smoothState.bokehDensity, targetState.bokehDensity, 0.18);
    smoothState.fillTintMix = lerp(smoothState.fillTintMix, targetState.fillTintMix, 0.18);
    smoothState.fillRightTemp = lerp(smoothState.fillRightTemp, targetState.fillRightTemp ?? 5600, 0.16);
    smoothState.vfxGain = lerp(smoothState.vfxGain, targetState.vfxGain, 0.18);
    smoothState.goboSoftness = lerp(smoothState.goboSoftness, targetState.goboSoftness ?? 48, 0.18);
    smoothState.goboAngle = lerp(smoothState.goboAngle, targetState.goboAngle ?? -14, 0.18);
    smoothState.goboDrift = lerp(smoothState.goboDrift, targetState.goboDrift ?? 28, 0.18);
    smoothState.screen = targetState.screen;
    smoothState.theme = targetState.theme;
    smoothState.tintPreset = targetState.tintPreset;
    smoothState.fillSplit = targetState.fillSplit;
    smoothState.fillRightTint = targetState.fillRightTint;
    smoothState.sweepDual = targetState.sweepDual;
    smoothState.vfxColor = targetState.vfxColor;
    smoothState.vfxMarkers = targetState.vfxMarkers;
    smoothState.vfxMarkerOpacity = targetState.vfxMarkerOpacity ?? 55;
    smoothState.goboPattern = targetState.goboPattern;
    smoothState.calibratePattern = targetState.calibratePattern;
    smoothState.ambientStyle = targetState.ambientStyle;
    smoothState.ambientShowClock = targetState.ambientShowClock;
    smoothState.oledGuard = targetState.oledGuard;

    if (targetState.screen === 'teleprompter' && targetState.prompterPlaying && !targetState.locked) {
      const pxPerSec = 18 + (Number(targetState.prompterSpeed) || 36) * 2.1;
      const maxScroll = Math.max(0, prompterScroller.scrollHeight - window.innerHeight * 0.45);
      prompterOffsetY = Math.min(maxScroll, prompterOffsetY + pxPerSec * dt);
      applyTeleprompterUi();
    }

    if (targetState.screen !== 'home' && targetState.screen !== 'media') {
      renderStudioFrame(ctx, window.innerWidth, window.innerHeight, smoothState, tSec);
    } else if (nowMs - (frame._lastMiniMs || 0) >= 83) {
      frame._lastMiniMs = nowMs;
      homeMiniCanvases.forEach((entry) => renderMiniPreview(entry, tSec));
    }

    if (moreDrawerBackdrop.classList.contains('is-open') && activeDrawerTab === 'modes') {
      if (nowMs - (frame._lastDrawerMiniMs || 0) >= 83) {
        frame._lastDrawerMiniMs = nowMs;
        drawerMiniCanvases.forEach((entry) => renderMiniPreview(entry, tSec));
      }
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  applyUiState();
  connectEvents();

  if (Billing) {
    Billing.fetchSubscription().then((sub) => {
      if (sub && sub.planTier) {
        targetState.planTier = sub.planTier;
        applyUiState();
      }
    }).catch(() => {});
  }

  // Android TV AtelierDreamService auto-entry via #ambient hash
  if (window.location.hash === '#ambient') {
    patchServerState({ screen: 'ambient', locked: false });
  }

  requestAnimationFrame(frame);
})();
