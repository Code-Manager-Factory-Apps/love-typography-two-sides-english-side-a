import type { Design, Direction, Script } from '../../shared/storage';

export const SHEET_WIDTH = 800;
export const SHEET_HEIGHT = 500;
export const INSET = 40;
export const CONTENT_WIDTH = SHEET_WIDTH - INSET * 2;
export const CONTENT_HEIGHT = SHEET_HEIGHT - INSET * 2;

export type Placement = { x: number; y: number; rotation: number; anchor: 'start' | 'middle' };
export type LayoutLine = { text: string; width: number; x: number; y: number; placement: Placement };
export type Run = Placement & { text: string; width: number };
export type Geometry = { runs: Run[]; lines: LayoutLine[]; ascent: number; descent: number; xHeight: number; overflow: boolean };

export function directionOf(d: Design): Direction { return d.direction ?? 'straight'; }
export function scriptOf(d: Design): Script { return d.script ?? (/\p{Script=Arabic}/u.test(d.text) ? 'ar' : 'en'); }
export function colorsOf(d: Design): { ink: string; paper: string } { return { ink: d.ink ?? '#151513', paper: d.paper ?? '#f6f5ef' }; }
export function isRTL(d: Design): boolean { return scriptOf(d) === 'ar'; }
export function splitFreeUnits(text: string, script: Script): string[] {
  const graphemes = typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((part) => part.segment)
    : Array.from(text);
  if (script !== 'ar') return graphemes;
  const result: string[] = [];
  for (let i = 0; i < graphemes.length; i += 1) {
    const current = graphemes[i];
    const next = graphemes[i + 1] ?? '';
    if (/^\u0644[\u064b-\u065f\u0670]*$/u.test(current) && /^[\u0622\u0623\u0625\u0627]/u.test(next)) {
      result.push(current + next); i += 1;
    } else result.push(current);
  }
  return result;
}
export function freeUnits(d: Design): string[] { return splitFreeUnits(d.text, scriptOf(d)); }

export function placementFor(d: Design, index: number, count: number, width: number, lineY: number, lineX: number): Placement {
  const dir = directionOf(d); const rtl = isRTL(d); 
  const offset = d.offsets?.[String(index)];
  if (dir === 'free' && offset) return { x: offset.x, y: offset.y, rotation: offset.rotation, anchor: 'start' };
  if (dir === 'angled') return { x: 0, y: 0, rotation: d.angle ?? -15, anchor: 'start' };
  if (dir === 'cascade') return { x: (index % 2 ? 1 : -1) * Math.min(24, d.size * 0.18), y: index * Math.min(9, d.size * 0.08), rotation: 0, anchor: 'start' };
  if (dir === 'vertical') return { x: 0, y: index * d.size * 0.9, rotation: 0, anchor: 'start' };
  if (dir === 'radial') {
    const radius = d.radius ?? 150; const spread = Math.min(Math.PI * 0.9, width / Math.max(radius, 1));
    const a = count <= 1 ? -Math.PI / 2 : -Math.PI / 2 + (index / (count - 1) - 0.5) * spread;
    return { x: SHEET_WIDTH / 2 - lineX - width / 2 + Math.cos(a) * radius, y: SHEET_HEIGHT / 2 + d.size / 2 - lineY + Math.sin(a) * radius, rotation: a * 180 / Math.PI + 90, anchor: 'middle' };
  }
  if (dir === 'mirror') return { x: 0, y: 0, rotation: index % 2 ? 180 : 0, anchor: 'start' };
  if (dir === 'side-stack') return { x: index % 2 ? (rtl ? -width * 0.18 : width * 0.18) : 0, y: Math.floor(index / 2) * d.size * d.leading, rotation: 0, anchor: 'start' };
  return { x: 0, y: 0, rotation: 0, anchor: 'start' };
}

export function transformedBounds(x: number, y: number, width: number, ascent: number, descent: number, rotation: number, anchorOffset = 0): { left: number; right: number; top: number; bottom: number } {
  // Rotate the box around the same baseline anchor used by Canvas and SVG.
  const r = rotation * Math.PI / 180;
  const c = Math.cos(r), s = Math.sin(r);
  const dx = width / 2 - anchorOffset, dy = (descent - ascent) / 2;
  const cx = x + dx * c - dy * s, cy = y + dx * s + dy * c;
  const w = (width * Math.abs(c) + (ascent + descent) * Math.abs(s)) / 2;
  const h = (width * Math.abs(s) + (ascent + descent) * Math.abs(c)) / 2;
  return { left: cx - w, right: cx + w, top: cy - h, bottom: cy + h };
}
