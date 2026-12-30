# Design Brief — mail-policy-filters Site

## Audience & Main Action
- **Audience:** English and Swedish email users (Gmail, Outlook, Proton Mail, Fastmail/Sieve) looking for zero-access, server-side filters to silence Terms of Service / Privacy Policy / GDPR notifications safely.
- **Main action:** Pick a provider and action mode (`Archive (Safe)` default vs `Trash`), then copy or download the ready-to-import filter in one click.
- **Primary information:** Safety-first callout, provider filter artifacts (`gmail`, `proton`, `outlook`, `sieve`), searchable EN/SV keyword & safety exclusion dictionary, and built-in bulk-unsubscribing summary.
- **Omitted:** No analytics/tracking banners, no external fonts, no marketing clutter, no bespoke theme engine.

## Theme & Appearance System
- **Token source:** Shared `OptiLabResearch/web-themes` **v1.1.1** self-hosted in `site/vendor/` (`web-themes-init.js`, `web-themes.min.css`, `web-themes-element.js`, plus `web-themes-LICENSE` and `web-themes-THIRD_PARTY_NOTICES.md`).
- **Namespace:** `mail-policy-filters` (`data-namespace="mail-policy-filters"`).
- **Defaults:** `data-theme="default"`, `data-mode="system"`, `data-style="modern"`.
- **Menu:** `<wt-appearance-picker show-label namespace="mail-policy-filters"></wt-appearance-picker>` in the sticky topbar header (popover on desktop, bottom sheet on mobile, full keyboard support).
- **Supported combos:** All 7 themes × 3 modes × 4 styles (56 combinations), WCAG 2.2 AA contrast verified upstream across all 14 palettes.
- **CSP compatibility:** Synchronous external `vendor/web-themes-init.js` in `<head>` prevents FOUC with zero inline `<script>` blobs.

## Semantic Tokens & Styling
- Use `--wt-*` tokens directly (`--wt-bg`, `--wt-surface`, `--wt-surface-hover`, `--wt-text`, `--wt-text-secondary`, `--wt-text-muted`, `--wt-border`, `--wt-accent`, `--wt-accent-fg`, `--wt-accent-soft`, `--wt-warning-soft`, `--wt-warning-border`, `--wt-warning-text`, `--wt-radius-md`, `--wt-card-radius`, `--wt-card-shadow`, `--wt-ring`).
- **Typography:** System font stack (`--wt-font-heading`, `--wt-font-body`, `--wt-font-mono`), zero external font requests, tabular numerals for stats.
- **Code blocks:** Keep dark high-contrast surface (`#0f172a` / `#e2e8f0`) in both light and dark modes so XML/Sieve/query snippets stay legible regardless of palette.

## Component & Accessibility Constraints
- **Tabs & segmented controls:** Proper `role="tablist"`, `role="tab"`, `aria-selected`, `aria-pressed`, `role="tabpanel"`, visible `:focus-visible` ring (`--wt-ring`), and Left/Right/Home/End keyboard navigation.
- **States:** Empty search state shows clear message; copy/download actions announce via `role="status" aria-live="polite"` toast; error state shown cleanly if `data.json` fails to load.
- **Mobile & reduced motion:** Responsive sticky header wraps cleanly at `390px` width; `prefers-reduced-motion: reduce` disables smooth transitions.
- **Units & non-color status:** Always show character counts (e.g. `(512 chars)`) and labels (`Archive (Safe)`, `Trash`) alongside visual styling.

## Verification Screen
- Primary page `site/index.html` checked at desktop (`1280×800`) and mobile (`390×844`) across light and dark modes, with appearance menu opened and keyboard-tested.
