# Gmail Copy-Paste Subject Queries

Generated from `keywords/policy-keywords.json` (v1.0.0, 2026-12-30).

Every query below is kept under **580 characters** so it stays safely within Gmail's ~600-character filter reliability limit.

## Optional sender exclusion (`From` field)

```text
-{notifications@github.com security@yourbank.com noreply@skatteverket.se}
```

> Tip: For the **recommended safe mode**, select **Skip the Inbox (Archive it)**, **Mark as read**, **Apply the label `Policy Updates`**, and **Never send it to Spam**.

## Filters

### Policy Updates — EN Exact (1/3) (576 chars)

```text
{"terms of service" "terms of use" "terms and conditions" "terms & conditions" "t&cs" "t and cs" "tos update" "privacy policy" "privacy notice" "privacy statement" "privacy update" "privacy updates" "user agreement" "subscriber agreement" "customer agreement" "account agreement" "legal agreement" "legal terms" "legal notice" "service terms" "master service agreement" "master services agreement" "acceptable use policy" "end user license agreement" "license agreement" "data processing addendum" "data processing agreement" "data processing" "cookie policy" "cookie notice"}
```

### Policy Updates — EN Exact (2/3) (559 chars)

```text
{"updated our terms" "updated our privacy" "updated our policy" "updated our policies" "we've updated our terms" "we've updated our privacy" "we have updated our terms" "we have updated our privacy" "updates to our terms" "updates to our privacy" "updates to our policy" "updates to our policies" "changes to our terms" "changes to our privacy" "changes to our policy" "changes to our policies" "changes to the terms" "changes to the privacy" "policy update" "policy updates" "terms update" "terms updates" "notice of changes" "upcoming changes to our terms"}
```

### Policy Updates — EN Exact (3/3) (461 chars)

```text
{"upcoming changes to our privacy" "upcoming changes to our policy" "gdpr update" "ccpa notice" "arbitration" "arbitration agreement" "dispute resolution" "binding arbitration" "community guidelines update" "platform terms" "developer terms" "api terms" "merchant terms" "seller terms" "buyer terms" "subprocessor" "sub-processor" "list of subprocessors" "california privacy notice" "eu privacy notice" "dsa transparency" "digital services act" "billing terms"}
```

### Policy Updates — SV Exact (1/3) (567 chars)

```text
{"integritetspolicy" "dataskyddspolicy" "personuppgiftspolicy" "sekretesspolicy" "integritetsmeddelande" "integritetsinformation" "dataskyddsmeddelande" "behandling av personuppgifter" "personuppgiftsbehandling" "personuppgiftsbiträdesavtal" "användarvillkor" "allmänna villkor" "medlemsvillkor" "kundvillkor" "tjänstevillkor" "köpvillkor" "abonnemangsvillkor" "betalningsvillkor" "användaravtal" "medlemsavtal" "kundavtal" "uppdaterade villkor" "ändrade villkor" "nya villkor" "villkorsändring" "villkorsändringar" "ändringar i våra villkor" "ändringar i villkoren"}
```

### Policy Updates — SV Exact (2/3) (561 chars)

```text
{"ändringar av våra villkor" "ändringar av villkoren" "uppdatering av villkor" "uppdatering av våra villkor" "uppdaterade användarvillkor" "uppdaterade allmänna villkor" "uppdaterad integritetspolicy" "ny integritetspolicy" "ändringar i vår integritetspolicy" "uppdatering av integritetspolicy" "uppdaterad dataskyddspolicy" "ny dataskyddspolicy" "uppdaterad personuppgiftspolicy" "uppdaterad sekretesspolicy" "uppdaterade policys" "uppdaterad policy" "ändringar i vår policy" "cookiepolicy" "kakpolicy" "cookie-policy" "gdpr-uppdatering" "information om gdpr"}
```

### Policy Updates — SV Exact (3/3) (237 chars)

```text
{"nya användarvillkor" "nya allmänna villkor" "justering av villkor" "reviderade villkor" "reviderad integritetspolicy" "rättsligt meddelande" "juridiskt meddelande" "tvistlösning" "skiljeförfarande" "underbiträden" "underbiträdeslista"}
```

### Policy Updates — EN Paired (1/3) (579 chars)

```text
{"update" "updates" "updated" "updating" "change" "changes" "changed" "changing" "amend" "amended" "amendment" "amending" "modify" "modified" "modification" "modifications" "revise" "revised" "revision" "revisions" "we've updated" "we have updated" "effective as of" "notice of changes" "review" "new" "upcoming" "important"} {"terms" "terms of service" "terms of use" "terms & conditions" "terms and conditions" "t&cs" "t and cs" "tos" "user agreement" "subscriber agreement" "customer agreement" "account agreement" "legal agreement" "service terms" "master service agreement"}
```

### Policy Updates — EN Paired (2/3) (577 chars)

```text
{"update" "updates" "updated" "updating" "change" "changes" "changed" "changing" "amend" "amended" "amendment" "amending" "modify" "modified" "modification" "modifications" "revise" "revised" "revision" "revisions" "we've updated" "we have updated" "effective as of" "notice of changes" "review" "new" "upcoming" "important"} {"msa" "acceptable use policy" "aup" "privacy" "privacy policy" "privacy notice" "privacy statement" "cookie policy" "data processing" "data processing addendum" "dpa" "eula" "license agreement" "policy" "policies" "agreements" "legal notice" "legal"}
```

### Policy Updates — EN Paired (3/3) (343 chars)

```text
{"update" "updates" "updated" "updating" "change" "changes" "changed" "changing" "amend" "amended" "amendment" "amending" "modify" "modified" "modification" "modifications" "revise" "revised" "revision" "revisions" "we've updated" "we have updated" "effective as of" "notice of changes" "review" "new" "upcoming" "important"} {"billing terms"}
```

### Policy Updates — SV Paired (571 chars)

```text
{"uppdaterar" "uppdaterad" "uppdaterade" "uppdatering" "uppdateringar" "ändrar" "ändrad" "ändrade" "ändring" "ändringar" "ny" "nya" "nytt" "reviderad" "reviderade" "justering" "justerade" "träder i kraft" "börjar gälla" "viktig information"} {"villkor" "användarvillkor" "allmänna villkor" "medlemsvillkor" "kundvillkor" "tjänstevillkor" "köpvillkor" "abonnemangsvillkor" "integritetspolicy" "dataskyddspolicy" "personuppgiftspolicy" "sekretesspolicy" "personuppgifter" "dataskydd" "cookiepolicy" "kakpolicy" "policy" "policys" "användaravtal" "kundavtal" "medlemsavtal"}
```

## Optional negative subject filter (`Doesn't have` field)

If you want to guard against catching security, invoice, tax, or price-increase notices in Gmail, paste key exclusions into **Doesn't have** (or create a higher-priority label/never-trash rule for them):

```text
password OR "security alert" OR invoice OR receipt OR "price increase" OR "fee increase" OR renew OR lösenord OR faktura OR kvitto OR prishöjning OR skatteverket
```
