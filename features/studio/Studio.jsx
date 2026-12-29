import { useFontFamily } from '../../shared/useFontFamily.js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkEntitlement, requestUpgrade } from '../../shared/entitlements.ts';
import { fonts, fontsFor, uploadFont } from '../../shared/fonts.ts';
import { DIRECTIONS, saveBoard, useProgress } from '../../shared/storage.ts';
import { download, freeUnits, paint } from './render.ts';
import { glyphName, glyphsFor } from './glyphs.ts';
import './studio.css';

const DEFAULT_PAPER = '#f6f5ef';
const DEFAULT_INK = '#151513';

function unicodeLabel(text) {
  return Array.from(text, char => 'U+' + char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
}

function defaultDesignFor(script) {
  if (script === 'ar') {
    return {
      text: 'لَا يَكْتَمِلُ الجَمَالُ',
      font: 'Amiri',
      weight: 400,
      size: 68,
      tracking: 0,
      leading: 1.25,
      align: 'right',
      casing: 'none',
      guides: false,
      script: 'ar',
      direction: 'straight',
      angle: -15,
      radius: 150,
      ink: DEFAULT_INK,
      paper: DEFAULT_PAPER,
      offsets: {},
    };
  }
  return {
    text: 'Typography is the craft\nof giving language a body.',
    font: 'Inter',
    weight: 700,
    size: 80,
    tracking: 0,
    leading: 1.15,
    align: 'left',
    casing: 'none',
    guides: false,
    script: 'en',
    direction: 'straight',
    angle: -15,
    radius: 150,
    ink: DEFAULT_INK,
    paper: DEFAULT_PAPER,
    offsets: {},
  };
}

function withDefaults(design, fallbackScript) {
  const base = defaultDesignFor(design?.script ?? fallbackScript);
  return {
    ...base,
    ...design,
    script: design?.script ?? fallbackScript,
    direction: design?.direction ?? base.direction,
    angle: design?.angle ?? base.angle,
    radius: design?.radius ?? base.radius,
    ink: design?.ink ?? base.ink,
    paper: design?.paper ?? base.paper,
    offsets: design?.offsets ? { ...design.offsets } : {},
  };
}

const AESTHETIC_PRESETS = [
  { id: 'ivory', paper: '#f6f5ef', ink: '#151513', en: 'Warm Ivory', ar: 'عاجي دافئ' },
  { id: 'paper', paper: '#ffffff', ink: '#111111', en: 'Pure Paper', ar: 'ورق ناصع' },
  { id: 'sand', paper: '#f3ead8', ink: '#2b1e16', en: 'Desert Sand', ar: 'رمل الصحراء' },
  { id: 'indigo', paper: '#181c28', ink: '#f4f1e8', en: 'Night Indigo', ar: 'ليلي نيلي' },
  { id: 'terracotta', paper: '#fbf4ef', ink: '#3a1d14', en: 'Terracotta', ar: 'طيني دافئ' },
  { id: 'sage', paper: '#eef2ec', ink: '#1a241c', en: 'Sage Leaf', ar: 'ورق مريمي' },
];

const DIRECTION_LABELS = {
  en: {
    straight: 'Straight',
    angled: 'Angled',
    cascade: 'Cascade',
    vertical: 'Vertical',
    radial: 'Radial',
    mirror: 'Mirror',
    'side-stack': 'Side-stack',
    free: 'Free',
  },
  ar: {
    straight: 'مستقيم · Straight',
    angled: 'مائل · Angled',
    cascade: 'متدرّج · Cascade',
    vertical: 'عمودي · Vertical',
    radial: 'شعاعي · Radial',
    mirror: 'مرآة · Mirror',
    'side-stack': 'تراصّ جانبي · Side-stack',
    free: 'حرّ · Free',
  },
};

const COPY = {
  en: {
    kicker: 'Practice / 01',
    title: <>The type studio<span>.</span></>,
    saveBtn: 'Save to my board',
    sheetAria: 'Live typography sheet',
    canvasAria: 'Rendered typography specimen',
    missingTitle: 'Local font unavailable',
    missingBody: 'Reselect the font file to restore this board’s appearance.',
    missingBtn: 'Reselect font',
    clipped: 'Clipped to sheet · reduce size or text',
    specimenLabel: 'SPECIMEN / 800 × 500',
    fallbackSuffix: ' · Fallback preview',
    tabsAria: 'Edit specimen',
    mobileTabsAria: 'Studio controls',
    tabType: 'Settings',
    tabTypeMobile: 'Type',
    tabDirection: 'Direction',
    tabAesthetic: 'Aesthetic',
    tabGlyphs: 'Glyphs',
    yourText: 'Your text',
    family: 'Family',
    chooseFont: 'Choose a font',
    localTag: ' · local',
    weight: 'Weight',
    size: 'Size',
    tracking: 'Tracking',
    leading: 'Leading',
    alignment: 'Alignment',
    alignLeft: 'Left',
    alignCenter: 'Center',
    alignRight: 'Right',
    casing: 'Case',
    caseNone: 'As typed',
    caseUpper: 'Uppercase',
    caseLower: 'Lowercase',
    guides: 'Show baseline & x-height guides',
    uploadTitle: 'Use a local font',
    uploadHint: 'TTF, OTF, or WOFF2 · stays on this device',
    uploadBtn: 'Choose file',
    directionHeading: 'Layout direction',
    directionHint: 'Choose how lines and characters travel across the 800 × 500 sheet.',
    angleLabel: 'Angle',
    radiusLabel: 'Radius',
    freeUnitsLabel: 'Select unit',
    freeHint: 'Drag on the sheet, use arrow keys on the canvas, or adjust X, Y, and rotation below.',
    freeX: 'X offset (px)',
    freeY: 'Y offset (px)',
    freeRot: 'Rotation (°)',
    resetUnit: 'Reset unit',
    resetAllUnits: 'Reset all',
    aestheticHeading: 'Sheet aesthetic',
    aestheticHint: 'Adjust paper and ink colors or pick a coordinated preset.',
    paperLabel: 'Paper',
    inkLabel: 'Ink',
    presetsLabel: 'Coordinated presets',
    resetAesthetic: 'Reset colors',
    glyphKicker: 'Character / Unicode',
    glyphHint: 'Select text in the editor, then choose a character to replace it.',
    exportLabel: 'Export sheet / 2×',
    sideKicker: 'Make a small change',
    sideBody: 'Adjust one variable at a time. Compare the rhythm before and after.',
    sideMark: 'Aa',
    sideCredit: 'Open fonts from Google Fonts and bundled OFL Arabic faces; font licenses linked in the app credits.',
    rtlNote: '',
    disabledArabicHint: '',
    overflowLive: 'Preview clipped at the sheet edge. Exports need to fit.',
    boardReopened: 'Board reopened.',
    boardMissing: 'Saved board not found on this side; loaded defaults.',
    boardSaved: 'Saved to your board.',
    saveError: 'Could not save this board.',
    renderError: 'Could not render this font.',
    limitError: 'Select text to replace or delete characters before inserting more. The limit is 10,000.',
    exportBusy: (fmt) => `Preparing ${fmt}…`,
    exportDone: (fmt) => `${fmt} downloaded.`,
    exportFail: 'Export failed.',
    uploadBusy: 'Loading local font…',
    uploadDone: (name) => `${name} loaded on this device.`,
    uploadFail: 'Font could not be loaded.',
  },
  ar: {
    kicker: 'الجانب العربي · التمرين / 01',
    title: <>استوديو الحروف<span>.</span></>,
    saveBtn: 'حفظ في لوحتي',
    sheetAria: 'لوحة الطباعة الحيّة',
    canvasAria: 'نموذج الطباعة المرسوم',
    missingTitle: 'الخطّ المحلّي غير متاح',
    missingBody: 'أعد اختيار ملفّ الخطّ لاستعادة مظهر هذه اللوحة.',
    missingBtn: 'إعادة اختيار الخطّ',
    clipped: 'النصّ يتجاوز حدود اللوحة · صغّر الحجم أو النصّ',
    specimenLabel: 'لوحة العرض / 800 × 500',
    fallbackSuffix: ' · معاينة بديلة',
    tabsAria: 'تحرير النموذج',
    mobileTabsAria: 'أدوات الاستوديو',
    tabType: 'الخصائص',
    tabTypeMobile: 'الخطّ',
    tabDirection: 'الاتّجاه',
    tabAesthetic: 'المظهر',
    tabGlyphs: 'الحروف',
    yourText: 'النصّ العربي',
    family: 'نوع الخطّ',
    chooseFont: 'اختر خطًّا',
    localTag: ' · محلّي',
    weight: 'السُّمك',
    size: 'الحجم',
    tracking: 'التباعد',
    leading: 'تباعد الأسطر',
    alignment: 'المحاذاة',
    alignLeft: 'يسار',
    alignCenter: 'وسط',
    alignRight: 'يمين',
    casing: 'حالة الأحرف',
    caseNone: 'كما كُتب',
    caseUpper: 'أحرف كبيرة',
    caseLower: 'أحرف صغيرة',
    guides: 'إظهار خطوط الأساس والارتفاع',
    uploadTitle: 'استخدام خطّ محلّي',
    uploadHint: 'TTF أو OTF أو WOFF2 · يبقى على هذا الجهاز فقط',
    uploadBtn: 'اختيار ملفّ',
    directionHeading: 'اتّجاه التكوين · Direction',
    directionHint: 'اختر مسار الأسطر أو الحروف داخل لوحة 800 × 500.',
    angleLabel: 'الزاوية · Angle',
    radiusLabel: 'نصف القطر · Radius',
    freeUnitsLabel: 'اختر وحدة للتحريك',
    freeHint: 'اسحب على اللوحة، أو استخدم الأسهم، أو عدّل الإحداثيات والدوران أدناه.',
    freeX: 'إزاحة X (بكسل)',
    freeY: 'إزاحة Y (بكسل)',
    freeRot: 'الدوران (°)',
    resetUnit: 'إرجاع الوحدة',
    resetAllUnits: 'إرجاع الكل',
    aestheticHeading: 'ألوان اللوحة · Aesthetic',
    aestheticHint: 'عدّل لون الورق والحبر أو اختر نسقًا جاهزًا.',
    paperLabel: 'الورق · Paper',
    inkLabel: 'الحبر · Ink',
    presetsLabel: 'أنساق متناسقة',
    resetAesthetic: 'إرجاع الألوان',
    glyphKicker: 'الحرف / Unicode',
    glyphHint: 'حدّد موضعًا في النصّ ثم اختر حرفًا أو حركة لإدراجها.',
    exportLabel: 'تصدير اللوحة / 2×',
    sideKicker: 'جرّب تغييرًا واحدًا',
    sideBody: 'عدّل متغيّرًا واحدًا في كلّ مرّة وراقب إيقاع الكلمات والتشكيل.',
    sideMark: 'أب',
    sideCredit: 'خطوط «أميري» و«نوتو نسخ عربي» مرخّصة بترخيص OFL ومضمّنة محليًّا.',
    rtlNote: 'اتّجاه RTL مفعّل · تتّصل الحروف العربية وتندمج «لا» وتبقى الحركات في مواضعها.',
    disabledArabicHint: 'غير مفعّل في العربية للحفاظ على اتّصال الحروف.',
    overflowLive: 'المعاينة مقصوصة عند حافة اللوحة؛ يجب أن يتّسع النصّ للتصدير.',
    boardReopened: 'تمّ فتح اللوحة المحفوظة.',
    boardMissing: 'لم يُعثر على اللوحة في هذا الجانب؛ تمّ تحميل الإعداد الافتراضي.',
    boardSaved: 'تمّ حفظ اللوحة في أرشيفك.',
    saveError: 'تعذّر حفظ اللوحة.',
    renderError: 'تعذّر رسم هذا الخطّ.',
    limitError: 'حدّد نصًّا للاستبدال أو احذف بعض الأحرف؛ الحدّ الأقصى 10,000 حرف.',
    exportBusy: (fmt) => `جارٍ تجهيز ملفّ ${fmt}…`,
    exportDone: (fmt) => `تمّ تنزيل ملفّ ${fmt}.`,
    exportFail: 'تعذّر تصدير اللوحة.',
    uploadBusy: 'جارٍ تحميل الخطّ المحلّي…',
    uploadDone: (name) => `تمّ تحميل «${name}» على هذا الجهاز.`,
    uploadFail: 'تعذّر تحميل ملفّ الخطّ.',
  },
};

function localizeError(error, isArabic, fallback) {
  const raw = error instanceof Error ? error.message : String(error || '');
  if (!isArabic) return raw || fallback;
  if (/overflow/i.test(raw)) return 'النصّ يتجاوز حدود لوحة 800 × 500 ولا يمكن تصديره.';
  if (/unknown font|failed to fetch|could not/i.test(raw)) return 'تعذّر تحميل ملفّ الخطّ المطلوب.';
  if (/storage/i.test(raw)) return 'التخزين المحلّي غير متاح؛ لم يُحفظ التقدّم.';
  return fallback;
}

export default function Studio({ script = 'en', boardId }) {
  const isArabic = script === 'ar';
  const copy = COPY[isArabic ? 'ar' : 'en'];
  const progress = useProgress();
  const savedBoard = boardId ? progress.boards.find((board) => board.id === boardId) : null;

  const [design, setDesign] = useState(() =>
    savedBoard ? withDefaults(savedBoard.design, script) : defaultDesignFor(script)
  );
  const [tab, setTab] = useState('type');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [overflow, setOverflow] = useState(false);
  const [activeGlyph, setActiveGlyph] = useState(() => (isArabic ? 'ا' : 'A'));
  const [selectedUnit, setSelectedUnit] = useState(0);
  const [, setFontTick] = useState(0);

  const canvasRef = useRef(null);
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const dragRef = useRef(null);
  const prevScriptRef = useRef(script);
  const rangeRef = useRef({ start: design.text.length, end: design.text.length });

  const sideFonts = fontsFor(script);
  const font = useMemo(
    () => sideFonts.find((entry) => entry.id === design.font) ?? fonts.find((entry) => entry.id === design.font),
    [sideFonts, design.font]
  );
  const family = useFontFamily(design.font, design.weight);
  const weights = font?.weights ?? [400];
  const missingLocal = design.font.startsWith('local-') && !font;
  const activeGlyphs = useMemo(() => glyphsFor(script), [script]);
  const units = useMemo(() => freeUnits(design), [design]);
  const safeUnitIndex = units.length > 0 ? Math.min(selectedUnit, units.length - 1) : 0;
  const currentOffset = design.offsets?.[String(safeUnitIndex)] ?? { x: 0, y: 0, rotation: 0 };

  useEffect(() => {
    const scriptChanged = prevScriptRef.current !== script;
    prevScriptRef.current = script;

    if (boardId) {
      if (savedBoard) {
        const loaded = withDefaults(savedBoard.design, script);
        setDesign(loaded);
        setSelectedUnit(0);
        rangeRef.current = { start: loaded.text.length, end: loaded.text.length };
        const loadedMissing = loaded.font.startsWith('local-') && !fonts.some((entry) => entry.id === loaded.font);
        setNotice(loadedMissing ? copy.missingBody : copy.boardReopened);
      } else {
        const fallback = defaultDesignFor(script);
        setDesign(fallback);
        setSelectedUnit(0);
        rangeRef.current = { start: fallback.text.length, end: fallback.text.length };
        setNotice(copy.boardMissing);
      }
      return;
    }

    if (scriptChanged) {
      const nextDefault = defaultDesignFor(script);
      setDesign(nextDefault);
      setSelectedUnit(0);
      setOverflow(false);
      setNotice('');
      setActiveGlyph(isArabic ? 'ا' : 'A');
      rangeRef.current = { start: nextDefault.text.length, end: nextDefault.text.length };
    }
  }, [boardId, savedBoard, script, isArabic, copy.boardReopened, copy.boardMissing, copy.missingBody]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || missingLocal) return;
    let live = true;
    paint(canvas, design)
      .then(() => {
        if (live) setOverflow(false);
      })
      .catch((error) => {
        if (!live) return;
        setOverflow(error instanceof RangeError);
        if (!(error instanceof RangeError)) {
          setNotice(localizeError(error, isArabic, copy.renderError));
        }
      });
    return () => {
      live = false;
    };
  }, [design, missingLocal, isArabic, copy.renderError]);

  const update = useCallback((key, value) => {
    setDesign((previous) => ({ ...previous, [key]: value }));
  }, []);

  const updateText = useCallback((nextText) => {
    setDesign((previous) => ({ ...previous, text: nextText, offsets: {} }));
    setSelectedUnit(0);
  }, []);

  const updateUnitOffset = useCallback((index, patch) => {
    setDesign((previous) => {
      const key = String(index);
      const current = previous.offsets?.[key] ?? { x: 0, y: 0, rotation: 0 };
      const nextOffset = {
        x: Math.max(-800, Math.min(800, patch.x ?? current.x)),
        y: Math.max(-800, Math.min(800, patch.y ?? current.y)),
        rotation: Math.max(-360, Math.min(360, patch.rotation ?? current.rotation)),
      };
      return {
        ...previous,
        offsets: { ...(previous.offsets ?? {}), [key]: nextOffset },
      };
    });
  }, []);

  const resetUnitOffset = useCallback((index) => {
    setDesign((previous) => {
      const nextOffsets = { ...(previous.offsets ?? {}) };
      delete nextOffsets[String(index)];
      return { ...previous, offsets: nextOffsets };
    });
  }, []);

  const rememberSelection = () => {
    const input = textareaRef.current;
    if (input) {
      rangeRef.current = { start: input.selectionStart, end: input.selectionEnd };
      const selected = design.text.slice(input.selectionStart, input.selectionEnd);
      if (Array.from(selected).length === 1) setActiveGlyph(selected);
    }
  };

  const insertGlyph = (glyph) => {
    const input = textareaRef.current;
    const start = Math.min(rangeRef.current.start, design.text.length);
    const end = Math.min(rangeRef.current.end, design.text.length);
    const nextText = design.text.slice(0, start) + glyph + design.text.slice(end);
    if (nextText.length > 10000) {
      setNotice(copy.limitError);
      return;
    }
    const caret = start + glyph.length;
    updateText(nextText);
    rangeRef.current = { start: caret, end: caret };
    setActiveGlyph(glyph);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(caret, caret);
    });
  };

  const gated = (key, action) => {
    if (!checkEntitlement(key)) {
      requestUpgrade();
      return;
    }
    action();
  };

  const exportAs = (format) =>
    gated('studio.export', async () => {
      const fmt = format.toUpperCase();
      setBusy(copy.exportBusy(fmt));
      setNotice('');
      try {
        await download(design, format);
        setNotice(copy.exportDone(fmt));
      } catch (error) {
        setNotice(localizeError(error, isArabic, copy.exportFail));
      } finally {
        setBusy('');
      }
    });

  const chooseFont = async (file) => {
    if (!file) return;
    gated('studio.uploadFont', async () => {
      setBusy(copy.uploadBusy);
      setNotice('');
      try {
        const id = await uploadFont(file, script);
        setFontTick((n) => n + 1);
        setDesign((previous) => ({ ...previous, font: id, weight: 400 }));
        setNotice(copy.uploadDone(file.name));
      } catch (error) {
        setNotice(localizeError(error, isArabic, copy.uploadFail));
      } finally {
        setBusy('');
        if (fileRef.current) fileRef.current.value = '';
      }
    });
  };

  const save = () => {
    try {
      saveBoard({ ...design, script });
      setNotice(copy.boardSaved);
    } catch (error) {
      setNotice(localizeError(error, isArabic, copy.saveError));
    }
  };

  const handleCanvasPointerDown = (event) => {
    if (design.direction !== 'free' || units.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: currentOffset.x,
      originY: currentOffset.y,
      unitIndex: safeUnitIndex,
    };
  };

  const handleCanvasPointerMove = (event) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas || drag.pointerId !== event.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = Math.round(((event.clientX - drag.startX) / rect.width) * 800);
    const dy = Math.round(((event.clientY - drag.startY) / rect.height) * 500);
    updateUnitOffset(drag.unitIndex, { x: drag.originX + dx, y: drag.originY + dy });
  };

  const handleCanvasPointerUp = (event) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      canvasRef.current?.releasePointerCapture?.(event.pointerId);
      dragRef.current = null;
    }
  };

  const handleFreeKeyDown = (event) => {
    if (design.direction !== 'free' || units.length === 0) return;
    const step = event.shiftKey ? 10 : 2;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      updateUnitOffset(safeUnitIndex, { x: currentOffset.x - step });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      updateUnitOffset(safeUnitIndex, { x: currentOffset.x + step });
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateUnitOffset(safeUnitIndex, { y: currentOffset.y - step });
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateUnitOffset(safeUnitIndex, { y: currentOffset.y + step });
    } else if (event.key === '[') {
      event.preventDefault();
      updateUnitOffset(safeUnitIndex, { rotation: currentOffset.rotation - 5 });
    } else if (event.key === ']') {
      event.preventDefault();
      updateUnitOffset(safeUnitIndex, { rotation: currentOffset.rotation + 5 });
    }
  };

  const directionLabels = DIRECTION_LABELS[isArabic ? 'ar' : 'en'];

  return (
    <section
      id="studio"
      className={isArabic ? 'studio-ar' : undefined}
      lang={isArabic ? 'ar' : 'en'}
      dir={isArabic ? 'rtl' : 'ltr'}
      aria-labelledby="studio-title"
    >
      <header className="studio-heading">
        <div>
          <p className="kicker">{copy.kicker}</p>
          <h1 id="studio-title">{copy.title}</h1>
        </div>
        <button type="button" className="btn studio-save" onClick={save}>
          {copy.saveBtn} <span aria-hidden="true">↗</span>
        </button>
      </header>

      <div className="studio-layout">
        <div className="studio-workspace">
          <div className="studio-sheet-wrap">
            <div className="studio-sheet" aria-label={copy.sheetAria}>
              <canvas
                ref={canvasRef}
                className={`studio-canvas${design.direction === 'free' ? ' is-free' : ''}`}
                aria-label={copy.canvasAria}
                tabIndex={design.direction === 'free' ? 0 : undefined}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                onKeyDown={handleFreeKeyDown}
              />
              {missingLocal && (
                <div className="studio-missing-font">
                  <b>{copy.missingTitle}</b>
                  <span>{copy.missingBody}</span>
                  <button type="button" onClick={() => fileRef.current?.click()}>
                    {copy.missingBtn}
                  </button>
                </div>
              )}
              {overflow && <span className="studio-clipped">{copy.clipped}</span>}
            </div>
            <div className="studio-sheet-caption">
              <span>{copy.specimenLabel}</span>
              <span>
                {design.font} · {design.weight}
                {family === 'Arial' && !missingLocal ? copy.fallbackSuffix : ''}
              </span>
            </div>
          </div>

          <div className="studio-mobile-tabs" role="tablist" aria-label={copy.mobileTabsAria}>
            <button type="button" role="tab" aria-selected={tab === 'type'} onClick={() => setTab('type')}>
              {copy.tabTypeMobile}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'direction'} onClick={() => setTab('direction')}>
              {copy.tabDirection}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'aesthetic'} onClick={() => setTab('aesthetic')}>
              {copy.tabAesthetic}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'glyphs'} onClick={() => setTab('glyphs')}>
              {copy.tabGlyphs}
            </button>
          </div>

          <div className="studio-editor">
            <label htmlFor="studio-text" className="studio-label">
              <span>{copy.yourText}</span>
              <span>{design.text.length.toLocaleString()} / 10,000</span>
            </label>
            <textarea
              id="studio-text"
              ref={textareaRef}
              dir={isArabic ? 'rtl' : 'ltr'}
              lang={isArabic ? 'ar' : 'en'}
              value={design.text}
              maxLength={10000}
              onChange={(event) => {
                updateText(event.target.value);
                rangeRef.current = {
                  start: event.target.selectionStart,
                  end: event.target.selectionEnd,
                };
              }}
              onSelect={rememberSelection}
              onKeyUp={rememberSelection}
              onMouseUp={rememberSelection}
              spellCheck="false"
            />

            {isArabic && (
              <p className="studio-rtl-note" role="note">
                {copy.rtlNote}
              </p>
            )}

            <div className="studio-control-tabs" role="tablist" aria-label={copy.tabsAria}>
              <button type="button" role="tab" aria-selected={tab === 'type'} onClick={() => setTab('type')}>
                {copy.tabType}
              </button>
              <button type="button" role="tab" aria-selected={tab === 'direction'} onClick={() => setTab('direction')}>
                {copy.tabDirection}
              </button>
              <button type="button" role="tab" aria-selected={tab === 'aesthetic'} onClick={() => setTab('aesthetic')}>
                {copy.tabAesthetic}
              </button>
              <button type="button" role="tab" aria-selected={tab === 'glyphs'} onClick={() => setTab('glyphs')}>
                {copy.tabGlyphs}
              </button>
            </div>

            <div hidden={tab !== 'type'} className="studio-settings" role="tabpanel">
              <label className="studio-field studio-family">
                <span>{copy.family}</span>
                <select
                  value={font ? design.font : ''}
                  onChange={(event) => {
                    const selected = sideFonts.find((entry) => entry.id === event.target.value);
                    if (selected) {
                      setDesign((previous) => ({
                        ...previous,
                        font: selected.id,
                        weight: selected.weights.includes(previous.weight)
                          ? previous.weight
                          : selected.weights[0],
                      }));
                    }
                  }}
                >
                  <option value="" disabled>
                    {copy.chooseFont}
                  </option>
                  {sideFonts.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                      {entry.id.startsWith('local-') ? copy.localTag : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="studio-field">
                <span>{copy.weight}</span>
                <select
                  value={weights.includes(design.weight) ? design.weight : weights[0]}
                  onChange={(event) => update('weight', Number(event.target.value))}
                >
                  {weights.map((weight) => (
                    <option key={weight} value={weight}>
                      {weight}
                    </option>
                  ))}
                </select>
              </label>

              <label className="studio-field">
                <span>
                  {copy.size} <b>{design.size}px</b>
                </span>
                <input
                  type="range"
                  min="12"
                  max="180"
                  step="1"
                  value={design.size}
                  onChange={(event) => update('size', Number(event.target.value))}
                />
              </label>

              <label className={`studio-field${isArabic ? ' is-disabled' : ''}`}>
                <span>
                  {copy.tracking} <b>{isArabic ? '0px' : `${design.tracking}px`}</b>
                </span>
                <input
                  type="range"
                  min="-4"
                  max="24"
                  step="0.5"
                  value={isArabic ? 0 : design.tracking}
                  disabled={isArabic}
                  onChange={(event) => update('tracking', Number(event.target.value))}
                />
              </label>

              <label className="studio-field">
                <span>
                  {copy.leading} <b>{design.leading.toFixed(2)}</b>
                </span>
                <input
                  type="range"
                  min="0.8"
                  max="2"
                  step="0.05"
                  value={design.leading}
                  onChange={(event) => update('leading', Number(event.target.value))}
                />
              </label>

              <label className="studio-field">
                <span>{copy.alignment}</span>
                <select value={design.align} onChange={(event) => update('align', event.target.value)}>
                  <option value="left">{copy.alignLeft}</option>
                  <option value="center">{copy.alignCenter}</option>
                  <option value="right">{copy.alignRight}</option>
                </select>
              </label>

              <label className={`studio-field${isArabic ? ' is-disabled' : ''}`}>
                <span>{copy.casing}</span>
                <select
                  value={isArabic ? 'none' : design.casing}
                  disabled={isArabic}
                  onChange={(event) => update('casing', event.target.value)}
                >
                  <option value="none">{copy.caseNone}</option>
                  <option value="uppercase">{copy.caseUpper}</option>
                  <option value="lowercase">{copy.caseLower}</option>
                </select>
              </label>

              {isArabic && <p className="studio-field-note">{copy.disabledArabicHint}</p>}

              <label className="studio-toggle">
                <input
                  type="checkbox"
                  checked={design.guides}
                  onChange={(event) => update('guides', event.target.checked)}
                />
                <span>{copy.guides}</span>
              </label>

              <div className="studio-upload">
                <div>
                  <b>{copy.uploadTitle}</b>
                  <small>{copy.uploadHint}</small>
                </div>
                <button
                  type="button"
                  className="studio-quiet-button"
                  onClick={() => gated('studio.uploadFont', () => fileRef.current?.click())}
                >
                  {copy.uploadBtn}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".ttf,.otf,.woff2,font/ttf,font/otf,font/woff2"
                  hidden
                  onChange={(event) => chooseFont(event.target.files?.[0])}
                />
              </div>
            </div>

            <div id="direction" hidden={tab !== 'direction'} className="studio-panel" role="tabpanel">
              <div className="studio-panel-head">
                <h2>{copy.directionHeading}</h2>
                <p>{copy.directionHint}</p>
              </div>
              <div className="studio-direction-grid" role="radiogroup" aria-label={copy.directionHeading}>
                {DIRECTIONS.map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    role="radio"
                    aria-checked={design.direction === dir}
                    className={`studio-dir-btn${design.direction === dir ? ' is-active' : ''}`}
                    onClick={() => update('direction', dir)}
                  >
                    {directionLabels[dir]}
                  </button>
                ))}
              </div>

              {design.direction === 'angled' && (
                <div className="studio-subpanel">
                  <label className="studio-field">
                    <span>
                      {copy.angleLabel} <b>{design.angle}°</b>
                    </span>
                    <input
                      type="range"
                      min="-45"
                      max="45"
                      step="1"
                      value={design.angle}
                      onChange={(event) => update('angle', Number(event.target.value))}
                    />
                  </label>
                </div>
              )}

              {design.direction === 'radial' && (
                <div className="studio-subpanel">
                  <label className="studio-field">
                    <span>
                      {copy.radiusLabel} <b>{design.radius}px</b>
                    </span>
                    <input
                      type="range"
                      min="60"
                      max="320"
                      step="5"
                      value={design.radius}
                      onChange={(event) => update('radius', Number(event.target.value))}
                    />
                  </label>
                </div>
              )}

              {design.direction === 'free' && (
                <div className="studio-subpanel studio-free-panel">
                  <p className="studio-free-hint">{copy.freeHint}</p>
                  <div className="studio-field">
                    <span>{copy.freeUnitsLabel}</span>
                    <div className="studio-unit-list" style={{ fontFamily: family }}>
                      {units.map((unit, index) => (
                        <button
                          key={`${index}-${unit}`}
                          type="button"
                          className={`studio-unit-btn${safeUnitIndex === index ? ' is-active' : ''}`}
                          aria-pressed={safeUnitIndex === index}
                          onClick={() => setSelectedUnit(index)}
                          onKeyDown={handleFreeKeyDown}
                        >
                          {unit === ' ' ? '␠' : unit}
                        </button>
                      ))}
                    </div>
                  </div>

                  {units.length > 0 && (
                    <div className="studio-free-controls">
                      <label className="studio-field">
                        <span>
                          {copy.freeX} <b>{currentOffset.x}</b>
                        </span>
                        <input
                          type="number"
                          min="-800"
                          max="800"
                          step="1"
                          value={currentOffset.x}
                          onChange={(event) =>
                            updateUnitOffset(safeUnitIndex, { x: Number(event.target.value) || 0 })
                          }
                        />
                      </label>
                      <label className="studio-field">
                        <span>
                          {copy.freeY} <b>{currentOffset.y}</b>
                        </span>
                        <input
                          type="number"
                          min="-800"
                          max="800"
                          step="1"
                          value={currentOffset.y}
                          onChange={(event) =>
                            updateUnitOffset(safeUnitIndex, { y: Number(event.target.value) || 0 })
                          }
                        />
                      </label>
                      <label className="studio-field">
                        <span>
                          {copy.freeRot} <b>{currentOffset.rotation}°</b>
                        </span>
                        <input
                          type="number"
                          min="-360"
                          max="360"
                          step="1"
                          value={currentOffset.rotation}
                          onChange={(event) =>
                            updateUnitOffset(safeUnitIndex, { rotation: Number(event.target.value) || 0 })
                          }
                        />
                      </label>
                      <div className="studio-free-actions">
                        <button
                          type="button"
                          className="studio-quiet-button"
                          onClick={() => resetUnitOffset(safeUnitIndex)}
                        >
                          {copy.resetUnit}
                        </button>
                        <button
                          type="button"
                          className="studio-quiet-button"
                          onClick={() => update('offsets', {})}
                        >
                          {copy.resetAllUnits}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div id="aesthetic" hidden={tab !== 'aesthetic'} className="studio-panel" role="tabpanel">
              <div className="studio-panel-head">
                <h2>{copy.aestheticHeading}</h2>
                <p>{copy.aestheticHint}</p>
              </div>
              <div className="studio-color-row">
                <label className="studio-color-field">
                  <span>{copy.paperLabel}</span>
                  <div className="studio-color-input">
                    <input
                      type="color"
                      value={design.paper}
                      onChange={(event) => update('paper', event.target.value)}
                    />
                    <code>{design.paper}</code>
                  </div>
                </label>
                <label className="studio-color-field">
                  <span>{copy.inkLabel}</span>
                  <div className="studio-color-input">
                    <input
                      type="color"
                      value={design.ink}
                      onChange={(event) => update('ink', event.target.value)}
                    />
                    <code>{design.ink}</code>
                  </div>
                </label>
              </div>
              <div className="studio-presets">
                <span className="studio-presets-label">{copy.presetsLabel}</span>
                <div className="studio-preset-grid">
                  {AESTHETIC_PRESETS.map((preset) => {
                    const active =
                      design.paper.toLowerCase() === preset.paper &&
                      design.ink.toLowerCase() === preset.ink;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className={`studio-preset-btn${active ? ' is-active' : ''}`}
                        aria-pressed={active}
                        onClick={() =>
                          setDesign((previous) => ({
                            ...previous,
                            paper: preset.paper,
                            ink: preset.ink,
                          }))
                        }
                      >
                        <span className="studio-swatch" style={{ background: preset.paper, color: preset.ink }}>
                          {isArabic ? 'أ' : 'Aa'}
                        </span>
                        <span>{isArabic ? preset.ar : preset.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="studio-aesthetic-actions">
                <button
                  type="button"
                  className="studio-quiet-button"
                  onClick={() =>
                    setDesign((previous) => ({
                      ...previous,
                      paper: DEFAULT_PAPER,
                      ink: DEFAULT_INK,
                    }))
                  }
                >
                  {copy.resetAesthetic}
                </button>
              </div>
            </div>

            {tab === 'glyphs' && (
              <div className="studio-glyph-panel" role="tabpanel">
                <div className="studio-glyph-heading">
                  <div>
                    <p className="kicker">{copy.glyphKicker}</p>
                    <h2>{glyphName(activeGlyph, script)}</h2>
                  </div>
                  <code>
                    <bdi dir="ltr">{unicodeLabel(activeGlyph)}</bdi>
                  </code>
                </div>
                <div
                  className="studio-glyph-grid"
                  style={{ fontFamily: family, fontWeight: design.weight }}
                >
                  {activeGlyphs.map((glyph) => (
                    <button
                      type="button"
                      key={glyph}
                      aria-label={`Insert ${glyphName(glyph, script)}, ${unicodeLabel(glyph)}`}
                      onMouseEnter={() => setActiveGlyph(glyph)}
                      onFocus={() => setActiveGlyph(glyph)}
                      onClick={() => insertGlyph(glyph)}
                    >
                      {glyph === ' ' ? '␠' : glyph}
                    </button>
                  ))}
                </div>
                <p className="studio-glyph-hint">{copy.glyphHint}</p>
              </div>
            )}

            <div className="studio-export">
              <span className="studio-export-label">{copy.exportLabel}</span>
              <button type="button" onClick={() => exportAs('svg')}>
                SVG <span aria-hidden="true">↗</span>
              </button>
              <button type="button" onClick={() => exportAs('png')}>
                PNG <span aria-hidden="true">↗</span>
              </button>
            </div>
            <div className="studio-feedback" aria-live="polite">
              {busy || notice || (overflow ? copy.overflowLive : '')}
            </div>
          </div>
        </div>

        <aside className="studio-side-note">
          <p className="kicker">{copy.sideKicker}</p>
          <p>{copy.sideBody}</p>
          <div className="studio-side-mark" aria-hidden="true">
            {copy.sideMark}
            <span>↗</span>
          </div>
          <p className="studio-font-credit">{copy.sideCredit}</p>
        </aside>
      </div>
    </section>
  );
}
