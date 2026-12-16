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
   - **Explain Shared Responsibility Honestly (Never Claim a Product Alone "Achieves Compliance" or "Certifies"):**
     - Individual capabilities cover one specific technical slice; **combining built-in platform controls**, optional add-ons where needed, and the customer's organizational policies, external systems (corporate IdP, physical HSM, SIEM/SOAR, GRC), and independent auditor sign-off supports audit readiness.
     - Every compliance hub (`content/compliance/hubs/<hub>.yaml`) MUST include a plain-English `customer_responsibility:` stating what stays on the customer's organization or external tools (never write "guarantee legal compliance").
     - Every capability hub mapping (`content/capabilities/*/*.yaml`) SHOULD include a concise `coverage_note:` stating what this capability covers and what still remains outside its scope (the UI renders this inside the **Shared Responsibility Blueprint** alongside strictly separated `Included with the platform` vs `Platform + optional add-ons` pills).
     - **Compliance Framework & Regulation Hygiene (`content/compliance/`):**
       - Set `resolution: process` (and an optional `resolution_note:`) on any framework control that is organizational, HR/training, physical/facility, legal/vendor-contract, or non-container enterprise IT (e.g., email/MDM/browser controls) so it NEVER falsely displays `Resolution: Via product`.
       - Never copy verbatim copyrighted text from ISO/IEC 27001, PCI DSS, or CIS — use short, accurate paraphrased titles and include `license_note` in `_framework.yaml`.
       - Verify every Compliance Operator profile name (`ocp4-cis`, `ocp4-cis-node`, `ocp4-cis-vm-extension`, `ocp4-moderate`, `rhcos4-moderate`, `ocp4-high`, `rhcos4-high`, `ocp4-stig`, `rhcos4-stig`, `ocp4-pci-dss`, `ocp4-nerc-cip`, `ocp4-bsi`, `ocp4-bsi-node`, `rhcos4-bsi`, `ocp4-e8`, `rhcos4-e8`) and DISA STIG ID against official Red Hat / ComplianceAsCode definitions — never invent profile or STIG IDs.
       - Every regulation (`content/compliance/regulations/<region>/*.yaml`) MUST set `resolution: process`, `kind:` (`binding-regulation | directive | national-standard | assessment-framework | procurement-framework`), `summary:`, and `enforcement_note:` (with exact staggered milestones, e.g., CRA Sept 2026 vs Dec 2027, EU AI Act phased dates).
   - **Zero Over-Promises & Exact Technical Honesty (Learned Audit Guardrails):**
     - **Opt-in ≠ automatic:** Built-in OVN-Kubernetes IPsec, Service Mesh mTLS, and etcd encryption are included with OpenShift, but **opt-in** — never call them "automatic."
     - **Built-in OpenShift FIRST:** Always check built-in OpenShift controls before recommending operators or add-ons — `Bound ServiceAccount Tokens` + `Cloud Credential Operator STS` before ZTWIM; `ClusterImagePolicy` before RHACS signature verification; `ValidatingAdmissionPolicy` (CEL) before RHACM Gatekeeper/RHACS; free `UBI Minimal/Micro` before Hardened Images; included `OpenShift GitOps` before RHACM; native `etcd` snapshots (control plane) vs included `OADP` (apps & PVs).
     - **Legacy & architectural limits:** Never claim workloads skip static secrets *entirely* (legacy DBs/SaaS APIs still need Vault + ESO/CSI); never claim pod kill stops RCE recurrence without patching/scaling; never claim VEX equals source-code call-graph reachability; always note Trustee must run inside the customer's own trusted/sovereign zone; always note token lifetime / `kubeadmin` removal for offboarding.
     - **Maturity consistency across every file:** Cross-check `content/portfolio/<product>/features/*.yaml` (`ga | tech-preview | dev-preview | verify`) so `_track.yaml`, `questions/*.yaml` (including `say_it_like_this`!), `releases.yaml`, and Pulse news NEVER contradict each other (e.g., OpenShell = Developer Preview; Connectivity Link MCP Gateway = Tech Preview; Secrets Console Plug-in = Tech Preview).
     - **Vendor-neutral primers & concepts:** Keep `primer:` in `_track.yaml` and `concept:` in `capabilities/*.yaml` 100% vendor-neutral (no Red Hat product or CLI names). Write substantive, domain-specific `solution_layers:` (never copy-paste boilerplate).
