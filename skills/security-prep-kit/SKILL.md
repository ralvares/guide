---
name: security-prep-kit
description: Evidence-grounded single unified skill for syncing official Red Hat & regulatory PDFs into .docs-cache/, binding verbatim upstream quotes in docs/evidence-map.yaml, authoring/expanding the Security Prep Kit knowledge graph with single-owner technical truth, and converging to 0 objective defects across all 6 content layers.
---

# Security Prep Kit — Data-First Clean-Room Author & Verification Skill

One self-enforcing skill governs every addition, edit, harvest, and audit in this repository. Its core principle is **Data-First Truth (not Green-Checkmark Theater)**: **never rely on memory, never scrape HTML, never auto-scrape fake quotes, never keep an unverified claim, and never blur verified official sources with external references or unrehearsed cluster demos.**

---

## The 6-Stage Data-First Clean-Room Workflow (Mandatory for Every Change)

### Stage 1 — Sync Official Upstream PDFs ONCE (`.docs-cache/`)
- Official Red Hat product guides, release notes, and public regulatory PDFs are declared in `docs/upstream-sources.yaml` (covering all 34 portfolio products + open compliance PDFs; drop local authorized/WAF-gated PDFs into `sources/pdfs/*.pdf` for automatic ingestion into `.docs-cache/local/`) and locked by SHA-256 in `docs/upstream-sources.lock.yaml`.
- Pull once locally (gitignored `.docs-cache/` — never commits copyrighted binaries/full texts to git and never re-downloads cached files):
  ```bash
  npm run docs:sync                       # Fetch & convert ONLY missing guides (idempotent)
  npm run docs:sync -- --product rhacs    # Sync one product
  npm run docs:sync -- --force            # Refresh when new upstream releases ship
  npm run docs:check                      # Zero-network verification against lockfile
  npm run import:docs -- --discover       # Check latest upstream GitHub doc branches
  ```
- **Clean-Room Blind Extraction Rule (Anti-Confirmation-Bias)**:
  - Before writing OR auditing ANY product, feature, release, or compliance YAML, extract an atomic fact sheet **strictly from `.docs-cache/` FIRST (without reading our existing YAML)** — capturing exact version, GA/Tech Preview/Dev Preview maturity, default vs. opt-in, architecture/platform constraints, known limitations, and removals/deprecations with **exact PDF page + verbatim body-prose quote**.
  - Then diff our YAML sentence-by-sentence against that clean-room fact sheet under the **Rule of Deletion**: any technical or regulatory claim that cannot be traced to an official cached source MUST be **deleted** (or explicitly quarantined as Tier 2 / `maturity: verify`) — never kept on trust or memory.

### Stage 2 — Write Technical Truth ONCE (Single-Owner Architecture)
1. **Check existing nodes first**: run `npm run find -- "<keywords>"` before creating anything. Extend existing nodes or add `variants:` rather than duplicating.
2. **Follow the upward-only linking ladder** (authority: `docs/yaml-reference.md` and `schemas/`):
   ```
   Pulse (news, cves) → Library (topics, terms, resources) → Use Cases (tracks, questions)
   → Proof (demos, manual-rules) → Capabilities (4-layer solution, outcomes, hubs, gaps)
   → Compliance (hubs, frameworks, controls, regulations) → Learn (labs)
   → Portfolio (products, releases.yaml, features) → People (segments, audiences) → Vocabularies
   ```
3. **Strict Fact-Ownership Boundary (Eliminates Drift)**:
   - **Canonical owners ONLY (`content/portfolio/<product>/`)**: store Red Hat product version numbers, GA/Tech Preview/Dev Preview maturity, `since:`, hardware/architecture/WORM/provider matrices, CRDs/flags, defaults vs. opt-in, and deprecations/removals ONCE here (`content/compliance/` owns framework/regulation metadata and control mappings only, never duplicated Red Hat product version or preview specs).
   - **Upper layers (`capabilities/`, `use-cases/`, `compliance/`, `proof/`, `learn/labs.yaml`, `pulse/`, `library/`)**: explain **Why / Pain / Risk → Plain-English Architecture → Decision Trade-offs** and link the canonical capability/feature so the UI renders `feature.support`, `releases.yaml`, and verified upstream quotes automatically. Do NOT hand-copy fragile version/hardware/WORM matrices across durable narrative prose.
