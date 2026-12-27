const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3737;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');
const PRESETS_FILE = path.join(DATA_DIR, 'presets.json');
const SUBSCRIPTION_FILE = path.join(DATA_DIR, 'subscription.json');
const TELEPROMPTER_FILE = path.join(DATA_DIR, 'teleprompter.json');
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_SCRIPT_CHARS = 20000;
const LICENSE_KEY_RE = /^ATELIER-[A-Z0-9]{3,8}-[A-Z0-9]{3,8}$/;

let billingConfig = null;
try {
  billingConfig = require('./public/billing.js');
} catch {
  billingConfig = null;
}

const FREE_LIMITS = (billingConfig && billingConfig.FREE_LIMITS) || {
  maxMedia: 1,
  maxUserPresets: 2,
};

const PRO_LIMITS = (billingConfig && billingConfig.PRO_LIMITS) || {
  maxMedia: Infinity,
  maxUserPresets: 48,
};

const PLANS = (billingConfig && billingConfig.PLANS) || {
  monthly: {
    id: 'monthly',
    name: 'Monthly',
    price: '$2.99',
    period: '/ mo',
    billingNote: 'Cancel anytime',
    badge: null,
  },
  annual: {
    id: 'annual',
    name: 'Annual',
    price: '$19.99',
    period: '/ yr',
    billingNote: '$1.67 / mo billed annually',
    badge: 'Save 44%',
  },
  lifetime: {
    id: 'lifetime',
    name: 'Lifetime',
    price: '$29.99',
    period: 'one-time',
    billingNote: 'Pay once, own forever',
    badge: 'Best Value',
  },
  trial: {
    id: 'trial',
    name: '7-Day Free Trial',
    price: '$0',
    period: '7 days',
    billingNote: 'Then $19.99/yr or cancel anytime',
    badge: 'Try Free',
  },
};

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
};

const ALLOWED_MEDIA_EXT = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm',
]);

const TINT_PRESETS = [
  'cream', 'blush', 'sage', 'mist', 'stone', 'lavender', 'peach', 'matcha',
];

const DEFAULT_SUBSCRIPTION = {
  planTier: 'free',
  planType: null,
  activatedAt: null,
  trialEndsAt: null,
  licenseKey: null,
};

const DEFAULT_TELEPROMPTER_SCRIPT = [
  'Welcome to Atelier Studio Pro.',
  '',
  'Take a calm breath, relax your shoulders, and look softly toward the lens.',
  '',
  'You can edit this script from the phone remote or directly in the teleprompter controls.',
  '',
  'Adjust scroll speed, font size, or toggle mirror mode whenever you are ready to roll.',
].join('\n');

