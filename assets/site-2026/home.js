/* Chinese 101 flagship homepage: sticky nav, live Calligrapher's Desk, 4-Tone Studio audio, interactive Reading Lens, art gallery audio, and preview tabs. */
(() => {
  'use strict';

  const MEDIA_BASE = 'https://app.chinese.aulenor.com/data/media';

  // 1. Sticky header & mobile menu
  const top = document.querySelector('.top');
  const menu = document.querySelector('.menu-btn');
  if (top) {
    const onScroll = () => top.classList.toggle('scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (top && menu) {
    menu.addEventListener('click', () => {
      const open = !top.classList.contains('open');
      top.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
    });
    top.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => {
      top.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
    }));
  }

  // 2. Shared bulletproof universal .m4a studio audio player
  let activeAudio = null;
  let activeEl = null;
  let activeRaf = null;
  let rate = 1;

  function stopAudio() {
    if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = null; }
    if (activeAudio) {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      try { activeAudio.pause(); } catch {}
      try { activeAudio.removeAttribute('src'); activeAudio.load(); } catch {}
      activeAudio = null;
    }
    if (activeEl) {
      activeEl.classList.remove('playing');
      activeEl = null;
    }
  }

  function playStudioSlug(slug, triggerEl, onProgress) {
    if (activeEl === triggerEl && activeAudio) {
      stopAudio();
      return;
    }
    stopAudio();
    const audio = new Audio(`${MEDIA_BASE}/syllables/${slug}.m4a`);
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    activeAudio = audio;
    activeEl = triggerEl || null;
    if (activeEl) activeEl.classList.add('playing');

    const cleanup = () => {
      if (activeAudio !== audio) return;
      stopAudio();
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;

    if (onProgress) {
      const tick = () => {
        if (activeAudio !== audio) return;
        const dur = audio.duration && isFinite(audio.duration) ? audio.duration : 0.7;
        onProgress(Math.max(0, Math.min(1, audio.currentTime / Math.max(0.15, dur))));
        if (!audio.paused && !audio.ended) activeRaf = requestAnimationFrame(tick);
      };
      audio.onplaying = () => { activeRaf = requestAnimationFrame(tick); };
    }
    audio.play().catch(cleanup);
  }

  // 3. Hero Interactive 60-Second Sentence Challenge (今 + 天 + 下 + 雨 + 了 -> 今天下雨了!)
  const DESK_ORDER = ['今', '天', '下', '雨', '了'];
  const DESK_DATA = {
    '今': {
      py: 'jīn', slug: 'jin1', toneName: '1st · high',
      path: 'M 5 6 L 53 6',
      art: `${MEDIA_BASE}/art/4eca.webp`,
      alt: 'Sunlit hourglass caught at the present moment — memory illustration for 今 (now)',
      en: 'now · today',
      story: 'A sunlit hourglass caught right at the glowing present moment beneath a roof peak.',
      parts: [['今', 'this moment']],
      nextLabel: 'Next character: 天 (sky) →',
    },
    '天': {
      py: 'tiān', slug: 'tian1', toneName: '1st · high',
      path: 'M 5 6 L 53 6',
      art: `${MEDIA_BASE}/art/5929.webp`,
      alt: 'Person stretching arms wide beneath an immense sky — memory illustration for 天 (sky)',
      en: 'sky · day',
      story: 'One vast horizon (一) stretching above a person standing wide (大) — together 今天 = today!',
      parts: [['一', 'one'], ['大', 'big']],
      nextLabel: 'Next character: 下 (fall) →',
    },
    '下': {
      py: 'xià', slug: 'xia4', toneName: '4th · falling',
      path: 'M 5 6 Q 28 11 53 20',
      art: `${MEDIA_BASE}/art/4e0b.webp`,
      alt: 'Crimson autumn leaf falling below a branch — memory illustration for 下 (down)',
      en: 'down · fall',
      story: 'A horizontal branch (一) with a mark pointing downward below it — down, fall.',
      parts: [['一', 'top bar'], ['卜', 'below']],
      nextLabel: 'Next character: 雨 (rain) →',
    },
    '雨': {
      py: 'yǔ', slug: 'yu3', toneName: '3rd · dipping',
      path: 'M 5 14 Q 18 21 30 20 T 53 9',
      art: `${MEDIA_BASE}/art/96e8.webp`,
      alt: 'Cloud with falling raindrops — memory illustration for 雨 (rain)',
      en: 'rain',
      story: 'A wide sky cloud framing four clean falling raindrops — picture and character are literally one.',
      parts: [['雨', 'rain radical']],
      nextLabel: 'Last character: 了 (happened) →',
    },
    '了': {
      py: 'le', slug: 'le5', toneName: 'Neutral',
      path: 'M 5 12 L 53 13',
      art: `${MEDIA_BASE}/art/4e86.webp`,
      alt: 'Ink brush arc closing a page with golden spark — memory illustration for 了 (happened)',
      en: 'completed · happened',
      story: 'One crisp brush hook turning the page — it turns an action into something that happened.',
      parts: [['了', 'completed']],
      nextLabel: 'Read the full sentence: 今天下雨了 →',
    },
  };

  let currentDeskChar = '今';
  let inPayoff = false;
  const deskCharView = document.getElementById('desk-char-view');
  const deskPayoffView = document.getElementById('desk-payoff-view');
  const deskCrumbLabel = document.getElementById('desk-crumb-label');
  const deskSquare = document.getElementById('desk-square');
  const deskArt = document.getElementById('desk-art');
  const deskHan = document.getElementById('desk-han');
  const deskPy = document.getElementById('desk-py');
  const deskTonePath = document.getElementById('desk-tone-path');
  const deskToneBead = document.getElementById('desk-tone-bead');
  const deskToneName = document.getElementById('desk-tone-name');
  const deskEn = document.getElementById('desk-en');
  const deskStory = document.getElementById('desk-story');
  const deskEq = document.getElementById('desk-eq');
  const deskArtToggle = document.getElementById('desk-art-toggle');
  const deskAudioBtn = document.getElementById('desk-audio-btn');
  const deskRateBtn = document.getElementById('desk-rate-btn');
  const deskNextBtn = document.getElementById('desk-next-btn');
  const deskModeToggle = document.getElementById('desk-mode-toggle');
  const deskSentenceBtn = document.getElementById('desk-sentence-btn');
  const deskKaraoke = document.getElementById('desk-karaoke');
  const deskWin = document.getElementById('desk-win');
  const deskQuiz = document.getElementById('desk-quiz');

  function showPayoff(autoplay) {
    inPayoff = true;
    if (deskCharView) deskCharView.hidden = true;
    if (deskPayoffView) deskPayoffView.hidden = false;
    if (deskCrumbLabel) deskCrumbLabel.textContent = 'Payoff · Read your first sentence!';
    if (deskModeToggle) deskModeToggle.textContent = '← Review the 5 characters';
    document.querySelectorAll('.desk-pick').forEach((btn) => btn.setAttribute('aria-selected', 'false'));
    if (autoplay) playPayoffSentence();
  }

  function playPayoffSentence() {
    if (!deskSentenceBtn || !deskKaraoke) return;
    stopAudio();
    const spans = Array.from(deskKaraoke.querySelectorAll('span'));
    const clearSpoken = () => spans.forEach((s) => s.classList.remove('spoken'));
    const audio = new Audio(`${MEDIA_BASE}/sentences/jintian_xiayu_le.m4a`);
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    activeAudio = audio;
    activeEl = deskSentenceBtn;
    deskSentenceBtn.classList.add('playing');
    const cleanup = () => {
      if (activeAudio !== audio) return;
      clearSpoken();
      stopAudio();
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    audio.onplaying = () => {
      const tick = () => {
        if (activeAudio !== audio) return;
        const dur = audio.duration && isFinite(audio.duration) ? audio.duration : 1.5;
        const idx = Math.min(spans.length - 1, Math.floor((audio.currentTime / Math.max(0.2, dur)) * spans.length));
        spans.forEach((s, i) => s.classList.toggle('spoken', i === idx));
        if (!audio.paused && !audio.ended) activeRaf = requestAnimationFrame(tick);
      };
      activeRaf = requestAnimationFrame(tick);
    };
    audio.play().catch(cleanup);
  }

  function renderDesk(han, autoplay) {
    const item = DESK_DATA[han];
    if (!item || !deskHan) return;
    inPayoff = false;
    if (deskCharView) deskCharView.hidden = false;
    if (deskPayoffView) deskPayoffView.hidden = true;
    if (deskModeToggle) deskModeToggle.textContent = 'Jump straight to sentence payoff →';
    currentDeskChar = han;
    const stepNum = DESK_ORDER.indexOf(han) + 1;
    if (deskCrumbLabel) deskCrumbLabel.textContent = `Step ${stepNum} of 5 · Unlock a real sentence`;
    deskHan.textContent = han;
    deskArt.src = item.art;
    deskArt.alt = item.alt;
    deskPy.textContent = item.py;
    deskTonePath.setAttribute('d', item.path);
    deskToneName.textContent = item.toneName;
    deskEn.textContent = item.en;
    deskStory.textContent = item.story;
    if (deskNextBtn) deskNextBtn.textContent = item.nextLabel;

    deskEq.innerHTML = item.parts
      .map((p, i) => `${i > 0 ? '<span class="eq-op">+</span>' : ''}<span class="eq-tile"><b lang="zh-Hans">${p[0]}</b><small>${p[1]}</small></span>`)
      .join('') + `<span class="eq-op">=</span><span class="eq-result" lang="zh-Hans">${han}</span>`;

    document.querySelectorAll('.desk-pick').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.deskChar === han));
    });
    if (autoplay) playDeskAudio();
  }

  function playDeskAudio() {
    const item = DESK_DATA[currentDeskChar];
    if (!item || !deskAudioBtn) return;
    playStudioSlug(item.slug, deskAudioBtn, (p) => {
      if (!deskTonePath || !deskToneBead || typeof deskTonePath.getTotalLength !== 'function') return;
      const len = deskTonePath.getTotalLength();
      const pt = deskTonePath.getPointAtLength(len * p);
      deskToneBead.setAttribute('cx', pt.x.toFixed(1));
      deskToneBead.setAttribute('cy', pt.y.toFixed(1));
    });
  }

  document.querySelectorAll('.desk-pick').forEach((btn) => {
    btn.addEventListener('click', () => renderDesk(btn.dataset.deskChar, true));
  });
  if (deskNextBtn) {
    deskNextBtn.addEventListener('click', () => {
      const idx = DESK_ORDER.indexOf(currentDeskChar);
      if (idx >= 0 && idx < DESK_ORDER.length - 1) renderDesk(DESK_ORDER[idx + 1], true);
      else showPayoff(true);
    });
  }
  if (deskModeToggle) {
    deskModeToggle.addEventListener('click', () => {
      if (inPayoff) renderDesk('今', false);
      else showPayoff(true);
    });
  }
  if (deskSentenceBtn) deskSentenceBtn.addEventListener('click', playPayoffSentence);
  document.querySelectorAll('.desk-quiz-opt').forEach((opt) => {
    opt.addEventListener('click', () => {
      const ok = opt.dataset.correct === '1';
      opt.classList.add(ok ? 'correct' : 'wrong');
      if (ok && deskWin && deskQuiz) {
        deskQuiz.hidden = true;
        deskWin.hidden = false;
      }
    });
  });
  if (deskArtToggle && deskSquare) {
    const flipArt = () => {
      const on = deskSquare.classList.toggle('art-on');
      deskArtToggle.classList.toggle('on', on);
      deskArtToggle.setAttribute('aria-pressed', String(on));
    };
    deskArtToggle.addEventListener('click', flipArt);
    deskSquare.addEventListener('click', flipArt);
  }
  if (deskAudioBtn) deskAudioBtn.addEventListener('click', playDeskAudio);

  function syncRateButtons() {
    if (deskRateBtn) {
      deskRateBtn.textContent = rate === 0.7 ? '0.7×' : '1×';
      deskRateBtn.classList.toggle('on', rate === 0.7);
      deskRateBtn.setAttribute('aria-pressed', String(rate === 0.7));
    }
    const studioRate = document.getElementById('tone-studio-rate');
    if (studioRate) {
      studioRate.setAttribute('aria-pressed', String(rate === 0.7));
      studioRate.innerHTML = rate === 0.7
        ? 'Speed: <strong>0.7× slow</strong> · Switch to 1×'
        : 'Speed: <strong>1× natural</strong> · Switch to 0.7×';
    }
  }
  if (deskRateBtn) {
    deskRateBtn.addEventListener('click', () => {
      rate = rate === 1 ? 0.7 : 1;
      syncRateButtons();
    });
  }

  // 4. Live 4-Tone Studio Tiles
  const studioRateBtn = document.getElementById('tone-studio-rate');
  if (studioRateBtn) {
    studioRateBtn.addEventListener('click', () => {
      rate = rate === 1 ? 0.7 : 1;
      syncRateButtons();
    });
  }
  document.querySelectorAll('.tone-tile').forEach((tile) => {
    tile.addEventListener('click', () => playStudioSlug(tile.dataset.toneSlug, tile));
  });

  // 5. Art Gallery click-to-hear studio pronunciation
  document.querySelectorAll('.art-card').forEach((card) => {
    card.addEventListener('click', () => playStudioSlug(card.dataset.artSlug, card));
  });

  // 6. Interactive Reading Lens Demo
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
    const seenUnknown = new Set();

    lensTextEl.innerHTML = '';
    chars.forEach((ch) => {
      if (!/[\u4e00-\u9fff]/.test(ch)) {
        const s = document.createElement('span');
        s.textContent = ch;
        lensTextEl.appendChild(s);
        return;
      }
      const isNew = lensUnknown.has(ch);
      if (isNew && !seenUnknown.has(ch)) {
        seenUnknown.add(ch);
        unknownList.push(ch);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lens-char${isNew ? ' new' : ''}`;
      btn.textContent = ch;
      btn.setAttribute('aria-pressed', String(!isNew));
      btn.title = isNew ? `Mark ${ch} as known` : `Mark ${ch} as new`;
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
      document.querySelectorAll('.lens-preset').forEach((b) => {
        b.setAttribute('aria-selected', String(b === btn));
      });
      renderLens();
    });
  });
  renderLens();

  // 7. Mobile Native Preview Tabs (#try)
  const tabList = document.querySelector('#try [role=tablist]');
  if (tabList) {
    const tabs = Array.from(tabList.querySelectorAll('[role=tab]'));
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) {
          e.preventDefault();
          select(tabs[(i + d + tabs.length) % tabs.length], true);
        }
      });
    });
  }
})();
