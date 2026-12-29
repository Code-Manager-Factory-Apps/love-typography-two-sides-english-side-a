import { fonts, loadFont } from '../../shared/fonts';
import type { Design } from '../../shared/storage';
import { CONTENT_HEIGHT, CONTENT_WIDTH, INSET, SHEET_HEIGHT, SHEET_WIDTH, colorsOf, directionOf, freeUnits as unitsFor, isRTL, placementFor, splitFreeUnits, transformedBounds, type Geometry, type LayoutLine, type Run } from './layout';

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
      let fragment = ''; for (const unit of splitFreeUnits(word, ctx.direction === 'rtl' ? 'ar' : 'en')) { const next = fragment + unit; if (fragment && measure(ctx, next, tracking) > CONTENT_WIDTH) { out.push(fragment); fragment = unit; } else fragment = next; } line = fragment;
    }
    if (line) out.push(line);
  }
  return out;
}
function layout(ctx: CanvasRenderingContext2D, d: Design, family: string, weight: number): Geometry {
  ctx.font = `${weight} ${d.size}px "${family}"`; ctx.textBaseline = 'alphabetic';
  const rtl = isRTL(d); ctx.direction = rtl ? 'rtl' : 'ltr';
  const tracking = rtl ? 0 : d.tracking;
  const free = directionOf(d) === 'free';
  const rows: { text: string; width: number; units?: { text: string; width: number; index: number }[] }[] = [];
  if (free) {
    // Preserve source indices across explicit breaks, spaces and automatic wraps.
    let row = { text: '', width: 0, units: [] as { text: string; width: number; index: number }[] };
    rows.push(row);
    unitsFor(d).forEach((source, index) => {
      const text = casing(source, d.casing);
      const width = ctx.measureText(text).width;
      const newline = /[\r\n]/.test(source);
      if (newline || (row.units.length && row.width + tracking + width > CONTENT_WIDTH)) {
        row = { text: '', width: 0, units: [] };
        rows.push(row);
        if (newline) return;
      }
      row.width += width + (row.units.length ? tracking : 0);
      row.text += text;
      row.units.push({ text, width, index });
    });
  } else {
    for (const text of wrap(ctx, casing(d.text, d.casing), tracking)) {
      rows.push({ text, width: measure(ctx, text, tracking) });
    }
  }
  const metrics = rows.map(row => ctx.measureText(row.text));
  const ascent = metrics.reduce((v, m) => Math.max(v, m.actualBoundingBoxAscent || 0), d.size * .72);
  const descent = metrics.reduce((v, m) => Math.max(v, m.actualBoundingBoxDescent || 0), d.size * .22);
  const xHeight = ctx.measureText('x').actualBoundingBoxAscent || d.size * .52;
  const runs: Run[] = [];
  const lines: LayoutLine[] = rows.map(({ text, width, units }, i) => {
    const x = INSET + (CONTENT_WIDTH - width) * (d.align === 'center' ? .5 : d.align === 'right' ? 1 : 0);
    const y = INSET + ascent + i * d.size * d.leading;
    const placement: LayoutLine['placement'] = units
      ? { x: 0, y: 0, rotation: 0, anchor: 'start' }
      : placementFor(d, i, rows.length, width, y, x);
    let cursor = rtl ? x + width : x;
    if (units) {
      for (const unit of units) {
        const p = placementFor(d, unit.index, rows.length, unit.width, y, cursor);
        runs.push({ ...p, text: unit.text, width: unit.width, x: cursor + p.x, y: y + p.y });
        cursor += (rtl ? -1 : 1) * (unit.width + tracking);
      }
    } else if (text) {
      const origin = placement.anchor === 'middle' ? x + width / 2 : cursor;
      runs.push({ ...placement, text, width, x: origin + placement.x, y: y + placement.y });
    }
    return { text, width, x, y, placement };
  });
  const overflow = runs.some(run => {
    const offset = run.anchor === 'middle' ? run.width / 2 : rtl ? run.width : 0;
    const b = transformedBounds(run.x, run.y, run.width, ascent, descent, run.rotation, offset);
    return b.left < INSET - .5 || b.right > SHEET_WIDTH - INSET + .5 ||
      b.top < INSET - .5 || b.bottom > SHEET_HEIGHT - INSET + .5;
  });
  return { lines, runs, ascent, descent, xHeight, overflow };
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
  if (!isRTL(d) && directionOf(d) !== 'free') ctx.letterSpacing = d.tracking + 'px';
  for (const run of geometry.runs) {
    ctx.save();
    ctx.translate(run.x, run.y);
    ctx.rotate(run.rotation * Math.PI / 180);
    ctx.textAlign = run.anchor === 'middle' ? 'center' : 'start';
    ctx.fillText(run.text, 0, 0);
    ctx.restore();
  }
  ctx.restore(); return geometry;
}
function trigger(blob: Blob, filename: string): void { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function escapeAttr(value: string): string { return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!); }
function svgDoc(d: Design, family: string, dataUrl: string, weight: number, geometry: Geometry): string {
  const colors = colorsOf(d); const fmt = dataUrl.startsWith('data:font/otf') ? 'opentype' : dataUrl.startsWith('data:font/ttf') ? 'truetype' : 'woff2';
  const lines = geometry.runs.map(run =>
    `<text x="0" y="0" text-anchor="${run.anchor}" transform="translate(${run.x.toFixed(2)} ${run.y.toFixed(2)}) rotate(${run.rotation.toFixed(2)})" direction="${isRTL(d) ? 'rtl' : 'ltr'}">${escapeAttr(run.text)}</text>`
  ).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="800" height="500" viewBox="0 0 800 500"><defs><style>@font-face{font-family:'${escapeAttr(family)}';src:url('${dataUrl}') format('${fmt}');font-weight:${weight};font-style:normal}</style><clipPath id="sheet-clip"><rect x="${INSET}" y="${INSET}" width="${CONTENT_WIDTH}" height="${CONTENT_HEIGHT}"/></clipPath></defs><rect width="800" height="500" fill="${colors.paper}"/><g clip-path="url(#sheet-clip)" fill="${colors.ink}" font-family="'${escapeAttr(family)}'" font-size="${d.size}" font-weight="${weight}" letter-spacing="${isRTL(d) || directionOf(d) === 'free' ? 0 : d.tracking}px">${lines}</g></svg>`;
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
