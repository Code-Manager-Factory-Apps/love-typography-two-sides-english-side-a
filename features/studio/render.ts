import { fonts, loadFont } from '../../shared/fonts';
import type { Design } from '../../shared/storage';
import { CONTENT_HEIGHT, CONTENT_WIDTH, INSET, SHEET_HEIGHT, SHEET_WIDTH, colorsOf, directionOf, freeUnits as unitsFor, isRTL, placementFor, splitFreeUnits, transformedBounds, type Geometry, type LayoutLine } from './layout';

const ACCENT = '#ff5325'; const RULE = '#c9c8c0';
const paintTokens = new WeakMap<HTMLCanvasElement, number>();
export function freeUnits(d: Design): string[] { return unitsFor(d); }
function validateDesignBounds(d: Design): void {
  if (typeof d.text !== 'string' || d.text.length > 10_000) throw new RangeError('Design text must be 10,000 characters or fewer.');
  if (!Number.isFinite(d.size) || d.size < 12 || d.size > 180) throw new RangeError('Type size must be between 12 and 180 px.');
  if (!Number.isFinite(d.tracking) || d.tracking < -4 || d.tracking > 24) throw new RangeError('Tracking must be between -4 and 24 px.');
  if (!Number.isFinite(d.leading) || d.leading < 0.8 || d.leading > 2) throw new RangeError('Leading must be between 0.8 and 2.');
  if (!Number.isFinite(d.weight) || d.weight < 100 || d.weight > 900) throw new RangeError('Font weight must be between 100 and 900.');
  for (const [key, o] of Object.entries(d.offsets ?? {})) if (!/^(0|[1-9]\d*)$/.test(key) || ![o.x, o.y, o.rotation].every(Number.isFinite)) throw new RangeError('Invalid free placement offset.');
}
function getResolvedWeight(id: string, requested: number): number { const e = fonts.find((f) => f.id === id); if (!e?.weights.length) return requested; return e.weights.reduce((best, w) => Math.abs(w - requested) < Math.abs(best - requested) ? w : best, e.weights[0]); }
function casing(text: string, mode: Design['casing']): string { return mode === 'uppercase' ? text.toUpperCase() : mode === 'lowercase' ? text.toLowerCase() : text; }
function measure(ctx: CanvasRenderingContext2D, text: string, tracking: number): number { return ctx.measureText(text).width + (text ? Math.max(0, Array.from(text).length - 1) * tracking : 0); }
function wrap(ctx: CanvasRenderingContext2D, text: string, tracking: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    if (!paragraph) { out.push(''); continue; }
    let line = '';
    for (const word of paragraph.split(/\s+/u)) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(ctx, candidate, tracking) <= CONTENT_WIDTH) { line = candidate; continue; }
      if (line) out.push(line);
      if (measure(ctx, word, tracking) <= CONTENT_WIDTH) { line = word; continue; }
      // Split only at grapheme boundaries; Arabic shaping is retained inside each resulting word fragment.
      let fragment = ''; for (const unit of splitFreeUnits(word, 'en')) { const next = fragment + unit; if (fragment && measure(ctx, next, tracking) > CONTENT_WIDTH) { out.push(fragment); fragment = unit; } else fragment = next; } line = fragment;
    }
    if (line) out.push(line);
  }
  return out;
}
function layout(ctx: CanvasRenderingContext2D, d: Design, family: string, weight: number): Geometry {
  ctx.font = `${weight} ${d.size}px "${family}"`; ctx.textBaseline = 'alphabetic';
  const rtl = isRTL(d); ctx.direction = rtl ? 'rtl' : 'ltr';
  const tracking = rtl ? 0 : d.tracking;
  const texts = wrap(ctx, casing(d.text, d.casing), tracking);
  const m = ctx.measureText('Hg'); const xm = ctx.measureText('x');
  const ascent = m.actualBoundingBoxAscent || d.size * .72; const descent = m.actualBoundingBoxDescent || d.size * .22; const xHeight = xm.actualBoundingBoxAscent || d.size * .52;
  const lines: LayoutLine[] = texts.map((text, i) => { const width = measure(ctx, text, tracking); const x = d.align === 'center' ? INSET + (CONTENT_WIDTH - width) / 2 : d.align === 'right' ? SHEET_WIDTH - INSET - width : rtl ? SHEET_WIDTH - INSET - width : INSET; const y = INSET + ascent + i * d.size * d.leading; return { text, width, x, y, placement: placementFor(d, i, texts.length, width, y, x) }; });
  let overflow = false;
  for (const l of lines) { const p = l.placement; const px = p.anchor === 'end' ? l.x + l.width : p.anchor === 'middle' ? l.x + l.width / 2 : l.x; const py = p.y || l.y; const b = transformedBounds(px + p.x, py + p.y, l.width, ascent, descent, p.rotation); if (b.left < INSET - .5 || b.right > SHEET_WIDTH - INSET + .5 || b.top < INSET - .5 || b.bottom > SHEET_HEIGHT - INSET + .5) overflow = true; }
  return { lines, ascent, descent, xHeight, overflow };
}
function drawGuides(ctx: CanvasRenderingContext2D, geometry: Geometry): void {
  ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = RULE; ctx.strokeRect(INSET + .5, INSET + .5, CONTENT_WIDTH - 1, CONTENT_HEIGHT - 1);
  for (const line of geometry.lines) { ctx.strokeStyle = RULE; ctx.beginPath(); ctx.moveTo(INSET, line.y - geometry.ascent); ctx.lineTo(SHEET_WIDTH - INSET, line.y - geometry.ascent); ctx.moveTo(INSET, line.y + geometry.descent); ctx.lineTo(SHEET_WIDTH - INSET, line.y + geometry.descent); ctx.stroke(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,83,37,.55)'; ctx.beginPath(); ctx.moveTo(INSET, line.y - geometry.xHeight); ctx.lineTo(SHEET_WIDTH - INSET, line.y - geometry.xHeight); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = ACCENT; ctx.beginPath(); ctx.moveTo(INSET, line.y); ctx.lineTo(SHEET_WIDTH - INSET, line.y); ctx.stroke(); }
  ctx.restore();
}
function paintCanvas(canvas: HTMLCanvasElement, d: Design, family: string, weight: number, scale: number, guides: boolean): Geometry {
  const width = Math.round(SHEET_WIDTH * scale); const height = Math.round(SHEET_HEIGHT * scale); if (canvas.width !== width) canvas.width = width; if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Could not acquire 2D canvas context.');
  const colors = colorsOf(d); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.fillStyle = colors.paper; ctx.fillRect(0, 0, SHEET_WIDTH, SHEET_HEIGHT);
  const geometry = layout(ctx, d, family, weight); if (guides) drawGuides(ctx, geometry);
  ctx.save(); ctx.beginPath(); ctx.rect(INSET, INSET, CONTENT_WIDTH, CONTENT_HEIGHT); ctx.clip(); ctx.font = `${weight} ${d.size}px "${family}"`; ctx.textBaseline = 'alphabetic'; ctx.direction = isRTL(d) ? 'rtl' : 'ltr'; ctx.fillStyle = colors.ink;
  let unitIndex = 0; for (const line of geometry.lines) { if (!line.text) continue; const p = line.placement; const x = p.anchor === 'end' ? line.x + line.width : p.anchor === 'middle' ? line.x + line.width / 2 : line.x; const y = line.y + p.y; if (directionOf(d) === 'free' && !isRTL(d)) { let cursor = x; for (const unit of splitFreeUnits(line.text, 'en')) { const width = ctx.measureText(unit).width; const offset = d.offsets?.[String(unitIndex++)] ?? { x: 0, y: 0, rotation: 0 }; ctx.save(); ctx.translate(cursor + offset.x, y + offset.y); ctx.rotate(offset.rotation * Math.PI / 180); ctx.textAlign = 'left'; ctx.fillText(unit, 0, 0); ctx.restore(); cursor += width + d.tracking; } } else { if (directionOf(d) === 'free') unitIndex += splitFreeUnits(line.text, 'ar').length; ctx.save(); ctx.translate(x + p.x, y); ctx.rotate(p.rotation * Math.PI / 180); ctx.textAlign = p.anchor; ctx.fillText(line.text, 0, 0); ctx.restore(); } }
  ctx.restore(); return geometry;
}
function trigger(blob: Blob, filename: string): void { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function escapeAttr(value: string): string { return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!); }
function svgDoc(d: Design, family: string, dataUrl: string, weight: number, geometry: Geometry): string {
  const colors = colorsOf(d); const fmt = dataUrl.startsWith('data:font/otf') ? 'opentype' : dataUrl.startsWith('data:font/ttf') ? 'truetype' : 'woff2'; const measureCanvas = document.createElement('canvas'); const measureCtx = measureCanvas.getContext('2d'); if (measureCtx) measureCtx.font = `${weight} ${d.size}px \"${family}\"`;
  let unitIndex = 0;
  const lines = geometry.lines.filter((l) => l.text).map((l) => {
    const p = l.placement; const x = p.anchor === 'end' ? l.x + l.width : p.anchor === 'middle' ? l.x + l.width / 2 : l.x; const y = l.y + p.y;
    if (directionOf(d) === 'free' && !isRTL(d)) {
      let cursor = x; const chunks = splitFreeUnits(l.text, 'en').map((unit) => { const width = measureCtx?.measureText(unit).width ?? unit.length * d.size * .55; const offset = d.offsets?.[String(unitIndex++)] ?? { x: 0, y: 0, rotation: 0 }; const item = `<text x="0" y="0" text-anchor="start" transform="translate(${(cursor + offset.x).toFixed(2)} ${(y + offset.y).toFixed(2)}) rotate(${offset.rotation.toFixed(2)})" direction="ltr">${escapeAttr(unit)}</text>`; cursor += width + d.tracking; return item; }); return chunks.join('');
    }
    if (directionOf(d) === 'free') unitIndex += splitFreeUnits(l.text, 'ar').length;
    return `<text x="0" y="0" text-anchor="${p.anchor}" transform="translate(${(x+p.x).toFixed(2)} ${y.toFixed(2)}) rotate(${p.rotation.toFixed(2)})" direction="${isRTL(d) ? 'rtl' : 'ltr'}" unicode-bidi="plaintext">${escapeAttr(l.text)}</text>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="800" height="500" viewBox="0 0 800 500"><defs><style>@font-face{font-family:'${escapeAttr(family)}';src:url('${dataUrl}') format('${fmt}');font-weight:${weight};font-style:normal}</style><clipPath id="sheet-clip"><rect x="${INSET}" y="${INSET}" width="${CONTENT_WIDTH}" height="${CONTENT_HEIGHT}"/></clipPath></defs><rect width="800" height="500" fill="${colors.paper}"/><g clip-path="url(#sheet-clip)" fill="${colors.ink}" font-family="'${escapeAttr(family)}'" font-size="${d.size}" font-weight="${weight}" letter-spacing="${isRTL(d) ? 0 : d.tracking}px">${lines}</g></svg>`;
}
export async function paint(canvas: HTMLCanvasElement, d: Design): Promise<void> {
  validateDesignBounds(d); const token = (paintTokens.get(canvas) ?? 0) + 1; paintTokens.set(canvas, token);
  const loaded = await loadFont(d.font, d.weight).catch(() => ({ family: 'Arial', dataUrl: '' })); if (paintTokens.get(canvas) !== token) return;
  const geometry = paintCanvas(canvas, d, loaded.family, getResolvedWeight(d.font, d.weight), typeof window === 'undefined' ? 1 : Math.max(1, Math.min(window.devicePixelRatio || 1, 2)), d.guides); if (geometry.overflow) throw new RangeError('Text overflows the 800x500 sheet.');
}
export async function download(d: Design, format: 'svg' | 'png'): Promise<void> {
  validateDesignBounds(d); const loaded = await loadFont(d.font, d.weight); const weight = getResolvedWeight(d.font, d.weight); const c = document.createElement('canvas'); const geometry = paintCanvas(c, d, loaded.family, weight, 2, false); if (geometry.overflow) throw new RangeError('Text overflows the 800x500 sheet and cannot be exported.');
  const side = d.script === 'ar' ? '-ar' : ''; const stem = `love-typography${side}-sheet`;
  if (format === 'png') { const blob = await new Promise<Blob>((resolve, reject) => c.toBlob((b) => b ? resolve(b) : reject(new Error('Failed to encode PNG export.')), 'image/png')); trigger(blob, `${stem}.png`); return; }
  trigger(new Blob([svgDoc(d, loaded.family, loaded.dataUrl, weight, geometry)], { type: 'image/svg+xml;charset=utf-8' }), `${stem}.svg`);
}
