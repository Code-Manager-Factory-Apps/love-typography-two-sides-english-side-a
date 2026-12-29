import { describe, expect, it } from 'vitest';
import type { Design } from '../../shared/storage';
import { freeUnits } from './render';
import { directionOf, isRTL, placementFor, splitFreeUnits, transformedBounds } from './layout';

const base: Design = { text: 'Love', font: 'Inter', weight: 400, size: 48, tracking: 0, leading: 1.2, align: 'left', casing: 'none', guides: false };

describe('shared studio direction geometry', () => {
  it('uses the straight default and a right origin for Arabic', () => {
    expect(directionOf(base)).toBe('straight');
    const arabic = { ...base, text: 'لَا تَمَامٌ', script: 'ar' as const };
    expect(isRTL(arabic)).toBe(true);
    expect(placementFor(arabic, 0, 1, 200, 100, 520).anchor).toBe('end');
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
    expect(tilted.left).toBeLessThan(100); expect(tilted.right).toBeGreaterThan(180);
  });
});
