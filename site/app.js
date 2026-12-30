const GMAIL_MAX_LEN = 580;

const state = {
  data: null,
  mode: "archive",
  provider: "gmail",
  kwTab: "exact",
  search: "",
  langs: new Set(["en", "sv"]),
  packs: new Set(["legal", "gdpr"]),
  label: "Policy Updates",
  excludedSenders: [],
  testSubject: "",
};

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => { el.textContent = ""; }, 2200);
}

async function copyText(text, label = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    showToast("Copy failed — select manually");
  }
}

function downloadFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`Downloaded ${filename}`);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeXml(str) {
  return escapeHtml(str).replaceAll("'", "&apos;");
}

function dedupe(items) {
  const seen = new Set();
  const out = [];
  for (const raw of items) {
    const val = String(raw).trim();
    const key = val.toLowerCase();
    if (val && !seen.has(key)) {
      seen.add(key);
      out.push(val);
    }
  }
  return out;
}

function parseSenders(raw) {
  return dedupe(
    String(raw)
      .split(/[\n,;]+/)
      .map(s => s.trim().replace(/^-+/, ""))
      .filter(Boolean)
  );
}

function getLabel() {
  return state.label.trim() || "Policy Updates";
}

function getSelectedLangs() {
  const langs = state.data.keywords.languages || { en: {}, sv: {} };
  return Object.keys(langs).filter(code => state.langs.has(code));
}

function isGdprPhrase(phrase) {
  const terms = state.data.keywords.category_packs?.gdpr?.match_terms || [];
  const lower = phrase.toLowerCase();
  return terms.some(t => lower.includes(t.toLowerCase()));
}

function filterByPacks(phrases) {
  return phrases.filter(p => {
    const gdpr = isGdprPhrase(p);
    if (gdpr) return state.packs.has("gdpr");
    return state.packs.has("legal");
  });
}

function getActiveExact(lang) {
  const kw = state.data.keywords;
  const list = [];
  if (state.packs.has("legal") || state.packs.has("gdpr")) {
    list.push(...filterByPacks(kw.exact_phrases[lang] || []));
  }
  if (state.packs.has("marketing")) {
    list.push(...(kw.category_packs?.marketing?.phrases?.[lang] || []));
  }
  return dedupe(list);
}

function getActiveAllExact() {
  return dedupe(getSelectedLangs().flatMap(l => getActiveExact(l)));
}

function getActiveExclusions(langs = getSelectedLangs()) {
  const kw = state.data.keywords;
  return dedupe(langs.flatMap(l => kw.exclusions.subject_exclude[l] || []));
}

function getActivePaired(lang) {
  if (!state.packs.has("legal") && !state.packs.has("gdpr")) return null;
  const paired = state.data.keywords.paired_rules[lang];
  if (!paired) return null;
  const legal = filterByPacks(paired.legal_terms || []);
  if (!legal.length) return null;
  return { change: dedupe(paired.change_terms || []), legal: dedupe(legal) };
}

function quoteGmail(phrase) {
  return `"${phrase}"`;
}

function chunkGmailOrPhrases(phrases, maxLen = GMAIL_MAX_LEN) {
  const chunks = [];
  let current = [];
  for (const phrase of phrases) {
    const token = quoteGmail(phrase);
    const candidate = `{${[...current, token].join(" ")}}`;
    if (current.length && candidate.length > maxLen) {
      chunks.push(`{${current.join(" ")}}`);
      current = [token];
    } else {
      current.push(token);
    }
  }
  if (current.length) chunks.push(`{${current.join(" ")}}`);
  return chunks;
}

