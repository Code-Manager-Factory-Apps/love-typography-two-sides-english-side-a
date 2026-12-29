import { useSyncExternalStore } from 'react';

export type Script = 'en' | 'ar';
export type Direction = typeof DIRECTIONS[number];
export const DIRECTIONS = ['straight', 'angled', 'cascade', 'vertical', 'radial', 'mirror', 'side-stack', 'free'] as const;
export type Level = 'Beginner' | 'Intermediate' | 'Expert';
export const LEVELS: readonly Level[] = ['Beginner', 'Intermediate', 'Expert'];

export type Design = {
  text: string;
  font: string;
  weight: number;
  size: number;
  tracking: number;
  leading: number;
  align: 'left' | 'center' | 'right';
  casing: 'none' | 'uppercase' | 'lowercase';
  guides: boolean;
  script?: Script;
  direction?: Direction;
  angle?: number;
  radius?: number;
  ink?: string;
  paper?: string;
  offsets?: Record<string, { x: number; y: number; rotation: number }>;
};

export type State = {
  version: 1;
  level: Level;
  results: Record<string, { drill: number; quiz: number }>;
  days: string[];
  boards: { id: string; design: Design }[];
};

export function isComplete(result?: State['results'][string]): boolean {
  return Boolean(result && result.drill > 0 && result.quiz > 0);
}

export type StorageAdapter = {
  read(): State;
  write(s: State): void;
  account(): Promise<null | { id: string; subscribed: boolean }>;
};

const EN_KEY = 'typolab.v1'; // Keep the v1 English archive readable as-is.
const AR_KEY = 'love.ar.v1';
const SCRIPT_KEY = 'love.script';
const MAX_IMPORT_BYTES = 1_048_576;
const LESSON_IDS: Record<Script, ReadonlySet<string>> = {
  en: new Set(['anatomy', 'families', 'emphasis', 'spacing', 'hierarchy', 'alignment', 'grids', 'optical', 'micro']),
  ar: new Set(['ar-forms', 'ar-baseline', 'ar-lamalef', 'ar-harakat', 'ar-styles', 'ar-traditions']),
};