4. **4-Layer Use-Case-First Solution Model** (always evaluate in order before recommending a SKU):
   - **Layer 1 · People & Process** → **Layer 2 · Architecture & Segmentation** → **Layer 3 · Built-in OpenShift & Included Operators (no extra SKU)** → **Layer 4 · Optional Add-on Products & Honest Partner Boundaries**.
5. **Fluid Learning App Pedagogy (Why/Pain/Risk First, Technology Last, Zero Click Wars)**:
   - Always open with customer pain & risk (zero product jargon), then plain-English audience-driven guidance (`say_it_like_this`, `audiences`), then introduce each product by **full name + 1-sentence plain-English role (`product_summary`) + specific feature**.
   - Never mix unrelated products across tracks (cross-reference adjacent tracks by name instead of wiring cross-domain capabilities/demos/labs); keep every regulation focused on its **5–8 defining primary hubs**; never dump acronym pill clouds or nested accordion sub-tabs.
   - Never display `owner` in UI, never leak customer/deal/pricing/unannounced roadmap data, and ask clarifying questions before writing YAML from non-Red Hat sources.

### Stage 3 — Bind Claim-Level Verbatim Evidence (`docs/evidence-map.yaml`, Schema v2)
- Every portfolio feature, every release, and every Tier-1 compliance source MUST bind its **atomic factual claims** in `docs/evidence-map.yaml` using `{ claim, doc, page, quote }`:
  - `claim`: concise atomic statement (`>= 15` chars) of the exact fact proved.
  - `doc`: relative path under `.docs-cache/`.
  - `page`: exact integer PDF page number matching `<!-- page N -->` (required for PDF docs; verified against the exact page window!).
  - `quote`: clean, whole-sentence/clause verbatim body prose (`>= 35` chars) — **NEVER auto-scraped with heuristics**, **NEVER a TOC line**, **NEVER raw HTML (`<div>`)**, **NEVER a `<!-- page` marker or Markdown title**, and **NEVER a mid-word slice**.
- Run **`npm run docs:verify-evidence`** — it deterministically checks 100% coverage, claim presence, quote quality, exact verbatim text in `.docs-cache/`, AND exact PDF page alignment.
- `scripts/build-data.mjs` compiles these verified claims and an honest **3-Tier Trust Model** directly into the UI (`EvidenceProvenancePanel` + `DemoViewer`):
  - **Tier 1 (`tier1_source_verified`)**: Backed by claim-level verbatim quotes from `.docs-cache/` (surfaced directly in the UI for 3-second human spot-checking).
  - **Tier 2 (`tier2_external_reference`)**: Official text not cached locally (the 7 gated/portal-only compliance standards: `cis-controls-v8`, `cis-ocp`, `iso-27001-2022`, `pci-dss-4`, `ae/uae-ia`, `qa/nia-policy`, and `sa/sama-csf`). **NEVER promote Tier-2 compliance files to `status: reviewed` until the official PDF is in `.docs-cache/`.**
  - **Tier 3 (`unrehearsed`)**: Live-cluster demos/walkthroughs without a real `rehearsed:` date on a live OpenShift 5.0 cluster — visibly badged as syntax-checked only (`npm run labs:rehearse`), **NEVER promoted or given fake `rehearsed:` dates**.

### Stage 4 — Full 6-Layer Blast-Radius Sweep & Permanent Guard Codification
- **Structural Single-Owner Truth (Pillar 8 — Mechanically Enforced by `audit:strict`)**:
  - Red Hat product version pins (`OpenShift 5.0`, `RHACS 5.0`, `OpenShift AI 3.6`, `RHADS-SSC 1.9`, etc.), hand-typed `Technology Preview` / `Tech Preview` / `Developer Preview` prose labels, and internal CR/FeatureGate/bug-ID tokens (`TechPreviewNoUpgrade`, `OVNObservability`, `MissingDependency`, `OCPBUGS-`, `CONNLINK-`, etc.) belong **EXCLUSIVELY in `content/portfolio/<product>/`** (plus dated `content/pulse/` briefings and explicit `intent: whats-new` Q&As).
  - Both `<ProductBreakdown>` (on every Q&A and Track page) and `<FeaturesTable>` (on every Capability and Product page) render `since`, `<MaturityLabel>`, and `Verified scope & limits:` (`f.support`) **LIVE** from `content/portfolio/<product>/features/*.yaml`.
  - Durable narrative files (`content/capabilities/**`, `content/use-cases/**/_track.yaml`, non-`whats-new` Q&As, `content/gaps/*.yaml`, `content/compliance/hubs/*.yaml`, `content/compliance/regulations/**`, `content/compliance/frameworks/*/controls.yaml`, `content/library/glossary/**`, durable `content/library/topics/**` excluding release-upgrade topics like `openshift-5-security-upgrade.yaml`, and unversioned `content/library/resources/**`) MUST stay conceptual, durable, and free of duplicated product version pins / preview tags / CR flags (enforced by `findNarrativeSpecDuplications()` in `scripts/lib/audit-guards.mjs`).