function buildGmailEntries() {
  const entries = [];
  for (const lang of getSelectedLangs()) {
    const exact = getActiveExact(lang);
    const chunks = chunkGmailOrPhrases(exact);
    chunks.forEach((chunk, i) => {
      const suffix = chunks.length > 1 ? ` (${i + 1}/${chunks.length})` : "";
      entries.push({ name: `${getLabel()} — ${lang.toUpperCase()} Exact${suffix}`, subject: chunk });
    });
  }
  for (const lang of getSelectedLangs()) {
    const paired = getActivePaired(lang);
    if (!paired || !paired.change.length || !paired.legal.length) continue;
    const changeGroup = `{${paired.change.map(quoteGmail).join(" ")}}`;
    const query = `${changeGroup} {${paired.legal.map(quoteGmail).join(" ")}}`;
    if (query.length <= GMAIL_MAX_LEN) {
      entries.push({ name: `${getLabel()} — ${lang.toUpperCase()} Paired`, subject: query });
    } else {
      const maxLegal = Math.max(120, GMAIL_MAX_LEN - changeGroup.length - 1);
      const legalChunks = chunkGmailOrPhrases(paired.legal, maxLegal);
      legalChunks.forEach((lc, i) => {
        const suffix = legalChunks.length > 1 ? ` (${i + 1}/${legalChunks.length})` : "";
        entries.push({ name: `${getLabel()} — ${lang.toUpperCase()} Paired${suffix}`, subject: `${changeGroup} ${lc}` });
      });
    }
  }
  return entries;
}

function buildGmailXml(mode) {
  const entries = buildGmailEntries();
  const label = getLabel();
  const updated = `${state.data.updated}T00:00:00Z`;
  const senders = state.excludedSenders.length ? state.excludedSenders : ["notifications@github.com"];
  const fromVal = senders.map(s => `-${s}`).join(" ");

  const xmlEntries = entries.map((e, i) => {
    const props = [
      `\t\t<apps:property name='subject' value='${escapeXml(e.subject)}'/>`,
      `\t\t<apps:property name='from' value='${escapeXml(fromVal)}'/>`,
    ];
    if (mode === "archive") {
      props.push(
        `\t\t<apps:property name='label' value='${escapeXml(label)}'/>`,
        `\t\t<apps:property name='shouldArchive' value='true'/>`,
        `\t\t<apps:property name='shouldMarkAsRead' value='true'/>`,
        `\t\t<apps:property name='shouldNeverSpam' value='true'/>`,
      );
    } else {
      props.push(`\t\t<apps:property name='shouldTrash' value='true'/>`);
    }
    return [
      "\t<entry>",
      "\t\t<category term='filter'></category>",
      `\t\t<title>${escapeXml(e.name)}</title>`,
      `\t\t<id>tag:mail.google.com,2008:filter:mpf-${mode}-${i + 1}</id>`,
      `\t\t<updated>${updated}</updated>`,
      "\t\t<content></content>",
      ...props,
      "\t</entry>",
    ].join("\n");
  });

  return [
    "<?xml version='1.0' encoding='UTF-8'?>",
    "<feed xmlns='http://www.w3.org/2005/Atom' xmlns:apps='http://schemas.google.com/apps/2006'>",
    "\t<title>Mail Policy Filters</title>",
    "\t<id>tag:mail.google.com,2008:filters:mail-policy-filters</id>",
    `\t<updated>${updated}</updated>`,
    ...xmlEntries,
    "</feed>",
    "",
  ].join("\n");
}

function sieveList(items, indent = "  ") {
  const escaped = items.map(i => `"${i.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`);
  return `[\n${indent}${escaped.join(`,\n${indent}`)}\n${indent.slice(0, -2)}]`;
}

