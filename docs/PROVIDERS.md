# Provider Setup Guide

All filters are generated from [`keywords/policy-keywords.json`](../keywords/policy-keywords.json). Every provider gets the same English + Swedish coverage, plus safety exclusions for security alerts, invoices, receipts, renewals, price/fee increases, and tax notices.

> **Recommendation:** Start with **Archive (`Policy Updates` label/folder + Mark as read)** for 1–2 weeks before switching to **Trash**. Only use permanent **Discard** if you are completely comfortable losing a rare false positive.

---

## 1. Gmail

### Option A — Import XML (Fastest)
1. Download [`dist/gmail/gmail-policy-archive.xml`](../dist/gmail/gmail-policy-archive.xml) (or [`gmail-policy-trash.xml`](../dist/gmail/gmail-policy-trash.xml)).
2. Open Gmail on the web → **Settings (gear)** → **See all settings** → **Filters and Blocked Addresses**.
3. Click **Import filters** → **Browse** → select the XML file → **Open file**.
4. Check **Apply new filters to existing email** if you want to clean past policy emails immediately.
5. Click **Create filters**.

*Why multiple filter entries?* Gmail filter queries can silently fail when they exceed ~600 characters. Our generator automatically splits every query to stay safely under **580 characters**.

*Verify:* You should see the imported rules under **Filters and Blocked Addresses**. Search `label:Policy-Updates` (or check Trash) to confirm matches.

### Option B — Manual Copy-Paste
1. Open Gmail and click **Show search options** (sliders icon inside the search bar).
2. Copy each query from [`dist/gmail/gmail-queries.md`](../dist/gmail/gmail-queries.md) into the **Subject** field.
3. Click **Search** first to preview what matches in your mailbox.
4. Optionally add excluded senders to **From**, e.g.:
   ```text
   -{notifications@github.com security@yourbank.com noreply@skatteverket.se}
   ```
5. Click **Show search options** → **Create filter** → choose:
   - **Recommended:** *Skip the Inbox (Archive it)* + *Mark as read* + *Apply the label: `Policy Updates`* + *Never send it to Spam*
   - **Trash mode:** *Delete it*
6. Optionally check **Also apply filter to matching conversations** → **Create filter**.

---

## 2. Outlook (Outlook.com / New Outlook / Microsoft 365)

Outlook rules run server-side 24/7. Unlike Gmail and Sieve, Outlook's web rule UI does not support XML/Sieve import, so you paste phrases into a rule directly.

1. Click **Settings (gear icon)** → **Mail → Rules**.
2. Click **+ Add new rule**.
3. Name it `Policy Updates (EN)` (and optionally create a second rule `Policy Updates (SV)` for easier maintenance).
4. Under **Add a condition**, select **Subject includes**.
5. Open [`dist/outlook/outlook-rules.md`](../dist/outlook/outlook-rules.md) and add the English (or Swedish) phrases one by one (press Enter after each). Outlook treats multiple entries in one condition as `OR`.
6. Under **Add an action**:
   - **Recommended:** **Move to** → `Policy Updates` folder (and add a second action **Mark as read**).
   - **Trash mode:** **Delete**.
7. Under **Add an exception**, add key safety terms (`password`, `security alert`, `invoice`, `receipt`, `price increase`, `renew`, `lösenord`, `faktura`, `kvitto`, `prishöjning`, `skatteverket`) and any important bank/government senders.
8. Click **Save**, confirm the toggle is **On**, and click **Run rule now** to process existing inbox messages.

---

## 3. Proton Mail (Sieve Script)

Because Proton Mail encrypts message bodies end-to-end, server-side filters can only inspect **subjects and headers** — which works great for legal/policy updates.

A **single Sieve filter** handles both English and Swedish exact phrases, paired rules, and safety exclusions — which also fits inside the **Proton Free plan's 1 active custom filter limit** (paid plans allow up to 250).

1. *(If using Archive mode)* Create a folder or label named **`Policy Updates`** in Proton Mail first.
2. Go to **Settings → All settings → Proton Mail → Filters → Add sieve filter**.
3. Name it `Policy Updates` and click **Next**.
4. Paste the contents of:
   - [`dist/proton/policy-updates-archive.sieve`](../dist/proton/policy-updates-archive.sieve) *(recommended)*
   - [`dist/proton/policy-updates-trash.sieve`](../dist/proton/policy-updates-trash.sieve) *(moves to Trash, auto-deleted after ~30 days)*
   - [`dist/proton/policy-updates-discard.sieve`](../dist/proton/policy-updates-discard.sieve) *(permanent, irreversible — use with caution)*
5. Click **Save**.

*Notes:*
- Includes Proton's `spamtest` check so messages already flagged as spam aren't moved out of Spam.
- Uses `comparator "i;unicode-casemap"` so Swedish characters (`å`, `ä`, `ö`) match case-insensitively.
- *Verify:* Confirm there are no syntax errors and the toggle is **On**. Send yourself a test email with subject `Test Privacy Policy Update` — it should bypass your Inbox and land in `Policy Updates` (or `Trash`).

---

## 4. Fastmail & Generic Sieve Providers

Works with **Fastmail**, **Mailbox.org**, **Migadu**, **Roundcube**, **Dovecot**, **Stalwart**, and any standard RFC 5228 Sieve mail server.

1. *(If using Archive mode)* Create a folder named `Policy Updates`.
2. Open your provider's **Filters / Sieve rules** editor.
3. Paste [`dist/sieve/generic-archive.sieve`](../dist/sieve/generic-archive.sieve) (or [`generic-trash.sieve`](../dist/sieve/generic-trash.sieve)).
   - Unlike the Proton scripts, these omit Proton-specific `vnd.proton.spam-threshold` / `spamtest` extensions so they validate cleanly on standard Sieve engines.
4. Save and verify the rule is active.

---

## 5. Client-Side Mail Apps (Apple Mail & Thunderbird)

Server-side filters are strongly preferred because they run 24/7 even when your computer is asleep. If you use a provider without server-side filtering:

- **Apple Mail (macOS):** *Settings → Rules → Add Rule* → *If **any** of the following conditions are met* → `Subject contains` using phrases from [`dist/keywords/en.txt`](../dist/keywords/en.txt) and [`dist/keywords/sv.txt`](../dist/keywords/sv.txt). Action: *Move Message* to `Policy Updates` + *Mark as Read*.
- **Thunderbird:** *Tools → Message Filters → New* → *Match any of the following* → `Subject contains` using the same lists. Run on Inbox automatically when getting new mail.
