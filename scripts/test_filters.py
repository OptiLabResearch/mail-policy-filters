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


def matches_policy_filter(subject: str) -> bool:
    s = subject.casefold()
    excludes = [t.casefold() for t in DATA["exclusions"]["subject_exclude"]["en"] + DATA["exclusions"]["subject_exclude"]["sv"]]
    if any(ex in s for ex in excludes):
        return False

    exact = [t.casefold() for t in DATA["exact_phrases"]["en"] + DATA["exact_phrases"]["sv"]]
    if any(ph in s for ph in exact):
        return True

    for lang in ("en", "sv"):
        change = [t.casefold() for t in DATA["paired_rules"][lang]["change_terms"]]
        legal = [t.casefold() for t in DATA["paired_rules"][lang]["legal_terms"]]
        if any(c in s for c in change) and any(l in s for l in legal):
            return True

    return False


SHOULD_MATCH = [
    # English
    "We've updated our Terms of Service",
    "Updates to our Privacy Policy",
    "Important notice: Changes to our Terms & Conditions",
    "Upcoming changes to our Cookie Policy",
    "Updated User Agreement and Privacy Statement",
    "Notice of amendment to our Master Services Agreement",
    "Our Subprocessor list has been revised",
    "California Privacy Notice update",
    "Changes to our Arbitration Agreement",
    # Swedish
    "Vi har uppdaterat våra användarvillkor",
    "Ändringar i vår integritetspolicy",
    "Villkorsändring för ditt konto",
    "Ny dataskyddspolicy börjar gälla 1 februari",
    "Uppdaterade allmänna villkor och cookiepolicy",
    "Information om behandling av personuppgifter",
    "Ändring i våra köpvillkor",
    "Reviderad sekretesspolicy",
]

SHOULD_NOT_MATCH = [
    # English safety cases
    "Security alert: New sign-in attempt on your account",
    "Your verification code is 482910",
    "Action required: Reset your password",
    "Your subscription price increase takes effect next month",
    "Invoice #2026-1042 from Hosting Co",
    "Your receipt for order #9912",
    "Time to renew your domain agreement",
    "Updated car insurance policy documents",
    "Important tax document available",
    "Weekly engineering newsletter",
    # Swedish safety cases
    "Säkerhetsvarning: Nytt inloggningsförsök",
    "Din verifieringskod för BankID",
    "Återställ lösenord för ditt konto",
    "Prishöjning för ditt abonnemang från mars",
    "Faktura #2026-8812 för bredband",
    "Ditt kvitto från Elgiganten",
    "Dags att förnya din hemförsäkring",
    "Meddelande från Skatteverket om deklaration",
    "Välkommen till veckans nyhetsbrev",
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


def main() -> int:
    failures: list[str] = []

    for subj in SHOULD_MATCH:
        if not matches_policy_filter(subj):
            failures.append(f"MISS (expected match): {subj}")

    for subj in SHOULD_NOT_MATCH:
        if matches_policy_filter(subj):
            failures.append(f"FALSE POSITIVE (expected skip): {subj}")

    for xml_file in (DIST / "gmail" / "gmail-policy-archive.xml", DIST / "gmail" / "gmail-policy-trash.xml"):
        check_gmail_xml(xml_file)

    for sieve_file in list((DIST / "proton").glob("*.sieve")) + list((DIST / "sieve").glob("*.sieve")):
        check_sieve(sieve_file)

    if failures:
        print("FAIL:")
        for f in failures:
            print("  -", f)
        return 1

    print(
        f"PASS: {len(SHOULD_MATCH)}/{len(SHOULD_MATCH)} positive matches, "
        f"{len(SHOULD_NOT_MATCH)}/{len(SHOULD_NOT_MATCH)} safety skips, "
        "XML lengths < 600 chars, Sieve syntax checks OK."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
