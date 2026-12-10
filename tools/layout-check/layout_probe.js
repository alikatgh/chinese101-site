() => {
  const issues = [];
  const vw = document.documentElement.clientWidth;
  const short = el => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    if (el.classList.length) s += '.' + [...el.classList].slice(0, 3).join('.');
    return s;
  };
  const txt = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const visible = el => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && el.getClientRects().length > 0;
  };
  // number of distinct text lines inside an element
  const lines = el => {
    // count distinct lines of TEXT only (icons/images stacked above a label are not a wrapped label)
    const tops = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        const mid = Math.round(r.top + r.height / 2);
        if (!tops.some(t => Math.abs(t - mid) < r.height * 0.5)) tops.push(mid);
      }
    }
    return tops.length;
  };
  // 1. controls that must stay on one line
  const single = 'header a, header button, nav a, nav button, .nav a, .langs a, .language-switch a, .menu-btn, .btn, .button, .btn-primary, .btn-ghost, .offer-btn, .pill, .chip, .badge, .status-chip, .tab, .tabbar a, .tabbar button, .side a, .side button, .sidebar a, .sidebar button, .brand, label.btn, .side-item span, .tab span, .preset,  .glyph-btn, .quiet-btn, .back-btn, .row-link, .tile-cta, .plan-price, .wordmark, .brand-mark, .avatar-opt, .stat-num, .goal-num, .lesson-num';
  const seen = new Set();
  document.querySelectorAll(single).forEach(el => {
    if (el.closest('[data-native-preview], .native-preview, .np-root, [class^=np-], [class*=" np-"]')) return; // embedded app mock-up: icon-over-label tab bars are intentional
    if (seen.has(el) || !visible(el) || !txt(el)) return;
    seen.add(el);
    const n = lines(el);
    let par = 0; if (el.parentElement) { const pcs = getComputedStyle(el.parentElement); par = el.parentElement.getBoundingClientRect().width - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight); }
    const cs0 = getComputedStyle(el);
    // a block/flex button that fills its container may wrap a long label (normal on a phone); nav, tabs and switcher links never may
    const fullWidthButton = /(^|\s)(btn|button|offer-btn|status-chip|btn-primary|btn-ghost)(\s|$)/.test(el.className) && (el.getBoundingClientRect().width >= par * 0.85 || vw <= 480);
    if (n > 1 && !fullWidthButton) issues.push({ type: 'wrap', sel: short(el), text: txt(el), lines: n, w: Math.round(el.getBoundingClientRect().width) });
  });
  // 2. page-level horizontal overflow + offenders
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > vw + 1) {
    const off = [];
    document.querySelectorAll('body *').forEach(el => {
      if (!visible(el)) return;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 || r.left < -1) {
        // skip if inside a scroll container that clips it
        let p = el.parentElement, clipped = false;
        while (p && p !== document.body) { const o = getComputedStyle(p); if (/(hidden|auto|scroll|clip)/.test(o.overflowX) && p.getBoundingClientRect().right <= vw + 1) { clipped = true; break; } p = p.parentElement; }
        if (!clipped && getComputedStyle(el).position !== 'fixed') off.push(short(el) + ' [' + Math.round(r.left) + '..' + Math.round(r.right) + '] "' + txt(el).slice(0, 30) + '"');
      }
    });
    issues.push({ type: 'page-overflow', scrollWidth: sw, clientWidth: vw, offenders: off.slice(0, 5) });
  }
  // 3. clipped / truncated text in controls, headings, cards
  document.querySelectorAll('h1,h2,h3,h4,button,a,.btn,.pill,.chip,.badge,[role=tab],label,li,p,span,strong').forEach(el => {
    if (!visible(el) || !txt(el)) return;
    const cs = getComputedStyle(el);
    const clipX = /(hidden|clip)/.test(cs.overflowX), clipY = /(hidden|clip)/.test(cs.overflowY);
    const isCtl = /^(H1|H2|H3|H4|BUTTON|LABEL)$/.test(el.tagName) || el.matches('.btn,.chip,.pill,.tab,.side-item,[role=tab],.focus-title,.page-head *');
    if (clipX && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && (cs.textOverflow !== 'ellipsis' || isCtl))
      issues.push({ type: 'clipped-x', sel: short(el), text: txt(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, ellipsis: cs.textOverflow === 'ellipsis' });
    if (clipY && el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0 && !/^(textarea)$/i.test(el.tagName))
      issues.push({ type: 'clipped-y', sel: short(el), text: txt(el), scrollHeight: el.scrollHeight, clientHeight: el.clientHeight });
    if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 2)
      issues.push({ type: 'line-clamp-truncated', sel: short(el), text: txt(el) });
  });
  // 4. text overflowing its own box (child wider than a non-scrolling parent)
  document.querySelectorAll('button, .btn, .button, a.offer-btn, .pill, .chip, .badge, .status-chip, [role=tab], .nav a, .langs a, .brand').forEach(el => {
    if (el.closest('[data-native-preview], .native-preview, .atlas-cell')) return;
    if (!visible(el) || !txt(el)) return;
    const r = el.getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(el);
    const rr = rg.getBoundingClientRect();
    if (rr.width > r.width + 2 || rr.right > r.right + 2)
      issues.push({ type: 'text-overflows-box', sel: short(el), text: txt(el), box: Math.round(r.width), text_w: Math.round(rr.width) });
  });
  // 5. overlapping siblings in header / nav / tab bars / switchers
  document.querySelectorAll('header, nav, .nav, .langs, .tabs, .tabbar, .sidebar, .side, .wrap > *').forEach(c => {
    if (!visible(c)) return;
    const kids = [...c.children].filter(k => visible(k) && getComputedStyle(k).display !== 'inline' && k.getClientRects().length === 1 && !k.classList.contains('skip') && getComputedStyle(k).position !== 'absolute' && getComputedStyle(k).position !== 'fixed');
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 3 && oy > 3) issues.push({ type: 'overlap', parent: short(c), a: short(kids[i]) + ' "' + txt(kids[i]).slice(0, 20) + '"', b: short(kids[j]) + ' "' + txt(kids[j]).slice(0, 20) + '"', ox: Math.round(ox), oy: Math.round(oy) });
    }
  });
  // 6. header taller than expected (wrapped nav pushing content)
  const hdr = document.querySelector('body > header, header.top, .site-header, .topbar');
  if (hdr && visible(hdr)) { const h = hdr.getBoundingClientRect().height; if (h > (vw >= 768 ? 180 : 300)) issues.push({ type: 'header-too-tall', height: Math.round(h) }); }
  return issues;
}
