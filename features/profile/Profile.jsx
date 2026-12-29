import { useFontFamily } from '../../shared/useFontFamily.js';
import React, { useEffect, useRef, useState } from 'react';
import { LEVELS, isComplete, exportJSON, importJSON, removeBoard, reset, streak, useProgress } from '../../shared/storage.ts';
import { lessons as englishLessons } from '../learn/lessons.ts';
import { arabicLessons } from '../learn/arabic.ts';
import './profile.css';

function BoardSample({ design, script }) {
  const family = useFontFamily(design.font, design.weight);
  return <span className="profile-board-sample" style={{ fontFamily: family, fontWeight: design.weight, fontSize: `clamp(20px, ${Math.min(design.size, 58)}px, 58px)`, letterSpacing: `${design.tracking}px`, lineHeight: design.leading, textAlign: design.align, textTransform: design.casing }} lang={script === 'ar' ? 'ar' : 'en'} dir={script === 'ar' ? 'rtl' : 'ltr'}>{design.text || (script === 'ar' ? 'نموذج قيد العمل' : 'A specimen in progress')}</span>;
}

export default function Profile({ script = 'en' }) {
  const isArabic = script === 'ar';
  const course = isArabic ? arabicLessons : englishLessons;
  const progress = useProgress();
  const inputRef = useRef(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setStatus(''); setBusy(false); }, [script]);
  const completed = course.filter((lesson) => isComplete(progress.results[lesson.id])).length;
  const t = isArabic ? {
    dir: 'rtl', title: <>أعمالك،<br />بالحروف.</>, archive: 'أرشيف شخصي', lessons: 'دروس مكتملة', day: 'أيام متتابعة', saved: 'محفوظات هذا الجهاز', board: 'لوحة الاستوديو', specimen: 'نماذج', open: (n) => `افتح النموذج المحفوظ ${n} في الاستوديو`, inStudio: 'افتح في الاستوديو', delete: 'حذف', empty: 'لا توجد نماذج محفوظة بعد.', make: 'أنشئ نموذجك الأول', backup: 'احتفظ بنسخة / استعدها', backupTitle: <>أرشيفك<br />ملكك.</>, backupBody: 'نزّل نسخة احتياطية أو استعد نسخة سابقة. تبقى ممارستك في هذا المتصفح حتى تنقلها.', download: 'تنزيل نسخة احتياطية', import: 'استيراد نسخة احتياطية', choose: 'اختر ملف نسخة احتياطية من أرشيف Love Typography', resetLead: 'ابدأ من جديد بصفحة بيضاء.', reset: 'إعادة ضبط الأرشيف', confirmReset: 'إعادة ضبط التقدّم وحذف كل النماذج المحفوظة؟ لا يمكن التراجع عن ذلك.', confirmDelete: (label) => `حذف «${label || 'نموذج بلا عنوان'}» من لوحتك؟`, reading: 'جارٍ قراءة الأرشيف…', restored: (name) => `استُعيد الأرشيف من ${name}.`, importError: (message) => `فشل الاستيراد: ${message}`, importFail: 'فشل الاستيراد. لم يتغيّر أرشيفك.', resetDone: 'أُعيد ضبط أرشيف هذا الجانب.', resetError: (message) => `فشلت إعادة الضبط: ${message}`, resetFail: 'فشلت إعادة الضبط.', deleted: 'حُذف النموذج.', deleteError: (message) => `تعذّر حذف النموذج: ${message}`, deleteFail: 'تعذّر حذف النموذج.', downloaded: 'تم تنزيل النسخة الاحتياطية.', exportError: (message) => `فشل التصدير: ${message}`, exportFail: 'فشل التصدير.', level: 'المستوى', done: 'مكتمل', start: 'ابدأ التدريب', emptyLessons: 'ستتوفر الدروس هنا قريبًا.', visit: 'اذهب إلى تعلّم', drill: 'تدريب', quiz: 'اختبار', pixel: 'بكسل'
  } : {
    dir: 'ltr', title: <>Your work,<br />in type.</>, archive: 'Personal archive', lessons: 'of 09 lessons completed', day: 'day streak', saved: 'Saved in this browser', board: 'Studio board', specimen: 'specimens', open: (n) => `Open saved specimen ${n} in Studio`, inStudio: 'Open in Studio', delete: 'Delete', empty: 'No saved specimens yet.', make: 'Make your first specimen', backup: 'Keep a copy / Bring it along', backupTitle: <>Your archive<br />belongs to you.</>, backupBody: 'Export a backup file or restore one you saved earlier. Your practice stays in this browser until you move it.', download: 'Download backup', import: 'Import backup', choose: 'Choose a Love Typography progress backup file', resetLead: 'Start over with a clear page.', reset: 'Reset archive', confirmReset: 'Reset your progress and remove every saved board? This cannot be undone.', confirmDelete: (label) => `Delete “${label || 'Untitled specimen'}” from your board?`, reading: 'Reading your archive…', restored: (name) => `Archive restored from ${name}.`, importError: (message) => `Import failed: ${message}`, importFail: 'Import failed. Your archive was not changed.', resetDone: 'Your local archive has been reset.', resetError: (message) => `Reset failed: ${message}`, resetFail: 'Reset failed.', deleted: 'Specimen deleted.', deleteError: (message) => `Could not delete specimen: ${message}`, deleteFail: 'Could not delete specimen.', downloaded: 'Progress backup downloaded.', exportError: (message) => `Export failed: ${message}`, exportFail: 'Export failed.', level: 'Level', done: 'complete', start: 'Start practice', emptyLessons: 'Lessons are on their way.', visit: 'Visit Learn', drill: 'Drill', quiz: 'Quiz', pixel: 'px'
  };

  async function handleImport(event) {
    const file = event.target.files?.[0]; if (!file) return;
    setBusy(true); setStatus(t.reading);
    try { await importJSON(file); setStatus(t.restored(file.name)); }
    catch (error) { setStatus(error instanceof Error ? t.importError(error.message) : t.importFail); }
    finally { setBusy(false); event.target.value = ''; }
  }
  function handleReset() {
    if (!window.confirm(t.confirmReset)) return;
    try { reset(); setStatus(t.resetDone); }
    catch (error) { setStatus(error instanceof Error ? t.resetError(error.message) : t.resetFail); }
  }
  function handleDelete(id, label) {
    if (!window.confirm(t.confirmDelete(label))) return;
    try { removeBoard(id); setStatus(t.deleted); }
    catch (error) { setStatus(error instanceof Error ? t.deleteError(error.message) : t.deleteFail); }
  }

  return <section id="profile" className={isArabic ? 'profile-ar' : ''} lang={isArabic ? 'ar' : 'en'} dir={t.dir}>
    <header className="profile-header">
      <div><p className="kicker">{t.archive} / No. 002</p><h1 id="profile-title">{t.title}</h1></div>
      <div className="profile-summary"><span className="profile-summary-item"><b>{String(completed).padStart(2, '0')}</b><span>{isArabic ? `${course.length} درسًا` : t.lessons}<br />{isArabic ? 'مكتمل' : ''}</span></span><span className="profile-summary-item"><b>{String(streak(progress)).padStart(2, '0')}</b><span>{isArabic ? 'يوم' : t.day}</span></span></div>
    </header>

    <div className="profile-levels">{LEVELS.map((level, index) => {
      const group = course.filter((lesson) => lesson.level === level);
      const levelDone = group.filter((lesson) => isComplete(progress.results[lesson.id])).length;
      const levelName = isArabic ? ({ Beginner: 'مبتدئ', Intermediate: 'متوسط', Expert: 'خبير' })[level] : level;
      return <section className="profile-level" key={level} aria-labelledby={`profile-level-${index}`}>
        <header><div><p className="kicker">{t.level} {String(index + 1).padStart(2, '0')}</p><h2 id={`profile-level-${index}`}>{levelName}</h2></div><span className="profile-level-count">{levelDone} / {group.length} {t.done}</span></header>
        <div className="profile-lessons">{group.map((lesson) => {
          const result = progress.results[lesson.id];
          return <a className="profile-lesson" href={`#learn/${lesson.id}`} key={lesson.id}>
            <span className="profile-lesson-name"><span className="profile-mark" aria-hidden="true">{isComplete(result) ? '✓' : (isArabic ? '↙' : '↗')}</span><span>{lesson.title}</span></span>
            {isComplete(result) ? <span className="profile-scores"><span>{t.drill} <b>{result.drill}%</b></span><span>{t.quiz} <b>{result.quiz}%</b></span></span> : <span className="profile-not-started">{t.start} {isArabic ? '↙' : '→'}</span>}
          </a>;
        })}{group.length === 0 && <p className="profile-empty">{t.emptyLessons} <a href="#learn">{t.visit} {isArabic ? '↙' : '→'}</a></p>}</div>
      </section>;
    })}</div>

    <section className="profile-board" aria-labelledby="profile-board-title">
      <header className="profile-section-head"><div><p className="kicker">{t.saved}</p><h2 id="profile-board-title">{t.board}</h2></div><span>{progress.boards.length} {t.specimen}</span></header>
      {progress.boards.length ? <div className="profile-board-grid">{progress.boards.map(({ id, design }, index) => <article className="profile-board-card" key={id}>
        <a className="profile-board-open" href={`#studio/${encodeURIComponent(id)}`} aria-label={t.open(index + 1)}>
          <span className="profile-board-index">{t.specimen} / {String(index + 1).padStart(2, '0')}</span><BoardSample design={design} script={script} /><span className="profile-board-meta">{design.font} · {design.size}{t.pixel}</span>
        </a><div className="profile-board-actions"><a href={`#studio/${encodeURIComponent(id)}`}>{t.inStudio} <span aria-hidden="true">{isArabic ? '↙' : '↗'}</span></a><button type="button" onClick={() => handleDelete(id, design.text)}>{t.delete}</button></div>
      </article>)}</div> : <div className="profile-empty-board"><p>{t.empty}</p><a href="#studio" className="btn">{t.make} <span aria-hidden="true">{isArabic ? '↙' : '→'}</span></a></div>}
    </section>

    <section className="profile-backup" aria-labelledby="profile-backup-title">
      <div className="profile-backup-copy"><p className="kicker">{t.backup}</p><h2 id="profile-backup-title">{t.backupTitle}</h2><p>{t.backupBody}</p></div>
      <div className="profile-backup-actions"><button className="btn" type="button" onClick={() => { try { exportJSON(); setStatus(t.downloaded); } catch (error) { setStatus(error instanceof Error ? t.exportError(error.message) : t.exportFail); } }}>{t.download} <span aria-hidden="true">↓</span></button><button type="button" className="profile-secondary-btn" onClick={() => inputRef.current?.click()} disabled={busy}>{t.import} <span aria-hidden="true">↑</span></button><input ref={inputRef} className="profile-file-input" type="file" accept="application/json,.json" onChange={handleImport} aria-label={t.choose} /></div>
    </section>
    <footer className="profile-reset"><span>{t.resetLead}</span><button type="button" onClick={handleReset}>{t.reset}</button></footer>
    <p className="profile-status" role="status" aria-live="polite">{status}</p>
  </section>;
}
