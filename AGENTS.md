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
2. **Zero YAML duplication**: run `npm run find -- "<words>"` first; extend existing nodes and link upward only.
3. **4-Layer Use-Case-First Model**: always evaluate Process → Architecture → Built-in OpenShift / Included Operators → Add-on Products / Partners before recommending a SKU.
4. **Verbose, plain-English "What's new"**: write full `what_changed`, `why_it_matters`, and `deprecations` in `content/portfolio/<product>/releases.yaml` — never just raw doc links.
5. **Official Red Hat sources first**: prefer `docs.redhat.com`, Red Hat Security Blog, and CSAF VEX. For non-Red Hat sources, **ask clarifying context questions before writing YAML**.
6. **No external `.adoc` lab links**: write digestible 3-step labs directly in `content/learn/labs.yaml` with `docs.redhat.com` reference URLs.
7. **Never display `owner` in UI**, never copy licensed framework text, and never leak customer names, deal details, internal pricing, or unannounced roadmap.
8. **Track focus & low-noise clarity**: keep every track, Q&A, product list, and `Go deeper` lab list laser-focused on that track's own topic (never mix unrelated products/demos/labs across tracks — cross-reference adjacent tracks instead) and keep copy concise and scannable.
9. **Auditor-driven compliance honesty & mandatory adversarial scrutiny (unbounded fixed-point convergence)**: challenge every framework, regulation, hub, and control as a hostile external auditor (explicitly documenting hard-isolation boundaries, audit-scope limits, `resolution: process` + `resolution_note:`, and `auditor_guidance:` on every framework and regulation so an SA is never set up to fail), and follow the **10-Gate Fixed-Point Convergence Protocol** in `skills/security-prep-kit/SKILL.md` across all claims, cross-file consistency, track anti-contamination & mapping, default vs. opt-in/operator boundary, included vs. add-on/maturity boundary, live HTTP URLs & official `docs.redhat.com` slugs, live lab/demo CLI execution, and compiled `site/public/data/` output using independent blind review subagents (objective defects only, looping with no arbitrary round cap until a blind pass returns 0 objective defects, stopping early only on a recurring oscillation or external blocker).
10. **Never rely on memory — always run the deterministic audit engine, tracked checklist, and full verification suite before finishing**:
   `npm run sync:forms && npm run validate && npm run test && npm run build:data && npm run audit:strict && npm run audit:checklist && npx tsc -p site && npx tsc -p site/tsconfig.node.json && npx vite build site && npm run build:offline && npm run page-check`
   *(Track item-by-item solution status in `docs/accuracy-checklist.md`.)*