function buildSieve(proton, mode) {
  const langs = getSelectedLangs();
  const label = getLabel();
  const exact = getActiveAllExact();
  const excludes = getActiveExclusions(langs);
  const cmp = proton ? ':comparator "i;unicode-casemap" ' : "";
  const action = mode === "archive"
    ? `fileinto "${label.replaceAll('"', '\\"')}";\n  addflag "\\\\Seen";`
    : (proton ? 'fileinto "trash";' : 'fileinto "Trash";');

  const lines = [
    `# mail-policy-filters v${state.data.version} (${state.data.updated})`,
    `# Target: ${proton ? "Proton Mail" : "Generic Sieve (Fastmail / Dovecot / Roundcube / Stalwart)"}`,
    `# Languages: ${langs.map(l => l.toUpperCase()).join(", ") || "none"}`,
    `# Packs: ${[...state.packs].join(", ") || "none"}`,
    `# Mode: ${mode === "archive" ? `Move to "${label}" and mark as read` : "Move to Trash"}`,
    "",
  ];

  if (proton) {
    lines.push(
      'require ["include", "environment", "variables", "relational", "comparator-i;ascii-numeric", "spamtest", "fileinto", "imap4flags"];',
      "",
      "# Skip messages already classified as spam by Proton",
      'if allof (environment :matches "vnd.proton.spam-threshold" "*",',
      '          spamtest :value "ge" :comparator "i;ascii-numeric" "${1}") {',
      "  return;",
      "}",
      ""
    );
  } else {
    lines.push('require ["fileinto", "imap4flags"];', "");
  }

  if (state.excludedSenders.length) {
    const domains = state.excludedSenders.filter(s => !s.includes("@"));
    const addrs = state.excludedSenders.filter(s => s.includes("@"));
    if (domains.length) {
      lines.push(
        "# User-excluded sender domains",
        `if address :domain :is "From" ${sieveList(domains, "  ")} {`,
        "  stop;",
        "}",
        ""
      );
    }
    if (addrs.length) {
      lines.push(
        "# User-excluded sender addresses",
        `if address :is "From" ${sieveList(addrs, "  ")} {`,
        "  stop;",
        "}",
        ""
      );
    }
  }

  if (excludes.length) {
    lines.push(
      "# Safety exclusions: skip important financial, security, tax, or renewal subjects",
      `if header ${cmp}:contains "Subject" ${sieveList(excludes, "  ")} {`,
      "  stop;",
      "}",
      ""
    );
  }

  if (exact.length) {
    lines.push(
      "# Rule 1: High-signal exact phrases",
      `if header ${cmp}:contains "Subject" ${sieveList(exact, "  ")} {`,
      `  ${action}`,
      "  stop;",
      "}",
      ""
    );
  }

  let ruleNum = 2;
  for (const lang of langs) {
    const paired = getActivePaired(lang);
    if (!paired || !paired.change.length || !paired.legal.length) continue;
    lines.push(
      `# Rule ${ruleNum}: Paired ${lang.toUpperCase()} match (change verb AND legal noun)`,
      "if allof (",
      `  header ${cmp}:contains "Subject" ${sieveList(paired.change, "    ")},`,
      `  header ${cmp}:contains "Subject" ${sieveList(paired.legal, "    ")}`,
      ") {",
      `  ${action}`,
      "  stop;",
      "}",
      ""
    );
    ruleNum++;
  }

  return lines.join("\n");
}

function buildThunderbird(mode) {
  const label = getLabel();
  const exact = getActiveAllExact();
  const excludes = getActiveExclusions();
  const esc = s => s.replaceAll('"', "");
  const lines = [
    'version="9"',
    'logging="no"',
  ];

  if (state.excludedSenders.length) {
    const senderCond = state.excludedSenders.map(s => `(from,contains,"${esc(s)}")`).join(" OR ");
    lines.push(
      `name="${label} — Excluded Senders"`,
      'enabled="yes"',
      'type="17"',
      'action="Stop execution"',
      `condition="${senderCond}"`
    );
  }

  if (excludes.length) {
    lines.push(
      `name="${label} — Safety Skip"`,
      'enabled="yes"',
      'type="17"',
      'action="Stop execution"',
      `condition="${excludes.map(x => `(subject,contains,"${esc(x)}")`).join(" OR ")}"`
    );
  }

  lines.push(
    `name="${label} (${mode === "archive" ? "Archive" : "Trash"})"`,
    'enabled="yes"',
    'type="17"',
  );
  if (mode === "archive") {
    lines.push(
      'action="Move to folder"',
      `actionValue="mailbox://nobody@Local%20Folders/${encodeURIComponent(label)}"`,
      'action="Mark read"'
    );
  } else {
    lines.push('action="Delete"');
  }
  const exCond = excludes.map(x => `AND (subject,doesn't contain,"${esc(x)}")`).join(" ");
  const exactCond = exact.map(x => `(subject,contains,"${esc(x)}")`).join(" OR ");
  lines.push(`condition="${exactCond}${exCond ? " " + exCond : ""}"`);
  return lines.join("\n") + "\n";
}

