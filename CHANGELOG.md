# Security Prep Kit — Updates & Delivery Log

Living record of implemented architecture, content, skills, and UX milestones.

---

## 2026-12-16 (v1.8) — Track & Prep Builder UX Overhaul (Working Customer Stack Filter, Active-Only Lifecycle Flow & Decluttered Q&A)

- **Customer Stack Filter Actually Filters Everything Live** ([TrackPage.tsx](site/src/pages/TrackPage.tsx), [PrepBuilderPage.tsx](site/src/pages/PrepBuilderPage.tsx)):
  - Moved the **Customer stack** bar to the top of the Track workspace so switching between `All Red Hat stack` and `OpenShift + Included Operators only` (or toggling any individual product) updates **all tabs live** (`1. Learn the basics`, `3. Customer Q&A`, and `4. Show & prove`) and clearly highlights the active preset button.
  - Clicking `OpenShift + Included Operators only` (or excluding add-ons) now **immediately filters the Q&A list**, updates the live counter (`Showing X of Y questions covered by your selected stack`), hides excluded product chips, updates the 4-layer breakdown & lifecycle cards, and tucks excluded add-on-only questions into a collapsible `Requires excluded add-on products (N)` disclosure.
  - Applied the same live filtering to both Q&As and Features inside **5-Minute Prep Builder** ([PrepBuilderPage.tsx](site/src/pages/PrepBuilderPage.tsx)).
- **Redesigned "Where this protects your delivery lifecycle"** (`1. Learn the basics`): Replaced the 7-column box of empty `—` dashes with a clean active-only gallery showing each active stage's plain-English description and clickable, tier-colored product chips.
- **Decluttered `3. Customer Q&A` & Human-Readable Discovery Links**:
  - Replaced the 360px 3-row audience wall with a calm 2-line filter bar (`Search + Difficulty` and compact `Talking to:` chips with `+ More roles` toggle).
  - Removed noisy 4-layer colored pills from collapsed Q&A headers and removed the redundant duplicate `<FeaturesTable />` inside expanded Q&As (already rendered modularly in `<ProductBreakdown />`).
  - Resolved raw file slugs in `2. Pitch & objections` (`Leads to`) to real clickable customer question text that jumps straight into `3. Customer Q&A` with that question open.

## 2026-12-16 (v1.7) — Universal Compliance & Audits 101 Flashcards, RHDA, Konflux Downstream (RHADS-SSC), Mend Renovate + Lightwell, Hardened Images (`images.redhat.com`) & Hard-Coded Red Hat Sources

- **Upgraded `Compliance & Audits 101` Flashcards Deck** ([build-data.mjs](scripts/build-data.mjs), [strings.ts](site/src/strings.ts)): Removed country-specific regional regulation spam (`AE`/`QA`/`SA`/`GB`/`DE` stay searchable on `#/frameworks`) and replaced the deck with **33 globally useful flashcards**: **12 universal Compliance & Audit 101 concepts** (10 new glossary terms with vivid everyday analogies in `content/library/glossary/`, e.g., *Regulation vs. Framework vs. Benchmark*, *Continuous Compliance*, *Objective Audit Evidence*, *Compensating Control*, *GRC*, *Segregation of Duties*, *Remediation SLA*, *Data Residency vs. Sovereignty*, *Control Mapping*, *Management Audits vs. Technical Scans*) + **14 Shared Control Hub Full-Compliance Blueprints** + **7 Global Frameworks**.
- **Expanded Supply Chain Portfolio (OpenShift-only)**:
  - Added **Red Hat Dependency Analytics (RHDA)** (`content/portfolio/rhda/`) for IDE & CI software composition analysis backed by RHTPA & Red Hat VEX.
  - Added **Red Hat Advanced Developer Suite — Software Supply Chain (RHADS-SSC / Konflux downstream)** (`content/portfolio/rhads-ssc/`) with hermetic SLSA Level 3 builds, Renovate automation, and verbose `releases.yaml`.
  - Added **Automated Lightwell patch pull requests with Mend Renovate** (`content/portfolio/lightwell/features/automated-renovate-updates.yaml`), new Q&A (`automate-secure-builds-and-dependency-updates.yaml`), and Today Pulse briefing citing `https://developers.redhat.com/articles/2026/11/20/automate-lightwell-updates-mend-renovate`.
  - Updated **Red Hat Hardened Images** to official catalog `https://images.redhat.com/` and added official Red Hat resources for `https://developers.redhat.com/topics/security` and `https://images.redhat.com/`.