const DEFAULT_STATE = {
  screen: 'home', // 'home' | 'backdrop' | 'sweep' | 'fill' | 'vfx' | 'gobos' | 'teleprompter' | 'calibrate' | 'ambient' | 'media'
  theme: 'light', // 'light' | 'dark'
  lang: 'ru', // 'ru' | 'en'
  locked: false,
  hudVisible: true,
  brightness: 82, // 10..100
  colorTemp: 4200, // 2700..6500
  tintPreset: 'mist', // 8 swatch enum
  filmGrain: false,
  blur: 64, // 0..100
  bokehDensity: 45, // 0..100
  vignette: 15, // 0..100
  sweepSpeed: 35, // 0..100
  sweepWidth: 38, // 10..80
  sweepAngle: 32, // -60..60
  sweepPosition: 50, // 0..100
  sweepDual: false,
  fillTintMix: 18, // 0..100
  fillSplit: false,
  fillRightTemp: 5200, // 2700..6500
  fillRightTint: 'peach', // 8 swatch enum
  vfxColor: 'green', // 'green' | 'blue' | 'black' | 'white' | 'grey18'
  vfxMarkers: '3x3', // 'none' | '3x3' | '5x5' | 'corners' | 'reels916'
  vfxGain: 80, // 20..100
  goboPattern: 'blinds', // 'blinds' | 'window' | 'arch' | 'botanical' | 'prism'
  goboSoftness: 50, // 0..100
  goboAngle: 24, // -60..60
  goboDrift: 20, // 0..100
  prompterSpeed: 35, // 0..100
  prompterFontSize: 48, // 28..96
  prompterMirror: false,
  prompterPlaying: false,
  prompterProgress: 0, // 0..100
  calibratePattern: 'bars', // 'bars' | 'grayscale' | 'grid' | 'solidcycle' | 'safezones'
  ambientStyle: 'clock', // 'clock' | 'passepartout' | 'minimal'
  ambientShowClock: true,
  sleepTimerMinutes: 0, // 0 | 15 | 30 | 60 | 120
  sleepEndsAt: null, // number timestamp or null
  activeMedia: null, // filename inside /uploads
  mediaFit: 'cover', // 'cover' | 'contain' | 'matte'
  sequencerActive: false,
  sequencerIntervalSec: 20, // 5..120
  hzMode: 50, // 50 | 60
  oledGuard: true,
  soundClick: false,
  activePresetId: 'morning-mist',
  planTier: 'free', // 'free' | 'pro'
  planType: null, // null | 'trial' | 'monthly' | 'annual' | 'lifetime'
  connectedClients: 0,
  updatedAt: Date.now(),
};

function loadSubscription() {
  try {
    if (fs.existsSync(SUBSCRIPTION_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SUBSCRIPTION_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        const planTier = parsed.planTier === 'pro' ? 'pro' : 'free';
        const allowedPlanTypes = new Set(['trial', 'monthly', 'annual', 'lifetime']);
        const planType = planTier === 'pro' && allowedPlanTypes.has(parsed.planType)
          ? parsed.planType
          : null;
        return {
          planTier,
          planType,
          activatedAt: typeof parsed.activatedAt === 'number' ? parsed.activatedAt : null,
          trialEndsAt: typeof parsed.trialEndsAt === 'number' ? parsed.trialEndsAt : null,
          licenseKey: typeof parsed.licenseKey === 'string' ? parsed.licenseKey : null,
        };
      }
    }
  } catch {
    // ignore corrupt file
  }
  return { ...DEFAULT_SUBSCRIPTION };
}

function saveSubscription(sub) {
  fs.writeFileSync(SUBSCRIPTION_FILE, JSON.stringify(sub, null, 2), 'utf8');
}

function subscriptionPayload(sub = subscription) {
  return {
    planTier: sub.planTier,
    planType: sub.planType,
    activatedAt: sub.activatedAt,
    trialEndsAt: sub.trialEndsAt,
    licenseKey: sub.licenseKey,
    plans: PLANS,
  };
}

function loadTeleprompter() {
  try {
    if (fs.existsSync(TELEPROMPTER_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(TELEPROMPTER_FILE, 'utf8'));
      if (parsed && typeof parsed.script === 'string') {
        return {
          script: parsed.script.slice(0, MAX_SCRIPT_CHARS),
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
        };
      }
    }
  } catch {
    // ignore corrupt file
  }
  return {
    script: DEFAULT_TELEPROMPTER_SCRIPT,
    updatedAt: Date.now(),
  };
}

function saveTeleprompter(data) {
  fs.writeFileSync(TELEPROMPTER_FILE, JSON.stringify(data, null, 2), 'utf8');
}

let subscription = loadSubscription();
let teleprompter = loadTeleprompter();
let state = {
  ...DEFAULT_STATE,
  planTier: subscription.planTier,
  planType: subscription.planType,
  updatedAt: Date.now(),
};
const sseClients = new Map(); // id -> { res, role }

