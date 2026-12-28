(function (global) {
  'use strict';

  const shared = global.AtelierShared || {};
  const SHARED_SWATCHES = shared.SWATCHES || {};
  const SHARED_VFX = shared.VFX_COLORS || {};

  const FALLBACK_SWATCHES = {
    cream: { id: 'cream', a: [243, 231, 210], b: [236, 214, 189], c: [250, 244, 232] },
    blush: { id: 'blush', a: [238, 212, 204], b: [226, 194, 188], c: [245, 236, 230] },
    sage: { id: 'sage', a: [206, 218, 200], b: [228, 231, 222], c: [188, 204, 190] },
    mist: { id: 'mist', a: [232, 213, 194], b: [246, 241, 233], c: [193, 211, 224] },
    lavender: { id: 'lavender', a: [216, 210, 223], b: [235, 229, 234], c: [199, 210, 224] },
    stone: { id: 'stone', a: [212, 208, 201], b: [188, 184, 177], c: [236, 233, 227] },
    peach: { id: 'peach', a: [242, 214, 196], b: [234, 198, 178], c: [249, 237, 226] },
    matcha: { id: 'matcha', a: [198, 210, 184], b: [218, 226, 206], c: [176, 192, 162] },
  };

  const FALLBACK_VFX = {
    green: { id: 'green', label: 'Green', rgb: [57, 169, 107], marker: 'rgba(26, 86, 52, 0.58)' },
    blue: { id: 'blue', label: 'Blue', rgb: [44, 105, 179], marker: 'rgba(18, 48, 92, 0.62)' },
    black: { id: 'black', label: 'Matte Black', rgb: [12, 12, 13], marker: 'rgba(235, 232, 226, 0.36)' },
    white: { id: 'white', label: 'Soft White', rgb: [245, 244, 240], marker: 'rgba(42, 40, 36, 0.42)' },
    grey18: { id: 'grey18', label: '18% Grey', rgb: [119, 119, 119], marker: 'rgba(245, 243, 238, 0.48)' },
  };

  const lerp = shared.lerp || ((a, b, t) => a + (b - a) * t);
  const mixRgb = shared.mixRgb || ((c1, c2, t) => [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ]);
  const rgbCss = shared.rgbCss || ((rgb, alpha) => (
    alpha === undefined
      ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
      : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
  ));
  const kelvinToRgb = shared.kelvinToRgb || ((kelvin) => {
    const temp = Math.max(1000, Math.min(12000, kelvin)) / 100;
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
    return [
      Math.max(0, Math.min(255, Math.round(r))),
      Math.max(0, Math.min(255, Math.round(g))),
      Math.max(0, Math.min(255, Math.round(b))),
    ];
  });

  function getSwatch(id) {
    return SHARED_SWATCHES[id] || FALLBACK_SWATCHES[id] || SHARED_SWATCHES.mist || FALLBACK_SWATCHES.mist;
  }

  function getVfx(id) {
    if (id === 'white') {
      const s = SHARED_VFX.white;
      return s && s.rgb ? s : FALLBACK_VFX.white;
    }
    if (id === 'grey18') {
      const s = SHARED_VFX.grey18;
      return s && s.rgb ? s : FALLBACK_VFX.grey18;
    }
    return SHARED_VFX[id] || FALLBACK_VFX[id] || SHARED_VFX.green || FALLBACK_VFX.green;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function getCalibOpts(state) {
    return {
      panelProfile: state && state.panelProfile,
      tempOffsetK: state && state.tempOffsetK,
      greenMagentaShift: state && state.greenMagentaShift,
    };
  }

  // LRU cache for pre-blurred gobo masks (blinds, window, arch)
  const GOBO_CACHE_MAX = 6;
  const goboMaskCache = new Map();

  function getCachedGoboMask(pattern, w, h, softness, blurPx, shadowColor, isMini) {
    const softBucket = Math.round(softness * 20);
    const colKey = `${shadowColor[0]},${shadowColor[1]},${shadowColor[2]}`;
    const key = `${pattern}|${Math.round(w)}x${Math.round(h)}|${softBucket}|${Math.round(blurPx)}|${colKey}|${isMini ? 1 : 0}`;

    if (goboMaskCache.has(key)) {
      const existing = goboMaskCache.get(key);
      // Refresh LRU order
      goboMaskCache.delete(key);
      goboMaskCache.set(key, existing);
      return existing;
    }

    if (typeof document === 'undefined' || !document.createElement) {
      return null;
    }

    const diag = Math.ceil(Math.hypot(w, h) * 1.45);
    const pad = Math.ceil(blurPx * 2.5) + 4;
    const cw = Math.max(16, Math.min(2048, diag + pad * 2));
    const ch = Math.max(16, Math.min(2048, diag + pad * 2));
    const scale = cw / (diag + pad * 2);

    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const octx = off.getContext('2d');
    if (!octx) return null;

    octx.save();
    octx.translate(cw / 2, ch / 2);
    octx.scale(scale, scale);

    const layers = [
      { scale: 1.0, alpha: 0.26 - softness * 0.06 },
      { scale: 1.06 + softness * 0.08, alpha: 0.11 },
    ];

    safeSetFilter(octx, `blur(${blurPx.toFixed(1)}px)`);

    for (let li = 0; li < layers.length; li++) {
      const layer = layers[li];
      octx.save();
      octx.fillStyle = rgbCss(shadowColor, layer.alpha);

      if (pattern === 'blinds') {
        const spanW = Math.hypot(w, h) * 1.4;
        const spanH = Math.hypot(w, h) * 1.4;
        const slatCount = isMini ? 7 : 11;
        const step = spanH / slatCount;
        const slatH = step * (0.42 + softness * 0.08) * layer.scale;
        for (let i = 0; i < slatCount; i++) {
          const sy = -spanH / 2 + i * step;
          octx.fillRect(-spanW / 2, sy, spanW, slatH);
        }
      } else if (pattern === 'window') {
        const span = Math.hypot(w, h) * 1.6;
        const frameW = w * 0.62 * layer.scale;
        const frameH = h * 0.72 * layer.scale;
        const mullion = Math.min(w, h) * (isMini ? 0.045 : 0.036) * layer.scale;

        octx.beginPath();
        octx.rect(-span / 2, -span / 2, span, span);
        octx.rect(-frameW / 2, -frameH / 2, frameW, frameH);
        octx.fill('evenodd');

        octx.fillRect(-mullion / 2, -frameH / 2, mullion, frameH);
        octx.fillRect(-frameW / 2, -mullion * 0.8, frameW, mullion * 0.9);
      } else if (pattern === 'arch') {
        const span = Math.hypot(w, h) * 1.6;
        const archW = w * 0.44 * layer.scale;
        const archR = archW / 2;
        const archBodyH = h * 0.46 * layer.scale;
        const topY = -archBodyH * 0.55;
        const botY = archBodyH * 0.72;

        octx.beginPath();
        octx.rect(-span / 2, -span / 2, span, span);
        octx.moveTo(-archR, botY);
        octx.lineTo(-archR, topY + archR);
        octx.arc(0, topY + archR, archR, Math.PI, 0, false);
        octx.lineTo(archR, botY);
        octx.closePath();
        octx.fill('evenodd');
      }

      octx.restore();
    }

    safeSetFilter(octx, 'none');
    octx.restore();

    const entry = { canvas: off, drawW: diag + pad * 2, drawH: diag + pad * 2 };
    goboMaskCache.set(key, entry);

    while (goboMaskCache.size > GOBO_CACHE_MAX) {
      const oldestKey = goboMaskCache.keys().next().value;
      const old = goboMaskCache.get(oldestKey);
      goboMaskCache.delete(oldestKey);
      if (old && old.canvas) {
        old.canvas.width = 0;
        old.canvas.height = 0;
      }
    }

    return entry;
  }

  function safeSetFilter(ctx, filterStr) {
    try {
      if ('filter' in ctx) ctx.filter = filterStr;
    } catch (_) {
      // Ignore on older TV WebViews lacking CanvasFilter
    }
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();
  }

  function createBokehSeeds(count) {
    const orbs = [];
    for (let i = 0; i < count; i++) {
      const s = Math.sin(i * 127.1 + 31.7) * 43758.5453;
      const frac = (n) => n - Math.floor(n);
      orbs.push({
        x: frac(s),
        y: frac(s * 1.73),
        r: 0.08 + frac(s * 2.41) * 0.16,
        vx: (frac(s * 3.17) - 0.5) * 0.012,
        vy: (frac(s * 4.29) - 0.5) * 0.008,
        alpha: 0.12 + frac(s * 5.13) * 0.18,
        phase: frac(s * 6.07) * Math.PI * 2,
      });
    }
    return orbs;
  }

  const BOKEH_ORBS = createBokehSeeds(14);

  const SOLID_CYCLE_SAMPLES = [
    { name: 'MATTE RED', rgb: [196, 86, 82], text: 'rgba(252,248,244,0.72)' },
    { name: 'MATTE GREEN', rgb: [92, 166, 114], text: 'rgba(252,248,244,0.76)' },
    { name: 'MATTE BLUE', rgb: [78, 122, 178], text: 'rgba(252,248,244,0.74)' },
    { name: 'SOFT WHITE', rgb: [245, 244, 240], text: 'rgba(36,34,30,0.62)' },
    { name: 'CHARCOAL', rgb: [26, 25, 24], text: 'rgba(240,236,228,0.68)' },
    { name: '18% GREY', rgb: [119, 119, 119], text: 'rgba(248,246,242,0.74)' },
  ];

  const SMPTE_BARS_TOP = [
    [224, 221, 214], // Warm White
    [226, 206, 138], // Matte Yellow
    [146, 198, 204], // Mist Cyan
    [144, 192, 152], // Sage Green
    [198, 162, 184], // Dusty Magenta
    [198, 118, 112], // Terracotta Red
    [118, 150, 186], // Slate Blue
  ];

  const SMPTE_BARS_MID = [
    [118, 150, 186],
    [32, 31, 30],
    [198, 162, 184],
    [32, 31, 30],
    [146, 198, 204],
    [32, 31, 30],
    [224, 221, 214],
  ];

  function drawPastelBase(ctx, w, h, swatch, kelvinRgb, tempBlend) {
    const blend = tempBlend === undefined ? 0.22 : tempBlend;
    const colA = mixRgb(swatch.a, kelvinRgb, blend);
    const colB = mixRgb(swatch.b, kelvinRgb, blend * 0.55);
    const colC = mixRgb(swatch.c, kelvinRgb, blend * 0.2);

    const g = ctx.createLinearGradient(0, 0, w, h * 0.9);
    g.addColorStop(0, rgbCss(colA));
    g.addColorStop(0.52, rgbCss(colB));
    g.addColorStop(1, rgbCss(colC));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const g1 = ctx.createRadialGradient(w * 0.18, h * 0.16, 0, w * 0.18, h * 0.16, w * 0.56);
    g1.addColorStop(0, rgbCss(mixRgb(colA, [255, 248, 240], 0.25), 0.55));
    g1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.85, h * 0.82, 0, w * 0.85, h * 0.82, w * 0.54);
    g2.addColorStop(0, rgbCss(colC, 0.72));
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    return { colA, colB, colC };
  }

  function applyVignette(ctx, w, h, amount) {
    const strength = clamp(amount / 100, 0, 1);
    if (strength <= 0.01) return;
    const outerR = Math.hypot(w, h) * 0.62;
    const innerR = Math.min(w, h) * 0.28;
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, innerR, w * 0.5, h * 0.5, outerR);
    vg.addColorStop(0, 'rgba(22, 20, 18, 0)');
    vg.addColorStop(0.62, `rgba(22, 20, 18, ${(strength * 0.14).toFixed(3)})`);
    vg.addColorStop(1, `rgba(18, 16, 14, ${(strength * 0.52).toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  function applyBrightnessDim(ctx, w, h, bright) {
    if (bright >= 0.995) return;
    const dimAlpha = (1 - bright) * 0.72;
    ctx.fillStyle = `rgba(18, 17, 15, ${dimAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // ---------------------------------------------------------------------------
  // 1. BACKDROP
  // ---------------------------------------------------------------------------
  function renderBackdrop(ctx, w, h, state, tSec, swatch, kelvinRgb, bright) {
    drawPastelBase(ctx, w, h, swatch, kelvinRgb, 0.24);

    const density = clamp((state.bokehDensity ?? 45) / 100, 0, 1);
    const blurFactor = clamp((state.blur ?? 64) / 100, 0, 1);
    const count = Math.round(lerp(2, BOKEH_ORBS.length, density));

    for (let i = 0; i < count; i++) {
      const orb = BOKEH_ORBS[i];
      const px = ((orb.x + tSec * orb.vx) % 1 + 1) % 1;
      const py = ((orb.y + tSec * orb.vy) % 1 + 1) % 1;
      const pulse = 0.88 + 0.12 * Math.sin(tSec * 0.45 + orb.phase);
      const radius = orb.r * Math.min(w, h) * (0.75 + blurFactor * 0.65) * pulse;
      const ox = px * w;
      const oy = py * h;
      const bg = ctx.createRadialGradient(ox, oy, radius * 0.08, ox, oy, radius);
      const innerAlpha = orb.alpha * (1.2 - blurFactor * 0.35);
      bg.addColorStop(0, `rgba(255, 253, 248, ${innerAlpha.toFixed(3)})`);
      bg.addColorStop(Math.max(0.25, 0.82 - blurFactor * 0.45), `rgba(255, 252, 246, ${(innerAlpha * 0.55).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(255, 252, 246, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(ox, oy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    applyVignette(ctx, w, h, state.vignette ?? 18);
    applyBrightnessDim(ctx, w, h, bright);
  }

  // ---------------------------------------------------------------------------
  // 2. SWEEP
  // ---------------------------------------------------------------------------
  function drawSweepBand(ctx, diag, center, halfBand, opacityScale) {
    const sweepGrad = ctx.createLinearGradient(0, center - halfBand, 0, center + halfBand);
    sweepGrad.addColorStop(0, 'rgba(255, 253, 248, 0)');
    sweepGrad.addColorStop(0.36, `rgba(255, 253, 248, ${(0.24 * opacityScale).toFixed(3)})`);
    sweepGrad.addColorStop(0.5, `rgba(255, 254, 250, ${(0.72 * opacityScale).toFixed(3)})`);
    sweepGrad.addColorStop(0.64, `rgba(255, 253, 248, ${(0.22 * opacityScale).toFixed(3)})`);
    sweepGrad.addColorStop(1, 'rgba(255, 253, 248, 0)');

    ctx.fillStyle = sweepGrad;
    ctx.fillRect(-diag, center - halfBand, diag * 2, halfBand * 2);

    const coreHalf = Math.max(6, halfBand * 0.11);
    const coreGrad = ctx.createLinearGradient(0, center - coreHalf, 0, center + coreHalf);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    coreGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(0.55 * opacityScale).toFixed(3)})`);
    coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(-diag, center - coreHalf, diag * 2, coreHalf * 2);
  }

  function renderSweep(ctx, w, h, state, tSec, swatch, kelvinRgb, bright) {
    drawPastelBase(ctx, w, h, swatch, kelvinRgb, 0.22);

    const rawSpeed = state.sweepSpeed ?? 35;
    const speedNorm = clamp(rawSpeed / 100, 0, 1);
    const widthFrac = lerp(0.14, 0.58, clamp((state.sweepWidth ?? 38) / 100, 0, 1));
    const angleRad = ((state.sweepAngle ?? 32) * Math.PI) / 180;
    const manualPos = clamp((state.sweepPosition ?? 50) / 100, 0, 1);
    const drift = rawSpeed <= 0
      ? (manualPos - 0.5) * 0.84
      : Math.sin(tSec * lerp(0.08, 0.65, speedNorm)) * 0.42;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-angleRad);

    const diag = Math.hypot(w, h);
    const bandCenter = drift * diag * 0.6;
    const halfBand = diag * widthFrac * 0.5;

    drawSweepBand(ctx, diag, bandCenter, halfBand, 1.0);

    if (state.sweepDual === true) {
      const offset = Math.max(halfBand * 0.92, diag * 0.22);
      const secondaryCenter = bandCenter > 0 ? bandCenter - offset : bandCenter + offset;
      drawSweepBand(ctx, diag, secondaryCenter, halfBand * 0.52, 0.42);
    }

    ctx.restore();
    applyBrightnessDim(ctx, w, h, bright);
  }

  // ---------------------------------------------------------------------------
  // 3. FILL
  // ---------------------------------------------------------------------------
  function renderFill(ctx, w, h, state, swatch, kelvinRgb, bright) {
    const mixAmt = clamp((state.fillTintMix ?? 18) / 100, 0, 1) * 0.45;
    const leftCore = mixRgb(kelvinRgb, swatch.c, mixAmt);
    const leftEdge = mixRgb(leftCore, [198, 192, 184], 0.14);

    if (state.fillSplit === true) {
      const rightTemp = state.fillRightTemp || 5600;
      const rightSwatch = getSwatch(state.fillRightTint || 'mist');
      const rightKelvin = kelvinToRgb(rightTemp, getCalibOpts(state));
      const rightCore = mixRgb(rightKelvin, rightSwatch.c, Math.max(0.16, mixAmt));

      const hg = ctx.createLinearGradient(0, 0, w, 0);
      hg.addColorStop(0, rgbCss(mixRgb(leftCore, [255, 255, 255], 0.14)));
      hg.addColorStop(0.32, rgbCss(leftCore));
      hg.addColorStop(0.5, rgbCss(mixRgb(leftCore, rightCore, 0.5)));
      hg.addColorStop(0.68, rgbCss(rightCore));
      hg.addColorStop(1, rgbCss(mixRgb(rightCore, [255, 255, 255], 0.14)));
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, w, h);

      // Gentle vertical matte diffuser falloff
      const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      vg.addColorStop(0, 'rgba(255, 254, 250, 0.18)');
      vg.addColorStop(0.65, 'rgba(255, 254, 250, 0)');
      vg.addColorStop(1, 'rgba(32, 30, 28, 0.14)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      applyBrightnessDim(ctx, w, h, bright);
      return;
    }

    const rg = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.04, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    rg.addColorStop(0, rgbCss(mixRgb(leftCore, [255, 255, 255], 0.25)));
    rg.addColorStop(0.58, rgbCss(leftCore));
    rg.addColorStop(1, rgbCss(leftEdge));

    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    applyBrightnessDim(ctx, w, h, bright);
  }

  // ---------------------------------------------------------------------------
  // 4. VFX
  // ---------------------------------------------------------------------------
  function renderVfx(ctx, w, h, state, tSec, options) {
    const vfx = getVfx(state.vfxColor);
    const gain = clamp((state.vfxGain ?? 80) / 100, 0.2, 1);
    const base = vfx.rgb.map((v) => Math.round(v * (0.45 + 0.55 * gain)));
    ctx.fillStyle = rgbCss(base);
    ctx.fillRect(0, 0, w, h);

    const shiftX = state.oledGuard && !options.isMini ? Math.sin(tSec * 0.18) * 3 : 0;
    const shiftY = state.oledGuard && !options.isMini ? Math.cos(tSec * 0.13) * 2 : 0;
    const markerOpacity = clamp(state.vfxMarkerOpacity ?? 75, 15, 100) / 100;

    ctx.save();
    ctx.globalAlpha *= markerOpacity;
    drawTrackingMarkers(
      ctx,
      w,
      h,
      state.vfxMarkers || '3x3',
      vfx.marker,
      shiftX,
      shiftY,
      Boolean(options.isMini)
    );
    ctx.restore();

    const spillPct = clamp(Number(state.vfxSpillBorder) || 0, 0, 30);
    if (spillPct > 0.1) {
      const bx = (w * spillPct) / 100;
      const by = (h * spillPct) / 100;
      ctx.save();
      ctx.fillStyle = '#181818';
      ctx.fillRect(0, 0, w, by);
      ctx.fillRect(0, h - by, w, by);
      ctx.fillRect(0, by, bx, Math.max(0, h - by * 2));
      ctx.fillRect(w - bx, by, bx, Math.max(0, h - by * 2));
      // Subtle feathered neutral inner edge against spill reflection
      const edgeGradH = ctx.createLinearGradient(0, by, 0, by + Math.min(28, h * 0.04));
      edgeGradH.addColorStop(0, 'rgba(24, 24, 24, 0.42)');
      edgeGradH.addColorStop(1, 'rgba(24, 24, 24, 0)');
      ctx.fillStyle = edgeGradH;
      ctx.fillRect(bx, by, Math.max(0, w - bx * 2), Math.min(28, h * 0.04));
      ctx.restore();
    }
  }

  function drawTrackingMarkers(ctx, w, h, layout, color, shiftX, shiftY, isMini) {
    if (layout === 'none') return;

    ctx.save();
    ctx.translate(shiftX, shiftY);
    ctx.strokeStyle = color;
    ctx.lineWidth = isMini ? Math.max(1, w * 0.006) : Math.max(1.5, Math.min(w, h) * 0.0022);
    ctx.lineCap = 'square';

    if (layout === 'reels916') {
      const frameH = h * (isMini ? 0.92 : 0.94);
      const frameW = Math.min(w * 0.85, (frameH * 9) / 16);
      const fx = (w - frameW) / 2;
      const fy = (h - frameH) / 2;

      // Subtle side dimming outside 9:16 portrait crop
      ctx.fillStyle = 'rgba(12, 12, 13, 0.26)';
      ctx.fillRect(0, 0, fx, h);
      ctx.fillRect(fx + frameW, 0, w - (fx + frameW), h);

      ctx.strokeStyle = color;
      ctx.strokeRect(fx, fy, frameW, frameH);

      // Center crosshair
      const cx = w / 2;
      const cy = h / 2;
      const arm = Math.min(w, h) * (isMini ? 0.06 : 0.028);
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm);
      ctx.lineTo(cx, cy + arm);
      ctx.stroke();

      // Subtle corner ticks inside 9:16 frame
      const tick = frameW * 0.09;
      const drawTick = (x, y, dx, dy) => {
        ctx.beginPath();
        ctx.moveTo(x + dx * tick, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * tick);
        ctx.stroke();
      };
      drawTick(fx, fy, 1, 1);
      drawTick(fx + frameW, fy, -1, 1);
      drawTick(fx, fy + frameH, 1, -1);
      drawTick(fx + frameW, fy + frameH, -1, -1);

      ctx.restore();
      return;
    }

    // Corner registration brackets
    const padX = w * 0.055;
    const padY = h * 0.085;
    const bracket = Math.min(w, h) * (isMini ? 0.08 : 0.048);

    const drawBracket = (x, y, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * bracket, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * bracket);
      ctx.stroke();
    };

    if (!isMini || layout === 'corners') {
      drawBracket(padX, padY, 1, 1);
      drawBracket(w - padX, padY, -1, 1);
      drawBracket(padX, h - padY, 1, -1);
      drawBracket(w - padX, h - padY, -1, -1);
    }

    if (layout === 'corners') {
      ctx.restore();
      return;
    }

    const cols = layout === '5x5' ? 5 : 3;
    const rows = layout === '5x5' ? 5 : 3;
    const arm = Math.min(w, h) * (isMini ? 0.055 : layout === '5x5' ? 0.02 : 0.026);
    const marginX = w * (layout === '5x5' ? 0.14 : 0.2);
    const marginY = h * (layout === '5x5' ? 0.18 : 0.21);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = marginX + ((w - marginX * 2) * c) / (cols - 1);
        const cy = marginY + ((h - marginY * 2) * r) / (rows - 1);
        ctx.beginPath();
        ctx.moveTo(cx - arm, cy);
        ctx.lineTo(cx + arm, cy);
        ctx.moveTo(cx, cy - arm);
        ctx.lineTo(cx, cy + arm);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 5. GOBOS (Window & Gobos)
  // ---------------------------------------------------------------------------
  function renderGobos(ctx, w, h, state, tSec, swatch, kelvinRgb, bright, options) {
    const pattern = state.goboPattern || 'blinds';
    const softness = clamp((state.goboSoftness ?? 48) / 100, 0, 1);
    const angleDeg = clamp(state.goboAngle ?? -14, -60, 60);
    const driftAmt = clamp((state.goboDrift ?? 28) / 100, 0, 1);
    const isMini = Boolean(options.isMini);

    // Warm sunlit studio wall gradient
    const wallWarm = mixRgb(swatch.a, kelvinRgb, 0.34);
    const wallLight = mixRgb(swatch.c, [255, 250, 240], 0.42);
    const wallShadow = mixRgb(swatch.b, [120, 110, 98], 0.28);

    const baseGrad = ctx.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, rgbCss(mixRgb(wallLight, wallWarm, 0.32)));
    baseGrad.addColorStop(0.56, rgbCss(wallWarm));
    baseGrad.addColorStop(1, rgbCss(wallShadow));
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sunlit glow entering from top-left
    const sunPool = ctx.createRadialGradient(w * 0.28, h * 0.22, w * 0.02, w * 0.35, h * 0.35, Math.max(w, h) * 0.78);
    sunPool.addColorStop(0, rgbCss(mixRgb(kelvinRgb, [255, 252, 245], 0.55), 0.58));
    sunPool.addColorStop(0.55, rgbCss(wallLight, 0.16));
    sunPool.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sunPool;
    ctx.fillRect(0, 0, w, h);

    const driftX = Math.sin(tSec * (0.14 + driftAmt * 0.22)) * w * (0.01 + driftAmt * 0.045);
    const driftY = Math.cos(tSec * (0.11 + driftAmt * 0.18)) * h * (0.008 + driftAmt * 0.03);
    const angleRad = (angleDeg * Math.PI) / 180;
    const blurPx = (isMini ? 1.5 : 4) + softness * (isMini ? 6 : 26);

    if (pattern === 'prism') {
      renderGoboPrism(ctx, w, h, tSec, driftAmt, softness, angleRad, isMini);
      applyBrightnessDim(ctx, w, h, bright);
      return;
    }

    const shadowColor = mixRgb(wallShadow, [48, 44, 40], 0.58);

    if (pattern === 'blinds' || pattern === 'window' || pattern === 'arch') {
      const cached = getCachedGoboMask(pattern, w, h, softness, blurPx, shadowColor, isMini);
      if (cached && cached.canvas) {
        ctx.save();
        ctx.translate(w * 0.5 + driftX, h * 0.5 + driftY);
        ctx.rotate(angleRad);
        ctx.drawImage(cached.canvas, -cached.drawW / 2, -cached.drawH / 2, cached.drawW, cached.drawH);
        ctx.restore();
        applyBrightnessDim(ctx, w, h, bright);
        return;
      }
    }

    ctx.save();
    // Apply blur via CanvasFilter when supported, plus layered alpha feathering fallback
    safeSetFilter(ctx, `blur(${blurPx.toFixed(1)}px)`);

    const layers = [
      { scale: 1.0, alpha: 0.26 - softness * 0.06 },
      { scale: 1.06 + softness * 0.08, alpha: 0.11 },
    ];

    for (let li = 0; li < layers.length; li++) {
      const layer = layers[li];
      ctx.save();
      ctx.translate(w * 0.5 + driftX, h * 0.5 + driftY);
      ctx.rotate(angleRad);
      ctx.fillStyle = rgbCss(shadowColor, layer.alpha);

      if (pattern === 'blinds') {
        const spanW = Math.hypot(w, h) * 1.4;
        const spanH = Math.hypot(w, h) * 1.4;
        const slatCount = isMini ? 7 : 11;
        const step = spanH / slatCount;
        const slatH = step * (0.42 + softness * 0.08) * layer.scale;
        for (let i = 0; i < slatCount; i++) {
          const sy = -spanH / 2 + i * step;
          ctx.fillRect(-spanW / 2, sy, spanW, slatH);
        }
      } else if (pattern === 'window') {
        const span = Math.hypot(w, h) * 1.6;
        const frameW = w * 0.62 * layer.scale;
        const frameH = h * 0.72 * layer.scale;
        const mullion = Math.min(w, h) * (isMini ? 0.045 : 0.036) * layer.scale;

        // Outer shadow frame around the bright 4-pane opening
        ctx.beginPath();
        ctx.rect(-span / 2, -span / 2, span, span);
        ctx.rect(-frameW / 2, -frameH / 2, frameW, frameH);
        ctx.fill('evenodd');

        // Parisian casement crossbars
        ctx.fillRect(-mullion / 2, -frameH / 2, mullion, frameH);
        ctx.fillRect(-frameW / 2, -mullion * 0.8, frameW, mullion * 0.9);
      } else if (pattern === 'arch') {
        const span = Math.hypot(w, h) * 1.6;
        const archW = w * 0.44 * layer.scale;
        const archR = archW / 2;
        const archBodyH = h * 0.46 * layer.scale;
        const topY = -archBodyH * 0.55;
        const botY = archBodyH * 0.72;

        ctx.beginPath();
        ctx.rect(-span / 2, -span / 2, span, span);
        // Cut out Mediterranean arched doorway
        ctx.moveTo(-archR, botY);
        ctx.lineTo(-archR, topY + archR);
        ctx.arc(0, topY + archR, archR, Math.PI, 0, false);
        ctx.lineTo(archR, botY);
        ctx.closePath();
        ctx.fill('evenodd');
      } else if (pattern === 'botanical') {
        // Organic swaying leaf/frond silhouettes from top-right corner
        ctx.restore();
        ctx.save();
        const sway = Math.sin(tSec * (0.28 + driftAmt * 0.35)) * (0.04 + driftAmt * 0.06);
        ctx.translate(w * 0.94 + driftX * 0.35, -h * 0.04 + driftY * 0.35);
        ctx.rotate(angleRad * 0.35 + sway);
        ctx.fillStyle = rgbCss(shadowColor, layer.alpha * 1.15);

        const frondDefs = [
          { len: Math.min(w, h) * 0.88, rot: 2.38, leaves: 7, spread: 0.42 },
          { len: Math.min(w, h) * 0.72, rot: 1.98, leaves: 6, spread: 0.38 },
          { len: Math.min(w, h) * 0.56, rot: 2.72, leaves: 5, spread: 0.36 },
        ];
        for (let f = 0; f < frondDefs.length; f++) {
          const fd = frondDefs[f];
          ctx.save();
          ctx.rotate(fd.rot + Math.sin(tSec * 0.32 + f) * (0.02 + driftAmt * 0.03));
          // Stem
          ctx.beginPath();
          ctx.moveTo(0, -3);
          ctx.quadraticCurveTo(fd.len * 0.5, -18, fd.len, 0);
          ctx.quadraticCurveTo(fd.len * 0.5, -10, 0, 3);
          ctx.closePath();
          ctx.fill();

          // Leaves along stem
          for (let j = 1; j <= fd.leaves; j++) {
            const p = j / (fd.leaves + 0.5);
            const lx = fd.len * p;
            const ly = -Math.sin(p * Math.PI) * 14;
            const leafLen = fd.len * (0.26 - p * 0.08) * layer.scale;
            const leafW = leafLen * 0.32;

            for (const side of [-1, 1]) {
              ctx.save();
              ctx.translate(lx, ly);
              ctx.rotate(side * (0.58 + fd.spread * 0.5));
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(leafLen * 0.48, -leafW, leafLen, 0);
              ctx.quadraticCurveTo(leafLen * 0.48, leafW, 0, 0);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
          }
          ctx.restore();
        }
      }

      ctx.restore();
    }

    safeSetFilter(ctx, 'none');
    ctx.restore();

    applyBrightnessDim(ctx, w, h, bright);
  }

  function renderGoboPrism(ctx, w, h, tSec, driftAmt, softness, angleRad, isMini) {
    // Delicate diffused pastel caustic bands drifting over pearl studio light
    const drift = Math.sin(tSec * (0.16 + driftAmt * 0.25)) * 0.16;
    const bands = [
      { pos: 0.26, w: 0.12, color: [242, 204, 194], alpha: 0.34 }, // Warm blush
      { pos: 0.35, w: 0.11, color: [248, 232, 196], alpha: 0.32 }, // Soft champagne
      { pos: 0.44, w: 0.10, color: [208, 230, 214], alpha: 0.28 }, // Pale matcha/sage
      { pos: 0.53, w: 0.12, color: [198, 222, 238], alpha: 0.34 }, // Mist sky
      { pos: 0.62, w: 0.13, color: [222, 212, 236], alpha: 0.30 }, // Lavender fog
    ];

    ctx.save();
    safeSetFilter(ctx, `blur(${((isMini ? 2 : 10) + softness * (isMini ? 6 : 26)).toFixed(1)}px)`);
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(angleRad * 0.8 + 0.42);

    const diag = Math.hypot(w, h) * 1.4;
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const wave = Math.sin(tSec * 0.28 + i * 0.9) * (0.015 + driftAmt * 0.03);
      const center = (b.pos - 0.44 + drift + wave) * diag * 0.72;
      const half = b.w * diag * (0.48 + softness * 0.28);
      const pg = ctx.createLinearGradient(0, center - half, 0, center + half);
      pg.addColorStop(0, rgbCss(b.color, 0));
      pg.addColorStop(0.5, rgbCss(b.color, b.alpha));
      pg.addColorStop(1, rgbCss(b.color, 0));
      ctx.fillStyle = pg;
      ctx.fillRect(-diag, center - half, diag * 2, half * 2);
    }

    // Subtle crisp glass refraction glint
    const glintCenter = (drift * 0.65) * diag * 0.5;
    const glintHalf = diag * 0.04;
    const gg = ctx.createLinearGradient(0, glintCenter - glintHalf, 0, glintCenter + glintHalf);
    gg.addColorStop(0, 'rgba(255, 255, 255, 0)');
    gg.addColorStop(0.5, 'rgba(255, 254, 250, 0.38)');
    gg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gg;
    ctx.fillRect(-diag, glintCenter - glintHalf, diag * 2, glintHalf * 2);

    safeSetFilter(ctx, 'none');
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // 6. TELEPROMPTER
  // ---------------------------------------------------------------------------
  function renderTeleprompter(ctx, w, h, state, options) {
    const isLight = state.theme === 'light';
    const bgHex = isLight ? '#EAE7E1' : '#1A1918';
    const lineBg = isLight ? 'rgba(30, 28, 26, 0.045)' : 'rgba(255, 252, 246, 0.045)';
    const bandEdge = isLight ? 'rgba(30, 28, 26, 0.11)' : 'rgba(255, 252, 246, 0.11)';

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);

    // Whisper-thin horizontal eye-line focus band at ~38% height
    const bandY = h * 0.38;
    const bandH = Math.max(options.isMini ? 8 : 34, h * 0.11);
    ctx.fillStyle = lineBg;
    ctx.fillRect(0, bandY - bandH / 2, w, bandH);

    ctx.strokeStyle = bandEdge;
    ctx.lineWidth = Math.max(1, h * 0.002);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, bandY - bandH / 2);
    ctx.lineTo(w * 0.92, bandY - bandH / 2);
    ctx.moveTo(w * 0.08, bandY + bandH / 2);
    ctx.lineTo(w * 0.92, bandY + bandH / 2);
    ctx.stroke();

    // Small eye-line caret markers on left & right edges
    const caret = Math.max(3, Math.min(w, h) * 0.016);
    ctx.fillStyle = isLight ? 'rgba(30, 28, 26, 0.38)' : 'rgba(244, 240, 232, 0.38)';
    ctx.beginPath();
    ctx.moveTo(w * 0.055, bandY - caret * 0.65);
    ctx.lineTo(w * 0.055 + caret * 0.9, bandY);
    ctx.lineTo(w * 0.055, bandY + caret * 0.65);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w * 0.945, bandY - caret * 0.65);
    ctx.lineTo(w * 0.945 - caret * 0.9, bandY);
    ctx.lineTo(w * 0.945, bandY + caret * 0.65);
    ctx.closePath();
    ctx.fill();

    if (options.isMini) {
      const lines = [
        { y: 0.24, frac: 0.66, alpha: 0.26 },
        { y: 0.38, frac: 0.78, alpha: 0.88 },
        { y: 0.53, frac: 0.70, alpha: 0.42 },
        { y: 0.66, frac: 0.58, alpha: 0.24 },
        { y: 0.79, frac: 0.44, alpha: 0.14 },
      ];
      const barH = Math.max(2.5, h * 0.048);
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        const lw = w * ln.frac;
        const lx = (w - lw) / 2;
        ctx.fillStyle = isLight
          ? `rgba(34, 32, 29, ${ln.alpha})`
          : `rgba(244, 240, 234, ${ln.alpha})`;
        fillRoundRect(ctx, lx, h * ln.y - barH / 2, lw, barH, barH / 2);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 7. CALIBRATE (Monitor & Calibration Suite)
  // ---------------------------------------------------------------------------
  function renderCalibrate(ctx, w, h, state, tSec, options) {
    const pattern = state.calPattern || state.calibratePattern || 'bars';
    const isMini = Boolean(options.isMini);

    if (pattern === 'bars') {
      const topH = h * 0.67;
      const midH = h * 0.09;
      const botY = topH + midH;
      const botH = h - botY;
      const barW = w / SMPTE_BARS_TOP.length;

      for (let i = 0; i < SMPTE_BARS_TOP.length; i++) {
        ctx.fillStyle = rgbCss(SMPTE_BARS_TOP[i]);
        ctx.fillRect(i * barW, 0, Math.ceil(barW) + 1, topH);
      }
      for (let i = 0; i < SMPTE_BARS_MID.length; i++) {
        ctx.fillStyle = rgbCss(SMPTE_BARS_MID[i]);
        ctx.fillRect(i * barW, topH, Math.ceil(barW) + 1, midH);
      }

      // Bottom pluge / matte tonal strip
      const botColors = [
        [24, 38, 52],
        [245, 244, 240],
        [52, 42, 62],
        [30, 29, 28],
        [18, 18, 18],
        [30, 29, 28],
        [44, 43, 42],
        [30, 29, 28],
      ];
      const bw = w / botColors.length;
      for (let i = 0; i < botColors.length; i++) {
        ctx.fillStyle = rgbCss(botColors[i]);
        ctx.fillRect(i * bw, botY, Math.ceil(bw) + 1, botH);
      }
      return;
    }

    if (pattern === 'grayscale') {
      const steps = 16;
      const sw = w / steps;
      for (let i = 0; i < steps; i++) {
        const lum = Math.round((i / (steps - 1)) * 255);
        ctx.fillStyle = `rgb(${lum}, ${lum}, ${lum})`;
        ctx.fillRect(i * sw, 0, Math.ceil(sw) + 1, h);
      }

      // Subtle 0% / 5% / 95% / 100% clipping check squares along top & bottom
      const checks = [
        { pct: '0%', val: 0, bg: 20, x: 0.08, text: 'rgba(245,245,245,0.72)' },
        { pct: '5%', val: 13, bg: 0, x: 0.22, text: 'rgba(245,245,245,0.72)' },
        { pct: '95%', val: 242, bg: 255, x: 0.78, text: 'rgba(28,28,28,0.72)' },
        { pct: '100%', val: 255, bg: 235, x: 0.92, text: 'rgba(28,28,28,0.72)' },
      ];
      const sqSize = Math.min(w, h) * (isMini ? 0.14 : 0.09);
      for (let i = 0; i < checks.length; i++) {
        const c = checks[i];
        const cx = w * c.x - sqSize / 2;
        for (const cy of [h * 0.09, h * 0.91 - sqSize]) {
          ctx.fillStyle = `rgb(${c.bg}, ${c.bg}, ${c.bg})`;
          ctx.fillRect(cx - 2, cy - 2, sqSize + 4, sqSize + 4);
          ctx.fillStyle = `rgb(${c.val}, ${c.val}, ${c.val})`;
          ctx.fillRect(cx, cy, sqSize, sqSize);
          if (!isMini) {
            ctx.fillStyle = c.text;
            ctx.font = `500 ${Math.max(10, Math.round(sqSize * 0.26))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(c.pct, cx + sqSize / 2, cy + sqSize / 2);
          }
        }
      }
      return;
    }

    if (pattern === 'grid') {
      ctx.fillStyle = '#1E1D1C';
      ctx.fillRect(0, 0, w, h);

      const cols = isMini ? 8 : 16;
      const rows = isMini ? 6 : 9;
      ctx.strokeStyle = 'rgba(232, 228, 220, 0.22)';
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.0014);

      for (let i = 0; i <= cols; i++) {
        const x = (w * i) / cols;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        const y = (h * j) / rows;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Center precision circle
      const r = Math.min(w, h) * 0.34;
      ctx.strokeStyle = 'rgba(244, 240, 232, 0.68)';
      ctx.lineWidth = Math.max(1.2, Math.min(w, h) * 0.0024);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.stroke();

      // Aspect crosshairs
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      // Corner overscan check marks
      const pad = Math.min(w, h) * 0.03;
      const tick = Math.min(w, h) * 0.06;
      ctx.strokeStyle = 'rgba(224, 198, 162, 0.85)';
      const drawOverscan = (x, y, dx, dy) => {
        ctx.beginPath();
        ctx.moveTo(x + dx * tick, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * tick);
        ctx.stroke();
      };
      drawOverscan(pad, pad, 1, 1);
      drawOverscan(w - pad, pad, -1, 1);
      drawOverscan(pad, h - pad, 1, -1);
      drawOverscan(w - pad, h - pad, -1, -1);
      return;
    }

    if (pattern === 'solidcycle') {
      const idx = Math.floor(Math.max(0, tSec) / 3.5) % SOLID_CYCLE_SAMPLES.length;
      const sample = SOLID_CYCLE_SAMPLES[idx];
      ctx.fillStyle = rgbCss(sample.rgb);
      ctx.fillRect(0, 0, w, h);

      if (!isMini) {
        ctx.fillStyle = sample.text;
        ctx.font = `500 ${Math.max(12, Math.round(Math.min(w, h) * 0.022))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(sample.name, w * 0.035, h * 0.96);
      } else {
        // Show subtle swatches hint on mini preview card
        const dotR = Math.max(2, h * 0.04);
        const gap = dotR * 2.8;
        const startX = w * 0.5 - ((SOLID_CYCLE_SAMPLES.length - 1) * gap) / 2;
        for (let i = 0; i < SOLID_CYCLE_SAMPLES.length; i++) {
          ctx.fillStyle = rgbCss(SOLID_CYCLE_SAMPLES[i].rgb);
          ctx.beginPath();
          ctx.arc(startX + i * gap, h * 0.84, dotR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
      return;
    }

    // 'safezones'
    ctx.fillStyle = '#232220';
    ctx.fillRect(0, 0, w, h);

    const drawBox = (bw, bh, stroke, dash, label) => {
      const bx = (w - bw) / 2;
      const by = (h - bh) / 2;
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.002);
      if (ctx.setLineDash) ctx.setLineDash(dash);
      ctx.strokeRect(bx, by, bw, bh);
      if (!isMini && label) {
        if (ctx.setLineDash) ctx.setLineDash([]);
        ctx.fillStyle = stroke;
        ctx.font = `500 ${Math.max(11, Math.round(Math.min(w, h) * 0.018))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(label, bx + 8, by + 6);
      }
      ctx.restore();
    };

    // 90% Action Safe & 80% Title Safe
    drawBox(w * 0.9, h * 0.9, 'rgba(232, 228, 220, 0.42)', [], '90% ACTION SAFE');
    drawBox(w * 0.8, h * 0.8, 'rgba(222, 198, 166, 0.56)', [6, 5], '80% TITLE SAFE');

    // Centered 4:5 Instagram crop
    const igH = h * 0.94;
    const igW = Math.min(w * 0.9, (igH * 4) / 5);
    drawBox(igW, igH, 'rgba(182, 206, 222, 0.65)', [4, 4], '4:5');

    // Centered 9:16 Reels crop
    const reelH = h * 0.94;
    const reelW = Math.min(w * 0.9, (reelH * 9) / 16);
    drawBox(reelW, reelH, 'rgba(218, 202, 198, 0.86)', [], '9:16 REELS');

    // Center crosshair
    ctx.strokeStyle = 'rgba(244, 240, 232, 0.45)';
    ctx.lineWidth = 1;
    const arm = Math.min(w, h) * 0.03;
    ctx.beginPath();
    ctx.moveTo(w / 2 - arm, h / 2);
    ctx.lineTo(w / 2 + arm, h / 2);
    ctx.moveTo(w / 2, h / 2 - arm);
    ctx.lineTo(w / 2, h / 2 + arm);
    ctx.stroke();
  }

  // ---------------------------------------------------------------------------
  // 8. AMBIENT (Gallery Ambient & Screensaver)
  // ---------------------------------------------------------------------------
  function formatClockParts() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      now,
      time: `${hh}:${mm}`,
      date: `${days[now.getDay()]} · ${now.getDate()} ${months[now.getMonth()]}`,
      hours: now.getHours() % 12,
      minutes: now.getMinutes(),
      seconds: now.getSeconds(),
    };
  }

  function renderAmbient(ctx, w, h, state, tSec, swatch, kelvinRgb, bright, options) {
    const style = state.ambientStyle || 'clock';
    const showClock = state.ambientShowClock !== false;
    const isMini = Boolean(options.isMini);

    // Subtle breathing gradient backdrop
    const breath = 0.5 + 0.5 * Math.sin(tSec * 0.22);
    const colA = mixRgb(swatch.a, kelvinRgb, 0.2 + breath * 0.08);
    const colB = mixRgb(swatch.b, [238, 232, 224], 0.12 + (1 - breath) * 0.08);
    const colC = mixRgb(swatch.c, swatch.b, 0.25 + breath * 0.1);

    const g = ctx.createLinearGradient(0, 0, w * 0.85, h);
    g.addColorStop(0, rgbCss(colA));
    g.addColorStop(0.54, rgbCss(colB));
    g.addColorStop(1, rgbCss(colC));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft ambient horizon glow
    const hg = ctx.createRadialGradient(
      w * (0.48 + Math.sin(tSec * 0.12) * 0.04),
      h * (0.58 + Math.cos(tSec * 0.1) * 0.03),
      Math.min(w, h) * 0.04,
      w * 0.5,
      h * 0.55,
      Math.max(w, h) * 0.65
    );
    hg.addColorStop(0, rgbCss(mixRgb(colC, [255, 252, 246], 0.45), 0.52));
    hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, w, h);

    // OLED Guard slow orbital drift
    const driftX = state.oledGuard && !isMini ? Math.sin(tSec * 0.09) * 14 : 0;
    const driftY = state.oledGuard && !isMini ? Math.cos(tSec * 0.07) * 9 : 0;

    const clock = formatClockParts();
    const ink = mixRgb(swatch.b, [46, 42, 38], 0.72);

    if (style === 'passepartout') {
      // Refined warm museum gallery mat border with inner shadow recess
      const padX = w * 0.11;
      const padY = h * 0.12;
      const winW = w - padX * 2;
      const winH = h - padY * 2;

      ctx.save();
      ctx.fillStyle = '#F2EFE9';
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.rect(padX, padY, winW, winH);
      ctx.fill('evenodd');

      // Subtle inner bevel shadow recess
      ctx.strokeStyle = 'rgba(42, 38, 34, 0.16)';
      ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.004);
      ctx.strokeRect(padX, padY, winW, winH);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.002);
      ctx.strokeRect(padX - 2, padY - 2, winW + 4, winH + 4);
      ctx.restore();

      if (showClock) {
        ctx.save();
        ctx.translate(driftX * 0.4, driftY * 0.4);
        ctx.fillStyle = rgbCss(ink, 0.76);
        const fontPx = Math.max(11, Math.round(Math.min(w, h) * (isMini ? 0.16 : 0.09)));
        ctx.font = `300 ${fontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(clock.time, w / 2, h / 2);
        if (!isMini) {
          ctx.fillStyle = rgbCss(ink, 0.5);
          ctx.font = `400 ${Math.max(12, Math.round(fontPx * 0.22))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
          ctx.fillText(clock.date, w / 2, h / 2 + fontPx * 0.78);
        }
        ctx.restore();
      }
    } else if (style === 'minimal') {
      // Pure breathing pastel horizon with tiny bottom-right clock if enabled
      if (showClock) {
        ctx.save();
        ctx.translate(driftX * 0.5, driftY * 0.5);
        ctx.fillStyle = rgbCss(ink, 0.58);
        const fontPx = Math.max(9, Math.round(Math.min(w, h) * (isMini ? 0.11 : 0.042)));
        ctx.font = `400 ${fontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(clock.time, w * 0.94, h * 0.92);
        ctx.restore();
      }
    } else if (showClock) {
      // 'clock' style: ultra-refined minimalist analog ring + geometric digital HH:MM + date
      ctx.save();
      ctx.translate(w / 2 + driftX, h / 2 + driftY);

      const radius = Math.min(w, h) * (isMini ? 0.28 : 0.165);
      const analogY = -radius * (isMini ? 0.22 : 0.52);

      // Minimalist analog dial
      ctx.strokeStyle = rgbCss(ink, 0.22);
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.0022);
      ctx.beginPath();
      ctx.arc(0, analogY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle 12 / 3 / 6 / 9 ticks
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const inner = radius * 0.86;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, analogY + Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * radius * 0.96, analogY + Math.sin(a) * radius * 0.96);
        ctx.stroke();
      }

      // Hour & minute thin hands
      const hrAngle = ((clock.hours + clock.minutes / 60) / 12) * Math.PI * 2 - Math.PI / 2;
      const minAngle = ((clock.minutes + clock.seconds / 60) / 60) * Math.PI * 2 - Math.PI / 2;

      ctx.strokeStyle = rgbCss(ink, 0.72);
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.2, radius * 0.036);
      ctx.beginPath();
      ctx.moveTo(0, analogY);
      ctx.lineTo(Math.cos(hrAngle) * radius * 0.48, analogY + Math.sin(hrAngle) * radius * 0.48);
      ctx.stroke();

      ctx.lineWidth = Math.max(1, radius * 0.024);
      ctx.beginPath();
      ctx.moveTo(0, analogY);
      ctx.lineTo(Math.cos(minAngle) * radius * 0.72, analogY + Math.sin(minAngle) * radius * 0.72);
      ctx.stroke();

      // Center pin
      ctx.fillStyle = rgbCss(ink, 0.78);
      ctx.beginPath();
      ctx.arc(0, analogY, Math.max(1.5, radius * 0.045), 0, Math.PI * 2);
      ctx.fill();

      // Digital readout underneath
      if (!isMini) {
        const fontPx = Math.max(16, Math.round(Math.min(w, h) * 0.078));
        ctx.fillStyle = rgbCss(ink, 0.78);
        ctx.font = `300 ${fontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(clock.time, 0, analogY + radius + fontPx * 0.36);

        ctx.fillStyle = rgbCss(ink, 0.5);
        ctx.font = `400 ${Math.max(11, Math.round(fontPx * 0.28))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.fillText(clock.date, 0, analogY + radius + fontPx * 1.48);
      }

      ctx.restore();
    }

    applyBrightnessDim(ctx, w, h, bright);
  }

  // ---------------------------------------------------------------------------
  // MAIN ENTRY POINT
  // ---------------------------------------------------------------------------
  function renderStudioFrame(ctx, w, h, state, tSec, opts) {
    const safeState = state || {};
    const options = opts || {};
    const time = Number.isFinite(tSec) ? tSec : 0;
    const mode = options.forceMode || safeState.screen || 'sweep';
    const swatch = getSwatch(safeState.tintPreset);
    const kelvinRgb = kelvinToRgb(safeState.colorTemp || 4200, getCalibOpts(safeState));
    const bright = clamp((safeState.brightness ?? 82) / 100, 0.1, 1);

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    if (mode === 'vfx') {
      renderVfx(ctx, w, h, safeState, time, options);
    } else if (mode === 'fill') {
      renderFill(ctx, w, h, safeState, swatch, kelvinRgb, bright);
    } else if (mode === 'backdrop') {
      renderBackdrop(ctx, w, h, safeState, time, swatch, kelvinRgb, bright);
    } else if (mode === 'gobos') {
      renderGobos(ctx, w, h, safeState, time, swatch, kelvinRgb, bright, options);
    } else if (mode === 'teleprompter') {
      renderTeleprompter(ctx, w, h, safeState, options);
    } else if (mode === 'calibrate') {
      renderCalibrate(ctx, w, h, safeState, time, options);
    } else if (mode === 'ambient') {
      renderAmbient(ctx, w, h, safeState, time, swatch, kelvinRgb, bright, options);
    } else {
      renderSweep(ctx, w, h, safeState, time, swatch, kelvinRgb, bright);
    }

    ctx.restore();
  }

  global.AtelierRenderer = { renderStudioFrame };
})(window);
