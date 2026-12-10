# Layout check (EN / ES / VI x 6 widths)

Run before every push to `main` (it takes ~2 minutes):

    pip install playwright && python3 -m playwright install chromium   # once (or set CHROME=/path/to/chrome)
    python3 tools/layout-check/layout_check.py --shots

It serves the repo locally, opens every page at 1440, 1280, 1024, 768, 390 and 320 px, and exits 1 if it finds:

* nav / header / language-switch / tab / chip / button labels that wrap onto a second line
* horizontal page overflow, text clipped by its box, text spilling out of a button or brand
* overlapping header items, or a header that grew unreasonably tall
* English copy leaking into the ES / VI pages (warning; `--strict-leaks` makes it fail)

`--shots` saves a screenshot of every failing page/width to `--out` (default `$TMPDIR/c101-layout-check`).
Design notes: header links collapse into the Menu button automatically (CSS breakpoint 1120px plus a JS guard in
`assets/site-2026/home.js`) so a longer translation can never wrap the header.