function loadUserPresets() {
  try {
    if (fs.existsSync(PRESETS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PRESETS_FILE, 'utf8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore corrupt file
  }
  return [];
}

function saveUserPresets(presets) {
  fs.writeFileSync(PRESETS_FILE, JSON.stringify(presets, null, 2), 'utf8');
}

function getLocalLanIp() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        const lower = name.toLowerCase();
        const isVirtual =
          lower.includes('virtual') ||
          lower.includes('vmware') ||
          lower.includes('vbox') ||
          lower.includes('hyper-v') ||
          lower.includes('docker') ||
          lower.includes('wsl') ||
          lower.includes('tailscale');
        candidates.push({
          address: net.address,
          isVirtual,
          isPrivate: /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))\./.test(net.address),
        });
      }
    }
  }
  candidates.sort((a, b) => {
    if (a.isVirtual !== b.isVirtual) return a.isVirtual ? 1 : -1;
    if (a.isPrivate !== b.isPrivate) return a.isPrivate ? -1 : 1;
    return 0;
  });
  return candidates[0] ? candidates[0].address : 'localhost';
}

function listMedia() {
  try {
    const entries = fs.readdirSync(UPLOADS_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile())
      .map((e) => {
        const ext = path.extname(e.name).toLowerCase();
        if (!ALLOWED_MEDIA_EXT.has(ext)) return null;
        const stat = fs.statSync(path.join(UPLOADS_DIR, e.name));
        return {
          name: e.name,
          url: `/media/${encodeURIComponent(e.name)}`,
          type: ext === '.mp4' || ext === '.webm' ? 'video' : 'image',
          size: stat.size,
          modifiedAt: stat.mtimeMs,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.modifiedAt - a.modifiedAt);
  } catch {
    return [];
  }
}

function countRemotes() {
  let count = 0;
  for (const client of sseClients.values()) {
    if (client.role === 'remote') count += 1;
  }
  return count;
}

function broadcast(eventName, payload) {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(data);
    } catch {
      sseClients.delete(id);
    }
  }
}

function sanitizePatch(patch) {
  const next = {};
  if (!patch || typeof patch !== 'object') return next;

  const enums = {
    screen: ['home', 'backdrop', 'sweep', 'fill', 'vfx', 'gobos', 'teleprompter', 'calibrate', 'ambient', 'media'],
    theme: ['light', 'dark'],
    lang: ['ru', 'en'],
    tintPreset: TINT_PRESETS,
    fillRightTint: TINT_PRESETS,
    vfxColor: ['green', 'blue', 'black', 'white', 'grey18'],
    vfxMarkers: ['none', '3x3', '5x5', 'corners', 'reels916'],
    goboPattern: ['blinds', 'window', 'arch', 'botanical', 'prism'],
    calibratePattern: ['bars', 'grayscale', 'grid', 'solidcycle', 'safezones'],
    ambientStyle: ['clock', 'passepartout', 'minimal'],
    mediaFit: ['cover', 'contain', 'matte'],
  };

  for (const [key, allowed] of Object.entries(enums)) {
    if (typeof patch[key] === 'string' && allowed.includes(patch[key])) {
      next[key] = patch[key];
    }
  }

  const ranges = {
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

  for (const [key, [min, max]] of Object.entries(ranges)) {
    if (typeof patch[key] === 'number' && Number.isFinite(patch[key])) {
      next[key] = Math.min(max, Math.max(min, Math.round(patch[key])));
    }
  }

  if (patch.hzMode === 50 || patch.hzMode === 60) {
    next.hzMode = patch.hzMode;
  }

  if ([0, 15, 30, 60, 120].includes(patch.sleepTimerMinutes)) {
    next.sleepTimerMinutes = patch.sleepTimerMinutes;
  }

  if (patch.sleepEndsAt === null) {
    next.sleepEndsAt = null;
  } else if (typeof patch.sleepEndsAt === 'number' && Number.isFinite(patch.sleepEndsAt) && patch.sleepEndsAt >= 0) {
    next.sleepEndsAt = Math.round(patch.sleepEndsAt);
  }

  const boolKeys = [
    'locked',
    'hudVisible',
    'filmGrain',
    'sweepDual',
    'fillSplit',
    'prompterMirror',
    'prompterPlaying',
    'ambientShowClock',
    'sequencerActive',
    'oledGuard',
    'soundClick',
  ];

  for (const boolKey of boolKeys) {
    if (typeof patch[boolKey] === 'boolean') {
      next[boolKey] = patch[boolKey];
    }
  }

  if (patch.activePresetId === null || (typeof patch.activePresetId === 'string' && patch.activePresetId.length <= 64)) {
    next.activePresetId = patch.activePresetId;
  }

  if (patch.activeMedia === null) {
    next.activeMedia = null;
  } else if (typeof patch.activeMedia === 'string') {
    const safeName = path.basename(patch.activeMedia);
    const full = path.join(UPLOADS_DIR, safeName);
    if (fs.existsSync(full)) {
      next.activeMedia = safeName;
    }
  }

  return next;
}

function sendJson(res, status, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  });
  res.end(body);
}

function readJsonBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function safeFilePath(baseDir, requestedRel) {
  const decoded = decodeURIComponent(requestedRel.split('?')[0]);
  const normalized = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const resolved = path.join(baseDir, normalized);
  if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
    return null;
  }
  return resolved;
}

function serveStaticFile(req, res, filePath) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const range = req.headers.range;

    if (range && (ext === '.mp4' || ext === '.webm')) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      const start = match && match[1] ? Number(match[1]) : 0;
      const end = match && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (start >= stat.size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function sanitizeUploadName(rawName) {
  const base = path.basename(rawName || 'media.png');
  const ext = path.extname(base).toLowerCase();
  if (!ALLOWED_MEDIA_EXT.has(ext)) return null;
  const stem = path
    .basename(base, ext)
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'studio';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${stem}-${suffix}${ext}`;
}

function applySubscriptionChange(nextSub) {
  subscription = nextSub;
  saveSubscription(subscription);
  state = {
    ...state,
    planTier: subscription.planTier,
    planType: subscription.planType,
    connectedClients: countRemotes(),
    updatedAt: Date.now(),
  };
  const payload = subscriptionPayload(subscription);
  broadcast('subscription', payload);
  broadcast('state', state);
  return payload;
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, name: 'Atelier Studio Pro', version: '2.0.0' });
    return;
  }

  if (pathname === '/api/info' && req.method === 'GET') {
    const lanIp = getLocalLanIp();
    const remoteUrl = `http://${lanIp}:${PORT}/remote`;
    sendJson(res, 200, {
      lanIp,
      port: PORT,
      remoteUrl,
      localhostRemoteUrl: `http://localhost:${PORT}/remote`,
      tvUrl: `http://localhost:${PORT}/`,
      connectedRemotes: countRemotes(),
    });
    return;
  }

  if (pathname === '/api/state' && req.method === 'GET') {
    sendJson(res, 200, {
      ...state,
      planTier: subscription.planTier,
      planType: subscription.planType,
      connectedClients: countRemotes(),
    });
    return;
  }

  if (pathname === '/api/state' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const patch = sanitizePatch(body);
      if (Object.prototype.hasOwnProperty.call(patch, 'sleepTimerMinutes') && !Object.prototype.hasOwnProperty.call(patch, 'sleepEndsAt')) {
        patch.sleepEndsAt = patch.sleepTimerMinutes > 0
          ? Date.now() + patch.sleepTimerMinutes * 60000
          : null;
      }
      state = {
        ...state,
        ...patch,
        planTier: subscription.planTier,
        planType: subscription.planType,
        connectedClients: countRemotes(),
        updatedAt: Date.now(),
      };
      broadcast('state', state);
      sendJson(res, 200, state);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
    return;
  }

  if (pathname === '/api/reset' && req.method === 'POST') {
    state = {
      ...DEFAULT_STATE,
      planTier: subscription.planTier,
      planType: subscription.planType,
      connectedClients: countRemotes(),
      updatedAt: Date.now(),
    };
    broadcast('state', state);
    sendJson(res, 200, state);
    return;
  }

  if (pathname === '/api/subscription' && req.method === 'GET') {
    sendJson(res, 200, subscriptionPayload(subscription));
    return;
  }

  if (pathname === '/api/subscription' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const action = body && typeof body.action === 'string' ? body.action : '';

      if (action === 'start_trial') {
        const now = Date.now();
        const payload = applySubscriptionChange({
          planTier: 'pro',
          planType: 'trial',
          activatedAt: now,
          trialEndsAt: now + 7 * 86400000,
          licenseKey: null,
        });
        sendJson(res, 200, payload);
        return;
      }

      if (action === 'purchase') {
        const requestedPlan = body.planType === undefined ? 'lifetime' : body.planType;
        if (!['monthly', 'annual', 'lifetime'].includes(requestedPlan)) {
          sendJson(res, 400, { error: 'Invalid planType. Use monthly, annual, or lifetime.' });
          return;
        }
        const payload = applySubscriptionChange({
          planTier: 'pro',
          planType: requestedPlan,
          activatedAt: Date.now(),
          trialEndsAt: null,
          licenseKey: null,
        });
        sendJson(res, 200, payload);
        return;
      }

      if (action === 'redeem') {
        const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
        if (!LICENSE_KEY_RE.test(code)) {
          sendJson(res, 400, { error: 'Invalid license code format. Expected ATELIER-XXXX-XXXX.' });
          return;
        }
        const payload = applySubscriptionChange({
          planTier: 'pro',
          planType: 'lifetime',
          activatedAt: Date.now(),
          trialEndsAt: null,
          licenseKey: code,
        });
        sendJson(res, 200, payload);
        return;
      }

      sendJson(res, 400, { error: 'Invalid action. Use start_trial, purchase, or redeem.' });
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
    return;
  }

  if (pathname === '/api/subscription/reset' && req.method === 'POST') {
    const payload = applySubscriptionChange({ ...DEFAULT_SUBSCRIPTION });
    sendJson(res, 200, payload);
    return;
  }

  if (pathname === '/api/teleprompter' && req.method === 'GET') {
    sendJson(res, 200, teleprompter);
    return;
  }

  if (pathname === '/api/teleprompter' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (typeof body.script !== 'string') {
        sendJson(res, 400, { error: 'Script text must be a string' });
        return;
      }
      teleprompter = {
        script: body.script.slice(0, MAX_SCRIPT_CHARS),
        updatedAt: Date.now(),
      };
      saveTeleprompter(teleprompter);
      broadcast('teleprompter', teleprompter);
      sendJson(res, 200, teleprompter);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
    return;
  }

  if (pathname === '/api/events' && req.method === 'GET') {
    const role = urlObj.searchParams.get('role') === 'remote' ? 'remote' : 'tv';
    const clientId = crypto.randomUUID();
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    res.write(': connected\n\n');
    sseClients.set(clientId, { res, role });
    state = {
      ...state,
      planTier: subscription.planTier,
      planType: subscription.planType,
      connectedClients: countRemotes(),
    };
    res.write(`event: state\ndata: ${JSON.stringify(state)}\n\n`);
    res.write(`event: media\ndata: ${JSON.stringify(listMedia())}\n\n`);
    res.write(`event: presets\ndata: ${JSON.stringify(loadUserPresets())}\n\n`);
    res.write(`event: subscription\ndata: ${JSON.stringify(subscriptionPayload(subscription))}\n\n`);
    res.write(`event: teleprompter\ndata: ${JSON.stringify(teleprompter)}\n\n`);
    broadcast('presence', { connectedRemotes: countRemotes() });

    const ping = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(ping);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(ping);
      sseClients.delete(clientId);
      state = { ...state, connectedClients: countRemotes() };
      broadcast('presence', { connectedRemotes: countRemotes() });
    });
    return;
  }

  if (pathname === '/api/media' && req.method === 'GET') {
    sendJson(res, 200, listMedia());
    return;
  }

  if (pathname === '/api/upload' && req.method === 'POST') {
    const rawName = urlObj.searchParams.get('name') || 'media.png';
    const safeName = sanitizeUploadName(rawName);
    if (!safeName) {
      sendJson(res, 400, { error: 'Unsupported file type. Use JPG, PNG, WebP, GIF, MP4, or WebM.' });
      return;
    }

    if (subscription.planTier !== 'pro' && listMedia().length >= FREE_LIMITS.maxMedia) {
      sendJson(res, 402, {
        error: 'Atelier Pro required for unlimited media library',
        code: 'PRO_REQUIRED',
      });
      return;
    }

    const dest = path.join(UPLOADS_DIR, safeName);
    let total = 0;
    let aborted = false;
    const writeStream = fs.createWriteStream(dest);

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_UPLOAD_BYTES && !aborted) {
        aborted = true;
        writeStream.destroy();
        fs.unlink(dest, () => {});
        sendJson(res, 413, { error: 'File exceeds 25 MB limit.' });
        req.destroy();
      }
    });

    writeStream.on('error', () => {
      if (!aborted) {
        aborted = true;
        fs.unlink(dest, () => {});
        sendJson(res, 500, { error: 'Failed to save file.' });
      }
    });

    writeStream.on('finish', () => {
      if (aborted) return;
      const items = listMedia();
      broadcast('media', items);
      state = {
        ...state,
        activeMedia: safeName,
        screen: 'media',
        planTier: subscription.planTier,
        planType: subscription.planType,
        updatedAt: Date.now(),
      };
      broadcast('state', state);
      sendJson(res, 201, { file: items.find((m) => m.name === safeName) || null, media: items });
    });

    req.pipe(writeStream);
    return;
  }

  if (pathname.startsWith('/api/media/') && req.method === 'DELETE') {
    const name = path.basename(decodeURIComponent(pathname.slice('/api/media/'.length)));
    const full = path.join(UPLOADS_DIR, name);
    if (!fs.existsSync(full)) {
      sendJson(res, 404, { error: 'File not found' });
      return;
    }
    fs.unlinkSync(full);
    const items = listMedia();
    if (state.activeMedia === name) {
      state = {
        ...state,
        activeMedia: items[0] ? items[0].name : null,
        screen: items[0] ? state.screen : 'home',
        updatedAt: Date.now(),
      };
      broadcast('state', state);
    }
    broadcast('media', items);
    sendJson(res, 200, { media: items });
    return;
  }

  if (pathname === '/api/presets/export' && req.method === 'GET') {
    sendJson(
      res,
      200,
      {
        app: 'atelier',
        version: '2.0.0',
        exportedAt: Date.now(),
        presets: loadUserPresets(),
      },
      { 'Content-Disposition': 'attachment; filename="atelier-presets.json"' }
    );
    return;
  }

  if (pathname === '/api/presets/import' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const rawList = Array.isArray(body) ? body : (body && Array.isArray(body.presets) ? body.presets : null);
      if (!rawList) {
        sendJson(res, 400, { error: 'Expected { presets: [...] } or an array of presets' });
        return;
      }

      const sanitized = [];
      for (const item of rawList) {
        if (!item || typeof item !== 'object') continue;
        const name = typeof item.name === 'string' ? item.name.trim().slice(0, 32) : '';
        if (!name) continue;
        const id = typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(item.id)
          ? item.id
          : `user-${crypto.randomBytes(4).toString('hex')}`;
        sanitized.push({
          id,
          name,
          user: true,
          config: sanitizePatch(item.config || {}),
          createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
            ? item.createdAt
            : Date.now(),
        });
      }

      const existing = loadUserPresets();
      const byId = new Map();
      for (const p of sanitized) {
        byId.set(p.id, p);
      }
      for (const p of existing) {
        if (p && p.id && !byId.has(p.id)) {
          byId.set(p.id, p);
        }
      }
      const merged = Array.from(byId.values());

      if (subscription.planTier !== 'pro' && merged.length > FREE_LIMITS.maxUserPresets) {
        sendJson(res, 402, {
          error: 'Atelier Pro required for importing more than 2 presets',
          code: 'PRO_REQUIRED',
        });
        return;
      }

      const capped = merged.slice(0, PRO_LIMITS.maxUserPresets);
      saveUserPresets(capped);
      broadcast('presets', capped);
      sendJson(res, 200, { imported: sanitized.length, presets: capped });
    } catch {
      sendJson(res, 400, { error: 'Invalid preset import payload' });
    }
    return;
  }

  if (pathname === '/api/presets' && req.method === 'GET') {
    sendJson(res, 200, loadUserPresets());
    return;
  }

  if (pathname === '/api/presets' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const label = typeof body.name === 'string' ? body.name.trim().slice(0, 32) : '';
      if (!label) {
        sendJson(res, 400, { error: 'Preset name is required' });
        return;
      }
      const existing = loadUserPresets();
      if (subscription.planTier !== 'pro' && existing.length >= FREE_LIMITS.maxUserPresets) {
        sendJson(res, 402, {
          error: 'Atelier Pro required for more than 2 saved presets',
          code: 'PRO_REQUIRED',
        });
        return;
      }
      const config = sanitizePatch(body.config || state);
      const preset = {
        id: `user-${crypto.randomBytes(4).toString('hex')}`,
        name: label,
        user: true,
        config,
        createdAt: Date.now(),
      };
      const all = [preset, ...existing].slice(0, PRO_LIMITS.maxUserPresets);
      saveUserPresets(all);
      broadcast('presets', all);
      sendJson(res, 201, { preset, presets: all });
    } catch {
      sendJson(res, 400, { error: 'Invalid preset payload' });
    }
    return;
  }

  if (pathname.startsWith('/api/presets/') && req.method === 'DELETE') {
    const id = decodeURIComponent(pathname.slice('/api/presets/'.length));
    const all = loadUserPresets().filter((p) => p.id !== id);
    saveUserPresets(all);
    broadcast('presets', all);
    sendJson(res, 200, { presets: all });
    return;
  }

  if (pathname.startsWith('/media/')) {
    const filePath = safeFilePath(UPLOADS_DIR, pathname.slice('/media/'.length));
    if (!filePath) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    serveStaticFile(req, res, filePath);
    return;
  }

  if (pathname === '/remote/') {
    res.writeHead(302, { Location: '/remote' });
    res.end();
    return;
  }

  if (pathname === '/remote' || pathname === '/remote.html') {
    serveStaticFile(req, res, path.join(PUBLIC_DIR, 'remote.html'));
    return;
  }

  if (pathname === '/' || pathname === '/tv') {
    serveStaticFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
    return;
  }

  const staticPath = safeFilePath(PUBLIC_DIR, pathname.slice(1));
  if (!staticPath) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  serveStaticFile(req, res, staticPath);
});

server.listen(PORT, HOST, () => {
  const lanIp = getLocalLanIp();
  console.log('');
  console.log('  atelier · Studio Backdrop & Light (v2.0.0)');
  console.log('  ─────────────────────────────────────────────');
  console.log(`  TV Display   : http://localhost:${PORT}/`);
  console.log(`  Phone Remote : http://${lanIp}:${PORT}/remote`);
  console.log(`  Local Remote : http://localhost:${PORT}/remote`);
  console.log('  ─────────────────────────────────────────────');
  console.log('');
});