- Whenever ANY product, feature, version, or regulatory fact changes:
  1. **Sweep ALL 6 layers** (`content/portfolio/`, `content/capabilities/`, `content/use-cases/`, `content/proof/` + `content/learn/`, `content/pulse/` + `content/library/`, `content/compliance/`) plus `skills/` and `docs/` in the same change so zero stale copies survive.
  2. **Codify the defect class permanently** in `scripts/lib/audit-guards.mjs`, add a negative unit-test sample in `scripts/test.mjs`, and update the Verified Ground-Truth Quick-Reference below.

### Stage 5 — Deterministic Verification Suite (Never Rely on Memory)
Run every command cleanly with 0 errors and 0 violations before finishing:
```bash
npm run docs:check
npm run docs:verify-evidence
npm run labs:rehearse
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

### Stage 6 — 4-Lens Orthogonal Blind Ratchet Loop, Rendered Salesperson Audit & Honest `draft` → `reviewed` Promotion
- Run a **4-Lens Orthogonal Blind Ratchet Loop** (ignoring placeholder live-cluster lab walkthrough execution until a live cluster is available): launch 4 fresh read-only blind auditors in parallel with zero memory of prior rounds, each attacking a distinct failure mode:
  1. **`dont_say_this` & `support:` Contradiction Hunter** — cross-check EVERY `dont_say_this` in `content/compliance/**` and EVERY `support:` limit in `content/portfolio/*/features/*.yaml` against every track, Q&A, capability, gap, topic, resource, pulse news, and compiled `flashcards.json`.
  2. **Provider / Backend / Technical-List-to-PDF Diff** — extract every concrete technical list (supported cloud providers, secret backends, ciphers, architectures, timeouts, profiles, suffixes) from narrative YAMLs and verify every single item verbatim against `.docs-cache/`.
  3. **Compiled Webapp & Pointer Integrity Hunter** — audit compiled `site/public/data/*.json` ONLY (what the seller sees) to confirm every Portfolio maturity/scope pointer resolves to an explicit `support:`/`maturity` note on the linked feature, every Q&A's features match its answer, every Product page's linked Q&As belong to that product, and every flashcard/search hit is accurate (with zero banned spatial pointers like `"below"`/`"above"`).
  4. **Live Web Freshness Hunter** — verify external regulatory dates/amendments, CVEs, and external URLs against live web sources so post-PDF statutory amendments (e.g., EU Digital Omnibus 2026/1744, revised German BSIG, DORA RTS 2025/301, NERC CIP enforceable dates) never go stale.
- **Ratchet Rule**: For every defect found, fix across all 6 layers, sweep the repo for the same pattern, codify a permanent deterministic check in `scripts/lib/audit-guards.mjs` or `scripts/audit-strict.mjs` (+ unit test in `scripts/test.mjs`), rebuild, and repeat the full loop until **2 consecutive independent blind rounds return strictly `0 OBJECTIVE DEFECTS FOUND`**.
- **Mandatory Rendered Webapp Salesperson Checks (Never Audit YAML in Isolation)**:
  1. **Built-in OpenShift First in Search & Capabilities**: Core OpenShift platform capabilities (RBAC, NetworkPolicy/ANP/BANP, SCC/PSA, API Audit Logs, etcd encryption/backup, FIPS, TLS profiles, OAuth/OIDC, Bound SA tokens, ClusterImagePolicy, ValidatingAdmissionPolicy) MUST exist as canonical `content/portfolio/ocp/features/*.yaml` nodes, rank in Top-5 Search results ahead of or alongside optional add-ons, and appear FIRST on every shared capability (never make an add-on product look required for built-in platform functions like `privilege-review`).
  2. **Zero Cross-Track / Graph-Join Bleed on Q&A & Product Pages**: Every product/feature rendered under a Q&A card (`q.features`) MUST match what the Q&A actually discusses; individual Q&A `q.labs` MUST come strictly from that Q&A's own capabilities/demos (never flooded with unrelated track-wide labs); every Product page's `questions[]` MUST belong genuinely to that product's use case.
  3. **Strict Built-in vs. Add-on Tier Integrity on Compliance Blueprints & Flashcards**: `buildHubBlueprint()` MUST keep every capability backed by `core-platform` or `included-operator` in `platform_capabilities` (ZERO built-in OpenShift / included operators misclassified under `addon_capabilities` on Regulation, Framework, or Capability pages), `flashcards.json` scenario cards MUST list `Included with OpenShift:` before `Optional add-ons:`, and `comp:fw:*` flashcards MUST surface framework `scannable_note` caveats.
  4. **Plain-Text Hygiene on Compiled Evidence**: `build-data.mjs` MUST strip inline Markdown (`**bold**`, `` `code` ``) when projecting `.docs-cache/` quotes into UI JSON, and Docs 2.0 `5.0` products MUST never use legacy `/5.0/html/` URLs (enforced mechanically by `audit:strict`).
- **Strict Promotion Gate (`draft` → `reviewed`)**:
  - **Tier-1 verified files ONLY** (all 34 portfolio products/features/releases, 13 Tier-1 cached compliance entities `nist-800-53-r5`, `nerc-cip`, `disa-stig-ocp`, `de/bsi-grundschutz`, `eu/dora`, `eu/nis2`, `eu/cra`, `eu/eu-ai-act`, `eu/eu-cloud-sovereignty`, `eu/gdpr`, `us/hipaa`, `gb/ncsc-caf`, `sa/nca-ecc`, and narrative files audited clean against `.docs-cache/`) may be promoted to `status: reviewed` (with today's `reviewed:` date).
  - **Tier-2 files** (the 7 remaining gated/portal compliance standards: `cis-controls-v8`, `cis-ocp`, `iso-27001-2022`, `pci-dss-4`, `ae/uae-ia`, `qa/nia-policy`, `sa/sama-csf`) **MUST remain `status: draft`** until their official PDFs are dropped in `sources/pdfs/` and claim-bound.
  - **Tier-3 live-cluster walkthroughs (`content/proof/*/*.yaml`)** **MUST remain `status: draft`** (with `rehearsed:` unset) until actually executed on a live OpenShift 5.0 cluster.

---

## Content Workflows (Concrete Authoring Standards)

### 1. Portfolio Products, Features & Verbose `releases.yaml`
- Scope: strictly OpenShift-based Red Hat security & AI portfolio (34 products; do NOT add standalone RHEL or Ansible entries).
- Every `releases.yaml` must include plain-English `headline`, `summary`, per-feature `what_changed` + `why_it_matters` + official `source`, and concrete `deprecations` (`item`, `impact`, `replacement`) — never raw link stubs. Quote versions (`"5.0"`), dates (`'2026-12-18'`), and control keys (`"6.3"`).

### 2. Tracks, Q&As, Capabilities & Proof
- **Tracks (`_track.yaml`)**: vendor-neutral `primer` with analogy, 3-part `story`, 4–5 `discovery` questions (`leads_to` same-track Q&A), 4–5 realistic `objections`, `segment_notes`, `gaps`, and topic-only `labs:`; `question_order:` lists 100% of track questions.
- **Q&As (`questions/*.yaml`)**: distinct `intent`, realistic `variants:`, plain-English `why_they_ask`, `say_it_like_this`, `answer` (answering both `text` and all `variants:`, separating built-in OpenShift from optional add-ons), `difficulty`, and `capabilities:` backing every recommended product.
- **Capabilities (`capabilities/<domain>/*.yaml`)**: vendor-neutral `concept:`, strict `core-platform → included-operator → add-on-product` `features:` order, matching `delivery_mode`, domain-specific `solution_layers`, `outcomes`, `hubs[]` with `"Covered: ... Still needed: ..."` `coverage_note:` and `coverage: partial`, and `gaps:`.
- **Labs (`content/learn/labs.yaml`) & Walkthroughs (`content/proof/*/*.yaml`)**: self-contained 3–4 step procedures with official `docs.redhat.com` URLs (zero external `.adoc` links), valid OpenShift 5.0 CLI syntax (`lintShellCli()` clean: split cluster-scoped CRDs from `-A`, `--role=control-plane`, `pods --subresource=log`, `id` not `whoami`, no `oc run --limits`, `--type=secret`, `-servername` on `openssl s_client`, `bash -n` clean).

### 3. Compliance Frameworks, Controls & Regulations (Hostile Auditor Mindset)
- Challenge every framework, regulation, hub, and control as a hostile external auditor (PCI QSA, NERC CIP auditor, ISO Lead Auditor, FedRAMP 3PAO, DORA/NIS2/CRA/AI Act/NCA/SAMA examiner).
- Every framework & regulation MUST include plain-ASCII `auditor_guidance:` (`scope_and_isolation`, `what_auditors_ask`, `dont_say_this`, `evidence_artifacts`), explicit hard-isolation boundaries (e.g., Kubernetes `NetworkPolicy` is never a NERC CIP-005 ESP firewall and does not shrink shared-cluster PCI CDE scope), and never claim a product alone "achieves compliance" or "certifies".
- **3-Tier Resolution Policy** (enforced by `audit:strict`): `automatic` (platform benchmark CO checks `manual: false`), `via-product` + `resolution_note:` (shared technical controls), `process` + `resolution_note:` (organizational/HR/physical/legal/external controls; all regulations set `resolution: process`, `kind:`, `summary:`, `enforcement_note:`). Zero controls with mapped Compliance Operator rules may be `resolution: process`.

### 4. Pulse News, Live CSAF 2.0 VEX, Glossary & Flashcards
- **CVEs**: pull live official Red Hat CSAF 2.0 VEX (`https://security.access.redhat.com/data/csaf/v2/vex/<yyyy>/<cve-lowercase>.json`) via `npm run import:vex -- <CVE-ID>` and verify `found: true` with populated verdicts (never scrape empty CVE SPA HTML). Set `known_exploited: true` ONLY for CISA KEV CVEs.
- **Pulse News**: link `answer_with` to existing tracks/questions/capabilities; every `they_will_ask:` entry MUST be an `{ ask, answer }` pair in plain text (zero raw Markdown).
- **Glossary (`content/library/glossary/`)**: require `category:` (`fundamentals | platform | architecture | compliance`) and everyday `analogy:`; never put antonyms or different products in `aliases:`.