- **Hard-Coded Official Red Hat Source Registry**: Locked all authoritative Red Hat sources (`docs.redhat.com`, `redhat.com/en/blog/channel/security`, `developers.redhat.com/topics/security`, `images.redhat.com`, `redhat.com/en/lightwell`, `security.access.redhat.com/data/csaf/v2/vex/`, `access.redhat.com/security/pqc/`, and official Red Hat GitHub repos) directly into [SKILL.md](skills/security-prep-kit/SKILL.md) and [content/pulse/_sources.yaml](content/pulse/_sources.yaml).

## 2026-12-16 (v1.6) — Full-Repository 1-by-1 Audit, "How to Achieve Full Compliance" Blueprint UX & Self-Improved Skill

- **Replaced scary `Partial coverage` badges with a positive "How to achieve full compliance" Blueprint** ([ComplianceBlueprint.tsx](site/src/components/ComplianceBlueprint.tsx), [CompliancePages.tsx](site/src/pages/CompliancePages.tsx), [EntityDetailPages.tsx](site/src/pages/EntityDetailPages.tsx), [TrackPage.tsx](site/src/pages/TrackPage.tsx)):
  - Removed all `Partial coverage` / `Full coverage` labels and heavy `<CoverageLegend />` boxes across Control Detail, Capability Detail, Regulation Detail, and Track Q&A tabs.
  - Added `customer_responsibility:` to all 14 compliance hubs (`content/compliance/hubs/*.yaml`) and auto-computed `compliance_blueprint` in [build-data.mjs](scripts/build-data.mjs), showing how **Included with the platform** capabilities combine with **Optional add-ons** and **Your organization & external systems** to achieve full compliance.
- **Exhaustive 1-by-1 Audit & Upgrade across ALL 14 Tracks (109 track & Q&A files)**:
  - Fixed over-promises and built-in OpenShift omissions across every track (`skip-secrets-entirely` & `authenticate-without-static-secrets` now layer Built-in OpenShift Bound SA OIDC Tokens + Cloud Credential Operator STS → Included ZTWIM → honest legacy DB/SaaS static-secret limit; `is-traffic-encrypted-inside` clarifies opt-in IPsec & Service Mesh mTLS; `block-unsigned-images` & `know-redeployed-images-clean` lead with built-in OpenShift `ClusterImagePolicy`; `prove-resilience-regulator` separates native `etcd` snapshots from included OADP; `stop-attack-automatically` states honest RCE recurrence limits; `passwords-hardcoded-images` leads with Git scanners + built-in `ValidatingAdmissionPolicy`).
  - Removed every stray standalone RHEL / Ansible reference (`know-when-cluster-drifts`, `are-we-ready-for-post-quantum`, `post-quantum-key-exchange`, `acm/multi-site-placement`, `tas/releases.yaml`) and aligned maturity across Confidential GPUs (Tech Preview), MCP Gateway (Tech Preview), OpenShell (Dev Preview), and Secrets Console Plug-in (Tech Preview).
- **Capabilities (81) & Gaps (18) Deep Clean**:
  - Wired orphan `openshift-virtualization/vm-security-isolation` into `network-multi-tenancy` (**0 orphan portfolio features**), wired 18 missing built-in OpenShift/included-operator features, removed all Red Hat product names from vendor-neutral `concept:` fields, replaced 53 boilerplate `solution_layers:`, added crisp contribution `coverage_note`s everywhere, and fixed raw kebab-case `who_does_it` tokens in `content/gaps/`.
- **Portfolio, Pulse, CVEs, Topics, Proof/Demos, Labs, Frameworks, Regulations, Glossary & Resources**:
  - Fixed broken `/html/` & moved doc URLs across portfolio products/features, broadened `vex_match` for OCP/RHACS/ACM 5 + Logging + Virtualization, fixed `CVE-2024-21626` (`known_exploited: false`), populated `CVE-2026-31431` affected/fixed versions + CSAF VEX JSON links on all 4 CVEs, fixed 6 Pulse `$schema` paths, populated all 7 empty/hollow Topics, fixed 10 real CLI bugs in `labs.yaml` and all 19 walkthroughs in `content/proof/`, changed `bsi-grundschutz` to `resolution: process`, added 4 missing NIST hub pivots (`CA-2`, `PM-9`, `SC-12`, `SR-4`) and fixed 48+ mis-mapped CIS/NIST controls, completed all 15 missing glossary `analogy:`/`category:` fields + `rbac-vs-abac`, and replaced 3 personal GitHub `.adoc` resource links with official `docs.redhat.com` OpenShift 5.0 URLs.
