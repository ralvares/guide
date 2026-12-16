---
name: security-prep-kit
description: All-in-one skill for maintaining, harvesting, and expanding the Red Hat Security Prep Kit knowledge graph. Harvests official Red Hat documentation, verbose per-product "What's new" release notes (releases.yaml), CSAF VEX, MITRE ATT&CK, and Compliance Operator rules; maps customer questions, use-case tracks, 4-layer solutions, digestible in-app labs, Security 101 flashcards, and Pulse news without duplicating YAML; validates schemas, tests, and coverage end-to-end.
---

# Security Prep Kit — Unified Author & Harvester Skill

One single skill handles every task in this repository:
1. **Harvest & Release Notes (`releases.yaml`)** — discover latest product branches (OpenShift 5.0/4.22, RHACS 5.0/4.11, RHACM 5.0/2.17, Quay 3.16, RHTAS 1.5, RHTPA 3.2, OpenShift AI 3.x), extract official Red Hat release notes, and write **verbose, plain-English `content/portfolio/<product>/releases.yaml`** files (with `what_changed`, `why_it_matters`, and `deprecations` — never just thin doc links!).
2. **Use-Case & Track Expansion** — turn any customer pain point, product capability, compliance mandate, or seed into a full SA-ready track (executive story, 4-layer solution breakdown, discovery questions, objections, plain-English Q&As with `say_it_like_this`, demos/walkthroughs, digestible 3-step labs, compliance hub mappings, and honest boundaries) **with zero YAML duplication**.
3. **Pulse News & Live CSAF VEX** — turn Red Hat Security Blog posts, advisories, or trending CVEs into executive + practitioner briefings backed by live Red Hat CSAF 2.0 VEX data.
4. **Learning & Flashcards** — add Security 101 fundamentals (`category: fundamentals`) and platform glossary terms with everyday `analogy:` fields that feed `#/glossary` and `#/practice` 3D flashcards automatically.

---

## Core Rules (Read Before Writing Anything)

1. **Zero YAML duplication — single source of truth:**
   - Never copy product descriptions, answers, or control text across multiple files.
   - Always run `npm run find -- "<keywords>"` first. Extend existing nodes or add a `variants:` line on an existing question instead of creating a duplicate file.
   - One YAML update automatically powers Tracks (`#/track/:id`), the 5-Min Prep Builder (`#/prep`), Prep Sheets (`#/prep/:id`), Product pages (`#/product/:id`), Flashcards (`#/practice`), and Search (`#/search`).
2. **Follow the upward-only linking ladder** (full authority: `docs/yaml-reference.md` and `schemas/`):
   ```
   Pulse (news, cves) → Library (topics, terms, resources) → Use Cases (tracks, questions)
   → Proof (demos, manual-rules) → Capabilities (4-layer solution, outcomes, hubs, gaps)
   → Compliance (hubs, frameworks, controls, regulations) → Learn (labs)
   → Portfolio (products, releases.yaml, features) → People (segments, audiences) → Vocabularies
   ```
   Start every new file from `templates/<type>.yaml`. Never invent fields; experimental fields go under `x-`.
3. **4-Layer Use-Case-First Solution Model** (before recommending any product SKU):
   - **Layer 1 · People & Process:** governance, SLAs, access reviews, break-glass approvals, legal classification, IR runbooks.
   - **Layer 2 · Architecture & Segmentation:** network zones, multi-cluster / air-gapped topology, Hosted Control Planes, workload isolation.
   - **Layer 3 · Built-in Platform & Included Operators:** OpenShift core features & included operators (no extra SKU).
   - **Layer 4 · Add-on Products & Honest Partner Boundaries:** RHACS, RHACM, Quay, RHTAS, RHTPA, Lightwell, OpenShift AI — and say honestly when a partner (HSM, SIEM, PAM, WAF) or Tech Preview applies.
4. **Plain English, Modular Per-Product Answers & Honest Coverage (Never Mash Unrelated Products Together):**
   - Write for any audience from a non-technical salesperson or CISO down to a Kubernetes platform engineer. Avoid jargon and marketing adjectives.
   - **Never falsely bundle optional products into one monolithic claim:** Customers often use a third-party scanner (instead of RHACS) or want OpenShift + included operators only. In `say_it_like_this` ("In plain English") and `answer`, tell the problem-first end-to-end story clearly distinguishing **OpenShift built-in / included operators (no extra SKU)** from **optional add-on products**. Let the UI's modular `<ProductBreakdown />` and Customer Stack filter show each product's specific role cleanly.
   - **Explain Partial vs. Full coverage explicitly:** Every `partial` hub mapping in `content/capabilities/` MUST include `coverage_note: "Covered: ... Still needed: ..."` so SAs can always answer *"what is covered and what is missing?"* honestly.
