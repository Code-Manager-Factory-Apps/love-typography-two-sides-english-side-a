import { fonts } from '../../shared/fonts.ts';
import type { Direction, Level } from '../../shared/storage.ts';

export type Concept =
  | 'hierarchy'
  | 'kerning'
  | 'grid'
  | 'contrast'
  | 'pairing'
  | 'micro-typography';

export const CONCEPTS: readonly { id: Concept; label: string }[] = [
  { id: 'hierarchy', label: 'Hierarchy' },
  { id: 'kerning', label: 'Kerning' },
  { id: 'grid', label: 'Grid' },
  { id: 'contrast', label: 'Contrast' },
  { id: 'pairing', label: 'Pairing' },
  { id: 'micro-typography', label: 'Micro-typography' },
];

export type Specimen = {
  id: string;
  number: string;
  title: string;
  concept: Concept;
  level: Level;
  direction: Direction;
  fontId: string;
  weight: number;
  secondaryFontId?: string;
  secondaryWeight?: number;
  creditName: string;
  creditUrl: string;
  why: string;
  surface: 'paper' | 'ink';
  span: '5' | '6' | '7';
  accentMark?: boolean;
  composition: {
    kind:
      | 'scale'
      | 'cascade'
      | 'kerning-pair'
      | 'caps-track'
      | 'columns'
      | 'baseline'
      | 'contrast-glyph'
      | 'slab-reverse'
      | 'pairing-editorial'
      | 'pairing-technical'
      | 'tabular'
      | 'hanging'
      | 'angled'
      | 'vertical'
      | 'radial'
      | 'mirror'
      | 'side-stack';
    kicker: string;
    headline: string;
    subline?: string;
    body?: string;
    meta?: string;
  };
};

export type ReadingLink = {
  id: string;
  source: string;
  title: string;
  url: string;
  note: string;
};

function catalogUrl(fontId: string): string {
  const entry = fonts.find((f) => f.id === fontId);
  if (!entry || !entry.url) {
    throw new Error(`Missing catalog credit URL for "${fontId}".`);
  }
  return entry.url;
}