---

## Verified Ground-Truth Quick-Reference (Gate 3 — Synced with `.docs-cache/`)

Always double-check against `.docs-cache/` when editing; these verified upstream boundaries are enforced by `scripts/lib/audit-guards.mjs` and `docs/evidence-map.yaml`:

- **OpenShift 5.0 / 4.22 / 4.21 / 4.20**:
  - **Hybrid PQC TLS 1.3 (`X25519MLKEM768`)**: enabled by default in **OpenShift 5.0** across Go-based platform TLS servers using predefined `Old`/`Intermediate`/`Modern` profiles (never claim OpenShift 4.22 default PQC; `Custom` profiles start with empty key exchange groups unless `spec.tlsSecurityProfile.custom.groups` is set; components in FIPS mode ignore `X25519MLKEM768`).
  - **External Secrets Management Console Plug-in**: always use the full official name `"External Secrets Management Console Plug-in"` (Technology Preview v0.1.0 in **OpenShift 5.0**, managing `cert-manager Operator`, `External Secrets Operator`, and `Secrets Store CSI Driver Operator` custom resources).
  - **FIPS mode**: install-time only, `x86_64`, `ppc64le`, and `s390x` only (**not `aarch64`/ARM64**); RHEL crypto libraries submitted to NIST for FIPS 140-2/140-3 validation; does not validate third-party static binaries in containers; `fips-mode-setup` was removed in RHEL 10 / RHCOS 10.2 (OpenShift 5.0 default) — verify via `update-crypto-policies --show` and `/proc/sys/crypto/fips_enabled`.
  - **`ClusterImagePolicy`**: GA since `4.20` (opt-in for app registries); default `openshift` `ClusterImagePolicy` active by default since `4.21` (existing user-created `openshift` policy sets `Upgradeable=False`; disconnected mirroring requires `oc-mirror` v2 to avoid `OCPBUGS-70297` — never cite fabricated `AdminAckRequired`).
  - **`OCI Image Volume Source`**: shipped in **OpenShift 4.22** (`image` SCC volume type added via `OCPBUGS-65807`), not 4.20.
  - **OLM v1 `ClusterExtension`**: GA prior to 5.0 (Sigstore validation GA in 4.22); in **5.0**, runs under the Operator Controller service account (`cluster-admin`) and deprecates `.spec.serviceAccount` (govern with RBAC + `ValidatingAdmissionPolicy`).
  - **Deprecations**: `runC` and `oc adm release mirror` deprecated in **4.22**; `runC` blocks RHCOS 10.2 node updates in **5.0** until switched to `crun`; RHCOS 9.x deprecated in 5.0 (removed in 5.3); SQLite catalogs (since 4.11) and `DeploymentConfig` (since 4.14) do not block 5.0 upgrades.
  - **Opt-in / Multi-CR**: etcd encryption (opt-in), OVN-Kubernetes IPsec (opt-in, inter-node only), Service Mesh `STRICT` mTLS (opt-in), PSA `enforce=restricted` (opt-in per namespace), TLS profiles (3 separate CRs: `APIServer`, `IngressController`, `KubeletConfig`), OpenShift OAuth (OIDC/LDAP native; SAML 2.0 via broker/Keycloak), `EgressFirewall` (L3/L4 CIDR & DNS only).
