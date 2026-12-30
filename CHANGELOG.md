# Changelog

All notable changes to `mail-policy-filters` are documented here.

## [1.1.0] — 2026-12-30

### Added
- **Interactive Subject Line Tester** on the website to test any email subject and see the exact match or safety exclusion before importing.
- **Filter Customizer** with live generation for:
  - **Custom folder/label name** (default: `Policy Updates`)
  - **Exclude important senders builder** (e.g. `github.com`, `seb.se`, `skatteverket.se`)
  - **Language toggles**: core `EN` + `SV`, plus opt-in starter packs for **German (`DE`)**, **Norwegian (`NB`)**, **Danish (`DA`)**, **Dutch (`NL`)**, and **French (`FR`)**
  - **Category pack toggles**: *Legal, ToS & Privacy* (on), *GDPR & Subprocessors* (on), and *Marketing "We miss you" & Surveys* (off by default)
- **Thunderbird `msgFilterRules.dat` export** (`dist/thunderbird/` and new Thunderbird tab on the website) with Apple Mail setup note.
- **Visual 3-step Safety & Undo Checklist** (*Day 1: Archive → Week 2: Review → Optional: Trash*).
- **GitHub Issue Templates** for reporting missed emails and false positives (redacted subjects only).
- **Real static favicons** (`site/favicon.svg`, `site/favicon-32.png`, `site/apple-touch-icon.png`).
- **What's New** section on the website linking to this changelog.

## [1.0.0] — 2026-12-30

### Added
- Initial release with EN/SV single-source keyword dictionary, Gmail XML (`<580` char chunks), Proton Mail Sieve, Generic Sieve, Outlook lists, guides, and GitHub Pages site.
- Integrated `OptiLabResearch/web-themes` v1.0.1 appearance menu and deterministic Gmail XML build timestamps.