export const SPECIMENS: readonly Specimen[] = [
  {
    id: 'scale-by-ratio',
    number: '01',
    title: 'Scale by Ratio',
    concept: 'hierarchy',
    level: 'Beginner',
    direction: 'straight',
    fontId: 'Inter',
    weight: 700,
    creditName: 'Inter · Google Fonts',
    creditUrl: catalogUrl('Inter'),
    why: 'A 3:1 jump between display heading and body copy establishes reading order before a single word is read.',
    surface: 'paper',
    span: '7',
    accentMark: true,
    composition: {
      kind: 'scale',
      kicker: '48 PX / 16 PX · 3:1 RATIO',
      headline: 'Form follows clarity.',
      subline: 'Lead the eye with deliberate size steps rather than decorative dividers.',
      meta: 'Display 700 · Body 400',
    },
  },
  {
    id: 'editorial-cascade',
    number: '02',
    title: 'Editorial Cascade',
    concept: 'hierarchy',
    level: 'Intermediate',
    direction: 'cascade',
    fontId: 'DM Serif Display',
    weight: 400,
    creditName: 'DM Serif Display · Google Fonts',
    creditUrl: catalogUrl('DM Serif Display'),
    why: 'Tight 0.96 line-height holds multi-line display type as one unified block above the airy metadata line.',
    surface: 'ink',
    span: '5',
    composition: {
      kind: 'cascade',
      kicker: 'ISSUE 04 · LEAD',
      headline: 'Quiet authority in large serif.',
      body: 'When headlines stack, tighten leading so ascenders and descenders lock together.',
      meta: 'Leading 0.96 · Reversed ground',
    },
  },
  {
    id: 'diagonal-pairings',
    number: '03',
    title: 'Diagonal Pairings',
    concept: 'kerning',
    level: 'Beginner',
    direction: 'straight',
    fontId: 'Playfair Display',
    weight: 700,
    creditName: 'Playfair Display · Google Fonts',
    creditUrl: catalogUrl('Playfair Display'),
    why: 'Opposing diagonals like A and V leave visual gaps unless optically tucked closer at display sizes.',
    surface: 'ink',
    span: '5',
    accentMark: true,
    composition: {
      kind: 'kerning-pair',
      kicker: 'OPTICAL KERNING · DISPLAY',
      headline: 'AVATAR',
      subline: 'A–V–A negative space balanced',
      meta: 'Optical pair check · 700',
    },
  },
  {
    id: 'all-caps-tracking',
    number: '04',
    title: 'All-Caps Tracking',
    concept: 'kerning',
    level: 'Intermediate',
    direction: 'straight',
    fontId: 'Space Grotesk',
    weight: 700,
    creditName: 'Space Grotesk · Google Fonts',
    creditUrl: catalogUrl('Space Grotesk'),
    why: 'Uppercase letters share uniform height and need positive tracking (+0.14em) so counters breathe.',
    surface: 'paper',
    span: '7',
    composition: {
      kind: 'caps-track',
      kicker: 'TRACKING +0.14 EM',
      headline: 'SWISS EXHIBITION',
      subline: 'Never track lowercase body text wide; reserve open letter-spacing for capitals.',
      meta: 'Uppercase · Open counters',
    },
  },
  {
    id: 'modular-column',
    number: '05',
    title: 'Modular Column',
    concept: 'grid',
    level: 'Intermediate',
    direction: 'straight',
    fontId: 'Work Sans',
    weight: 500,
    creditName: 'Work Sans · Google Fonts',
    creditUrl: catalogUrl('Work Sans'),
    why: 'Aligning folios, captions, and text blocks to shared vertical axes makes asymmetrical layouts feel calm.',
    surface: 'paper',
    span: '6',
    composition: {
      kind: 'columns',
      kicker: '3-COLUMN MEASURE',
      headline: 'Grid as quiet scaffolding',
      body: 'Shared vertical rails let varied text lengths coexist without visual clutter.',
      meta: 'Col 01 · Col 02 · Col 03',
    },
  },
  {
    id: 'swiss-baseline',
    number: '06',
    title: 'Swiss Baseline',
    concept: 'grid',
    level: 'Expert',
    direction: 'straight',
    fontId: 'Source Sans 3',
    weight: 600,
    creditName: 'Source Sans 3 · Google Fonts',
    creditUrl: catalogUrl('Source Sans 3'),
    why: 'Locking headlines and marginalia to multiples of the body line-height creates rhythm across columns.',
    surface: 'ink',
    span: '6',
    accentMark: true,
    composition: {
      kind: 'baseline',
      kicker: '8 PX BASELINE INCREMENTS',
      headline: 'Measure & Rhythm',
      body: '45–75 characters per line keeps the return sweep effortless across long-form reading.',
      meta: 'Baseline grid · 600',
    },
  },
  {
    id: 'thick-and-hairline',
    number: '07',
    title: 'Thick & Hairline',
    concept: 'contrast',
    level: 'Beginner',
    direction: 'straight',
    fontId: 'Playfair Display',
    weight: 400,
    creditName: 'Playfair Display · Google Fonts',
    creditUrl: catalogUrl('Playfair Display'),
    why: 'High stroke contrast between vertical stems and razor-thin serifs shines at large sizes on clean paper.',
    surface: 'paper',
    span: '5',
    composition: {
      kind: 'contrast-glyph',
      kicker: 'STROKE MODULATION',
      headline: 'Rg&',
      subline: 'High-contrast serifs command attention in titles; avoid them below 14 px.',
      meta: 'Transitional serif · 400',
    },
  },
  {
    id: 'slab-vs-ink',
    number: '08',
    title: 'Slab vs. Ink',
    concept: 'contrast',
    level: 'Intermediate',
    direction: 'straight',
    fontId: 'Arvo',
    weight: 700,
    creditName: 'Arvo · Google Fonts',
    creditUrl: catalogUrl('Arvo'),
    why: 'Sturdy, low-contrast slab serifs hold their crisp edges even when reversed in white on deep ink.',
    surface: 'ink',
    span: '7',
    composition: {
      kind: 'slab-reverse',
      kicker: 'REVERSAL LEGIBILITY',
      headline: 'HOLD THE LINE',
      subline: 'Thick, bracketed terminals resist halation on dark grounds.',
      meta: 'Geometric slab · 700',
    },
  },
  {
    id: 'serif-meets-ui',
    number: '09',
    title: 'Serif Meets UI',
    concept: 'pairing',
    level: 'Beginner',
    direction: 'straight',
    fontId: 'Libre Baskerville',
    weight: 700,
    secondaryFontId: 'Inter',
    secondaryWeight: 400,
    creditName: 'Libre Baskerville · Google Fonts',
    creditUrl: catalogUrl('Libre Baskerville'),
    why: 'Warm editorial serif headings paired with neutral grotesque sans labels separate voice from interface.',
    surface: 'paper',
    span: '7',
    composition: {
      kind: 'pairing-editorial',
      kicker: 'LIBRE BASKERVILLE + INTER',
      headline: 'The Literary Review',
      body: 'Neutral UI sans handles dates, tags, and controls while the serif carries the editorial voice.',
      meta: 'Serif 700 · Sans 400',
    },
  },
  {
    id: 'humanist-and-mono',
    number: '10',
    title: 'Humanist & Mono',
    concept: 'pairing',
    level: 'Expert',
    direction: 'straight',
    fontId: 'Lora',
    weight: 600,
    secondaryFontId: 'IBM Plex Mono',
    secondaryWeight: 400,
    creditName: 'Lora · Google Fonts',
    creditUrl: catalogUrl('Lora'),
    why: 'Calligraphic serif prose gains precision when paired with a crisp monospaced face for data and notes.',
    surface: 'paper',
    span: '5',
    accentMark: true,
    composition: {
      kind: 'pairing-technical',
      kicker: 'LORA + IBM PLEX MONO',
      headline: 'Field Specimen 09',
      body: 'FIG. 09 — 18.4 MM · INDEX 400',
      meta: 'Warm prose · Technical index',
    },
  },
  {
    id: 'tabular-figures',
    number: '11',
    title: 'Tabular Figures',
    concept: 'micro-typography',
    level: 'Expert',
    direction: 'straight',
    fontId: 'Space Mono',
    weight: 700,
    creditName: 'Space Mono · Google Fonts',
    creditUrl: catalogUrl('Space Mono'),
    why: 'Equal-width numerals keep financial columns, timestamps, and indices vertically aligned without jitter.',
    surface: 'ink',
    span: '6',
    composition: {
      kind: 'tabular',
      kicker: 'TABULAR LINING NUMERALS',
      headline: '01:48.92',
      subline: '02:04.15\n03:19.07',
      meta: 'Fixed-width figures · 700',
    },
  },
  {
    id: 'hanging-quotes',
    number: '12',
    title: 'Hanging Quotes & Dashes',
    concept: 'micro-typography',
    level: 'Expert',
    direction: 'straight',
    fontId: 'Roboto Slab',
    weight: 400,
    creditName: 'Roboto Slab · Google Fonts',
    creditUrl: catalogUrl('Roboto Slab'),
    why: 'Pulling opening quotation marks into the left margin keeps the vertical edge of the text block optically flush.',
    surface: 'paper',
    span: '6',
    accentMark: true,
    composition: {
      kind: 'hanging',
      kicker: 'OPTICAL MARGIN ALIGNMENT',
      headline: '“Type is a quiet art—until it isn’t.”',
      body: 'Use true em-dashes (—) for breaks and en-dashes (–) for numeric ranges.',
      meta: 'Hanging punctuation · 400',
    },
  },
  {
    id: 'angled-poster',
    number: '13',
    title: 'Diagonal Momentum',
    concept: 'hierarchy',
    level: 'Intermediate',
    direction: 'angled',
    fontId: 'Space Grotesk',
    weight: 700,
    creditName: 'Space Grotesk · Google Fonts',
    creditUrl: catalogUrl('Space Grotesk'),
    why: 'A controlled 10-degree tilt breaks horizontal stasis and drives the eye across poster headlines.',
    surface: 'ink',
    span: '6',
    accentMark: true,
    composition: {
      kind: 'angled',
      kicker: 'ANGLED AXIS · -10 DEG',
      headline: 'MOTION IN PRINT',
      subline: 'Keep tilts deliberate between 6° and 18° so words stay scannable.',
      meta: 'Angled display · 700',
    },
  },
  {
    id: 'vertical-spine',
    number: '14',
    title: 'Book Spine Stack',
    concept: 'grid',
    level: 'Intermediate',
    direction: 'vertical',
    fontId: 'Libre Baskerville',
    weight: 700,
    creditName: 'Libre Baskerville · Google Fonts',
    creditUrl: catalogUrl('Libre Baskerville'),
    why: 'Stacked uppercase letters turn narrow margins and book spines into strong vertical landmarks.',
    surface: 'paper',
    span: '6',
    composition: {
      kind: 'vertical',
      kicker: 'VERTICAL STACK',
      headline: 'FOLIO',
      subline: 'Best reserved for short words or numerals with generous tracking.',
      meta: 'Vertical column · 700',
    },
  },
  {
    id: 'radial-seal',
    number: '15',
    title: 'Radial Emblem',
    concept: 'contrast',
    level: 'Expert',
    direction: 'radial',
    fontId: 'DM Serif Display',
    weight: 400,
    creditName: 'DM Serif Display · Google Fonts',
    creditUrl: catalogUrl('DM Serif Display'),
    why: 'Distributing characters along a circular perimeter frames seals, colophons, and stamps without box rules.',
    surface: 'paper',
    span: '5',
    accentMark: true,
    composition: {
      kind: 'radial',
      kicker: 'RADIAL PATH · 360°',
      headline: 'PRESS · ARCHIVE · 2026',
      subline: 'Circular setting balances weight evenly around a central focal point.',
      meta: 'Radial seal · 400',
    },
  },
  {
    id: 'mirror-echo',
    number: '16',
    title: 'Mirror Symmetry',
    concept: 'contrast',
    level: 'Expert',
    direction: 'mirror',
    fontId: 'Playfair Display',
    weight: 700,
    creditName: 'Playfair Display · Google Fonts',
    creditUrl: catalogUrl('Playfair Display'),
    why: 'Reflected type pairs high-contrast letterforms with their inverted echo across a shared axis.',
    surface: 'ink',
    span: '7',
    composition: {
      kind: 'mirror',
      kicker: 'SYMMETRIC AXIS',
      headline: 'REFLECTION',
      subline: 'Lower opacity on the reflected plane preserves immediate reading order.',
      meta: 'Mirror axis · 700',
    },
  },
  {
    id: 'side-stack-axis',
    number: '17',
    title: 'Rotated Marginalia',
    concept: 'pairing',
    level: 'Intermediate',
    direction: 'side-stack',
    fontId: 'IBM Plex Mono',
    weight: 600,
    creditName: 'IBM Plex Mono · Google Fonts',
    creditUrl: catalogUrl('IBM Plex Mono'),
    why: 'Rotating technical labels 90 degrees anchors wide editorial spreads along a crisp vertical edge.',
    surface: 'paper',
    span: '6',
    composition: {
      kind: 'side-stack',
      kicker: 'SIDE-STACK · 90°',
      headline: 'INDEX / VOL. IV',
      subline: 'Monospaced caps stay legible when rotated along the outer margin.',
      meta: 'Side-stack · 600',
    },
  },
];