function evaluateSubject(raw) {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  const langs = getSelectedLangs();

  for (const lang of langs) {
    const exList = state.data.keywords.exclusions.subject_exclude[lang] || [];
    for (const ex of exList) {
      if (s.includes(ex.toLowerCase())) {
        return { status: "safe", reason: `Protected by ${lang.toUpperCase()} safety exclusion`, detail: ex };
      }
    }
  }

  for (const lang of langs) {
    for (const ph of getActiveExact(lang)) {
      if (s.includes(ph.toLowerCase())) {
        return { status: "match", reason: `Matched ${lang.toUpperCase()} exact phrase`, detail: ph };
      }
    }
  }

  for (const lang of langs) {
    const paired = getActivePaired(lang);
    if (!paired) continue;
    const c = paired.change.find(t => s.includes(t.toLowerCase()));
    const l = paired.legal.find(t => s.includes(t.toLowerCase()));
    if (c && l) {
      return { status: "match", reason: `Matched ${lang.toUpperCase()} paired rule`, detail: `${c} + ${l}` };
    }
  }

  return { status: "none", reason: "No match with current languages and category packs", detail: "" };
}

function renderStats() {
  const c = state.data.counts;
  const stats = [
    { value: c.languages, label: "Supported languages" },
    { value: c.exact_total, label: "Total exact phrases" },
    { value: c.exclusions_total, label: "Safety exclusions" },
    { value: getActiveAllExact().length, label: "Active phrases selected" },
    { value: buildGmailEntries().length, label: "Gmail chunks (<580 chars)" },
  ];
  document.getElementById("stats-grid").innerHTML = stats
    .map(s => `<div class="stat"><div class="stat-value">${s.value}</div><div class="stat-label">${s.label}</div></div>`)
    .join("");
}

function renderCustomizerToggles() {
  const langs = state.data.keywords.languages || {};
  const langEl = document.getElementById("lang-toggles");
  langEl.innerHTML = Object.entries(langs)
    .map(([code, meta]) => {
      const active = state.langs.has(code);
      const tag = meta.starter ? " (starter)" : "";
      return `<button type="button" class="pill-toggle ${active ? "active" : ""}" data-lang="${code}" aria-pressed="${active}">${escapeHtml(meta.short)} · ${escapeHtml(meta.name)}${tag}</button>`;
    })
    .join("");

  langEl.querySelectorAll("[data-lang]").forEach(btn => {
    btn.onclick = () => {
      const code = btn.dataset.lang;
      if (state.langs.has(code)) {
        if (state.langs.size === 1) {
          showToast("Keep at least one language selected");
          return;
        }
        state.langs.delete(code);
      } else {
        state.langs.add(code);
      }
      renderAll();
    };
  });

  const packs = state.data.keywords.category_packs || {};
  const packEl = document.getElementById("pack-toggles");
  packEl.innerHTML = Object.entries(packs)
    .map(([id, meta]) => {
      const active = state.packs.has(id);
      return `<button type="button" class="pill-toggle ${active ? "active" : ""}" data-pack="${id}" title="${escapeHtml(meta.description)}" aria-pressed="${active}">${escapeHtml(meta.name)}</button>`;
    })
    .join("");

  packEl.querySelectorAll("[data-pack]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.pack;
      if (state.packs.has(id)) {
        if (state.packs.size === 1) {
          showToast("Keep at least one category pack selected");
          return;
        }
        state.packs.delete(id);
      } else {
        state.packs.add(id);
      }
      renderAll();
    };
  });

  const langsList = getSelectedLangs().map(l => l.toUpperCase()).join(", ");
  const senderNote = state.excludedSenders.length
    ? ` · ${state.excludedSenders.length} excluded sender(s)`
    : "";
  document.getElementById("custom-summary").textContent =
    `Active: ${langsList} · ${getActiveAllExact().length} phrases · ${getActiveExclusions().length} safety exclusions · label "${getLabel()}"${senderNote}`;
}