5. **Red Hat Trusted Content First (Validate & Ground Everything) + Clarifying Questions for Non-Red Hat Sources:**
   - **Always search and validate against official Red Hat trusted publications FIRST:**
     - `https://www.redhat.com/en/blog/channel/security` (Security Signals, DORA, NIS2, EU CRA, PQC, Digital Sovereignty, AI Security, RHACS/OpenShift deep dives)
     - `https://docs.redhat.com` (official versioned OpenShift, RHACS, RHACM, Quay, RHTAS, RHTPA, OpenShift AI docs & release notes)
     - `https://access.redhat.com/security/cve/` & Red Hat CSAF 2.0 VEX feeds
     - Upstream Red Hat repos (`openshift/openshift-docs`, `stolostron/rhacm-docs`, `ComplianceAsCode/content`)
   - Use Red Hat's official compliance, regulation, and security blog articles to **cross-check and validate** every regulation page (DORA, NIS2, CRA, EU AI Act, BSI), use-case talk track, and Today Pulse briefing — never guess Red Hat's regulatory positioning when an official Red Hat blog or doc already exists.
   - **Mandatory human check for non-Red Hat sources:** If the user provides a third-party article, analyst report, vendor claim, or news link that is NOT from Red Hat:
     1. First check whether an official Red Hat publication, Security Blog post, or CVE/VEX advisory already exists on the topic and prefer it.
     2. If no official Red Hat source exists, **STOP before writing any YAML** and ask the user 2–4 concise clarifying questions:
        - What customer pain point, segment, or regional regulation triggered this?
        - Which of the 4 layers solves it (process, architecture, OpenShift built-in, add-on, or partner)?
        - Is there an official Red Hat stance/blog to cite, or should this be marked as an honest limit / partner boundary?
        - For Pulse news: what shelf life (30–90 days) and heat (`high | medium | low`) fit?
6. **No External `.adoc` Lab Links & No Confidential Leaks:**
   - All hands-on labs live in `content/learn/labs.yaml` as self-contained 3-step guides with official `docs.redhat.com` references only. Never link to external GitHub `.adoc` files.
   - Never include customer names, deal values, internal pricing, SKU guesses, or unannounced roadmap.

---

## Workflow 1: Harvest Latest Docs & Generate Verbose `releases.yaml` ("What's New")

When asked to check latest versions, refresh docs, or generate "What's new" for a product:

1. **Discover latest live branches:**
   ```bash
   npm run import:docs -- --discover
   ```
2. **Harvest security docs & raw release notes:**
   ```bash
   npm run import:docs -- --product ocp --version 5.0
   npm run import:docs -- --product rhacs --version 5.0
   npm run import:docs -- --product acm --version 5.0
   ```
3. **Write verbose, SA-ready `content/portfolio/<product>/releases.yaml`** (from `templates/releases.yaml`, validated by `schemas/releases.schema.json`):
   - **Never just paste doc links or boilerplate intros!** Read the actual release-note modules (`release_notes/` + included `modules/rn-*.adoc` or official `docs.redhat.com` release notes) and synthesize:
     - `version`, `status` (`current | eus | previous | upcoming`), `released`
     - `headline`: crisp 1-sentence theme of the release
     - `summary`: 2–4 sentence plain-English briefing for SAs and sales teams
     - `highlights`: every major security/platform change with `kind` (`new | enhanced | security | tech-preview | deprecated | removed`), verbose `what_changed`, sales-ready `why_it_matters`, and official `source` URL
     - `deprecations`: concrete upgrade checklist (`item`, `impact`, `replacement`)
     - `release_notes_url`: official Red Hat release notes index URL
   - Newest version MUST be first in `releases:`.
4. **Update affected feature maturity/versions** (`content/portfolio/<product>/features/*.yaml`) ONLY from official release notes. If uncertain, set `maturity: verify`, `status: draft`.

---

## Workflow 2: Expand a Track, Capability, or Customer Question

1. Check existing content first:
   ```bash
   npm run find -- "<keywords>"
   npm run coverage -- --seed <id>
   ```
2. Ensure an SA walking into a customer meeting has everything they need on that track:
   - **Track (`_track.yaml`)**: plain-English `primer` with analogy, 3-part `story` (`headline`, `today`, `if_nothing_changes`, `after`), **3–5 `discovery` questions**, **3–5 real customer `objections`** with crisp replies, `segment_notes` where industry changes the answer, `gaps`, and digestible `labs`.
   - **Questions (`questions/*.yaml`)**: cover distinct intents (`what-is-it`, `why-it-matters`, `how-it-works`, `how-to-prove`, `how-to-roll-out`, `how-it-compares`, `limits-and-gaps`, `compliance`, `whats-new`). Add realistic messy `variants:`, plain-English `answer`, `say_it_like_this:`, `difficulty`, and audience overrides where CISO vs. developer framing differs.
   - **Capabilities (`content/capabilities/<domain>/<id>.yaml`)**: fill `delivery_mode`, `solution_layers` (`process`, `architecture`, `platform`, `products`, `partners`), executive `outcomes` (`risk`, `metric`, `effort`, `money`), `hubs`, and `not_applicable` for non-applicable frameworks/regulations.
   - **Proof (`content/proof/<domain>/<id>.yaml`)**: at least one walkthrough or ≤10-min rehearsed demo per capability with `say / do / show / expect` on every step.