export const READING_RAIL: readonly ReadingLink[] = [
  {
    id: 'typewolf-google-fonts',
    source: 'Typewolf',
    title: 'The 40 Best Google Fonts',
    url: 'https://www.typewolf.com/google-fonts',
    note: 'Curated open-source faces evaluated for real editorial and web pairing.',
  },
  {
    id: 'typewolf-inter',
    source: 'Typewolf',
    title: 'Inter Combinations & Specimens',
    url: 'https://www.typewolf.com/inter',
    note: 'Live sites pairing Inter with serifs and monospaced accents.',
  },
  {
    id: 'typewolf-playfair',
    source: 'Typewolf',
    title: 'Playfair Display in Practice',
    url: 'https://www.typewolf.com/playfair-display',
    note: 'Examples of high-contrast display serifs in contemporary layouts.',
  },
  {
    id: 'fontsinuse-editorial',
    source: 'Fonts In Use',
    title: 'Editorial Typography Archive',
    url: 'https://fontsinuse.com/search?terms=editorial',
    note: 'Documented print and digital editorial compositions with full typeface credits.',
  },
  {
    id: 'fontsinuse-specimen',
    source: 'Fonts In Use',
    title: 'Type Specimen Index',
    url: 'https://fontsinuse.com/search?terms=specimen',
    note: 'Historical and modern foundry specimen sheets cataloged by designer and date.',
  },
];

