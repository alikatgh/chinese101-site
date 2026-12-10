(lang) => {
  // English function words that should not appear in a translated page's visible copy.
  const EN = /\b(the|and|with|your|you|for|from|this|that|are|is|not|learn|start|get|free|how|what|new|more|about|read|reading|support|help|terms|privacy|download|join|try)\b/gi;
  const ES_OK = /\b(no|are|con|para)\b/i;
  const out = [];
  const KEEP = /^(Reading Lens|Android|iPhone|iPad|Premium|Chinese 101|Google Play|App Store|Blog|Aulenor|Pinyin|CC[- ].*|OpenMoji|.*\bRSS\b.*)$/i;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; const seen = new Set();
  while ((n = w.nextNode())) {
    const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) continue;
    if (p.closest('[lang=zh-Hans],[lang=en],[data-native-preview],script,style,[translate=no],.native-preview')) continue;
    const r = p.getBoundingClientRect(); if (!r.width || getComputedStyle(p).visibility === 'hidden') continue;
    const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t.length < 4 || KEEP.test(t)) continue;
    const m = t.match(EN); if (!m) continue;
    const words = t.split(' ').length;
    if (m.length >= 2 || (words <= 4 && m.length >= 1 && /^[A-Za-z' ,.!?&-]+$/.test(t))) {
      if (!seen.has(t)) { seen.add(t); out.push(t.slice(0, 90)); }
    }
  }
  return out;
}
