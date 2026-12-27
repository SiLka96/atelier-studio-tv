'use strict';

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const UPLOADS_DIR = path.join(ROOT, 'uploads');
const DATA_DIR = path.join(ROOT, 'data');
const PRESETS_FILE = path.join(DATA_DIR, 'presets.json');
const SUBSCRIPTION_FILE = path.join(DATA_DIR, 'subscription.json');
const TELEPROMPTER_FILE = path.join(DATA_DIR, 'teleprompter.json');

const TEST_PORT = 3848;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

// Minimal valid 1x1 PNG binary
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

let passed = 0;
let failed = 0;

function pass(name) {
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

function fail(name, err) {
  failed += 1;
  console.error(`  [FAIL] ${name}: ${err && err.message ? err.message : err}`);
}

async function test(name, fn) {
  try {
    await fn();
    pass(name);
  } catch (err) {
    fail(name, err);
  }
}

function section(title) {
  console.log(`\n=== ${title} ===`);
}

function httpRequest(method, urlPath, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: TEST_PORT,
        path: urlPath,
        method,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          const text = buf.toString('utf8');
          let json = null;
          try {
            json = JSON.parse(text);
          } catch {
            json = null;
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            text,
            json,
            buffer: buf,
          });
        });
      }
    );
    req.on('error', reject);
    if (body !== null) {
      if (Buffer.isBuffer(body)) {
        req.write(body);
      } else if (typeof body === 'string') {
        req.write(body);
      } else {
        const payload = JSON.stringify(body);
        req.setHeader('Content-Type', 'application/json');
        req.setHeader('Content-Length', Buffer.byteLength(payload));
        req.write(payload);
      }
    }
    req.end();
  });
}

function rawHttpGet(rawPath) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: '127.0.0.1', port: TEST_PORT }, () => {
      socket.write(`GET ${rawPath} HTTP/1.1\r\nHost: 127.0.0.1:${TEST_PORT}\r\nConnection: close\r\n\r\n`);
    });
    const chunks = [];
    socket.on('data', (c) => chunks.push(c));
    socket.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const statusMatch = /^HTTP\/1\.\d\s+(\d{3})/.exec(raw);
      resolve({ status: statusMatch ? Number(statusMatch[1]) : 0, raw });
    });
    socket.on('error', reject);
  });
}

async function waitForServer(timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await httpRequest('GET', '/api/health');
      if (res.status === 200) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 80));
  }
  throw new Error(`Server did not start on port ${TEST_PORT} within ${timeoutMs}ms`);
}

function computeExpectedBchFormat(ecLevelBits, maskPattern) {
  const data = (ecLevelBits << 3) | maskPattern; // 5 bits
  let rem = data << 10;
  const gen = 0b10100110111; // x^10 + x^8 + x^5 + x^4 + x^2 + x + 1
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= gen << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function checkFinderAt(matrix, row, col) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
      const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      const expected = isOuter || isInner ? 1 : 0;
      if (matrix[row + r][col + c] !== expected) {
        return false;
      }
    }
  }
  return true;
}

function snapshotFile(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath) : null;
}

function restoreFile(filePath, content) {
  if (content === null) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } else {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
}