export const ARABIC_READING_RAIL: readonly ReadingLink[] = [
  {
    id: 'ar-rail-alreq',
    source: 'W3C ALREQ',
    title: 'متطلّبات تخطيط النص العربي والفارسي (ALREQ)',
    url: 'https://www.w3.org/TR/alreq/',
    note: 'المرجع التقني المعتمد لقواعد التوجيه من اليمين إلى اليسار، الكشيدة، وضبط الحركات على الويب.',
  },
  {
    id: 'ar-rail-unicode',
    source: 'Unicode 16.0',
    title: 'معيار يونيكود — الفصل التاسع: قواعد الوصل العربي',
    url: 'https://www.unicode.org/versions/Unicode16.0.0/core-spec/chapter-9/',
    note: 'توصيف قياسي لأشكال الحروف السياقية ووصلات اللام ألف والتشكيل في البرمجيات.',
  },
  {
    id: 'ar-rail-amiri',
    source: 'Alif Type',
    title: 'مشروع خط أميري — خالد حسني',
    url: 'https://github.com/aliftype/amiri',
    note: 'توثيق مفتوح المصدر لإحياء حروف النسخ الكلاسيكية المستلهمة من مطبعة بولاق.',
  },
  {
    id: 'ar-rail-noto',
    source: 'Google Fonts',
    title: 'عينة Noto Naskh Arabic',
    url: 'https://fonts.google.com/specimen/Noto+Naskh+Arabic',
    note: 'مواصفات الخط وترخيصه المفتوح OFL ودعمه للواجهات والمنصّات المتعدّدة.',
  },
  {
    id: 'ar-rail-va-naskh',
    source: 'V&A Museum',
    title: 'مصحف عثماني بخط النسخ (O1347948)',
    url: 'https://collections.vam.ac.uk/item/O1347948',
    note: 'مخطوطة أصلية من القرن السابع عشر في متحف فيكتوريا وألبرت توثّق نسب النسخ التقليدية.',
  },
];
