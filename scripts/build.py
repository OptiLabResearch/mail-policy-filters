#!/usr/bin/env python3
"""Generate ready-to-import email filters from keywords/policy-keywords.json.

Outputs:
  dist/gmail/gmail-policy-archive.xml
  dist/gmail/gmail-policy-trash.xml
  dist/gmail/gmail-queries.md
  dist/proton/policy-updates-archive.sieve
  dist/proton/policy-updates-trash.sieve
  dist/proton/policy-updates-discard.sieve
  dist/sieve/generic-archive.sieve
  dist/sieve/generic-trash.sieve
  dist/outlook/outlook-rules.md
  dist/thunderbird/msgFilterRules-archive.dat
  dist/thunderbird/msgFilterRules-trash.dat
  dist/keywords/<lang>.txt
  site/data.json
"""

from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "keywords" / "policy-keywords.json"
DIST = ROOT / "dist"
SITE = ROOT / "site"

GMAIL_MAX_LEN = 580  # Stay safely below Gmail's ~600-character reliability threshold.
DEFAULT_LABEL = "Policy Updates"


def load_data() -> dict:
    return json.loads(SOURCE.read_text(encoding="utf-8"))


def default_languages(data: dict) -> list[str]:
    langs = data.get("languages")
    if not langs:
        return ["en", "sv"]
    return [code for code, meta in langs.items() if meta.get("default_enabled")]


