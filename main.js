import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './shared/fonts.css';
import Home from './features/home/Home.jsx';
import Learn from './features/learn/Learn.jsx';
import Gallery from './features/gallery/Gallery.jsx';
import Studio from './features/studio/Studio.jsx';
import Profile from './features/profile/Profile.jsx';
import { fontsFor } from './shared/fonts.ts';
import { getScript, setScript, useScript } from './shared/storage.ts';
import { requestUpgrade } from './shared/entitlements.ts';

const h = React.createElement;

const ROUTES = {
  home: { title: 'Love Typography — Typography, learned by doing' },
  learn: { title: 'Learn — Love Typography' },
  gallery: { title: 'Research — Love Typography' },
  studio: { title: 'Practise — Love Typography' },
  profile: { title: 'Your archive — Love Typography' },
};

const NAV_ITEMS = [
  { key: 'learn', href: '#learn', label: 'Learn' },
  { key: 'studio', href: '#studio', label: 'Practise' },
  { key: 'gallery', href: '#gallery', label: 'Research' },
];

function parseHash(rawHash) {
  const cleaned = (rawHash || '').replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { route: 'home', param: undefined };
  }
  const slashIndex = cleaned.indexOf('/');
  const head = (slashIndex === -1 ? cleaned : cleaned.slice(0, slashIndex)).toLowerCase();
  const tail = slashIndex === -1 ? undefined : decodeURIComponent(cleaned.slice(slashIndex + 1));

  if (head in ROUTES) {
    return { route: head, param: tail || undefined };
  }
  return { route: 'home', param: undefined };
}

function renderRoute({ route, param }, script) {
  switch (route) {
    case 'learn':
      return h(Learn, { key: `${script}:learn:${param || ''}`, id: param, script });
    case 'gallery':
      return h(Gallery, { key: `${script}:gallery`, script });
    case 'studio':
      return h(Studio, { key: `${script}:studio:${param || ''}`, boardId: param, script });
    case 'profile':
      return h(Profile, { key: `${script}:profile`, script });
    case 'home':
    default:
      return h(Home, { key: `${script}:home`, script });
  }
}