function renderTester() {
  const el = document.getElementById("subject-tester-result");
  const res = evaluateSubject(state.testSubject);
  if (!res) {
    el.className = "tester-result muted small";
    el.textContent = "Enter a subject line above or click a sample to test against your active filter settings.";
    return;
  }
  const actionWord = state.mode === "archive" ? `Archive → "${getLabel()}"` : "Move to Trash";
  if (res.status === "safe") {
    el.className = "tester-result safe small";
    el.innerHTML = `<strong>PROTECTED (stays in Inbox)</strong> — ${escapeHtml(res.reason)}: <code>${escapeHtml(res.detail)}</code>`;
  } else if (res.status === "match") {
    el.className = "tester-result match small";
    el.innerHTML = `<strong>MATCH (${escapeHtml(actionWord)})</strong> — ${escapeHtml(res.reason)}: <code>${escapeHtml(res.detail)}</code>`;
  } else {
    el.className = "tester-result none small";
    el.innerHTML = `<strong>NO MATCH (stays in Inbox)</strong> — ${escapeHtml(res.reason)}.`;
  }
}

function renderProvider() {
  const panel = document.getElementById("provider-panel");
  const mode = state.mode;
  panel.setAttribute("aria-labelledby", `tab-${state.provider}`);

  if (state.provider === "gmail") {
    const entries = buildGmailEntries();
    const xml = buildGmailXml(mode);
    const filename = `gmail-policy-${mode}.xml`;
    const entriesHtml = entries
      .map((e, i) => `
        <div class="query-block">
          <div class="query-head">
            <strong>${escapeHtml(e.name)} <span class="muted small">(${e.subject.length} chars)</span></strong>
            <button class="btn btn-secondary" type="button" data-copy-entry="${i}">Copy query</button>
          </div>
          <pre>${escapeHtml(e.subject)}</pre>
        </div>
      `)
      .join("");

    panel.innerHTML = `
      <p class="muted small">
        Import the XML under <strong>Settings → See all settings → Filters and Blocked Addresses → Import filters</strong>.
        Parts like (1/3), (2/3), (3/3) run in <strong>parallel</strong> (not sequentially) because Gmail filter queries stop matching reliably past ~600 characters.
      </p>
      <div class="btn-row">
        <button class="btn" id="dl-gmail-xml" type="button">Download ${filename}</button>
        <button class="btn btn-secondary" id="copy-gmail-xml" type="button">Copy XML</button>
      </div>
      ${entriesHtml}
    `;
    panel.querySelector("#dl-gmail-xml").onclick = () => downloadFile(filename, xml, "application/xml");
    panel.querySelector("#copy-gmail-xml").onclick = () => copyText(xml, `Copied ${filename}`);
    panel.querySelectorAll("[data-copy-entry]").forEach(btn => {
      btn.onclick = () => {
        const entry = entries[Number(btn.dataset.copyEntry)];
        copyText(entry.subject, `Copied ${entry.name}`);
      };
    });
    return;
  }

  if (state.provider === "proton" || state.provider === "sieve") {
    const isProton = state.provider === "proton";
    const script = buildSieve(isProton, mode);
    const filename = isProton ? `policy-updates-${mode}.sieve` : `generic-${mode}.sieve`;
    const note = isProton
      ? `Single combined Sieve filter (fits Proton Free's 1-filter limit). Create folder <code>${escapeHtml(getLabel())}</code> first for Archive mode.`
      : `Standard RFC 5228 Sieve script for Fastmail, Dovecot, Roundcube, Stalwart, Mailbox.org, and Migadu.`;

    panel.innerHTML = `
      <p class="muted small">${note}</p>
      <div class="btn-row">
        <button class="btn" id="copy-sieve" type="button">Copy Sieve script</button>
        <button class="btn btn-secondary" id="dl-sieve" type="button">Download ${filename}</button>
      </div>
      <pre class="code-box">${escapeHtml(script)}</pre>
    `;
    panel.querySelector("#copy-sieve").onclick = () => copyText(script, `Copied ${filename}`);
    panel.querySelector("#dl-sieve").onclick = () => downloadFile(filename, script);
    return;
  }

  if (state.provider === "outlook") {
    const phrases = getActiveAllExact();
    const excludes = getActiveExclusions();
    const actionText = mode === "archive"
      ? `<strong>Move to</strong> → <code>${escapeHtml(getLabel())}</code> + <strong>Mark as read</strong>`
      : "<strong>Delete</strong>";
    const senderNote = state.excludedSenders.length
      ? ` Also exclude senders: <code>${escapeHtml(state.excludedSenders.join(", "))}</code>.`
      : "";
    panel.innerHTML = `
      <p class="muted small">
        In Outlook.com / New Outlook: <strong>Settings → Mail → Rules → + Add new rule</strong>.
        Condition: <strong>Subject includes</strong> (multiple entries behave as OR).
        Action: ${actionText}. Add the safety exclusions under <strong>Add an exception</strong>.${senderNote}
      </p>
      <div class="btn-row">
        <button class="btn" id="copy-ol-all" type="button">Copy Active Phrases (${phrases.length})</button>
        <button class="btn btn-secondary" id="copy-ol-ex" type="button">Copy Exclusions (${excludes.length})</button>
      </div>
      <div class="chips">${phrases.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
    `;
    panel.querySelector("#copy-ol-all").onclick = () => copyText(phrases.join("\n"), `Copied ${phrases.length} phrases`);
    panel.querySelector("#copy-ol-ex").onclick = () => copyText(excludes.join("\n"), `Copied ${excludes.length} exclusions`);
    return;
  }

  if (state.provider === "thunderbird") {
    const dat = buildThunderbird(mode);
    const filename = `msgFilterRules-${mode}.dat`;
    panel.innerHTML = `
      <p class="muted small">
        For <strong>Mozilla Thunderbird</strong>: close Thunderbird, place <code>msgFilterRules.dat</code> inside your account's <code>ImapMail/&lt;server&gt;/</code> or <code>Mail/&lt;server&gt;/</code> folder (back up any existing rules first), and reopen.
        For <strong>Apple Mail</strong>, copy the plain-text phrase list from the Outlook tab into <em>Settings → Rules</em>.
      </p>
      <div class="btn-row">
        <button class="btn" id="dl-tb" type="button">Download ${filename}</button>
        <button class="btn btn-secondary" id="copy-tb" type="button">Copy Rules</button>
      </div>
      <pre class="code-box">${escapeHtml(dat)}</pre>
    `;
    panel.querySelector("#dl-tb").onclick = () => downloadFile(filename, dat);
    panel.querySelector("#copy-tb").onclick = () => copyText(dat, `Copied ${filename}`);
  }
}

