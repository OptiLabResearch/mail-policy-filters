# mail-policy-filters

A single-source-of-truth collection of **English and Swedish email filters** for archiving or deleting Terms of Service (ToS), Privacy Policy, GDPR, cookie policy, and legal update notifications — plus a practical guide to **bulk unsubscribing** across Gmail, Outlook, and Proton Mail.

**Live site:** <https://optilabresearch.github.io/mail-policy-filters/>

> **Start safe:** Use **Archive (`Policy Updates` label + mark as read)** or **Trash** first — never permanent `discard` on day one. Review caught messages after 1–2 weeks to confirm no important bank, insurance, tax, or price-increase notices slipped in.

## What's Inside

- **Single keyword dictionary** — [`keywords/policy-keywords.json`](keywords/policy-keywords.json)
  - High-signal **exact phrases** in English and Swedish
  - **Paired rules** (change verb **AND** legal noun) to catch new phrasing with fewer false positives
  - **Safety exclusions** for security alerts, 2FA, password resets, invoices, receipts, renewals, price/fee increases, insurance, and tax/Skatteverket notices
- **Generated provider artifacts** (`dist/`, built by [`scripts/build.py`](scripts/build.py))
  - **Gmail:** Ready-to-import XML (`archive` and `trash`) + compact curly-brace queries kept under 580 characters
  - **Proton Mail:** Single combined Sieve scripts (`archive`, `trash`, `discard`) that fit inside Proton Free's 1-filter limit and skip Proton spam
  - **Generic Sieve:** Standards-compliant scripts for Fastmail, Dovecot, Roundcube, Stalwart, Mailbox.org, Migadu
  - **Outlook:** Copy-paste keyword lists and rule setup (`Outlook.com`, New Outlook, Microsoft 365)
  - **Plain text:** `dist/keywords/en.txt` and `dist/keywords/sv.txt`
- **Guides**
  - [`docs/UNSUBSCRIBING.md`](docs/UNSUBSCRIBING.md) — consolidated ChatGPT & Gemini unsubscribe recommendations (built-in managers, third-party tool privacy comparison, self-hosted/AI automation, security rules)
  - [`docs/PROVIDERS.md`](docs/PROVIDERS.md) — step-by-step setup guides for Gmail, Outlook, Proton Mail, Fastmail/generic Sieve, Apple Mail, and Thunderbird
  - [`docs/SOURCES.md`](docs/SOURCES.md) — attribution for every source and community filter merged into this repo
- **Interactive web page** — [`site/index.html`](site/index.html) (deployed to GitHub Pages) to browse, search, copy, and download filters in one click.

## Quick Start

| Provider | Recommended file | Action |
|---|---|---|
| **Gmail** | [`dist/gmail/gmail-policy-archive.xml`](dist/gmail/gmail-policy-archive.xml) | Settings → See all settings → Filters and Blocked Addresses → Import filters |
| **Proton Mail** | [`dist/proton/policy-updates-archive.sieve`](dist/proton/policy-updates-archive.sieve) | Settings → All settings → Proton Mail → Filters → Add sieve filter |
| **Outlook** | [`dist/outlook/outlook-rules.md`](dist/outlook/outlook-rules.md) | Settings → Mail → Rules → Add new rule → Subject includes |
| **Fastmail / Dovecot / Sieve** | [`dist/sieve/generic-archive.sieve`](dist/sieve/generic-archive.sieve) | Paste into your provider's Sieve editor |

*(Trash variants are available alongside each archive variant when you're confident in the matches.)*

## Rebuild & Test

Requires Python 3.9+ (zero third-party dependencies):

```bash
python3 scripts/build.py
python3 scripts/test_filters.py
```

## Contributing

To add an English or Swedish phrase that slipped through:

1. Edit `keywords/policy-keywords.json`.
2. Run `python3 scripts/build.py && python3 scripts/test_filters.py`.
3. Add a test subject in `scripts/test_filters.py` if it's a new pattern or safety edge case.

## License

MIT
