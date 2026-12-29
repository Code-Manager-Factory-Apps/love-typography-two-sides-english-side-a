import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkEntitlement, requestUpgrade } from '../../shared/entitlements.ts';
import { loadFont } from '../../shared/fonts.ts';
import { DIRECTIONS, LEVELS } from '../../shared/storage.ts';
import { arabicSpecimens } from './arabic.ts';
import { ARABIC_READING_RAIL, CONCEPTS, READING_RAIL, SPECIMENS } from './data.ts';
import './gallery.css';

const EN_FALLBACK_STACK = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const AR_FALLBACK_STACK = '"Amiri", "Noto Naskh Arabic", serif';

const ORIGINAL_AR_IDS = new Set([
  'ar-contemporary-amiri',
  'ar-contemporary-noto',
  'ar-direction-radial',
  'ar-direction-mirror',
  'ar-direction-vertical',
]);

const COPY = {
  en: {
    kicker: 'RESEARCH / CURATED SPECIMEN WALL',
    titleLine1: 'Type in use,',
    titleLine2: 'closely read.',
    deck: 'Seventeen live specimens set in open-licensed faces. Filter by level, concept, or direction to study what each typographic decision does.',
    filterAria: 'Filter specimens',
    levelLabel: 'Level',
    conceptLabel: 'Concept',
    directionLabel: 'Direction',
    all: 'All',
    showing: (shown, total) => (
      <>
        Showing <strong>{shown}</strong> of {total} specimens
      </>
    ),
    retryOffline: (n) => `Retry offline faces (${n})`,
    clearFilters: 'Clear filters',
    emptyKicker: 'NO MATCHING SPECIMENS',
    emptyTitle: 'No prints match these filters.',
    emptyBody: (filtersText) =>
      `No specimen combines ${filtersText}. Clear the filters to return to the full wall.`,
    wallAria: 'Specimen prints',
    faceUnavailable: 'Specimen face unavailable offline — showing fallback.',
    retryFace: 'Retry face',
    inspect: 'Inspect',
    closeDetail: 'Close',
    detailAria: 'Specimen detail',
    fontLabel: 'Typeface',
    creditLabel: 'Credit',
    directionMeta: 'Direction',
    upgradeKicker: 'FULL SPECIMEN ARCHIVE',
    upgradeBody: (total) => `Unlock all ${total} live specimens and comparative studies.`,
    upgradeBtn: 'Unlock full wall',
    railKicker: 'FURTHER READING / VERIFIED ARCHIVES',
    railTitle: 'External specimen references',
  },
  ar: {
    kicker: 'الجانب العربي · معرض الخطوط والاتّجاهات',
    titleLine1: 'الخطّ العربي،',
    titleLine2: 'قراءةٌ بصريّةٌ حيّة.',
    deck: 'عشر دراسات حيّة بخطّي «أميري» و«نوتو نسخ عربي»، تفصل بين المراجع التاريخية الموثّقة والدراسات الطباعية الأصلية وفق اتّجاه النصّ.',
    filterAria: 'تصفية الدراسات',
    levelLabel: 'المستوى',
    conceptLabel: 'المفهوم',
    directionLabel: 'الاتّجاه · Direction',
    all: 'الكل',
    showing: (shown, total) => (
      <>
        عرض <strong>{shown}</strong> من أصل {total} دراسة
      </>
    ),
    retryOffline: (n) => `إعادة تحميل الخطوط (${n})`,
    clearFilters: 'مسح عوامل التصفية',
    emptyKicker: 'لا توجد نتائج مطابقة',
    emptyTitle: 'لا توجد دراسات تطابق هذه التصفية.',
    emptyBody: (filtersText) =>
      `لا توجد دراسة تجمع بين ${filtersText}. امسح عوامل التصفية للعودة إلى المعرض الكامل.`,
    wallAria: 'لوحات العرض العربي',
    faceUnavailable: 'تعذّر تحميل الخطّ رقميًّا — يُعرض خطّ بديل.',
    retryFace: 'إعادة المحاولة',
    inspect: 'معاينة التفاصيل',
    closeDetail: 'إغلاق',
    detailAria: 'تفاصيل الدراسة',
    fontLabel: 'الخطّ الرقمي',
    creditLabel: 'المصدر المرجعي',
    directionMeta: 'الاتّجاه',
    upgradeKicker: 'الأرشيف الكامل',
    upgradeBody: (total) => `افتح جميع الدراسات الحيّة (${total}).`,
    upgradeBtn: 'فتح المعرض الكامل',
    railKicker: 'مراجع موثّقة · قراءات إضافية',
    railTitle: 'مصادر وأرشيفات الخطّ العربي',
  },
};