3. Loop until `npm run coverage -- --seed <id>` is clean (or list unsourced gaps under "Needs a human").

---

## Workflow 3: Add Pulse News & Live Red Hat CSAF 2.0 VEX

1. Prefer official Red Hat Security Blog (`https://www.redhat.com/en/blog/channel/security`) & Red Hat Advisory URLs. (Ask clarifying questions first for non-Red Hat sources.)
2. **ALWAYS use the official Red Hat CSAF 2.0 VEX JSON file** — NEVER rely on scraping the SPA HTML page at `https://access.redhat.com/security/cve/<CVE-ID>` (which can render empty or incomplete!):
   - Official CSAF 2.0 VEX URL pattern: `https://security.access.redhat.com/data/csaf/v2/vex/<yyyy>/<cve-lowercase>.json`
   - Create `content/pulse/cves/<yyyy>/<CVE-ID>.yaml` (component, versions, official sources including the CSAF VEX JSON URL).
   - Pull the real live VEX JSON into `imported/vex/<yyyy>/<CVE-ID>.yaml` using:
     ```bash
     npm run import:vex -- <CVE-ID>
     ```
   - Verify `found: true` and populated `products:` entries inside `imported/vex/<yyyy>/<CVE-ID>.yaml` (never leave a `found: false` stub when the CSAF 2.0 VEX JSON exists!).
3. Create `content/pulse/news/<yyyy>/<mm>/<slug>.yaml` linking `answer_with:` to existing tracks/questions/capabilities (never duplicating answers).
   - Note: "Are we affected?" automatically sorts CVEs newest-first.

---

## Workflow 4: Add Security 101 Terms & Digestible In-App Labs

- **Security 101 / Glossary (`content/library/glossary/<letter>/<slug>.yaml`)**:
  - Set `category: fundamentals | platform | architecture | compliance` and write a vivid everyday `analogy:`. It automatically appears in `#/glossary` AND `#/practice` 3D Flashcards.
- **Hands-on Lab (`content/learn/labs.yaml`)**:
  - Write `summary`, `goal`, `analogy`, and 3–4 digestible `steps` (`title`, `why`, copyable `command`, `expect`) with an official `docs.redhat.com` URL. Never link to external `.adoc` files.

---

## Quality Bar Checklist (Match This Bar on Every Contribution)

Before finishing any track, product, Q&A, lab, or Pulse briefing, verify every item meets this exact quality standard:
- **Scope:** Strictly OpenShift-based Red Hat security & AI portfolio (OpenShift, 16 Included Operators, RHACS, RHACM, Quay, RHTAS, RHTPA, Red Hat Lightwell, Hardened Images, OpenShift AI / OpenShell / TrustyAI, Red Hat Connectivity Link / Kuadrant, Keycloak, RHCS, Lightspeed, RHDH). **Do NOT add standalone RHEL or Ansible product entries.**
- **Conversation Track (`_track.yaml`) depth:** Every track MUST include a plain-English `primer` with analogy, 3-part `story`, **4–5 sharp `discovery` questions** (`ask`, `listen_for`, valid `leads_to`), **4–5 realistic customer `objections`** (with honest, modular replies — never falsely bundling optional add-ons with built-in OpenShift), industry `segment_notes`, honest `gaps`, and self-contained `labs`.
- **Modular Per-Product Q&As (`questions/*.yaml`):** Write jargon-free `say_it_like_this` ("In plain English") and `answer` clearly separating **OpenShift built-in / included operators (no extra SKU)** from **optional add-on products**. Customers may use another vendor scanner (not RHACS) and toggle products off in the UI — never write monolithic bundled claims.
- **Transparent Partial Coverage (`capabilities/*.yaml`):** Every `partial` hub mapping MUST include `coverage_note: "Covered: ... Still needed: ..."` explaining both what is covered and what is missing.
- **Verbose Product "What's New" (`portfolio/<product>/releases.yaml`):** Full plain-English `headline`, `summary`, per-feature `what_changed` + `why_it_matters` + official `source`, and concrete `deprecations` (`item`, `impact`, `replacement`) — never raw doc links.
- **Actionable Pulse News (`pulse/news/.../*.yaml`):** Always link `answer_with.questions` and `answer_with.capabilities` + `topics` + `cves` so the build automatically derives clickable **Product tags**, **Track chips**, **Quick Q&A jumps**, and **Demo buttons** with zero YAML duplication.
- **Live CSAF 2.0 VEX JSON (never empty CVE HTML pages):** Always pull CVEs via `npm run import:vex -- <CVE-ID>` from `https://security.access.redhat.com/data/csaf/v2/vex/<yyyy>/<cve-lowercase>.json` and confirm `found: true` with populated product verdicts.

## Finish: Always Validate, Test & Build

Run every check before finishing:
```bash
npm run sync:forms
npm run validate
npm run test
npm run build:data
npx tsc -p site && npx vite build site
npm run build:offline
npm run page-check
```
Every new file starts as `status: draft`. Update `CHANGELOG.md` and `docs/yaml-reference.md` whenever schemas or UX change.
