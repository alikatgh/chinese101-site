/* Chinese 101 homepage: header state, mobile menu, preview tabs. */
(() => {
  'use strict';
  const top = document.querySelector('.top');
  const menu = document.querySelector('.menu-btn');
  if (top) {
    const onScroll = () => top.classList.toggle('scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
  }
  // Layout guard: if the header links do not fit on one line (long Vietnamese/Spanish labels, large system fonts,
  // an added language), collapse them into the Menu button instead of letting them wrap onto two lines.
  if (top && menu) {
    const wrap = top.querySelector('.wrap');
    const fit = () => {
      top.classList.remove('compact');
      if (getComputedStyle(menu).display !== 'none') return; // already collapsed by the CSS breakpoint
      if (wrap.scrollWidth > wrap.clientWidth + 1) top.classList.add('compact');
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }
  if (top && menu) {
    menu.addEventListener('click', () => {
      const open = !top.classList.contains('open');
      top.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
    });
    top.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => {
      top.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
    }));
  }
  const list = document.querySelector('[role=tablist]');
  if (list) {
    const tabs = Array.from(list.querySelectorAll('[role=tab]'));
    const select = (tab, focus) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', e => {
        const d = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key];
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  }
})();