- **Self-Improved Unified Skill**: Updated [skills/security-prep-kit/SKILL.md](skills/security-prep-kit/SKILL.md) and [docs/yaml-reference.md](docs/yaml-reference.md) with every audit guardrail and the Full Compliance Blueprint model.

## 2026-12-16 (v1.5) — Red Hat Lightwell, OpenShell AI Agent Sandboxing, Kuadrant MCP Gateway, All-14-Tracks Pitch/Objections Upgrade & Interactive "In the news"

- **Red Hat Lightwell Deepening (`https://www.redhat.com/en/lightwell`)**: Upgraded Lightwell to 3 full features (`Pinned-version backported open-source remediation (SLSA L3)`, `Lightwell Lens + CycloneDX SBOM & CSAF VEX`, `Lightwell Network & Clearinghouse tiers`), authored verbose [lightwell/releases.yaml](content/portfolio/lightwell/releases.yaml), linked across Vulnerability Management & Software Supply Chain, and added a dedicated Pulse briefing.
- **Agentic AI Security — OpenShell + Connectivity Link (Kuadrant) MCP Gateway**:
  - Added **Red Hat Connectivity Link (Kuadrant)** (`content/portfolio/connectivity-link/`) with MCP Gateway OIDC auth & rate limiting (OpenShift-only portfolio — no RHEL/Ansible).
  - Added **OpenShell kernel-level AI agent sandboxing** (Developer Preview in **OpenShift AI 3.5**, Landlock LSM + seccomp + default-deny proxies layered with Kata Sandboxed Containers), upgraded [openshift-ai/releases.yaml](content/portfolio/openshift-ai/releases.yaml) to **3.5** (including GA Confidential GPUs), created `agent-sandboxing-and-mcp-security` capability, 2 new AI Security Q&As (`sandbox-autonomous-ai-agents-openshell`, `secure-mcp-servers-and-gateways`), and a dedicated OpenShell Pulse briefing.
- **Full-Portfolio Pitch, Discovery & Objections Upgrade (All 14 Tracks)**: Deeply upgraded all remaining 11 tracks so every single one of the **14 Conversation Tracks** now carries **4–5 sharp discovery questions** and **4–5 realistic, honest, modular customer objections** (growing the Practice Flashcards Objections deck to **58+ cards**!).
- **Interactive, Action-Oriented "In the news" (`TodayPage.tsx` & `PulseDetailPages.tsx`)**: Auto-derived clickable **Product tags** (tier-colored), **Track chips**, **Quick Q&A jumps**, and **CVE pills** on every news briefing (zero YAML duplication), added live keyword + Heat + Product filter controls above `In the news`, and embedded `<ProductBreakdown />` inside `#/news/:id`.
- **Skill Quality Bar Upgrade**: Codified all quality bars (14-track pitch/objections depth, OpenShift-only scope, modular per-product prose, partial `coverage_note`, verbose `releases.yaml`, actionable Pulse linking, and live CSAF 2.0 VEX JSON) into [skills/security-prep-kit/SKILL.md](skills/security-prep-kit/SKILL.md).

---

## 2026-12-16 (v1.4) — Modular Per-Product Q&A Architecture & Live "Customer Stack" Product Filter