function App() {
  const script = useScript();
  const [locationState, setLocationState] = useState(() => parseHash(window.location.hash));
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const headerRef = useRef(null);
  useEffect(() => {
    const header = headerRef.current;
    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  const contentRef = useRef(null);
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);
  const badgeRef = useRef(null);
  const isFirstRender = useRef(true);
  const switchingScript = useRef(false);

  useEffect(() => {
    const onHashChange = () => {
      setLocationState(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.lang = script === 'ar' ? 'ar' : 'en';
    document.documentElement.dir = script === 'ar' ? 'rtl' : 'ltr';
    const meta = ROUTES[locationState.route] || ROUTES.home;
    document.title = script === 'ar' ? `${meta.title} — الجانب العربي` : meta.title;
  }, [locationState.route, script]);

  useEffect(() => {
    if (switchingScript.current) {
      switchingScript.current = false;
      return;
    }
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const mainEl = contentRef.current;
    if (mainEl) {
      mainEl.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }, [locationState.route, locationState.param]);

  const switchScript = (nextScript) => {
    if (nextScript === script) return;
    const route = locationState.route;
    const hash = route === 'home' ? '#home' : route === 'profile' ? '#profile' : `#${route}`;
    window.history.replaceState(null, '', hash);
    switchingScript.current = Boolean(locationState.param);
    setScript(nextScript);
    setLocationState({ route, param: undefined });
    requestAnimationFrame(() => document.querySelector(`[data-script="${nextScript}"]`)?.focus());
  };

  useEffect(() => {
    const onUpgradeRequest = () => {
      if (document.activeElement instanceof HTMLElement) {
        returnFocusRef.current = document.activeElement;
      } else {
        returnFocusRef.current = badgeRef.current;
      }
      setUpgradeOpen(true);
    };
    window.addEventListener('typolab:upgrade', onUpgradeRequest);
    return () => window.removeEventListener('typolab:upgrade', onUpgradeRequest);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (upgradeOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [upgradeOpen]);

  const closeUpgradeDialog = () => {
    setUpgradeOpen(false);
    const target = returnFocusRef.current || badgeRef.current;
    if (target && typeof target.focus === 'function') {
      requestAnimationFrame(() => target.focus());
    }
  };

  const handleDialogBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      closeUpgradeDialog();
    }
  };

  const creditedFonts = fontsFor(script).filter((entry) => !entry.id.startsWith('local-') && entry.url);

  return h(
    React.Fragment,
    null,
    h('a', { className: 'skip-link', href: '#content', onClick(event) { event.preventDefault(); contentRef.current?.focus(); } }, 'Skip to content'),
    h(
      'header',
      { className: 'site-header', ref: headerRef },
      h(
        'div',
        { className: 'wrap site-header-inner' },
        h(
          'a',
          { className: 'brand-mark', href: '#home', 'aria-label': script === 'ar' ? 'Love Typography — الصفحة الرئيسية' : 'Love Typography home' },
          'Love Typography',
          h('span', null, '.')
        ),
        h(
          'div',
          { id: 'script-switch', role: 'group', dir: 'ltr', 'aria-label': 'Choose a script side', className: 'script-switch' },
          h('button', { type: 'button', 'data-script': 'en', 'aria-pressed': script === 'en', onClick: () => switchScript('en') }, 'English'),
          h('button', { type: 'button', 'data-script': 'ar', 'aria-pressed': script === 'ar', lang: 'ar', onClick: () => switchScript('ar') }, 'العربية')
        ),
        h(
          'nav',
          { id: 'nav', 'aria-label': script === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation' },
          NAV_ITEMS.map((item) =>
            h(
              'a',
              {
                key: item.key,
                href: item.href,
                'aria-current': locationState.route === item.key ? 'page' : undefined,
              },
              script === 'ar' ? ({ learn: 'Learn', studio: 'Practise', gallery: 'Research' })[item.key] : item.label
            )
          )
        ),
        h(
          'div',
          { className: 'header-actions' },
          h(
            'a',
            {
              ref: badgeRef,
              className: 'launch-badge',
              href: '#studio',
              onClick: () => {},
            },
            h('span', { className: 'launch-badge-dot', 'aria-hidden': 'true' }),
            h('span', null, script === 'ar' ? 'ابدأ التمرين' : 'Start practising')
          )
        )
      )
    ),
    h(
      'main',
      { id: 'content', className: 'wrap', ref: contentRef, tabIndex: -1 },
      renderRoute(locationState, script)
    ),
    h(
      'footer',
      { className: 'site-footer' },
      h(
        'div',
        { className: 'wrap' },
        h(
          'div',
          { className: 'footer-top' },
          h('p', { className: 'kicker' }, script === 'ar' ? 'مصادر الخطوط والتراخيص المفتوحة' : 'Typeface credits & open licenses'),
          h(
            'p',
            { className: 'footer-note' },
            script === 'ar' ? 'التعلّم والتجربة متاحان مجانًا. تُعرض الخطوط مع مصادرها وتراخيصها المفتوحة.' : 'Love Typography is free for learning, research, and studio practice. Specimen typefaces are listed with their open licenses.'
          )
        ),
        h(
          'ul',
          { className: 'footer-fonts', 'aria-label': script === 'ar' ? 'الخطوط والتراخيص' : 'Typefaces and licenses' },
          creditedFonts.map((font) => {
            const licenseLabel = font.licenseUrl.toLowerCase().includes('apache')
              ? 'Apache 2.0'
              : 'OFL';
            return h(
              'li',
              { key: font.id },
              h(
                'a',
                { href: font.url, target: '_blank', rel: 'noopener noreferrer' },
                font.name
              ),
              h(
                'a',
                {
                  className: 'footer-license',
                  href: font.licenseUrl,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  'aria-label': `${font.name} ${licenseLabel} license`,
                },
                licenseLabel
              )
            );
          })
        )
      )
    ),
    h(
      'dialog',
      {
        id: 'upgrade',
        ref: dialogRef,
        'aria-labelledby': 'upgrade-title',
        onCancel: (event) => {
          event.preventDefault();
          closeUpgradeDialog();
        },
        onClick: handleDialogBackdropClick,
      },
      h(
        'div',
        { className: 'upgrade-box' },
        h(
          'div',
          { className: 'upgrade-head' },
          h(
            'div',
            null,
            h('p', { className: 'kicker' }, script === 'ar' ? 'مساحة تعلّم مفتوحة' : 'Open learning space'),
            h('h2', { id: 'upgrade-title' }, script === 'ar' ? 'كل أدوات التعلّم متاحة مجانًا' : 'Everything is free to practise')
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'upgrade-close',
              onClick: closeUpgradeDialog,
              'aria-label': 'Close dialog',
            },
            'Close'
          )
        ),
        h(
          'div',
          { className: 'upgrade-body' },
          h(
            'p',
            null,
            script === 'ar' ? 'الدروس، والنماذج البحثية، والخطوط المحلية، وتصدير SVG وPNG متاحة لك. يُحفظ تقدّمك وأعمالك في هذا المتصفح.' : 'Lessons, research specimens, local font uploads, and SVG/PNG exports are available to you. Your progress and boards stay in this browser.'
          ),
          h(
            'div',
            { className: 'upgrade-foot' },
            h(
              'button',
              { type: 'button', className: 'btn', onClick: closeUpgradeDialog },
              script === 'ar' ? 'متابعة التعلّم' : 'Continue practising'
            )
          )
        )
      )
    )
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  const initialScript = getScript();
  document.documentElement.lang = initialScript === 'ar' ? 'ar' : 'en';
  document.documentElement.dir = initialScript === 'ar' ? 'rtl' : 'ltr';
  createRoot(rootElement).render(h(App));
}