export function defaultState(): State {
  return { version: 1, level: 'Beginner', results: {}, days: [], boards: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function validateDesign(value: unknown, side: Script): Design {
  if (!isRecord(value)) throw new TypeError('Invalid saved design.');
  const { text, font, weight, size, tracking, leading, align, casing, guides } = value;
  if (typeof text !== 'string' || text.length > 10_000) throw new TypeError('Design text must be 10,000 characters or fewer.');
  if (typeof font !== 'string' || font.length < 1 || font.length > 200 || /^data:/i.test(font)) throw new TypeError('Invalid font reference. Font files cannot be stored in progress JSON.');
  if (!bounded(weight, 100, 900)) throw new TypeError('Invalid font weight.');
  if (!bounded(size, 12, 180)) throw new TypeError('Invalid type size.');
  if (!bounded(tracking, -4, 24)) throw new TypeError('Invalid tracking.');
  if (!bounded(leading, 0.8, 2)) throw new TypeError('Invalid leading.');
  if (align !== 'left' && align !== 'center' && align !== 'right') throw new TypeError('Invalid alignment.');
  if (casing !== 'none' && casing !== 'uppercase' && casing !== 'lowercase') throw new TypeError('Invalid casing.');
  if (typeof guides !== 'boolean') throw new TypeError('Invalid guide setting.');
  const script = value.script === undefined ? side : value.script;
  if (script !== side) throw new TypeError('This board belongs to the other script side.');
  const direction = value.direction === undefined ? 'straight' : value.direction;
  if (!(DIRECTIONS as readonly unknown[]).includes(direction)) throw new TypeError('Invalid layout direction.');
  const angle = value.angle === undefined ? -15 : value.angle;
  const radius = value.radius === undefined ? 150 : value.radius;
  if (!bounded(angle, -360, 360)) throw new TypeError('Invalid layout angle.');
  if (!bounded(radius, 0, 1000)) throw new TypeError('Invalid layout radius.');
  const ink = value.ink === undefined ? '#151513' : value.ink;
  const paper = value.paper === undefined ? '#f6f5ef' : value.paper;
  if (typeof ink !== 'string' || !/^#[\da-f]{6}$/i.test(ink)) throw new TypeError('Ink color must be a #rrggbb color.');
  if (typeof paper !== 'string' || !/^#[\da-f]{6}$/i.test(paper)) throw new TypeError('Paper color must be a #rrggbb color.');
  const offsets: NonNullable<Design['offsets']> = {};
  if (value.offsets !== undefined) {
    if (!isRecord(value.offsets)) throw new TypeError('Invalid per-letter offsets.');
    for (const [key, raw] of Object.entries(value.offsets)) {
      if (!/^(0|[1-9]\d*)$/.test(key) || !isRecord(raw) || !bounded(raw.x, -800, 800) || !bounded(raw.y, -800, 800) || !bounded(raw.rotation, -360, 360)) {
        throw new TypeError(`Invalid transform for letter ${key}.`);
      }
      offsets[key] = { x: raw.x, y: raw.y, rotation: raw.rotation };
    }
  }
  return { text, font, weight, size, tracking, leading, align, casing, guides, script, direction: direction as Direction, angle, radius, ink, paper, offsets };
}

function validateState(value: unknown, side: Script): State {
  if (!isRecord(value) || value.version !== 1 || !LEVELS.includes(value.level as Level)) throw new TypeError('Unsupported or malformed Love Typography progress file.');
  if (!isRecord(value.results)) throw new TypeError('Invalid lesson results.');
  const results: State['results'] = {};
  for (const [id, score] of Object.entries(value.results)) {
    if (!LESSON_IDS[side].has(id) || !isRecord(score) || !bounded(score.drill, 0, 100) || !bounded(score.quiz, 0, 100)) throw new TypeError(`Invalid results for lesson “${id}” on this script side.`);
    results[id] = { drill: score.drill, quiz: score.quiz };
  }
  if (!Array.isArray(value.days) || value.days.some((day) => !isDate(day)) || new Set(value.days).size !== value.days.length) throw new TypeError('Practice dates must be unique valid local dates.');
  if (!Array.isArray(value.boards)) throw new TypeError('Invalid saved boards.');
  const ids = new Set<string>();
  const boards = value.boards.map((board) => {
    if (!isRecord(board) || typeof board.id !== 'string' || !board.id || board.id.length > 100 || ids.has(board.id)) throw new TypeError('Invalid or duplicate board ID.');
    ids.add(board.id);
    return { id: board.id, design: validateDesign(board.design, side) };
  });
  return { version: 1, level: value.level as Level, results, days: [...value.days] as string[], boards };
}

function browserStorage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
function keyFor(side: Script): string { return side === 'en' ? EN_KEY : AR_KEY; }
function preferredScript(): Script {
  try { const saved = browserStorage()?.getItem(SCRIPT_KEY); return saved === 'ar' ? 'ar' : 'en'; } catch { return 'en'; }
}
let activeScript: Script = preferredScript();
function readSide(side: Script): State {
  const target = browserStorage();
  if (!target) return defaultState();
  try {
    const raw = target.getItem(keyFor(side));
    return raw ? validateState(JSON.parse(raw), side) : defaultState();
  } catch { return defaultState(); }
}

export const storage: StorageAdapter = {
  read(): State { return readSide(activeScript); },
  write(state): void {
    const target = browserStorage();
    if (!target) throw new Error('Local storage is unavailable; progress was not saved.');
    try { target.setItem(keyFor(activeScript), JSON.stringify(validateState(state, activeScript))); }
    catch (error) { throw new Error(`Could not save progress: ${error instanceof Error ? error.message : String(error)}`); }
  },
  async account() { return null; },
};

function freezeState(value: State): State {
  for (const result of Object.values(value.results)) Object.freeze(result);
  for (const board of value.boards) {
    if (board.design.offsets) { for (const offset of Object.values(board.design.offsets)) Object.freeze(offset); Object.freeze(board.design.offsets); }
    Object.freeze(board.design); Object.freeze(board);
  }
  Object.freeze(value.results); Object.freeze(value.days); Object.freeze(value.boards);
  return Object.freeze(value);
}
let snapshot = freezeState(readSide(activeScript));
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); };
const getSnapshot = () => snapshot;
const notify = () => { for (const listener of listeners) listener(); };

export function getScript(): Script { return activeScript; }
export function useScript(): Script { return useSyncExternalStore(subscribe, getScript, getScript); }
export function setScript(script: Script): void {
  if (script !== 'en' && script !== 'ar') throw new TypeError('Unknown script side.');
  if (script === activeScript) return;
  activeScript = script;
  snapshot = freezeState(readSide(script));
  try { browserStorage()?.setItem(SCRIPT_KEY, script); } catch { /* The in-memory side still switches when storage is unavailable. */ }
  notify();
}

function commit(next: State): void {
  const checked = validateState(next, activeScript);
  storage.write(checked);
  snapshot = freezeState(checked);
  notify();
}
export function useProgress(): State { return useSyncExternalStore(subscribe, getSnapshot, getSnapshot); }
export function setLevel(level: Level): void {
  if (!LEVELS.includes(level)) throw new TypeError('Unknown learning level.');
  commit({ ...snapshot, level });
}
function localDay(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function finish(id: string, drill: number, quiz: number): void {
  if (!LESSON_IDS[activeScript].has(id)) throw new TypeError('Unknown lesson for this script side.');
  if (!bounded(drill, 0, 100) || !bounded(quiz, 0, 100)) throw new RangeError('Scores must be finite values from 0 to 100.');
  const previous = snapshot.results[id]; const today = localDay();
  commit({ ...snapshot, results: { ...snapshot.results, [id]: { drill: Math.max(previous?.drill ?? 0, drill), quiz: Math.max(previous?.quiz ?? 0, quiz) } }, days: snapshot.days.includes(today) ? [...snapshot.days] : [...snapshot.days, today] });
}
function makeId(): string { return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `board-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
export function saveBoard(design: Design): string {
  const checked = validateDesign(design, activeScript); const id = makeId();
  commit({ ...snapshot, boards: [...snapshot.boards, { id, design: checked }] }); return id;
}
export function removeBoard(id: string): void { commit({ ...snapshot, boards: snapshot.boards.filter((board) => board.id !== id) }); }
export function streak(state: State): number {
  const days = new Set(state.days.filter(isDate)); const today = localDay(); const yesterdayDate = new Date(); yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  let cursor = days.has(today) ? today : yesterday; if (!days.has(cursor)) return 0; let count = 0;
  while (days.has(cursor)) { count += 1; const [year, month, day] = cursor.split('-').map(Number); const date = new Date(year, month - 1, day - 1); cursor = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
  return count;
}
export function exportJSON(): void {
  const content = activeScript === 'en' ? snapshot : { script: activeScript, state: snapshot };
  const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = activeScript === 'en' ? 'love-typography-progress.json' : 'love-typography-ar-progress.json'; document.body.appendChild(anchor);
  try { anchor.click(); } finally { anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
export async function importJSON(file: File): Promise<void> {
  const sideAtStart = activeScript;
  if (!file || file.size > MAX_IMPORT_BYTES) throw new RangeError('Progress file is too large (maximum 1 MB).');
  const text = await file.text();
  if (sideAtStart !== activeScript) throw new Error('Script side changed while importing; no progress was changed.');
  if (new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES) throw new RangeError('Progress file is too large (maximum 1 MB).');
  let parsed: unknown; try { parsed = JSON.parse(text); } catch { throw new TypeError('Progress file is not valid JSON.'); }
  let payload = parsed;
  if (isRecord(parsed) && 'state' in parsed) {
    if (parsed.script !== sideAtStart) throw new TypeError('This Love Typography backup belongs to the other script side.');
    payload = parsed.state;
  }
  // Untagged v1 archives are English archives, including their original TypoLab key contents.
  if (!isRecord(payload)) throw new TypeError('Unsupported or malformed Love Typography progress file.');
  if (sideAtStart === 'ar' && !isRecord(parsed as Record<string, unknown>)) throw new TypeError('This English backup cannot be imported into the Arabic side.');
  if (sideAtStart === 'ar' && !('state' in (parsed as Record<string, unknown>))) throw new TypeError('This English backup cannot be imported into the Arabic side.');
  const checked = validateState(payload, sideAtStart);
  if (activeScript !== sideAtStart) throw new Error('Script side changed while importing; no progress was changed.');
  commit(checked);
}
export function reset(): void { commit(defaultState()); }