const LEVEL_LABELS = {
  en: { Beginner: 'Beginner', Intermediate: 'Intermediate', Expert: 'Expert' },
  ar: { Beginner: 'مبتدئ', Intermediate: 'متوسّط', Expert: 'متقدّم' },
};

const CONCEPT_LABELS = {
  en: {
    hierarchy: 'Hierarchy',
    kerning: 'Kerning',
    grid: 'Grid',
    contrast: 'Contrast',
    pairing: 'Pairing',
    'micro-typography': 'Micro-typography',
  },
  ar: {
    hierarchy: 'التسلسل البصري',
    kerning: 'تقارب الحروف',
    grid: 'الشبكة',
    contrast: 'التباين',
    pairing: 'الاقتران',
    'micro-typography': 'التفاصيل الدقيقة',
  },
};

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
    straight: 'مستقيم (Straight)',
    angled: 'مائل (Angled)',
    cascade: 'متدرّج (Cascade)',
    vertical: 'عمودي (Vertical)',
    radial: 'دائري (Radial)',
    mirror: 'مرآتي (Mirror)',
    'side-stack': 'جانبي (Side-stack)',
    free: 'حرّ (Free)',
  },
};

function faceKey(fontId, weight) {
  return `${fontId}::${weight}`;
}

function collectFontPairs(enSpecimens, arSpecimens) {
  const map = new Map();
  for (const item of enSpecimens) {
    map.set(faceKey(item.fontId, item.weight), { id: item.fontId, weight: item.weight });
    if (item.secondaryFontId && item.secondaryWeight) {
      map.set(faceKey(item.secondaryFontId, item.secondaryWeight), {
        id: item.secondaryFontId,
        weight: item.secondaryWeight,
      });
    }
  }
  for (const item of arSpecimens) {
    map.set(faceKey(item.fontId, 400), { id: item.fontId, weight: 400 });
  }
  return Array.from(map.entries());
}

const englishPairs = collectFontPairs(SPECIMENS, []);
const arabicPairs = collectFontPairs([], arabicSpecimens);

