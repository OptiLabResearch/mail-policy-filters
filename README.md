# mail-policy-filters

Silence Terms of Service, Privacy Policy, GDPR, cookie policy, and legal update emails — **safely and without giving any third-party app access to your inbox**.

Built from a single keyword dictionary in **7 languages** (`EN` & `SV` full + `DE`, `NB`, `DA`, `NL`, `FR` starter packs), compiled into ready-to-import filters for **Gmail, Proton Mail, Outlook, Generic Sieve, and Thunderbird** — plus a practical guide to **bulk unsubscribing**.

**Live site (test subjects & customize filters):** <https://optilabresearch.github.io/mail-policy-filters/>

> **Start safe:** Use **Archive (`Policy Updates` label + mark as read)** for 1–2 weeks before switching to **Trash**. Never start with permanent `discard`. Revert anytime by disabling or deleting the filter.

## Quick Start

| Provider | Recommended file | Setup |
|---|---|---|
| **Gmail** | [`dist/gmail/gmail-policy-archive.xml`](dist/gmail/gmail-policy-archive.xml) | Settings → See all settings → Filters and Blocked Addresses → Import filters |
| **Proton Mail** | [`dist/proton/policy-updates-archive.sieve`](dist/proton/policy-updates-archive.sieve) | Settings → All settings → Proton Mail → Filters → Add sieve filter |
| **Outlook** | [`dist/outlook/outlook-rules.md`](dist/outlook/outlook-rules.md) | Settings → Mail → Rules → Add new rule → Subject includes |
| **Fastmail / Dovecot / Sieve** | [`dist/sieve/generic-archive.sieve`](dist/sieve/generic-archive.sieve) | Paste into your provider's Sieve editor |
| **Thunderbird** | [`dist/thunderbird/msgFilterRules-archive.dat`](dist/thunderbird/msgFilterRules-archive.dat) | Place inside your account's `ImapMail/` or `Mail/` folder while Thunderbird is closed |

*(Want custom languages, category packs, folder label, or excluded senders? Generate them in one click on the [live site](https://optilabresearch.github.io/mail-policy-filters/). Trash variants are available alongside every archive file.)*

## What's Inside

- **Interactive web app** (`site/`, deployed to GitHub Pages)
  - **Live Subject Line Tester** — paste any subject to verify whether it matches, is protected by a safety exclusion, or stays in Inbox
  - **Filter Customizer** — toggle languages (`EN`, `SV`, `DE`, `NB`, `DA`, `NL`, `FR`), category packs (*Legal/ToS*, *GDPR/Subprocessors*, optional *Marketing/Surveys*), custom folder/label name, and excluded sender domains
  - **One-click copy & download** for Gmail XML (`<580`-char parallel chunks), Proton Sieve (fits Proton Free's 1-filter limit), Generic Sieve, Outlook lists + exclusions, and Thunderbird `msgFilterRules.dat`
  - **Appearance menu** powered by [`OptiLabResearch/web-themes`](https://github.com/OptiLabResearch/web-themes) (light/dark/system, color themes, styles)
- **Single source of truth** — [`keywords/policy-keywords.json`](keywords/policy-keywords.json) (`v1.1.0`)
  - High-signal exact phrases and paired rules (change verb **AND** legal noun)
  - Safety exclusions for security alerts, 2FA, password resets, invoices, receipts, renewals, price/fee increases, insurance, and tax notices (`Skatteverket`, `BankID`, etc.)
- **Guides & history**
  - [`docs/UNSUBSCRIBING.md`](docs/UNSUBSCRIBING.md) — built-in subscription managers, third-party tool privacy comparison, self-hosted automation
  - [`docs/PROVIDERS.md`](docs/PROVIDERS.md) — step-by-step setup for Gmail, Outlook, Proton Mail, Sieve, Apple Mail, and Thunderbird
  - [`docs/SOURCES.md`](docs/SOURCES.md) — attribution for every source and community filter merged here
  - [`docs/DESIGN.md`](docs/DESIGN.md) — design brief and `web-themes` token architecture
  - [`CHANGELOG.md`](CHANGELOG.md) — release history

## When to Use Something Else

- For regular promotional newsletters, use your provider's built-in **Manage subscriptions / Newsletters** view first (see [`docs/UNSUBSCRIBING.md`](docs/UNSUBSCRIBING.md)).
- This repo filters by **subject line only** (required for Proton Mail's end-to-end encryption).

## Rebuild & Test

Requires Python 3.9+ (zero third-party dependencies):

```bash
python3 scripts/build.py
python3 scripts/test_filters.py
```

`scripts/build.py` produces deterministic outputs (no timestamp churn when `keywords/policy-keywords.json` is unchanged).

## Contributing & Feedback

- **Missed a policy email?** Open a [Missed Policy Email issue](https://github.com/OptiLabResearch/mail-policy-filters/issues/new?template=missed-email.yml) *(redacted subject line only)*.
- **Important email wrongly caught?** Open a [False Positive issue](https://github.com/OptiLabResearch/mail-policy-filters/issues/new?template=false-positive.yml) *(redacted subject line only)*.
- **Want to add phrases directly?** Edit `keywords/policy-keywords.json`, run `python3 scripts/build.py && python3 scripts/test_filters.py`, and add a test case in `scripts/test_filters.py`.

## License

[MIT](LICENSE)
