import type { Script } from '../../shared/storage';

const punctuationNames: Record<string, string> = {
  ' ': 'Space', '!': 'Exclamation mark', '"': 'Quotation mark', '#': 'Number sign', '$': 'Dollar sign', '%': 'Percent sign', '&': 'Ampersand', "'": 'Apostrophe', '(': 'Left parenthesis', ')': 'Right parenthesis', '*': 'Asterisk', '+': 'Plus sign', ',': 'Comma', '-': 'Hyphen-minus', '.': 'Full stop', '/': 'Solidus', ':': 'Colon', ';': 'Semicolon', '<': 'Less-than sign', '=': 'Equals sign', '>': 'Greater-than sign', '?': 'Question mark', '@': 'Commercial at', '[': 'Left square bracket', '\\': 'Reverse solidus', ']': 'Right square bracket', '^': 'Circumflex accent', '_': 'Low line', '`': 'Grave accent', '{': 'Left curly bracket', '|': 'Vertical line', '}': 'Right curly bracket', '~': 'Tilde',
};

const arabicNames: Record<string, string> = {
  ' ': 'مسافة · Space',
  'ا': 'ألف · Alef',
  'أ': 'ألف مهموزة فوق · Alef with Hamza above',
  'إ': 'ألف مهموزة تحت · Alef with Hamza below',
  'آ': 'ألف ممدودة · Alef with Madda',
  'ب': 'باء · Beh',
  'ت': 'تاء · Teh',
  'ث': 'ثاء · Theh',
  'ج': 'جيم · Jeem',
  'ح': 'حاء · Hah',
  'خ': 'خاء · Khah',
  'د': 'دال · Dal',
  'ذ': 'ذال · Thal',
  'ر': 'راء · Reh',
  'ز': 'زاي · Zain',
  'س': 'سين · Seen',
  'ش': 'شين · Sheen',
  'ص': 'صاد · Sad',
  'ض': 'ضاد · Dad',
  'ط': 'طاء · Tah',
  'ظ': 'ظاء · Zah',
  'ع': 'عين · Ain',
  'غ': 'غين · Ghain',
  'ف': 'فاء · Feh',
  'ق': 'قاف · Qaf',
  'ك': 'كاف · Kaf',
  'ل': 'لام · Lam',
  'م': 'ميم · Meem',
  'ن': 'نون · Noon',
  'ه': 'هاء · Heh',
  'و': 'واو · Waw',
  'ي': 'ياء · Yeh',
  'ة': 'تاء مربوطة · Teh Marbuta',
  'ى': 'ألف مقصورة · Alef Maksura',
  'ء': 'همزة · Hamza',
  'ؤ': 'واو مهموزة · Waw with Hamza',
  'ئ': 'ياء مهموزة · Yeh with Hamza',
  'لا': 'لام ألف · Lam-Alef ligature',
  '\u064e': 'فتحة · Fatha',
  '\u064f': 'ضمة · Damma',
  '\u0650': 'كسرة · Kasra',
  '\u0652': 'سكون · Sukun',
  '\u0651': 'شدة · Shadda',
  '\u064b': 'تنوين فتح · Fathatan',
  '\u064c': 'تنوين ضم · Dammatan',
  '\u064d': 'تنوين كسر · Kasratan',
  '\u0670': 'ألف خنجرية · Superscript Alef',
  '\u0653': 'مدة · Maddah above',
  'ـ': 'تطويل (كشيدة) · Tatweel',
  '،': 'فاصلة عربية · Arabic comma',
  '؛': 'فاصلة منقوطة · Arabic semicolon',
  '؟': 'علامة استفهام · Arabic question mark',
  '«': 'علامة تنصيص يمنى · Right guillemet',
  '»': 'علامة تنصيص يسرى · Left guillemet',
};

export const glyphs = Array.from({ length: 95 }, (_, index) => String.fromCharCode(index + 32));

export const arabicGlyphs = [
  ' ',
  'ا', 'أ', 'إ', 'آ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز',
  'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن',
  'ه', 'و', 'ي', 'ة', 'ى', 'ء', 'ؤ', 'ئ', 'لا',
  '\u064e', '\u064f', '\u0650', '\u0652', '\u0651', '\u064b', '\u064c', '\u064d', '\u0670', '\u0653',
  'ـ', '،', '؛', '؟', '«', '»',
];

export function glyphsFor(script: Script): string[] {
  return script === 'ar' ? arabicGlyphs : glyphs;
}

export function glyphName(glyph: string, script: Script = 'en'): string {
  if (script === 'ar' && arabicNames[glyph]) return arabicNames[glyph];
  if (arabicNames[glyph]) return arabicNames[glyph];
  if (glyph === ' ') return 'Space';
  if (/^[A-Z]$/.test(glyph)) return `Latin capital letter ${glyph}`;
  if (/^[a-z]$/.test(glyph)) return `Latin small letter ${glyph}`;
  if (/^[0-9]$/.test(glyph)) return ['Digit zero', 'Digit one', 'Digit two', 'Digit three', 'Digit four', 'Digit five', 'Digit six', 'Digit seven', 'Digit eight', 'Digit nine'][Number(glyph)];
  return punctuationNames[glyph] || 'Character';
}