function renderSpecimenArt(item, primaryFamily, secondaryFamily) {
  const { composition } = item;
  const primaryStyle = { fontFamily: primaryFamily, fontWeight: item.weight };
  const secondaryStyle = secondaryFamily
    ? { fontFamily: secondaryFamily, fontWeight: item.secondaryWeight ?? 400 }
    : undefined;

  switch (composition.kind) {
    case 'kerning-pair':
      return (
        <div className="gallery-art gallery-art-kerning" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <div className="gallery-kerning-word" aria-label={composition.headline}>
            <span>A</span>
            <span className="gallery-kern-tight">V</span>
            <span className="gallery-kern-tight">A</span>
            <span>TAR</span>
          </div>
          <div className="gallery-carets" aria-hidden="true">
            <span />
            <span />
          </div>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'caps-track':
      return (
        <div className="gallery-art gallery-art-caps" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-caps-line">{composition.headline}</p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'columns':
      return (
        <div className="gallery-art gallery-art-columns" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          <div className="gallery-mini-cols" aria-hidden="true">
            <span>01</span>
            <span>02</span>
            <span>03</span>
          </div>
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'baseline':
      return (
        <div className="gallery-art gallery-art-baseline" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'contrast-glyph':
      return (
        <div className="gallery-art gallery-art-contrast" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-giant-glyph">{composition.headline}</p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'tabular':
      return (
        <div className="gallery-art gallery-art-tabular" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <div className="gallery-tabular-stack">
            <span className="gallery-tabular-lead">{composition.headline}</span>
            {composition.subline &&
              composition.subline.split('\n').map((line) => (
                <span key={line} className="gallery-tabular-row">
                  {line}
                </span>
              ))}
          </div>
        </div>
      );

    case 'hanging':
      return (
        <div className="gallery-art gallery-art-hanging" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <blockquote className="gallery-hanging-quote">{composition.headline}</blockquote>
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );

    case 'pairing-editorial':
    case 'pairing-technical':
      return (
        <div className="gallery-art gallery-art-pairing" style={primaryStyle}>
          <span className="gallery-art-kicker" style={secondaryStyle}>
            {composition.kicker}
          </span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          {composition.body && (
            <p className="gallery-art-body" style={secondaryStyle}>
              {composition.body}
            </p>
          )}
        </div>
      );

    case 'angled':
      return (
        <div className="gallery-art gallery-art-angled" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline gallery-angled-line">{composition.headline}</p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'vertical':
      return (
        <div className="gallery-art gallery-art-vertical" style={primaryStyle}>
          <div className="gallery-vertical-col" aria-label={composition.headline}>
            {composition.headline.split('').map((ch, idx) => (
              <span key={`${ch}-${idx}`}>{ch}</span>
            ))}
          </div>
          <div className="gallery-vertical-aside">
            <span className="gallery-art-kicker">{composition.kicker}</span>
            {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
          </div>
        </div>
      );

    case 'radial':
      return (
        <div className="gallery-art gallery-art-radial" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <div className="gallery-radial-seal">
            <span className="gallery-radial-ring-text">{composition.headline}</span>
          </div>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'mirror':
      return (
        <div className="gallery-art gallery-art-mirror" style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          <p className="gallery-specimen-headline gallery-mirror-echo" aria-hidden="true">
            {composition.headline}
          </p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
        </div>
      );

    case 'side-stack':
      return (
        <div className="gallery-art gallery-art-side-stack" style={primaryStyle}>
          <span className="gallery-side-stack-rail">{composition.headline}</span>
          <div className="gallery-side-stack-copy">
            <span className="gallery-art-kicker">{composition.kicker}</span>
            {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
          </div>
        </div>
      );

    default:
      return (
        <div className={`gallery-art gallery-art-${composition.kind}`} style={primaryStyle}>
          <span className="gallery-art-kicker">{composition.kicker}</span>
          <p className="gallery-specimen-headline">{composition.headline}</p>
          {composition.subline && <p className="gallery-art-sub">{composition.subline}</p>}
          {composition.body && <p className="gallery-art-body">{composition.body}</p>}
        </div>
      );
  }
}

function renderArabicSpecimenArt(item, primaryFamily) {
  const style = { fontFamily: primaryFamily, fontWeight: 400 };
  const words = item.sample.trim().split(/\s+/);

  switch (item.direction) {
    case 'angled':
      return (
        <div className="gallery-art gallery-ar-art gallery-ar-angled" dir="rtl" lang="ar" style={style}>
          <p className="gallery-ar-sample gallery-ar-angled-line">{item.sample}</p>
        </div>
      );

    case 'cascade':
      return (
        <div className="gallery-art gallery-ar-art gallery-ar-cascade" dir="rtl" lang="ar" style={style}>
          {words.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              className="gallery-ar-cascade-step"
              style={{ paddingInlineStart: `${idx * 1.15}rem` }}
            >
              {word}
            </span>
          ))}
        </div>
      );

    case 'vertical':
      return (
        <div className="gallery-art gallery-ar-art gallery-ar-vertical" dir="rtl" lang="ar" style={style}>
          <p className="gallery-ar-sample gallery-ar-vertical-run">{item.sample}</p>
        </div>
      );

    case 'radial':
      return (
        <div className="gallery-art gallery-ar-art gallery-ar-radial" dir="rtl" lang="ar" style={style}>
          <div className="gallery-ar-radial-ring">
            {words.map((word, idx) => (
              <span key={`${word}-${idx}`} className={`gallery-ar-radial-word gallery-ar-radial-pos-${idx % 3}`}>
                {word}
              </span>
            ))}
          </div>
        </div>
      );

    case 'mirror':
      return (
        <div className="gallery-art gallery-ar-art gallery-ar-mirror" dir="rtl" lang="ar" style={style}>
          <p className="gallery-ar-sample">{item.sample}</p>
          <span className="gallery-ar-mirror-axis" aria-hidden="true" />
          <p className="gallery-ar-sample gallery-ar-mirror-echo" aria-hidden="true">
            {item.sample}
          </p>
        </div>
      );

    case 'side-stack':
      return (
        <div className="gallery-art gallery-ar-art gallery-ar-side-stack" dir="rtl" lang="ar" style={style}>
          <p className="gallery-ar-sample gallery-ar-side-line">{item.sample}</p>
        </div>
      );

    case 'straight':
    default:
      return (
        <div className="gallery-art gallery-ar-art gallery-ar-straight" dir="rtl" lang="ar" style={style}>
          <p className="gallery-ar-sample">{item.sample}</p>
        </div>
      );
  }
}

export default function Gallery({ script = 'en' }) {
  const isAr = script === 'ar';
  const fontPairs = isAr ? arabicPairs : englishPairs;
  const copy = COPY[isAr ? 'ar' : 'en'];
  const levelLabels = LEVEL_LABELS[isAr ? 'ar' : 'en'];
  const conceptLabels = CONCEPT_LABELS[isAr ? 'ar' : 'en'];
  const directionLabels = DIRECTION_LABELS[isAr ? 'ar' : 'en'];

  const [levelFilter, setLevelFilter] = useState('All');
  const [conceptFilter, setConceptFilter] = useState('All');
  const [directionFilter, setDirectionFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);

  const [faces, setFaces] = useState(() => {
    const initial = {};
    for (const [key] of fontPairs) {
      initial[key] = { status: 'loading' };
    }
    return initial;
  });

  const levelAllRef = useRef(null);
  const mountedRef = useRef(true);
  const triggerRefs = useRef(new Map());
  const lastTriggerRef = useRef(null);
  const closeBtnRef = useRef(null);

  const loadPair = useCallback((key, id, weight) => {
    setFaces((prev) => ({
      ...prev,
      [key]: { status: 'loading' },
    }));

    loadFont(id, weight)
      .then((loaded) => {
        if (!mountedRef.current) return;
        setFaces((prev) => ({
          ...prev,
          [key]: { status: 'ready', family: loaded.family },
        }));
      })
      .catch((err) => {
        if (!mountedRef.current) return;
        setFaces((prev) => ({
          ...prev,
          [key]: {
            status: 'error',
            error: err instanceof Error ? err.message : 'Unable to load specimen face.',
          },
        }));
      });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    for (const [key, pair] of fontPairs) {
      loadPair(key, pair.id, pair.weight);
    }
    return () => {
      mountedRef.current = false;
    };
  }, [loadPair, fontPairs]);

  useEffect(() => {
    setLevelFilter('All');
    setConceptFilter('All');
    setDirectionFilter('All');
    setSelectedId(null);
    lastTriggerRef.current = null;
  }, [script]);

  const hasAllAccess = checkEntitlement('gallery.all');

  const availableItems = useMemo(() => {
    if (isAr) {
      return hasAllAccess ? arabicSpecimens : arabicSpecimens.slice(0, 3);
    }
    return hasAllAccess ? SPECIMENS : SPECIMENS.slice(0, 3);
  }, [isAr, hasAllAccess]);

  const filteredItems = useMemo(() => {
    return availableItems.filter((item) => {
      const levelOk = levelFilter === 'All' || item.level === levelFilter;
      const conceptOk = conceptFilter === 'All' || item.concept === conceptFilter;
      const directionOk = directionFilter === 'All' || item.direction === directionFilter;
      return levelOk && conceptOk && directionOk;
    });
  }, [availableItems, levelFilter, conceptFilter, directionFilter]);

  const selectedItem = useMemo(() => {
    if (!selectedId) return null;
    return availableItems.find((item) => item.id === selectedId) ?? null;
  }, [availableItems, selectedId]);

  const closeDetail = useCallback(() => {
    setSelectedId(null);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (trigger && typeof trigger.focus === 'function') {
      requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  useEffect(() => {
    if (!selectedItem) return;
    if (closeBtnRef.current) {
      closeBtnRef.current.focus();
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDetail();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, closeDetail]);

  const isFiltered =
    levelFilter !== 'All' || conceptFilter !== 'All' || directionFilter !== 'All';

  const activeFilterSummary = useMemo(() => {
    const parts = [];
    if (levelFilter !== 'All') parts.push(levelLabels[levelFilter] ?? levelFilter);
    if (conceptFilter !== 'All') parts.push(conceptLabels[conceptFilter] ?? conceptFilter);
    if (directionFilter !== 'All') parts.push(directionLabels[directionFilter] ?? directionFilter);
    return parts.join(isAr ? ' و ' : ' + ');
  }, [levelFilter, conceptFilter, directionFilter, levelLabels, conceptLabels, directionLabels, isAr]);

  const failedPairs = useMemo(
    () => fontPairs.filter(([key]) => faces[key]?.status === 'error'),
    [faces, fontPairs]
  );

  function clearFilters(restoreFocus = false) {
    setLevelFilter('All');
    setConceptFilter('All');
    setDirectionFilter('All');
    if (restoreFocus && levelAllRef.current) {
      levelAllRef.current.focus();
    }
  }

  function retryAllFailed() {
    for (const [key, pair] of failedPairs) {
      loadPair(key, pair.id, pair.weight);
    }
  }

  function openDetail(id) {
    lastTriggerRef.current = triggerRefs.current.get(id) ?? document.activeElement;
    setSelectedId(id);
  }

  const railEntries = isAr ? ARABIC_READING_RAIL : READING_RAIL;

  return (
    <section
      id="gallery"
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : 'en'}
      aria-labelledby="gallery-title"
    >
      <header className="gallery-masthead">
        <p className="kicker">{copy.kicker}</p>
        <h1 id="gallery-title">
          {copy.titleLine1}
          <br />
          {copy.titleLine2}
        </h1>
        <p className="gallery-deck">{copy.deck}</p>
      </header>

      <div className="gallery-controls" aria-label={copy.filterAria}>
        <div className="gallery-filter-row">
          <div className="gallery-filter-group">
            <span className="kicker" id="gallery-level-label">
              {copy.levelLabel}
            </span>
            <div className="gallery-chips" role="group" aria-labelledby="gallery-level-label">
              <button
                ref={levelAllRef}
                type="button"
                className="chip"
                aria-pressed={levelFilter === 'All'}
                onClick={() => setLevelFilter('All')}
              >
                {copy.all}
              </button>
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  className="chip"
                  aria-pressed={levelFilter === level}
                  onClick={() => setLevelFilter(level)}
                >
                  {levelLabels[level]}
                </button>
              ))}
            </div>
          </div>

          <div className="gallery-filter-group">
            <span className="kicker" id="gallery-concept-label">
              {copy.conceptLabel}
            </span>
            <div className="gallery-chips" role="group" aria-labelledby="gallery-concept-label">
              <button
                type="button"
                className="chip"
                aria-pressed={conceptFilter === 'All'}
                onClick={() => setConceptFilter('All')}
              >
                {copy.all}
              </button>
              {CONCEPTS.map((concept) => (
                <button
                  key={concept.id}
                  type="button"
                  className="chip"
                  aria-pressed={conceptFilter === concept.id}
                  onClick={() => setConceptFilter(concept.id)}
                >
                  {conceptLabels[concept.id]}
                </button>
              ))}
            </div>
          </div>

          <div className="gallery-filter-group gallery-direction-group">
            <label className="kicker" htmlFor="direction-filter">
              {copy.directionLabel}
            </label>
            <select
              id="direction-filter"
              className="gallery-select"
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
            >
              <option value="All">{copy.all}</option>
              {DIRECTIONS.map((dir) => (
                <option key={dir} value={dir}>
                  {directionLabels[dir]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="gallery-status-bar">
          <p className="gallery-count" aria-live="polite">
            {copy.showing(filteredItems.length, availableItems.length)}
          </p>
          <div className="gallery-status-actions">
            {failedPairs.length > 0 && (
              <button type="button" className="gallery-text-btn" onClick={retryAllFailed}>
                {copy.retryOffline(failedPairs.length)}
              </button>
            )}
            <button
              type="button"
              className="gallery-clear-btn"
              disabled={!isFiltered}
              onClick={() => clearFilters(false)}
            >
              {copy.clearFilters}
            </button>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="gallery-empty" role="status">
          <p className="kicker">{copy.emptyKicker}</p>
          <h2>{copy.emptyTitle}</h2>
          <p>{copy.emptyBody(activeFilterSummary)}</p>
          <button type="button" className="btn" onClick={() => clearFilters(true)}>
            {copy.clearFilters}
          </button>
        </div>
      ) : (
        <div className="gallery-wall" aria-label={copy.wallAria}>
          {filteredItems.map((item, index) => {
            const weight = isAr ? 400 : item.weight;
            const pKey = faceKey(item.fontId, weight);
            const primaryFace = faces[pKey];
            const fallback = isAr ? AR_FALLBACK_STACK : EN_FALLBACK_STACK;
            const primaryFamily =
              primaryFace?.status === 'ready' && primaryFace.family
                ? `"${primaryFace.family}", ${fallback}`
                : fallback;

            let secondaryFamily;
            let secondaryFace;
            if (!isAr && item.secondaryFontId && item.secondaryWeight) {
              const sKey = faceKey(item.secondaryFontId, item.secondaryWeight);
              secondaryFace = faces[sKey];
              secondaryFamily =
                secondaryFace?.status === 'ready' && secondaryFace.family
                  ? `"${secondaryFace.family}", ${EN_FALLBACK_STACK}`
                  : EN_FALLBACK_STACK;
            }

            const hasError =
              primaryFace?.status === 'error' || secondaryFace?.status === 'error';

            const surface = isAr ? (index % 3 === 1 ? 'ink' : 'paper') : item.surface;
            const span = isAr ? (index % 2 === 0 ? '6' : '6') : item.span;
            const numLabel = isAr
              ? String(index + 1).padStart(2, '0')
              : item.number;
            const isOriginalArStudy = isAr && ORIGINAL_AR_IDS.has(item.id);
            const arStudyBadge = isOriginalArStudy
              ? 'دراسة طباعية أصلية'
              : 'مرجع تاريخي · نصّ رقمي';

            return (
              <article
                key={item.id}
                className={`gallery-print gallery-surface-${surface} gallery-span-${span}`}
              >
                <div className="gallery-print-head">
                  <span className="gallery-print-num">
                    {numLabel} / {conceptLabels[item.concept]}
                  </span>
                  <div className="gallery-head-badges">
                    <span className="gallery-print-dir">{directionLabels[item.direction]}</span>
                    <span className="gallery-print-level">{levelLabels[item.level]}</span>
                  </div>
                </div>

                {(!isAr && item.accentMark) || (isAr && isOriginalArStudy) ? (
                  <span className="gallery-accent-mark" aria-hidden="true" />
                ) : null}

                <div className="gallery-specimen-stage">
                  {isAr
                    ? renderArabicSpecimenArt(item, primaryFamily)
                    : renderSpecimenArt(item, primaryFamily, secondaryFamily)}
                </div>

                {hasError && (
                  <div className="gallery-face-warning" role="status">
                    <span>{copy.faceUnavailable}</span>
                    <button
                      type="button"
                      className="gallery-retry-btn"
                      onClick={() => {
                        if (primaryFace?.status === 'error') {
                          loadPair(pKey, item.fontId, weight);
                        }
                        if (
                          !isAr &&
                          item.secondaryFontId &&
                          item.secondaryWeight &&
                          secondaryFace?.status === 'error'
                        ) {
                          loadPair(
                            faceKey(item.secondaryFontId, item.secondaryWeight),
                            item.secondaryFontId,
                            item.secondaryWeight
                          );
                        }
                      }}
                    >
                      {copy.retryFace}
                    </button>
                  </div>
                )}

                <div className="gallery-print-body">
                  {isAr && <span className="gallery-ar-kind-badge">{arStudyBadge}</span>}
                  <div className="gallery-print-title-row">
                    <h2>{item.title}</h2>
                    {!isAr && item.composition?.meta && (
                      <span className="gallery-print-meta">{item.composition.meta}</span>
                    )}
                  </div>
                  <p className="gallery-print-why">{item.why}</p>
                </div>

                <footer className="gallery-print-foot">
                  <div className="gallery-foot-meta">
                    <span className="gallery-font-label">
                      {isAr
                        ? `${copy.fontLabel}: ${item.fontId}`
                        : item.secondaryFontId
                        ? `${item.fontId} + ${item.secondaryFontId}`
                        : item.fontId}
                    </span>
                    <a
                      className="gallery-credit-link"
                      href={item.creditUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {isAr ? `${copy.creditLabel}: ${item.creditName}` : item.creditName}{' '}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                  <button
                    ref={(el) => {
                      if (el) triggerRefs.current.set(item.id, el);
                      else triggerRefs.current.delete(item.id);
                    }}
                    type="button"
                    className="gallery-inspect-btn"
                    onClick={() => openDetail(item.id)}
                  >
                    {copy.inspect}
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {selectedItem && (
        <div
          className="gallery-detail-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDetail();
          }}
        >
          <div
            className="gallery-detail-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-detail-title"
          >
            <div className="gallery-detail-head">
              <div>
                <p className="kicker">
                  {conceptLabels[selectedItem.concept]} · {levelLabels[selectedItem.level]} ·{' '}
                  {directionLabels[selectedItem.direction]}
                </p>
                <h2 id="gallery-detail-title">{selectedItem.title}</h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="gallery-clear-btn"
                onClick={closeDetail}
              >
                {copy.closeDetail}
              </button>
            </div>

            <div className="gallery-detail-stage">
              {(() => {
                const weight = isAr ? 400 : selectedItem.weight;
                const pKey = faceKey(selectedItem.fontId, weight);
                const primaryFace = faces[pKey];
                const fallback = isAr ? AR_FALLBACK_STACK : EN_FALLBACK_STACK;
                const primaryFamily =
                  primaryFace?.status === 'ready' && primaryFace.family
                    ? `"${primaryFace.family}", ${fallback}`
                    : fallback;
                let secondaryFamily;
                if (!isAr && selectedItem.secondaryFontId && selectedItem.secondaryWeight) {
                  const sKey = faceKey(selectedItem.secondaryFontId, selectedItem.secondaryWeight);
                  const secondaryFace = faces[sKey];
                  secondaryFamily =
                    secondaryFace?.status === 'ready' && secondaryFace.family
                      ? `"${secondaryFace.family}", ${EN_FALLBACK_STACK}`
                      : EN_FALLBACK_STACK;
                }
                return isAr
                  ? renderArabicSpecimenArt(selectedItem, primaryFamily)
                  : renderSpecimenArt(selectedItem, primaryFamily, secondaryFamily);
              })()}
            </div>

            <p className="gallery-detail-why">{selectedItem.why}</p>

            <div className="gallery-detail-meta">
              <span>
                {copy.fontLabel}: <strong>{selectedItem.fontId}</strong>
              </span>
              <a
                className="gallery-credit-link"
                href={selectedItem.creditUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {selectedItem.creditName} <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {!hasAllAccess && (
        <div className="gallery-upgrade-banner">
          <div>
            <p className="kicker">{copy.upgradeKicker}</p>
            <p>{copy.upgradeBody(availableItems.length)}</p>
          </div>
          <button type="button" className="btn" onClick={() => requestUpgrade()}>
            {copy.upgradeBtn}
          </button>
        </div>
      )}

      <aside className="gallery-reading-rail" aria-labelledby="reading-rail-title">
        <div className="gallery-rail-head">
          <p className="kicker">{copy.railKicker}</p>
          <h2 id="reading-rail-title">{copy.railTitle}</h2>
        </div>
        <ul className="gallery-rail-list">
          {railEntries.map((entry) => (
            <li key={entry.id} className="gallery-rail-item">
              <span className="gallery-rail-source">{entry.source}</span>
              <a
                className="gallery-rail-link"
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {entry.title} <span aria-hidden="true">↗</span>
              </a>
              <p>{entry.note}</p>
            </li>
          ))}
        </ul>
      </aside>
    </section>
  );
}

export { Gallery };
