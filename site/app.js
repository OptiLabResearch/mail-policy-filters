const state = {
  data: null,
  mode: "archive",
  provider: "gmail",
  kwTab: "exact_en",
  search: "",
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

function renderStats() {
  const c = state.data.counts;
  const stats = [
    { value: c.exact_en, label: "English exact phrases" },
    { value: c.exact_sv, label: "Swedish exact phrases" },
    { value: c.paired_en_change + c.paired_sv_change, label: "Paired change verbs" },
    { value: c.exclusions_en + c.exclusions_sv, label: "Safety exclusions" },
    { value: state.data.artifacts.gmail_entries.length, label: "Gmail chunks (<580 chars)" },
  ];
  document.getElementById("stats-grid").innerHTML = stats
    .map(s => `<div class="stat"><div class="stat-value">${s.value}</div><div class="stat-label">${s.label}</div></div>`)
    .join("");
}

function renderProvider() {
  const panel = document.getElementById("provider-panel");
  const art = state.data.artifacts;
  const mode = state.mode;

  if (state.provider === "gmail") {
    const xml = mode === "archive" ? art.gmail_archive_xml : art.gmail_trash_xml;
    const filename = `gmail-policy-${mode}.xml`;
    const entriesHtml = art.gmail_entries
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
        Import the XML under <strong>Settings → See all settings → Filters and Blocked Addresses → Import filters</strong>
        (adds all filters at once), or copy each query into Gmail's <strong>Subject</strong> search field.
      </p>
      <p class="muted small">
        <strong>Why are there multiple parts like (1/3), (2/3), (3/3)?</strong>
        They are <strong>not</strong> sequential stages — they are parallel parts of the same filter that all run at the same time.
        Gmail filter queries can silently stop matching past ~600 characters, so the full English and Swedish lists are automatically split into chunks under 580 characters.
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
        const entry = art.gmail_entries[Number(btn.dataset.copyEntry)];
        copyText(entry.subject, `Copied ${entry.name}`);
      };
    });
    return;
  }

  if (state.provider === "proton" || state.provider === "sieve") {
    const isProton = state.provider === "proton";
    const script = isProton
      ? (mode === "archive" ? art.proton_archive_sieve : art.proton_trash_sieve)
      : (mode === "archive" ? art.generic_archive_sieve : art.generic_trash_sieve);
    const filename = isProton ? `policy-updates-${mode}.sieve` : `generic-${mode}.sieve`;
    const note = isProton
      ? "Single combined Sieve filter (EN + SV + safety exclusions) — fits Proton Free's 1-filter limit. Create folder <code>Policy Updates</code> first for Archive mode."
      : "Standard RFC 5228 Sieve script for Fastmail, Dovecot, Roundcube, Stalwart, Mailbox.org, and Migadu.";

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
    const en = state.data.keywords.exact_phrases.en;
    const sv = state.data.keywords.exact_phrases.sv;
    const actionText = mode === "archive"
      ? "<strong>Move to</strong> → <code>Policy Updates</code> + <strong>Mark as read</strong>"
      : "<strong>Delete</strong>";
    panel.innerHTML = `
      <p class="muted small">
        In Outlook.com / New Outlook: <strong>Settings → Mail → Rules → + Add new rule</strong>.
        Condition: <strong>Subject includes</strong> (multiple entries behave as OR).
        Action: ${actionText}.
      </p>
      <div class="btn-row">
        <button class="btn" id="copy-ol-en" type="button">Copy EN list (${en.length})</button>
        <button class="btn btn-secondary" id="copy-ol-sv" type="button">Copy SV list (${sv.length})</button>
        <button class="btn btn-secondary" id="copy-ol-all" type="button">Copy Combined (${en.length + sv.length})</button>
      </div>
      <h3>English phrases</h3>
      <div class="chips">${en.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
      <h3 style="margin-top:16px">Swedish phrases</h3>
      <div class="chips">${sv.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
    `;
    panel.querySelector("#copy-ol-en").onclick = () => copyText(en.join("\n"), "Copied EN phrases");
    panel.querySelector("#copy-ol-sv").onclick = () => copyText(sv.join("\n"), "Copied SV phrases");
    panel.querySelector("#copy-ol-all").onclick = () => copyText([...en, ...sv].join("\n"), "Copied EN + SV phrases");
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

  if (state.kwTab === "exact_en" || state.kwTab === "exact_sv") {
    const lang = state.kwTab === "exact_en" ? "en" : "sv";
    const items = filterTerms(kw.exact_phrases[lang]);
    panel.innerHTML = items.length
      ? `<div class="chips">${items.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>`
      : `<p class="muted">No phrases match "${escapeHtml(state.search)}".</p>`;
    return;
  }

  if (state.kwTab === "paired") {
    const enC = filterTerms(kw.paired_rules.en.change_terms);
    const enL = filterTerms(kw.paired_rules.en.legal_terms);
    const svC = filterTerms(kw.paired_rules.sv.change_terms);
    const svL = filterTerms(kw.paired_rules.sv.legal_terms);
    panel.innerHTML = `
      <p class="muted small">Matches only when the subject contains at least one <strong>change word</strong> AND one <strong>legal noun</strong> from the same language.</p>
      <h3>English — Change terms (${enC.length})</h3>
      <div class="chips">${enC.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
      <h3 style="margin-top:14px">English — Legal terms (${enL.length})</h3>
      <div class="chips">${enL.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
      <h3 style="margin-top:14px">Swedish — Change terms (${svC.length})</h3>
      <div class="chips">${svC.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
      <h3 style="margin-top:14px">Swedish — Legal terms (${svL.length})</h3>
      <div class="chips">${svL.map(t => `<span class="chip">${escapeHtml(t)}</span>`).join("")}</div>
    `;
    return;
  }

  const exEn = filterTerms(kw.exclusions.subject_exclude.en);
  const exSv = filterTerms(kw.exclusions.subject_exclude.sv);
  const omitted = kw.exclusions.deliberately_omitted_single_words;
  panel.innerHTML = `
    <p class="muted small">Messages whose subjects contain any of these words are <strong>never</strong> archived or deleted by the Sieve filters.</p>
    <h3>English safety exclusions (${exEn.length})</h3>
    <div class="chips">${exEn.map(t => `<span class="chip exclude">${escapeHtml(t)}</span>`).join("")}</div>
    <h3 style="margin-top:14px">Swedish safety exclusions (${exSv.length})</h3>
    <div class="chips">${exSv.map(t => `<span class="chip exclude">${escapeHtml(t)}</span>`).join("")}</div>
    <h3 style="margin-top:16px">Deliberately omitted single words</h3>
    <ul class="small muted">
      ${omitted.map(o => `<li><code>${escapeHtml(o.term)}</code> — ${escapeHtml(o.reason)}</li>`).join("")}
    </ul>
  `;
}