def dedupe_preserve_order(items: list[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        key = item.casefold().strip()
        if key and key not in seen:
            seen.add(key)
            out.append(item.strip())
    return out


def quote_gmail(phrase: str) -> str:
    return f'"{phrase}"'


def chunk_gmail_or_phrases(phrases: list[str], max_len: int = GMAIL_MAX_LEN) -> list[str]:
    """Split phrases into compact Gmail curly-brace OR groups under max_len chars."""
    chunks: list[str] = []
    current: list[str] = []
    for phrase in phrases:
        token = quote_gmail(phrase)
        candidate = "{" + " ".join(current + [token]) + "}"
        if current and len(candidate) > max_len:
            chunks.append("{" + " ".join(current) + "}")
            current = [token]
        else:
            current.append(token)
    if current:
        chunks.append("{" + " ".join(current) + "}")
    return chunks


def sieve_string_list(items: list[str], indent: str = "    ") -> str:
    escaped = [item.replace("\\", "\\\\").replace('"', '\\"') for item in items]
    inner = f",\n{indent}".join(f'"{e}"' for e in escaped)
    return f"[\n{indent}{inner}\n{indent[:-2]}]"


def build_sieve(
    data: dict,
    *,
    proton: bool,
    mode: str,
    label: str = DEFAULT_LABEL,
    langs: list[str] | None = None,
) -> str:
    selected_langs = langs or default_languages(data)
    exact_all: list[str] = []
    excludes_all: list[str] = []
    for lang in selected_langs:
        exact_all.extend(data["exact_phrases"].get(lang, []))
        excludes_all.extend(data["exclusions"]["subject_exclude"].get(lang, []))
    all_exact = dedupe_preserve_order(exact_all)
    excludes = dedupe_preserve_order(excludes_all)

    if mode == "archive":
        action = f'fileinto "{label}";\n  addflag "\\\\Seen";'
        action_note = f'Move to "{label}" and mark as read (safe starting mode)'
    elif mode == "trash":
        action = 'fileinto "trash";' if proton else 'fileinto "Trash";'
        action_note = "Move to Trash (auto-deleted after ~30 days)"
    elif mode == "discard":
        action = "discard;"
        action_note = "WARNING: Permanently discard without saving to Trash!"
    else:
        raise ValueError(f"Unknown mode: {mode}")

    lines: list[str] = [
        f"# mail-policy-filters v{data['version']} ({data['updated']})",
        f"# Target: {'Proton Mail' if proton else 'Generic Sieve (Fastmail / Dovecot / Roundcube / Stalwart)'}",
        f"# Languages: {', '.join(l.upper() for l in selected_langs)}",
        f"# Mode: {action_note}",
        "#",
        "# Important: Always check matches for 1-2 weeks before switching to Trash or Discard.",
        "# Before using archive mode, create the folder/label named: " + label,
        "",
    ]

    if proton:
        lines += [
            'require ["include", "environment", "variables", "relational", "comparator-i;ascii-numeric", "spamtest", "fileinto", "imap4flags"];',
            "",
            "# Skip messages already classified as spam by Proton",
            'if allof (environment :matches "vnd.proton.spam-threshold" "*",',
            '          spamtest :value "ge" :comparator "i;ascii-numeric" "${1}") {',
            "  return;",
            "}",
            "",
        ]
    else:
        lines += [
            'require ["fileinto", "imap4flags"];',
            "",
        ]

    cmp_clause = ':comparator "i;unicode-casemap" ' if proton else ""

    lines += [
        "# Safety exclusions: skip important financial, security, tax, or renewal subjects",
        f'if header {cmp_clause}:contains "Subject" {sieve_string_list(excludes, "  ")} {{',
        "  stop;",
        "}",
        "",
        f"# Rule 1: High-signal exact phrases ({', '.join(l.upper() for l in selected_langs)})",
        f'if header {cmp_clause}:contains "Subject" {sieve_string_list(all_exact, "  ")} {{',
        f"  {action}",
        "  stop;",
        "}",
        "",
    ]

    rule_num = 2
    for lang in selected_langs:
        paired = data["paired_rules"].get(lang)
        if not paired:
            continue
        change = dedupe_preserve_order(paired["change_terms"])
        legal = dedupe_preserve_order(paired["legal_terms"])
        lines += [
            f"# Rule {rule_num}: Paired {lang.upper()} match (change verb AND legal noun)",
            "if allof (",
            f'  header {cmp_clause}:contains "Subject" {sieve_string_list(change, "    ")},',
            f'  header {cmp_clause}:contains "Subject" {sieve_string_list(legal, "    ")}',
            ") {",
            f"  {action}",
            "  stop;",
            "}",
            "",
        ]
        rule_num += 1

    return "\n".join(lines)


def build_gmail_entries(data: dict, langs: list[str] | None = None) -> list[dict[str, str]]:
    """Return Gmail filter specs (name, subject) all under GMAIL_MAX_LEN."""
    selected_langs = langs or default_languages(data)
    entries: list[dict[str, str]] = []

    for lang in selected_langs:
        phrases = dedupe_preserve_order(data["exact_phrases"].get(lang, []))
        chunks = chunk_gmail_or_phrases(phrases)
        for idx, chunk in enumerate(chunks, 1):
            suffix = f" ({idx}/{len(chunks)})" if len(chunks) > 1 else ""
            entries.append(
                {
                    "name": f"Policy Updates — {lang.upper()} Exact{suffix}",
                    "subject": chunk,
                }
            )

    for lang in selected_langs:
        paired = data["paired_rules"].get(lang)
        if not paired:
            continue
        change = dedupe_preserve_order(paired["change_terms"])
        legal = dedupe_preserve_order(paired["legal_terms"])
        query = "{" + " ".join(quote_gmail(t) for t in change) + "} {" + " ".join(quote_gmail(t) for t in legal) + "}"
        if len(query) <= GMAIL_MAX_LEN:
            entries.append({"name": f"Policy Updates — {lang.upper()} Paired", "subject": query})
        else:
            change_group = "{" + " ".join(quote_gmail(t) for t in change) + "}"
            max_legal_len = GMAIL_MAX_LEN - len(change_group) - 1
            legal_chunks = chunk_gmail_or_phrases(legal, max_len=max(120, max_legal_len))
            for idx, lchunk in enumerate(legal_chunks, 1):
                suffix = f" ({idx}/{len(legal_chunks)})" if len(legal_chunks) > 1 else ""
                entries.append(
                    {
                        "name": f"Policy Updates — {lang.upper()} Paired{suffix}",
                        "subject": f"{change_group} {lchunk}",
                    }
                )

    return entries


def build_gmail_xml(data: dict, mode: str, label: str = DEFAULT_LABEL) -> str:
    updated = data["updated"]
    now = updated if "T" in updated else f"{updated}T00:00:00Z"
    entries = build_gmail_entries(data)
    exclude_example = " ".join(f"-{s}" for s in data["exclusions"]["sender_exclude_examples"][:1])

    xml_entries: list[str] = []
    for idx, entry in enumerate(entries, 1):
        subj = html.escape(entry["subject"], quote=True)
        title = html.escape(entry["name"], quote=True)
        if mode == "archive":
            props = [
                f"\t\t<apps:property name='subject' value='{subj}'/>",
                f"\t\t<apps:property name='from' value='{html.escape(exclude_example, quote=True)}'/>",
                f"\t\t<apps:property name='label' value='{html.escape(label, quote=True)}'/>",
                "\t\t<apps:property name='shouldArchive' value='true'/>",
                "\t\t<apps:property name='shouldMarkAsRead' value='true'/>",
                "\t\t<apps:property name='shouldNeverSpam' value='true'/>",
            ]
        elif mode == "trash":
            props = [
                f"\t\t<apps:property name='subject' value='{subj}'/>",
                f"\t\t<apps:property name='from' value='{html.escape(exclude_example, quote=True)}'/>",
                "\t\t<apps:property name='shouldTrash' value='true'/>",
            ]
        else:
            raise ValueError(f"Unknown Gmail mode: {mode}")

        xml_entries.append(
            "\n".join(
                [
                    "\t<entry>",
                    "\t\t<category term='filter'></category>",
                    f"\t\t<title>{title}</title>",
                    f"\t\t<id>tag:mail.google.com,2008:filter:mpf-{mode}-{idx}</id>",
                    f"\t\t<updated>{now}</updated>",
                    "\t\t<content></content>",
                    *props,
                    "\t</entry>",
                ]
            )
        )

    return "\n".join(
        [
            "<?xml version='1.0' encoding='UTF-8'?>",
            "<feed xmlns='http://www.w3.org/2005/Atom' xmlns:apps='http://schemas.google.com/apps/2006'>",
            "\t<title>Mail Policy Filters</title>",
            "\t<id>tag:mail.google.com,2008:filters:mail-policy-filters</id>",
            f"\t<updated>{now}</updated>",
            *xml_entries,
            "</feed>",
            "",
        ]
    )


def build_thunderbird_rules(data: dict, mode: str, label: str = DEFAULT_LABEL, langs: list[str] | None = None) -> str:
    """Generate Thunderbird msgFilterRules.dat (version 9 plain-text format)."""
    selected_langs = langs or default_languages(data)
    exact_all: list[str] = []
    excludes_all: list[str] = []
    for lang in selected_langs:
        exact_all.extend(data["exact_phrases"].get(lang, []))
        excludes_all.extend(data["exclusions"]["subject_exclude"].get(lang, []))
    exact = dedupe_preserve_order(exact_all)
    excludes = dedupe_preserve_order(excludes_all)

    def tb_escape(s: str) -> str:
        return s.replace('"', "")

    ex_cond = " ".join(f'AND (subject,doesn\'t contain,"{tb_escape(x)}")' for x in excludes)
    exact_cond = " OR ".join(f'(subject,contains,"{tb_escape(x)}")' for x in exact)

    lines = [
        'version="9"',
        'logging="no"',
        f'name="{label} — Safety Skip"',
        'enabled="yes"',
        'type="17"',
        'action="Stop execution"',
        "condition=\"" + " OR ".join(f'(subject,contains,"{tb_escape(x)}")' for x in excludes) + "\"",
        f'name="{label} ({mode.capitalize()})"',
        'enabled="yes"',
        'type="17"',
    ]
    if mode == "archive":
        lines += [
            'action="Move to folder"',
            f'actionValue="mailbox://nobody@Local%20Folders/{label.replace(" ", "%20")}"',
            'action="Mark read"',
        ]
    else:
        lines += [
            'action="Delete"',
        ]
    lines.append(f'condition="{exact_cond} {ex_cond}"')
    return "\n".join(lines) + "\n"


def build_gmail_queries_md(data: dict) -> str:
    entries = build_gmail_entries(data)
    lines = [
        "# Gmail Copy-Paste Subject Queries",
        "",
        f"Generated from `keywords/policy-keywords.json` (v{data['version']}, {data['updated']}).",
        "",
        "Every query below is kept under **580 characters** so it stays safely within Gmail's ~600-character filter reliability limit.",
        "",
        "## Optional sender exclusion (`From` field)",
        "",
        "```text",
        "-{" + " ".join(data["exclusions"]["sender_exclude_examples"]) + "}",
        "```",
        "",
        "> Tip: For the **recommended safe mode**, select **Skip the Inbox (Archive it)**, **Mark as read**, **Apply the label `Policy Updates`**, and **Never send it to Spam**.",
        "",
        "## Filters",
        "",
    ]
    for entry in entries:
        lines += [
            f"### {entry['name']} ({len(entry['subject'])} chars)",
            "",
            "```text",
            entry["subject"],
            "```",
            "",
        ]

    lines += [
        "## Optional negative subject filter (`Doesn't have` field)",
        "",
        "If you want to guard against catching security, invoice, tax, or price-increase notices in Gmail, paste key exclusions into **Doesn't have** (or create a higher-priority label/never-trash rule for them):",
        "",
        "```text",
        "password OR \"security alert\" OR invoice OR receipt OR \"price increase\" OR \"fee increase\" OR renew OR lösenord OR faktura OR kvitto OR prishöjning OR skatteverket",
        "```",
        "",
    ]
    return "\n".join(lines)


def build_outlook_md(data: dict) -> str:
    en = dedupe_preserve_order(data["exact_phrases"]["en"])
    sv = dedupe_preserve_order(data["exact_phrases"]["sv"])
    ex_en = dedupe_preserve_order(data["exclusions"]["subject_exclude"]["en"])
    ex_sv = dedupe_preserve_order(data["exclusions"]["subject_exclude"]["sv"])

    def bullets(items: list[str]) -> str:
        return "\n".join(f"- `{item}`" for item in items)

    return "\n".join(
        [
            "# Outlook Rules Keyword Lists",
            "",
            f"Generated from `keywords/policy-keywords.json` (v{data['version']}, {data['updated']}).",
            "",
            "Outlook's **Subject includes** condition treats multiple entries as `OR`. You can either put all phrases into one rule, or split English and Swedish into two rules for easier maintenance.",
            "",
            "## Recommended rule settings (Outlook.com / New Outlook / Microsoft 365)",
            "",
            "1. **Name:** `Policy Updates (EN)` and `Policy Updates (SV)`",
            "2. **Condition:** **Subject includes** → add the phrases below one by one.",
            "3. **Action (recommended first):** **Move to** → `Policy Updates` folder + **Mark as read**.",
            "   *(Once verified after 1–2 weeks, change action to **Delete**.)*",
            "4. **Exceptions:** Add **Subject includes** entries from the safety exception list below (and any bank/government senders).",
            "5. Toggle **Stop processing more rules** if you want, then click **Save** and **Run rule now** to clean existing mail.",
            "",
            f"## English exact phrases ({len(en)})",
            "",
            bullets(en),
            "",
            f"## Swedish exact phrases ({len(sv)})",
            "",
            bullets(sv),
            "",
            f"## Safety exceptions — English ({len(ex_en)})",
            "",
            bullets(ex_en),
            "",
            f"## Safety exceptions — Swedish ({len(ex_sv)})",
            "",
            bullets(ex_sv),
            "",
        ]
    )


def build_site_data(data: dict) -> dict:
    gmail_entries = build_gmail_entries(data)
    return {
        "version": data["version"],
        "updated": data["updated"],
        "description": data["description"],
        "counts": {
            "exact_en": len(dedupe_preserve_order(data["exact_phrases"]["en"])),
            "exact_sv": len(dedupe_preserve_order(data["exact_phrases"]["sv"])),
            "paired_en_change": len(dedupe_preserve_order(data["paired_rules"]["en"]["change_terms"])),
            "paired_en_legal": len(dedupe_preserve_order(data["paired_rules"]["en"]["legal_terms"])),
            "paired_sv_change": len(dedupe_preserve_order(data["paired_rules"]["sv"]["change_terms"])),
            "paired_sv_legal": len(dedupe_preserve_order(data["paired_rules"]["sv"]["legal_terms"])),
            "exclusions_en": len(dedupe_preserve_order(data["exclusions"]["subject_exclude"]["en"])),
            "exclusions_sv": len(dedupe_preserve_order(data["exclusions"]["subject_exclude"]["sv"])),
            "languages": len(data.get("languages", {"en": {}, "sv": {}})),
            "exact_total": sum(len(dedupe_preserve_order(v)) for v in data["exact_phrases"].values()),
            "exclusions_total": sum(len(dedupe_preserve_order(v)) for v in data["exclusions"]["subject_exclude"].values()),
        },
        "keywords": data,
        "artifacts": {
            "gmail_entries": gmail_entries,
            "gmail_archive_xml": build_gmail_xml(data, mode="archive"),
            "gmail_trash_xml": build_gmail_xml(data, mode="trash"),
            "proton_archive_sieve": build_sieve(data, proton=True, mode="archive"),
            "proton_trash_sieve": build_sieve(data, proton=True, mode="trash"),
            "proton_discard_sieve": build_sieve(data, proton=True, mode="discard"),
            "generic_archive_sieve": build_sieve(data, proton=False, mode="archive"),
            "generic_trash_sieve": build_sieve(data, proton=False, mode="trash"),
            "thunderbird_archive_dat": build_thunderbird_rules(data, mode="archive"),
            "thunderbird_trash_dat": build_thunderbird_rules(data, mode="trash"),
        },
    }


def main() -> None:
    data = load_data()

    for subdir in ("gmail", "proton", "sieve", "outlook", "thunderbird", "keywords"):
        (DIST / subdir).mkdir(parents=True, exist_ok=True)
    SITE.mkdir(parents=True, exist_ok=True)

    # Gmail
    (DIST / "gmail" / "gmail-policy-archive.xml").write_text(
        build_gmail_xml(data, mode="archive"), encoding="utf-8"
    )
    (DIST / "gmail" / "gmail-policy-trash.xml").write_text(
        build_gmail_xml(data, mode="trash"), encoding="utf-8"
    )
    (DIST / "gmail" / "gmail-queries.md").write_text(
        build_gmail_queries_md(data), encoding="utf-8"
    )

    # Proton Sieve
    (DIST / "proton" / "policy-updates-archive.sieve").write_text(
        build_sieve(data, proton=True, mode="archive"), encoding="utf-8"
    )
    (DIST / "proton" / "policy-updates-trash.sieve").write_text(
        build_sieve(data, proton=True, mode="trash"), encoding="utf-8"
    )
    (DIST / "proton" / "policy-updates-discard.sieve").write_text(
        build_sieve(data, proton=True, mode="discard"), encoding="utf-8"
    )

    # Generic Sieve
    (DIST / "sieve" / "generic-archive.sieve").write_text(
        build_sieve(data, proton=False, mode="archive"), encoding="utf-8"
    )
    (DIST / "sieve" / "generic-trash.sieve").write_text(
        build_sieve(data, proton=False, mode="trash"), encoding="utf-8"
    )

    # Outlook
    (DIST / "outlook" / "outlook-rules.md").write_text(
        build_outlook_md(data), encoding="utf-8"
    )

    # Thunderbird
    (DIST / "thunderbird" / "msgFilterRules-archive.dat").write_text(
        build_thunderbird_rules(data, mode="archive"), encoding="utf-8"
    )
    (DIST / "thunderbird" / "msgFilterRules-trash.dat").write_text(
        build_thunderbird_rules(data, mode="trash"), encoding="utf-8"
    )

    # Plain-text keyword lists for all languages
    for lang, phrases in data["exact_phrases"].items():
        cleaned = dedupe_preserve_order(phrases)
        (DIST / "keywords" / f"{lang}.txt").write_text("\n".join(cleaned) + "\n", encoding="utf-8")

    # Static site JSON bundle
    (SITE / "data.json").write_text(
        json.dumps(build_site_data(data), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    en_count = len(dedupe_preserve_order(data["exact_phrases"]["en"]))
    sv_count = len(dedupe_preserve_order(data["exact_phrases"]["sv"]))
    print(
        f"Built filters v{data['version']}: "
        f"{len(data['exact_phrases'])} languages ({en_count} EN, {sv_count} SV), "
        f"{len(build_gmail_entries(data))} default Gmail chunks."
    )


if __name__ == "__main__":
    main()
