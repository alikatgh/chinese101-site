/* Chinese 101 Seamless Zero-Reload Navigation & Instant Language Morph (2026-12)
 * - Hover / focus / touchstart speculative HTML prefetch cache (0ms click latency)
 * - Zero-FOUC stylesheet sync before atomic DOM swap
 * - Native View Transitions API (document.startViewTransition) with stationary header
 * - In-place language switching (EN <-> ES <-> VI) preserving scroll position & lesson beat
 * - Seamless History Back/Forward (popstate) + graceful native fallback on any error
 */
(() => {
  'use strict';

  if (window.__c101SeamlessReady) return;
  window.__c101SeamlessReady = true;
  window.__c101SeamlessSwaps = 0;

  const LANG_KEY = 'chinese101.language';
  const htmlCache = new Map();
  const inflight = new Map();
  const loadedScripts = new Set(
    Array.from(document.querySelectorAll('script[src]')).map((s) => new URL(s.src, location.href).pathname)
  );
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Subtle top progress bar (only visible if a non-prefetched load takes >140ms)
  const bar = document.createElement('div');
  bar.className = 'c101-nav-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.documentElement.appendChild(bar);
  let barTimer = null;

  function showProgress() {
    clearTimeout(barTimer);
    barTimer = setTimeout(() => bar.classList.add('is-active'), 140);
  }
  function hideProgress() {
    clearTimeout(barTimer);
    bar.classList.remove('is-active');
  }

  function canonicalPath(pathname) {
    return pathname.replace(/^\/(es|vi)(?=\/|$)/, '') || '/';
  }

  function isEligibleLink(link) {
    if (!link || !link.href) return false;
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) return false;
    let url;
    try { url = new URL(link.href, location.href); } catch { return false; }
    if (url.origin !== location.origin) return false;
    if (/\.(xml|txt|pdf|png|jpg|jpeg|webp|svg|zip|ics|m4a|mp3|json)$/i.test(url.pathname)) return false;
    return true;
  }

  function cacheKey(url) {
    return `${url.pathname}${url.search}`;
  }

  function fetchHtml(url) {
    const key = cacheKey(url);
    if (htmlCache.has(key)) return Promise.resolve(htmlCache.get(key));
    if (inflight.has(key)) return inflight.get(key);
    const p = fetch(url.href, { credentials: 'same-origin', headers: { Accept: 'text/html' } })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('text/html')) throw new Error('Not HTML');
        return res.text();
      })
      .then((html) => {
        htmlCache.set(key, html);
        inflight.delete(key);
        return html;
      })
      .catch((err) => {
        inflight.delete(key);
        throw err;
      });
    inflight.set(key, p);
    return p;
  }

  function prefetch(link) {
    if (!isEligibleLink(link)) return;
    const url = new URL(link.href, location.href);
    if (url.pathname === location.pathname && url.search === location.search) return;
    fetchHtml(url).catch(() => {});
  }

  function normStyleHref(href, baseUrl) {
    try { return new URL(href, baseUrl).href; } catch { return href; }
  }

  function syncStylesheets(nextDoc, nextUrl) {
    const wanted = Array.from(nextDoc.querySelectorAll('link[rel="stylesheet"]')).map((l) => normStyleHref(l.getAttribute('href'), nextUrl));
    const currentLinks = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'));
    const currentHrefs = new Set(currentLinks.map((l) => normStyleHref(l.getAttribute('href'), location.href)));

    const pending = [];
    wanted.forEach((href) => {
      if (currentHrefs.has(href)) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      const done = new Promise((resolve) => {
        const timer = setTimeout(resolve, 1200);
        link.onload = link.onerror = () => { clearTimeout(timer); resolve(); };
      });
      document.head.appendChild(link);
      pending.push(done);
    });

    const wantedSet = new Set(wanted);
    const cleanupOld = () => {
      Array.from(document.head.querySelectorAll('link[rel="stylesheet"]')).forEach((l) => {
        const h = normStyleHref(l.getAttribute('href'), location.href);
        if (!wantedSet.has(h)) l.remove();
      });
    };
    return Promise.all(pending).then(() => cleanupOld);
  }

  function ensureScripts(nextDoc, nextUrl) {
    const scripts = Array.from(nextDoc.querySelectorAll('script[src]'));
    const loaders = [];
    scripts.forEach((s) => {
      const src = s.getAttribute('src');
      if (!src) return;
      const full = new URL(src, nextUrl);
      if (full.origin !== location.origin) return;
      if (full.pathname.endsWith('/language.js') || full.pathname.endsWith('/seamless-nav.js') || full.pathname.endsWith('/site.js')) return;
      if (loadedScripts.has(full.pathname)) return;
      loadedScripts.add(full.pathname);
      loaders.push(new Promise((resolve) => {
        const el = document.createElement('script');
        el.src = full.href;
        el.onload = el.onerror = () => resolve();
        document.head.appendChild(el);
      }));
    });
    return Promise.all(loaders);
  }

  function syncBody(nextDoc) {
    document.title = nextDoc.title;
    document.documentElement.lang = nextDoc.documentElement.lang || 'en';
    document.body.className = nextDoc.body.className;

    // Preserve cookie banner if present so user never gets re-prompted
    const existingCookie = document.querySelector('.cookie-panel');
    const frag = document.createDocumentFragment();
    Array.from(nextDoc.body.childNodes).forEach((node) => {
      if (node.nodeType === 1 && node.classList?.contains('cookie-panel')) return;
      frag.appendChild(document.importNode(node, true));
    });
    document.body.innerHTML = '';
    document.body.appendChild(frag);
    if (existingCookie) document.body.appendChild(existingCookie);

    // Sync active language indicator
    const m = location.pathname.match(/^\/(es|vi)(?:\/|$)/);
    const lang = m ? m[1] : 'en';
    document.querySelectorAll('[data-language]').forEach((a) => {
      if (a.dataset.language === lang) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  let navigating = false;
  let currentKey = cacheKey(new URL(location.href));

  async function navigateSeamless(targetUrl, { push = true, isLangSwitch = false } = {}) {
    if (navigating) return;
    const url = new URL(targetUrl, location.href);
    const nextKey = cacheKey(url);
    if (nextKey === currentKey) {
      if (url.hash) {
        const el = document.getElementById(url.hash.slice(1));
        if (el) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
      }
      return;
    }

    const prevPath = new URL(currentKey, location.origin).pathname;
    const preserveScroll = isLangSwitch && canonicalPath(url.pathname) === canonicalPath(prevPath);
    const savedScrollY = window.scrollY;
    const savedHomeState = preserveScroll && typeof window.__c101GetHomeState === 'function' ? window.__c101GetHomeState() : null;

    navigating = true;
    showProgress();

    try {
      const html = await fetchHtml(url);
      const nextDoc = new DOMParser().parseFromString(html, 'text/html');
      if (!nextDoc || !nextDoc.body) throw new Error('Invalid document');

      const cleanupOldStyles = await syncStylesheets(nextDoc, url.href);
      await ensureScripts(nextDoc, url.href);

      if (typeof window.__c101UnmountHome === 'function') window.__c101UnmountHome();

      const applySwap = () => {
        if (push) history.pushState({ seamless: true }, '', url.pathname + url.search + url.hash);
        currentKey = nextKey;
        syncBody(nextDoc);
        cleanupOldStyles();
        if (preserveScroll) {
          window.scrollTo({ top: savedScrollY, behavior: 'instant' });
        } else if (url.hash) {
          const targetEl = document.getElementById(url.hash.slice(1));
          if (targetEl) targetEl.scrollIntoView({ behavior: 'instant' });
          else window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
        if (typeof window.__c101MountWebGL === 'function') window.__c101MountWebGL();
        if (typeof window.__c101MountHome === 'function') window.__c101MountHome(savedHomeState);
        window.__c101SeamlessSwaps += 1;
      };

      if (!reducedMotion() && typeof document.startViewTransition === 'function') {
        document.documentElement.dataset.navKind = preserveScroll ? 'lang' : 'page';
        const vt = document.startViewTransition(applySwap);
        vt.finished.finally(() => { delete document.documentElement.dataset.navKind; });
      } else {
        applySwap();
      }
    } catch {
      location.href = url.href;
    } finally {
      hideProgress();
      navigating = false;
    }
  }

  // Prefetch on hover, focus, or touchstart
  const onWarm = (e) => {
    const link = e.target?.closest?.('a[href]');
    if (link) prefetch(link);
  };
  document.addEventListener('pointerenter', onWarm, { capture: true, passive: true });
  document.addEventListener('focusin', onWarm, { capture: true, passive: true });
  document.addEventListener('touchstart', onWarm, { capture: true, passive: true });

  // Intercept internal link clicks
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target?.closest?.('a[href]');
    if (!isEligibleLink(link)) return;

    const isLangSwitch = link.hasAttribute('data-language');
    if (isLangSwitch) {
      try { localStorage.setItem(LANG_KEY, link.dataset.language); } catch {}
    }

    const url = new URL(link.href, location.href);
    if (url.pathname === location.pathname && url.search === location.search) return;

    e.preventDefault();
    navigateSeamless(url, { push: true, isLangSwitch });
  });

  // Seamless browser Back / Forward
  window.addEventListener('popstate', () => {
    navigateSeamless(location.href, { push: false, isLangSwitch: false });
  });

  // Warm the alternate language links gently after idle so EN/ES/VI switches are 0ms
  const warmLangs = () => {
    document.querySelectorAll('a[data-language]').forEach((a) => prefetch(a));
  };
  if ('requestIdleCallback' in window) requestIdleCallback(warmLangs, { timeout: 1800 });
  else setTimeout(warmLangs, 900);
})();
