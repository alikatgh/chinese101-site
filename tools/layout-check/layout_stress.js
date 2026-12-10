() => {
  // Pseudo-localisation: make every label ~35% longer (typical EN -> VI/RU/DE growth) to expose layouts that only just fit.
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = []; let n;
  while ((n = w.nextNode())) {
    const p = n.parentElement;
    if (!p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName) || !n.nodeValue.trim() || p.closest('[data-native-preview], .native-preview, .langs, .language-switch, kbd, .skip')) continue;
    nodes.push(n);
  }
  const done = () => window.dispatchEvent(new Event('resize'));
  nodes.forEach(t => { const s = t.nodeValue; const extra = Math.ceil(s.trim().length * 0.35); t.nodeValue = s.replace(/(\S+)(\s*)$/, '$1' + 'ẽ'.repeat(Math.min(extra, 12)) + '$2'); });
  done();
}