async function run() {
  console.log('Atelier Studio Pro v2.1 — Automated Verification Suite');

  // ---------------------------------------------------------------------------
  // 1. Syntax checks
  // ---------------------------------------------------------------------------
  section('1. Syntax Checks (node --check)');
  const jsFiles = [
    path.join(ROOT, 'server.js'),
    path.join(ROOT, 'scripts', 'package-platforms.js'),
    ...fs.readdirSync(PUBLIC_DIR)
      .filter((f) => f.endsWith('.js'))
      .sort()
      .map((f) => path.join(PUBLIC_DIR, f)),
  ];

  for (const file of jsFiles) {
    const rel = path.relative(ROOT, file);
    await test(`node --check ${rel}`, () => {
      const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      assert.strictEqual(res.status, 0, res.stderr || res.stdout || 'Syntax check failed');
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Shared domain unit tests
  // ---------------------------------------------------------------------------
  section('2. Shared Domain Unit Tests (public/shared.js)');
  const shared = require(path.join(PUBLIC_DIR, 'shared.js'));

  const VALID_CONFIG_ENUMS = {
    screen: new Set(['home', 'backdrop', 'sweep', 'fill', 'vfx', 'gobos', 'teleprompter', 'calibrate', 'ambient', 'media']),
    theme: new Set(['light', 'dark']),
    tintPreset: new Set(Object.keys(shared.SWATCHES)),
    fillRightTint: new Set(Object.keys(shared.SWATCHES)),
    vfxColor: new Set(['green', 'blue', 'black', 'white', 'grey18']),
    vfxMarkers: new Set(['none', '3x3', '5x5', 'corners', 'reels916']),
    goboPattern: new Set(['blinds', 'window', 'arch', 'botanical', 'prism']),
    calibratePattern: new Set(['bars', 'grayscale', 'grid', 'solidcycle', 'safezones']),
    ambientStyle: new Set(['clock', 'passepartout', 'minimal']),
    mediaFit: new Set(['cover', 'contain', 'matte']),
  };

  const VALID_CONFIG_RANGES = {
    brightness: [10, 100],
    colorTemp: [2700, 6500],
    blur: [0, 100],
    bokehDensity: [0, 100],
    vignette: [0, 100],
    sweepSpeed: [0, 100],
    sweepWidth: [10, 80],
    sweepAngle: [-60, 60],
    sweepPosition: [0, 100],
    fillTintMix: [0, 100],
    fillRightTemp: [2700, 6500],
    vfxGain: [20, 100],
    goboSoftness: [0, 100],
    goboAngle: [-60, 60],
    goboDrift: [0, 100],
    prompterSpeed: [0, 100],
    prompterFontSize: [28, 96],
    prompterProgress: [0, 100],
    sequencerIntervalSec: [5, 120],
  };

  const VALID_CONFIG_BOOLS = new Set([
    'locked', 'hudVisible', 'filmGrain', 'sweepDual', 'fillSplit',
    'prompterMirror', 'prompterPlaying', 'ambientShowClock',
    'sequencerActive', 'oledGuard', 'soundClick',
  ]);

  const VALID_SLEEP_MINUTES = new Set([0, 15, 30, 60, 120]);

  await test('SWATCHES has 8 keys', () => {
    assert.strictEqual(Object.keys(shared.SWATCHES).length, 8);
  });

  await test('VFX_COLORS has 5 keys (green, blue, black, white, grey18)', () => {
    const keys = Object.keys(shared.VFX_COLORS).sort();
    assert.deepStrictEqual(keys, ['black', 'blue', 'green', 'grey18', 'white']);
  });

  await test('MODES has 8 modes', () => {
    assert.strictEqual(shared.MODES.length, 8);
    const ids = shared.MODES.map((m) => m.id);
    for (const req of ['backdrop', 'sweep', 'fill', 'vfx', 'gobos', 'teleprompter', 'calibrate', 'ambient']) {
      assert.ok(ids.includes(req), `Missing mode ${req}`);
    }
  });

  await test('BUILTIN_PRESETS has >= 26 presets (10 free, 16 pro)', () => {
    assert.ok(shared.BUILTIN_PRESETS.length >= 26, `Expected >= 26, got ${shared.BUILTIN_PRESETS.length}`);
    const freeCount = shared.BUILTIN_PRESETS.filter((p) => p.tier === 'free').length;
    const proCount = shared.BUILTIN_PRESETS.filter((p) => p.tier === 'pro').length;
    assert.strictEqual(freeCount, 10, `Expected 10 free presets, got ${freeCount}`);
    assert.strictEqual(proCount, 16, `Expected 16 pro presets, got ${proCount}`);
  });

  await test('Every BUILTIN_PRESET config matches valid server/renderer schema', () => {
    for (const preset of shared.BUILTIN_PRESETS) {
      assert.ok(preset.id && preset.name && preset.category && preset.tier, `Incomplete preset ${JSON.stringify(preset)}`);
      assert.ok(preset.config && typeof preset.config === 'object', `Preset ${preset.id} missing config`);
      for (const [key, val] of Object.entries(preset.config)) {
        if (VALID_CONFIG_ENUMS[key]) {
          assert.ok(
            typeof val === 'string' && VALID_CONFIG_ENUMS[key].has(val),
            `Preset "${preset.id}" has invalid enum value ${key}=${JSON.stringify(val)}`
          );
        } else if (VALID_CONFIG_RANGES[key]) {
          const [min, max] = VALID_CONFIG_RANGES[key];
          assert.ok(
            typeof val === 'number' && val >= min && val <= max,
            `Preset "${preset.id}" has out-of-range ${key}=${val} (expected ${min}..${max})`
          );
        } else if (VALID_CONFIG_BOOLS.has(key)) {
          assert.strictEqual(typeof val, 'boolean', `Preset "${preset.id}" ${key} must be boolean`);
        } else if (key === 'sleepTimerMinutes') {
          assert.ok(VALID_SLEEP_MINUTES.has(val), `Preset "${preset.id}" invalid sleepTimerMinutes=${val}`);
        } else {
          assert.fail(`Preset "${preset.id}" has unknown config key "${key}"`);
        }
      }
    }
  });

  await test('kelvinToRgb(2700) is warmer (R > B) and kelvinToRgb(6500) is balanced/cool', () => {
    const warm = shared.kelvinToRgb(2700);
    const cool = shared.kelvinToRgb(6500);
    assert.ok(warm[0] > warm[2], `Expected 2700K R(${warm[0]}) > B(${warm[2]})`);
    assert.ok(cool[2] >= warm[2], `Expected 6500K B(${cool[2]}) >= 2700K B(${warm[2]})`);
    assert.ok(Math.abs(cool[0] - cool[2]) <= 20, `Expected 6500K near-balanced RGB, got ${cool}`);
  });

  await test('canAccessFeature gates pro features on free and allows all on pro', () => {
    for (const mode of ['backdrop', 'sweep', 'fill', 'vfx', 'calibrate', 'ambient']) {
      assert.strictEqual(shared.canAccessFeature(mode, 'free'), true, `free should access ${mode}`);
      assert.strictEqual(shared.canAccessFeature(mode, 'pro'), true, `pro should access ${mode}`);
    }
    for (const proFeature of ['gobos', 'teleprompter', 'unlimited_media', 'unlimited_presets', 'fill_split', 'sweep_dual', 'presets_export']) {
      assert.strictEqual(shared.canAccessFeature(proFeature, 'free'), false, `free must NOT access ${proFeature}`);
      assert.strictEqual(shared.canAccessFeature(proFeature, 'pro'), true, `pro should access ${proFeature}`);
    }
  });

  // ---------------------------------------------------------------------------
  // 2b. Localization unit tests (public/i18n-tv.js)
  // ---------------------------------------------------------------------------
  section('2b. Localization Unit Tests (public/i18n-tv.js)');
  const i18n = require(path.join(PUBLIC_DIR, 'i18n-tv.js'));

  await test('SUPPORTED_LANGS contains ru and en', () => {
    assert.ok(Array.isArray(i18n.SUPPORTED_LANGS), 'SUPPORTED_LANGS must be an array');
    assert.ok(i18n.SUPPORTED_LANGS.includes('ru'), 'Missing ru in SUPPORTED_LANGS');
    assert.ok(i18n.SUPPORTED_LANGS.includes('en'), 'Missing en in SUPPORTED_LANGS');
  });

  await test('STRINGS.ru keys match STRINGS.en keys exactly', () => {
    const ruKeys = Object.keys(i18n.STRINGS.ru).sort();
    const enKeys = Object.keys(i18n.STRINGS.en).sort();
    assert.deepStrictEqual(ruKeys, enKeys);
  });

  await test('t() interpolates variables and getModeCopy() covers all 9 modes in ru & en', () => {
    const timer = i18n.t('ru', 'preview_timer', { sec: 15 });
    assert.ok(timer.includes('15'), `Expected preview_timer to contain '15', got ${JSON.stringify(timer)}`);

    const modeIds = ['backdrop', 'sweep', 'fill', 'gobos', 'vfx', 'teleprompter', 'media', 'ambient', 'calibrate'];
    for (const lang of ['ru', 'en']) {
      for (const id of modeIds) {
        const copy = i18n.getModeCopy(lang, id);
        assert.ok(copy && typeof copy.title === 'string' && copy.title.trim().length > 0, `Empty title for ${lang}/${id}`);
        assert.ok(typeof copy.subtitle === 'string' && copy.subtitle.trim().length > 0, `Empty subtitle for ${lang}/${id}`);
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 2c. Static UX & schema landmark audit
  // ---------------------------------------------------------------------------
  section('2c. Static UX & Schema Landmark Audit');

  await test('public/index.html contains v2.1 landmarks and /i18n-tv.js', () => {
    const indexHtml = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
    for (const marker of ['id="tv-home"', 'id="more-drawer-backdrop"', 'id="pro-preview-bar"', 'id="pro-modal-backdrop"', '/i18n-tv.js']) {
      assert.ok(indexHtml.includes(marker), `public/index.html missing ${marker}`);
    }
  });

  await test('public/tv.js uses canonical calibratePattern/filmGrain and zero legacy aliases', () => {
    const tvSrc = fs.readFileSync(path.join(PUBLIC_DIR, 'tv.js'), 'utf8');
    assert.ok(tvSrc.includes('calibratePattern'), 'public/tv.js missing canonical calibratePattern');
    assert.ok(tvSrc.includes('filmGrain'), 'public/tv.js missing canonical filmGrain');
    assert.strictEqual(tvSrc.includes('calPattern'), false, 'public/tv.js must not contain legacy calPattern');
    assert.strictEqual(tvSrc.includes('grainEnabled'), false, 'public/tv.js must not contain legacy grainEnabled');
  });

  await test('public/remote.html contains /i18n-tv.js and #remote-pro-banner', () => {
    const remoteHtml = fs.readFileSync(path.join(PUBLIC_DIR, 'remote.html'), 'utf8');
    assert.ok(remoteHtml.includes('/i18n-tv.js'), 'public/remote.html missing /i18n-tv.js');
    assert.ok(remoteHtml.includes('id="remote-pro-banner"'), 'public/remote.html missing #remote-pro-banner');
  });

  await test('public/index.html and public/remote.html use relative asset paths', () => {
    for (const file of ['index.html', 'remote.html']) {
      const html = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8');
      assert.strictEqual(/(?:src|href)=["']\/styles\.css["']/.test(html), false, `${file} must not use root-leading /styles.css`);
      assert.strictEqual(/(?:src|href)=["']\/tv\.js["']/.test(html), false, `${file} must not use root-leading /tv.js`);
      assert.strictEqual(/(?:src|href)=["']\/[a-zA-Z0-9_-]+\.(?:css|js|svg|json)["']/.test(html), false, `${file} must not use root-leading local asset paths`);
    }
  });

  await test('public/index.html and public/about.html contain valid SoftwareApplication JSON-LD', () => {
    const ldRe = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    for (const file of ['index.html', 'about.html']) {
      const html = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8');
      const blocks = [];
      let m;
      while ((m = ldRe.exec(html)) !== null) {
        blocks.push(m[1].trim());
      }
      assert.ok(blocks.length > 0, `public/${file} missing application/ld+json block`);
      let foundSoftwareApp = false;
      for (let i = 0; i < blocks.length; i++) {
        let parsed;
        try {
          parsed = JSON.parse(blocks[i]);
        } catch (err) {
          assert.fail(`public/${file} JSON-LD block #${i + 1} failed to parse: ${err.message}`);
        }
        const items = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed && parsed['@graph'])
            ? parsed['@graph']
            : [parsed];
        if (items.some((item) => item && item['@type'] === 'SoftwareApplication')) {
          foundSoftwareApp = true;
        }
      }
      assert.ok(foundSoftwareApp, `public/${file} JSON-LD missing @type SoftwareApplication`);
    }
  });

  // ---------------------------------------------------------------------------
  // 3. QR generator tests
  // ---------------------------------------------------------------------------
  section('3. Offline QR Generator Tests (public/qr.js)');
  const qr = require(path.join(PUBLIC_DIR, 'qr.js'));
  const qrSrc = fs.readFileSync(path.join(PUBLIC_DIR, 'qr.js'), 'utf8');

  await test('All 8 BCH(15,5) format strings match ISO/IEC 18004 (EC Level L = 01)', () => {
    const match = /const\s+FORMAT_INFO_L\s*=\s*\[([\s\S]*?)\];/.exec(qrSrc);
    assert.ok(match, 'Could not find FORMAT_INFO_L in public/qr.js');
    const actual = match[1].match(/0x[0-9a-fA-F]+/g).map((h) => parseInt(h, 16));
    assert.strictEqual(actual.length, 8, 'Expected 8 format strings');
    const expected = [];
    for (let mask = 0; mask < 8; mask++) {
      expected.push(computeExpectedBchFormat(0b01, mask));
    }
    assert.deepStrictEqual(actual, expected);
  });

  await test('Version 2 matrix (25x25), finder patterns, dark module, valid SVG', () => {
    const payload = 'http://192.168.1.50:3737/remote'; // 31 bytes -> Version 2 (cap 32)
    const m = qr.createMatrix(payload);
    assert.strictEqual(m.length, 25, `Expected size 25, got ${m.length}`);
    assert.ok(checkFinderAt(m, 0, 0), 'Top-left finder invalid');
    assert.ok(checkFinderAt(m, 0, 25 - 7), 'Top-right finder invalid');
    assert.ok(checkFinderAt(m, 25 - 7, 0), 'Bottom-left finder invalid');
    assert.strictEqual(m[25 - 8][8], 1, 'Dark module missing');
    const svg = qr.toSvgString(payload);
    assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'), 'Invalid SVG wrapper');
    assert.ok(svg.includes('<path d="M'), 'SVG missing path data');
  });

  await test('Version 4 matrix (33x33), finder patterns, dark module, valid SVG', () => {
    const payload = 'https://atelier-studio.local:3737/remote?session=alpha-0123456789'; // 67 bytes -> Version 4 (cap 78)
    const m = qr.createMatrix(payload);
    assert.strictEqual(m.length, 33, `Expected size 33, got ${m.length}`);
    assert.ok(checkFinderAt(m, 0, 0), 'Top-left finder invalid');
    assert.ok(checkFinderAt(m, 0, 33 - 7), 'Top-right finder invalid');
    assert.ok(checkFinderAt(m, 33 - 7, 0), 'Bottom-left finder invalid');
    assert.strictEqual(m[33 - 8][8], 1, 'Dark module missing');
    const svg = qr.toSvgString(payload, { bg: '#FFFFFF' });
    assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'), 'Invalid SVG wrapper');
    assert.ok(svg.includes('fill="#FFFFFF"'), 'SVG missing background rect');
  });

  // ---------------------------------------------------------------------------
  // 4. Live HTTP / API / Security Tests
  // ---------------------------------------------------------------------------
  section(`4. Live HTTP/API & Security Tests (PORT=${TEST_PORT})`);

  const prevPresets = snapshotFile(PRESETS_FILE);
  const prevSubscription = snapshotFile(SUBSCRIPTION_FILE);
  const prevTeleprompter = snapshotFile(TELEPROMPTER_FILE);
  const prevUploads = new Set(fs.existsSync(UPLOADS_DIR) ? fs.readdirSync(UPLOADS_DIR) : []);

  // Ensure clean starting state for tests
  restoreFile(SUBSCRIPTION_FILE, null);
  restoreFile(TELEPROMPTER_FILE, null);
  restoreFile(PRESETS_FILE, '[]\n');

  const child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { ...process.env, PORT: String(TEST_PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await waitForServer();

    await test('Static & core routes return 200', async () => {
      for (const route of ['/', '/remote', '/remote.html', '/about.html', '/robots.txt', '/sitemap.xml', '/privacy.html', '/terms.html', '/manifest.json', '/sw.js', '/icon.svg', '/billing.js', '/api/info']) {
        const res = await httpRequest('GET', route);
        assert.strictEqual(res.status, 200, `${route} returned ${res.status}`);
        assert.ok(res.buffer.length > 0, `${route} returned empty body`);
      }
    });

    await test('GET /api/health returns version 2.0.0', async () => {
      const res = await httpRequest('GET', '/api/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.ok, true);
      assert.strictEqual(res.json.version, '2.0.0');
    });

    await test('State transitions for all 8 modes & v2 fields', async () => {
      const modes = ['backdrop', 'sweep', 'fill', 'vfx', 'gobos', 'teleprompter', 'calibrate', 'ambient'];
      for (const screen of modes) {
        const res = await httpRequest('POST', '/api/state', { body: { screen } });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.json.screen, screen);
      }

      const before = Date.now();
      const patchRes = await httpRequest('POST', '/api/state', {
        body: {
          fillSplit: true,
          sweepDual: true,
          sweepSpeed: 0,
          vfxColor: 'grey18',
          vfxMarkers: 'reels916',
          goboPattern: 'botanical',
          calibratePattern: 'safezones',
          sleepTimerMinutes: 30,
        },
      });
      assert.strictEqual(patchRes.status, 200);
      assert.strictEqual(patchRes.json.fillSplit, true);
      assert.strictEqual(patchRes.json.sweepDual, true);
      assert.strictEqual(patchRes.json.sweepSpeed, 0);
      assert.strictEqual(patchRes.json.vfxColor, 'grey18');
      assert.strictEqual(patchRes.json.vfxMarkers, 'reels916');
      assert.strictEqual(patchRes.json.goboPattern, 'botanical');
      assert.strictEqual(patchRes.json.calibratePattern, 'safezones');
      assert.strictEqual(patchRes.json.sleepTimerMinutes, 30);
      assert.ok(
        typeof patchRes.json.sleepEndsAt === 'number' && patchRes.json.sleepEndsAt > before,
        `Expected sleepEndsAt > ${before}, got ${patchRes.json.sleepEndsAt}`
      );
    });

    await test('POST /api/state accepts lang ru/en and rejects invalid lang zz', async () => {
      const ru = await httpRequest('POST', '/api/state', { body: { lang: 'ru' } });
      assert.strictEqual(ru.status, 200);
      assert.strictEqual(ru.json.lang, 'ru');

      const en = await httpRequest('POST', '/api/state', { body: { lang: 'en' } });
      assert.strictEqual(en.status, 200);
      assert.strictEqual(en.json.lang, 'en');

      const invalid = await httpRequest('POST', '/api/state', { body: { lang: 'zz' } });
      assert.strictEqual(invalid.status, 200);
      assert.strictEqual(invalid.json.lang, 'en', `Invalid lang 'zz' should leave lang unchanged ('en'), got ${invalid.json.lang}`);
    });

    await test('Anti-spoofing: POST /api/state cannot escalate planTier', async () => {
      const res = await httpRequest('POST', '/api/state', {
        body: { planTier: 'pro', planType: 'lifetime' },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.planTier, 'free');
      assert.strictEqual(res.json.planType, null);
    });

    await test('Reset subscription to free succeeds', async () => {
      const res = await httpRequest('POST', '/api/subscription/reset');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.planTier, 'free');
    });

    await test('Free-tier gating: 1st PNG upload -> 201, 2nd PNG upload -> 402 PRO_REQUIRED', async () => {
      const up1 = await httpRequest('POST', '/api/upload?name=test-1.png', {
        headers: { 'Content-Type': 'image/png', 'Content-Length': TINY_PNG.length },
        body: TINY_PNG,
      });
      assert.strictEqual(up1.status, 201, `1st upload returned ${up1.status}`);

      const up2 = await httpRequest('POST', '/api/upload?name=test-2.png', {
        headers: { 'Content-Type': 'image/png', 'Content-Length': TINY_PNG.length },
        body: TINY_PNG,
      });
      assert.strictEqual(up2.status, 402, `2nd upload expected 402, got ${up2.status}`);
      assert.strictEqual(up2.json.code, 'PRO_REQUIRED');
    });

    await test('Free-tier gating: 2 presets -> 201, 3rd preset -> 402 PRO_REQUIRED', async () => {
      const p1 = await httpRequest('POST', '/api/presets', { body: { name: 'Free One', config: { screen: 'fill' } } });
      const p2 = await httpRequest('POST', '/api/presets', { body: { name: 'Free Two', config: { screen: 'sweep' } } });
      assert.strictEqual(p1.status, 201);
      assert.strictEqual(p2.status, 201);

      const p3 = await httpRequest('POST', '/api/presets', { body: { name: 'Blocked Three', config: { screen: 'vfx' } } });
      assert.strictEqual(p3.status, 402);
      assert.strictEqual(p3.json.code, 'PRO_REQUIRED');
    });

    await test('Subscription upgrade flow: start_trial, invalid redeem, valid redeem, pro unlocks', async () => {
      const trial = await httpRequest('POST', '/api/subscription', { body: { action: 'start_trial' } });
      assert.strictEqual(trial.status, 200);
      assert.strictEqual(trial.json.planTier, 'pro');
      assert.strictEqual(trial.json.planType, 'trial');

      const bad = await httpRequest('POST', '/api/subscription', { body: { action: 'redeem', code: 'BADCODE' } });
      assert.strictEqual(bad.status, 400);

      const good = await httpRequest('POST', '/api/subscription', { body: { action: 'redeem', code: 'ATELIER-PRO-2026' } });
      assert.strictEqual(good.status, 200);
      assert.strictEqual(good.json.planTier, 'pro');
      assert.strictEqual(good.json.planType, 'lifetime');

      const upPro = await httpRequest('POST', '/api/upload?name=test-pro.png', {
        headers: { 'Content-Type': 'image/png', 'Content-Length': TINY_PNG.length },
        body: TINY_PNG,
      });
      assert.strictEqual(upPro.status, 201, `Pro 2nd upload returned ${upPro.status}`);

      const pPro = await httpRequest('POST', '/api/presets', { body: { name: 'Pro Three', config: { screen: 'gobos', goboPattern: 'botanical' } } });
      assert.strictEqual(pPro.status, 201, `Pro 3rd preset returned ${pPro.status}`);

      const reset = await httpRequest('POST', '/api/subscription/reset');
      assert.strictEqual(reset.status, 200);
      assert.strictEqual(reset.json.planTier, 'free');
    });

    await test('Teleprompter script sync GET default & POST persist', async () => {
      const def = await httpRequest('GET', '/api/teleprompter');
      assert.strictEqual(def.status, 200);
      assert.ok(def.json.script.includes('Atelier Studio Pro'));

      const custom = 'Line one from QA suite.\nLine two synced cleanly.';
      const post = await httpRequest('POST', '/api/teleprompter', { body: { script: custom } });
      assert.strictEqual(post.status, 200);
      assert.strictEqual(post.json.script, custom);

      const after = await httpRequest('GET', '/api/teleprompter');
      assert.strictEqual(after.status, 200);
      assert.strictEqual(after.json.script, custom);
    });

    await test('Preset export attachment & import sanitization + free cap', async () => {
      const exp = await httpRequest('GET', '/api/presets/export');
      assert.strictEqual(exp.status, 200);
      assert.ok(
        (exp.headers['content-disposition'] || '').includes('atelier-presets.json'),
        'Missing atelier-presets.json Content-Disposition'
      );
      assert.ok(Array.isArray(exp.json.presets));

      // Currently on free with 3 existing presets -> importing more must return 402
      const impBlocked = await httpRequest('POST', '/api/presets/import', {
        body: {
          presets: [
            { id: 'imp-1', name: 'Imported 1', config: { screen: 'fill', brightness: 999, hackedKey: 'nope' } },
          ],
        },
      });
      assert.strictEqual(impBlocked.status, 402);
      assert.strictEqual(impBlocked.json.code, 'PRO_REQUIRED');

      // Upgrade to pro briefly to verify sanitization on import
      await httpRequest('POST', '/api/subscription', { body: { action: 'start_trial' } });
      const impOk = await httpRequest('POST', '/api/presets/import', {
        body: {
          presets: [
            { id: 'imp-1', name: 'Imported 1', config: { screen: 'fill', brightness: 999, hackedKey: 'nope' } },
          ],
        },
      });
      assert.strictEqual(impOk.status, 200);
      const imported = impOk.json.presets.find((p) => p.id === 'imp-1');
      assert.ok(imported, 'Imported preset missing');
      assert.strictEqual(imported.config.brightness, 100, 'Brightness should be clamped to 100');
      assert.strictEqual(imported.config.hackedKey, undefined, 'Unknown key should be stripped');
      await httpRequest('POST', '/api/subscription/reset');
    });

    await test('Security: path traversal blocked (403/404) & .exe upload rejected (400)', async () => {
      const trav = await rawHttpGet('/../package.json');
      assert.ok(trav.status === 403 || trav.status === 404, `Expected 403/404 for traversal, got ${trav.status}`);

      const badExt = await httpRequest('POST', '/api/upload?name=evil.exe', {
        headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': 4 },
        body: Buffer.from('MZ00'),
      });
      assert.strictEqual(badExt.status, 400, `Expected 400 for .exe upload, got ${badExt.status}`);
    });
  } finally {
    child.kill('SIGTERM');
    await new Promise((resolve) => {
      child.once('exit', resolve);
      setTimeout(resolve, 1500);
    });

    // Clean up any files uploaded during test
    if (fs.existsSync(UPLOADS_DIR)) {
      for (const entry of fs.readdirSync(UPLOADS_DIR)) {
        if (!prevUploads.has(entry)) {
          fs.unlinkSync(path.join(UPLOADS_DIR, entry));
        }
      }
    }

    // Restore data files to exact pre-test state
    restoreFile(PRESETS_FILE, prevPresets);
    restoreFile(SUBSCRIPTION_FILE, prevSubscription);
    restoreFile(TELEPROMPTER_FILE, prevTeleprompter);
  }

  // ---------------------------------------------------------------------------
  // 5. Multi-platform packaging verification
  // ---------------------------------------------------------------------------
  section('5. Multi-Platform Packaging Verification');
  await test('scripts/package-platforms.js succeeds and writes required artifacts', () => {
    const res = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'package-platforms.js')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    assert.strictEqual(res.status, 0, res.stderr || res.stdout || 'Packaging failed');

    const requiredFiles = [
      'dist/web-pwa/index.html',
      'dist/web-pwa/i18n-tv.js',
      'dist/tizen/config.xml',
      'dist/tizen/i18n-tv.js',
      'dist/webos/appinfo.json',
      'dist/webos/i18n-tv.js',
      'dist/android-tv-assets/index.html',
      'dist/android-tv-assets/i18n-tv.js',
      'platforms/android-tv/AndroidManifest.xml',
      'platforms/android-tv/app/src/main/assets/web/index.html',
      'dist/BUILD_MANIFEST.json',
    ];
    for (const rel of requiredFiles) {
      const full = path.join(ROOT, rel);
      assert.ok(fs.existsSync(full), `Missing ${rel}`);
      assert.ok(fs.statSync(full).size > 0, `Empty file ${rel}`);
    }
  });

  // ---------------------------------------------------------------------------
  // 6. Release Binary Archive Verification
  // ---------------------------------------------------------------------------
  section('6. Release Binary Archive Verification');
  const RELEASES_DIR = path.join(ROOT, 'releases');
  const AR_MAGIC = Buffer.from('!<arch>\n', 'ascii');
  const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
  const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  function readMagic(relPath, length) {
    const full = path.join(RELEASES_DIR, relPath);
    assert.ok(fs.existsSync(full), `Missing release file: releases/${relPath}`);
    const fd = fs.openSync(full, 'r');
    try {
      const buf = Buffer.alloc(length);
      const bytesRead = fs.readSync(fd, buf, 0, length, 0);
      assert.strictEqual(bytesRead, length, `File too short: releases/${relPath}`);
      return buf;
    } finally {
      fs.closeSync(fd);
    }
  }

  await test('com.atelier.studio_2.1.0_all.ipk starts with Unix ar magic', () => {
    const magic = readMagic('com.atelier.studio_2.1.0_all.ipk', AR_MAGIC.length);
    assert.ok(magic.equals(AR_MAGIC), `Invalid ar magic: ${magic.toString('hex')}`);
  });

  await test('AtelierStudio-2.1.0.wgt and atelier-roku-channel-v2.1.0.zip start with ZIP magic', () => {
    for (const rel of ['AtelierStudio-2.1.0.wgt', 'atelier-roku-channel-v2.1.0.zip']) {
      const magic = readMagic(rel, ZIP_MAGIC.length);
      assert.ok(magic.equals(ZIP_MAGIC), `Invalid ZIP magic for ${rel}: ${magic.toString('hex')}`);
    }
  });

  await test('store-kit icon-512x512.png and tv-banner-320x180.png start with PNG magic', () => {
    for (const rel of ['store-kit/icon-512x512.png', 'store-kit/tv-banner-320x180.png']) {
      const magic = readMagic(rel, PNG_MAGIC.length);
      assert.ok(magic.equals(PNG_MAGIC), `Invalid PNG magic for ${rel}: ${magic.toString('hex')}`);
    }
  });

  console.log(`\n========================================`);
  console.log(`TOTAL: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