- **Included OpenShift Operators**:
  - **NetObserv**: `FlowCollector` exporters are Kafka/IPFIX/OpenTelemetry (Prometheus scrapes metrics); `PacketDrop` & `IPsec` are GA opt-in; **`NetworkEvents` (OVN Observability policy allow/deny tracking) is Technology Preview only** (`OVNObservability` via `TechPreviewNoUpgrade` — blocks upgrades, no production SLA).
  - **Secrets Store CSI**: mounts secrets as `"CSI inline ephemeral volumes"` (which do not persist after pod termination — never claim `tmpfs`/pod memory/temporary in-memory volumes) and rotates them automatically every 2 minutes by default via `ClusterCSIDriver` (never cite upstream Helm `enableSecretRotation`); keep `secretObjects` disabled to stay out of etcd.
  - **OADP**: 1.4+ WORM Object Lock supports versioned AWS S3 only (generic S3-compatible, Azure, GCS immutability unsupported); 1.6 removes Restic for new backups (Kopia mandatory).
  - **OpenShift Logging 6.7**: requires OCP 4.22+; `observability.openshift.io/v1` `ClusterLogForwarder` Vector-only with collector RBAC; Loki BoltDB v11/v12 removed (TSDB v13 required); Loki Operator rotates certificates when **35 days of validity remain** (ahead of `<30`-day expiry alerts, `RFE-8485`, not on a 35-day rotation interval); collector/Loki NetworkPolicies are not restricted unless `ruleSet: RestrictIngressEgress` is set.
  - **OpenShift Pipelines 1.24**: Operator is opt-in; once installed, **Tekton Chains installs & observes TaskRuns by default** (actual signing/transparency/Fulcio/OCI 1.1 Referrers bundle are opt-in in `TektonConfig`).
  - **OpenShift GitOps 1.23**: cluster-scoped reconstruction requires cluster-scoped Argo CD (`openshift-gitops` or `ARGOCD_CLUSTER_CONFIG_NAMESPACES`); built-in Keycloak removed since 1.18.
  - **OpenShift Sandboxed Containers 1.14 & Trustee 1.3**: GA Agent Sandbox 1.0 is a separate opt-in Operator (`agentSandbox=true`; **no PVs on `kata-remote`**); Hosted Control Planes uses DaemonSet mode; **mixed-node clusters require `x86_64` MachineConfig mode and are NOT supported on Hosted Control Planes**; `kata-cc` runs on bare-metal nodes only; **Confidential GPU (`KATA-4784`) is Tech Preview on NVIDIA H100 GPUs only** (+ NRAS license & outbound HTTPS); **Trustee production MUST use `TrusteeConfig` `Restricted` + HTTPS + `attestationTokenVerificationSpec`** (never `Permissive`).
  - **OpenShift Virtualization 5.0 / Compliance Operator / FIO / SPO / ZTWIM / Service Mesh**: OpenShift Virtualization 5.0 runs VM workloads non-root by default under Kubernetes restricted PSS (`kubevirt-controller` SCC forbids privileged containers, allows only `SYS_NICE` & `NET_BIND_SERVICE`), renews TLS automatically (KubeVirt daily, CDI 15 days, MAC pool yearly), adds GA KubeVirt Redfish (bcrypt auth), IBM Z Secure Execution & CCRV, ROSA AWS IRSA token injection, primary `UserDefinedNetwork` isolation, and Tech Preview `roleAggregationStrategy: Manual`; `CUDN` `Localnet` is `role: Secondary` only; FIO AIDE scans default 15 min (`gracePeriod: 900s`); CO `ocp4-cis` tracks CIS OCP v2.0.0; Service Mesh ambient L7 `AuthorizationPolicy` needs waypoint proxy, ZTWIM SPIRE GA integration is sidecar-only.
