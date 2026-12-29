import { chooseLevel } from '../../shared/levels.js';
import React from 'react';
import { LEVELS, isComplete, streak, useProgress } from '../../shared/storage.ts';
import './home.css';

const englishDestinations = [
  { number: '01', name: 'Learn', href: '#learn', eyebrow: 'A short course in seeing', specimen: 'Hg', detail: 'Anatomy, rhythm, hierarchy' },
  { number: '02', name: 'Practise', href: '#studio', eyebrow: 'Make a specimen of your own', specimen: 'A V', detail: 'Set, adjust, save, repeat' },
  { number: '03', name: 'Research', href: '#gallery', eyebrow: 'A wall of good decisions', specimen: '12:48', detail: 'Type in use, closely read' },
];
const arabicDestinations = [
  { number: '01', name: 'Learn', href: '#learn', eyebrow: 'تعلّم بنية الحرف', specimen: 'ب', detail: 'الأشكال، النِّسب، والتقاليد' },
  { number: '02', name: 'Practise', href: '#studio', eyebrow: 'جرّب تكوينًا خاصًا بك', specimen: 'سلام', detail: 'اكتب، عدّل، واحفظ' },
  { number: '03', name: 'Research', href: '#gallery', eyebrow: 'اقرأ قرارات تصميمية', specimen: 'ن', detail: 'نماذج عربية ومصادر موثوقة' },
];

export default function Home({ script = 'en' }) {
  const arabic = script === 'ar';
  const progress = useProgress();
  const [error, setError] = React.useState('');
  const completed = Object.values(progress.results).filter(isComplete).length;
  const currentStreak = streak(progress);
  const destinations = arabic ? arabicDestinations : englishDestinations;

  return (
    <section id="home" className={arabic ? 'home-ar' : ''} dir={arabic ? 'rtl' : 'ltr'} aria-labelledby="home-title">
      <div className="home-hero">
        <div className="home-headline">
          <p className="kicker">{arabic ? 'رحلة عملية في فن الطباعة · ٠٠١' : 'A practical guide to type · No. 001'}</p>
          <h1 id="home-title">{arabic ? <>الطباعة،<br />نتعلّمها<br />بالممارسة<span className="home-period">.</span></> : <>Typography,<br />learned by<br />doing<span className="home-period">.</span></>}</h1>
          <p className="home-deck">{arabic ? 'تأمّل. اختر. لاحظ ما يتغيّر.' : 'Look closer. Make a choice. See what changes.'}</p>
        </div>
        <div className="home-specimen" aria-label={arabic ? 'نموذج حرف عربي وخط الأساس' : 'Aa letterform specimen with baseline and x-height marks'}>
          <div className="home-specimen-label"><span>{arabic ? 'دراسة حرفية' : 'Type study'}</span><span>{arabic ? '01 / 06' : '01 / 09'}</span></div>
          <div className="home-aa" aria-hidden="true">{arabic ? 'عَب' : 'Aa'}</div>
          <div className="home-measure" aria-hidden="true"><i /><i /></div>
          <div className="home-specimen-foot"><span>{arabic ? 'اتصال الحروف' : 'Lowercase / capitals'}</span><span>{arabic ? 'خط الأساس · النِّسب' : 'Baseline · x-height'}</span></div>
        </div>
      </div>

      <div className="home-prints" aria-label={arabic ? 'استكشف المسارات الثلاثة' : 'Explore the three paths'}>
        {destinations.map((item) => (
          <a className={`home-print home-print-${item.name.toLowerCase()}`} href={item.href} key={item.name}>
            <div className="home-print-top"><span>{item.number} / 03</span><span aria-hidden="true">↗</span></div>
            <div className="home-print-art" aria-hidden="true">
              {item.name === 'Learn' && <><span className="home-hg">{arabic ? 'ب' : 'Hg'}</span><span className="home-art-note">{arabic ? <>نِسب<br />&nbsp;↗</> : <>x-height<br />&nbsp;↗</>}</span><span className="home-art-rule" /></>}
              {item.name === 'Research' && <><span className="home-number-stack">012<br />345<br />678</span><span className="home-contrast">{arabic ? <>نسخ<br />/ كوفي</> : <>oldstyle<br />/ lining</>}</span></>}
              {item.name === 'Practise' && <><span className="home-av">{arabic ? 'خط' : 'AV'}</span><span className="home-caret home-caret-left">⌃</span><span className="home-caret home-caret-right">⌃</span><span className="home-track-rule" /></>}
            </div>
            <div className="home-print-caption"><span className="home-print-title">{item.name}</span><span lang={arabic ? 'ar' : undefined}>{item.eyebrow}</span></div>
            <p>{item.detail}</p>
          </a>
        ))}
      </div>

      <div className="home-practice-row">
        <div className="home-level">
          <div><p className="kicker">{arabic ? 'اختر وتيرتك' : 'Choose your pace'}</p><p className="home-level-copy">{arabic ? 'يتكيّف مسارك مع مستواك.' : 'Your level shapes the lessons you see.'}</p>{error && <p role="alert">{error}</p>}</div>
          <div className="home-level-switch" role="group" aria-label={arabic ? 'مستوى التعلّم' : 'Learning level'}>
            {LEVELS.map((level) => <button key={level} type="button" aria-pressed={progress.level === level} onClick={() => chooseLevel(level, setError)}>{arabic ? ({ Beginner: 'مبتدئ', Intermediate: 'متوسط', Expert: 'خبير' })[level] : level}</button>)}
          </div>
        </div>
        <a className="home-progress" href="#profile" aria-label={arabic ? `أرشيفك: ${completed} دروس مكتملة، وسلسلة ${currentStreak} يومًا` : `Your archive: ${completed} lessons completed, ${currentStreak} day streak`}>
          <span className="kicker">{arabic ? 'تقدّمك / ' : 'Your practice / '}<span aria-hidden="true">↗</span></span>
          <span className="home-progress-numbers"><b>{String(completed).padStart(2, '0')}</b><em>{arabic ? <>دروس<br />مكتملة</> : <>lessons<br />completed</>}</em><b>{String(currentStreak).padStart(2, '0')}</b><em>{arabic ? <>أيام<br />متتالية</> : <>day<br />streak</>}</em></span>
          <span className="home-progress-foot">{arabic ? 'افتح الأرشيف' : 'Open your archive'} <span aria-hidden="true">→</span></span>
        </a>
      </div>
    </section>
  );
}
