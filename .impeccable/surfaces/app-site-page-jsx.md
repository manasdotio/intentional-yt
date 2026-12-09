---
version: 1
slug: "app-site-page-jsx"
primary_target: "app/(site)/page.jsx"
related_targets: []
---

# Surface Brief: Landing Page (`/`)

- **Target**: `app/(site)/page.jsx`
- **Visitor Mode**: `Persuade`
- **Build Path**: `code` (`.impeccable/config.json`)

## Strategy
- **Audience & Job**: Overwhelmed desktop YouTube learners, developers, ADHD-conscious users, and privacy-skeptical evaluators deciding within 10 seconds whether Intentional YT genuinely quiets YouTube without breaking search/subscriptions, hidden paywalls, or invasive permissions.
- **Core Action**: Desktop visitors install directly from their browser store (`Chrome`, `Firefox`, `Edge`); mobile visitors test the interactive preview and copy/share the desktop install link.
- **Protected Invariants**: Preserve all existing sub-routes (`/tools`, `/blog`, `/for/*`, `/pro`, `/privacy`, `/uninstall`), canonical metadata, JSON-LD graph, `<p className="hero-subtitle">{APP_CONFIG.description}</p>`, and 8 no-JS `<details className="faq-item">` entries checked by `scripts/audit-seo.mjs`.

## Direction contract

- **THESIS**: Build a calm archival editorial product page where visitors prove the distraction-to-focus cut themselves in the first viewport—refusing the generic SaaS split-hero-plus-sticker-collage, tilted decorative blobs, eyebrow kickers, and buried raw-form `<details>` simulators.
- **OWN-WORLD**: Mineral Archival Paper ground (`#F5F7F6` light / `#0E1211` dark), crisp paper cards (`#FFFFFF` / `#18201D`), deep carbon-charcoal ink (`#141917` / `#F2F5F3`), muted stone-slate secondary text (`#434D48` / `#B4C0BA`), and one functional Deep Intentional Teal accent (`#145345` light / `#4DD4A9` dark) with muted crimson (`#B91C3C` / `#FB7185`) reserved strictly for distraction/before comparisons. Display headings in `Bricolage Grotesque`, UI & reading copy in `Public Sans`, tabular timers/permissions/codes in `JetBrains Mono`.
- **STORY**: Visitor opens `/` -> immediately flips the Hero `Protections: OFF <-> ON` switch to see Shorts, Up Next, and clickbait vanish in real time -> tests presets (`Balanced`, `Anti-Shorts`, `15-Video Cap`, `Deep Work`), thumbnail neutralization, channel/keyword filters, and daily watch limits in an open extension-faithful Focus Workbench -> inspects verifiable proof (`document_start` CSS, exact `manifest.json` `youtube.com`-only permissions, clear Free Forever vs. Open Pro Preview Beta) -> installs in 1 click (or copies desktop link on mobile).
- **FIRST VIEWPORT**: Asymmetric 2-column grid within `<=700px` desktop height: left column pairs a clean `Bricolage Grotesque` H1 (no eyebrow kicker, no italic serif split), `p.hero-subtitle`, a single primary browser CTA (mobile: `"Try live workbench"` + `"Copy desktop install link"`), and one compact trust/browser line; right column renders an un-obscured interactive YouTube stage with a live `Protections: OFF <-> ON` toggle pill docked in a clean browser bar plus real `BETA`-synced popup screenshot access without overlapping or clipping content.
- **FORM**: Mineral Archival Paper + Deep Intentional Teal 5-band architecture (`seed:13b14930ba82cf8a`; system discipline raised from `craft-making-coptic-exposed-binding` [nothing hidden—real mechanism & permissions exposed] and `operate-a-cutting-bench-select-rail` [explicit kept-vs-cut stream distinction]).
- **FINISH**: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