- **Add-On Products**:
  - **RHACS 5.0 / 4.11**: removes StackRox Scanner (settings do not migrate; node scanning needs Scanner V4) & GCR; **±3 major-version Sensor-to-Central compatibility limit**; File Activity Monitoring GA; Init Container build/deploy policy evaluation enabled by default; Lightspeed risk enrichment (TP) requires Lightspeed on **same cluster as Central** (self-managed only, not RHACS Cloud Service — do not overgeneralize this restriction onto the TP RHACS MCP server); SPDX 2.3 SBOM scanning TP; runtime enforcement is `Kill Pod` only (`Scale to Zero` is deploy-stage; `exec`/`attach`/`port-forward` via Admission Controller webhook); legacy Compliance V1, PDF export, HIPAA, and NIST SP 800-190 benchmarks removed in 4.11 (never claim HIPAA support in Compliance 2.0; CSV reports via view-based filter scoping + Node CVEs in 5.0); RHACS 5.0 does **NOT** claim to resolve the RHACS 4.11 Hardened Images VEX suspension.
  - **RHACM 5.0 / 2.17**: Search MCP Server shipped in `2.17`; `5.0` adds GA Perses, Kyverno CEL policy types, `ManagedClusterImageRegistry`, and deprecates/disables Maestro; Subscriptions deprecated since `2.13`; Gatekeeper Operator supported on standard-support OCP only.
  - **Red Hat Quay 5.0 / 3.16**: `5.0` ships Clair 4.9, `managed: true`-only non-configurable default NetworkPolicy, CCO Manual-mode AWS STS (`ConflictingCredentials` if static keys present), default-disabled TP `qro_` robot tokens (`FEATURE_ROBOT_API_TOKENS`) & `POST /sts/token`, managed-Redis-only `DATA_MODEL_CACHE_CONFIG` 3.18→5.0 blocker; `3.16` shipped `2025-12` with GA/default v2 React UI & OIDC PKCE.
  - **OpenShift AI 3.6 / 3.5**: **OGX (formerly Llama Stack) reached GA in 3.5**; `3.6` removes FMS Guardrails Orchestrator, `NemoGuardrails.spec.MCPGatewayConfig`, `kserve.wva`, `kserve.modelsAsService`, and Llama Stack Operator from DSC v3 (`trainingoperator` kept in DSC v2); Confidential model serving is **`since: '3.6'`** Tech Preview (**NVIDIA H100 GPUs only**); OpenShell is standalone Helm TP; ML-KEM PQC is best-effort; KServe audit logging is opt-in; MaaS guardrails are fail-closed, reject `stream: true` w/ output guardrails, break `ExternalModel` if `AIGuardrail` is attached in the same tenant, enforce `TokenRateLimitPolicy` on `/v1/chat/completions` only, and `Kuadrant` CR `MissingDependency` fail-open bug requires restarting RHCL operator pod.
  - **RHCL 1.5 / 1.5.1**: GA MCP Gateway (no `"1.0"` version label; supports `2025-11-25` stateful & `2026-07-28` stateless; `1.5.1` `RHSA-2026:109592` adds OAuth 2.0 client credentials & NeMo tracing/metrics); GA `GRPCRoute` attachment excludes `TokenRateLimitPolicy`.
  - **RHTAS 1.5 / RHTPA 3.2 / RHDA / RHADS-SSC 1.9 / Trusted Libraries 1.0 / Hardened Images / Lightwell**: RHTAS 1.5 removes password-protected signer keys & Rekor Search UI, adds GA Fulcio external KMS, opt-in Cosign v3 bundles (`signatureFormat: "bundle"`) initialized via Cosign v3 TUF `signing_config` (`cosign initialize --mirror ... --root .../1.root.json --root-checksum ...`) + `COSIGN_OIDC_CLIENT_ID` (never legacy v2 `COSIGN_FULCIO_URL`/`COSIGN_REKOR_URL`), TP `model-transparency-go` (OMS v1.0 CLI AI/ML model signing/verification), TP PKCS#11 HSM; RHTPA 3.2 PQC scans CycloneDX 1.6/1.7 CBOMs (1.7 upload API-only, not Exploit Intelligence UI), Exploit Intelligence Operator OIDC, OCP 5.0 CCO/TLS 1.3 (`pqc.enabled: true` hybrid PQC); **RHDA** provides official VS Code & IntelliJ IDEA extensions backed by RHTPA/Exhort supporting Dockerfiles (`syft`), Maven, Gradle (Groovy/Kotlin DSL), NPM, PNPM, Yarn (Berry/Classic), Python PIP, and Go mod with `exhortignore` (Red Hat online service accesses manifest files only); RHADS-SSC 1.9 (not Konflux/hermetic; Tekton = SLSA Build L3, external CI = SLSA Build L2) does not support air-gapped, FIPS, IBM Power, IBM Z, or ARM64 and TSSC installer is PoC-sized with manual per-product upgrades; **Trusted Libraries 1.0 is GA (July 2026)** for Python 3.12.x `manylinux` wheels at `https://packages.redhat.com/trusted-libraries/python/`; Hardened Images `:latest` not for prod (pin SHA-256), not all images have `-fips`; Lightwell has 3 repos (Validated, Remediated, Predisclosure excluding R1 Institutions), JS/npm Validated (TP), Lightwell Lens coverage evaluator, Renovate schedule-based presets.
  - **RHDH 2.1 / Keycloak 26.6 / RHCS 11.0 / Lightspeed 2.0**: RHDH 2.1 RBAC disabled by default, dynamic auth plugins, PG 14 removed; Keycloak 26.6 PG 13 EOL, `view-system` removed, single-namespace Operator scope, manual OLM recommended; **RHCS 11.0 is GA for both ML-DSA (FIPS 204) and ML-KEM (FIPS 203)** (RHEL 10.2+, RHDS 11.9+, `pkiconsole` removed, Entrust nShield 5c PQC fw 13.8+ FIPS pending); Lightspeed 2.0 `introspectionEnabled` defaults to `true` (`queryFilters` does not redact MCP responses) and collects transcripts/feedback by default unless opted out.
