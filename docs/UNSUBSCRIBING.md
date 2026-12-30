# Bulk Unsubscribing Guide (Gmail, Outlook & Proton Mail)

This guide consolidates recommendations from both **Gemini** and **ChatGPT** on how to unsubscribe from unwanted newsletters and marketing emails safely across Gmail, Outlook, and Proton Mail.

> **TL;DR:** You do **not** need a Chrome extension, paid SaaS app, or continuously running AI agent to clean up your inbox. Start with each provider's **built-in subscription manager** (free, private, zero third-party mailbox access), then add server-side policy filters from this repo for legally required notices you can't unsubscribe from.

---

## 1. Recommended First Step: Built-In Subscription Managers (Free & Private)

Because these run natively inside your email provider, you never hand over OAuth or IMAP credentials to a third party.

### Gmail
1. Open Gmail on the web.
2. In the left sidebar, click **More → Manage subscriptions**.
3. Senders are ranked by how frequently they email you. Click **Unsubscribe** next to any unwanted sender.
4. *Verify:* The sender disappears from the active list, Gmail sends the opt-out request, and persistent messages can be routed to Spam.
   - Official docs: <https://support.google.com/mail/answer/15621070>

### Outlook (Outlook.com / New Outlook)
1. Click **Settings (gear icon)** in the top right → **Mail → Subscriptions**.
2. Click **Unsubscribe** beside each unwanted sender.
3. *Verify:* The sender clears from your active subscriptions list once the unsubscribe confirms.

### Proton Mail
1. Open Proton Mail (web or desktop app).
2. Click **Newsletters** (or **Views → Newsletters / Mailing lists**) in the left sidebar.
3. Under the **Active** tab, click **Unsubscribe** on each sender.
   - You can also choose to **trash past messages** and **auto-trash future ones** at the same time.
4. *Verify:* The sender moves from **Active** to **Unsubscribed**.
   - Official docs: <https://proton.me/support/mail-newsletters-view>

---

## 2. Third-Party Apps & Browser Extensions Compared

If you have hundreds or thousands of legacy subscriptions and want a single dashboard or a bulk "select all" action, compare privacy and Proton support carefully:

| Tool | Gmail | Outlook | Proton | Privacy / Where It Runs | Pricing | Verdict |
|---|---|---|---|---|---|---|
| **Built-in managers** | Yes | Yes | Yes | Native to each provider | Free | **Start here** |
| **[Paperweight](https://paperweight.email/)** | Yes | Yes | Via Bridge | Runs **locally** on your computer | Free scan; ~$25/30d or $60/yr | Best privacy-first option for all 3 providers in one place |
| **[Leave Me Alone](https://leavemealone.com/)** | Yes | Yes | Via Bridge/IMAP | Hosted; states it never sells data | 10 free unsubscribes, then paid passes | Solid hosted option that follows real unsubscribe links |
| **[Clean Email](https://clean.email/)** | Yes | Yes | No | Hosted; subscription-funded, no data selling | Freemium / paid | Strongest bulk cleaner + blocking; also offers an [MCP integration](https://clean.email/ai-assistants) for AI agents |
| **Trimbox / InboxPurge** | Gmail only | No | No | Chrome extension (runs in browser) | Free tier / credits, then paid | Only useful if you only need Gmail |
| **Unroll.Me / Cleanfox** | Yes | Yes | No | Hosted; **shares/sells commercial email data** | Free | **Skip for privacy reasons** (Unroll.Me also blocks EU/EEA users) |

---

## 3. Self-Hosted & AI Automation Alternatives

If you already run your own VPS or AI tooling (e.g., Codex, Hermes Agent, n8n), here are practical self-hosted routes — and their caveats:

| Approach | What It Does | Caveats |
|---|---|---|
| **[n8n](https://n8n.io/)** | Self-hosted workflow to inspect IMAP/Gmail headers, label, archive, or surface unsubscribe candidates | Requires OAuth/IMAP setup; keep human approval before unsubscribing |
| **[Proton Mail Bridge](https://proton.me/mail/bridge)** | Exposes a paid Proton Mail account over local IMAP/SMTP for desktop apps or local scripts | Requires a paid Proton plan and a running Bridge instance |
| **Custom Python script** | Parses `List-Unsubscribe` / `List-Unsubscribe-Post` (RFC 8058) headers to report frequent senders or send one-click opt-outs | Test in dry-run mode first; only trigger on legitimate lists |
| **Clean Email MCP** | Connects AI assistants (e.g., Codex) to Clean Email's bulk unsubscribe & cleaning tools | Requires Clean Email subscription + mailbox access; no Proton support |
| **Gmail connector** | Helps analyze and categorize emails inside ChatGPT | Not a dedicated automatic unsubscribe service |
| **Reusable agent skill** | Periodically lists noisy senders and *proposes* a batch unsubscribe list for your review | Prefer human-in-the-loop proposals over blind autonomous clicking |

---

## 4. Security & Privacy Rules (From Both G & C)

1. **Never let an AI agent blindly click arbitrary unsubscribe links in email bodies.** Untrusted marketing or phishing emails can use unsubscribe links to confirm an active address, track you, or redirect to malicious pages. Prefer **RFC 8058 `List-Unsubscribe` one-click headers** and native provider buttons.
2. **Mark suspicious emails as Spam instead of unsubscribing.** Only unsubscribe from legitimate senders you recognize.
3. **Avoid Chrome extensions with broad inbox permissions** unless you specifically verify their privacy policy and built-in tools aren't enough.
4. **Why filters are still needed:** Legally required Terms of Service and Privacy Policy emails usually have **no unsubscribe link**. That's what the server-side filters in this repository handle 24/7 — even when your browser and computer are off.

---

## 5. Practical Action Plan

1. **Today (10 min):** Clear existing newsletters using the **built-in subscription managers** in Gmail, Outlook, and Proton Mail.
2. **Permanent (5 min):** Apply the server-side **Archive (`Policy Updates`)** filters from [`docs/PROVIDERS.md`](PROVIDERS.md) in all three accounts.
3. **After 1–2 weeks:** Inspect `Policy Updates` / `Trash` for false positives. Add any missed exact phrases to `keywords/policy-keywords.json`, rebuild, and optionally switch to **Trash** mode.
4. **Only if needed later:** Use **Paperweight** (local) or a human-reviewed **Python / n8n / MCP** workflow if you still have thousands of legacy subscriptions.