function initTheme() {
  const saved = localStorage.getItem("mpf-theme");
  if (saved) document.documentElement.dataset.theme = saved;
  document.getElementById("theme-toggle").onclick = () => {
    const cur = document.documentElement.dataset.theme;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = cur ? (cur === "dark" ? "light" : "dark") : (prefersDark ? "light" : "dark");
    document.documentElement.dataset.theme = next;
    localStorage.setItem("mpf-theme", next);
  };
}

function wireEvents() {
  document.querySelectorAll(".seg-btn").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.mode = btn.dataset.mode;
      renderProvider();
    };
  });

  document.querySelectorAll(".tab").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.provider = btn.dataset.provider;
      renderProvider();
    };
  });

  document.querySelectorAll(".kw-tab").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".kw-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.kwTab = btn.dataset.kw;
      renderKeywords();
    };
  });

  document.getElementById("keyword-search").oninput = e => {
    state.search = e.target.value;
    renderKeywords();
  };
}

async function boot() {
  initTheme();
  wireEvents();
  const res = await fetch("data.json");
  state.data = await res.json();
  document.getElementById("version-meta").textContent = `v${state.data.version} · updated ${state.data.updated}`;
  renderStats();
  renderProvider();
  renderKeywords();
}

boot().catch(err => {
  document.getElementById("provider-panel").innerHTML = `<p class="muted">Failed to load filter data: ${escapeHtml(err.message)}</p>`;
});
