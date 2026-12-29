import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Design } from '../../shared/storage';
import { download, freeUnits, paint } from './render';
import { directionOf, isRTL, placementFor, splitFreeUnits, transformedBounds } from './layout';

const base: Design = { text: 'Love', font: 'Inter', weight: 400, size: 48, tracking: 0, leading: 1.2, align: 'left', casing: 'none', guides: false };

describe('shared studio direction geometry', () => {
  it('uses the straight default and a right origin for Arabic', () => {
    expect(directionOf(base)).toBe('straight');
    const arabic = { ...base, text: 'لَا تَمَامٌ', script: 'ar' as const };
    expect(isRTL(arabic)).toBe(true);
    expect(placementFor(arabic, 0, 1, 200, 100, 520).anchor).toBe('start');
    expect(freeUnits(arabic).join('')).toBe(arabic.text);
  });
  it('places all declared directions and applies edited free offsets', () => {
    const modes = ['straight', 'angled', 'cascade', 'vertical', 'radial', 'mirror', 'side-stack', 'free'] as const;
    for (const direction of modes) expect(placementFor({ ...base, direction }, 1, 3, 120, 100, 40,).rotation).toBeTypeOf('number');
    expect(placementFor({ ...base, direction: 'angled', angle: 22 }, 0, 1, 100, 100, 40).rotation).toBe(22);
    const edited = { ...base, direction: 'free' as const, offsets: { '0': { x: 17, y: -8, rotation: 12 } } };
    expect(placementFor(edited, 0, 1, 90, 100, 40)).toMatchObject({ x: 17, y: -8, rotation: 12 });
  });
  it('groups Arabic marks and lam-alef and segments accented Latin graphemes', () => {
    expect(splitFreeUnits('لَا تَمَامٌ', 'ar')).toEqual(['لَا', ' ', 'تَ', 'مَ', 'ا', 'مٌ']);
    expect(splitFreeUnits('café e\u0301', 'en')).toEqual(['c', 'a', 'f', 'é', ' ', 'é']);
  });
  it('computes rotated bounds around the shared placement box', () => {
    expect(transformedBounds(100, 100, 80, 40, 10, 0)).toEqual({ left: 100, right: 180, top: 60, bottom: 110 });
    const tilted = transformedBounds(100, 100, 80, 40, 10, 45);
    expect(tilted.left).toBeCloseTo(100 - 10 / Math.sqrt(2));
    expect(tilted.right).toBeCloseTo(100 + 120 / Math.sqrt(2));
    expect(transformedBounds(760, 100, 200, 40, 10, 0, 200).left).toBe(560);
    const radial = placementFor({ ...base, direction: 'radial' }, 0, 1, 200, 100, 520);
    expect(100 + radial.y - 40).toBeGreaterThanOrEqual(40);
  });
});

vi.mock('../../shared/fonts', () => ({
  fonts: [],
  loadFont: async () => ({ family: 'Amiri', dataUrl: 'data:font/ttf;base64,AA==' }),
}));

describe('studio drawing and export', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function mockCanvas() {
    const ctx = {
      setTransform: vi.fn(), fillRect: vi.fn(), save: vi.fn(), restore: vi.fn(),
      beginPath: vi.fn(), rect: vi.fn(), clip: vi.fn(), rotate: vi.fn(),
      translate: vi.fn(), fillText: vi.fn(), textAlign: '', direction: '',
      measureText: (text: string) => ({ width: text.length * 20, actualBoundingBoxAscent: 40 }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    return ctx;
  }

  it('uses the right edge for RTL start and allows both export formats', async () => {
    const ctx = mockCanvas();
    const design = { ...base, text: 'لَا يَكْتَمِلُ الجَمَالُ', script: 'ar' as const, align: 'right' as const };
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:test', revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(cb => cb(new Blob()));
    await download(design, 'svg');
    await download(design, 'png');
    expect(click).toHaveBeenCalledTimes(2);
    expect(ctx.direction).toBe('rtl');
    expect(ctx.textAlign).toBe('start');
    expect(ctx.translate).toHaveBeenCalledWith(760, 80);
    await paint(document.createElement('canvas'), { ...design, align: 'left' });
    expect(ctx.translate).toHaveBeenLastCalledWith(40 + design.text.length * 20, 80);
  });

  it.each(['en', 'ar'] as const)('applies each %s free offset once and rejects off-sheet units', async script => {
    const ctx = mockCanvas();
    const canvas = document.createElement('canvas');
    const design = { ...base, script, text: script === 'ar' ? 'لاب' : 'AB', direction: 'free' as const,
      offsets: { 0: { x: 0, y: 8, rotation: 0 }, 1: { x: 5, y: 3, rotation: 0 } } };
    await paint(canvas, design);
    expect(ctx.translate.mock.calls).toEqual([[script === 'ar' ? 100 : 40, 88], [65, 83]]);
    design.offsets[1].y = 500;
    await expect(paint(canvas, design)).rejects.toThrow(/overflow/);
  });
});
