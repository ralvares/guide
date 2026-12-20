---
name: security-prep-kit
description: Evidence-grounded unified skill for syncing official Red Hat & regulatory PDFs into .docs-cache/, binding verbatim upstream quotes in docs/evidence-map.yaml, authoring the Security Prep Kit knowledge graph with single-owner truth, and converging to 0 objective defects across all 6 content layers.
---

# Security Prep Kit Agent Instructions

Use **`skills/security-prep-kit/SKILL.md`** for every task in this repository. Never rely on memory or scrape HTML.

## Non-Negotiable Rules
1. **Read `skills/security-prep-kit/SKILL.md` and `docs/yaml-reference.md`** before creating or editing YAML files.
2. **Ground Every Fact via Clean-Room Extraction into `.docs-cache/` + Claim-Level `docs/evidence-map.yaml` (Zero Memory Guessing, Rule of Deletion)**:
   - Sync official PDFs/docs ONCE via `npm run docs:sync` (manifest: `docs/upstream-sources.yaml`, lockfile: `docs/upstream-sources.lock.yaml`, local gitignored Markdown: `.docs-cache/`, local drops: `sources/pdfs/*.pdf`).
   - Extract atomic claims **blindly from `.docs-cache/` BEFORE reading our YAMLs**, apply the **Rule of Deletion** to any unverified claim, and bind every canonical feature, release, and Tier-1 compliance claim (`{ claim, doc, page, quote }`, never auto-scraped TOC/HTML/fragments) in `docs/evidence-map.yaml` verified by `npm run docs:verify-evidence`.
   - Maintain honest 3-Tier provenance: **Tier 1** (verbatim-verified from `.docs-cache/`), **Tier 2** (external reference — official PDF not cached locally; stays `status: draft`), **Tier 3** (live-cluster walkthroughs without a real `rehearsed:` date; stays `status: draft`).
3. **Structural Single-Owner Truth (Pillar 8 Anti-Duplication — Enforced Mechanically)**:
   - Run `npm run find -- "<words>"` first; extend existing nodes and link upward only.
   - Store Red Hat product version pins (`OpenShift 5.0`, `RHACS 5.0`, `OpenShift AI 3.6`, etc.), GA / Tech Preview / Dev Preview tags, internal CR/FeatureGate flags (`TechPreviewNoUpgrade`, `OVNObservability`, `MissingDependency`, etc.), bug IDs, and support matrices **EXCLUSIVELY in `content/portfolio/<product>/`** (and dated `content/pulse/` + explicit `intent: whats-new` Q&As). `<ProductBreakdown>` and `<FeaturesTable>` render `since`, `<MaturityLabel>`, and `Verified scope & limits:` (`support`) **LIVE** on every Q&A, Track, and Capability page.
   - **Never copy-paste product version pins, hand-typed Preview labels, or CR/bug-ID flags into `content/capabilities/`, `content/use-cases/**/_track.yaml`, non-`whats-new` Q&As, `content/gaps/`, `content/compliance/hubs/`, `content/compliance/regulations/`, `content/compliance/frameworks/*/controls.yaml`, `content/library/glossary/`, durable `content/library/topics/` (excluding release-upgrade topics like `openshift-5-security-upgrade.yaml`), or unversioned `content/library/resources/`** — Pillar 8 in `npm run audit:strict` fails the build if you do.
   - Whenever ANY fact changes, sweep ALL 6 layers + `skills/` + `docs/`, codify the defect class in `scripts/lib/audit-guards.mjs` with a negative unit test in `scripts/test.mjs`, and sync `SKILL.md` Gate 3 in the same change.
4. **4-Layer Use-Case-First Model & Fluid Learning Pedagogy**:
   - Evaluate Process → Architecture → Built-in OpenShift / Included Operators → Optional Add-on Products / Partners before recommending a SKU.
   - Lead every page and answer with **Why / Pain / Risk** (zero product jargon) → plain-English audience guidance → **Technology LAST** (full product name + 1-sentence plain-English role + feature). Keep tracks laser-focused (no cross-track product bleed, `5–8` hubs per regulation, zero acronym pill clouds, zero external `.adoc` lab links, zero `owner` UI leaks).
5. **Verbose Plain-English `releases.yaml` & Live CSAF 2.0 VEX**:
   - Write full `what_changed`, `why_it_matters`, and `deprecations` in `content/portfolio/<product>/releases.yaml` grounded in `.docs-cache/`. Pull CVEs via `npm run import:vex -- <CVE-ID>` from official Red Hat CSAF 2.0 VEX JSON. Ask clarifying questions before writing YAML from non-Red Hat sources.
6. **Hostile-Auditor Compliance Honesty & Strict `draft` → `reviewed` Promotion Gate**:
   - Challenge every framework, regulation, hub, and control as a hostile external auditor (`auditor_guidance:`, hard-isolation limits, `resolution: process` + `resolution_note:`, never copy licensed text).
   - Promote `status: draft` → `status: reviewed` ONLY after a file passes `.docs-cache/` verification + `docs:verify-evidence` (enforced by `audit:strict`), and NEVER fabricate live-cluster `rehearsed:` dates.
7. **Always Run the Full Deterministic Verification Suite & Independent Blind Convergence Before Finishing**:
   ```bash
   npm run docs:check && npm run docs:verify-evidence && npm run labs:rehearse && npm run sync:forms && npm run validate && npm run test && npm run build:data && npm run audit:strict && npm run audit:checklist && npx tsc -p site && npx tsc -p site/tsconfig.node.json && npx vite build site && npm run build:offline && npm run page-check
   ```
   Follow with independent read-only blind auditors grounded in `.docs-cache/` across all 6 content layers AND rendered salesperson webapp journeys (`search-index.json` top hits for built-in OpenShift features like RBAC & NetworkPolicy, per-Q&A `features`/`labs`/`demos` relevance with zero track-lab flood, `ProductPage` Q&A alignment, `ComplianceBlueprint` built-in vs. add-on separation, and `flashcards.json`) until a blind pass returns strictly `0 OBJECTIVE DEFECTS FOUND` (tracked in `docs/accuracy-checklist.md`).
