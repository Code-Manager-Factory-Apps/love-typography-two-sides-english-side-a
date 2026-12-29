import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  defaultState, finish, importJSON, removeBoard, reset, saveBoard, setLevel,
  storage, streak, useProgress, getScript, setScript,
} from './storage';
import { checkEntitlement, FEATURES } from './entitlements';

// Read the store snapshot synchronously in these non-component tests.
vi.mock('react', () => ({
  useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot(),
}));

const design = {
  text: 'Love Typography', font: 'Inter', weight: 500, size: 48, tracking: 1,
  leading: 1.2, align: 'left' as const, casing: 'none' as const, guides: true,
};
const jsonFile = (text: string) => ({ size: new TextEncoder().encode(text).byteLength, text: async () => text }) as File;

describe('local progress', () => {
  let mockStorage: { getItem: ReturnType<typeof vi.fn>; setItem: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    const values = new Map<string, string>();
    mockStorage = {
      getItem: vi.fn((key: string) => values.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
      removeItem: vi.fn((key: string) => { values.delete(key); }),
    };
    vi.stubGlobal('localStorage', mockStorage);
    vi.useRealTimers();
    setScript('en');
    reset();
  });
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

  it('starts fresh and stores the default versioned state', () => {
    expect(storage.read()).toEqual(defaultState());
    expect(JSON.parse(mockStorage.getItem('typolab.v1')!)).toEqual(defaultState());
  });

  it('keeps best scores, records a day once, and counts today and yesterday', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 10, 12));
    finish('anatomy', 80, 90);
    finish('anatomy', 70, 95);
    expect(storage.read().results.anatomy).toEqual({ drill: 80, quiz: 95 });
    expect(storage.read().days).toEqual(['2026-06-10']);
    vi.setSystemTime(new Date(2026, 5, 11, 12));
    finish('families', 60, 70);
    expect(streak(storage.read())).toBe(2);
  });

  it('saves and removes boards with validated design fields', () => {
    const id = saveBoard(design);
    expect(storage.read().boards).toEqual([{ id, design: { ...design, script: 'en', direction: 'straight', angle: -15, radius: 150, ink: '#151513', paper: '#f6f5ef', offsets: {} } }]);
    removeBoard(id);
    expect(storage.read().boards).toEqual([]);
  });

  it('reloads persisted state and restores an exact valid import after reset', async () => {
    setLevel('Intermediate');
    finish('micro', 88, 91);
    const saved = storage.read();
    const json = JSON.stringify(saved);
    reset();
    expect(storage.read()).toEqual(defaultState());
    await importJSON(jsonFile(json));
    expect(storage.read()).toEqual(saved);
  });

  it('rejects malformed or oversized imports atomically', async () => {
    const before = storage.read();
    await expect(importJSON(jsonFile('{"version":2}'))).rejects.toThrow();
    await expect(importJSON(jsonFile('x'.repeat(1_048_577)))).rejects.toThrow(/too large/);
    await expect(importJSON(jsonFile(JSON.stringify({ ...before, results: { nope: { drill: 1, quiz: 2 } } })))).rejects.toThrow();
    expect(storage.read()).toEqual(before);
  });

  it('reports write failures without changing the visible snapshot', () => {
    const before = storage.read();
    mockStorage.setItem.mockImplementation(() => { throw new Error('quota exceeded'); });
    expect(() => setLevel('Expert')).toThrow(/Could not save progress.*quota exceeded/);
    expect(storage.read()).toEqual(before);
  });

  it('keeps all launch features free and the account adapter isolated', async () => {
    expect(Object.keys(FEATURES)).toEqual(['studio.export', 'studio.uploadFont', 'learn.expert', 'gallery.all']);
    expect(Object.keys(FEATURES).every((key) => checkEntitlement(key as keyof typeof FEATURES))).toBe(true);
    await expect(storage.account()).resolves.toBeNull();
  });

  it('keeps levels, lesson scores, streak days, and boards isolated through script switches and reloads', () => {
    finish('anatomy', 80, 90);
    saveBoard(design);
    setLevel('Expert');
    const english = storage.read();
    setScript('ar');
    expect(getScript()).toBe('ar');
    expect(storage.read()).toEqual(defaultState());
    finish('ar-forms', 60, 70);
    saveBoard({ ...design, text: 'العربية', font: 'Amiri', script: 'ar' });
    setLevel('Intermediate');
    const arabic = storage.read();
    expect(arabic.days).toHaveLength(1);
    setScript('en');
    expect(storage.read()).toEqual(english);
    setScript('ar');
    expect(storage.read()).toEqual(arabic);
    expect(mockStorage.getItem('love.script')).toBe('ar');
    expect(mockStorage.getItem('typolab.v1')).not.toBeNull();
    expect(mockStorage.getItem('love.ar.v1')).not.toBeNull();
  });

  it('accepts legacy English v1 archives and round-trips new Arabic design fields', async () => {
    const legacy = { ...defaultState(), results: { anatomy: { drill: 10, quiz: 20 } } };
    await importJSON(jsonFile(JSON.stringify(legacy)));
    expect(storage.read().results.anatomy).toEqual({ drill: 10, quiz: 20 });
    setScript('ar');
    const arabic = { ...defaultState(), boards: [{ id: 'ar-board', design: { ...design, script: 'ar' as const, direction: 'free' as const, angle: 22, radius: 240, ink: '#123456', paper: '#abcdef', offsets: { '0': { x: 12, y: -7, rotation: 15 } } } }] };
    await importJSON(jsonFile(JSON.stringify({ script: 'ar', state: arabic })));
    expect(storage.read()).toEqual(arabic);
    expect(Object.isFrozen(useProgress().boards[0].design.offsets?.['0'])).toBe(true);
  });

  it('rejects opposite-side lessons, bad offsets, wrong-side imports, and side-specific resets atomically', async () => {
    finish('anatomy', 40, 50);
    const before = storage.read();
    expect(() => finish('ar-forms', 20, 20)).toThrow(/script side/);
    await expect(importJSON(jsonFile(JSON.stringify({ script: 'ar', state: defaultState() })))).rejects.toThrow(/other script side/);
    await expect(importJSON(jsonFile(JSON.stringify({ ...defaultState(), results: { 'ar-forms': { drill: 1, quiz: 1 } } })))).rejects.toThrow();
    expect(storage.read()).toEqual(before);
    const bad = { ...design, offsets: { '0': { x: 801, y: 0, rotation: 0 } } };
    expect(() => saveBoard(bad)).toThrow(/transform/);
    setScript('ar');
    finish('ar-baseline', 30, 40);
    const arBefore = storage.read();
    await expect(importJSON(jsonFile(JSON.stringify(before)))).rejects.toThrow(/English backup/);
    reset();
    expect(storage.read()).toEqual(defaultState());
    setScript('en');
    expect(storage.read()).toEqual(before);
    setScript('ar');
    expect(arBefore.results['ar-baseline']).toBeDefined();
  });

  it('rejects an import if the active side changes while the file is being read', async () => {
    let resolveText!: (value: string) => void;
    const file = { size: 2, text: () => new Promise<string>((resolve) => { resolveText = resolve; }) } as File;
    const pending = importJSON(file);
    setScript('ar');
    resolveText(JSON.stringify(defaultState()));
    await expect(pending).rejects.toThrow(/changed while importing/);
    expect(storage.read()).toEqual(defaultState());
  });

  it('reports unavailable storage and failed writes without changing the visible snapshot', () => {
    const before = storage.read();
    vi.stubGlobal('localStorage', undefined);
    expect(() => setLevel('Expert')).toThrow(/Local storage is unavailable/);
    expect(useProgress()).toEqual(before);
    vi.stubGlobal('localStorage', mockStorage);
    mockStorage.setItem.mockImplementation(() => { throw new Error('quota exceeded'); });
    expect(() => reset()).toThrow(/Could not save progress.*quota exceeded/);
    expect(useProgress()).toEqual(before);
  });
});