- **Compliance & Plain-Text Hygiene (Gates 1 & 2)**:
  - Zero curly quotes, zero raw Markdown in plain-text UI fields, zero `owner` leaks, `site/public/data/` `< 30 MB`; EU SEAL v1.2.1 has 8 objectives (`SOV-3 Data & AI`, `SOV-4` EU-based operators/support — never `"operator citizenship"`, `SOV-5` 20% highest weight) + twofold per-objective SEAL gate & Sovereignty Score; NIST SP 800-53r5 `AC-2(5)` is user behavior logout (`AC-11`/`AC-12` for auto timeout), `IA-5(1)` has no rotation/reuse rules, and shipped Compliance Operator `ocp4-moderate`/`ocp4-high`/`rhcos4-moderate`/`rhcos4-high` profiles track **NIST SP 800-53 Revision 4** (requiring a Rev 4-to-Rev 5 crosswalk + supplemental evidence for Rev 5 assessments); DORA physically/logically segregated backup restoration is **Art. 12(3)** (not Art. 12(5), which covers CSD secondary sites); NERC CIP-008-6 1-hour / next-calendar-day initial reporting timelines are **R4.2** to E-ISAC and NCCIC/CISA (not R4.1, which defines minimum attributes); BSI IT-Grundschutz Edition 2023 has 111 modules and mandates coupling `APP.4.4 Kubernetes` with `SYS.1.6 Containerisierung`.
