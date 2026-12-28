(function (global) {
  'use strict';

  const SWATCHES = {
    cream: {
      id: 'cream',
      label: 'Warm Cream',
      dot: '#F3E7D2',
      a: [243, 231, 210],
      b: [236, 214, 189],
      c: [250, 244, 232],
    },
    blush: {
      id: 'blush',
      label: 'Dusty Blush',
      dot: '#E6CAC4',
      a: [238, 212, 204],
      b: [226, 194, 188],
      c: [245, 236, 230],
    },
    sage: {
      id: 'sage',
      label: 'Pale Sage',
      dot: '#CBD5C6',
      a: [206, 218, 200],
      b: [228, 231, 222],
      c: [188, 204, 190],
    },
    mist: {
      id: 'mist',
      label: 'Mist Blue',
      dot: '#C5D5E0',
      a: [232, 213, 194],
      b: [246, 241, 233],
      c: [193, 211, 224],
    },
    lavender: {
      id: 'lavender',
      label: 'Lavender Fog',
      dot: '#D8D2DF',
      a: [216, 210, 223],
      b: [235, 229, 234],
      c: [199, 210, 224],
    },
    stone: {
      id: 'stone',
      label: 'Warm Stone',
      dot: '#BCB8B1',
      a: [212, 208, 201],
      b: [188, 184, 177],
      c: [236, 233, 227],
    },
    peach: {
      id: 'peach',
      label: 'Soft Peach',
      dot: '#E9CBB8',
      a: [240, 210, 190],
      b: [232, 196, 172],
      c: [248, 234, 222],
    },
    matcha: {
      id: 'matcha',
      label: 'Muted Matcha',
      dot: '#C3CCB8',
      a: [198, 209, 186],
      b: [220, 225, 210],
      c: [179, 192, 168],
    },
  };

  const VFX_COLORS = {
    green: { id: 'green', label: 'Green', rgb: [57, 169, 107], marker: 'rgba(26, 86, 52, 0.58)' },
    blue: { id: 'blue', label: 'Blue', rgb: [44, 105, 179], marker: 'rgba(18, 48, 92, 0.62)' },
    black: { id: 'black', label: 'Matte Black', rgb: [12, 12, 13], marker: 'rgba(235, 232, 226, 0.36)' },
    white: { id: 'white', label: 'Studio White', rgb: [245, 244, 240], marker: 'rgba(42, 40, 38, 0.38)' },
    grey18: { id: 'grey18', label: '18% Grey', rgb: [119, 119, 119], marker: 'rgba(235, 232, 226, 0.42)' },
  };

  const PANEL_PROFILES = {
    neutral: { tempOffsetK: 0, gm: 0 },
    warm_oled: { tempOffsetK: 250, gm: -6 },
    cool_led: { tempOffsetK: -300, gm: 5 },
  };

  const MODES = [
    { id: 'backdrop', title: 'Backdrop', subtitle: 'Soft scenes & bokeh', badge: null, freeAllowed: true },
    { id: 'sweep', title: 'Light Sweep', subtitle: 'Product reflections', badge: null, freeAllowed: true },
    { id: 'fill', title: 'Fill Light', subtitle: '2700–6500K matte panel', badge: null, freeAllowed: true },
    { id: 'vfx', title: 'VFX Key', subtitle: 'Chroma & markers', badge: null, freeAllowed: true },
    { id: 'gobos', title: 'Window & Gobos', subtitle: 'Shadow patterns & sun', badge: 'PRO', freeAllowed: false },
    { id: 'teleprompter', title: 'Teleprompter', subtitle: 'Script sync & mirror', badge: 'PRO', freeAllowed: false },
    { id: 'calibrate', title: 'Calibrate', subtitle: 'SMPTE, grid & safe zones', badge: null, freeAllowed: true },
    { id: 'ambient', title: 'Ambient', subtitle: 'Gallery clock & timer', badge: null, freeAllowed: true },
  ];

  const CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'free', label: 'Free' },
    { id: 'product', label: 'Product' },
    { id: 'light', label: 'Light' },
    { id: 'editorial', label: 'Editorial' },
    { id: 'gobos', label: 'Gobos' },
    { id: 'vfx', label: 'VFX' },
    { id: 'ambient', label: 'Ambient' },
    { id: 'calibration', label: 'Calibration' },
  ];

  const BUILTIN_PRESETS = [
    // --- FREE (10) ---
    {
      id: 'pearl-4800',
      name: 'Pearl 4800K',
      category: 'light',
      tier: 'free',
      swatch: '#EFE6D8',
      config: { screen: 'fill', brightness: 90, colorTemp: 4800, tintPreset: 'cream', fillTintMix: 12 },
    },
    {
      id: 'morning-mist',
      name: 'Morning Mist',
      category: 'product',
      tier: 'free',
      swatch: '#CBD8E2',
      config: { screen: 'sweep', brightness: 84, colorTemp: 4200, tintPreset: 'mist', sweepSpeed: 32, sweepWidth: 40, sweepAngle: 32 },
    },
    {
      id: 'warm-ceramic',
      name: 'Warm Ceramic',
      category: 'editorial',
      tier: 'free',
      swatch: '#E8D5C1',
      config: { screen: 'backdrop', brightness: 80, colorTemp: 3400, tintPreset: 'blush', blur: 70, bokehDensity: 52 },
    },
    {
      id: 'studio-blue',
      name: 'Studio Blue',
      category: 'editorial',
      tier: 'free',
      swatch: '#C2D3E1',
      config: { screen: 'backdrop', brightness: 76, colorTemp: 5800, tintPreset: 'mist', blur: 64, bokehDensity: 40 },
    },
    {
      id: 'soft-cream',
      name: 'Soft Cream 3200K',
      category: 'light',
      tier: 'free',
      swatch: '#F3E7D2',
      config: { screen: 'fill', brightness: 88, colorTemp: 3200, tintPreset: 'cream', fillTintMix: 18 },
    },
    {
      id: 'golden-glaze',
      name: 'Golden Glaze',
      category: 'product',
      tier: 'free',
      swatch: '#E8D2B8',
      config: { screen: 'sweep', brightness: 86, colorTemp: 3600, tintPreset: 'peach', sweepSpeed: 24, sweepWidth: 44, sweepAngle: 28 },
    },
    {
      id: 'sage-linen',
      name: 'Sage Linen',
      category: 'editorial',
      tier: 'free',
      swatch: '#CBD5C6',
      config: { screen: 'backdrop', brightness: 78, colorTemp: 5000, tintPreset: 'sage', blur: 68, bokehDensity: 36 },
    },
    {
      id: 'chroma-green-clean',
      name: 'Chroma Green',
      category: 'vfx',
      tier: 'free',
      swatch: '#39A96B',
      config: { screen: 'vfx', brightness: 92, vfxColor: 'green', vfxMarkers: '3x3', vignette: 0 },
    },
    {
      id: 'smpte-reference',
      name: 'SMPTE Bars',
      category: 'calibration',
      tier: 'free',
      swatch: '#777777',
      config: { screen: 'calibrate', brightness: 80, calibratePattern: 'bars' },
    },
    {
      id: 'alabaster-clock',
      name: 'Alabaster Clock',
      category: 'ambient',
      tier: 'free',
      swatch: '#EAE7E1',
      config: { screen: 'ambient', brightness: 62, theme: 'light', tintPreset: 'cream', ambientStyle: 'clock', ambientShowClock: true },
    },

    // --- PRO (16) ---
    {
      id: 'silk-daylight-6000',
      name: 'Silk Daylight 6000K',
      category: 'light',
      tier: 'pro',
      swatch: '#E6ECF2',
      config: { screen: 'fill', brightness: 95, colorTemp: 6000, tintPreset: 'mist', fillTintMix: 8 },
    },
    {
      id: 'split-sunset-panel',
      name: 'Split Sunset Panel',
      category: 'light',
      tier: 'pro',
      swatch: '#E8C5B0',
      config: { screen: 'fill', brightness: 90, colorTemp: 3100, tintPreset: 'peach', fillSplit: true, fillRightTemp: 5600, fillTintMix: 22 },
    },
    {
      id: 'peach-amber-key',
      name: 'Peach Amber Key',
      category: 'light',
      tier: 'pro',
      swatch: '#E9CBB8',
      config: { screen: 'fill', brightness: 86, colorTemp: 2900, tintPreset: 'peach', fillTintMix: 28 },
    },
    {
      id: 'dual-chrome-sweep',
      name: 'Dual Chrome Sweep',
      category: 'product',
      tier: 'pro',
      swatch: '#D4D9DE',
      config: { screen: 'sweep', brightness: 92, colorTemp: 5400, tintPreset: 'stone', sweepSpeed: 40, sweepWidth: 26, sweepAngle: 42, sweepDual: true },
    },
    {
      id: 'velvet-matcha-rim',
      name: 'Velvet Matcha Rim',
      category: 'product',
      tier: 'pro',
      swatch: '#C3CCB8',
      config: { screen: 'sweep', brightness: 82, colorTemp: 4700, tintPreset: 'matcha', sweepSpeed: 28, sweepWidth: 36, sweepAngle: 18, sweepDual: true },
    },
    {
      id: 'obsidian-glass-sweep',
      name: 'Obsidian Glass',
      category: 'product',
      tier: 'pro',
      swatch: '#575450',
      config: { screen: 'sweep', brightness: 74, colorTemp: 6200, tintPreset: 'stone', sweepSpeed: 18, sweepWidth: 22, sweepAngle: 52, theme: 'dark' },
    },
    {
      id: 'blush-atelier',
      name: 'Blush Atelier',
      category: 'editorial',
      tier: 'pro',
      swatch: '#E6CAC4',
      config: { screen: 'backdrop', brightness: 82, colorTemp: 3700, tintPreset: 'blush', blur: 78, bokehDensity: 60 },
    },
    {
      id: 'lavender-velvet',
      name: 'Lavender Velvet',
      category: 'editorial',
      tier: 'pro',
      swatch: '#D8D2DF',
      config: { screen: 'backdrop', brightness: 78, colorTemp: 5200, tintPreset: 'lavender', blur: 72, bokehDensity: 48 },
    },
    {
      id: 'stone-gallery',
      name: 'Stone Gallery',
      category: 'editorial',
      tier: 'pro',
      swatch: '#BCB8B1',
      config: { screen: 'backdrop', brightness: 75, colorTemp: 4500, tintPreset: 'stone', blur: 82, bokehDensity: 24 },
    },
    {
      id: 'venetian-morning',
      name: 'Venetian Morning',
      category: 'gobos',
      tier: 'pro',
      swatch: '#EADAC2',
      config: { screen: 'gobos', brightness: 86, colorTemp: 4100, tintPreset: 'cream', goboPattern: 'blinds', goboAngle: 22, goboSoftness: 46 },
    },
    {
      id: 'monstera-afternoon',
      name: 'Monstera Afternoon',
      category: 'gobos',
      tier: 'pro',
      swatch: '#CFD6C5',
      config: { screen: 'gobos', brightness: 80, colorTemp: 3500, tintPreset: 'sage', goboPattern: 'botanical', goboAngle: 14, goboSoftness: 58 },
    },
    {
      id: 'arch-window-dusk',
      name: 'Arch Window Dusk',
      category: 'gobos',
      tier: 'pro',
      swatch: '#E2C9BA',
      config: { screen: 'gobos', brightness: 76, colorTemp: 3000, tintPreset: 'peach', goboPattern: 'arch', goboAngle: 0, goboSoftness: 40 },
    },
    {
      id: 'chroma-blue-markers',
      name: 'Chroma Blue + Track',
      category: 'vfx',
      tier: 'pro',
      swatch: '#2C69B3',
      config: { screen: 'vfx', brightness: 92, vfxColor: 'blue', vfxMarkers: '3x3', vignette: 0 },
    },
    {
      id: 'neutral-grey-18',
      name: '18% Exposure Grey',
      category: 'vfx',
      tier: 'pro',
      swatch: '#777777',
      config: { screen: 'vfx', brightness: 85, vfxColor: 'grey18', vfxMarkers: 'none', vignette: 0 },
    },
    {
      id: 'midnight-pomodoro',
      name: 'Charcoal Focus Timer',
      category: 'ambient',
      tier: 'pro',
      swatch: '#2E2C29',
      config: { screen: 'ambient', brightness: 48, theme: 'dark', tintPreset: 'stone', ambientStyle: 'clock', sleepTimerMinutes: 30 },
    },
    {
      id: 'cinema-safe-grid',
      name: 'Cinema Safe Grid',
      category: 'calibration',
      tier: 'pro',
      swatch: '#A7A39C',
      config: { screen: 'calibrate', brightness: 76, calibratePattern: 'grid' },
    },
  ];

  const SEQUENCER_SOURCES = ['all', 'user', 'favorites'];

  const FREE_ALLOWED_FEATURES = new Set([
    'backdrop',
    'sweep',
    'fill',
    'vfx',
    'calibrate',
    'ambient',
    'home',
    'media',
    'gobos_window_demo',
    'teleprompter_preview',
  ]);

  const PRO_ONLY_FEATURES = new Set([
    'gobos',
    'teleprompter',
    'sequencer',
    'media_matte',
    'unlimited_media',
    'unlimited_presets',
    'fill_split',
    'sweep_dual',
    'presets_export',
  ]);

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  /** Accurate Tanner Helland Kelvin (2700–6500K) to RGB conversion with optional panel calibration. */
  function kelvinToRgb(kelvin, opts) {
    let effKelvin = Number(kelvin);
    if (!Number.isFinite(effKelvin)) effKelvin = 4800;
    let gmShift = 0;

    if (opts && typeof opts === 'object') {
      const profileKey = opts.panelProfile;
      const profile = profileKey && PANEL_PROFILES[profileKey] ? PANEL_PROFILES[profileKey] : PANEL_PROFILES.neutral;
      const manualTempOffset = clampNum(opts.tempOffsetK, -500, 500, 0);
      const manualGm = clampNum(opts.greenMagentaShift, -50, 50, 0);
      effKelvin += profile.tempOffsetK + manualTempOffset;
      gmShift = profile.gm + manualGm;
    }

    const temp = Math.max(1000, Math.min(12000, effKelvin)) / 100;
    let r, g, b;
    if (temp <= 66) {
      r = 255;
      g = 99.4708025861 * Math.log(temp) - 161.1195681661;
      b = temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
    } else {
      r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
      g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
      b = 255;
    }

    if (gmShift !== 0) {
      // Negative = greener, positive = magenta (reduce green, lift R/B gently)
      g -= gmShift * 1.1;
      r += gmShift * 0.45;
      b += gmShift * 0.45;
    }

    return [
      Math.max(0, Math.min(255, Math.round(r))),
      Math.max(0, Math.min(255, Math.round(g))),
      Math.max(0, Math.min(255, Math.round(b))),
    ];
  }

  function normalizePresetConfig(cfg) {
    const src = cfg && typeof cfg === 'object' ? Object.assign({}, cfg) : {};
    // Legacy aliases -> canonical names
    if (src.calibratePattern === undefined && src.calPattern !== undefined) {
      src.calibratePattern = src.calPattern;
    }
    if (src.filmGrain === undefined && src.grainEnabled !== undefined) {
      src.filmGrain = Boolean(src.grainEnabled);
    }
    delete src.calPattern;
    delete src.grainEnabled;

    if (src.brightness !== undefined) src.brightness = clampNum(src.brightness, 5, 100, 85);
    if (src.colorTemp !== undefined) src.colorTemp = clampNum(src.colorTemp, 2700, 6500, 4800);
    if (src.fillRightTemp !== undefined) src.fillRightTemp = clampNum(src.fillRightTemp, 2700, 6500, 5600);
    if (src.fillTintMix !== undefined) src.fillTintMix = clampNum(src.fillTintMix, 0, 100, 12);
    if (src.blur !== undefined) src.blur = clampNum(src.blur, 0, 100, 68);
    if (src.bokehDensity !== undefined) src.bokehDensity = clampNum(src.bokehDensity, 0, 100, 40);
    if (src.vignette !== undefined) src.vignette = clampNum(src.vignette, 0, 100, 0);
    if (src.sweepSpeed !== undefined) src.sweepSpeed = clampNum(src.sweepSpeed, 0, 100, 28);
    if (src.sweepWidth !== undefined) src.sweepWidth = clampNum(src.sweepWidth, 5, 100, 36);
    if (src.sweepAngle !== undefined) src.sweepAngle = clampNum(src.sweepAngle, -90, 90, 30);
    if (src.goboAngle !== undefined) src.goboAngle = clampNum(src.goboAngle, -90, 90, 15);
    if (src.goboSoftness !== undefined) src.goboSoftness = clampNum(src.goboSoftness, 0, 100, 48);

    // Calibration & VFX fields
    src.panelProfile = (src.panelProfile && PANEL_PROFILES[src.panelProfile]) ? src.panelProfile : 'neutral';
    src.tempOffsetK = clampNum(src.tempOffsetK, -500, 500, 0);
    src.greenMagentaShift = clampNum(src.greenMagentaShift, -50, 50, 0);
    src.filmGrain = Boolean(src.filmGrain);
    if (src.vfxMarkerSize !== undefined) src.vfxMarkerSize = clampNum(src.vfxMarkerSize, 8, 96, 28);
    if (src.vfxMarkerOpacity !== undefined) src.vfxMarkerOpacity = clampNum(src.vfxMarkerOpacity, 15, 100, 55);
    if (src.vfxColor && !VFX_COLORS[src.vfxColor]) src.vfxColor = 'green';
    if (src.tintPreset && !SWATCHES[src.tintPreset]) src.tintPreset = 'cream';

    // Sequencer, Favorites & Media Slideshow
    if (src.sequencerSource !== undefined) {
      src.sequencerSource = SEQUENCER_SOURCES.indexOf(src.sequencerSource) >= 0 ? src.sequencerSource : 'all';
    }
    if (src.favoritePresets !== undefined) {
      const rawFavs = Array.isArray(src.favoritePresets) ? src.favoritePresets : [];
      const seenFavs = new Set();
      const cleanFavs = [];
      for (let i = 0; i < rawFavs.length && cleanFavs.length < 64; i += 1) {
        const id = typeof rawFavs[i] === 'string' ? rawFavs[i].trim() : '';
        if (id && !seenFavs.has(id)) {
          seenFavs.add(id);
          cleanFavs.push(id);
        }
      }
      src.favoritePresets = cleanFavs;
    }
    if (src.mediaSlideshowSec !== undefined) {
      src.mediaSlideshowSec = clampNum(src.mediaSlideshowSec, 0, 300, 0);
    }

    return src;
  }

  function resolveSequencerPool(builtinPresets, userPresets, favoriteIds, source, isPro) {
    const builtins = Array.isArray(builtinPresets) ? builtinPresets : [];
    const users = Array.isArray(userPresets) ? userPresets : [];
    const srcKey = SEQUENCER_SOURCES.indexOf(source) >= 0 ? source : 'all';
    const allowPro = Boolean(isPro);

    function filterEligible(list) {
      const out = [];
      for (let i = 0; i < list.length; i += 1) {
        const p = list[i];
        if (!p || typeof p !== 'object') continue;
        const screen = p.config && p.config.screen;
        if (screen === 'teleprompter' || screen === 'calibrate') continue;
        if (!allowPro && p.tier === 'pro') continue;
        out.push(p);
      }
      return out;
    }

    let candidate;
    if (srcKey === 'user') {
      candidate = users;
    } else if (srcKey === 'favorites') {
      const favSet = new Set(Array.isArray(favoriteIds) ? favoriteIds : []);
      const seenIds = new Set();
      const combined = [];
      const allLists = [builtins, users];
      for (let l = 0; l < allLists.length; l += 1) {
        const arr = allLists[l];
        for (let i = 0; i < arr.length; i += 1) {
          const item = arr[i];
          if (!item || typeof item !== 'object' || !item.id || seenIds.has(item.id)) continue;
          seenIds.add(item.id);
          if (favSet.has(item.id)) combined.push(item);
        }
      }
      candidate = combined;
    } else {
      candidate = builtins;
    }

    const resolved = filterEligible(candidate);
    if (resolved.length > 0) return resolved;
    return filterEligible(builtins);
  }

  function parseTeleprompterCues(script, wpm) {
    const text = typeof script === 'string' ? script : '';
    const rate = Number.isFinite(Number(wpm)) && Number(wpm) > 0 ? Number(wpm) : 130;
    const cues = [];
    const lines = text.split(/\r?\n/);
    let charOffset = 0;

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed.startsWith('#')) {
        const title = trimmed.replace(/^#+\s*/, '').trim() || 'Section';
        cues.push({ index: cues.length, title, charOffset, lineIndex: i });
      } else {
        const pauseMatch = /\[PAUSE\]/i.exec(line);
        if (pauseMatch) {
          cues.push({
            index: cues.length,
            title: 'Pause',
            charOffset: charOffset + pauseMatch.index,
            lineIndex: i,
          });
        }
        const cueRe = /\[CUE:\s*([^\]]+)\]/gi;
        let m;
        while ((m = cueRe.exec(line)) !== null) {
          cues.push({
            index: cues.length,
            title: m[1].trim() || 'Cue',
            charOffset: charOffset + m.index,
            lineIndex: i,
          });
        }
      }
      charOffset += line.length + 1;
    }

    const stripped = text.replace(/\[PAUSE\]|\[CUE:[^\]]*\]/gi, ' ').trim();
    const wordCount = stripped ? stripped.split(/\s+/).filter(Boolean).length : 0;
    const estimatedSeconds = wordCount > 0 ? Math.round((wordCount / rate) * 60) : 0;

    return { cues, wordCount, estimatedSeconds };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixRgb(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t)),
    ];
  }

  function rgbCss(rgb, alpha) {
    if (alpha === undefined) return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
  }

  function antiFlickerHint(hz) {
    return hz === 60
      ? 'Set shutter 1/60s or 1/125s'
      : 'Set shutter 1/50s or 1/100s';
  }

  function speedLabel(v) {
    if (v <= 5) return 'Still';
    if (v <= 38) return 'Slow';
    if (v <= 72) return 'Calm';
    return 'Flow';
  }

  function isProPreset(preset) {
    return Boolean(preset && preset.tier === 'pro');
  }

  function canAccessFeature(featureId, planTier) {
    if (planTier === 'pro') return true;
    if (PRO_ONLY_FEATURES.has(featureId)) return false;
    if (FREE_ALLOWED_FEATURES.has(featureId)) return true;
    return false;
  }

  const api = {
    SWATCHES,
    VFX_COLORS,
    PANEL_PROFILES,
    MODES,
    CATEGORIES,
    BUILTIN_PRESETS,
    SEQUENCER_SOURCES,
    kelvinToRgb,
    normalizePresetConfig,
    resolveSequencerPool,
    parseTeleprompterCues,
    lerp,
    mixRgb,
    rgbCss,
    antiFlickerHint,
    speedLabel,
    isProPreset,
    canAccessFeature,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.AtelierShared = api;
})(typeof window !== 'undefined' ? window : globalThis);
