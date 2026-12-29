import type { Script } from './storage';
import './fonts.css';
import amiriUrl from './fonts/Amiri.ttf?url';
import notoNaskhArabicUrl from './fonts/NotoNaskhArabic.ttf?url';
import amiriOflUrl from './fonts/Amiri-OFL.txt?url';
import notoNaskhArabicOflUrl from './fonts/NotoNaskhArabic-OFL.txt?url';

export type FontEntry = {
  id: string;
  name: string;
  weights: number[];
  url: string;
  licenseUrl: string;
  script?: Script;
};

export type LoadedFont = {
  family: string;
  dataUrl: string;
};

const OFL_URL = 'https://openfontlicense.org';
const APACHE_URL = 'https://www.apache.org/licenses/LICENSE-2.0';
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export const fonts: FontEntry[] = [
  // Sans-serif
  {
    id: 'Inter',
    name: 'Inter',
    weights: [400, 600, 700],
    url: 'https://fonts.google.com/specimen/Inter',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  {
    id: 'Source Sans 3',
    name: 'Source Sans 3',
    weights: [400, 600, 700],
    url: 'https://fonts.google.com/specimen/Source+Sans+3',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  {
    id: 'Space Grotesk',
    name: 'Space Grotesk',
    weights: [400, 500, 700],
    url: 'https://fonts.google.com/specimen/Space+Grotesk',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  {
    id: 'Work Sans',
    name: 'Work Sans',
    weights: [400, 500, 700],
    url: 'https://fonts.google.com/specimen/Work+Sans',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  // Serif
  {
    id: 'Playfair Display',
    name: 'Playfair Display',
    weights: [400, 600, 700],
    url: 'https://fonts.google.com/specimen/Playfair+Display',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  {
    id: 'Libre Baskerville',
    name: 'Libre Baskerville',
    weights: [400, 700],
    url: 'https://fonts.google.com/specimen/Libre+Baskerville',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  {
    id: 'DM Serif Display',
    name: 'DM Serif Display',
    weights: [400],
    url: 'https://fonts.google.com/specimen/DM+Serif+Display',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  {
    id: 'Lora',
    name: 'Lora',
    weights: [400, 600, 700],
    url: 'https://fonts.google.com/specimen/Lora',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  // Slab Serif
  {
    id: 'Roboto Slab',
    name: 'Roboto Slab',
    weights: [400, 700],
    url: 'https://fonts.google.com/specimen/Roboto+Slab',
    licenseUrl: APACHE_URL,
    script: 'en',
  },
  {
    id: 'Arvo',
    name: 'Arvo',
    weights: [400, 700],
    url: 'https://fonts.google.com/specimen/Arvo',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  // Monospace
  {
    id: 'IBM Plex Mono',
    name: 'IBM Plex Mono',
    weights: [400, 600, 700],
    url: 'https://fonts.google.com/specimen/IBM+Plex+Mono',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  {
    id: 'Space Mono',
    name: 'Space Mono',
    weights: [400, 700],
    url: 'https://fonts.google.com/specimen/Space+Mono',
    licenseUrl: OFL_URL,
    script: 'en',
  },
  // Arabic
  {
    id: 'Amiri',
    name: 'Amiri',
    weights: [400],
    url: 'https://fonts.google.com/specimen/Amiri',
    licenseUrl: amiriOflUrl,
    script: 'ar',
  },
  {
    id: 'Noto Naskh Arabic',
    name: 'Noto Naskh Arabic',
    weights: [400],
    url: 'https://fonts.google.com/specimen/Noto+Naskh+Arabic',
    licenseUrl: notoNaskhArabicOflUrl,
    script: 'ar',
  },
];

const BUNDLED_FONT_URLS: Record<string, string> = {
  Amiri: amiriUrl,
  'Noto Naskh Arabic': notoNaskhArabicUrl,
};

/** Return catalog and uploaded fonts scoped to the given script side. */
export function fontsFor(script: Script): FontEntry[] {
  return fonts.filter((entry) => (entry.script ?? 'en') === script);
}

const fontCache = new Map<string, Promise<LoadedFont>>();
let aliasCounter = 0;
let localCounter = 0;

function makeSafeAlias(id: string, weight: number): string {
  const slug = id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'font';
  aliasCounter += 1;
  return `typolab-${slug}-${weight}-${aliasCounter}`;
}

function resolveWeight(entry: FontEntry, requested: number): number {
  if (entry.weights.includes(requested)) return requested;
  let best = entry.weights[0];
  let bestDiff = Math.abs(best - requested);
  for (const w of entry.weights) {
    const diff = Math.abs(w - requested);
    if (diff < bestDiff) {
      best = w;
      bestDiff = diff;
    }
  }
  return best;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function extractLatinWoff2Url(cssText: string): string {
  const latinBlock = /\/\*\s*latin\s*\*\/\s*@font-face\s*\{([^}]*)\}/i.exec(cssText);
  const blockBody = latinBlock ? latinBlock[1] : cssText;
  const srcMatch = /src:\s*url\((['"]?)([^)'"]+\.woff2[^)'"]*)\1\)/i.exec(blockBody)
    || /src:\s*url\((['"]?)([^)'"]+)\1\)/i.exec(blockBody);
  if (!srcMatch?.[2]) {
    throw new Error('Could not locate a Latin WOFF2 font URL in Google Fonts stylesheet.');
  }
  return srcMatch[2];
}

async function registerFontFace(alias: string, buffer: ArrayBuffer, weight = 400): Promise<void> {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) {
    return;
  }
  const face = new FontFace(alias, buffer, { weight: String(weight) });
  await face.load();
  document.fonts.add(face);
}

function detectFontMime(bytes: Uint8Array): 'font/woff2' | 'font/otf' | 'font/ttf' | null {
  if (bytes.length < 12) return null;
  const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (tag === 'wOF2') return 'font/woff2';
  if (tag === 'OTTO') return 'font/otf';
  if (
    (bytes[0] === 0x00 && bytes[1] === 0x01 && bytes[2] === 0x00 && bytes[3] === 0x00)
    || tag === 'true'
  ) {
    return 'font/ttf';
  }
  return null;
}

export function loadFont(id: string, weight: number): Promise<LoadedFont> {
  const entry = fonts.find((f) => f.id === id);
  if (!entry) {
    return Promise.reject(new Error(`Unknown font "${id}".`));
  }

  const resolvedWeight = resolveWeight(entry, weight);
  const cacheKey = `${id}::${resolvedWeight}`;
  const cached = fontCache.get(cacheKey);
  if (cached) return cached;

  if (id.startsWith('local-')) {
    return Promise.reject(new Error(`Uploaded font "${id}" is not loaded in this session.`));
  }

  const pending = (async (): Promise<LoadedFont> => {
    const bundledUrl = BUNDLED_FONT_URLS[id];
    let buffer: ArrayBuffer;
    let fallbackMime: 'font/woff2' | 'font/otf' | 'font/ttf' = 'font/woff2';

    if (bundledUrl) {
      const fontRes = await fetch(bundledUrl);
      if (!fontRes.ok) {
        throw new Error(`Failed to fetch bundled font for "${id}" (${fontRes.status}).`);
      }
      buffer = await fontRes.arrayBuffer();
      fallbackMime = 'font/ttf';
    } else {
      const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(id)}:wght@${resolvedWeight}&display=swap`;
      const cssRes = await fetch(cssUrl);
      if (!cssRes.ok) {
        throw new Error(`Failed to fetch stylesheet for "${id}" (${cssRes.status}).`);
      }
      const cssText = await cssRes.text();
      const woff2Url = extractLatinWoff2Url(cssText);

      const fontRes = await fetch(woff2Url);
      if (!fontRes.ok) {
        throw new Error(`Failed to fetch WOFF2 binary for "${id}" (${fontRes.status}).`);
      }
      buffer = await fontRes.arrayBuffer();
    }

    const mime = detectFontMime(new Uint8Array(buffer)) ?? fallbackMime;
    const alias = makeSafeAlias(id, resolvedWeight);
    await registerFontFace(alias, buffer, resolvedWeight);

    return {
      family: alias,
      dataUrl: `data:${mime};base64,${arrayBufferToBase64(buffer)}`,
    };
  })().catch((err) => {
    fontCache.delete(cacheKey);
    throw err;
  });

  fontCache.set(cacheKey, pending);
  return pending;
}

export async function uploadFont(f: File, script: Script = 'en'): Promise<string> {
  if (!f || typeof f.name !== 'string' || typeof f.arrayBuffer !== 'function') {
    throw new TypeError('Invalid font file.');
  }
  if (!/\.(ttf|otf|woff2)$/i.test(f.name)) {
    throw new TypeError('Unsupported font format. Please upload a .ttf, .otf, or .woff2 file.');
  }
  if (f.size <= 0 || f.size > MAX_UPLOAD_BYTES) {
    throw new RangeError('Font file must be between 1 byte and 20 MB.');
  }

  const buffer = await f.arrayBuffer();
  const mime = detectFontMime(new Uint8Array(buffer));
  if (!mime) {
    throw new TypeError('Invalid or corrupted font file header.');
  }

  localCounter += 1;
  const baseName = f.name.replace(/\.(ttf|otf|woff2)$/i, '').trim() || `Uploaded ${localCounter}`;
  const slug = baseName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
  const id = `local-${localCounter}-${slug}`;
  const alias = makeSafeAlias(id, 400);

  // Validate and register with browser FontFace before adding to catalog (no silent substitution).
  await registerFontFace(alias, buffer);

  const dataUrl = `data:${mime};base64,${arrayBufferToBase64(buffer)}`;
  fontCache.set(`${id}::400`, Promise.resolve({ family: alias, dataUrl }));
  fonts.push({
    id,
    name: baseName,
    weights: [400],
    url: '',
    licenseUrl: '',
    script,
  });

  return id;
}
