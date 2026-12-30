# Status

- **State:** `v1.1.0` shipped to `main` with live Subject Line Tester, Filter Customizer (custom label, excluded senders, 7 languages, category packs), Thunderbird `msgFilterRules.dat` export, visual 3-step safety checklist, GitHub issue templates, `CHANGELOG.md`, and static SVG/PNG favicons.
- **In Progress:** None.
- **Next Action:** Review any user-reported missed emails or false positives from `.github/ISSUE_TEMPLATE/` and update `keywords/policy-keywords.json`, then run `python3 scripts/build.py && python3 scripts/test_filters.py`.
- **Key Files:** `keywords/policy-keywords.json`, `scripts/build.py`, `scripts/test_filters.py`, `site/index.html`, `site/style.css`, `site/app.js`, `site/favicon.svg`, `CHANGELOG.md`, `.github/ISSUE_TEMPLATE/`.
- **Blockers:** None.