function filterTerms(list) {
  const q = state.search.trim().toLowerCase();
  if (!q) return list;
  return list.filter(t => t.toLowerCase().includes(q));
}

function renderKeywords() {
  const panel = document.getElementById("keyword-panel");
  const kw = state.data.keywords;
  const langs = getSelectedLangs();
  panel.setAttribute("aria-labelledby", `kw-tab-${state.kwTab}`);

  if (state.kwTab === "exact") {
    const blocks = langs.map(lang => {
      const items = filterTerms(kw.exact_phrases[lang] || []);
      const name = kw.languages?.[lang]?.name || lang.toUpperCase();
      if (!items.length && state.search.trim()) return "";
      return `<h3>${escapeHtml(name)} (${items.length})</h3><div class="chips">${items.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>`;
    }).filter(Boolean);
    panel.innerHTML = blocks.length ? blocks.join("<div style='height:14px'></div>") : `<p class="muted">No phrases match "${escapeHtml(state.search)}".</p>`;
    return;
  }

  if (state.kwTab === "paired") {
    const blocks = langs.map(lang => {
      const p = kw.paired_rules[lang];
      if (!p) return "";
      const c = filterTerms(p.change_terms || []);
      const l = filterTerms(p.legal_terms || []);
      const name = kw.languages?.[lang]?.name || lang.toUpperCase();
      return `
        <h3>${escapeHtml(name)} — Change terms (${c.length})</h3>
        <div class="chips">${c.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
        <h3 style="margin-top:10px">${escapeHtml(name)} — Legal terms (${l.length})</h3>
        <div class="chips">${l.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
      `;
    }).filter(Boolean);
    panel.innerHTML = `<p class="muted small">Matches only when the subject contains at least one <strong>change word</strong> AND one <strong>legal noun</strong> from the same language.</p>` + blocks.join("<div style='height:14px'></div>");
    return;
  }

  if (state.kwTab === "marketing") {
    const m = kw.category_packs?.marketing?.phrases || {};
    const blocks = langs.map(lang => {
      const items = filterTerms(m[lang] || []);
      const name = kw.languages?.[lang]?.name || lang.toUpperCase();
      if (!items.length) return "";
      return `<h3>${escapeHtml(name)} (${items.length})</h3><div class="chips">${items.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>`;
    }).filter(Boolean);
    panel.innerHTML = `<p class="muted small">Optional pack (<strong>OFF by default</strong>). Enable it in the customizer above to include re-engagement and survey emails.</p>` + (blocks.join("<div style='height:14px'></div>") || `<p class="muted">No marketing phrases match.</p>`);
    return;
  }

  const blocks = langs.map(lang => {
    const items = filterTerms(kw.exclusions.subject_exclude[lang] || []);
    const name = kw.languages?.[lang]?.name || lang.toUpperCase();
    if (!items.length) return "";
    return `<h3>${escapeHtml(name)} safety exclusions (${items.length})</h3><div class="chips">${items.map(t => `<span class="chip exclude">${escapeHtml(t)}</span>`).join("")}</div>`;
  }).filter(Boolean);
  const omitted = kw.exclusions.deliberately_omitted_single_words || [];
  panel.innerHTML = `
    <p class="muted small">Messages whose subjects contain any of these words are <strong>never</strong> archived or deleted.</p>
    ${blocks.join("<div style='height:14px'></div>")}
    <h3 style="margin-top:16px">Deliberately omitted single words</h3>
    <ul class="small muted">
      ${omitted.map(o => `<li><code>${escapeHtml(o.term)}</code> — ${escapeHtml(o.reason)}</li>`).join("")}
    </ul>
  `;
}