- **Live "Customer Stack" Product Filter (`3. Customer Q&A` & `#/prep`)**: Added interactive per-product toggle chips and quick presets (**All Red Hat stack** vs. **OpenShift + Included Operators only**) inside [TrackPage.tsx](site/src/pages/TrackPage.tsx) and [PrepBuilderPage.tsx](site/src/pages/PrepBuilderPage.tsx) so SAs can exclude any product a customer does not use (e.g. excluding RHACS when the customer uses another scanner) and immediately see active vs. excluded coverage.
- **Modular Per-Product Breakdown (`ProductBreakdown.tsx`)**: Created [ProductBreakdown.tsx](site/src/components/ProductBreakdown.tsx) so every Q&A shows clean, separate per-product cards grouped by tier (**Core Platform**, **Included Operator**, **Add-on Product**) with dynamic **Partial stack coverage** alerts whenever an optional product is excluded — zero YAML duplication.
- **Strictly Product-Scoped Q&As on Product Pages (`#/product/:id`)**: Updated [scripts/build-data.mjs](scripts/build-data.mjs), [product-page.schema.json](schemas/built/product-page.schema.json), and [EntityDetailPages.tsx](site/src/pages/EntityDetailPages.tsx) so opening a specific product (such as Network Observability) shows **how that specific product addresses each question** first, keeping companion products cleanly separated as optional chips.
- **Modular Problem-First Q&A Prose**: Rewrote 12 blended multi-product Q&As (starting with `prove-segmentation-auditor`) to cleanly separate built-in OpenShift / included operators from optional add-ons, and codified the rule into [skills/security-prep-kit/SKILL.md](skills/security-prep-kit/SKILL.md).
- **Live CSAF 2.0 VEX for `CVE-2026-31431` (Copy Fail) & Cleaner Today Sidebar**:
  - Pulled the live official Red Hat CSAF 2.0 VEX JSON (`https://security.access.redhat.com/data/csaf/v2/vex/2026/cve-2026-31431.json`) into `imported/vex/2026/CVE-2026-31431.yaml` (**62 live product verdicts**, replacing the old `found: false` stub), upgraded [CveCard.tsx](site/src/components/CveCard.tsx) to automatically display prioritized VEX entries + link directly to the official CSAF 2.0 VEX JSON, and updated [skills/security-prep-kit/SKILL.md](skills/security-prep-kit/SKILL.md) to always use CSAF 2.0 VEX JSON files instead of SPA HTML CVE pages.
  - Removed **"One thing a day"** and **"CVEs in the news"** from the [TodayPage.tsx](site/src/pages/TodayPage.tsx) sidebar, keeping and expanding **Topics** from 7 → **13 curated security topics**.

---

## 2026-12-16 (v1.3) — Rebrand to Red Hat Security Field Guide, Supercharged 7-Deck Flashcards, Plain-English Simplification & Transparent Coverage Explanations

- **Brand Refresh (`Red Hat Security Field Guide`) & `"In plain English"`**: Renamed the portal masthead, PWA manifest, and title to **Red Hat Security Field Guide** and replaced `"Say it like this"` with **`In plain English`**, rewriting jargon-heavy callouts across 12 questions into clear everyday language.
- **Supercharged Practice Flashcards (`#/practice` — 7 Decks, 280+ Cards)**:
  - Expanded **Security 101** from 18 → **36 everyday concepts + analogies** (adding CVE vs. CVSS vs. CISA KEV, Encryption vs. Hashing vs. Signing, Container vs. VM, RBAC, mTLS, Admission Controller, Zero-Day, Break-Glass/PAM, Microsegmentation, Egress Filtering, Static vs. Runtime, Backporting, Immutable OS, FIPS 140-3, GitOps Security, Configuration Drift, Privileged vs. Rootless, OpenShift vs. DIY Kubernetes).
  - Added **Compliance & Regulations 101** deck (17 cards covering DORA, NIS2, EU CRA, EU AI Act, SEAL, BSI, UK CAF, UAE IA, SAMA, CIS, NIST, PCI, ISO 27001, STIG, NERC CIP — zero YAML duplication).
  - Added **Which Product Solves It?** 4-layer scenario quiz deck (55+ cards auto-generated directly from capabilities & products — zero YAML duplication).
- **Transparent Coverage Explanations (`Full coverage` vs. `Partial coverage`)**:
  - Added `coverage_note` to `schemas/capability.schema.json` and authored explicit **"Covered: ... Still needed: ..."** notes on all **44 partial hub mappings**.
  - Added interactive [CoverageBadge.tsx](site/src/components/CoverageBadge.tsx) popovers and `<CoverageLegend />` cards on `CapabilityDetailPage`, `ControlDetailPage`, and `TrackPage` Frameworks tabs explaining Full vs. Partial coverage and Automatic vs. Via product vs. Process resolution.

---

## 2026-12-16 (v1.2) — True 3D Flashcards, Security 101, OpenShift VAP/VPA/PSA, In-App Labs, Search Precision & Skill Governance

