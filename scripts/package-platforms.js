'use strict';

const fs = require('fs');
const path = require('path');

const VERSION = '2.1.0';
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const PLATFORMS_DIR = path.join(ROOT, 'platforms');
const DIST_DIR = path.join(ROOT, 'dist');

const CORE_FILES = [
  'index.html',
  'remote.html',
  'styles.css',
  'shared.js',
  'renderer.js',
  'manifest.json',
  'sw.js',
  'icon.svg'
];

const OPTIONAL_WAVE2_FILES = [
  'billing.js',
  'qr.js',
  'tv.js',
  'remote.js'
];

function assertCoreFiles() {
  if (!fs.existsSync(PUBLIC_DIR)) {
    throw new Error(`Missing public directory: ${PUBLIC_DIR}`);
  }

  const missingCore = CORE_FILES.filter(
    (rel) => !fs.existsSync(path.join(PUBLIC_DIR, rel))
  );
  if (missingCore.length > 0) {
    throw new Error(
      `Missing required core file(s) in public/: ${missingCore.join(', ')}`
    );
  }

  const missingOptional = OPTIONAL_WAVE2_FILES.filter(
    (rel) => !fs.existsSync(path.join(PUBLIC_DIR, rel))
  );
  if (missingOptional.length > 0) {
    console.warn(
      `[warn] Optional Wave 2 file(s) not yet present in public/: ${missingOptional.join(', ')}`
    );
  }
}

function cleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function measureDir(dir) {
  let files = 0;
  let bytes = 0;

  function walk(current) {
    for (const entry of fs.readdirSync(current)) {
      const full = path.join(current, entry);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        walk(full);
      } else {
        files += 1;
        bytes += stat.size;
      }
    }
  }

  walk(dir);
  return { files, bytes };
}

function buildTarget(name, fn) {
  const outDir = path.join(DIST_DIR, name);
  fs.mkdirSync(outDir, { recursive: true });
  fn(outDir);
  const stats = measureDir(outDir);
  return {
    name,
    path: `dist/${name}`,
    fileCount: stats.files,
    totalBytes: stats.bytes
  };
}

function main() {
  assertCoreFiles();
  cleanDir(DIST_DIR);

  const targets = [];

  // 1. Web / PWA
  targets.push(
    buildTarget('web-pwa', (outDir) => {
      copyRecursive(PUBLIC_DIR, outDir);
    })
  );

  // 2. Samsung Tizen
  targets.push(
    buildTarget('tizen', (outDir) => {
      copyRecursive(PUBLIC_DIR, outDir);
      const cfg = path.join(PLATFORMS_DIR, 'tizen', 'config.xml');
      if (!fs.existsSync(cfg)) {
        throw new Error(`Missing Tizen config: ${cfg}`);
      }
      fs.copyFileSync(cfg, path.join(outDir, 'config.xml'));
      const tizenIcon = path.join(PLATFORMS_DIR, 'tizen', 'icon.png');
      if (fs.existsSync(tizenIcon)) {
        fs.copyFileSync(tizenIcon, path.join(outDir, 'icon.png'));
      }
    })
  );

  // 3. LG webOS
  targets.push(
    buildTarget('webos', (outDir) => {
      copyRecursive(PUBLIC_DIR, outDir);
      const info = path.join(PLATFORMS_DIR, 'webos', 'appinfo.json');
      if (!fs.existsSync(info)) {
        throw new Error(`Missing webOS appinfo: ${info}`);
      }
      fs.copyFileSync(info, path.join(outDir, 'appinfo.json'));
      for (const iconName of ['icon.png', 'largeIcon.png']) {
        const iconPath = path.join(PLATFORMS_DIR, 'webos', iconName);
        if (fs.existsSync(iconPath)) {
          fs.copyFileSync(iconPath, path.join(outDir, iconName));
        }
      }
    })
  );

  // 4. Android TV / Google TV / Fire TV assets
  const androidWebAssetsDir = path.join(PLATFORMS_DIR, 'android-tv', 'app', 'src', 'main', 'assets', 'web');
  cleanDir(androidWebAssetsDir);
  copyRecursive(PUBLIC_DIR, androidWebAssetsDir);

  targets.push(
    buildTarget('android-tv-assets', (outDir) => {
      copyRecursive(PUBLIC_DIR, outDir);
      const androidDir = path.join(PLATFORMS_DIR, 'android-tv');
      if (!fs.existsSync(androidDir)) {
        throw new Error(`Missing Android TV wrapper directory: ${androidDir}`);
      }
      const nativeFiles = fs
        .readdirSync(androidDir)
        .filter((name) => !name.startsWith('.'))
        .sort()
        .map((name) => {
          const full = path.join(androidDir, name);
          const stat = fs.statSync(full);
          return {
            file: `platforms/android-tv/${name}`,
            bytes: stat.size
          };
        });

      const summary = {
        destinationHint: 'app/src/main/assets/web/',
        packageId: 'com.atelier.studio',
        nativeWrapperFiles: nativeFiles
      };
      fs.writeFileSync(
        path.join(outDir, 'NATIVE_WRAPPER_SUMMARY.json'),
        JSON.stringify(summary, null, 2) + '\n',
        'utf8'
      );
    })
  );

  const manifest = {
    name: 'Atelier Studio Pro',
    version: VERSION,
    timestamp: new Date().toISOString(),
    targets
  };

  const manifestPath = path.join(DIST_DIR, 'BUILD_MANIFEST.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  console.log(`[ok] Packaged ${targets.length} platform targets (v${VERSION}):`);
  for (const t of targets) {
    console.log(`  - ${t.name}: ${t.fileCount} files, ${t.totalBytes} bytes (${t.path})`);
  }
  console.log(`[ok] Wrote ${path.relative(ROOT, manifestPath)}`);
}

try {
  main();
} catch (err) {
  console.error(`[error] ${err.message}`);
  process.exit(1);
}
