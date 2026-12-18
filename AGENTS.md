---
name: security-prep-kit
description: Single unified skill for harvesting official Red Hat docs/releases/VEX and authoring/expanding the Security Prep Kit knowledge graph with zero YAML duplication.
---

# Security Prep Kit Agent Instructions

Use the single unified skill at **`skills/security-prep-kit/SKILL.md`** for every task in this repository:
- Harvesting official Red Hat documentation, verbose per-product **"What's new" release notes** (`content/portfolio/<product>/releases.yaml`), live CSAF 2.0 VEX, MITRE ATT&CK, and Compliance Operator rules.
- Expanding conversation tracks, customer Q&As, 4-layer capabilities, rehearsed walkthroughs, digestible 3-step in-app labs, Security 101 flashcards, and Pulse news briefings.

## Non-Negotiable Rules
1. **Read `skills/security-prep-kit/SKILL.md` and `docs/yaml-reference.md`** before creating or editing YAML files.
2. **Zero YAML & prose duplication (Write Technical Truth ONCE)**: run `npm run find -- "<words>"` first; extend existing nodes and link upward only. Verify exact facts live against official `docs.redhat.com`/statutory sources BEFORE writing YAML, store detailed version/support/hardware/WORM matrices ONCE in `content/portfolio/<product>/` or `content/compliance/`, and link capabilities/features instead of copy-pasting multi-clause caveats across 10 files. Whenever a fact changes, grep the full blast radius across `content/`, `imported/`, `skills/`, and `docs/`, codify the defect class permanently into `scripts/audit-strict.mjs`, and sync `skills/security-prep-kit/SKILL.md` Gate 3 in the same change.
3. **4-Layer Use-Case-First Model**: always evaluate Process → Architecture → Built-in OpenShift / Included Operators → Add-on Products / Partners before recommending a SKU.
4. **Verbose, plain-English "What's new"**: write full `what_changed`, `why_it_matters`, and `deprecations` in `content/portfolio/<product>/releases.yaml` — never just raw doc links.
5. **Official Red Hat sources first**: prefer `docs.redhat.com`, Red Hat Security Blog, and CSAF VEX. For non-Red Hat sources, **ask clarifying context questions before writing YAML**.
6. **No external `.adoc` lab links**: write digestible 3-step labs directly in `content/learn/labs.yaml` with `docs.redhat.com` reference URLs.
7. **Never display `owner` in UI**, never copy licensed framework text, and never leak customer names, deal details, internal pricing, or unannounced roadmap.
8. **Fluid learning app — Why/Pain/Risk first, Technology last & zero click wars**: design every page and answer as a fluid learning journey: **(1) Why this exists — the customer's pain & real risk** (always visible first, zero product jargon) → **(2) Audience-driven plain-English approach** → **(3) Technology LAST** (always introducing each product by full name, what it is in plain English, and how its feature helps — never assuming the reader knows Red Hat acronyms). Keep every track, Q&A, regulation (`5–8` defining hubs max), product list, and `Go deeper` lab list laser-focused without mixing unrelated products across tracks; avoid acronym pill clouds, nested sub-tabs inside accordions, nested cards-in-cards, and giant control-tag walls.
9. **Auditor-driven compliance honesty & mandatory adversarial scrutiny (unbounded fixed-point convergence)**: challenge every framework, regulation, hub, and control as a hostile external auditor (explicitly documenting hard-isolation boundaries, audit-scope limits, `resolution: process` + `resolution_note:`, and `auditor_guidance:` on every framework and regulation so an SA is never set up to fail), and follow the **10-Gate Fixed-Point Convergence Protocol** in `skills/security-prep-kit/SKILL.md` across all claims, cross-file consistency, track anti-contamination & mapping, default vs. opt-in/operator boundary, included vs. add-on/maturity boundary, live HTTP URLs & official `docs.redhat.com` slugs, live lab/demo CLI execution, and compiled `site/public/data/` output using independent blind review subagents (objective defects only, looping with no arbitrary round cap until a blind pass returns 0 objective defects, stopping early only on a recurring oscillation or external blocker).
10. **Never rely on memory — always run the deterministic audit engine, tracked checklist, and full verification suite before finishing**:
   `npm run sync:forms && npm run validate && npm run test && npm run build:data && npm run audit:strict && npm run audit:checklist && npx tsc -p site && npx tsc -p site/tsconfig.node.json && npx vite build site && npm run build:offline && npm run page-check`
   *(Track item-by-item solution status in `docs/accuracy-checklist.md`.)*
