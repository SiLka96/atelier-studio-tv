(function () {
  'use strict';

  const {
    SWATCHES,
    VFX_COLORS,
    CATEGORIES,
    BUILTIN_PRESETS,
    antiFlickerHint,
    speedLabel,
    isProPreset,
    canAccessFeature,
    parseTeleprompterCues,
  } = window.AtelierShared;
  const { renderStudioFrame } = window.AtelierRenderer;
  const Billing = window.AtelierBilling;
  const I18n = window.AtelierI18n;

  function tr(key, vars) {
    if (I18n && typeof I18n.t === 'function') {
      return I18n.t(state.lang || I18n.DEFAULT_LANG || 'ru', key, vars);
    }
    return key;
  }

  const previewCanvas = document.getElementById('remote-preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');
  const previewBadge = document.getElementById('preview-badge');
  const connDot = document.getElementById('conn-dot');
  const connLabel = document.getElementById('conn-label');
  const remoteProPill = document.getElementById('remote-pro-pill');
  const remoteLangSwitch = document.getElementById('remote-lang-switch');
  const remoteProBanner = document.getElementById('remote-pro-banner');
  const remoteProBannerTitle = document.getElementById('remote-pro-banner-title');
  const remoteProBannerSub = document.getElementById('remote-pro-banner-sub');
  const remoteProBannerCta = document.getElementById('remote-pro-banner-cta');
  const sweepDualRow = document.getElementById('sweep-dual-row');
  const fillSplitRow = document.getElementById('fill-split-row');
  const sequencerRow = document.getElementById('sequencer-row');
  const studioControls = document.getElementById('studio-controls');
  const vfxControls = document.getElementById('vfx-controls');
  const teleprompterControls = document.getElementById('teleprompter-controls');
  const calibrateControls = document.getElementById('calibrate-controls');
  const swatchRow = document.getElementById('swatch-row');
  const fillRightSwatchRow = document.getElementById('fill-right-swatch-row');
  const fillSplitToggle = document.getElementById('fill-split-toggle');
  const fillSplitPanel = document.getElementById('fill-split-panel');
  const sweepDualToggle = document.getElementById('sweep-dual-toggle');
  const goboPatternChips = document.getElementById('gobo-pattern-chips');
  const ambientStyleChips = document.getElementById('ambient-style-chips');
  const ambientClockToggle = document.getElementById('ambient-clock-toggle');
  const sleepTimerChips = document.getElementById('sleep-timer-chips');
  const sleepStatusVal = document.getElementById('val-sleep-status');
  const calibratePatternChips = document.getElementById('calibrate-pattern-chips');
  const vfxColorChips = document.getElementById('vfx-color-chips');
  const vfxMarkerChips = document.getElementById('vfx-marker-chips');
  const prompterScriptInput = document.getElementById('prompter-script-input');
  const prompterStatsBar = document.getElementById('prompter-stats-bar');
  const prompterCueList = document.getElementById('prompter-cue-list');
  const prompterPrevCueBtn = document.getElementById('prompter-prev-cue-btn');
  const prompterNextCueBtn = document.getElementById('prompter-next-cue-btn');
  const prompterSendBtn = document.getElementById('prompter-send-btn');
  const prompterPlayBtn = document.getElementById('prompter-play-btn');
  const prompterResetBtn = document.getElementById('prompter-reset-btn');
  const prompterMirrorToggle = document.getElementById('prompter-mirror-toggle');
  const flickerText = document.getElementById('flicker-text');
  const hzToggleBtn = document.getElementById('hz-toggle-btn');
  const lockBtn = document.getElementById('lock-btn');
  const homeBtn = document.getElementById('home-btn');
  const themeBtn = document.getElementById('theme-btn');
  const oledToggle = document.getElementById('oled-toggle');
  const grainToggle = document.getElementById('grain-toggle');
  const soundToggle = document.getElementById('sound-toggle');
  const sequencerToggle = document.getElementById('sequencer-toggle');
  const mediaInput = document.getElementById('media-file-input');
  const uploadHint = document.getElementById('upload-hint');
  const mediaListEl = document.getElementById('media-list');
  const fitCoverBtn = document.getElementById('fit-cover-btn');
  const fitContainBtn = document.getElementById('fit-contain-btn');
  const fitMatteBtn = document.getElementById('fit-matte-btn');
  const showMediaBtn = document.getElementById('show-media-btn');
  const presetNameInput = document.getElementById('preset-name-input');
  const presetSaveBtn = document.getElementById('preset-save-btn');
  const exportPresetsBtn = document.getElementById('export-presets-btn');
  const importPresetsInput = document.getElementById('import-presets-input');
  const remoteCategoryStrip = document.getElementById('remote-category-strip');
  const savedPresetsGrid = document.getElementById('saved-presets-grid');

  // Upgrade Sheet
  const upgradeBackdrop = document.getElementById('upgrade-sheet-backdrop');
  const upgradeCloseBtn = document.getElementById('upgrade-close-btn');
  const upgradeStatusNote = document.getElementById('upgrade-status-note');
  const promoCodeInput = document.getElementById('promo-code-input');
  const promoRedeemBtn = document.getElementById('promo-redeem-btn');
  const remoteTrialBtn = document.getElementById('remote-trial-btn');
  const remoteBuySelectedBtn = document.getElementById('remote-buy-selected-btn');
  const sandboxTierLabel = document.getElementById('sandbox-tier-label');
  const sandboxSwitchBtn = document.getElementById('sandbox-switch-btn');
  const sandboxResetBtn = document.getElementById('sandbox-reset-btn');

  const pinGateBanner = document.getElementById('pin-gate-banner');
  const pinGateTitle = document.getElementById('pin-gate-title');
  const pinGateForm = document.getElementById('pin-gate-form');
  const pinGateInput = document.getElementById('pin-gate-input');
  const pinGateSubmit = document.getElementById('pin-gate-submit');
  const pinGateError = document.getElementById('pin-gate-error');
  const sequencerSourceChips = document.getElementById('sequencer-source-chips');
  const mediaSlideshowChips = document.getElementById('media-slideshow-chips');

  let state = {
    screen: 'home',
    theme: 'light',
    lang: 'ru',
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
    filmGrain: false,
    hzMode: 50,
    oledGuard: true,
    soundClick: false,
    planTier: 'free',
    mediaFit: 'cover',
    mediaSlideshowSec: 0,
    activeMedia: null,
    activePresetId: 'morning-mist',
  };

  let mediaItems = [];
  let userPresets = [];
  let activeCategory = 'all';
  let selectedPlan = 'annual';
  let isDragging = false;
  let pendingPatch = {};
  let flushTimer = null;

  function isPro() {
    return state.planTier === 'pro';
  }

  function haptic() {
    if (navigator.vibrate) navigator.vibrate(8);
  }

  function normalizePresetConfig(cfg) {
    if (window.AtelierShared && typeof window.AtelierShared.normalizePresetConfig === 'function') {
      return window.AtelierShared.normalizePresetConfig(cfg);
    }
    const out = { ...(cfg || {}) };
    if (out.goboPattern === 'foliage') out.goboPattern = 'botanical';
    if (out.calPattern && !out.calibratePattern) {
      out.calibratePattern = out.calPattern === 'smpte' ? 'bars' : out.calPattern;
    } else if (out.calibratePattern === 'smpte') {
      out.calibratePattern = 'bars';
    }
    delete out.calPattern;
    if (typeof out.grainEnabled === 'boolean' && typeof out.filmGrain !== 'boolean') {
      out.filmGrain = out.grainEnabled;
    }
    delete out.grainEnabled;
    if (out.fillSplitTemp && !out.fillRightTemp) {
      out.fillRightTemp = out.fillSplitTemp;
    }
    return out;
  }

  function isStoreChannelMode() {
    return Boolean(
      window.AtelierBilling &&
      typeof window.AtelierBilling.isStoreChannel === 'function' &&
      window.AtelierBilling.isStoreChannel()
    );
  }

  function ensureRemoteRestoreButton() {
    if (!upgradeStatusNote || !upgradeStatusNote.parentElement) return null;
    let btn = document.getElementById('remote-restore-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'remote-restore-btn';
      btn.className = 'btn-ghost-pill';
      btn.style.width = '100%';
      btn.style.marginBottom = '10px';
      btn.textContent = state.lang === 'en' ? 'Restore Purchases' : 'Восстановить покупки';
      btn.addEventListener('click', () => {
        if (!Billing || typeof Billing.restorePurchases !== 'function') return;
        applySubscriptionAction(
          () => Billing.restorePurchases(),
          state.lang === 'en' ? 'Purchases restored.' : 'Покупки восстановлены.'
        );
      });
      upgradeStatusNote.parentElement.insertBefore(btn, upgradeStatusNote);
    } else {
      btn.textContent = state.lang === 'en' ? 'Restore Purchases' : 'Восстановить покупки';
    }
    return btn;
  }

  function applyStorePaywallCompliance() {
    const storeMode = isStoreChannelMode();
    const promoRow = promoCodeInput ? promoCodeInput.closest('.preset-save-row') : null;
    if (promoRow) promoRow.style.display = storeMode ? 'none' : '';
    const sandboxFooter = upgradeBackdrop ? upgradeBackdrop.querySelector('.sandbox-footer') : null;
    if (sandboxFooter) sandboxFooter.style.display = storeMode ? 'none' : '';
    if (remoteBuySelectedBtn) {
      remoteBuySelectedBtn.textContent = storeMode
        ? (state.lang === 'en' ? 'Subscribe / Buy Selected Plan' : 'Оформить выбранный тариф')
        : 'Activate Selected Plan (Sandbox)';
    }
    const restoreBtn = ensureRemoteRestoreButton();
    if (restoreBtn) {
      restoreBtn.style.display = storeMode ? '' : 'none';
    }
  }

  function openUpgradeSheet(message) {
    applyStorePaywallCompliance();
    upgradeStatusNote.textContent = message || '';
    upgradeBackdrop.classList.add('is-open');
  }

  function closeUpgradeSheet() {
    upgradeBackdrop.classList.remove('is-open');
  }

  function queuePatch(patch, immediate) {
    state = { ...state, ...patch };
    renderControls();
    pendingPatch = { ...pendingPatch, ...patch };
    if (immediate) {
      flushPatch();
      return;
    }
    if (!flushTimer) {
      flushTimer = setTimeout(flushPatch, 35);
    }
  }

  function flushPatch() {
    clearTimeout(flushTimer);
    flushTimer = null;
    const body = pendingPatch;
    pendingPatch = {};
    if (Object.keys(body).length === 0) return;
    fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(async (res) => {
      if (res.status === 401) {
        showPinGate();
        return;
      }
      if (res.status === 402) {
        const data = await res.json().catch(() => ({}));
        openUpgradeSheet(data.error || 'Upgrade to Atelier Pro to unlock this feature.');
      }
    }).catch(() => {
      connDot.classList.remove('is-connected');
      connLabel.textContent = 'Reconnecting…';
    });
  }

  function buildChipGroup(container, items, datasetKey, onPick) {
    container.textContent = '';
    items.forEach(([id, label]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-pill-btn';
      btn.dataset[datasetKey] = id;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        haptic();
        onPick(id);
      });
      container.appendChild(btn);
    });
  }

  function buildStaticChips() {
    swatchRow.textContent = '';
    fillRightSwatchRow.textContent = '';
    Object.values(SWATCHES).forEach((sw) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.dataset.swatch = sw.id;
      btn.title = sw.label;
      btn.style.background = sw.dot;
      btn.addEventListener('click', () => {
        haptic();
        const nextScreen = state.screen === 'home' || state.screen === 'vfx' || state.screen === 'calibrate' || state.screen === 'teleprompter'
          ? 'sweep'
          : state.screen;
        queuePatch({ tintPreset: sw.id, screen: nextScreen, activePresetId: null }, true);
      });
      swatchRow.appendChild(btn);

      const rbtn = document.createElement('button');
      rbtn.type = 'button';
      rbtn.className = 'swatch-btn';
      rbtn.dataset.rightSwatch = sw.id;
      rbtn.title = `Right: ${sw.label}`;
      rbtn.style.background = sw.dot;
      rbtn.addEventListener('click', () => {
        haptic();
        queuePatch({ fillRightTint: sw.id, screen: 'fill' }, true);
      });
      fillRightSwatchRow.appendChild(rbtn);
    });

    buildChipGroup(
      vfxColorChips,
      Object.values(VFX_COLORS).map((c) => [c.id, c.label]),
      'vfxColor',
      (id) => queuePatch({ vfxColor: id, screen: 'vfx' }, true)
    );

    buildChipGroup(
      vfxMarkerChips,
      [
        ['none', 'None'],
        ['3x3', '3×3'],
        ['5x5', '5×5'],
        ['corners', 'Corners'],
        ['reels916', 'Reels 9:16'],
      ],
      'marker',
      (id) => queuePatch({ vfxMarkers: id, screen: 'vfx' }, true)
    );

    buildChipGroup(
      goboPatternChips,
      [
        ['blinds', 'Blinds'],
        ['window', 'Window'],
        ['arch', 'Arch'],
        ['botanical', 'Botanical'],
        ['prism', 'Prism'],
      ],
      'goboPattern',
      (id) => queuePatch({ goboPattern: id, screen: 'gobos' }, true)
    );

    buildChipGroup(
      calibratePatternChips,
      [
        ['bars', 'SMPTE Bars'],
        ['grayscale', 'Grayscale'],
        ['grid', 'Geometry Grid'],
        ['solidcycle', 'Dead-Pixel Cycle'],
        ['safezones', 'Safe Zones'],
      ],
      'calibratePattern',
      (id) => queuePatch({ calibratePattern: id, screen: 'calibrate' }, true)
    );

    buildChipGroup(
      ambientStyleChips,
      [
        ['clock', 'Clock'],
        ['passepartout', 'Passe-partout'],
        ['minimal', 'Minimal'],
      ],
      'ambientStyle',
      (id) => queuePatch({ ambientStyle: id, screen: 'ambient' }, true)
    );

    buildChipGroup(
      sleepTimerChips,
      [
        ['0', 'Off'],
        ['15', '15m'],
        ['30', '30m'],
        ['60', '60m'],
        ['120', '120m'],
      ],
      'sleepMin',
      (minsStr) => {
        const mins = Number(minsStr);
        queuePatch({ sleepEndsAt: mins > 0 ? Date.now() + mins * 60000 : null }, true);
      }
    );

    remoteCategoryStrip.textContent = '';
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-pill-btn' + (activeCategory === cat.id ? ' is-active' : '');
      btn.dataset.cat = cat.id;
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        haptic();
        activeCategory = cat.id;
        remoteCategoryStrip.querySelectorAll('.mini-pill-btn').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.cat === activeCategory);
        });
        renderSavedPresets();
      });
      remoteCategoryStrip.appendChild(btn);
    });
  }

  function renderControls() {
    const pro = isPro();
    const lang = state.lang === 'en' ? 'en' : 'ru';
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-theme', state.theme === 'dark' ? 'dark' : 'light');
    themeBtn.textContent = state.theme === 'dark' ? 'Light Menu' : 'Dark Menu';

    if (remoteLangSwitch) {
      remoteLangSwitch.querySelectorAll('button[data-lang]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.lang === lang);
      });
    }

    if (remoteProBanner) {
      remoteProBanner.classList.toggle('is-hidden', pro);
      if (remoteProBannerTitle) remoteProBannerTitle.textContent = tr('remote_pro_banner_title');
      if (remoteProBannerSub) remoteProBannerSub.textContent = tr('remote_pro_banner_sub');
      if (remoteProBannerCta) remoteProBannerCta.textContent = tr('remote_pro_banner_cta');
    }

    remoteProPill.classList.toggle('is-pro', pro);
    remoteProPill.textContent = pro ? 'PRO ✓' : 'Pro';
    sandboxTierLabel.textContent = `Current tier: ${pro ? 'Pro' : 'Free'}`;

    document.querySelectorAll('[data-pro-dot]').forEach((dot) => {
      dot.classList.toggle('is-hidden', pro);
    });
    document.querySelectorAll('[data-pro-tag]').forEach((tag) => {
      tag.classList.toggle('is-hidden', pro);
    });

    if (sweepDualRow) sweepDualRow.classList.toggle('is-pro-row', !pro);
    if (fillSplitRow) fillSplitRow.classList.toggle('is-pro-row', !pro);
    if (sequencerRow) sequencerRow.classList.toggle('is-pro-row', !pro);

    document.querySelectorAll('.remote-seg-btn').forEach((btn) => {
      const mode = btn.dataset.mode;
      btn.classList.toggle('is-active', mode === state.screen);
      if (mode === 'gobos' || mode === 'teleprompter') {
        btn.classList.toggle('is-pro-mode', !pro);
      }
    });

    const isVfx = state.screen === 'vfx';
    const isPrompter = state.screen === 'teleprompter';
    const isCal = state.screen === 'calibrate';
    const showStudio = !isVfx && !isPrompter && !isCal;

    studioControls.classList.toggle('is-hidden', !showStudio);
    vfxControls.classList.toggle('is-hidden', !isVfx);
    teleprompterControls.classList.toggle('is-hidden', !isPrompter);
    calibrateControls.classList.toggle('is-hidden', !isCal);
    swatchRow.classList.toggle('is-hidden', !showStudio);

    document.querySelectorAll('.mode-only').forEach((el) => {
      const target = el.dataset.for;
      const show = state.screen === target || (state.screen === 'home' && target === 'sweep');
      el.classList.toggle('is-hidden', !show);
    });

    const badgeMap = {
      home: 'HOME',
      backdrop: 'BACKDROP',
      sweep: 'LIGHT SWEEP',
      fill: 'FILL LIGHT',
      vfx: 'VFX KEY',
      gobos: 'GOBOS',
      teleprompter: 'PROMPTER',
      calibrate: 'CALIBRATE',
      ambient: 'AMBIENT',
      media: 'MY MEDIA',
    };
    previewBadge.textContent = state.locked ? 'LOCKED' : badgeMap[state.screen] || 'LIVE';

    const mapSlider = (id, val, text) => {
      const sl = document.getElementById(`sl-${id}`);
      const out = document.getElementById(`val-${id}`);
      if (sl && !isDragging) sl.value = String(val);
      if (out) out.textContent = text;
    };

    mapSlider('brightness', state.brightness, `${state.brightness}%`);
    mapSlider('colorTemp', state.colorTemp, `${state.colorTemp}K`);
    mapSlider('blur', state.blur, `${state.blur}%`);
    mapSlider('bokehDensity', state.bokehDensity, `${state.bokehDensity}%`);
    mapSlider('vignette', state.vignette ?? 18, `${state.vignette ?? 18}%`);
    mapSlider('sweepSpeed', state.sweepSpeed, state.sweepSpeed <= 0 ? 'Freeze' : speedLabel(state.sweepSpeed));
    mapSlider('sweepPosition', state.sweepPosition ?? 50, `${state.sweepPosition ?? 50}%`);
    mapSlider('sweepWidth', state.sweepWidth, `${state.sweepWidth}%`);
    mapSlider('sweepAngle', state.sweepAngle, `${state.sweepAngle}°`);
    mapSlider('fillTintMix', state.fillTintMix, `${state.fillTintMix}%`);
    mapSlider('fillRightTemp', state.fillRightTemp ?? 5600, `${state.fillRightTemp ?? 5600}K`);
    mapSlider('goboSoftness', state.goboSoftness ?? 48, `${state.goboSoftness ?? 48}%`);
    mapSlider('goboAngle', state.goboAngle ?? -14, `${state.goboAngle ?? -14}°`);
    mapSlider('goboDrift', state.goboDrift ?? 28, `${state.goboDrift ?? 28}%`);
    mapSlider('vfxGain', state.vfxGain, `${state.vfxGain}%`);
    mapSlider('vfxMarkerOpacity', state.vfxMarkerOpacity ?? 55, `${state.vfxMarkerOpacity ?? 55}%`);
    mapSlider('prompterSpeed', state.prompterSpeed ?? 36, `${state.prompterSpeed ?? 36}%`);
    mapSlider('prompterFontSize', state.prompterFontSize ?? 46, `${state.prompterFontSize ?? 46}px`);
    mapSlider('sequencerIntervalSec', state.sequencerIntervalSec ?? 15, `${state.sequencerIntervalSec ?? 15}s`);

    sweepDualToggle.classList.toggle('is-on', Boolean(state.sweepDual));
    fillSplitToggle.classList.toggle('is-on', Boolean(state.fillSplit));
    fillSplitPanel.classList.toggle('is-hidden', !state.fillSplit);
    ambientClockToggle.classList.toggle('is-on', state.ambientShowClock !== false);
    prompterPlayBtn.textContent = state.prompterPlaying ? 'Pause' : 'Play';
    prompterMirrorToggle.classList.toggle('is-on', Boolean(state.prompterMirror));
    sequencerToggle.classList.toggle('is-on', Boolean(state.sequencerActive));

    if (state.sleepEndsAt) {
      const rem = Math.max(0, Math.round((Number(state.sleepEndsAt) - Date.now()) / 60000));
      sleepStatusVal.textContent = rem > 0 ? `${rem}m left` : 'Dimmed';
    } else {
      sleepStatusVal.textContent = 'Off';
    }

    swatchRow.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.swatch === state.tintPreset);
    });
    fillRightSwatchRow.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.rightSwatch === (state.fillRightTint || 'mist'));
    });
    vfxColorChips.querySelectorAll('.mini-pill-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.vfxColor === state.vfxColor);
    });
    vfxMarkerChips.querySelectorAll('.mini-pill-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.marker === state.vfxMarkers);
    });
    goboPatternChips.querySelectorAll('.mini-pill-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.goboPattern === (state.goboPattern || 'blinds'));
    });
    calibratePatternChips.querySelectorAll('.mini-pill-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.calibratePattern === (state.calibratePattern || 'bars'));
    });
    ambientStyleChips.querySelectorAll('.mini-pill-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.ambientStyle === (state.ambientStyle || 'clock'));
    });

    flickerText.textContent = `Anti-flicker · ${state.hzMode} Hz · ${antiFlickerHint(state.hzMode)}`;
    hzToggleBtn.textContent = `${state.hzMode} Hz`;

    lockBtn.textContent = state.locked ? 'Unlock TV & Show HUD' : 'Lock TV & Hide UI';
    oledToggle.classList.toggle('is-on', Boolean(state.oledGuard));
    grainToggle.classList.toggle('is-on', Boolean(state.filmGrain));
    soundToggle.classList.toggle('is-on', Boolean(state.soundClick));
    fitCoverBtn.classList.toggle('is-active', state.mediaFit === 'cover');
    fitContainBtn.classList.toggle('is-active', state.mediaFit === 'contain');
    fitMatteBtn.classList.toggle('is-active', state.mediaFit === 'matte');
    fitMatteBtn.classList.toggle('is-pro-pill', !pro);

    if (sequencerSourceChips) {
      const curSrc = state.sequencerSource || 'all';
      sequencerSourceChips.querySelectorAll('[data-seq-source]').forEach((btn) => {
        const src = btn.getAttribute('data-seq-source');
        btn.classList.toggle('is-active', src === curSrc);
        if (src === 'all') btn.textContent = tr('seq_source_all');
        if (src === 'favorites') btn.textContent = tr('seq_source_favorites');
        if (src === 'user') btn.textContent = tr('seq_source_user');
      });
    }
    if (mediaSlideshowChips) {
      const curSec = String(Number(state.mediaSlideshowSec) || 0);
      mediaSlideshowChips.querySelectorAll('[data-slideshow-sec]').forEach((btn) => {
        const sec = btn.getAttribute('data-slideshow-sec');
        btn.classList.toggle('is-active', sec === curSec);
        if (sec === '0') btn.textContent = tr('media_slideshow_off');
      });
    }
    const lblOpacity = document.getElementById('lbl-vfxMarkerOpacity');
    if (lblOpacity) lblOpacity.textContent = tr('vfx_marker_opacity_label');
    const lblSeqSrc = document.getElementById('lbl-sequencerSource');
    if (lblSeqSrc) lblSeqSrc.textContent = tr('seq_source_label');
    const lblSlide = document.getElementById('lbl-mediaSlideshowSec');
    if (lblSlide) lblSlide.textContent = tr('media_slideshow_label');
    if (prompterPrevCueBtn) prompterPrevCueBtn.textContent = tr('prompter_prev_cue');
    if (prompterNextCueBtn) prompterNextCueBtn.textContent = tr('prompter_next_cue');
    if (pinGateTitle) pinGateTitle.textContent = tr('pin_title');
    if (pinGateInput) pinGateInput.placeholder = tr('pin_placeholder');
    if (pinGateSubmit) pinGateSubmit.textContent = tr('pin_submit');
    renderPrompterCues();
  }

  function formatMmSs(totalSec) {
    const s = Math.max(0, Math.round(Number(totalSec) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function renderPrompterCues() {
    if (!prompterStatsBar && !prompterCueList) return;
    const script = prompterScriptInput ? (prompterScriptInput.value || '') : '';
    const parsed = typeof parseTeleprompterCues === 'function'
      ? parseTeleprompterCues(script)
      : { cues: [], wordCount: 0, estimatedSeconds: 0 };
    if (prompterStatsBar) {
      prompterStatsBar.textContent = `${tr('prompter_words', { count: parsed.wordCount })} · ${formatMmSs(parsed.estimatedSeconds)}`;
    }
    if (prompterCueList) {
      prompterCueList.textContent = '';
      const activeIdx = Number(state.prompterCueIndex) || 0;
      (parsed.cues || []).forEach((cue, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'prompter-cue-btn' + (idx === activeIdx ? ' is-active' : '');
        btn.textContent = cue.title;
        btn.addEventListener('click', () => {
          haptic();
          queuePatch({
            prompterCueIndex: idx,
            prompterJumpSeq: (state.prompterJumpSeq || 0) + 1,
          }, true);
        });
        prompterCueList.appendChild(btn);
      });
    }
  }

  function showPinGate(message) {
    if (!pinGateBanner) return;
    pinGateBanner.classList.remove('is-hidden');
    if (pinGateError) {
      if (message) {
        pinGateError.textContent = message;
        pinGateError.classList.remove('is-hidden');
      } else {
        pinGateError.classList.add('is-hidden');
      }
    }
  }

  function hidePinGate() {
    if (!pinGateBanner) return;
    pinGateBanner.classList.add('is-hidden');
    if (pinGateError) pinGateError.classList.add('is-hidden');
  }

  function toggleFavoritePreset(presetId) {
    if (!presetId) return;
    const favs = new Set(Array.isArray(state.favoritePresets) ? state.favoritePresets : []);
    if (favs.has(presetId)) {
      favs.delete(presetId);
    } else {
      favs.add(presetId);
    }
    const nextFavs = Array.from(favs).slice(0, 64);
    queuePatch({ favoritePresets: nextFavs }, true);
    renderSavedPresets();
  }

  function renderMediaList() {
    mediaListEl.textContent = '';
    mediaItems.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'media-item' + (state.activeMedia === item.name && state.screen === 'media' ? ' is-active' : '');

      const name = document.createElement('span');
      name.className = 'media-item-name';
      name.textContent = item.name;
      name.addEventListener('click', () => {
        haptic();
        queuePatch({ activeMedia: item.name, screen: 'media' }, true);
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'mini-pill-btn';
      del.textContent = 'Remove';
      del.addEventListener('click', () => {
        fetch(`/api/media/${encodeURIComponent(item.name)}`, { method: 'DELETE' }).catch(() => {});
      });

      row.appendChild(name);
      row.appendChild(del);
      mediaListEl.appendChild(row);
    });
  }

  function renderSavedPresets() {
    savedPresetsGrid.textContent = '';
    const all = [
      ...BUILTIN_PRESETS.map((p) => ({ ...p, builtin: true })),
      ...userPresets.map((p) => ({ ...p, category: p.category || 'editorial', tier: 'free', builtin: false })),
    ];

    const filtered = all.filter((p) => {
      if (activeCategory === 'all') return true;
      if (activeCategory === 'free') return !isProPreset(p);
      return p.category === activeCategory;
    });

    filtered.forEach((preset) => {
      const btn = document.createElement('button');
      const presetLocked = isProPreset(preset) && !isPro();
      btn.type = 'button';
      btn.className = 'mini-pill-btn'
        + (state.activePresetId === preset.id ? ' is-active' : '')
        + (presetLocked ? ' is-pro-pill' : '');

      if (preset.swatch) {
        const dot = document.createElement('span');
        dot.className = 'preset-chip-swatch';
        dot.style.background = preset.swatch;
        btn.appendChild(dot);
      }

      const txt = document.createElement('span');
      txt.textContent = preset.builtin ? preset.name : `${preset.name} ×`;
      btn.appendChild(txt);

      if (presetLocked) {
        const badge = document.createElement('span');
        badge.className = 'pro-badge';
        badge.textContent = '✦ PRO';
        btn.appendChild(badge);
      }

      const isFav = Array.isArray(state.favoritePresets) && state.favoritePresets.includes(preset.id);
      const favBtn = document.createElement('span');
      favBtn.className = 'preset-fav-btn' + (isFav ? ' is-fav' : '');
      favBtn.setAttribute('role', 'button');
      favBtn.setAttribute('aria-label', isFav ? tr('fav_remove') : tr('fav_add'));
      favBtn.textContent = isFav ? '★' : '☆';
      favBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        haptic();
        toggleFavoritePreset(preset.id);
      });
      btn.appendChild(favBtn);

      btn.addEventListener('click', () => {
        haptic();
        if (isProPreset(preset) && !isPro()) {
          openUpgradeSheet(`"${preset.name}" requires Atelier Pro.`);
          return;
        }
        const cfg = normalizePresetConfig(preset.config);
        queuePatch({ ...cfg, activePresetId: preset.id }, true);
      });

      if (!preset.builtin) {
        btn.title = 'Tap to apply · Right-click to delete';
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          fetch(`/api/presets/${encodeURIComponent(preset.id)}`, { method: 'DELETE' }).catch(() => {});
        });
      }
      savedPresetsGrid.appendChild(btn);
    });
  }

  // Bind 8-mode segmented buttons
  document.querySelectorAll('.remote-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic();
      const mode = btn.dataset.mode;
      if (!canAccessFeature(mode, state.planTier)) {
        openUpgradeSheet(`Unlock ${btn.textContent.trim()} mode with Atelier Pro.`);
        return;
      }
      queuePatch({ screen: mode }, true);
    });
  });

  // Bind sliders
  [
    'brightness', 'colorTemp', 'blur', 'bokehDensity', 'vignette',
    'sweepSpeed', 'sweepPosition', 'sweepWidth', 'sweepAngle',
    'fillTintMix', 'fillRightTemp',
    'goboSoftness', 'goboAngle', 'goboDrift',
    'vfxGain', 'prompterSpeed', 'prompterFontSize', 'sequencerIntervalSec',
  ].forEach((key) => {
    const sl = document.getElementById(`sl-${key}`);
    if (!sl) return;
    sl.addEventListener('pointerdown', () => { isDragging = true; });
    sl.addEventListener('pointerup', () => { isDragging = false; flushPatch(); });
    sl.addEventListener('pointercancel', () => { isDragging = false; });
    sl.addEventListener('input', () => {
      const num = Number(sl.value);
      const patch = { [key]: num };
      if (!['prompterSpeed', 'prompterFontSize', 'sequencerIntervalSec'].includes(key)) {
        patch.activePresetId = null;
      }
      if (state.screen === 'home' && !['vfxGain', 'prompterSpeed', 'prompterFontSize', 'sequencerIntervalSec'].includes(key)) {
        patch.screen = 'sweep';
      }
      queuePatch(patch, false);
    });
  });

  sweepDualToggle.addEventListener('click', () => {
    haptic();
    if (!isPro() && !state.sweepDual) {
      openUpgradeSheet(tr('pro_dual_note'));
      return;
    }
    queuePatch({ sweepDual: !state.sweepDual }, true);
  });

  fillSplitToggle.addEventListener('click', () => {
    haptic();
    if (!isPro() && !state.fillSplit) {
      openUpgradeSheet(tr('pro_split_note'));
      return;
    }
    queuePatch({ fillSplit: !state.fillSplit }, true);
  });

  ambientClockToggle.addEventListener('click', () => {
    haptic();
    queuePatch({ ambientShowClock: state.ambientShowClock === false }, true);
  });

  prompterSendBtn.addEventListener('click', async () => {
    haptic();
    const script = prompterScriptInput.value || '';
    try {
      await fetch('/api/teleprompter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script }),
      });
      queuePatch({ screen: 'teleprompter' }, true);
    } catch {
      // ignore
    }
  });

  prompterPlayBtn.addEventListener('click', () => {
    haptic();
    queuePatch({ prompterPlaying: !state.prompterPlaying }, true);
  });

  prompterResetBtn.addEventListener('click', () => {
    haptic();
    queuePatch({ prompterResetSeq: (state.prompterResetSeq || 0) + 1 }, true);
  });

  prompterMirrorToggle.addEventListener('click', () => {
    haptic();
    queuePatch({ prompterMirror: !state.prompterMirror }, true);
  });

  if (prompterScriptInput) {
    prompterScriptInput.addEventListener('input', () => renderPrompterCues());
  }

  function jumpRelativeCue(delta) {
    const script = prompterScriptInput ? (prompterScriptInput.value || '') : '';
    const parsed = typeof parseTeleprompterCues === 'function'
      ? parseTeleprompterCues(script)
      : { cues: [] };
    const total = (parsed.cues || []).length;
    if (total === 0) {
      queuePatch({ prompterResetSeq: (state.prompterResetSeq || 0) + 1 }, true);
      return;
    }
    const cur = Number(state.prompterCueIndex) || 0;
    const nextIdx = Math.max(0, Math.min(total - 1, cur + delta));
    queuePatch({
      prompterCueIndex: nextIdx,
      prompterJumpSeq: (state.prompterJumpSeq || 0) + 1,
    }, true);
  }

  if (prompterPrevCueBtn) {
    prompterPrevCueBtn.addEventListener('click', () => {
      haptic();
      jumpRelativeCue(-1);
    });
  }

  if (prompterNextCueBtn) {
    prompterNextCueBtn.addEventListener('click', () => {
      haptic();
      jumpRelativeCue(1);
    });
  }

  const slVfxOpacity = document.getElementById('sl-vfxMarkerOpacity');
  if (slVfxOpacity) {
    slVfxOpacity.addEventListener('input', () => {
      const v = Math.max(15, Math.min(100, Number(slVfxOpacity.value) || 55));
      state.vfxMarkerOpacity = v;
      const valEl = document.getElementById('val-vfxMarkerOpacity');
      if (valEl) valEl.textContent = `${v}%`;
      queuePatch({ vfxMarkerOpacity: v }, false);
    });
  }

  if (sequencerSourceChips) {
    sequencerSourceChips.querySelectorAll('[data-seq-source]').forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic();
        const src = btn.getAttribute('data-seq-source') || 'all';
        queuePatch({ sequencerSource: src }, true);
      });
    });
  }

  if (mediaSlideshowChips) {
    mediaSlideshowChips.querySelectorAll('[data-slideshow-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic();
        const sec = Number(btn.getAttribute('data-slideshow-sec')) || 0;
        queuePatch({ mediaSlideshowSec: sec }, true);
      });
    });
  }

  if (pinGateForm) {
    pinGateForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const pin = pinGateInput ? pinGateInput.value.trim() : '';
      if (!pin) return;
      try {
        const res = await fetch('/api/pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          if (pinGateInput) pinGateInput.value = '';
          hidePinGate();
          refreshRemoteState();
        } else if (res.status === 429) {
          showPinGate(tr('pin_rate_limited', { sec: data.retryAfter || 60 }));
        } else {
          showPinGate(tr('pin_error'));
        }
      } catch {
        showPinGate(tr('pin_error'));
      }
    });
  }

  fetch('/api/info', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((info) => {
      if (info && info.pinRequired) {
        showPinGate();
      }
    })
    .catch(() => {});

  sequencerToggle.addEventListener('click', () => {
    haptic();
    if (!isPro() && !state.sequencerActive) {
      openUpgradeSheet(tr('pro_sequencer_note'));
      return;
    }
    queuePatch({ sequencerActive: !state.sequencerActive }, true);
  });

  hzToggleBtn.addEventListener('click', () => {
    haptic();
    queuePatch({ hzMode: state.hzMode === 50 ? 60 : 50 }, true);
  });
  lockBtn.addEventListener('click', () => {
    haptic();
    queuePatch({ locked: !state.locked }, true);
  });
  homeBtn.addEventListener('click', () => {
    haptic();
    queuePatch({ screen: 'home', locked: false }, true);
  });
  themeBtn.addEventListener('click', () => {
    haptic();
    queuePatch({ theme: state.theme === 'dark' ? 'light' : 'dark' }, true);
  });
  oledToggle.addEventListener('click', () => {
    haptic();
    queuePatch({ oledGuard: !state.oledGuard }, true);
  });
  grainToggle.addEventListener('click', () => {
    haptic();
    queuePatch({ filmGrain: !state.filmGrain }, true);
  });
  soundToggle.addEventListener('click', () => {
    haptic();
    queuePatch({ soundClick: !state.soundClick }, true);
  });

  fitCoverBtn.addEventListener('click', () => queuePatch({ mediaFit: 'cover' }, true));
  fitContainBtn.addEventListener('click', () => queuePatch({ mediaFit: 'contain' }, true));
  fitMatteBtn.addEventListener('click', () => {
    if (!isPro()) {
      openUpgradeSheet(tr('pro_matte_note'));
      return;
    }
    queuePatch({ mediaFit: 'matte' }, true);
  });
  showMediaBtn.addEventListener('click', () => queuePatch({ screen: 'media' }, true));

  mediaInput.addEventListener('change', async () => {
    const file = mediaInput.files && mediaInput.files[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      uploadHint.textContent = 'File is larger than 25 MB limit.';
      return;
    }
    uploadHint.textContent = `Uploading ${file.name}…`;
    try {
      const res = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 402 || data.code === 'PRO_REQUIRED') {
        uploadHint.textContent = 'Free tier supports 1 media file.';
        openUpgradeSheet(data.error || 'Upgrade to Atelier Pro for unlimited media uploads.');
      } else if (!res.ok) {
        uploadHint.textContent = data.error || 'Upload failed.';
      } else {
        uploadHint.textContent = `Sent to TV · ${file.name}`;
      }
    } catch {
      uploadHint.textContent = 'Network error during upload.';
    } finally {
      mediaInput.value = '';
    }
  });

  presetSaveBtn.addEventListener('click', async () => {
    const name = presetNameInput.value.trim();
    if (!name) return;
    haptic();
    try {
      const res = await fetch('/api/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, config: state }),
      });
      if (res.status === 402) {
        const data = await res.json().catch(() => ({}));
        openUpgradeSheet(data.error || 'Upgrade to Atelier Pro for unlimited saved presets.');
        return;
      }
      presetNameInput.value = '';
    } catch {
      // ignore
    }
  });

  exportPresetsBtn.addEventListener('click', () => {
    haptic();
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), presets: userPresets }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'atelier-presets.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  importPresetsInput.addEventListener('change', async () => {
    const file = importPresetsInput.files && importPresetsInput.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.presets) ? parsed.presets : []);
      for (const p of list) {
        if (!p || !p.name || !p.config) continue;
        await fetch('/api/presets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: p.name, config: p.config }),
        });
      }
    } catch {
      // ignore invalid json
    } finally {
      importPresetsInput.value = '';
    }
  });

  // Upgrade sheet & banner events
  remoteProPill.addEventListener('click', () => openUpgradeSheet());
  if (remoteProBanner) {
    remoteProBanner.addEventListener('click', () => {
      haptic();
      openUpgradeSheet();
    });
  }
  if (remoteLangSwitch) {
    remoteLangSwitch.querySelectorAll('button[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic();
        const nextLang = btn.dataset.lang === 'en' ? 'en' : 'ru';
        if (state.lang !== nextLang) {
          queuePatch({ lang: nextLang }, true);
        }
      });
    });
  }
  upgradeCloseBtn.addEventListener('click', closeUpgradeSheet);
  upgradeBackdrop.addEventListener('click', (e) => {
    if (e.target === upgradeBackdrop) closeUpgradeSheet();
  });

  document.querySelectorAll('#remote-plan-grid .plan-card').forEach((card) => {
    card.addEventListener('click', () => {
      selectedPlan = card.dataset.plan;
      document.querySelectorAll('#remote-plan-grid .plan-card').forEach((c) => {
        c.classList.toggle('is-selected', c.dataset.plan === selectedPlan);
      });
    });
  });

  async function applySubscriptionAction(actionFn, okMsg) {
    upgradeStatusNote.textContent = 'Updating…';
    try {
      const res = await actionFn();
      const tier = res.planTier || (res.subscription && res.subscription.planTier);
      if (tier) state.planTier = tier;
      renderControls();
      renderSavedPresets();
      upgradeStatusNote.textContent = okMsg || (isPro() ? 'Atelier Pro is active.' : 'Switched to Free tier.');
    } catch {
      upgradeStatusNote.textContent = 'Could not update subscription right now.';
    }
  }

  remoteTrialBtn.addEventListener('click', () => {
    if (!Billing) return;
    applySubscriptionAction(() => Billing.activatePlan('trial'), '7-day free trial started.');
  });

  remoteBuySelectedBtn.addEventListener('click', () => {
    if (!Billing) return;
    applySubscriptionAction(() => Billing.activatePlan(selectedPlan), `Atelier Pro (${selectedPlan}) activated.`);
  });

  promoRedeemBtn.addEventListener('click', () => {
    if (!Billing || isStoreChannelMode()) return;
    const code = promoCodeInput.value.trim();
    if (!code) {
      upgradeStatusNote.textContent = 'Enter a license or promo code.';
      return;
    }
    applySubscriptionAction(() => Billing.redeemCode(code), 'License redeemed · Atelier Pro active.');
  });

  sandboxSwitchBtn.addEventListener('click', () => {
    if (!Billing) return;
    if (isPro()) applySubscriptionAction(() => Billing.resetToFree(), 'Sandbox switched to Free.');
    else applySubscriptionAction(() => Billing.activatePlan('lifetime'), 'Sandbox switched to Pro.');
  });

  sandboxResetBtn.addEventListener('click', () => {
    if (!Billing) return;
    applySubscriptionAction(() => Billing.resetToFree(), 'Reset to Free tier.');
  });

  let activeEventSource = null;

  function connectEvents() {
    if (activeEventSource) {
      try { activeEventSource.close(); } catch {}
      activeEventSource = null;
    }
    const es = new EventSource('/api/events?role=remote');
    activeEventSource = es;
    es.onopen = () => {
      connDot.classList.add('is-connected');
      connLabel.textContent = 'Studio TV · Live';
    };
    es.onerror = () => {
      connDot.classList.remove('is-connected');
      connLabel.textContent = 'Reconnecting…';
    };
    es.addEventListener('state', (ev) => {
      try {
        const incoming = normalizePresetConfig(JSON.parse(ev.data));
        if (!isDragging) {
          state = { ...state, ...incoming };
          renderControls();
          renderMediaList();
          renderSavedPresets();
        }
      } catch {
        // ignore
      }
    });
    es.addEventListener('media', (ev) => {
      try {
        mediaItems = JSON.parse(ev.data) || [];
        renderMediaList();
      } catch {
        // ignore
      }
    });
    es.addEventListener('presets', (ev) => {
      try {
        userPresets = JSON.parse(ev.data) || [];
        renderSavedPresets();
      } catch {
        // ignore
      }
    });
    es.addEventListener('teleprompter', (ev) => {
      try {
        const data = JSON.parse(ev.data) || {};
        if (typeof data.script === 'string' && document.activeElement !== prompterScriptInput) {
          prompterScriptInput.value = data.script;
          renderPrompterCues();
        }
      } catch {
        // ignore
      }
    });
    es.addEventListener('subscription', (ev) => {
      try {
        const sub = JSON.parse(ev.data) || {};
        if (sub.planTier) {
          state.planTier = sub.planTier;
          renderControls();
          renderSavedPresets();
        }
      } catch {
        // ignore
      }
    });
  }

  function loop(nowMs) {
    const previewMode = state.screen === 'home' || state.screen === 'media' ? 'sweep' : state.screen;
    renderStudioFrame(previewCtx, previewCanvas.width, previewCanvas.height, state, nowMs * 0.001, {
      forceMode: previewMode,
      isMini: true,
    });
    requestAnimationFrame(loop);
  }

  function syncCalibrationControls() {
    const profileBtns = document.querySelectorAll('[data-panel-profile]');
    const curProfile = state.panelProfile || 'neutral';
    profileBtns.forEach((btn) => {
      const p = btn.getAttribute('data-panel-profile');
      btn.classList.toggle('is-active', p === curProfile);
      const labelKey = p === 'warm_oled' ? 'panel_profile_warm_oled' : (p === 'cool_led' ? 'panel_profile_cool_led' : 'panel_profile_neutral');
      if (I18N) btn.textContent = I18N.t(state.lang || 'ru', labelKey);
    });
    const slTempOff = document.getElementById('sl-tempOffsetK');
    const valTempOff = document.getElementById('val-tempOffsetK');
    if (slTempOff && valTempOff) {
      const v = Number(state.tempOffsetK) || 0;
      slTempOff.value = String(v);
      valTempOff.textContent = (v > 0 ? `+${v}K` : `${v}K`);
    }
    const slGm = document.getElementById('sl-greenMagentaShift');
    const valGm = document.getElementById('val-greenMagentaShift');
    if (slGm && valGm) {
      const v = Number(state.greenMagentaShift) || 0;
      slGm.value = String(v);
      valGm.textContent = (v > 0 ? `+${v}` : `${v}`);
    }
    const slSpill = document.getElementById('sl-vfxSpillBorder');
    const valSpill = document.getElementById('val-vfxSpillBorder');
    if (slSpill && valSpill) {
      const v = Number(state.vfxSpillBorder) || 0;
      slSpill.value = String(v);
      valSpill.textContent = `${v}%`;
    }
    if (I18N) {
      const lg = state.lang || 'ru';
      const lblCal = document.getElementById('lbl-panel-cal-title');
      if (lblCal) lblCal.textContent = I18N.t(lg, 'panel_cal_title');
      const lblTemp = document.getElementById('lbl-tempOffsetK');
      if (lblTemp) lblTemp.textContent = I18N.t(lg, 'temp_offset_label');
      const lblGm = document.getElementById('lbl-greenMagentaShift');
      if (lblGm) lblGm.textContent = I18N.t(lg, 'gm_shift_label');
      const lblSpill = document.getElementById('lbl-vfxSpillBorder');
      if (lblSpill) lblSpill.textContent = I18N.t(lg, 'vfx_spill_label');
    }
  }

  function bindCalibrationControls() {
    document.querySelectorAll('[data-panel-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextProfile = btn.getAttribute('data-panel-profile') || 'neutral';
        state.panelProfile = nextProfile;
        syncCalibrationControls();
        patchState({ panelProfile: nextProfile }, true);
      });
    });
    const slTempOff = document.getElementById('sl-tempOffsetK');
    if (slTempOff) {
      slTempOff.addEventListener('input', () => {
        const v = Number(slTempOff.value) || 0;
        state.tempOffsetK = v;
        const valEl = document.getElementById('val-tempOffsetK');
        if (valEl) valEl.textContent = v > 0 ? `+${v}K` : `${v}K`;
        patchState({ tempOffsetK: v }, false);
      });
    }
    const slGm = document.getElementById('sl-greenMagentaShift');
    if (slGm) {
      slGm.addEventListener('input', () => {
        const v = Number(slGm.value) || 0;
        state.greenMagentaShift = v;
        const valEl = document.getElementById('val-greenMagentaShift');
        if (valEl) valEl.textContent = v > 0 ? `+${v}` : `${v}`;
        patchState({ greenMagentaShift: v }, false);
      });
    }
    const slSpill = document.getElementById('sl-vfxSpillBorder');
    if (slSpill) {
      slSpill.addEventListener('input', () => {
        const v = Number(slSpill.value) || 0;
        state.vfxSpillBorder = v;
        const valEl = document.getElementById('val-vfxSpillBorder');
        if (valEl) valEl.textContent = `${v}%`;
        patchState({ vfxSpillBorder: v }, false);
      });
    }
  }

  function refreshRemoteState() {
    fetch('/api/state', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((incoming) => {
        if (incoming && typeof incoming === 'object') {
          state = { ...state, ...normalizePresetConfig(incoming) };
          renderControls();
          syncCalibrationControls();
          renderMediaList();
          renderSavedPresets();
        }
      })
      .catch(() => {});
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      connectEvents();
      refreshRemoteState();
    }
  });
  window.addEventListener('online', () => {
    connectEvents();
    refreshRemoteState();
  });

  buildStaticChips();
  bindCalibrationControls();
  renderControls();
  syncCalibrationControls();
  renderSavedPresets();
  connectEvents();

  if (Billing) {
    Billing.fetchSubscription().then((sub) => {
      if (sub && sub.planTier) {
        state.planTier = sub.planTier;
        renderControls();
        renderSavedPresets();
      }
    }).catch(() => {});
  }

  if (window.location.hash === '#upgrade') {
    openUpgradeSheet();
  }

  requestAnimationFrame(loop);
})();