### Learning & Flashcards
- **Tactile 3D-Flipping Flashcards (`#/practice`)**: Redesigned [FlashcardsPage.tsx](site/src/pages/FlashcardsPage.tsx) and [app.css](site/src/styles/app.css) into a real stacked 3D flip card (`rotateY(180deg)`, `280ms cubic-bezier(0.77, 0, 0.175, 1)` GPU transform, `prefers-reduced-motion` opacity fallback, `@media (hover: hover)` elevation) with 5 deck cards (**Security 101**, **Platform Glossary**, **Customer Objections**, **Customer Q&A**, **Honest Limits**) + offline `localStorage` mastery progress.
- **Security 101 Core Concepts (18 terms + analogies)**: Added `analogy` and `category` to `schemas/term.schema.json` and authored 18 foundational plain-English concepts (*Risk*, *Threat vs. Vulnerability vs. Exploit*, *Attack Surface*, *Defense in Depth*, *Zero Trust*, *Least Privilege*, *Blast Radius*, *Shift Left*, *Compliance vs. Security*, *CIA Triad*, *AuthN vs. AuthZ*, *Encryption At Rest / In Transit / In Use*, *Shared Responsibility*, *Supply Chain Attack*, *Lateral Movement*, *Immutable Infrastructure*, *MTTD & MTTR*, *RPO & RTO*) plus analogies on key platform terms.

### OpenShift Core Features & Self-Contained Digestible Labs
- **Added OpenShift Platform Capabilities**: Added **ValidatingAdmissionPolicy (VAP / CEL)**, **Vertical Pod Autoscaler (VPA) + ResourceQuotas + LimitRanges**, and **Pod Security Admission (PSA)** features, capabilities, and plain-English Q&As.
- **Converted All 31 Labs Into In-App Step-by-Step Guides (`#/labs`, `#/lab/:key`)**: Eliminated every external GitHub `.adoc` link (`ralvares/openshift-security-framework/...`). Every lab in `content/learn/labs.yaml` now includes plain-English `summary`, `goal`, `analogy`, 3 digestible copyable-command steps, and an official `docs.redhat.com` reference link, rendered natively via [LabDetailPage.tsx](site/src/pages/LabDetailPage.tsx).