function renderAll() {
  renderStats();
  renderCustomizerToggles();
  renderTester();
  renderProvider();
  renderKeywords();
}

function wireTablist(selector, onSelect) {
  const tabs = Array.from(document.querySelectorAll(selector));
  const activate = (target, focus = false) => {
    tabs.forEach(t => {
      const selected = t === target;
      t.classList.toggle("active", selected);
      t.setAttribute("aria-selected", String(selected));
      t.setAttribute("tabindex", selected ? "0" : "-1");
    });
    if (focus) target.focus();
    onSelect(target);
  };

  tabs.forEach((tab, idx) => {
    tab.onclick = () => activate(tab);
    tab.onkeydown = e => {
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = tabs.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        activate(tabs[nextIdx], true);
      }
    };
  });
}

function wireEvents() {
  document.querySelectorAll(".seg-btn").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".seg-btn").forEach(b => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      state.mode = btn.dataset.mode;
      renderTester();
      renderProvider();
    };
  });

  wireTablist(".tab", btn => {
    state.provider = btn.dataset.provider;
    renderProvider();
  });

  wireTablist(".kw-tab", btn => {
    state.kwTab = btn.dataset.kw;
    renderKeywords();
  });

  document.getElementById("keyword-search").oninput = e => {
    state.search = e.target.value;
    renderKeywords();
  };

  document.getElementById("custom-label-input").oninput = e => {
    state.label = e.target.value;
    renderCustomizerToggles();
    renderTester();
    renderProvider();
  };

  document.getElementById("custom-senders-input").oninput = e => {
    state.excludedSenders = parseSenders(e.target.value);
    renderCustomizerToggles();
    renderProvider();
  };

  const testerInput = document.getElementById("subject-tester-input");
  testerInput.oninput = e => {
    state.testSubject = e.target.value;
    renderTester();
  };
  document.getElementById("subject-tester-clear").onclick = () => {
    testerInput.value = "";
    state.testSubject = "";
    renderTester();
    testerInput.focus();
  };
  document.querySelectorAll("[data-sample]").forEach(btn => {
    btn.onclick = () => {
      testerInput.value = btn.dataset.sample;
      state.testSubject = btn.dataset.sample;
      renderTester();
    };
  });
}

async function boot() {
  wireEvents();
  const res = await fetch("data.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  state.data = await res.json();
  document.getElementById("version-meta").textContent = `v${state.data.version} · updated ${state.data.updated}`;
  renderAll();
}

boot().catch(err => {
  document.getElementById("provider-panel").innerHTML = `<p class="muted">Failed to load filter data: ${escapeHtml(err.message)}</p>`;
});
