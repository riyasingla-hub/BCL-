import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function createChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const toCrc = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(toCrc), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generatePng(width, height, isMaskable = false) {
  const rawScanlines = [];
  const cx = width / 2;
  const cy = height / 2;
  const radius = width * (isMaskable ? 0.38 : 0.44);

  for (let y = 0; y < height; y++) {
    const line = Buffer.alloc(1 + width * 4);
    line[0] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const idx = 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Background color: Deep navy / indigo (#0b1329 to #1e293b)
      let r = 15, g = 23, b = 42, a = 255;

      if (!isMaskable && dist > radius + 4) {
        // Transparent outside circular badge on standard icons
        a = 0;
      } else {
        // Shield / Emblem border
        if (dist >= radius - (width * 0.04) && dist <= radius) {
          // Emerald accent (#10b981)
          r = 16; g = 185; b = 129;
        } else if (dist < radius - (width * 0.04)) {
          // Central shield fill (#1e293b) with blue/cyan gradient
          const factor = (y / height);
          r = Math.floor(14 + factor * 20);
          g = Math.floor(30 + factor * 40);
          b = Math.floor(65 + factor * 70);

          // Draw an inner golden/cyan emblem cross/shield
          const ndx = Math.abs(dx) / (width * 0.32);
          const ndy = Math.abs(dy) / (height * 0.32);
          
          // Subtle tech grid / compliance star
          if (ndx < 0.6 && ndy < 0.6 && (ndx < 0.15 || ndy < 0.15)) {
            r = 59; g = 130; b = 246; // Accent blue
          }
          // Center checkmark / seal
          if (dist < width * 0.12) {
            r = 16; g = 185; b = 129; // Green check center
          }
        }
      }

      line[idx] = r;
      line[idx + 1] = g;
      line[idx + 2] = b;
      line[idx + 3] = a;
    }
    rawScanlines.push(line);
  }

  const uncompressed = Buffer.concat(rawScanlines);
  const compressed = zlib.deflateSync(uncompressed, { level: 9 });

  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth: 8
  ihdrData[9] = 6; // Color type: RGBA
  ihdrData[10] = 0; // Compression: Deflate
  ihdrData[11] = 0; // Filter: None
  ihdrData[12] = 0; // Interlace: None

  const ihdr = createChunk('IHDR', ihdrData);
  const idat = createChunk('IDAT', compressed);
  const iend = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdr, idat, iend]);
}

const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Generate standard icons
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), generatePng(192, 192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), generatePng(512, 512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), generatePng(512, 512, true));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), generatePng(180, 180, false));
fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), generatePng(32, 32, false));

// Also generate SVG icon for clean vector rendering
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="50%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#090d16"/>
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>
    <linearGradient id="blueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#2563eb"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)"/>
  <!-- Outer border ring -->
  <rect x="24" y="24" width="464" height="464" rx="96" fill="none" stroke="#334155" stroke-width="6"/>
  <!-- Shield emblem -->
  <path d="M256 70 L390 130 C390 270 256 390 256 420 C256 390 122 270 122 130 Z" fill="#1e293b" stroke="url(#accentGrad)" stroke-width="12" stroke-linejoin="round"/>
  <!-- Central Tech / 360 ring -->
  <circle cx="256" cy="230" r="70" fill="none" stroke="url(#blueGrad)" stroke-width="10" stroke-dasharray="16 10"/>
  <!-- Checkmark -->
  <path d="M216 230 L242 258 L302 196" fill="none" stroke="#10b981" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Text Label -->
  <text x="256" y="345" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="900" fill="#f8fafc" text-anchor="middle" letter-spacing="4">BCL 360°</text>
  <text x="256" y="375" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#94a3b8" text-anchor="middle" letter-spacing="2">HR &amp; COMPLIANCE</text>
</svg>`;
fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgIcon);

console.log('PWA icons created successfully in /public!');