### Search Precision, Clean UI & Skill Updates
- **Fixed Short-Acronym Search Precision**: Indexed Products (`product`) and Labs (`lab`) into `search-index.json`, disabled fuzzy matching on short ≤4-letter acronyms (`term.length <= 4 ? false : 0.2`) so `acs` no longer fuzzy-matches `EU AI Act`, and gated `"Best control match"` to only show when a control genuinely scores at the top.
- **UI Cleanups**:
  - Removed `Owner: ...` display from [NodeMetaBar.tsx](site/src/components/NodeMetaBar.tsx) across all pages.
  - Removed the confusing `All regions` dropdown from `Applicable regulations:` on [TrackPage.tsx](site/src/pages/TrackPage.tsx) — all applicable regulations now display clearly with region codes (`EU · DORA`, `AE · UAE IA`, `SA · SAMA CSF`, etc.).
  - Removed `"Suggest a question"` / `"Suggest a news item or CVE"` buttons from track, search, and Today views so contribution guidance lives cleanly on `#/contribute`.
  - Slimmed down **Today (`#/`)**: removed the noisy `"What changed"` box, made both **In the news** and **Are we affected? (CVEs)** clean click-to-expand accordions, and sorted **Are we affected?** and **CVEs in the news** newest-first (`CVE-2026-...` at top) so outdated 2021/2024 CVEs never bury recent alerts.
  - **Portfolio & Per-Product Verbose "What's New" (`releases.yaml`)**:
    - Removed standalone `rhel` product entry (folded PQC/FIPS cleanly into OpenShift) and removed the unhelpful `"By lifecycle stage"` and link-only `"What's new"` tabs from [PortfolioPage.tsx](site/src/pages/PortfolioPage.tsx).
    - Added a dedicated **`content/portfolio/<product>/releases.yaml`** schema (`schemas/releases.schema.json`), template (`templates/releases.yaml`), validator, search indexer, and verbose **What's new** tab inside [EntityDetailPages.tsx](site/src/pages/EntityDetailPages.tsx) (`ProductDetailPage`) with version switcher, executive summary, full `What changed` + `Why customers care` highlight cards, and `Deprecations & upgrade notes` tables.
    - Authored full, verbose `releases.yaml` briefings grounded in official Red Hat release notes for **RHACS (5.0, 4.11, 4.8)**, **OpenShift (5.0, 4.22, 4.21/4.20)**, **RHACM (5.0, 2.17/2.16)**, **Quay (3.16/3.15)**, **RHTAS (1.5)**, **RHTPA (3.2)**, and **OpenShift AI (3.x)**.
    - Upgraded every Product detail page into a tabbed journey showing **Use Cases & Customer Questions**, **What's new**, **Features**, **Included OpenShift Operators**, and **Capabilities**, plus a consistent Apple-style `← Back` + Breadcrumb bar (`BackNavBar`) across all detail pages.
  - **Single Unified AI Skill (`skills/security-prep-kit/SKILL.md`) & Simplified `#/contribute`**:
    - Merged the previous two skills into **one single skill** (`skills/security-prep-kit/SKILL.md`) covering live docs/VEX/release-notes harvesting (`releases.yaml`), use-case/track expansion, Security 101 flashcards, digestible labs, and clarifying questions for non-Red Hat sources.
    - Simplified [CONTRIBUTING.md](CONTRIBUTING.md) (`#/contribute`) with exact copy-paste install instructions for **Claude Code**, **OpenAI Codex CLI**, and **Google Antigravity**, plus 8 real-world copy-paste prompt examples.
  - **Meeting-Ready 5-Min Prep Builder (`#/prep`) & Enriched Identity & Access Track**:
    - Upgraded [PrepBuilderPage.tsx](site/src/pages/PrepBuilderPage.tsx) to assemble a full, zero-duplication SA Call Battlecard from the single YAML source of truth: industry angle + regional regulations, 30s story + plain-English primer, **4-Layer Solution Breakdown**, **Audience-tailored framing & executive outcomes** for who is in the room, all discovery questions, prioritized objections, **all customer Q&As** with `Say it like this`, Red Hat features & maturity, Demos & Labs to show, mapped compliance controls, honest boundaries, and full Markdown/Print export.
    - Enriched `content/use-cases/identity-and-access/` (10 full Q&As including JIT/Break-Glass PAM honesty, Multi-Cluster RBAC via RHACM, DORA/NIS2/ISO 27001 audit evidence, and OAuth vs. External OIDC vs. Keycloak; 5 discovery questions; 5 objections; 5 industry segment notes), plus enriched Discovery & Objections on `vulnerability-management` and `compliance-and-audit`, and added a collapsible **Focus on battlecard (hide setup)** toggle on `#/prep` so battlecards sit immediately above the fold.
  - **Full Content Quality Audit & Red Hat Security Blog Q3 2026 Signals**:
    - Audited all 100+ questions, `say_it_like_this` talk tracks, and `Show it` demo mappings: fixed vague pronoun talk tracks on **OpenShift Lightspeed** Q&As to explicitly name OpenShift Lightspeed + RHACS, detached mismatched demos (`fleet-workload-and-sbom-inventory` from `assisted-triage`, `acs-network-policy-generation` from `encryption-in-transit`), and authored 3 dedicated walkthroughs (`lightspeed-security-query-walkthrough`, `encryption-transit-and-rest-walkthrough`, `trustee-tee-attestation-walkthrough`).
    - Harvested official **Red Hat Security Blog** publications into **Today (`#/`)** Pulse briefings + new Q&As: **Open Source Security Signals (Q3 2026)** (`open-source-security-signals-q3-2026`), **Production-Ready Post-Quantum Cryptography (PQC) in OpenShift** (`X25519MLKEM768` hybrid TLS 1.3 + RHTPA 3.2 PQC assessment), and **Securing Enterprise AI Infrastructure Defense-in-Depth**, plus 4 new customer Q&As (`ai-speed-cves-and-deep-dependencies`, `high-leverage-open-source-remediation`, `harden-ai-gateways-and-guardrails`, `runc-to-crun-and-openshift-5-security`).
    - Upgraded [SearchPage.tsx](site/src/pages/SearchPage.tsx) to sort result groups dynamically by top match score (so `dora` / `nis2` rank Regulations #1, `acs` ranks Portfolio #1, `sovereignty` ranks Digital Sovereignty #1, and `break glass` ranks Questions #1) and truncate long snippets cleanly.
  - **Spacious Topic-Grouped Conversation Tracks (`#/tracks`)**: Added `category` (`see-and-prevent`, `protect-and-isolate`, `detect-and-govern`, `sovereignty-resilience-ai`) to `schemas/track.schema.json` and redesigned `#/tracks` with larger, bolder Track cards organized into 4 security journey themes, all topic filter pills visible without truncation, and live instant track search.
  - **Visual Audit & In-Page Filtering Polish**:
    - Fixed **`3. Customer Q&A`** on [TrackPage.tsx](site/src/pages/TrackPage.tsx): replaced the overflowing 3-column horizontal `ToggleGroup` role selector with clean, wrapping stacked role rows (`Executive`, `Manager`, `Practitioner`), un-collapsed all Difficulty pills, and added an **in-page Q&A keyword filter**.
    - Added **in-page search / filtering** across all 4 tabs of **Frameworks (`#/frameworks`)** (Frameworks, Cross-framework overlap matrix, All mapped controls, Regional regulations) and shortened the truncated `"Compliance Operator profiles"` card label to `"Profiles"`.
    - Added **in-page search + category filter pills** (`All terms`, `Security 101`, `Platform & OpenShift`, `Architecture`, `Compliance`) to **Glossary (`#/glossary`)**.
    - Rendered inline code backticks cleanly via `MarkdownText` in **Lab Walkthroughs (`#/lab/:key`)**.
- **Contribute Page & Skill Source-Verification Rules**: Rewrote [CONTRIBUTING.md](CONTRIBUTING.md) to explain how to use `knowledge-graph-author` and `release-and-docs-harvester` with copy-paste recipes; updated both skills and [AGENTS.md](AGENTS.md) to prioritize official Red Hat publications (Red Hat Security Blog, CSAF VEX, `docs.redhat.com`) for Pulse news and **require clarifying context questions before authoring YAML for non-Red Hat sources**.
- **Updated Spec**: Documented all schema and pipeline extensions in [docs/yaml-reference.md](docs/yaml-reference.md) (Section 9 & Section 18).

---

## 2026-12-16 (v1.1) — 4-Layer Use-Case-First Model, Digital Sovereignty, AI Security & Learning Hub (`0473db5`)

- Extended `schemas/capability.schema.json` (`delivery_mode`, `solution_layers`, `features` minItems 0) and `schemas/product.schema.json` (`tier`).
- Audited and fixed all 9 misassigned capability mappings, stale Korean/OKD links, and overloaded catch-all features; organized 31 products into *Core Platform (2)*, *Included Operators (16)*, and *Add-on Products (13)*.
- Authored **Track 13: Digital Sovereignty & Air-Gapped Operations** (Red Hat's 4 pillars, EU Cloud Sovereignty Framework / SEAL, GCC UAE/SAMA/Qatar rules, HYOK/BYOK, disconnected `oc-mirror` + offline Quay/ACS/TAS) and **Track 14: AI & Model Security (Sovereign AI)** (ModelCar signing, Confidential GPUs + Trustee, TrustyAI guardrails, RAG/agentic least privilege, EU AI Act).
- Built **4-Tab Track Workspace** (`1. Learn the basics`, `2. Pitch & objections`, `3. Customer Q&A`, `4. Show & prove`), **Portfolio Cheat Sheet & 5.0 What's New** (`#/portfolio`), **5-Minute Meeting Prep Builder** (`#/prep`), and welcoming **Start Here** Home hero.

---

## 2026-12-16 (v1.0) — Full Portfolio Extraction, Live 5.0 Docs/VEX/MITRE & Red Hat PatternFly 6 Polish (`94d08f1`)

- Rebuilt Steps 0–9 end-to-end with strict PatternFly 6 components/tokens, zero content in `site/src/`, official Red Hat reverse logo (`site/public/redhat-logo.svg`) on dark Console masthead (`--pf-t--color--gray--95`), PWA + portable `file://` offline zip, and CI workflows.
- Created `skills/release-and-docs-harvester/SKILL.md` and upgraded `scripts/import-docs.mjs` (`--discover`, AsciiDoc parsing, release notes) and `scripts/import-vex.mjs` (product-level CSAF 2.0 grouping).
- Harvested live **OpenShift 5.0 & 4.22**, **RHACS 5.0 & 4.11**, and **ACM 5.0 & 2.17** security docs + release notes, 48 MITRE ATT&CK Container techniques, 580 crosswalks, 461 mapped compliance controls across 7 frameworks, and live Red Hat CSAF 2.0 VEX snapshots.
