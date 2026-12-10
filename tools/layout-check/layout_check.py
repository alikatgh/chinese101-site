#!/usr/bin/env python3
"""Layout regression check for the Chinese 101 marketing site (EN / ES / VI).

Serves the site folder locally, loads every page at 5 viewports in headless Chrome and
fails (exit 1) on: wrapped nav/buttons/chips/tabs/switcher, horizontal page overflow,
clipped text, text overflowing its control, overlapping header items, and untranslated
English leaking into ES / VI pages (leaks are reported as warnings unless --strict-leaks).

Usage: python3 tools/layout-check/layout_check.py [--site .] [--base URL] [--out DIR] [--shots] [--strict-leaks]
Needs: pip install playwright, and google-chrome (or set CHROME=/path).
"""
import argparse, functools, http.server, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PROBE = (HERE / 'layout_probe.js').read_text()
LEAK = (HERE / 'layout_leak.js').read_text()
STRESS = (HERE / 'layout_stress.js').read_text()
VIEWPORTS = [('1440', 1440, 900), ('1280', 1280, 800), ('1024', 1024, 768), ('768', 768, 1024), ('390', 390, 844), ('320', 320, 640)]

def serve(root):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k): pass
    h = functools.partial(Quiet, directory=str(root))
    class Q(http.server.ThreadingHTTPServer):
        def handle_error(self, *a): pass
    s = Q(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s

def pages(root):
    out = []
    for p in sorted(Path(root).rglob('index.html')):
        rel = p.parent.relative_to(root).as_posix()
        if rel.startswith(('.git', 'assets', 'node_modules')): continue
        url = '/' if rel == '.' else '/' + rel + '/'
        lang = 'es' if url.startswith('/es/') else 'vi' if url.startswith('/vi/') else 'en'
        out.append((lang, url))
    return out

def chrome_path():
    # CHROME env wins; else the system Chrome if present; else Playwright's own Chromium (CI: `playwright install chromium`).
    if os.environ.get('CHROME'): return os.environ['CHROME']
    return '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--site', default=str(HERE.parent.parent), help='site root (default: repo root)')
    ap.add_argument('--base')
    ap.add_argument('--out', default=os.path.join(os.environ.get('TMPDIR', '/tmp'), 'c101-layout-check'))
    ap.add_argument('--shots', action='store_true', help='save a screenshot of every failing page/viewport')
    ap.add_argument('--strict-leaks', action='store_true')
    ap.add_argument('--stress', action='store_true', help='pseudo-localise: lengthen every label ~35%% to find layouts that only just fit')
    ap.add_argument('--only', help='comma separated url prefixes')
    a = ap.parse_args()
    root = Path(a.site).resolve()
    srv = None
    base = a.base
    if not base:
        srv = serve(root); base = f'http://127.0.0.1:{srv.server_address[1]}'
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    plist = pages(root)
    if a.only: plist = [x for x in plist if any(x[1].startswith(o) for o in a.only.split(','))]
    report, fails, leaks = [], 0, 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=chrome_path(), args=['--no-sandbox'])
        for lang, url in plist:
            for vname, w, h in VIEWPORTS:
                ctx = b.new_context(viewport={'width': w, 'height': h}, locale={'en': 'en-US', 'es': 'es-ES', 'vi': 'vi-VN'}[lang], is_mobile=w < 700, has_touch=w < 700)
                pg = ctx.new_page()
                try:
                    pg.goto(base + url, wait_until='load', timeout=30000)
                    pg.wait_for_timeout(500)
                    if a.stress: pg.evaluate(STRESS); pg.wait_for_timeout(150)
                    issues = pg.evaluate(PROBE)
                    lk = pg.evaluate(LEAK, lang) if lang != 'en' and not a.stress else []
                except Exception as e:
                    issues, lk = [{'type': 'load-error', 'error': str(e)[:200]}], []
                for i in issues: i.update(lang=lang, url=url, viewport=vname)
                if issues:
                    fails += len(issues)
                    if a.shots:
                        pg.screenshot(path=str(out / f"FAIL-{lang}-{url.strip('/').replace('/', '_') or 'home'}-{vname}.png"))
                if lk: leaks += 1
                report.append({'lang': lang, 'url': url, 'viewport': vname, 'issues': issues, 'leaks': lk})
                ctx.close()
        b.close()
    (out / 'report.json').write_text(json.dumps(report, indent=1, ensure_ascii=False))
    for r in report:
        for i in r['issues']:
            print(f"FAIL [{r['lang']}] {r['url']} @{r['viewport']}: " + json.dumps({k: v for k, v in i.items() if k not in ('lang', 'url', 'viewport')}, ensure_ascii=False))
        if r['leaks']:
            print(f"{'FAIL' if a.strict_leaks else 'WARN'} [{r['lang']}] {r['url']} @{r['viewport']}: untranslated? {r['leaks'][:6]}")
            if a.strict_leaks: fails += 1
    print(f"\n{len(plist)} pages x {len(VIEWPORTS)} viewports: {fails} layout failures, {leaks} page-viewports with possible English leaks")
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
