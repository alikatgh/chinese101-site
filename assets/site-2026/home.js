/* Chinese 101 Flagship Motion & Interactive Lesson Engine (2026-12)
 * - Act I: Full-viewport 6-beat continuous Mandarin lesson (今 → 天 → 下 → 雨 → 了 → 今天下雨了)
 * - Act II: Jours-grade scroll choreography (IntersectionObserver reveals, scroll-pinned live app rail,
 *           horizontal scroll-driven 01/05 feature gallery, 4-Tone Studio audio, interactive Reading Lens)
 */
(() => {
  'use strict';

  const MEDIA_BASE = 'https://app.chinese.aulenor.com/data/media';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeCleanup = null;
  let getStateFn = () => ({});

  function mountHome(saved) {
    if (activeCleanup) { activeCleanup(); activeCleanup = null; }
    const PAGE_LANG = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    const ac = new AbortController();
    const { signal } = ac;
    const observers = [];

  /* ── 1. Sticky Top Nav Solid State + Mobile Drawer ── */
  const topNav = document.querySelector('#top-nav') || document.querySelector('.top');
  const heroSentinel = document.querySelector('#hero-sentinel');
  if (topNav && heroSentinel && 'IntersectionObserver' in window) {
    const navIO = new IntersectionObserver(
      (entries) => topNav.classList.toggle('is-solid', !entries[0].isIntersecting),
      { threshold: 0.08 }
    );
    navIO.observe(heroSentinel);
    observers.push(navIO);
  }
  const menuBtn = document.querySelector('.menu-btn');
  if (topNav && menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = !topNav.classList.contains('open');
      topNav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    }, { signal });
    topNav.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => {
      topNav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }, { signal }));
  }

  /* ── 2. Scroll Reveals (Manifesto Chips, Strikethroughs, Sections) ── */
  const revealTargets = document.querySelectorAll('.reveal');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  } else {
    const revIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revIO.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    observers.push(revIO);
    revealTargets.forEach((el) => revIO.observe(el));
  }

  /* ── 3. Universal AAC .m4a Studio Audio Engine ── */
  let activeAudio = null;
  let activeEl = null;
  let activeRaf = null;
  let rate = 1;

  function stopAudio() {
    if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = null; }
    if (activeAudio) {
      activeAudio.onplaying = activeAudio.onended = activeAudio.onerror = null;
      try { activeAudio.pause(); } catch {}
      try { activeAudio.removeAttribute('src'); activeAudio.load(); } catch {}
      activeAudio = null;
    }
    if (activeEl) {
      activeEl.classList.remove('playing');
      activeEl = null;
    }
  }

  function playUrl(url, triggerEl, onProgress, onDone) {
    if (activeEl === triggerEl && activeAudio) {
      stopAudio();
      onDone?.();
      return;
    }
    stopAudio();
    const audio = new Audio(url);
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    activeAudio = audio;
    activeEl = triggerEl || null;
    if (activeEl) activeEl.classList.add('playing');

    const cleanup = () => {
      if (activeAudio !== audio) return;
      stopAudio();
      onDone?.();
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    if (onProgress) {
      audio.onplaying = () => {
        const tick = () => {
          if (activeAudio !== audio) return;
          const dur = audio.duration && isFinite(audio.duration) ? audio.duration : 0.8;
          onProgress(Math.max(0, Math.min(1, audio.currentTime / Math.max(0.15, dur))));
          if (!audio.paused && !audio.ended) activeRaf = requestAnimationFrame(tick);
        };
        activeRaf = requestAnimationFrame(tick);
      };
    }
    audio.play().catch(cleanup);
  }

  function syncRateButtons() {
    document.querySelectorAll('#hero-rate-btn, #payoff-rate-btn').forEach((btn) => {
      btn.textContent = rate === 0.7 ? '0.7×' : '1×';
      btn.classList.toggle('on', rate === 0.7);
      btn.setAttribute('aria-pressed', String(rate === 0.7));
    });
    const storyRate = document.getElementById('story-rate-btn');
    if (storyRate) {
      storyRate.textContent = rate === 0.7 ? 'Speed: 0.7× slow' : 'Speed: 1×';
      storyRate.classList.toggle('on', rate === 0.7);
      storyRate.setAttribute('aria-pressed', String(rate === 0.7));
    }
    const studioRate = document.getElementById('tone-studio-rate');
    if (studioRate) {
      studioRate.setAttribute('aria-pressed', String(rate === 0.7));
      studioRate.innerHTML = rate === 0.7
        ? 'Speed: <strong>0.7× slow</strong> · Switch to 1×'
        : 'Speed: <strong>1× natural</strong> · Switch to 0.7×';
    }
  }

  /* ── 4. ACT I: Continuous 6-Beat Interactive Lesson (今 → 天 → 下 → 雨 → 了 → 今天下雨了) ── */
  const BEATS_BY_LANG = {
    en: [
      { han: '今', py: 'jīn', slug: 'jin1', toneName: '1st · high', path: 'M 5 6 L 61 6', art: `${MEDIA_BASE}/art/4eca.webp`, kicker: '60 seconds · prove Chinese clicks', headline: 'One glance. One voice.<br><em>Instant memory.</em>', story: 'An hourglass under a roof — <strong>now / today</strong>.', parts: [['今', 'now']], nextLabel: 'Next: 天 (sky) →' },
      { han: '天', py: 'tiān', slug: 'tian1', toneName: '1st · high', path: 'M 5 6 L 61 6', art: `${MEDIA_BASE}/art/5929.webp`, kicker: '2 of 5 · two shapes snap together', headline: 'One line above big.<br><em>That’s the sky.</em>', story: 'Big (<strong>大</strong>) under the horizon (<strong>一</strong>). Together: <strong>今天 = today</strong>.', parts: [['一', 'one'], ['大', 'big']], nextLabel: 'Next: 下 (fall) →' },
      { han: '下', py: 'xià', slug: 'xia4', toneName: '4th · falling', path: 'M 5 6 Q 32 11 61 21', art: `${MEDIA_BASE}/art/4e0b.webp`, kicker: '3 of 5 · pure visual direction', headline: 'Below the bar.<br><em>Down, falling.</em>', story: 'A mark pointing beneath the line — <strong>down / fall</strong>.', parts: [['一', 'bar'], ['卜', 'below']], nextLabel: 'Next: 雨 (rain) →' },
      { han: '雨', py: 'yǔ', slug: 'yu3', toneName: '3rd · dipping', path: 'M 5 15 Q 22 23 36 21 T 61 9', art: `${MEDIA_BASE}/art/96e8.webp`, kicker: '4 of 5 · picture IS the character', headline: 'Look closely.<br><em>You see the rain.</em>', story: 'Four raindrops falling from a cloud. Together: <strong>下雨 = raining</strong>.', parts: [['雨', 'rain']], nextLabel: 'Final piece: 了 (done) →' },
      { han: '了', py: 'le', slug: 'le5', toneName: 'Neutral', path: 'M 5 13 L 61 14', art: `${MEDIA_BASE}/art/4e86.webp`, kicker: '5 of 5 · completes the sentence', headline: 'Turn the page.<br><em>It happened.</em>', story: 'One simple mark showing something already happened.', parts: [['了', 'done']], nextLabel: 'Read the full sentence →' },
    ],
    es: [
      { han: '今', py: 'jīn', slug: 'jin1', toneName: '1.º · alto', path: 'M 5 6 L 61 6', art: `${MEDIA_BASE}/art/4eca.webp`, kicker: '60 segundos · comprueba que el chino encaja', headline: 'Un vistazo. Una voz.<br><em>Memoria inmediata.</em>', story: 'Un reloj de arena bajo un techo — <strong>ahora / hoy</strong>.', parts: [['今', 'ahora']], nextLabel: 'Siguiente: 天 (cielo) →' },
      { han: '天', py: 'tiān', slug: 'tian1', toneName: '1.º · alto', path: 'M 5 6 L 61 6', art: `${MEDIA_BASE}/art/5929.webp`, kicker: '2 de 5 · dos formas encajan', headline: 'Una línea sobre grande.<br><em>Eso es el cielo.</em>', story: 'Grande (<strong>大</strong>) bajo el horizonte (<strong>一</strong>). Juntos: <strong>今天 = hoy</strong>.', parts: [['一', 'uno'], ['大', 'grande']], nextLabel: 'Siguiente: 下 (caer) →' },
      { han: '下', py: 'xià', slug: 'xia4', toneName: '4.º · descendente', path: 'M 5 6 Q 32 11 61 21', art: `${MEDIA_BASE}/art/4e0b.webp`, kicker: '3 de 5 · dirección visual', headline: 'Debajo de la barra.<br><em>Abajo, caer.</em>', story: 'Una señal debajo de la línea — <strong>abajo / caer</strong>.', parts: [['一', 'barra'], ['卜', 'abajo']], nextLabel: 'Siguiente: 雨 (lluvia) →' },
      { han: '雨', py: 'yǔ', slug: 'yu3', toneName: '3.º · ascendente', path: 'M 5 15 Q 22 23 36 21 T 61 9', art: `${MEDIA_BASE}/art/96e8.webp`, kicker: '4 de 5 · el dibujo ES el carácter', headline: 'Mira de cerca.<br><em>Ves la lluvia.</em>', story: 'Cuatro gotas cayendo de una nube. Juntos: <strong>下雨 = llover</strong>.', parts: [['雨', 'lluvia']], nextLabel: 'Última pieza: 了 (hecho) →' },
      { han: '了', py: 'le', slug: 'le5', toneName: 'Neutro', path: 'M 5 13 L 61 14', art: `${MEDIA_BASE}/art/4e86.webp`, kicker: '5 de 5 · cierra la frase', headline: 'Pasa la página.<br><em>Ya ocurrió.</em>', story: 'Una marca simple que indica que algo ya sucedió.', parts: [['了', 'hecho']], nextLabel: 'Leer la frase completa →' },
    ],
    vi: [
      { han: '今', py: 'jīn', slug: 'jin1', toneName: 'Thanh 1 · cao', path: 'M 5 6 L 61 6', art: `${MEDIA_BASE}/art/4eca.webp`, kicker: '60 giây · thử xem chữ Hán dễ nhớ thế nào', headline: 'Một ánh nhìn. Một giọng đọc.<br><em>Nhớ ngay tức thì.</em>', story: 'Đồng hồ cát dưới mái nhà — <strong>hiện tại / hôm nay</strong>.', parts: [['今', 'nay']], nextLabel: 'Tiếp: 天 (trời) →' },
      { han: '天', py: 'tiān', slug: 'tian1', toneName: 'Thanh 1 · cao', path: 'M 5 6 L 61 6', art: `${MEDIA_BASE}/art/5929.webp`, kicker: '2 / 5 · hai nét ghép lại', headline: 'Một nét trên chữ lớn.<br><em>Đó là bầu trời.</em>', story: 'Chữ lớn (<strong>大</strong>) dưới đường chân trời (<strong>一</strong>). Ghép lại: <strong>今天 = hôm nay</strong>.', parts: [['一', 'một'], ['大', 'lớn']], nextLabel: 'Tiếp: 下 (xuống) →' },
      { han: '下', py: 'xià', slug: 'xia4', toneName: 'Thanh 4 · đi xuống', path: 'M 5 6 Q 32 11 61 21', art: `${MEDIA_BASE}/art/4e0b.webp`, kicker: '3 / 5 · hình chỉ hướng', headline: 'Nằm dưới thanh ngang.<br><em>Xuống, rơi xuống.</em>', story: 'Dấu chỉ nằm bên dưới nét ngang — <strong>xuống / rơi</strong>.', parts: [['一', 'ngang'], ['卜', 'dưới']], nextLabel: 'Tiếp: 雨 (mưa) →' },
      { han: '雨', py: 'yǔ', slug: 'yu3', toneName: 'Thanh 3 · xuống lên', path: 'M 5 15 Q 22 23 36 21 T 61 9', art: `${MEDIA_BASE}/art/96e8.webp`, kicker: '4 / 5 · hình chính là chữ', headline: 'Nhìn kỹ xem.<br><em>Bạn thấy cơn mưa.</em>', story: 'Bốn giọt mưa rơi từ đám mây. Ghép lại: <strong>下雨 = trời mưa</strong>.', parts: [['雨', 'mưa']], nextLabel: 'Chữ cuối: 了 (rồi) →' },
      { han: '了', py: 'le', slug: 'le5', toneName: 'Thanh nhẹ', path: 'M 5 13 L 61 14', art: `${MEDIA_BASE}/art/4e86.webp`, kicker: '5 / 5 · hoàn chỉnh cả câu', headline: 'Sang trang mới.<br><em>Việc đã xảy ra.</em>', story: 'Một nét gọn báo hiệu hành động đã diễn ra.', parts: [['了', 'rồi']], nextLabel: 'Đọc trọn câu tiếng Trung →' },
    ],
  };
  const BEATS = BEATS_BY_LANG[PAGE_LANG] || BEATS_BY_LANG.en;

  let beatIdx = 0;
  let maxUnlocked = 0;
  const charStage = document.getElementById('lesson-char-stage');
  const payoffStage = document.getElementById('lesson-payoff-stage');
  const counterEl = document.getElementById('lesson-counter');
  const kickerEl = document.getElementById('lesson-kicker');
  const headlineEl = document.getElementById('lesson-headline');
  const storyEl = document.getElementById('lesson-story');
  const eqEl = document.getElementById('lesson-eq');
  const nextBtn = document.getElementById('lesson-next-btn');
  const prevBtn = document.getElementById('lesson-prev-btn');
  const morphFrame = document.getElementById('hero-morph-frame');
  const artImg = document.getElementById('hero-art-img');
  const hanGlyph = document.getElementById('hero-han-glyph');
  const pyEl = document.getElementById('hero-py');
  const tonePath = document.getElementById('hero-tone-path');
  const toneBead = document.getElementById('hero-tone-bead');
  const toneName = document.getElementById('hero-tone-name');
  const audioBtn = document.getElementById('hero-audio-btn');
  const artBtn = document.getElementById('hero-art-btn');
  const payoffBtn = document.getElementById('payoff-sentence-btn');
  const payoffKaraoke = document.getElementById('payoff-karaoke');
  const payoffQuiz = document.getElementById('payoff-quiz');
  const payoffVictory = document.getElementById('payoff-victory');

  function playHeroSyllable() {
    const b = BEATS[beatIdx];
    if (!b || !audioBtn) return;
    playUrl(`${MEDIA_BASE}/syllables/${b.slug}.m4a`, audioBtn, (p) => {
      if (!tonePath || !toneBead || typeof tonePath.getTotalLength !== 'function') return;
      const pt = tonePath.getPointAtLength(tonePath.getTotalLength() * p);
      toneBead.setAttribute('cx', pt.x.toFixed(1));
      toneBead.setAttribute('cy', pt.y.toFixed(1));
    });
  }

  function playHeroSentence() {
    if (!payoffBtn || !payoffKaraoke) return;
    const tiles = Array.from(payoffKaraoke.querySelectorAll('button'));
    const clear = () => tiles.forEach((t) => t.classList.remove('spoken'));
    playUrl(
      `${MEDIA_BASE}/sentences/jintian_xiayu_le.m4a`,
      payoffBtn,
      (p) => {
        const idx = Math.min(tiles.length - 1, Math.floor(p * tiles.length));
        tiles.forEach((t, i) => t.classList.toggle('spoken', i === idx));
      },
      clear
    );
  }

  function setBeat(next, autoplay) {
    stopAudio();
    beatIdx = Math.max(0, Math.min(BEATS.length, next));
    maxUnlocked = Math.max(maxUnlocked, beatIdx);

    document.querySelectorAll('.ldot').forEach((d, i) => {
      d.setAttribute('aria-selected', String(i === beatIdx));
      d.classList.toggle('done', i < beatIdx);
    });

    if (beatIdx >= BEATS.length) {
      if (counterEl) counterEl.textContent = '6 of 6 · Sentence!';
      if (charStage) charStage.hidden = true;
      if (payoffStage) payoffStage.hidden = false;
      if (autoplay) playHeroSentence();
      return;
    }

    const applyContent = () => {
      const b = BEATS[beatIdx];
      if (counterEl) counterEl.textContent = `${beatIdx + 1} of 6`;
      if (kickerEl) kickerEl.textContent = b.kicker;
      if (headlineEl) headlineEl.innerHTML = b.headline;
      if (storyEl) storyEl.innerHTML = b.story;
      if (artImg) { artImg.src = b.art; artImg.alt = `Memory illustration for ${b.han}`; }
      if (hanGlyph) hanGlyph.textContent = b.han;
      if (pyEl) pyEl.textContent = b.py;
      if (tonePath) tonePath.setAttribute('d', b.path);
      if (toneName) toneName.textContent = b.toneName;
      if (nextBtn) nextBtn.textContent = b.nextLabel;
      if (prevBtn) prevBtn.hidden = beatIdx === 0;
      if (eqEl) {
        eqEl.innerHTML = b.parts
          .map((p, i) => `${i > 0 ? '<span class="eq-op">+</span>' : ''}<span class="eq-tile"><b lang="zh-Hans">${p[0]}</b><small>${p[1]}</small></span>`)
          .join('') + `<span class="eq-op">=</span><span class="eq-result" lang="zh-Hans">${b.han}</span>`;
      }
      document.querySelectorAll('.rib-cell').forEach((c, i) => {
        c.classList.toggle('now', i === beatIdx);
        c.classList.toggle('done', i < beatIdx || (i <= maxUnlocked && i !== beatIdx));
      });
    };

    if (payoffStage) payoffStage.hidden = true;
    if (charStage) {
      charStage.hidden = false;
      if (!reducedMotion && autoplay) {
        charStage.classList.add('is-swapping');
        window.setTimeout(() => {
          applyContent();
          charStage.classList.remove('is-swapping');
          playHeroSyllable();
        }, 170);
      } else {
        applyContent();
        if (autoplay) playHeroSyllable();
      }
    }
  }

  if (nextBtn) nextBtn.addEventListener('click', () => setBeat(beatIdx + 1, true));
  if (prevBtn) prevBtn.addEventListener('click', () => setBeat(beatIdx - 1, true));
  document.querySelectorAll('.ldot, .rib-cell').forEach((el) => {
    el.addEventListener('click', () => setBeat(Number(el.dataset.beat) || 0, true));
  });
  if (audioBtn) audioBtn.addEventListener('click', playHeroSyllable);
  if (payoffBtn) payoffBtn.addEventListener('click', playHeroSentence);
  if (payoffKaraoke) {
    payoffKaraoke.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => playUrl(`${MEDIA_BASE}/syllables/${btn.dataset.charSlug}.m4a`, btn));
    });
  }
  if (morphFrame && artBtn) {
    const flip = () => {
      const on = morphFrame.classList.toggle('art-on');
      artBtn.classList.toggle('on', on);
      artBtn.setAttribute('aria-pressed', String(on));
    };
    morphFrame.addEventListener('click', flip);
    artBtn.addEventListener('click', flip);
  }
  document.querySelectorAll('#hero-rate-btn, #payoff-rate-btn, #story-rate-btn, #tone-studio-rate').forEach((btn) => {
    btn.addEventListener('click', () => {
      rate = rate === 1 ? 0.7 : 1;
      syncRateButtons();
    });
  });
  document.querySelectorAll('.payoff-opt').forEach((opt) => {
    opt.addEventListener('click', () => {
      const ok = opt.dataset.ok === '1';
      opt.classList.add(ok ? 'correct' : 'wrong');
      if (ok && payoffQuiz && payoffVictory) {
        window.setTimeout(() => {
          payoffQuiz.hidden = true;
          payoffVictory.hidden = false;
        }, 320);
      }
    });
  });

  /* ── 5. Scroll-Pinned Live Embedded Web App Controller (Jours #workspace pattern) ── */
  const iframe = document.getElementById('live-app-iframe');
  const iframeUrl = document.getElementById('iframe-url-label');
  const railSteps = Array.from(document.querySelectorAll('[data-demo-route]'));
  const liveTrack = document.getElementById('live-scroll-track');
  const liveThemeBtn = document.getElementById('live-theme-toggle');
  let activeRoute = '/today/practice';
  let activeIdx = 0;
  let liveTheme = 'light';
  let navTimer = null;
  let scrollLockUntil = 0;

  function postToApp(msg) {
    if (!iframe || !iframe.contentWindow) return;
    try { iframe.contentWindow.postMessage(msg, '*'); } catch {}
  }

  function selectLiveRoute(route, source) {
    if (!route || route === activeRoute) return;
    const prevIdx = activeIdx;
    const nextIdx = railSteps.findIndex((b) => b.dataset.demoRoute === route);
    const dir = nextIdx >= 0 && nextIdx < prevIdx ? -1 : 1;
    activeRoute = route;
    if (nextIdx >= 0) activeIdx = nextIdx;

    railSteps.forEach((b) => {
      const on = b.dataset.demoRoute === route;
      b.setAttribute('aria-selected', String(on));
      if (!on) b.style.setProperty('--step-progress', '0');
    });

    if (navTimer) clearTimeout(navTimer);
    if (!iframe || reducedMotion) {
      postToApp({ type: 'c101-demo-nav', route });
      if (iframeUrl) iframeUrl.textContent = `app.chinese.aulenor.com${route}`;
      return;
    }

    const leave = dir > 0 ? 'is-leaving-down' : 'is-leaving-up';
    const enter = dir > 0 ? 'is-entering-down' : 'is-entering-up';
    iframe.classList.remove('is-leaving-down', 'is-leaving-up', 'is-entering-down', 'is-entering-up');
    iframe.classList.add(leave);

    navTimer = setTimeout(() => {
      postToApp({ type: 'c101-demo-nav', route });
      if (iframeUrl) iframeUrl.textContent = `app.chinese.aulenor.com${route}`;
      iframe.classList.remove(leave);
      iframe.classList.add(enter);
      void iframe.offsetWidth;
      requestAnimationFrame(() => iframe.classList.remove(enter));
    }, source === 'click' ? 110 : 80);
  }

  railSteps.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      scrollLockUntil = performance.now() + 700;
      selectLiveRoute(btn.dataset.demoRoute, 'click');
      btn.style.setProperty('--step-progress', '1');
      if (liveTrack && window.innerWidth > 1040 && !reducedMotion) {
        const rect = liveTrack.getBoundingClientRect();
        const top = window.scrollY + rect.top;
        const scrollable = Math.max(1, liveTrack.offsetHeight - window.innerHeight);
        window.scrollTo({ top: Math.round(top + ((idx + 0.45) / railSteps.length) * scrollable), behavior: 'smooth' });
      }
    });
  });

  if (liveThemeBtn) {
    liveThemeBtn.addEventListener('click', () => {
      liveTheme = liveTheme === 'light' ? 'dark' : 'light';
      liveThemeBtn.textContent = liveTheme === 'dark' ? 'Light preview' : 'Dark preview';
      liveThemeBtn.setAttribute('aria-pressed', String(liveTheme === 'dark'));
      postToApp({ type: 'c101-demo-theme', theme: liveTheme });
    });
  }

  /* ── 5c. Progressive "Explore Deeper" Drawer (#deeper) ── */
  const deeperTabs = Array.from(document.querySelectorAll('[data-deeper-tab]'));
  const deeperPanels = Array.from(document.querySelectorAll('[data-deeper-panel]'));
  deeperTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.deeperTab;
      const wasOpen = tab.getAttribute('aria-selected') === 'true';
      deeperTabs.forEach((t) => t.setAttribute('aria-selected', String(!wasOpen && t === tab)));
      deeperPanels.forEach((p) => { p.hidden = wasOpen || p.dataset.deeperPanel !== id; });
    });
  });

  /* ── 5b. Gradual 3-Beat Visual Proof Story Controller (#showcase) ── */
  const storyTrack = document.getElementById('story-scroll-track');
  const storyTabs = Array.from(document.querySelectorAll('[data-story-beat]'));
  const storyPanels = Array.from(document.querySelectorAll('[data-story-panel]'));
  const storyCueText = document.getElementById('story-cue-text');
  const storyProgFill = document.getElementById('story-progress-fill');
  let activeStoryBeat = 0;
  let storyLockUntil = 0;

  function setStoryBeat(idx) {
    const next = Math.max(0, Math.min(storyPanels.length - 1, idx));
    if (next === activeStoryBeat) return;
    activeStoryBeat = next;
    storyTabs.forEach((t, i) => t.setAttribute('aria-selected', String(i === next)));
    storyPanels.forEach((p, i) => {
      const on = i === next;
      p.classList.toggle('is-active', on);
      p.setAttribute('aria-hidden', String(!on));
    });
    if (storyCueText) storyCueText.textContent = `Scroll gently · ${next + 1} of ${storyPanels.length}`;
    if (storyProgFill) storyProgFill.style.width = `${((next + 1) / storyPanels.length) * 100}%`;
  }

  storyTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      storyLockUntil = performance.now() + 700;
      setStoryBeat(idx);
      if (storyTrack && window.innerWidth > 960 && !reducedMotion) {
        const rect = storyTrack.getBoundingClientRect();
        const top = window.scrollY + rect.top;
        const span = Math.max(1, storyTrack.offsetHeight - window.innerHeight);
        window.scrollTo({ top: Math.round(top + ((idx + 0.35) / storyPanels.length) * span), behavior: 'smooth' });
      }
    });
  });

  /* ── 6. Scroll Choreography: 3-Beat Story + Workspace Rail + Horizontal 01/05 Gallery ── */
  const hTrackWrap = document.getElementById('hgallery-scroll-track');
  const hViewport = document.getElementById('hgallery-viewport');
  const hTrack = document.getElementById('hgallery-track');
  const hCount = document.getElementById('hgallery-count');
  const hFill = document.getElementById('hgallery-fill');

  let scrollTick = false;
  const syncScrollChoreography = () => {
    scrollTick = false;
    if (reducedMotion) return;

    // 0) Sync gradual 3-beat visual story
    if (storyTrack && storyPanels.length && window.innerWidth > 960 && performance.now() >= storyLockUntil) {
      const r = storyTrack.getBoundingClientRect();
      const span = storyTrack.offsetHeight - window.innerHeight;
      if (span > 40) {
        const prog = Math.min(0.9999, Math.max(0, -r.top / span));
        const idx = Math.min(storyPanels.length - 1, Math.floor(prog * storyPanels.length));
        setStoryBeat(idx);
        if (storyProgFill) storyProgFill.style.width = `${Math.max(12, prog * 100).toFixed(1)}%`;
      }
    }

    if (window.innerWidth <= 1040) {
      if (hTrack) hTrack.style.transform = '';
      return;
    }

    // A) Sync live embedded web app rail
    if (liveTrack && railSteps.length && performance.now() >= scrollLockUntil) {
      const r = liveTrack.getBoundingClientRect();
      const span = liveTrack.offsetHeight - window.innerHeight;
      if (span > 40) {
        const prog = Math.min(0.9999, Math.max(0, -r.top / span));
        const pos = prog * railSteps.length;
        const idx = Math.min(railSteps.length - 1, Math.floor(pos));
        const fill = Math.min(1, Math.max(0.12, pos - idx));
        const target = railSteps[idx];
        if (target) {
          selectLiveRoute(target.dataset.demoRoute, 'scroll');
          target.style.setProperty('--step-progress', fill.toFixed(3));
        }
      }
    }

    // B) Sync horizontal feature gallery
    if (hTrackWrap && hViewport && hTrack) {
      const r = hTrackWrap.getBoundingClientRect();
      const span = hTrackWrap.offsetHeight - window.innerHeight;
      if (span > 40) {
        const prog = Math.min(1, Math.max(0, -r.top / span));
        const maxShift = Math.max(0, hTrack.scrollWidth - hViewport.clientWidth + 24);
        hTrack.style.transform = `translate3d(${(-prog * maxShift).toFixed(1)}px, 0, 0)`;
        const cardNum = Math.min(5, Math.floor(prog * 5) + 1);
        if (hCount) hCount.textContent = `0${cardNum} / 05`;
        if (hFill) hFill.style.width = `${Math.max(16, prog * 100).toFixed(1)}%`;
      }
    }
  };

  window.addEventListener('scroll', () => {
    if (!scrollTick) {
      scrollTick = true;
      requestAnimationFrame(syncScrollChoreography);
    }
  }, { passive: true, signal });
  window.addEventListener('resize', syncScrollChoreography, { passive: true, signal });
  syncScrollChoreography();

  /* ── 7. Studio Audio Buttons across 3-Beat Story, Horizontal Gallery, 4-Tone Studio & Art Gallery ── */
  document.querySelectorAll('.tone-tile').forEach((tile) => {
    tile.addEventListener('click', () => playUrl(`${MEDIA_BASE}/syllables/${tile.dataset.toneSlug}.m4a`, tile));
  });
  document.querySelectorAll('.art-card, .block-demo').forEach((card) => {
    card.addEventListener('click', () => playUrl(`${MEDIA_BASE}/syllables/${card.dataset.artSlug}.m4a`, card));
  });
  document.querySelectorAll('.mini-sent-btn, .story-sent-card').forEach((btn) => {
    btn.addEventListener('click', () => playUrl(`${MEDIA_BASE}/sentences/${btn.dataset.sentId}.m4a`, btn));
  });

  /* ── 8. Interactive Reading Lens Demo ── */
  const LENS_PRESETS = [
    { text: '今天下雨了，我们在家看书。', unknown: new Set(['们', '书']) },
    { text: '他中文说得很好，也很快。', unknown: new Set(['得', '快']) },
    { text: '明天早上我和妈妈去买茶。', unknown: new Set(['早', '买', '茶']) },
  ];
  let lensIndex = 0;
  let lensUnknown = new Set(LENS_PRESETS[0].unknown);
  const lensTextEl = document.getElementById('lens-text');
  const lensFill = document.getElementById('lens-meter-fill');
  const lensCov = document.getElementById('lens-coverage');
  const lensRem = document.getElementById('lens-remaining');
  const lensQueue = document.getElementById('lens-queue');

  function renderLens() {
    if (!lensTextEl) return;
    const preset = LENS_PRESETS[lensIndex];
    const chars = Array.from(preset.text);
    const hanChars = chars.filter((c) => /[\u4e00-\u9fff]/.test(c));
    const unknownList = [];
    const seen = new Set();

    lensTextEl.innerHTML = '';
    chars.forEach((ch) => {
      if (!/[\u4e00-\u9fff]/.test(ch)) {
        const s = document.createElement('span');
        s.textContent = ch;
        lensTextEl.appendChild(s);
        return;
      }
      const isNew = lensUnknown.has(ch);
      if (isNew && !seen.has(ch)) { seen.add(ch); unknownList.push(ch); }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lens-char${isNew ? ' new' : ''}`;
      btn.textContent = ch;
      btn.setAttribute('aria-pressed', String(!isNew));
      btn.addEventListener('click', () => {
        if (lensUnknown.has(ch)) lensUnknown.delete(ch);
        else lensUnknown.add(ch);
        renderLens();
      });
      lensTextEl.appendChild(btn);
    });

    const knownCount = hanChars.filter((c) => !lensUnknown.has(c)).length;
    const pct = hanChars.length ? Math.round((knownCount / hanChars.length) * 100) : 100;
    lensFill.style.width = `${pct}%`;
    lensCov.innerHTML = `<strong>${knownCount} / ${hanChars.length}</strong> you can read · ${pct}%`;
    lensRem.innerHTML = `<strong>${unknownList.length}</strong> new to you`;
    lensQueue.innerHTML = unknownList.length
      ? `Next lesson: ${unknownList.map((c) => `<span lang="zh-Hans">${c}</span>`).join('')}`
      : '<strong>100% readable!</strong> You know every character in this passage.';
  }

  document.querySelectorAll('.lens-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      lensIndex = Number(btn.dataset.lensPreset) || 0;
      lensUnknown = new Set(LENS_PRESETS[lensIndex].unknown);
      document.querySelectorAll('.lens-preset').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      renderLens();
    }, { signal });
  });
  renderLens();

  if (saved) {
    if (typeof saved.rate === 'number' && saved.rate !== rate) { rate = saved.rate; syncRateButtons(); }
    if (typeof saved.beatIdx === 'number' && saved.beatIdx > 0 && charStage) setBeat(saved.beatIdx, false);
    if (typeof saved.storyBeat === 'number' && saved.storyBeat > 0) setStoryBeat(saved.storyBeat);
  }

  getStateFn = () => ({ beatIdx, storyBeat: activeStoryBeat, rate });
  activeCleanup = () => {
    stopAudio();
    if (navTimer) clearTimeout(navTimer);
    observers.forEach((o) => o.disconnect());
    ac.abort();
  };
  }

  window.__c101MountHome = mountHome;
  window.__c101UnmountHome = () => { if (activeCleanup) { activeCleanup(); activeCleanup = null; } };
  window.__c101GetHomeState = () => getStateFn();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountHome());
  else mountHome();
})();
