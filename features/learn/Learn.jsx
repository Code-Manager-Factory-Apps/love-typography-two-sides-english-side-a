import { canStudy, chooseLevel } from '../../shared/levels.js';
import React, { useEffect, useState } from 'react';
import { lessons as englishLessons } from './lessons.ts';
import { arabicLessons } from './arabic.ts';
import { requestUpgrade } from '../../shared/entitlements.ts';
import { LEVELS, finish, isComplete, useProgress } from '../../shared/storage.ts';
import './learn.css';

function Specimen({ variant, script }) {
  if (!variant.supportStyle) return <span className="drill-sample" style={variant.style} lang={script === 'ar' ? 'ar' : 'en'} dir={script === 'ar' ? 'rtl' : undefined}>{variant.sample}</span>;
  const [title, support] = variant.sample.split('\n');
  return <span className="drill-sample drill-pair">
    <span style={variant.style}>{title}</span>
    <span style={variant.supportStyle}>{support}</span>
  </span>;
}

export default function Learn({ id, script = 'en' }) {
  const isArabic = script === 'ar';
  const course = isArabic ? arabicLessons : englishLessons;
  const progress = useProgress();
  const [selected, setSelected] = useState(null);
  const [stage, setStage] = useState('drill');
  const [wrongCount, setWrongCount] = useState(0);
  const [drillScore, setDrillScore] = useState(null);
  const [quizScore, setQuizScore] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [persistenceError, setPersistenceError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSelected(null); setStage('drill'); setWrongCount(0); setDrillScore(null);
    setQuizScore(null); setFeedback(''); setPersistenceError(''); setSaved(false);
  }, [id, script]);

  const lesson = id ? course.find((item) => item.id === id) : null;
  const listLevel = LEVELS.find((level) => id === level.toLowerCase());
  const requestedLevel = listLevel || progress.level;
  const activeLevel = canStudy(requestedLevel) ? requestedLevel : LEVELS[0];
  const levelLessons = course.filter((item) => item.level === activeLevel);

  function switchLevel(level) {
    if (chooseLevel(level, setPersistenceError) && id) window.location.hash = '#learn';
  }
  function persistResults(drill, quiz) {
    try { finish(lesson.id, drill, quiz); setSaved(true); setPersistenceError(''); }
    catch (error) { setSaved(false); setPersistenceError(error instanceof Error ? error.message : (isArabic ? 'تعذّر حفظ التقدّم.' : 'Progress could not be saved.')); }
  }
  function checkDrill() {
    if (selected === null) return;
    if (selected !== lesson.drill.answer) {
      setWrongCount((value) => value + 1);
      setFeedback(isArabic ? 'ليست الإجابة بعد. قارن النماذج ثم أعد المحاولة.' : 'Not quite. Compare the specimens, then choose again. You can retry this drill.');
      return;
    }
    setDrillScore(wrongCount === 0 ? 100 : 50); setSelected(null); setWrongCount(0); setStage('quiz'); setFeedback('');
  }
  function submitQuiz() {
    if (selected === null) return;
    if (selected !== lesson.quiz.answer) {
      setWrongCount((value) => value + 1);
      setFeedback(isArabic ? 'تحتاج الإجابة إلى مراجعة. اقرأ التفسير ثم حاول مجددًا.' : 'That answer needs another look. Review the explanation and try once more.');
      return;
    }
    const score = wrongCount === 0 ? 100 : 50;
    setQuizScore(score); setSelected(null); setStage('complete'); setFeedback(lesson.quiz.why);
    persistResults(drillScore ?? 0, score);
  }
  function retrySave() { if (drillScore !== null && quizScore !== null) persistResults(drillScore, quizScore); }

  const copy = isArabic ? {
    dir: 'rtl', kicker: 'تعلّم / ملاحظات ميدانية', title: <>رحلة في<br />حروف العربية.</>, intro: 'ستة دروس قصيرة. تأمّل الحروف، وجرّب، واكتشف أثر التفاصيل.', level: 'المستوى', choose: 'اختر المستوى',
    notFound: 'لم يُعثر على هذا الدرس في الجانب العربي. اختر درسًا من القائمة.', expert: 'دروس الخبراء', all: 'كل الدروس المتاحة', upgrade: 'خيارات الترقية', drill: 'تدريب', quiz: 'اختبار', filed: 'محفوظ', drillKicker: 'تدريب تفاعلي', chooseSpecimen: 'اختر نموذجًا', check: 'تحقّق من التدريب', quick: 'اختبار سريع', chooseAnswer: 'اختر إجابة', submit: 'إرسال الإجابة', complete: 'اكتمل الدرس', wellDone: 'أحسنت. واصل التعلّم.', drillScore: 'التدريب', quizScore: 'الاختبار', saved: 'حُفظ التقدّم على هذا الجهاز.', saving: 'جارٍ حفظ التقدّم…', retry: 'أعد محاولة الحفظ', best: 'أفضل نتيجة محفوظة', back: 'العودة إلى الدروس', sources: 'مصادر موثوقة', retryDrill: 'جرّب التدريب مجددًا.'
  } : {
    dir: 'ltr', kicker: 'LEARN / FIELD NOTES', title: <>Build an eye<br />for type.</>, intro: 'Nine short lessons. Look closely, make a choice, and learn what the details do.', level: 'YOUR LEVEL', choose: 'Choose lesson level',
    notFound: 'That lesson link was not found. Choose a lesson from this level.', expert: 'Expert lessons', all: '← All available lessons', upgrade: 'View upgrade options', drill: 'Drill', quiz: 'Quiz', filed: 'Filed', drillKicker: 'INTERACTIVE DRILL', chooseSpecimen: 'Choose a specimen', check: 'Check drill', quick: 'QUICK CHECK', chooseAnswer: 'Choose an answer', submit: 'Submit answer', complete: 'LESSON COMPLETE', wellDone: 'Good eye. Keep going.', drillScore: 'DRILL', quizScore: 'QUIZ', saved: 'Progress saved on this device.', saving: 'Saving progress…', retry: 'Retry saving', best: 'Best saved scores', back: 'Back to lessons', sources: 'Credited sources', retryDrill: 'Read · practice · check'
  };
  const rootProps = { lang: isArabic ? 'ar' : 'en', dir: copy.dir };

  if (!lesson) return <section id="learn" className={`learn-view${isArabic ? ' learn-ar' : ''}`} {...rootProps}>
    <header className="learn-masthead">
      <p className="kicker">{copy.kicker}</p><h1>{copy.title}</h1><p className="learn-intro">{copy.intro}</p>
    </header>
    <div className="learn-levelbar"><span className="kicker">{copy.level}</span><div className="learn-levels" role="group" aria-label={copy.choose}>
      {LEVELS.map((level) => <button key={level} type="button" className="chip" aria-pressed={activeLevel === level} onClick={() => switchLevel(level)}>{isArabic ? ({ Beginner: 'مبتدئ', Intermediate: 'متوسط', Expert: 'خبير' })[level] : level}</button>)}
    </div></div>
    {persistenceError && <p className="learn-error" role="alert">{persistenceError}</p>}
    {id && !listLevel && <p className="learn-error" role="status">{copy.notFound}</p>}
    <div className="learn-list" aria-label={`${activeLevel} lessons`}>
      {levelLessons.map((item, index) => {
        const result = progress.results[item.id]; const complete = isComplete(result);
        return <a className="learn-row" href={`#learn/${item.id}`} key={item.id}>
          <span className={`learn-number${complete ? ' is-done' : ''}`} aria-label={complete ? `${isArabic ? 'الدرس' : 'Lesson'} ${index + 1}, ${isArabic ? 'مكتمل' : 'complete'}` : `${isArabic ? 'الدرس' : 'Lesson'} ${index + 1}`}>{complete ? '✓' : String(index + 1).padStart(2, '0')}</span>
          <span className="learn-row-title">{item.title}<small>{complete ? `${isArabic ? 'تدريب' : 'Drill'} ${result.drill} · ${isArabic ? 'اختبار' : 'Quiz'} ${result.quiz}` : copy.retryDrill}</small></span>
          <span className="learn-arrow" aria-hidden="true">{isArabic ? '↙' : '↗'}</span>
        </a>;
      })}
    </div>
  </section>;

  if (!canStudy(lesson.level)) return <section id="learn" className={`learn-view${isArabic ? ' learn-ar' : ''}`} {...rootProps}>
    <a href="#learn">{copy.all}</a><h1>{copy.expert}</h1><button type="button" className="btn" onClick={requestUpgrade}>{copy.upgrade}</button>
  </section>;

  const listHref = `#learn/${lesson.level.toLowerCase()}`;
  const result = progress.results[lesson.id];
  return <section id="learn" className={`learn-view${isArabic ? ' learn-ar' : ''}`} {...rootProps}>
    <header className="lesson-head">
      <a href={listHref} className="lesson-back">{isArabic ? `↗ كل دروس المستوى ${lesson.level === 'Beginner' ? 'المبتدئ' : lesson.level === 'Intermediate' ? 'المتوسط' : 'الخبير'}` : `← All ${lesson.level} lessons`}</a>
      <p className="kicker">{isArabic ? ({ Beginner: 'مبتدئ', Intermediate: 'متوسط', Expert: 'خبير' })[lesson.level] : lesson.level.toUpperCase()} / {String(course.filter((item) => item.level === lesson.level).findIndex((item) => item.id === lesson.id) + 1).padStart(2, '0')}</p>
      <h1>{lesson.title}</h1><p className="lesson-body">{lesson.body}</p>
      {isArabic && lesson.sources?.length > 0 && <section className="lesson-sources" aria-label={copy.sources}><h2>{copy.sources}</h2><ul>{lesson.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label}<span className="sr-only"> (رابط خارجي)</span></a></li>)}</ul></section>}
    </header>
    <div className="lesson-work">
      <div className="lesson-progressline"><span className={stage === 'drill' ? 'active' : ''}>01 / {copy.drill}</span><i /><span className={stage === 'quiz' ? 'active' : ''}>02 / {copy.quiz}</span><i /><span className={stage === 'complete' ? 'active' : ''}>03 / {copy.filed}</span></div>
      {stage === 'drill' && <article className="lesson-card" aria-labelledby="drill-title">
        <p className="kicker">{copy.drillKicker}</p><h2 id="drill-title">{lesson.drill.prompt}</h2>
        <div className="drill-options" data-lesson={lesson.id} role="radiogroup" aria-label={copy.chooseSpecimen}>
          {lesson.drill.variants.map((variant, index) => <button type="button" role="radio" aria-checked={selected === index} className={`drill-option${selected === index ? ' selected' : ''}`} key={`${lesson.id}-variant-${index}`} onClick={() => { setSelected(index); setFeedback(''); }}><Specimen variant={variant} script={script} /><span className="drill-label"><span>{variant.label}</span><span className="radio-mark" aria-hidden="true" /></span></button>)}
        </div>
        {feedback && <p className="lesson-feedback" role="status">{feedback}</p>}
        <button type="button" className="btn" disabled={selected === null} onClick={checkDrill}>{copy.check}</button>
      </article>}
      {stage === 'quiz' && <article className="lesson-card" aria-labelledby="quiz-title">
        <p className="kicker">{copy.quick} / {drillScore} {isArabic ? 'نقطة' : 'POINTS'}</p><h2 id="quiz-title">{lesson.quiz.prompt}</h2>
        <div className="quiz-options" role="radiogroup" aria-label={copy.chooseAnswer}>
          {lesson.quiz.options.map((option, index) => <button type="button" role="radio" aria-checked={selected === index} className={`quiz-option${selected === index ? ' selected' : ''}`} key={`${lesson.id}-answer-${index}`} onClick={() => { setSelected(index); setFeedback(''); }}><span className="quiz-index">{String.fromCharCode(65 + index)}</span><span>{option}</span><span className="radio-mark" aria-hidden="true" /></button>)}
        </div>
        {feedback && <p className="lesson-feedback" role="status">{feedback}</p>}
        <button type="button" className="btn" disabled={selected === null} onClick={submitQuiz}>{copy.submit}</button>
      </article>}
      {stage === 'complete' && <article className="lesson-card lesson-result" aria-live="polite">
        <p className="kicker">{copy.complete}</p><h2>{copy.wellDone}</h2><p className="lesson-feedback">{lesson.drill.why}</p><p className="lesson-feedback">{feedback}</p>
        <div className="score-pair"><div><span>{copy.drillScore}</span><strong>{drillScore}<small> / 100</small></strong></div><div><span>{copy.quizScore}</span><strong>{quizScore}<small> / 100</small></strong></div></div>
        {persistenceError ? <p className="learn-error" role="alert">{persistenceError} <button type="button" className="text-button" onClick={retrySave}>{copy.retry}</button></p> : <p className="save-note">{saved ? copy.saved : copy.saving}</p>}
        {result && <p className="save-note">{copy.best} · {copy.drillScore} {result.drill} / {copy.quizScore} {result.quiz}</p>}
        <a className="btn" href={listHref}>{copy.back}</a>
      </article>}
    </div>
  </section>;
}