5. **Hard-Coded Official Red Hat Trusted Sources ONLY (Validate & Ground Everything) + Clarifying Questions for Non-Red Hat Sources:**
   - **ALWAYS harvest, cite, and validate strictly from these hard-coded official Red Hat sources FIRST:**
     | Source | Official Red Hat URL | What to Harvest |
     | --- | --- | --- |
     | **Red Hat Product Docs & Release Notes** | `https://docs.redhat.com/` | Versioned OpenShift 5.0/4.22, RHACS 5.0/4.11, RHACM 5.0/2.17, Quay, RHTAS, RHTPA, RHADS-SSC (Konflux), OpenShift AI, Connectivity Link docs & release notes |
     | **Red Hat Security Blog** | `https://www.redhat.com/en/blog/channel/security` | Security Signals, DORA/NIS2/CRA/EU AI Act positioning, PQC, Digital Sovereignty, OpenShell, AI Defense-in-Depth, RHACS/OpenShift deep dives |
     | **Red Hat Developer — Security** | `https://developers.redhat.com/topics/security` | Hands-on guides & announcements for RHDA, Lightwell + Mend Renovate automation, Konflux/RHADS-SSC, OpenShift security patterns |
     | **Red Hat Hardened Images Catalog** | `https://images.redhat.com/` | Minimal, continuously rebuilt Hardened Images catalog & attack-surface reduction |
     | **Red Hat Trusted Libraries Index** | `https://packages.redhat.com/trusted-libraries` | Curated built-from-source open-source packages (starting with Python `pip`/`uv`, SLSA Level 3 + SBOMs, Tech Preview) |
     | **Red Hat Lightwell** | `https://www.redhat.com/en/lightwell` | Pinned-version SLSA L3 backported open-source remediation, Lightwell Lens SBOM/VEX, Clearinghouse & Renovate presets |
     | **Red Hat CSAF 2.0 VEX Feeds** | `https://security.access.redhat.com/data/csaf/v2/vex/<yyyy>/<cve-lowercase>.json` | Official machine-readable per-product CVE verdicts (NEVER rely on empty SPA CVE HTML pages!) |
     | **Red Hat Product Security & PQC** | `https://access.redhat.com/security/pqc/` & `https://access.redhat.com/security/security-updates/` | Post-quantum cryptography readiness & official security bulletins |
     | **Official Red Hat Upstream/Docs Repos** | `github.com/openshift/openshift-docs`, `github.com/stolostron/rhacm-docs`, `github.com/ComplianceAsCode/content` | Structured `.adoc` release notes & Compliance Operator SCAP/OCP rule catalogs |

   - **Hard-Coded Official Red Hat Product Documentation Registry (All 34 In-Scope Products — OpenShift-Only):**
     - **Core Platform (1):**
       - **Red Hat OpenShift Container Platform (`ocp`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/index`
     - **Included OpenShift Operators (16 — no extra SKU):**
       - **Compliance Operator (`compliance-operator`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/compliance-operator`
       - **File Integrity Operator (`file-integrity-operator`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/index`
       - **Security Profiles Operator (`security-profiles-operator`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/index`
       - **cert-manager Operator (`cert-manager`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/index`
       - **External Secrets Operator (`external-secrets`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/index`
       - **Secrets Store CSI Driver Operator (`secrets-store-csi`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/index`
       - **Zero Trust Workload Identity Manager (`ztwim`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/security_and_compliance/index`
       - **Network Observability Operator (`netobserv`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/network_observability/index`
       - **OpenShift API for Data Protection (`oadp`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/backup_and_restore/index`
       - **Red Hat OpenShift GitOps (`gitops`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_gitops/`
       - **Red Hat OpenShift Logging (`openshift-logging`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_logging/`
       - **Red Hat OpenShift Pipelines (`openshift-pipelines`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_pipelines/latest`
       - **Red Hat OpenShift Service Mesh (`service-mesh`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_service_mesh/`
       - **Red Hat OpenShift Virtualization (`openshift-virtualization`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/html/virtualization/index`
       - **OpenShift Sandboxed Containers (`sandboxed-containers`)**: `https://docs.redhat.com/en/documentation/openshift_sandboxed_containers/`
       - **Red Hat build of Trustee (`trustee`)**: `https://docs.redhat.com/en/documentation/openshift_sandboxed_containers/`
     - **OpenShift-Based Add-On Products (17):**
       - **Red Hat Advanced Cluster Security (`rhacs`)**: `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/`
       - **Red Hat Advanced Cluster Management (`acm`)**: `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_management_for_kubernetes/5.0`
       - **Red Hat Quay (`quay`)**: `https://docs.redhat.com/en/documentation/red_hat_quay/`
       - **Red Hat Trusted Artifact Signer (`tas`)**: `https://docs.redhat.com/en/documentation/red_hat_trusted_artifact_signer/`
       - **Red Hat Trusted Profile Analyzer (`tpa`)**: `https://docs.redhat.com/en/documentation/red_hat_trusted_profile_analyzer/`
       - **Red Hat Dependency Analytics (`rhda`)**: `https://docs.redhat.com/en/documentation/red_hat_trusted_profile_analyzer/`
       - **Red Hat Advanced Developer Suite — Software Supply Chain / Konflux (`rhads-ssc`)**: `https://docs.redhat.com/en/documentation/red_hat_advanced_developer_suite_-_software_supply_chain/`
       - **Red Hat Conforma (`conforma`)**: `https://docs.redhat.com/en/documentation/red_hat_advanced_developer_suite_-_software_supply_chain/1.8/html/managing_compliance_with_conforma/conforma-for-rhads_conforma-rhads`
       - **Red Hat Developer Hub (`rhdh`)**: `https://docs.redhat.com/en/documentation/red_hat_developer_hub/`
       - **Red Hat Hardened Images (`hardened-images`)**: `https://images.redhat.com/`
       - **Red Hat Trusted Libraries (`trusted-libraries`)**: `https://packages.redhat.com/trusted-libraries`
       - **Red Hat Lightwell (`lightwell`)**: `https://www.redhat.com/en/lightwell`
       - **Red Hat OpenShift AI (`openshift-ai`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_ai_self-managed/latest`
       - **Red Hat Connectivity Link / Kuadrant (`connectivity-link`)**: `https://docs.redhat.com/en/documentation/red_hat_connectivity_link/`
       - **Red Hat build of Keycloak (`keycloak`)**: `https://docs.redhat.com/en/documentation/red_hat_build_of_keycloak/latest`
       - **Red Hat Certificate System (`rhcs`)**: `https://docs.redhat.com/en/documentation/red_hat_certificate_system/latest`
       - **Red Hat OpenShift Lightspeed (`lightspeed`)**: `https://docs.redhat.com/en/documentation/openshift_lightspeed/`

   - **Never invent third-party blog citations or personal GitHub `.adoc` links.** Every regulation page, product feature, release note, lab reference, resource, and Today Pulse briefing MUST link to the official Red Hat sources above (plus official EUR-Lex/regulator portals for law text).
   - **Mandatory human check for non-Red Hat sources:** If the user explicitly provides a non-Red Hat article, analyst report, or vendor link:
     1. First check whether one of the hard-coded official Red Hat sources above already covers the topic and prefer it.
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
- **Scope:** Strictly OpenShift-based Red Hat security & AI portfolio (OpenShift, 16 Included Operators, RHACS, RHACM, Quay, RHTAS, RHTPA, Red Hat Dependency Analytics [RHDA], Red Hat Advanced Developer Suite — Software Supply Chain [RHADS-SSC / Konflux downstream], Conforma, Red Hat Trusted Libraries [`https://packages.redhat.com/trusted-libraries`], Red Hat Lightwell + Mend Renovate presets, Red Hat Hardened Images [`https://images.redhat.com/`], OpenShift AI / OpenShell / TrustyAI, Red Hat Connectivity Link / Kuadrant, Keycloak, RHCS, Lightspeed, RHDH). **Do NOT add standalone RHEL or Ansible product entries.**
- **Conversation Track (`_track.yaml`) depth:** Every track MUST include a plain-English `primer` with analogy, 3-part `story`, **4–5 sharp `discovery` questions** (`ask`, `listen_for`, valid `leads_to`), **4–5 realistic customer `objections`** (with honest, modular replies — never falsely bundling optional add-ons with built-in OpenShift), industry `segment_notes`, honest `gaps`, and self-contained `labs`.
- **Modular Per-Product Q&As (`questions/*.yaml`):** Write jargon-free `say_it_like_this` ("In plain English") and `answer` clearly separating **OpenShift built-in / included operators (no extra SKU)** from **optional add-on products**. Customers may use another vendor scanner (not RHACS) and toggle products off in the UI — never write monolithic bundled claims.
- **Shared Responsibility Blueprint & Compliance Accuracy (`hubs/*.yaml`, `frameworks/*`, `regulations/*`):** Every hub defines `customer_responsibility:`, every capability hub mapping includes a crisp `coverage_note:`, organizational/policy/physical/non-container controls set `resolution: process` + `resolution_note:`, copyrighted frameworks (ISO/PCI/CIS) use paraphrased titles + `license_note`, and every regulation specifies `kind`, `summary`, `enforcement_note`, and `resolution: process`.
- **CLI & Lab Accuracy (`learn/labs.yaml` & `proof/*/*.yaml`):** Verify every `oc` / `cosign` / `roxctl` command works on real multi-master clusters — never duplicate `-n` flags, quote `custom-columns` with `\.`, pair `ValidatingAdmissionPolicy` with a `ValidatingAdmissionPolicyBinding`, include `--certificate-identity` + `--certificate-oidc-issuer` in Cosign v2/v3 verify, never break connected clusters with `allowedRegistries` omitting `quay.io`, note empty `tlsSecurityProfile` = default `Intermediate`, and include `minutes:` + `if_it_fails:` on every walkthrough.
- **Complete Metadata & Strict Hygiene:** Every glossary term MUST have `category:` and a vivid everyday `analogy:`; every topic MUST link real `questions:` and `capabilities:` (zero hollow topics); every resource MUST use official `docs.redhat.com` / primary vendor URLs (never personal GitHub `.adoc` files); every gap `who_does_it:` MUST be human-readable prose (never raw kebab-case tokens); `known_exploited: true` ONLY for CISA KEV CVEs; national/ISMS regulations always use `resolution: process`; quote YAML versions (`"5.0"`), dates (`'2026-12-16'`), and numeric control keys (`"6.3"`); and verify `$schema` depth (`../../../../../schemas/news.schema.json` for `pulse/news/<yyyy>/<mm>/`).
- **Verbose Product "What's New" (`portfolio/<product>/releases.yaml`):** Full plain-English `headline`, `summary`, per-feature `what_changed` + `why_it_matters` + official `source`, and concrete `deprecations` (`item`, `impact`, `replacement`) — never raw doc links.
- **Actionable Pulse News (`pulse/news/.../*.yaml`):** Always link `answer_with.questions` and `answer_with.capabilities` + `topics` + `cves` so the build automatically derives clickable **Product tags**, **Track chips**, **Quick Q&A jumps**, and **Demo buttons** with zero YAML duplication.
- **Live CSAF 2.0 VEX JSON (never empty CVE HTML pages):** Always pull CVEs via `npm run import:vex -- <CVE-ID>` from `https://security.access.redhat.com/data/csaf/v2/vex/<yyyy>/<cve-lowercase>.json` and confirm `found: true` with populated product verdicts.

---

## Mandatory Adversarial Red-Team & Multi-Agent Scrutiny Gate (Never Ship Unchallenged Content)

Before finalizing ANY new or modified content (tracks, Q&As, capabilities, products, release notes, frameworks, controls, regulations, walkthroughs, labs, Pulse news, or glossary terms), **actively challenge every claim and every mapping** — never rubber-stamp your own edits. For broad updates or full-section edits, **spin up independent read-only review/challenger subagents** (who did NOT author the edits) to scrutinize the compiled output in `site/public/data/`.

Every piece of content MUST pass these **6 adversarial challenges** with zero room for misinterpretation:
1. **Challenge Absolutes & Legal Overclaims (QSA / Regulator Lens):**
   - Hunt down and eliminate words like `"achieves full compliance"`, `"guarantees"`, `"eliminates all"`, `"prevents every"`, `"certifies"`, `"tamper-evident"` (on local unforwarded logs), or `"automatic"` / `"out of the box"` on anything requiring installation or opt-in config.
   - Always clarify shared responsibility: platform capabilities provide technical enforcement and objective evidence; customer policies, external enterprise systems (IdP, SIEM/WORM, HSM, WAF, DLP), and accredited auditor sign-off remain customer-owned.
2. **Challenge Every Default vs. Opt-In & Operator Boundary (OpenShift Core Engineer Lens):**
   - Verify whether each cited feature is genuinely **on by default** (e.g., RHCOS immutability, `restricted-v2` SCC non-root, bound ServiceAccount tokens, hybrid PQC TLS 1.3 in 4.22+/5.0) vs. **opt-in / install-time / configurable** (e.g., etcd encryption, OVN-Kubernetes IPsec, Service Mesh mTLS, install-time FIPS, LUKS/NBDE, `readOnlyRootFilesystem`, `allowedRegistries`, `ClusterImagePolicy` for app images) vs. **included operator requiring install & config** (Compliance Operator, NetObserv, FIO, SPO, OADP, GitOps, OpenShift Logging, ZTWIM, ESO, Secrets Store CSI, cert-manager, Sandboxed Containers, Trustee).
3. **Challenge Every Included vs. Add-On & Maturity Boundary (Skeptical Competitor Lens):**
   - Cross-check every prose mention against `content/portfolio/<product>/_product.yaml` (`tier`) and `features/*.yaml` (`maturity`).
   - NEVER frame an `add-on-product` as included, NEVER let an add-on leak into `Included with the platform` in a blueprint or flashcard, and NEVER describe a `tech-preview`, `dev-preview`, or `verify` feature as GA without an explicit maturity caveat.
4. **Challenge Every Graph Mapping (`Question → Capability → Feature → Product` & `Control → Hub → Resolution`):**
   - Ask on EVERY Q&A: *"Does the answer mention any product/capability NOT in its `capabilities:` list, or attach an irrelevant capability?"*
   - Ask on EVERY Capability: *"Is `concept:` 100% vendor-neutral? Are core-platform/included-operator features listed BEFORE add-ons? Does `delivery_mode` match the actual `features:` tiers? Does this capability genuinely belong in each mapped `hub`?"*
   - Ask on EVERY Compliance Control: *"If an auditor clicks this control and sees `Resolution: Via product`, is that truly defensible — or is it organizational, physical, HR/training, legal, endpoint/MDM, email, WAF, or custom app code (`resolution: process` + `resolution_note:`)? Is the same requirement mapped consistently across NIST, CIS, PCI, ISO, STIG, and NERC?"*
   - Ask on EVERY Regulation: *"Are `kind`, `summary`, staggered `enforcement_note` dates (e.g., DORA 4h-from-classification vs. NIS2 24h/72h; CRA Sept 2026 vs. Dec 2027), `segments`, and `hubs` 100% legally accurate?"*
5. **Challenge Every Technical Detail & CLI Command:**
   - Verify exact mechanics (e.g., `ClusterImagePolicy` verifies OCI manifest/digest signatures, not "per-layer"; `crun` is written in C, not "memory-safe C"; File Integrity Operator runs periodic AIDE scans, not real-time immediate blocking; RHACS Vulnerability Reports export CSV while Compliance Reports export PDF/CSV; Trustee KBS runs in a separate customer-trusted zone in production; OpenShift Logging handles logs while Cluster Monitoring handles metrics).
   - Verify every CLI command in `proof/` and `learn/labs.yaml` against multi-master clusters, exact namespaces, env vars, and expected empty/default outputs.
6. **Challenge Built Output & Visual Rendering (End-User Lens):**
   - Inspect compiled `site/public/data/*.json` (especially `flashcards.json`, `controls/*.json`, `tracks/*.json`, `catalog.json`) for raw backticks in plain-text fields, duplicate version strings (`vV2R6`), glossary alias collisions, or missing `sources:`.
   - Fix every verified challenge, re-run the full verification suite, and confirm zero regressions before committing.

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
