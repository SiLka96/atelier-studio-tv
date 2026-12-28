/**
 * Offline ISO/IEC 18004 QR Code SVG generator (Byte mode, EC Level L, Versions 1–6).
 * Zero external dependencies or network requests.
 */
(function (global) {
  'use strict';

  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version table for EC Level L (single block for v1..v5, 2 blocks for v6)
  // [version, size, totalDataBytes, ecBytesPerBlock, numBlocks, alignCenters]
  const VERSIONS = [
    [1, 21, 19, 7, 1, []],
    [2, 25, 34, 10, 1, [6, 18]],
    [3, 29, 55, 15, 1, [6, 22]],
    [4, 33, 80, 20, 1, [6, 26]],
    [5, 37, 108, 26, 1, [6, 30]],
    [6, 41, 136, 18, 2, [6, 34]],
  ];

  // Format information strings (EC Level L = 01, masks 0..7), pre-masked with 0x5412
  const FORMAT_INFO_L = [
    0x77c4, 0x72f3, 0x7daa, 0x789d,
    0x662f, 0x6318, 0x6c41, 0x6976,
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      out.push(str.charCodeAt(i) & 0xff);
    }
    return out;
  }

  function pickVersion(byteLen) {
    for (const v of VERSIONS) {
      // byte mode header: 4 bits + 8 bits len (for v1..v9) + 4 terminator bits
      const cap = v[2] - 2;
      if (byteLen <= cap) return v;
    }
    throw new Error('QR payload too long for versions 1–6');
  }

  function encodeCodewords(bytes, totalDataBytes, ecPerBlock, numBlocks) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = totalDataBytes * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      data.push(byte);
    }

    const pads = [0xec, 0x11];
    let p = 0;
    while (data.length < totalDataBytes) {
      data.push(pads[p++ % 2]);
    }

    if (numBlocks === 1) {
      const ec = Array.from(rsRemainder(data, ecPerBlock));
      return data.concat(ec);
    }

    // Interleave blocks (for v6: 2 blocks of 68 data bytes)
    const blockLen = Math.floor(totalDataBytes / numBlocks);
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < numBlocks; b++) {
      const slice = data.slice(b * blockLen, (b + 1) * blockLen);
      dataBlocks.push(slice);
      ecBlocks.push(Array.from(rsRemainder(slice, ecPerBlock)));
    }
    const out = [];
    for (let i = 0; i < blockLen; i++) {
      for (let b = 0; b < numBlocks; b++) out.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) out.push(ecBlocks[b][i]);
    }
    return out;
  }

  function makeMatrix(size) {
    return Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  }

  function setFinder(m, row, col) {
    const size = m.length;
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const isBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        m[rr][cc] = isBorder ? 0 : isOuter || isInner ? 1 : 0;
      }
    }
  }

  function setAlignment(m, centerR, centerC) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const val = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0) ? 1 : 0;
        m[centerR + r][centerC + c] = val;
      }
    }
  }

  function buildBaseMatrix(size, alignCenters) {
    const m = makeMatrix(size);
    setFinder(m, 0, 0);
    setFinder(m, 0, size - 7);
    setFinder(m, size - 7, 0);

    // Alignment patterns (skip corners overlapping finders)
    for (const r of alignCenters) {
      for (const c of alignCenters) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        setAlignment(m, r, c);
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const bit = i % 2 === 0 ? 1 : 0;
      if (m[6][i] === -1) m[6][i] = bit;
      if (m[i][6] === -1) m[i][6] = bit;
    }

    // Dark module
    m[size - 8][8] = 1;

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (m[8][i] === -1) m[8][i] = 0;
      if (m[i][8] === -1) m[i][8] = 0;
    }
    for (let i = 0; i < 8; i++) {
      if (m[8][size - 1 - i] === -1) m[8][size - 1 - i] = 0;
      if (m[size - 1 - i][8] === -1) m[size - 1 - i][8] = 0;
    }

    return m;
  }

  function applyFormat(m, mask) {
    const size = m.length;
    const fmt = FORMAT_INFO_L[mask];
    const getBit = (i) => (fmt >>> i) & 1;

    // Top-left horizontal & vertical
    for (let i = 0; i <= 5; i++) m[8][i] = getBit(14 - i);
    m[8][7] = getBit(8);
    m[8][8] = getBit(7);
    m[7][8] = getBit(6);
    for (let i = 0; i <= 5; i++) m[5 - i][8] = getBit(5 - i);

    // Bottom-left vertical & top-right horizontal
    for (let i = 0; i < 7; i++) m[size - 1 - i][8] = getBit(14 - i);
    for (let i = 0; i < 8; i++) m[8][size - 8 + i] = getBit(7 - i);
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function placeData(base, codewords, mask) {
    const size = base.length;
    const m = base.map((row) => new Int8Array(row));
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;

    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--; // skip timing column
      for (let i = 0; i < size; i++) {
        const row = upward ? size - 1 - i : i;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (base[row][c] !== -1) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          if (maskBit(mask, row, c)) bit ^= 1;
          m[row][c] = bit;
        }
      }
      upward = !upward;
    }
    applyFormat(m, mask);
    return m;
  }

  function penaltyScore(m) {
    const size = m.length;
    let score = 0;
    // Rule 1: runs of 5+
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (m[r][c] === m[r][c - 1]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (m[r][c] === m[r - 1][c]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    // Rule 3: finder-like patterns 10111010000 or 00001011101 (x40)
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c <= size - 11; c++) {
        let m1 = true, m2 = true;
        for (let k = 0; k < 11; k++) {
          const val = m[r][c + k];
          if (val !== p1[k]) m1 = false;
          if (val !== p2[k]) m2 = false;
          if (!m1 && !m2) break;
        }
        if (m1) score += 40;
        if (m2) score += 40;
      }
    }
    for (let c = 0; c < size; c++) {
      for (let r = 0; r <= size - 11; r++) {
        let m1 = true, m2 = true;
        for (let k = 0; k < 11; k++) {
          const val = m[r + k][c];
          if (val !== p1[k]) m1 = false;
          if (val !== p2[k]) m2 = false;
          if (!m1 && !m2) break;
        }
        if (m1) score += 40;
        if (m2) score += 40;
      }
    }
    // Rule 4: proportion of dark modules vs 50%
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (m[r][c] === 1) dark++;
      }
    }
    const total = size * size;
    score += Math.floor(Math.abs((dark * 100) / total - 50) / 5) * 10;
    return score;
  }

  function createMatrix(text) {
    const bytes = toUtf8Bytes(text);
    const [, size, totalData, ecPerBlock, numBlocks, alignCenters] = pickVersion(bytes.length);
    const codewords = encodeCodewords(bytes, totalData, ecPerBlock, numBlocks);
    const base = buildBaseMatrix(size, alignCenters);

    let bestMatrix = null;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = placeData(base, codewords, mask);
      const s = penaltyScore(candidate);
      if (s < bestScore) {
        bestScore = s;
        bestMatrix = candidate;
      }
    }
    return bestMatrix;
  }

  function toSvgString(text, options) {
    const opts = options || {};
    const margin = opts.margin ?? 2;
    const fg = opts.fg || '#262523';
    const bg = opts.bg || 'transparent';
    const m = createMatrix(text);
    const size = m.length;
    const total = size + margin * 2;
    const parts = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (m[r][c] === 1) {
          parts.push(`M${c + margin},${r + margin}h1v1h-1z`);
        }
      }
    }
    const bgRect = bg !== 'transparent' ? `<rect width="${total}" height="${total}" fill="${bg}" rx="1.2"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">${bgRect}<path d="${parts.join('')}" fill="${fg}"/></svg>`;
  }

  const api = { createMatrix, toSvgString };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.AtelierQR = api;
})(typeof window !== 'undefined' ? window : globalThis);
