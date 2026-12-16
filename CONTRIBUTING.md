# Contribute with the AI Skill

You do **not** need to memorize YAML schemas, folder trees, or compliance mappings. This repository ships **one single AI skill** — **`security-prep-kit`** (`skills/security-prep-kit/SKILL.md`) — that works in **Claude Code**, **OpenAI Codex**, and **Google Antigravity**.

Give it a customer question, a Red Hat docs/release page, a CVE, or a topic — it checks existing content so nothing is duplicated, writes validated plain-English YAML, updates "What's new" release briefings, maps frameworks, and runs the full test suite.

---

## Step 1 · Install the Skill

Clone this repository once, then install **`skills/security-prep-kit`** into your AI coding assistant:

### Claude Code
```bash
# Project-level (recommended — works automatically inside this repo)
mkdir -p .claude/skills && cp -r skills/security-prep-kit .claude/skills/

# Or global (available in all workspaces)
mkdir -p ~/.claude/skills && cp -r skills/security-prep-kit ~/.claude/skills/
```

### OpenAI Codex CLI
```bash
# Project-level (Codex automatically reads .agents/skills/ and AGENTS.md)
mkdir -p .agents/skills && cp -r skills/security-prep-kit .agents/skills/

# Or global
mkdir -p ~/.codex/skills && cp -r skills/security-prep-kit ~/.codex/skills/
```

### Google Antigravity
```bash
# Global (available across all Antigravity conversations)
mkdir -p ~/.agents/skills && cp -r skills/security-prep-kit ~/.agents/skills/

# Or workspace-local
mkdir -p .agents/skills && cp -r skills/security-prep-kit .agents/skills/
```

---

## Step 2 · How to Use It (Copy-Paste Examples)

Open Claude Code, Codex, or Antigravity inside this repository and paste any prompt like these:

### 1. Generate verbose "What's new" release notes for a product
> *"Use `security-prep-kit` to harvest the latest official release notes for **Red Hat Advanced Cluster Security (RHACS) 5.0 and 4.11** and generate `content/portfolio/rhacs/releases.yaml`. Write full plain-English explanations of what changed, why customers care, and deprecations — not just links — then validate and build."*

### 2. Expand a whole Conversation Track so an SA is meeting-ready
> *"Use `security-prep-kit` to expand the **Identity & Access** track for European security-driven enterprise customers. Check existing nodes first so nothing is duplicated, add missing discovery questions, objections, plain-English Q&As (OIDC/Entra ID, break-glass admin, multi-cluster RBAC, SPIFFE/SPIRE), a rehearsed walkthrough, and DORA/NIS2/ISO 27001 mappings."*

### 3. Add a real customer question you heard on a call
> *"Use `security-prep-kit`: a European bank CISO asked 'Can our auditors get a single report proving who had cluster-admin access last quarter?'. Check if an existing question already covers this (add as a search variant) or create a new Q&A with CISO and Platform Engineer framing, 4-layer solution breakdown, and compliance mappings."*

### 4. Validate compliance & regulations from Red Hat trusted blogs (`redhat.com/en/blog/channel/security`)
> *"Use `security-prep-kit` to search Red Hat's official Security Blog (`redhat.com/en/blog/channel/security`) for DORA, NIS2, or EU CRA compliance guidance. Cross-check our regulation mappings, add any missing control hubs or customer Q&As grounded in Red Hat's trusted publications, and validate."*

### 5. Add a Red Hat Security Blog post or trending CVE to "Today"
> *"Use `security-prep-kit` on `<Red Hat Security Blog URL or CVE-2026-XXXXX>`. Pull the live Red Hat CSAF 2.0 VEX data via `npm run import:vex`, create the Pulse briefing with a 30-second talk track, link it to existing tracks/capabilities without duplicating answers, and validate."*

### 6. Analyze a third-party / non-Red Hat article or competitor claim
> *"Use `security-prep-kit` to review `<third-party article URL or pasted claim>`. First check whether an official Red Hat publication covers this. If not, ask me clarifying context questions about customer impact, 4-layer boundaries, and honest limits before generating any YAML."*

### 7. Turn a technical guide into a digestible 3-step in-app Lab
> *"Use `security-prep-kit` to add a 15-minute hands-on lab to `content/learn/labs.yaml` showing how to configure OpenShift External OIDC with Keycloak. Write a plain-English goal, an everyday analogy, 3 copyable `oc` command steps with expected output, and link only to official `docs.redhat.com`."*

### 8. Add a Security 101 concept (automatically creates a 3D Flashcard!)
> *"Use `security-prep-kit` to add a plain-English Glossary entry for **Break-Glass Access** with `category: fundamentals` and an everyday analogy so it appears in both `#/glossary` and the Security 101 deck in `#/practice`."*

### 9. Check coverage gaps and verify before opening a PR
> *"Use `security-prep-kit` to run `npm run coverage -- --seed identity-and-access`, close any remaining gaps, run `npm run validate && npm run test && npm run build`, and summarize what is ready for PR review."*

---

## Step 3 · Validate & Submit Your Pull Request

Every change flows through **one single source of truth** (`content/` YAML) — updating a track or product automatically updates Tracks, the 5-Min Prep Builder, Product pages, Flashcards, Search, and the offline zip.

```bash
npm install
npm run dev            # Live preview at http://localhost:5173
npm run validate       # Validate all YAML schemas, IDs, links & checksums
npm run test           # Schema checks, golden snapshots, swap test & code scan
npm run build          # Production build + Playwright WCAG 2.1 AA checks
npm run build:offline  # Build portable file:// offline zip bundle
```

### Quick Guardrails
- **Zero confidential data:** never include customer names, deal details, internal pricing, or unannounced roadmap.
- **Official sources first:** prefer `docs.redhat.com`, Red Hat Security Blog, and CSAF 2.0 VEX; never copy licensed compliance standard text.
- **Honest boundaries:** clearly state when a requirement is solved by **process**, **architecture**, **Tech Preview**, or a **partner**.
- **No external `.adoc` links:** keep labs self-contained inside `content/learn/labs.yaml`.
