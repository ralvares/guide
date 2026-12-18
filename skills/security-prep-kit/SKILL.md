---
name: security-prep-kit
description: All-in-one skill for maintaining, harvesting, and expanding the Red Hat Security Prep Kit knowledge graph. Harvests official Red Hat documentation, verbose per-product "What's new" release notes (releases.yaml), CSAF VEX, MITRE ATT&CK, and Compliance Operator rules; maps customer questions, use-case tracks, 4-layer solutions, digestible in-app labs, Security 101 flashcards, and Pulse news without duplicating YAML; validates schemas, tests, and coverage end-to-end.
---

# Security Prep Kit — Unified Author & Harvester Skill

One single skill handles every task in this repository:
1. **Harvest & Release Notes (`releases.yaml`)** — discover latest product branches (OpenShift 5.0/4.22, RHACS 5.0/4.11, RHACM 5.0/2.17, Quay 5.0, RHTAS 1.5, RHTPA 3.2, RHADS-SSC 1.9, OpenShift AI 3.6, OSC 1.14, RHCL 1.5, OLS 2.0), extract official Red Hat release notes, and write **verbose, plain-English `content/portfolio/<product>/releases.yaml`** files (with `what_changed`, `why_it_matters`, and `deprecations` — never just thin doc links!).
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
4. **Fluid Learning App — Why, Pain & Risk First, Audience-Driven, Technology Last (Zero Click Wars):**
   - **Never write product-driven answers or hide the "Why":** This is a **fluid learning app** for sellers and engineers who may NOT know Red Hat products yet. Every track, Q&A, compliance requirement, news briefing, capability, and lab MUST follow this exact pedagogical sequence:
     1. **Why this exists — The Pain & The Risk (FIRST, always visible, zero product names):** Explain *why* the customer asks this question or why the requirement exists, what hurts today, and what goes wrong if they do nothing (`why_they_ask`, `story.today`, `story.if_nothing_changes`, vendor-neutral `concept`, `outcomes.risk`, `why_customers_care`).
     2. **How to address it in plain English (Audience-driven):** Plain-English takeaway (`say_it_like_this`), inline audience lens (Executive/CISO, Risk & Compliance, Practitioner), and end-to-end solution flow (Process → Architecture → Built-in Platform → Optional Add-ons → Customer Responsibility).
     3. **How Red Hat helps (Technology LAST, always explained):** Introduce every product by its **full name**, a **1-sentence plain-English description of what it is** (`product_summary`), the **specific feature**, and **how that feature helps meet the requirement**.
     4. **Fluid next step:** Smooth forward progression (`Next track`, `Next lab`, `Explore Customer Q&A`, `One concept a day`) without dead ends or click wars.
   - **Zero Acronym Pill Clouds & Zero Click Wars (UI & Content Rule):** NEVER dump bare clickable product acronym tags (`RHACS`, `RHTPA`, `ZTWIM`, `ESO`, `OADP`, `RHADS-SSC`), 40-pill control walls, nested sub-tabs inside accordions, or nested cards-in-cards onto pages. Use calm, flat typographic lists grouped into **Included with OpenShift (no extra subscription)** vs. **Optional Red Hat add-ons** vs. **What your organization still owns**, with quiet progressive disclosure for deep rule tables or cross-mapped controls.
   - **Never falsely bundle optional products into one monolithic claim:** Customers often use a third-party scanner (instead of RHACS) or want OpenShift + included operators only. In `say_it_like_this` ("In plain English") and `answer`, tell the problem-first end-to-end story clearly distinguishing **OpenShift built-in / included operators (no extra SKU)** from **optional add-on products**. Let the UI's plain-English `<ProductBreakdown />` and Customer Stack filter show each product's specific role cleanly.
   - **Focused Regulation & Framework Mapping (No Kitchen-Sink Pollution):** Every regulation (`content/compliance/regulations/<region>/*.yaml`) MUST map ONLY its **5–8 defining primary control hubs** (enforced by `npm run audit:strict` — never dump 11–13 generic hubs onto every law!). Every Framework and Regulation detail page leads with an **End-to-End Playbook** by requirement area (`<ComplianceBlueprint />` backed by `build-data.mjs` feature + `product_summary` enrichment) so a seller understands how to satisfy the requirement end-to-end on one screen without clicking 4 pages deep.
   - **Track Topic Focus, Anti-Contamination & Digestible Clarity (NEVER Mix Unrelated Products Across Tracks):**
     - Every conversation track MUST stay laser-focused on its **own topic and core product set**. Do NOT attach secondary cross-domain capabilities to a Q&A just because they are tangentially adjacent (e.g., never pull `OADP`, `OpenShift Virt`, `Keycloak`, or `RHACM` into `ai-and-model-security`; never pull `OADP` or `ESO`/`Secrets Store CSI` into `identity-and-access`; never pull `OADP` disaster-recovery demos into `multi-cluster-governance` or `software-supply-chain`; never pull `Compliance Operator` or `NetworkPolicy`/`SCC` demos into `vulnerability-management`).
     - When an adjacent domain is worth mentioning, **cross-reference the dedicated track by name** (e.g., *"for baseline pod hardening, see Platform Hardening"*) instead of wiring its capabilities/products into the current track.
     - Every track's `labs:` list in `_track.yaml` MUST contain **ONLY hands-on labs that directly teach that track's own topic** (the UI's `Go deeper` sidebar and `Show & prove` tab render `track.labs` exclusively — never transitive labs from neighboring capabilities). If a track has no dedicated labs yet (e.g., AI security), author crisp 3-step labs for that domain in `content/learn/labs.yaml` instead of recycling unrelated labs.
     - Keep copy crisp, scannable, and low-noise: lead with a 1–2 sentence `say_it_like_this` takeaway, follow with a clear, structured `answer` without walls of text, and let progressive disclosure handle deep technical tables and compliance blueprints.
   - **Explain Shared Responsibility Honestly (Never Claim a Product Alone "Achieves Compliance" or "Certifies"):**
     - Individual capabilities cover one specific technical slice; **combining built-in platform controls**, optional add-ons where needed, and the customer's organizational policies, external systems (corporate IdP, physical HSM, SIEM/SOAR, GRC), and independent auditor sign-off supports audit readiness.
     - Every compliance hub (`content/compliance/hubs/<hub>.yaml`) MUST include a plain-English `customer_responsibility:` stating what stays on the customer's organization or external tools (never write "guarantee legal compliance").
     - Every capability hub mapping (`content/capabilities/*/*.yaml`) SHOULD include a concise `coverage_note:` stating what this capability covers and what still remains outside its scope (the UI renders this inside the **Shared Responsibility Blueprint** using flat typographic tier blocks that clearly separate `Start with OpenShift (included — no extra subscription)`, `Optional Red Hat add-ons`, `Governance & architecture practices`, and `What your organization still owns`).
     - **Compliance Framework & Regulation Hygiene (`content/compliance/`) — Mandatory Auditor-Driven Mindset:**
       - Review every framework, regulation, hub, and control as a hostile external auditor (NERC CIP auditor, PCI QSA, ISO 27001 Lead Auditor, FedRAMP 3PAO, DORA/NIS2/CRA/NCA/SAMA examiner) so an SA is NEVER set up to fail in front of a customer auditor.
       - **Hard-isolation & scope honesty:** Explicitly state where Kubernetes/OpenShift software controls stop and physical/dedicated-cluster/network-perimeter isolation begins — e.g., Kubernetes `NetworkPolicy` is NEVER a NERC CIP-005 Electronic Security Perimeter (ESP/EAP) firewall and does NOT shrink shared-cluster PCI DSS CDE scope by itself; NERC CIP-007 R1-R5 physical ports, 35-day security patch assessments/mitigation plans, transient cyber assets, 90-day log retention + 15-day alert review, and enterprise IdP access governance remain customer-owned; local OpenShift logs are NOT tamper-proof to `cluster-admin`; FIPS mode is install-time only and does not validate third-party static binaries; `sshd` is NOT disabled by default on RHCOS; Compliance Operator rules `5.3.2` and `CNTR-OS-000100` check NetworkPolicy existence only (an allow-all policy passes).
       - Every framework (`content/compliance/frameworks/*/_framework.yaml`) AND every regulation (`content/compliance/regulations/*/*.yaml`) MUST include an `auditor_guidance:` block (`scope_and_isolation`, `what_auditors_ask`, `dont_say_this`, `evidence_artifacts`) in plain ASCII with zero raw Markdown so the UI's **Auditor's lens** card surfaces exact scope boundaries and "don't say this" traps on every page.
       - **Uniform 3-Tier Compliance Resolution Policy (enforced automatically by `npm run audit:strict`):**
         - `automatic`: Platform/node-scoped benchmark checks (`cis-ocp`, `disa-stig-ocp`) where Compliance Operator verifies the control end-to-end (`manual: false`).
         - `via-product` + mandatory Auditor Scope Note (`resolution_note:`): Shared-responsibility **technical** controls where OpenShift, Compliance Operator profiles (`ocp4-nerc-cip`, `ocp4-pci-dss-4-0`, `ocp4-moderate`, etc.), or add-ons actively scan/enforce the cluster slice while customer infrastructure/process owns the rest (e.g., NERC `CIP-005-7`/`007-6`/`010-4`/`011-3`; PCI technical controls `1.3`/`2.2`/`3.5`/`4.2`/`6.3`/`7.2`/`8.6`/`10.2`/`11.5`; ISO Annex A.8 technical controls). **Hard invariant:** ZERO controls with mapped Compliance Operator rules may ever be labeled `resolution: process`, and every framework declaring `scannable_by:` profiles MUST have `> 0` `automatic`/`via-product` controls AND mapped Compliance Operator rules.
         - `process` + mandatory Auditor Scope Note (`resolution_note:`): Purely organizational, HR, physical, legal, WAN, recovery-plan, procurement, or external-only controls.
       - Never copy verbatim copyrighted text from ISO/IEC 27001, PCI DSS, or CIS — use short, accurate paraphrased titles and include `license_note` in `_framework.yaml`.
       - Verify every Compliance Operator profile name (`ocp4-cis`, `ocp4-cis-node`, `ocp4-cis-vm-extension`, `ocp4-cis-vm-extension-node`, `ocp4-moderate`, `ocp4-moderate-node`, `rhcos4-moderate`, `ocp4-high`, `ocp4-high-node`, `rhcos4-high`, `ocp4-stig`, `ocp4-stig-node`, `ocp4-stig-vm-extension`, `rhcos4-stig`, `ocp4-pci-dss-4-0`, `ocp4-pci-dss-node-4-0`, `ocp4-nerc-cip`, `ocp4-nerc-cip-node`, `rhcos4-nerc-cip`, `ocp4-bsi`, `ocp4-bsi-node`, `rhcos4-bsi`, `ocp4-e8`, `rhcos4-e8`) and DISA STIG ID against official Red Hat / ComplianceAsCode definitions — never invent profile or STIG IDs or cite retired `ocp4-pci-dss` (PCI DSS 3.2.1).
       - Every regulation (`content/compliance/regulations/<region>/*.yaml`) MUST set `resolution: process`, `kind:` (`binding-regulation | directive | national-standard | assessment-framework | procurement-framework`), `summary:`, `enforcement_note:` (with exact staggered milestones, e.g., CRA Sept 2026 vs Dec 2027, EU AI Act phased dates), and `auditor_guidance:`.
   - **Zero Over-Promises & Exact Technical Honesty (Learned Audit Guardrails):**
     - **Opt-in ≠ automatic:** Built-in OVN-Kubernetes IPsec, Service Mesh mTLS, and etcd encryption are included with OpenShift, but **opt-in** — never call them "automatic."
     - **Built-in OpenShift FIRST:** Always check built-in OpenShift controls before recommending operators or add-ons — `Bound ServiceAccount Tokens` + `Cloud Credential Operator STS` before ZTWIM; `ClusterImagePolicy` before RHACS signature verification; `ValidatingAdmissionPolicy` (CEL) before RHACM Gatekeeper/RHACS; free `UBI Minimal/Micro` before Hardened Images; included `OpenShift GitOps` before RHACM; native `etcd` snapshots (control plane) vs included `OADP` (apps & PVs).
     - **Legacy & architectural limits:** Never claim workloads skip static secrets *entirely* (legacy DBs/SaaS APIs still need Vault + ESO/CSI); never claim pod kill stops RCE recurrence without patching/scaling; never claim VEX equals source-code call-graph reachability; always note Trustee must run inside the customer's own trusted/sovereign zone; always note token lifetime / `kubeadmin` removal for offboarding.
     - **Maturity consistency across every file:** Cross-check `content/portfolio/<product>/features/*.yaml` (`ga | tech-preview | dev-preview | verify`) so `_track.yaml`, `questions/*.yaml` (including `say_it_like_this`!), `releases.yaml`, and Pulse news NEVER contradict each other (e.g., OpenShell = Tech Preview in OpenShift AI 3.6 on top of GA Agent Sandbox 1.0 in OSC 1.14; Connectivity Link 1.5 MCP Gateway 1.0 = GA while OpenShift AI `spec.gateway` / AI Hub MCP Catalog = Tech Preview; Secrets Console Plug-in = Tech Preview).
     - **Vendor-neutral primers & concepts:** Keep `primer:` in `_track.yaml` and `concept:` in `capabilities/*.yaml` 100% vendor-neutral (no Red Hat product or CLI names). Write substantive, domain-specific `solution_layers:` (never copy-paste boilerplate).
5. **Hard-Coded Official Red Hat Trusted Sources ONLY (Validate & Ground Everything) + Clarifying Questions for Non-Red Hat Sources:**
   - **ALWAYS harvest, cite, and validate strictly from these hard-coded official Red Hat sources FIRST:**
     | Source | Official Red Hat URL | What to Harvest |
     | --- | --- | --- |
     | **Red Hat Product Docs & Release Notes** | `https://docs.redhat.com/` | Versioned OpenShift 5.0/4.22, RHACS 5.0/4.11, RHACM 5.0/2.17, Quay 5.0, RHTAS 1.5, RHTPA 3.2, RHADS-SSC 1.9 (Konflux), OpenShift AI 3.6, OSC 1.14, RHCL 1.5, OLS 2.0 docs & release notes |
     | **Red Hat Security Blog** | `https://www.redhat.com/en/blog/channel/security` | Security Signals, DORA/NIS2/CRA/EU AI Act positioning, PQC, Digital Sovereignty, OpenShell, AI Defense-in-Depth, RHACS/OpenShift deep dives |
     | **Red Hat Developer — Security** | `https://developers.redhat.com/topics/security` | Hands-on guides & announcements for RHDA, Lightwell + Mend Renovate automation, Konflux/RHADS-SSC, OpenShift security patterns |
     | **Red Hat Hardened Images Catalog** | `https://images.redhat.com/` | Minimal, continuously rebuilt Hardened Images catalog & attack-surface reduction |
     | **Red Hat Trusted Libraries** | `https://docs.redhat.com/en/documentation/red_hat_trusted_libraries/` | Curated built-from-source open-source packages (starting with Python `pip`/`uv`, SLSA Level 3 + SBOMs, Tech Preview) |
     | **Red Hat Lightwell** | `https://www.redhat.com/en/lightwell` | Pinned-version SLSA L3 backported open-source remediation, Lightwell Lens SBOM/VEX, Clearinghouse & Renovate presets |
     | **Red Hat CSAF 2.0 VEX Feeds** | `https://security.access.redhat.com/data/csaf/v2/vex/<yyyy>/<cve-lowercase>.json` | Official machine-readable per-product CVE verdicts (NEVER rely on empty SPA CVE HTML pages!) |
     | **Red Hat Product Security & PQC** | `https://access.redhat.com/security/pqc/` & `https://access.redhat.com/security/security-updates/` | Post-quantum cryptography readiness & official security bulletins |
     | **Official Red Hat Upstream/Docs Repos** | `github.com/openshift/openshift-docs`, `github.com/stolostron/rhacm-docs`, `github.com/ComplianceAsCode/content` | Structured `.adoc` release notes & Compliance Operator SCAP/OCP rule catalogs |

   - **Hard-Coded Official Red Hat Product Documentation Registry (All 34 In-Scope Products — OpenShift-Only):**
     - **Core Platform (1):**
       - **Red Hat OpenShift Container Platform (`ocp`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_platform_authentication`
     - **Included OpenShift Operators (16 — no extra SKU):**
       - **Compliance Operator (`compliance-operator`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-scan_and_remediate_compliance_issues_by_using_the_compliance_operator_con`
       - **File Integrity Operator (`file-integrity-operator`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_platform_authentication`
       - **Security Profiles Operator (`security-profiles-operator`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_platform_authentication`
       - **cert-manager Operator (`cert-manager`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_platform_authentication`
       - **External Secrets Operator (`external-secrets`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_platform_authentication`
       - **Secrets Store CSI Driver Operator (`secrets-store-csi`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_platform_authentication`
       - **Zero Trust Workload Identity Manager (`ztwim`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-security_platform_authentication`
       - **Network Observability Operator (`netobserv`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/networking-network_observability_con`
       - **OpenShift API for Data Protection (`oadp`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/administer-oadp_intro`
       - **Red Hat OpenShift GitOps (`gitops`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_gitops/`
       - **Red Hat OpenShift Logging (`openshift-logging`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_logging/`
       - **Red Hat OpenShift Pipelines (`openshift-pipelines`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_pipelines/`
       - **Red Hat OpenShift Service Mesh (`service-mesh`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_service_mesh/`
       - **Red Hat OpenShift Virtualization (`openshift-virtualization`)**: `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/install-virt_planning_bare_metal_cluster_for_ocp_virt_prepare_to_install_on_bare_metal`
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
       - **Red Hat Conforma (`conforma`)**: `https://docs.redhat.com/en/documentation/red_hat_advanced_developer_suite_-_software_supply_chain/1.9/html/managing_compliance/index`
       - **Red Hat Developer Hub (`rhdh`)**: `https://docs.redhat.com/en/documentation/red_hat_developer_hub/`
       - **Red Hat Hardened Images (`hardened-images`)**: `https://images.redhat.com/`
       - **Red Hat Trusted Libraries (`trusted-libraries`)**: `https://docs.redhat.com/en/documentation/red_hat_trusted_libraries/`
       - **Red Hat Lightwell (`lightwell`)**: `https://www.redhat.com/en/lightwell`
       - **Red Hat OpenShift AI (`openshift-ai`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_ai/`
       - **Red Hat Connectivity Link / Kuadrant (`connectivity-link`)**: `https://docs.redhat.com/en/documentation/red_hat_connectivity_link/`
       - **Red Hat build of Keycloak (`keycloak`)**: `https://docs.redhat.com/en/documentation/red_hat_build_of_keycloak/`
       - **Red Hat Certificate System (`rhcs`)**: `https://docs.redhat.com/en/documentation/red_hat_certificate_system/`
       - **Red Hat OpenShift Lightspeed (`lightspeed`)**: `https://docs.redhat.com/en/documentation/red_hat_openshift_lightspeed/`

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
     - `highlights`: every major security/platform change with `kind` (`new | enhanced | security | tech-preview | dev-preview | deprecated | removed`), verbose `what_changed`, sales-ready `why_it_matters`, and official `source` URL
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
   - **Questions (`questions/*.yaml`)**: cover distinct intents (`what-is-it`, `why-it-matters`, `how-it-works`, `how-to-prove`, `how-to-roll-out`, `cost-and-consolidation`, `comparison`, `limits`, `compliance`, `whats-new`). Add realistic messy `variants:`, plain-English `answer`, `say_it_like_this:`, `difficulty`, and audience overrides where CISO vs. developer framing differs.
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
3. Create `content/pulse/news/<yyyy>/<mm>/<slug>.yaml` linking `answer_with:` to existing tracks/questions/capabilities (never duplicating answers). **ALWAYS write every `they_will_ask:` entry as an `{ ask, answer }` pair** (never a bare unanswered question!) in plain text (zero raw Markdown) so an SA reading the news briefing gets the exact answer right underneath every customer question.
   - Note: "Are we affected?" automatically sorts CVEs newest-first.

---

## Workflow 4: Add Security 101 Terms & Digestible In-App Labs

- **Security 101 / Glossary (`content/library/glossary/<letter>/<slug>.yaml`)**:
  - Set `category: fundamentals | platform | architecture | compliance` and write a vivid everyday `analogy:`. It automatically appears in `#/glossary` AND `#/practice` 3D Flashcards.
- **Hands-on Lab (`content/learn/labs.yaml`)**:
  - Write `summary`, `goal`, `analogy`, and 3–4 digestible `steps` (`title`, `why`, copyable `command`, `expect`) with an official `docs.redhat.com` URL. Never link to external `.adoc` files.

---

## Workflow 5: Official PDF Ground-Truth Harvesting (`sources/pdfs/`)

Red Hat publishes official downloadable PDFs for every product guide and release notes book on `docs.redhat.com`, and standards/regulators publish authoritative PDFs (NIST SP 800-53, EUR-Lex Official Journal PDFs, BSI IT-Grundschutz, UK NCSC CAF, Saudi NCA ECC, SAMA CSF, PCI DSS, CIS, NERC CIP, HIPAA).

1. **Store PDFs locally (gitignored):** Save downloaded PDFs under `sources/pdfs/redhat/` and `sources/pdfs/frameworks/` (`sources/pdfs/` is in `.gitignore` so binaries never bloat git).
2. **Download / Capture PDFs cleanly:**
   - Public framework & regulator PDFs (NIST, EUR-Lex, NCA, NCSC, BSI, HHS) can be downloaded directly or via browser.
   - Red Hat `docs.redhat.com` PDFs sit behind Akamai WAF, so download them via an interactive browser session (e.g., `/browser` Chrome) or harvest the identical upstream `.adoc` source via `npm run import:docs`.
3. **Read & Cross-Check Word-for-Word:**
   - Read local PDFs directly (using `read_file` on `.pdf` or `pdftotext` for large specs) and verify EVERY product version, release highlight, deprecation, feature maturity, control key, regulatory article, and enforcement date against `content/` YAML files.
   - Preserve concise, scannable paraphrased control titles and `license_note` metadata in `content/compliance/frameworks/`, and cite the official canonical web/PDF reference URL in `links:` / `url:`.
4. **Live Browser Verification for WAF-Protected URLs:** Never assume a `docs.redhat.com` URL works solely because `curl` got `403` — verify canonical `docs.redhat.com` URLs live in a real browser session (`/browser`) whenever updating releases, products, or deep chapter links so zero `404`s or stale versions ship.
5. **Official Red Hat PDF Reference Index (Dec 2026 Current GA Releases):**
   Use each product's Docs 2.0 `download_pdf-*` index (reachable from the versioned Docs 2.0 hub sidebar/menu) alongside the verified release-notes endpoints below:

   | Product & Current GA Version | Official Docs 2.0 Hub / PDF Reference Entry (`download_pdf-*`) | Verified Release Notes URL |
   | --- | --- | --- |
   | **OpenShift Container Platform 5.0** | `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/download_pdf-red_hat_openshift_container_platform_5_0_pdf_reference` | `https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/whats_new-rn_ocp_about_this_release` |
   | **RHACS 5.0** | `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/5.0/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/5.0/whats_new-new_features_and_enhancements` |
   | **RHACM 5.0** | `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_management_for_kubernetes/5.0/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_management_for_kubernetes/5.0/whats_new-acm_release_notes` |
   | **Red Hat Quay 5.0** | `https://docs.redhat.com/en/documentation/red_hat_quay/5.0/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_quay/5.0/whats_new-red_hat_quay_release_notes` |
   | **Red Hat OpenShift AI 3.6** | `https://docs.redhat.com/en/documentation/red_hat_openshift_ai/3.6/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_openshift_ai/3.6/whats_new-red_hat_openshift_ai_3_6_release_notes` |
   | **RHADS-SSC 1.9** | `https://docs.redhat.com/en/documentation/red_hat_advanced_developer_suite_-_software_supply_chain/1.9/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_advanced_developer_suite_-_software_supply_chain/1.9/html/release_notes_for_red_hat_advanced_developer_suite_-_software_supply_chain_1.9/index` |
   | **RHTAS 1.5** | `https://docs.redhat.com/en/documentation/red_hat_trusted_artifact_signer/1.5/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_trusted_artifact_signer/1.5/whats_new-release_notes_for_red_hat_trusted_artifact_signer` |
   | **RHTPA 3.2** | `https://docs.redhat.com/en/documentation/red_hat_trusted_profile_analyzer/3.2/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_trusted_profile_analyzer/3.2/whats_new-release_notes_for_red_hat_trusted_profile_analyzer` |
   | **OpenShift Sandboxed Containers 1.14** | `https://docs.redhat.com/en/documentation/openshift_sandboxed_containers/1.14/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/openshift_sandboxed_containers/1.14/whats_new-osc_1_14_release_notes` |
   | **OpenShift Lightspeed 2.0** | `https://docs.redhat.com/en/documentation/red_hat_openshift_lightspeed/2.0/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_openshift_lightspeed/2.0/whats_new-openshift_lightspeed_version_2_0_2` |
   | **Red Hat Connectivity Link 1.5** | `https://docs.redhat.com/en/documentation/red_hat_connectivity_link/1.5/` (sidebar `download_pdf-*`) | `https://docs.redhat.com/en/documentation/red_hat_connectivity_link/1.5/whats_new-ref_relnotes_intro` |

---

## Quality Bar Checklist (Match This Bar on Every Contribution)

Before finishing any track, product, Q&A, lab, or Pulse briefing, verify every item meets this exact quality standard:
- **Scope:** Strictly OpenShift-based Red Hat security & AI portfolio (OpenShift, 16 Included Operators, RHACS, RHACM, Quay, RHTAS, RHTPA, Red Hat Dependency Analytics [RHDA], Red Hat Advanced Developer Suite — Software Supply Chain [RHADS-SSC / Konflux downstream], Conforma, Red Hat Trusted Libraries [`https://docs.redhat.com/en/documentation/red_hat_trusted_libraries/`], Red Hat Lightwell + Mend Renovate presets, Red Hat Hardened Images [`https://images.redhat.com/`], OpenShift AI / OpenShell / TrustyAI, Red Hat Connectivity Link / Kuadrant, Keycloak, RHCS, Lightspeed, RHDH). **Do NOT add standalone RHEL or Ansible product entries.**
- **Conversation Track (`_track.yaml`) depth:** Every track MUST include a plain-English `primer` with analogy, 3-part `story`, **4–5 sharp `discovery` questions** (`ask`, `listen_for`, valid `leads_to`), **4–5 realistic customer `objections`** (with honest, modular replies — never falsely bundling optional add-ons with built-in OpenShift), industry `segment_notes`, honest `gaps`, and self-contained `labs`.
- **Modular Per-Product Q&As (`questions/*.yaml`):** Write jargon-free `say_it_like_this` ("In plain English") and `answer` clearly separating **OpenShift built-in / included operators (no extra SKU)** from **optional add-on products**. Customers may use another vendor scanner (not RHACS) and toggle products off in the UI — never write monolithic bundled claims.
- **Shared Responsibility Blueprint & Compliance Accuracy (`hubs/*.yaml`, `frameworks/*`, `regulations/*`):** Every hub defines `customer_responsibility:`, every capability hub mapping includes a crisp `coverage_note:`, organizational/policy/physical/non-container controls set `resolution: process` + `resolution_note:`, copyrighted frameworks (ISO/PCI/CIS) use paraphrased titles + `license_note`, and every regulation specifies `kind`, `summary`, `enforcement_note`, and `resolution: process`.
- **CLI & Lab Accuracy (`learn/labs.yaml` & `proof/*/*.yaml`):** Verify every `oc` / `cosign` / `roxctl` command works on real multi-master clusters — never duplicate `-n` flags, quote `custom-columns` with `\.`, pair `ValidatingAdmissionPolicy` with a `ValidatingAdmissionPolicyBinding`, include `--certificate-identity` + `--certificate-oidc-issuer` in Cosign v2/v3 verify, never break connected clusters with `allowedRegistries` omitting `quay.io`, note empty `tlsSecurityProfile` = default `Intermediate`, and include `minutes:` + `if_it_fails:` on every walkthrough.
- **Complete Metadata & Strict Hygiene:** Every glossary term MUST have `category:` and a vivid everyday `analogy:`; every topic MUST link real `questions:` and `capabilities:` (zero hollow topics); every resource MUST use official `docs.redhat.com` / primary vendor URLs (never personal GitHub `.adoc` files); every gap `who_does_it:` MUST be human-readable prose (never raw kebab-case tokens); `known_exploited: true` ONLY for CISA KEV CVEs; national/ISMS regulations always use `resolution: process`; quote YAML versions (`"5.0"`), dates (`'2026-12-16'`), and numeric control keys (`"6.3"`); and verify `$schema` depth (`../../../../../schemas/news.schema.json` for `pulse/news/<yyyy>/<mm>/`).
- **Verbose Product "What's New" (`portfolio/<product>/releases.yaml`):** Full plain-English `headline`, `summary`, per-feature `what_changed` + `why_it_matters` + official `source`, and concrete `deprecations` (`item`, `impact`, `replacement`) — never raw doc links.
- **Actionable Pulse News (`pulse/news/.../*.yaml`):** Always link `answer_with.questions` and `answer_with.capabilities` + `topics` + `cves` so the build automatically derives clickable **Product tags**, **Track chips**, **Quick Q&A jumps**, and **Demo buttons** with zero YAML duplication.
- **Live CSAF 2.0 VEX JSON (never empty CVE HTML pages):** Always pull CVEs via `npm run import:vex -- <CVE-ID>` from `https://security.access.redhat.com/data/csaf/v2/vex/<yyyy>/<cve-lowercase>.json` and confirm `found: true` with populated product verdicts.

---

## Self-Enforcing Accuracy Protocol: Write Once, Sweep Blast Radius, Codify Guard, Converge Autonomously

The goal of this skill is **first-time-right accuracy with zero drift**, so the user never has to ask you twice to re-check your work. Follow these 4 non-negotiable engineering rules automatically on EVERY addition, edit, or audit:

1. **Write Technical Truth ONCE (Zero Prose Duplication):**
   - Before authoring ANY new product, feature, release, Q&A, capability, framework control, or regulation, verify exact facts live against official `docs.redhat.com`, Red Hat lifecycle/support matrices, or official statutory text (`maturity`, `since`, default-vs-opt-in, enforcement stage, export formats, hardware/WORM matrices, CRD API scope, deprecations).
   - Store detailed technical boundaries, prerequisites, and version/support matrices **ONCE** in the canonical source (`content/portfolio/<product>/{_product,releases}.yaml` and `features/*.yaml` `support:`, or `content/compliance/{frameworks,regulations}/`).
   - In Q&As, capabilities, tracks, labs, demos, and Pulse news, focus on **Why/Pain/Risk and plain-English architecture**, linking the capability/feature so the UI renders the canonical feature card automatically — **never copy-paste multi-clause hardware, WORM, or version matrices into 10 separate files**.
2. **Blast-Radius Sweep on Every Fact Change (Fix All Copies in One Shot):**
   - Whenever you fix ANY factual defect or update ANY product/regulation version (e.g., OpenShift 5.1, RHACS 5.1, OpenShift AI 3.7, EU CRA milestone), **immediately grep across ALL of `content/`, `imported/`, `skills/security-prep-kit/SKILL.md`, and `docs/`** for the old claim, acronym, version, CRD, or flag, and update every affected file in the same change so zero stale copies survive.
3. **Codify Every New Defect Class into `scripts/audit-strict.mjs` Permanently:**
   - Every time an audit uncovers a real defect class (wrong acronym expansion, removed feature/export format, wrong CRD scope/flag, AI-product bleed, wrong CO rule mapping, overclaim), add a permanent deterministic check to `scripts/audit-strict.mjs` (forbidden phrase regex, `checkShellBlock()` CRD scope check, or cross-graph invariant) AND update Gate 3 in this `SKILL.md` in the same commit so neither humans nor future AI agents can ever re-introduce it.
4. **Autonomous Pre-Finish Verification (Never Wait for the User to Ask "Are You Sure?"):**
   - Before ever reporting a task complete, autonomously execute:
     1. The full deterministic verification suite (`sync:forms`, `validate`, `test`, `build:data`, `audit:strict`, `audit:checklist`, `tsc`, `vite build`, `build:offline`, `page-check`) plus live HTTP verification on any added/changed external URLs.
     2. An independent read-only blind adversarial challenger across every changed file, its blast radius, and its compiled `site/public/data/*.json` output — looping automatically until the blind pass returns strictly **`0 OBJECTIVE DEFECTS FOUND`**.

## Mandatory Adversarial Red-Team & Fixed-Point Convergence Protocol (100% Content Accuracy, Zero Infinite Loops)

Before finalizing ANY new or modified content (tracks, Q&As, capabilities, products, release notes, frameworks, controls, regulations, walkthroughs, labs, Pulse news, or glossary terms), **actively challenge every claim and every mapping** — never rubber-stamp your own edits. For broad updates or full-corpus audits, run **independent read-only challenger subagents** (who did NOT author the edits) under an explicit **Fixed-Point Anti-Infinite-Loop Convergence Protocol**:

### Unbounded Fixed-Point Convergence Rules (Loop Until 100% Accuracy — No Arbitrary Round Cap)
1. **Objective Defect Bar Only (No Stylistic Churn):** A finding triggers a fix and another pass **only** if it is a verifiable objective defect in one of the 10 gates below (contradiction, factual/technical/regulatory error, wrong CLI/CRD/API/URL/slug, missing/wrong mapping, legal overclaim, or rendering leak). Purely subjective wording preferences are **disallowed** so passes never churn on opinions.
2. **Orthogonal Deep-Dive Lenses First, Then Blind Convergence:**
   - First run targeted orthogonal passes across distinct failure modes (Gates 1–10 below, including live web fact-checking and live HTTP URL checks) rather than repeating the same generic checklist.
   - After fixing all findings and rebuilding `site/public/data/`, run a **fresh blind hostile convergence pass** across both raw YAML (`content/` + `imported/`) AND compiled `site/public/data/*.json`.
3. **Loop Until 0 Objective Defects (No Fixed Round Limit) + Anti-Oscillation Guard:**
   - **Fixed-Point Stop (100% Accuracy):** Keep looping as many rounds as needed — with **no arbitrary round cap** — as long as each round uncovers and fixes new objective defects. Stop **only** when a fresh blind hostile pass across all raw YAML, live external URLs, and compiled `site/public/data/*.json` returns **0 objective defects**.
   - **Anti-Oscillation & Blocker Circuit-Breaker (Prevents Infinite Loops Without Cutting Off Real Fixes):** Track every fixed `(file, field, defect_signature)` across rounds. Never revert or flip-flop a verified fix from an earlier round. Only pause and escalate to the user if the **exact same defect recurs after being fixed** (indicating conflicting rules or an external blocker that requires a human decision), or if an external source is unreachable. Always confirm `npm run validate && npm run test` after each fix wave.

### The 10 Mandatory Content Accuracy Gates
Every piece of content MUST pass all **10 adversarial gates** with zero room for misinterpretation:
1. **Gate 1 — Structural, Schema, Quoting & Plain-Text Hygiene:**
   - Strict YAML 1.2 parse (`uniqueKeys: true`, no anchors/aliases/merge keys/tags), line-1 `$schema` resolving to `schemas/`, valid SHA-256 checksums on all generated `imported/` snapshots.
   - Quote all numeric versions (`"5.0"`, `"4.9"`), dates (`'2026-12-16'`), and numeric control keys (`"6.3"`).
   - Zero curly/smart quotes (`‘’“”`), zero non-breaking hyphens (`U+2011`), zero double spaces or duplicate words, zero `TODO`/`FIXME`/placeholders.
   - Zero raw Markdown (`` `backticks` ``, `**bold**`, `*italic*`) in plain-text-rendered UI fields (`say_it_like_this`, `why_they_ask`, `story.*`, `objections[].reply`, `discovery.*`, `segment_notes.*`, `talk_track_30s`, `they_will_ask`, `solution_layers.*`, `outcomes.*`, `coverage_note`, `feature.summary`, `lab.summary`, `lab.steps[].title`, `demo.steps[].say/show/expect`, `demo.if_it_fails`, `demo.evidence`, `controls[].title/resolution_note`, `news.audiences`, `question.audiences`).
2. **Gate 2 — Absolutes, Legal Overclaims & Shared Responsibility (QSA / Regulatory Counsel Lens):**
   - Eliminate absolutes: `"achieves full compliance"`, `"makes you compliant"`, `"guarantees"`, `"eliminates all"`, `"prevents every"`, `"certifies"` (use `"validates"` for NIST CMVP FIPS 140-3; distinguish **ISO 27001 certification** vs. **SOC 2 CPA attestation report**), `"tamper-evident"` on local unforwarded logs, or `"SLA proof"` (use `"SLA-tracking evidence"`).
   - Every capability `hubs[].coverage_note` MUST use `"Covered: ... Still needed: ..."` with `coverage: partial`.
   - Every regulation MUST verify exact statutory vs. non-binding status (`EU SEAL` is non-binding *Sovereignty Effectiveness Assurance Level* with NO statutory `in_force` badge; `EU CRA` Art. 14 reporting `2026-09-11` / full `2027-12-11` / MDR+IVDR exemption `Art. 2(2)(a)–(b)`; `EU DORA` `2025-01-17` + 4h-from-classification/72h reporting + entity-defined RTO/RPO drills; `EU NIS2` application `2024-10-18`; Germany `§§ 30, 31, and 39 BSIG` + IT-Grundschutz++; Saudi `NCA ECC-2:2024` 4 domains + CNI `fsi` dual-regulation; Saudi `SAMA CSF` noting Insurance Authority oversight; retired `PCI DSS 3.2.1` never cited as active).
3. **Gate 3 — Cross-File Technical & Default-vs.-Opt-In Accuracy (OpenShift Core Engineer Lens):**
   - Cross-check EVERY repeated technical claim across all files so zero contradictions exist:
     - **Default-on:** RHCOS immutability (`/usr` read-only, `/etc` & `/var` writable), `restricted-v2` SCC non-root, bound ServiceAccount tokens, hybrid PQC TLS 1.3 (`X25519MLKEM768`) in OCP 4.22+/5.0 (**TLS 1.3 only with peer support, key exchange only — not TLS 1.2 or ML-DSA certs; unavailable when strict FIPS mode is enabled**).
     - **Opt-in / Install-time / Multi-CR:** etcd encryption (**opt-in**; encrypts `Secrets`, `ConfigMaps`, `Routes`, and `OAuth tokens` — cluster-managed keys on standalone OCP, external KMS supported on models like Hosted Control Planes); FIPS 140-3 (**install-time only**); RHCOS LUKS/NBDE (**install-time opt-in**, Tang hosted externally); OVN-Kubernetes IPsec (**opt-in, inter-node overlay only — not same-node pod-to-pod**); Service Mesh mTLS (`STRICT` opt-in, covers same-node + inter-node); Pod Security Admission (**`warn`/`audit` synced by default; `enforce=restricted` opt-in per namespace**); TLS Security Profiles (**3 separate CRs**: `APIServer/cluster`, `IngressController`, `KubeletConfig`); Secrets Store CSI rotation (**enabled by default at 2-minute polling in the OpenShift operator, configurable via `ClusterCSIDriver`; upstream Helm charts opt in via `enableSecretRotation=true`; keep `secretObjects` disabled to stay out of etcd**); OpenShift built-in OAuth (**OIDC/LDAP native; SAML 2.0 is NOT native and must be brokered via OIDC / Keycloak**); `ClusterImagePolicy`/`ImagePolicy` (**default `openshift` `ClusterImagePolicy` verifies OpenShift release payloads automatically in OCP 4.21+, while custom policies for application registry scopes are opt-in — CRI-O pull-time manifest/digest signature check, not per-layer and not Kubernetes API admission**); `EgressFirewall` (**L3/L4 CIDR & DNS-name only — not L7/URL filtering**); OLM v1 `ClusterExtension` (**GA in OCP 5.0 using the Operator Controller service account with `cluster-admin`, deprecating `.spec.serviceAccount` and governed by RBAC + ValidatingAdmissionPolicy**); OpenShift 5.0 deprecations (**`runc` formally deprecated and blocks RHCOS 10 node updates until switched to `crun`; SQLite catalogs deprecated since 4.11 and `DeploymentConfig` since 4.14 continue their deprecation path without blocking 5.0 upgrades**).
     - **Included Operators (require OperatorHub install & config):** File Integrity Operator (**periodic scheduled AIDE scans, 15 min default — not real-time inline blocking**), OpenShift Logging (**SIEM forwarding via `ClusterLogForwarder` — core OCP writes API audit logs locally only**), Compliance Operator (CIS VM Extension scans OpenShift Virtualization platform/node posture, not inside guest VM OSes; `ocp4-stig-vm-extension` & `rhcos4-nerc-cip` supported; live `ocp4-cis` tracks CIS OCP v2.0.0), Sandboxed Containers (**OSC 1.14 delivers GA Red Hat build of Agent Sandbox 1.0, AWS STS & GCP WIF short-lived tokens, Hosted Control Planes support, disconnected Azure/ARO CoCo, and mixed-node clusters; Confidential GPU `KATA-4784` remains Tech Preview**), Trustee (**strictly version-paired with OSC — Trustee 1.1 reached GA with OSC 1.12, Trustee 1.3 pairs with OSC 1.14 — for CPU TEEs Intel TDX / AMD SEV-SNP / IBM Secure Execution for IBM Z and LinuxONE; must run in a separate customer-controlled trusted/sovereign cluster/zone in production**).
     - **Add-On Internals:** RHACS 5.0 **removes** legacy StackRox Scanner (Scanner V2) completely (Scanner V4 mandatory); RHACS runtime process enforcement is **asynchronous detect-and-terminate** (`Kill Pod` only — `Scale to Zero` is a deploy-stage action, `exec`/`attach`/`port-forward` can be blocked via the Admission Controller webhook, and RHACS does not perform synchronous kernel syscall blocking or dynamic NetworkPolicy quarantine); RHACS Vulnerability Reports and Compliance Reports (via OpenShift Compliance Operator integration) export scheduled and on-demand CSV (legacy Compliance V1 and its PDF dashboard export were removed in RHACS 4.11/5.0); RHACS offline mode is install-time `Central` CR `spec.egress.connectivityPolicy: Offline` + `System Health → Vulnerability Definitions` (no UI toggle); **Quay 5.0** ships **Clair 4.9**, GA OIDC `SUPERUSER_GROUP`/`GLOBAL_READONLY_SUPERUSER_GROUP` sync, GA default Operator `NetworkPolicy`, GA CCO AWS STS, GA `spec.readOnly: true`, GA Redis data model cache, Tech Preview expiring `qro_` robot tokens / `POST /sts/token`, and enforces a **one-way 3.x → 5.0 OperatorHub upgrade** (plus custom `DATA_MODEL_CACHE_CONFIG` blocker from 3.18 → 5.0); **OpenShift AI 3.6** **removes** FMS Guardrails Orchestrator (NVIDIA NeMo Guardrails GA + MaaS bidirectional guardrails GA are now the sole supported guardrailing solution), **removes** Llama Stack Operator from `DataScienceCluster` v3 (replaced by GA Open GenAI Stack (OGX)), **removes** Training Operator (Kubeflow Trainer), retires DSC v1 / deprecates v2, graduates **OpenShell to Tech Preview** (standalone Helm requiring GA Agent Sandbox 1.0, OIDC, PostgreSQL), notes `vLLM-Omni` is unsupported on FIPS clusters and RHCL `MissingDependency` fail-open caveat; **RHCL 1.5** delivers **GA MCP Gateway 1.0** (NeMo Guardrails tool-call inspection/blocking/masking, audit trail, OAuth 2.0 client credentials in 1.5.1), while OpenShift AI `spec.gateway` / AI Hub MCP Catalog remains Tech Preview and OCP console UI is Dev Preview; **RHADS-SSC 1.9** adds Conforma 0.7 centralized policies and in-toto SBOM attestations (replacing deprecated Cosign SBOM attachments), **does not support air-gapped environments or OpenShift FIPS mode**, and has an MSSV plugin RBAC incompatibility; HYOK protects stored data at rest (pair with hardware TEEs for data in memory).
4. **Gate 4 — Included vs. Add-On, Maturity & SKU Consistency (Skeptical Competitor Lens):**
   - Cross-check every prose mention against `_product.yaml` (`tier`, `sku.offerings`), `features/*.yaml` (`maturity`, `since`, `support`), and `releases.yaml` (`kind`, `status`, `deprecations`).
   - Flagship short codes are consistently `RHACS`, `RHACM`, `RHTPA`, `RHTAS` (zero bare `ACS`/`ACM`/`TPA`/`TAS` in prose, while `build-data.mjs` indexes stripped aliases for search). Use lowercase `runc` / `crun`.
   - Never omit preview/verify caveats or Dec 2026 GA graduations: **Agent Sandbox 1.0 (`ga` in OSC 1.14)**, **OpenShell (`tech-preview` in OpenShift AI 3.6 — standalone Helm requiring GA Agent Sandbox 1.0, OIDC, PostgreSQL)**, **RHCL 1.5 MCP Gateway 1.0 (`ga`; OpenShift AI `spec.gateway` / AI Hub MCP Catalog `tech-preview`; OCP console UI `dev-preview`)**, **NVIDIA NeMo Guardrails (`ga` since 3.4, MaaS bidirectional enforcement `ga` in 3.6; FMS Guardrails Orchestrator & Llama Stack Operator removed in 3.6)**, Confidential GPUs (`tech-preview` / `KATA-4784`), Quay 5.0 expiring `qro_` Robot tokens (`tech-preview`), Trusted Libraries (`tech-preview`), Lightspeed/RHACS (`tech-preview`), External Secrets Console Plug-in (`tech-preview` in OpenShift 4.22–5.0), CoCo/Trustee (`verify` target TEE matrix), and **RHADS-SSC 1.9 (no air-gap or OCP FIPS mode support)**.
   - Keep `sku.offerings` 100% consistent across sibling products (e.g., `rhda` / `tpa` / `rhads-ssc` / `trusted-libraries` and OPP bundle membership).
5. **Gate 5 — Logical Completeness, Track Topic Focus & Anti-Contamination (`Question → Capability → Feature → Product`):**
   - Every Q&A MUST have `why_they_ask`, `say_it_like_this`, `difficulty`, and `variants`; `answer` MUST directly answer `text` AND every paraphrase in `variants:` (no unaddressed comparisons like `BYOK vs HYOK`, `CEL vs OPA Gatekeeper`, or `Kata + OpenShell latency`). Every Pulse news `they_will_ask:` entry MUST be an `{ ask, answer }` pair (zero bare unanswered questions). Every track `discovery[].leads_to` MUST point to a question whose `answer` actually answers what `discovery.ask` opens up, and every `objections[].reply` MUST directly address `they_say`.
   - Every product/feature recommended in `answer` or `say_it_like_this` MUST be backed by a linked capability in `capabilities:`, and irrelevant or cross-domain capabilities MUST be removed so tracks NEVER contaminate each other with unrelated products or demos (e.g., zero `OADP`/`OpenShift Virt`/`Keycloak` on `ai-and-model-security`, zero `OADP`/`ESO` on `identity-and-access`, zero `OADP` DR demos on `multi-cluster-governance` or `software-supply-chain`, zero `Compliance Operator`/`SCC`/`NetworkPolicy` demos on `vulnerability-management`). Reference adjacent tracks by name instead of mixing their products.
   - Every track's `labs:` list MUST contain ONLY hands-on labs directly teaching that track's topic (and `TrackPage` renders `track.labs` exclusively — never transitive labs from neighboring capabilities).
   - Every track with `question_order:` MUST enumerate **100%** of its question slugs in intentional pedagogical order (never letting a secondary question float to #1); every `discovery[].leads_to` MUST target a semantically matched same-track question; every track `gaps:` MUST include applicable existing gaps.
   - Every capability MUST have product-neutral `concept:`, strict `core-platform → included-operator → add-on-product` `features:` order, matching `delivery_mode`, zero orphans, and applicable `gaps:` links.
6. **Gate 6 — Official Red Hat URLs, Live HTTP Reachability, Chapter Slugs & Release Metadata:**
   - Zero deprecated `/latest` segments on `docs.redhat.com` URLs (use trailing `/` for unversioned product hubs and explicit `/<version>/` for versioned release notes).
   - Verify external URLs return HTTP `2xx`/`3xx` live (zero `404` or `5xx` links; note Akamai bot-UA `403` on `docs.redhat.com` is expected for non-browser fetchers, while any `404`/`5xx` must be replaced with the canonical live URL).
   - Verify exact published `docs.redhat.com` book & chapter slugs (never upstream AsciiDoc git paths or raw section titles), exact `docs_ref:` topic matches against `imported/docs/`, realistic GA `since:` versions, single `current` release ordered newest-first, exact upstream projects (`Connectivity Link` → `Kuadrant`/`Istio`/`Envoy`, not `Envoy Gateway`), Red Hat ESO supported provider matrix (`HashiCorp Vault`, `AWS`, `Azure`, `Google`, `IBM Cloud`; CyberArk Conjur via partner operator/CSI), CISA KEV status & CWE root cause on CVEs, current statutory amendments (e.g., EU AI Act high-risk postponement under Reg. (EU) 2026/1744, NERC `CIP-012-2`), and accurate `links[].type` (`docs` vs. `blog`).
7. **Gate 7 — Compliance Controls, Rules & MITRE ATT&CK Accuracy:**
   - Every `mitigates:` technique ID MUST technically match the capability against `imported/mitre/attack-containers.yaml` (e.g., never map `T1612` Build Image on Host to CI-only scanners or `T1613` adversary Discovery to defender inventories).
   - Every Compliance Operator rule mapping in `imported/compliance-operator/rules.yaml` MUST match the exact target control (never map API-server TLS rules to kubelet CIS `4.2.12` or SCC rules to STIG `CNTR-OS-000110`), and enterprise-wide NIST/PCI/ISO/CIS/NERC controls MUST NOT compute as green `Automatic` or `relation: equal`.
   - Every organizational/HR/physical/external/policy control MUST set `resolution: process` + accurate, non-copy-pasted `resolution_note:` (verify exact sub-requirement numbers like PCI `11.5.1` IDS/IPS, `11.5.2` FIM, `11.6.1` payment-page script monitoring).
8. **Gate 8 — Live-Cluster Lab & Demo Dry-Run Verification:**
   - Mentally execute every command in `content/learn/labs.yaml` and `content/proof/**/*.yaml` sequentially on OpenShift 4.22/5.0:
     - Never reference an undefined pod/deployment/service/namespace without creating it earlier, documenting it in `environment.needs`, or wrapping it in `<placeholders>`.
     - Use `oc auth can-i get pods --subresource=log` (NEVER `pods/log`, which parses as pod name `log`); note `cluster-admin` / `impersonate` RBAC for `--as=` and cluster-scoped mutations + cleanup commands.
     - Never run `whoami` inside `ubi9` containers under default `restricted-v2` arbitrary UIDs (exits 1 — use `id` or `id; uname -a`). Never pass removed `--requests` / `--limits` flags to `oc run` (removed in Kubernetes 1.24 — use a declarative `oc apply -f - <<'EOF'` Pod manifest instead). When deploying custom resources (like KServe `InferenceService`) under RHACS Admission Controller or CRI-O `ClusterImagePolicy`, check namespace events for predictor ReplicaSet/Pod rejection rather than expecting synchronous `oc apply` failure on the CR itself.
     - Always pass `--type=secret` on `oc set volume ... --add --type=secret --secret-name=...`; never mutate the active namespace without first creating a dedicated disposable lab namespace (`oc new-project ...`); document opt-in operator prerequisites (`external-secrets` operand namespace, `ovn-udn1`, `BaselineAdminNetworkPolicy` opt-in, `cosign initialize` for private RHTAS TUF root, `cluster-admin` privileges) and clean up in the final step (never before a positive test!).
     - Use exact TrustyAI built-in regex IDs (`"us-social-security-number"`, not `"us-ssn"`), exact `ExternalSecret` Ready/SecretSynced condition wording, multi-master `oc adm node-logs` loops, concrete CLI/API output in `expect:`, and verify `bash -n` + no YAML `>-` folding merging separate commands.
9. **Gate 9 — Glossary & Flashcard Pedagogy:**
   - Never list an antonym (`point-in-time audit`) or a different product (`Trustee`) as a glossary `alias`; distinguish non-root vs. rootless containers; verify every compiled flashcard's `prompt` matches its `answer`, has zero self-referential talk tracks, zero nested double quotes, zero single-country regulation trivia cards, and zero compliance overclaims.
10. **Gate 10 — Compiled Output (`site/public/data/*.json`) & UI Rendering Integrity:**
    - Rebuild via `npm run build:data` AFTER `npm run test` (and keep `scripts/dev.mjs` invoking `build-data.mjs` as a fresh subprocess).
    - Verify `site/public/data/` stays `< 30 MB`, zero `owner` UI leaks, zero blueprint overlaps, focused regulation mappings (`<= 8` hubs per regulation), plain-English `product_summary` + feature details on blueprints and track features (never bare acronym pill clouds or nested accordion sub-tabs), zero raw Markdown (`**`, `*`, `` ` ``) in `search-index.json` snippets or plain-text UI surfaces, `<MarkdownText>` on every Markdown-capable UI field (`TrackPage`, `TopicPage`, `NewsPage`, `FlashcardsPage`, `PrepBuilderPage`, `PrepSheetPage`), and exact VEX version parsing (no truncated multi-part versions in `imported/vex/`).
    - Run the full verification suite below and confirm zero regressions before committing.

## Finish: Never Rely on Memory — Always Run Strict Invariants, Matrix, Test & Build

Run every check before finishing (and keep `docs/accuracy-checklist.md` synced via `npm run audit:checklist`):
```bash
npm run sync:forms
npm run validate
npm run test
npm run build:data
npm run audit:strict
npm run audit:checklist
npx tsc -p site && npx tsc -p site/tsconfig.node.json && npx vite build site
npm run build:offline
npm run page-check
```
Every new file starts as `status: draft`. Update `CHANGELOG.md`, `docs/yaml-reference.md`, and `docs/accuracy-checklist.md` whenever schemas, content, or UX change.
