#!/usr/bin/env python3
"""Validate generated email filters and test matching behavior on realistic subjects."""

from __future__ import annotations

import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "keywords" / "policy-keywords.json").read_text(encoding="utf-8"))
DIST = ROOT / "dist"
SITE = ROOT / "site"


def matches_policy_filter(subject: str, langs: tuple[str, ...] = ("en", "sv")) -> bool:
    s = subject.casefold()
    excludes = [
        t.casefold()
        for lang in langs
        for t in DATA["exclusions"]["subject_exclude"].get(lang, [])
    ]
    if any(ex in s for ex in excludes):
        return False

    exact = [
        t.casefold()
        for lang in langs
        for t in DATA["exact_phrases"].get(lang, [])
    ]
    if any(ph in s for ph in exact):
        return True

    for lang in langs:
        paired = DATA["paired_rules"].get(lang)
        if not paired:
            continue
        change = [t.casefold() for t in paired["change_terms"]]
        legal = [t.casefold() for t in paired["legal_terms"]]
        if any(c in s for c in change) and any(l in s for l in legal):
            return True

    return False


SHOULD_MATCH = [
    # English
    ("We've updated our Terms of Service", ("en",)),
    ("Updates to our Privacy Policy", ("en",)),
    ("Important notice: Changes to our Terms & Conditions", ("en",)),
    ("Upcoming changes to our Cookie Policy", ("en",)),
    ("Updated User Agreement and Privacy Statement", ("en",)),
    ("Notice of amendment to our Master Services Agreement", ("en",)),
    ("Our Subprocessor list has been revised", ("en",)),
    ("California Privacy Notice update", ("en",)),
    ("Changes to our Arbitration Agreement", ("en",)),
    # Swedish
    ("Vi har uppdaterat våra användarvillkor", ("sv",)),
    ("Ändringar i vår integritetspolicy", ("sv",)),
    ("Villkorsändring för ditt konto", ("sv",)),
    ("Ny dataskyddspolicy börjar gälla 1 februari", ("sv",)),
    ("Uppdaterade allmänna villkor och cookiepolicy", ("sv",)),
    ("Information om behandling av personuppgifter", ("sv",)),
    ("Ändring i våra köpvillkor", ("sv",)),
    ("Reviderad sekretesspolicy", ("sv",)),
    # Starter languages
    ("Aktualisierte Datenschutzerklärung", ("de",)),
    ("Endringer i våre vilkår", ("nb",)),
    ("Opdateret privatlivspolitik", ("da",)),
    ("Bijgewerkt privacybeleid", ("nl",)),
    ("Mise à jour de notre politique de confidentialité", ("fr",)),
]

SHOULD_NOT_MATCH = [
    # English safety cases
    ("Security alert: New sign-in attempt on your account", ("en",)),
    ("Your verification code is 482910", ("en",)),
    ("Action required: Reset your password", ("en",)),
    ("Your subscription price increase takes effect next month", ("en",)),
    ("Invoice #2026-1042 from Hosting Co", ("en",)),
    ("Your receipt for order #9912", ("en",)),
    ("Time to renew your domain agreement", ("en",)),
    ("Updated car insurance policy documents", ("en",)),
    ("Important tax document available", ("en",)),
    ("Weekly engineering newsletter", ("en",)),
    # Swedish safety cases
    ("Säkerhetsvarning: Nytt inloggningsförsök", ("sv",)),
    ("Din verifieringskod för BankID", ("sv",)),
    ("Återställ lösenord för ditt konto", ("sv",)),
    ("Prishöjning för ditt abonnemang från mars", ("sv",)),
    ("Faktura #2026-8812 för bredband", ("sv",)),
    ("Ditt kvitto från Elgiganten", ("sv",)),
    ("Dags att förnya din hemförsäkring", ("sv",)),
    ("Meddelande från Skatteverket om deklaration", ("sv",)),
    ("Välkommen till veckans nyhetsbrev", ("sv",)),
    # Starter language safety cases
    ("Rechnung #421 und Preiserhöhung", ("de",)),
    ("Passordendring for BankID", ("nb",)),
    ("Prisstigning på dit abonnement", ("da",)),
    ("Factuur voor je verzekering", ("nl",)),
    ("Alerte de sécurité : mot de passe", ("fr",)),
]


def check_gmail_xml(path: Path) -> None:
    tree = ET.parse(path)
    root = tree.getroot()
    ns = {"atom": "http://www.w3.org/2005/Atom", "apps": "http://schemas.google.com/apps/2006"}
    entries = root.findall("atom:entry", ns)
    assert len(entries) >= 4, f"{path}: expected >= 4 entries, got {len(entries)}"
    for entry in entries:
        for prop in entry.findall("apps:property", ns):
            if prop.attrib.get("name") == "subject":
                val = prop.attrib.get("value", "")
                assert len(val) <= 600, f"{path}: subject query too long ({len(val)} chars): {val[:80]}"


def check_sieve(path: Path) -> None:
    text = path.read_text(encoding="utf-8")
    assert text.count("{") == text.count("}"), f"{path}: unbalanced curly braces"
    assert text.count("[") == text.count("]"), f"{path}: unbalanced brackets"
    assert text.count("(") == text.count(")"), f"{path}: unbalanced parentheses"
    assert text.count('"') % 2 == 0, f"{path}: unbalanced quotes"
    assert "require [" in text, f"{path}: missing require block"


def check_thunderbird(path: Path) -> None:
    text = path.read_text(encoding="utf-8")
    assert 'version="9"' in text, f"{path}: missing version=9"
    assert 'action="Stop execution"' in text, f"{path}: missing safety stop rule"
    assert 'condition="' in text, f"{path}: missing condition"


def main() -> int:
    failures: list[str] = []

    for subj, langs in SHOULD_MATCH:
        if not matches_policy_filter(subj, langs):
            failures.append(f"MISS (expected match, {langs}): {subj}")

    for subj, langs in SHOULD_NOT_MATCH:
        if matches_policy_filter(subj, langs):
            failures.append(f"FALSE POSITIVE (expected skip, {langs}): {subj}")

    for xml_file in (DIST / "gmail" / "gmail-policy-archive.xml", DIST / "gmail" / "gmail-policy-trash.xml"):
        check_gmail_xml(xml_file)

    for sieve_file in list((DIST / "proton").glob("*.sieve")) + list((DIST / "sieve").glob("*.sieve")):
        check_sieve(sieve_file)

    for tb_file in (DIST / "thunderbird" / "msgFilterRules-archive.dat", DIST / "thunderbird" / "msgFilterRules-trash.dat"):
        check_thunderbird(tb_file)

    for lang in DATA["languages"]:
        kw_file = DIST / "keywords" / f"{lang}.txt"
        assert kw_file.exists() and kw_file.stat().st_size > 0, f"missing keyword list: {kw_file}"

    for asset in ("favicon.svg", "favicon-32.png", "apple-touch-icon.png"):
        f = SITE / asset
        assert f.exists() and f.stat().st_size > 0, f"missing site asset: {f}"

    if failures:
        print("FAIL:")
        for f in failures:
            print("  -", f)
        return 1

    print(
        f"PASS: {len(SHOULD_MATCH)}/{len(SHOULD_MATCH)} positive matches, "
        f"{len(SHOULD_NOT_MATCH)}/{len(SHOULD_NOT_MATCH)} safety skips, "
        f"{len(DATA['languages'])} languages, XML < 600 chars, Sieve & Thunderbird OK, favicons OK."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
