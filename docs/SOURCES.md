# Sources & Attribution

`mail-policy-filters` consolidates English and Swedish keywords, Sieve patterns, and unsubscribe recommendations from the following conversations and community resources:

| Source | URL | What Was Used |
|---|---|---|
| **Gemini conversation (2026-12-30)** | <https://gemini.google.com/> | Built-in subscription managers, privacy comparison of third-party unsubscribe tools, high-signal English & Swedish keyword lists, compact Gmail `{}` syntax, Proton Sieve template. |
| **ChatGPT conversation (2026-12-30)** | <https://chatgpt.com/> | Bulk unsubscribe workflow, Clean Email MCP & self-hosted automation options (n8n, Proton Bridge, Python), archive-first testing advice, paired change-verb × legal-noun idea. |
| **richstokes Proton Mail T&C Gist** | <https://gist.github.com/richstokes/500b2ae03cb636a6de7f51d26525b195> | Two-group Sieve matching (change verbs AND legal nouns) with Proton spam-threshold skip, plus `amend`/`modify`/`revise`/`msa`/`aup`/`dpa`/`eula` terms. |
| **kguzek Gmail Policy Update Filter Gist** | <https://gist.github.com/kguzek/38e8207d63fb4f201c35c8d6e42bb15d> | Curly-brace two-group Gmail syntax, sender exclusion pattern (`-{notifications@github.com}`), and *Never send to Spam* recommendation. |
| **openjck/sieve-filter-terms-of-use** | <https://github.com/openjck/sieve-filter-terms-of-use> | Sieve layout with Proton spam skip, `account agreement`/`legal agreement`, and `renew` exclusion. |
| **Nikita Savchenko — Gmail Filter for T&Cs** | <https://nikitaeverywhere.com/posts/gmail-filter-terms-and-conditions-emails/> | Practical *Skip Inbox + Mark as Read + Categorize/Label* workflow. |
| **raineorshine/sieve-builder** | <https://github.com/raineorshine/sieve-builder> | Documented the ~600-character Gmail filter query reliability limit. |

## Deliberate Adjustments

- **`fee` omitted as a change trigger** (present in `kguzek`'s personal filter): omitted so fee/price increases remain visible in your inbox.
- **`action required` omitted as a standalone trigger** (present in `richstokes`'s gist): too broad alone and often used by genuine security/payment notices.
- **Generic single words omitted** (`terms`, `policy`, `security`, `account`, `important update`, `villkor`, `avtalsvillkor`): documented in `keywords/policy-keywords.json` under `exclusions.deliberately_omitted_single_words`.
- **Swedish exact phrases, paired rules, and safety exclusions expanded** beyond the original suggestions to cover GDPR, cookies, `sekretesspolicy`, `köpvillkor`, `abonnemangsvillkor`, `personuppgiftsbiträdesavtal`, `underbiträden`, `skatteverket`, `bankid`, `prishöjning`, `faktura`, and `kvitto`.
