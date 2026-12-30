# mail-policy-filters

## Commands
- Build filters & site data: `python3 scripts/build.py`
- Validate & test filters: `python3 scripts/test_filters.py`

## Structure
- `keywords/policy-keywords.json` — single source of truth for EN/SV phrases, paired rules, exclusions, and sources.
- `scripts/build.py` — zero-dependency generator producing `dist/` and `site/data.json`.
- `scripts/test_filters.py` — positive/negative subject tests, Gmail XML length check (<600 chars), Sieve syntax check.
- `dist/` — generated Gmail XML/queries, Proton Sieve, generic Sieve, Outlook lists, plain-text lists.
- `site/` — static GitHub Pages interface (`index.html`, `app.js`, `style.css`, `data.json`).
- `docs/` — `UNSUBSCRIBING.md`, `PROVIDERS.md`, `SOURCES.md`.

## Constraints
- Never edit generated files in `dist/` or `site/data.json` directly — edit `keywords/policy-keywords.json` and run `scripts/build.py`.
- Keep every Gmail filter query under 600 characters (`GMAIL_MAX_LEN = 580`).
- Keep zero external runtime dependencies.
