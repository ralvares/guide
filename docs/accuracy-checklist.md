# Red Hat Security Field Guide — Master Accuracy Spec & Tracked Checklist

> **Zero-Memory-Reliance Tracking Spec:** Auto-generated from live compiled repo state by `npm run audit:checklist` (`scripts/audit-matrix.mjs --write-checklist`) and enforced deterministically by `npm run audit:strict` (`scripts/audit-strict.mjs`). Never check off an item from memory — re-run `npm run audit:strict && npm run audit:checklist` after every change.

- **Last synced:** `2026-12-20T05:25:31.184Z` (`schema_version: 1.0`)
- **Total compiled nodes:** 14 tracks · 143 Q&As · 34 OpenShift-ecosystem products · 91 capabilities · 7 frameworks (544 controls) · 13 regulations · 41 hands-on labs · 32 walkthroughs · 11 Pulse briefings · 4 CVEs · 399 flashcards · 69 glossary terms

---

## 1. Mandatory Automated Gates (Run Before Every Release)

Run the full deterministic verification suite after every change (this script inspects compiled `site/public/data/` outputs rather than executing these commands itself):

- `npm run docs:check` — All official upstream PDFs/docs cached locally and verified against `docs/upstream-sources.lock.yaml`
- `npm run docs:verify-evidence` — 100% claim-level verbatim + PDF page alignment verified against `.docs-cache/` (`docs/evidence-map.yaml`)
- `npm run labs:rehearse` — All lab & walkthrough shell steps pass `bash -n` and OpenShift 5.0 CLI lint
- `npm run sync:forms` — Issue template segments & tracks synced
- `npm run validate` — Strict YAML 1.2 + JSON Schema + graph links + imported SHA-256 checksums (`0 errors`)
- `npm run test` — Built JSON schemas + 6 golden snapshots + 50 swap fixtures + code token scan
- `npm run build:data` — Compiled `site/public/data/` fresh and `< 30 MB`
- `npm run audit:strict` — All 8 Pillars deterministic invariants (typography, plain-text Markdown, compliance balance, CO rules vs resolution, `they_will_ask` `{ask, answer}`, track anti-contamination, 100% capability proof coverage, raw `bash -n` + banned OCP flags, zero orphan products/labs/topics, golden MiniSearch ranking, and Pillar 8 single-owner anti-duplication)
- `npx tsc -p site && npx tsc -p site/tsconfig.node.json && npx vite build site && npm run build:offline` — Clean TypeScript, PWA bundle, and portable `file://` offline zip
- `npm run page-check` — Playwright 42-route verification + WCAG 2.1 AA + 375px mobile + `file://` offline + swap test

---

## 2. Uniform 3-Tier Compliance Resolution Policy

- **`automatic`**: Platform/node-scoped benchmark checks (`cis-ocp`, `disa-stig-ocp`) where Compliance Operator verifies the control end-to-end (`manual: false`).
- **`via-product` + mandatory Auditor Scope Note**: Shared-responsibility technical controls where OpenShift, Compliance Operator profiles (`ocp4-nerc-cip`, `ocp4-pci-dss-4-0`, `ocp4-moderate`, etc.), or add-ons actively scan/enforce the cluster slice while customer infrastructure/process owns the rest. **Invariant:** zero controls with mapped Compliance Operator rules may ever be labeled `process`.
- **`process` + mandatory Auditor Scope Note**: Purely organizational, HR, physical, legal, WAN, recovery-plan, procurement, or external-only controls.

### Frameworks (7 / 7)

| Status | Framework | Version | Controls | Automatic | Via product | Process | CO Rules | Profiles | Auditor Lens |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [x] | `cis-controls-v8` — CIS Critical Security Controls v8.1 | 8.1 | 153 | 0 | 15 | 138 | 0 | 0 | Yes |
| [x] | `cis-ocp` — CIS Red Hat OpenShift Container Platform Benchmark | 1.8 | 115 | 4 | 110 | 1 | 12 | 4 | Yes |
| [x] | `disa-stig-ocp` — DISA STIG for Red Hat OpenShift | V2R6 | 21 | 1 | 16 | 4 | 6 | 4 | Yes |
| [x] | `iso-27001-2022` — ISO/IEC 27001:2022 Annex A | 2022 | 30 | 0 | 9 | 21 | 0 | 0 | Yes |
| [x] | `nerc-cip` — NERC CIP Reliability Standards | CIP-002-5.1a–CIP-015-1 | 13 | 0 | 4 | 9 | 9 | 3 | Yes |
| [x] | `nist-800-53-r5` — NIST SP 800-53 Rev 5 | r5 (Dec 2020) | 180 | 0 | 41 | 139 | 16 | 6 | Yes |
| [x] | `pci-dss-4` — PCI DSS v4.0.1 | 4.0.1 | 32 | 0 | 10 | 22 | 10 | 2 | Yes |

### Regulations (13 / 13)

| Status | Regulation | Region | Kind | Effective / Status | Hubs | Auditor Lens |
| --- | --- | --- | --- | --- | ---: | --- |
| [x] | `ae/uae-ia` — UAE Information Assurance (IA) Standards | AE | national-standard | National standard | 7 | Yes |
| [x] | `de/bsi-grundschutz` — BSI IT-Grundschutz Compendium | DE | national-standard | National standard | 7 | Yes |
| [x] | `eu/cra` — EU Cyber Resilience Act (CRA) | EU | binding-regulation | 2026-09-11 | 5 | Yes |
| [x] | `eu/dora` — Digital Operational Resilience Act (DORA) | EU | binding-regulation | 2025-01-17 | 7 | Yes |
| [x] | `eu/eu-ai-act` — EU Artificial Intelligence Act (EU AI Act) | EU | binding-regulation | 2026-08-02 | 6 | Yes |
| [x] | `eu/eu-cloud-sovereignty` — EU Cloud Sovereignty Framework (SEAL) | EU | procurement-framework | Non-binding | 6 | Yes |
| [x] | `eu/gdpr` — General Data Protection Regulation (GDPR) | EU | binding-regulation | 2018-05-25 | 6 | Yes |
| [x] | `eu/nis2` — NIS2 Directive (EU 2022/2555) | EU | directive | 2024-10-18 | 7 | Yes |
| [x] | `gb/ncsc-caf` — UK NCSC Cyber Assessment Framework (CAF) | GB | assessment-framework | Non-binding | 7 | Yes |
| [x] | `qa/nia-policy` — Qatar National Information Assurance (NIA) Standard v2.1 (NIAS v2.1) | QA | national-standard | National standard | 8 | Yes |
| [x] | `sa/nca-ecc` — Saudi NCA Essential Cybersecurity Controls (ECC) | SA | national-standard | National standard | 8 | Yes |
| [x] | `sa/sama-csf` — SAMA Cyber Security Framework | SA | national-standard | 2017-05-24 | 8 | Yes |
| [x] | `us/hipaa` — HIPAA Security Rule (45 CFR Part 164, Subpart C) | US | binding-regulation | 2005-04-20 | 6 | Yes |

---

## 3. Conversation Tracks & Customer Q&As (14 / 14)

| Status | Track | Q&As | Q&As w/ Proof | Walkthroughs | Labs | Discovery | Objections | Scoped Products |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [x] | `visibility-and-inventory` — Visibility & Inventory | 10 | 10 | 4 | 3 | 4 | 4 | Lightspeed, NetObserv, OpenShift, Quay, RHACM, RHACS, RHTPA |
| [x] | `vulnerability-management` — Vulnerability Management | 13 | 13 | 5 | 2 | 4 | 4 | Hardened Images, Lightspeed, Lightwell, OpenShift, Quay, RHACS, RHDA, RHTPA |
| [x] | `software-supply-chain` — Software Supply Chain | 10 | 10 | 4 | 4 | 4 | 4 | Conforma, Developer Hub, Hardened Images, Lightwell, OpenShift, OpenShift Pipelines, RHACS, RHADS-SSC, RHDA, RHTAS, RHTPA, Trusted Libraries |
| [x] | `segmentation-and-isolation` — Segmentation & Isolation | 10 | 10 | 5 | 7 | 4 | 4 | Compliance Operator, NetObserv, OpenShift, OpenShift Virt, RHACS, Sandboxed Containers, Service Mesh, Trustee |
| [x] | `identity-and-access` — Identity & Access | 10 | 10 | 7 | 3 | 5 | 5 | Compliance Operator, Keycloak, OpenShift, OpenShift GitOps, OpenShift Logging, RHACM, RHACS, ZTWIM |
| [x] | `secrets-and-certificates` — Secrets & Certificates | 10 | 10 | 5 | 4 | 4 | 4 | ESO, OpenShift, RHACS, Secrets Store CSI, ZTWIM, cert-manager |
| [x] | `threat-detection-and-forensics` — Threat Detection & Forensics | 10 | 10 | 1 | 4 | 4 | 4 | NetObserv, OpenShift, OpenShift Logging, RHACS |
| [x] | `compliance-and-audit` — Compliance & Audit | 10 | 10 | 4 | 3 | 4 | 4 | Compliance Operator, OpenShift, OpenShift Logging, RHACM, RHACS |
| [x] | `multi-cluster-governance` — Multi-cluster Governance | 10 | 10 | 3 | 2 | 4 | 4 | OpenShift, OpenShift GitOps, RHACM, RHACS |
| [x] | `platform-hardening` — Platform Hardening | 10 | 10 | 5 | 7 | 4 | 4 | File Integrity, OpenShift, OpenShift Logging, SPO |
| [x] | `resilience-and-recovery` — Resilience & Recovery | 10 | 10 | 2 | 3 | 4 | 4 | Conforma, OADP, OpenShift, OpenShift GitOps, RHACM, RHTAS |
| [x] | `data-protection-and-confidential-computing` — Data Protection & Confidential Computing | 10 | 10 | 4 | 3 | 4 | 4 | OpenShift, RHCS, RHTPA, Sandboxed Containers, Service Mesh, Trustee, cert-manager |
| [x] | `digital-sovereignty` — Digital Sovereignty & Air-Gapped Operations | 10 | 6 | 7 | 2 | 5 | 4 | ESO, Keycloak, OADP, OpenShift, OpenShift GitOps, OpenShift Logging, Quay, RHACS, RHTAS, Sandboxed Containers, Secrets Store CSI, Trustee |
| [x] | `ai-and-model-security` — AI & Model Security (Sovereign AI) | 10 | 9 | 5 | 3 | 4 | 4 | Connectivity Link, OpenShift, OpenShift AI, Quay, RHTAS, Sandboxed Containers, Trustee, ZTWIM |

---

## 4. Portfolio Products & "What's New" Releases (34 / 34 OpenShift-Only)

| Status | Product | Tier | Features | Capabilities | Linked Q&As | Releases | Latest |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| [x] | `ocp` (OpenShift) — Red Hat OpenShift Container Platform | core-platform | 30 | 48 | 119 | 4 | 5.0 |
| [x] | `cert-manager` (cert-manager) — cert-manager Operator for Red Hat OpenShift | included-operator | 1 | 2 | 5 | 0 | - |
| [x] | `compliance-operator` (Compliance Operator) — Compliance Operator for Red Hat OpenShift | included-operator | 3 | 6 | 14 | 0 | - |
| [x] | `external-secrets` (ESO) — External Secrets Operator for Red Hat OpenShift | included-operator | 1 | 1 | 5 | 0 | - |
| [x] | `file-integrity-operator` (File Integrity) — File Integrity Operator | included-operator | 1 | 1 | 3 | 0 | - |
| [x] | `netobserv` (NetObserv) — Network Observability Operator | included-operator | 1 | 3 | 9 | 0 | - |
| [x] | `oadp` (OADP) — OpenShift API for Data Protection | included-operator | 1 | 1 | 7 | 0 | - |
| [x] | `sandboxed-containers` (Sandboxed Containers) — OpenShift Sandboxed Containers | included-operator | 3 | 5 | 12 | 1 | 1.14 |
| [x] | `trustee` (Trustee) — Red Hat build of Trustee | included-operator | 1 | 3 | 11 | 0 | - |
| [x] | `gitops` (OpenShift GitOps) — Red Hat OpenShift GitOps | included-operator | 1 | 4 | 16 | 1 | 1.23 |
| [x] | `openshift-logging` (OpenShift Logging) — Red Hat OpenShift Logging | included-operator | 1 | 4 | 14 | 1 | 6.7 |
| [x] | `openshift-pipelines` (OpenShift Pipelines) — Red Hat OpenShift Pipelines | included-operator | 1 | 2 | 4 | 1 | 1.24 |
| [x] | `service-mesh` (Service Mesh) — Red Hat OpenShift Service Mesh | included-operator | 2 | 2 | 4 | 1 | 3.5 |
| [x] | `openshift-virtualization` (OpenShift Virt) — Red Hat OpenShift Virtualization | included-operator | 1 | 1 | 3 | 0 | - |
| [x] | `secrets-store-csi` (Secrets Store CSI) — Secrets Store CSI Driver Operator | included-operator | 1 | 1 | 7 | 0 | - |
| [x] | `security-profiles-operator` (SPO) — Security Profiles Operator | included-operator | 1 | 1 | 1 | 0 | - |
| [x] | `ztwim` (ZTWIM) — Zero Trust Workload Identity Manager | included-operator | 1 | 1 | 3 | 0 | - |
| [x] | `acm` (RHACM) — Red Hat Advanced Cluster Management for Kubernetes | add-on-product | 5 | 7 | 25 | 2 | 5.0 |
| [x] | `rhacs` (RHACS) — Red Hat Advanced Cluster Security for Kubernetes | add-on-product | 19 | 29 | 56 | 2 | 5.0 |
| [x] | `rhads-ssc` (RHADS-SSC) — Red Hat Advanced Developer Suite — Software Supply Chain | add-on-product | 1 | 2 | 2 | 2 | 1.9 |
| [x] | `keycloak` (Keycloak) — Red Hat build of Keycloak | add-on-product | 1 | 1 | 3 | 1 | 26.6 |
| [x] | `rhcs` (RHCS) — Red Hat Certificate System | add-on-product | 1 | 1 | 2 | 1 | 11.0 |
| [x] | `conforma` (Conforma) — Red Hat Conforma | add-on-product | 1 | 2 | 3 | 0 | - |
| [x] | `connectivity-link` (Connectivity Link) — Red Hat Connectivity Link (Kuadrant) | add-on-product | 1 | 1 | 3 | 1 | 1.5 |
| [x] | `rhda` (RHDA) — Red Hat Dependency Analytics | add-on-product | 1 | 3 | 3 | 0 | - |
| [x] | `rhdh` (Developer Hub) — Red Hat Developer Hub | add-on-product | 1 | 1 | 1 | 1 | 2.1 |
| [x] | `hardened-images` (Hardened Images) — Red Hat Hardened Images | add-on-product | 1 | 1 | 3 | 0 | - |
| [x] | `lightwell` (Lightwell) — Red Hat Lightwell | add-on-product | 4 | 3 | 5 | 1 | 2026 |
| [x] | `openshift-ai` (OpenShift AI) — Red Hat OpenShift AI | add-on-product | 4 | 4 | 8 | 2 | 3.6 |
| [x] | `lightspeed` (Lightspeed) — Red Hat OpenShift Lightspeed | add-on-product | 1 | 1 | 2 | 1 | 2.0 |
| [x] | `quay` (Quay) — Red Hat Quay | add-on-product | 2 | 4 | 9 | 2 | 5.0 |
| [x] | `tas` (RHTAS) — Red Hat Trusted Artifact Signer | add-on-product | 2 | 5 | 10 | 1 | 1.5 |
| [x] | `trusted-libraries` (Trusted Libraries) — Red Hat Trusted Libraries | add-on-product | 1 | 1 | 1 | 1 | 1.0 |
| [x] | `tpa` (RHTPA) — Red Hat Trusted Profile Analyzer | add-on-product | 2 | 6 | 14 | 1 | 3.2 |

---

## 5. Today, Pulse News & Media-Trending CVEs

### Pulse News Briefings (11 / 11 — All `they_will_ask` Answered)

| Status | Date | Briefing ID | Answered Q&As |
| --- | --- | --- | ---: |
| [x] | 2026-12-14 | `openshell-ai-agent-sandboxing-openshift-ai` | 3/3 |
| [x] | 2026-12-13 | `red-hat-lightwell-pinned-open-source-remediation` | 3/3 |
| [x] | 2026-12-12 | `securing-ai-infrastructure-defense-in-depth` | 3/3 |
| [x] | 2026-12-10 | `sovereign-cloud-mandates` | 3/3 |
| [x] | 2026-12-03 | `pqc-lattice-papers-and-rsa-rumor` | 4/4 |
| [x] | 2026-11-28 | `container-escape-and-runtime-defense` | 3/3 |
| [x] | 2026-11-20 | `automate-lightwell-updates-mend-renovate` | 3/3 |
| [x] | 2026-11-20 | `sbom-vex-log4shell-playbook` | 2/2 |
| [x] | 2026-11-18 | `openshift-production-pqc-hybrid-tls` | 3/3 |
| [x] | 2026-10-15 | `open-source-security-signals-q3-2026` | 3/3 |
| [x] | 2026-04-30 | `copy-fail` | 3/3 |

### Media-Trending CVEs (4 / 4 — Live CSAF 2.0 VEX)

| Status | CVE ID | Live VEX Found | Product Verdicts |
| --- | --- | --- | ---: |
| [x] | `CVE-2021-44228` | Yes | 38 |
| [x] | `CVE-2024-21626` | Yes | 33 |
| [x] | `CVE-2024-6387` | Yes | 21 |
| [x] | `CVE-2026-31431` | Yes | 62 |

---

## 6. Practice Flashcards (7 Decks) & Glossary

| Status | Deck | Cards |
| --- | --- | ---: |
| [x] | `fundamentals` | 41 |
| [x] | `compliance` | 35 |
| [x] | `scenario` | 91 |
| [x] | `glossary` | 14 |
| [x] | `objection` | 57 |
| [x] | `question` | 143 |
| [x] | `limit` | 18 |

- [x] Glossary terms: **69** terms (100% with `category` and `analogy`, 0 inverted aliases)

---

## 7. Capabilities Proof Coverage (91 / 91), Hands-on Labs (41) & Walkthroughs (32)

| Status | Domain | Capability | Mode | Features | Walkthroughs | Not Demonstrable |
| --- | --- | --- | --- | ---: | ---: | --- |
| [x] | ai-security | `agent-sandboxing` | hybrid | 6 | 1 | - |
| [x] | ai-security | `ai-inference-guardrails-and-rag` | hybrid | 2 | 1 | - |
| [x] | ai-security | `confidential-ai-gpu-protection` | hybrid | 3 | 0 | Explicit |
| [x] | ai-security | `mcp-gateway-security` | hybrid | 4 | 1 | - |
| [x] | ai-security | `sovereign-model-supply-chain` | hybrid | 5 | 1 | - |
| [x] | compliance | `automated-compliance-remediation` | platform | 1 | 1 | - |
| [x] | compliance | `benchmark-scanning` | platform | 1 | 1 | - |
| [x] | compliance | `custom-controls` | platform | 1 | 1 | - |
| [x] | compliance | `workload-and-fleet-compliance` | hybrid | 3 | 1 | - |
| [x] | compliance | `workload-compliance-scanning` | hybrid | 2 | 1 | - |
| [x] | data-protection | `confidential-containers` | platform | 2 | 1 | - |
| [x] | data-protection | `crypto-agility` | hybrid | 4 | 1 | - |
| [x] | data-protection | `crypto-inventory` | hybrid | 2 | 0 | Explicit |
| [x] | data-protection | `disk-encryption` | platform | 1 | 1 | - |
| [x] | data-protection | `post-quantum-key-exchange` | platform | 1 | 1 | - |
| [x] | data-protection | `validated-cryptography` | platform | 1 | 1 | - |
| [x] | detection | `api-activity-detection` | hybrid | 3 | 1 | - |
| [x] | detection | `automated-containment` | product | 1 | 1 | - |
| [x] | detection | `behavioral-baselines` | product | 1 | 1 | - |
| [x] | detection | `investigation-trail` | hybrid | 4 | 1 | - |
| [x] | detection | `runtime-threat-detection` | product | 1 | 1 | - |
| [x] | governance | `cross-platform-security-view` | product | 2 | 1 | - |
| [x] | governance | `fleet-admission-control` | hybrid | 3 | 1 | - |
| [x] | governance | `policy-distribution` | hybrid | 2 | 1 | - |
| [x] | governance | `security-tooling-as-policy` | hybrid | 2 | 1 | - |
| [x] | identity | `cloud-credential-hygiene` | platform | 1 | 1 | - |
| [x] | identity | `federated-authentication` | platform | 1 | 1 | - |
| [x] | identity | `privilege-review` | hybrid | 2 | 1 | - |
| [x] | identity | `sovereign-identity-brokering` | product | 1 | 1 | - |
| [x] | identity | `workload-identity` | platform | 2 | 1 | - |
| [x] | identity | `workload-least-privilege` | platform | 2 | 1 | - |
| [x] | network | `cluster-wide-network-guardrails` | platform | 1 | 1 | - |
| [x] | network | `dedicated-compute-pools` | architecture | 2 | 1 | - |
| [x] | network | `egress-control` | platform | 1 | 1 | - |
| [x] | network | `encryption-in-transit` | platform | 2 | 1 | - |
| [x] | network | `l7-service-authorization` | platform | 1 | 0 | Explicit |
| [x] | network | `network-multi-tenancy` | architecture | 3 | 1 | - |
| [x] | network | `policy-generation-from-traffic` | product | 1 | 1 | - |
| [x] | network | `segmentation-evidence` | hybrid | 3 | 1 | - |
| [x] | network | `stronger-runtime-isolation` | platform | 1 | 1 | - |
| [x] | platform | `api-audit-policy` | platform | 2 | 1 | - |
| [x] | platform | `host-file-integrity` | platform | 1 | 1 | - |
| [x] | platform | `immutable-managed-os` | platform | 2 | 1 | - |
| [x] | platform | `native-admission-guardrails` | platform | 1 | 1 | - |
| [x] | platform | `operator-lifecycle-governance` | platform | 1 | 1 | - |
| [x] | platform | `tls-policy` | platform | 1 | 1 | - |
| [x] | platform | `workload-privilege-guardrails` | platform | 2 | 1 | - |
| [x] | platform | `workload-restriction-profiles` | platform | 2 | 1 | - |
| [x] | resilience | `application-backup` | platform | 1 | 1 | - |
| [x] | resilience | `control-plane-backup` | platform | 1 | 1 | - |
| [x] | resilience | `declarative-rebuild` | hybrid | 2 | 1 | - |
| [x] | resilience | `trusted-rebuild-artifacts` | hybrid | 4 | 1 | - |
| [x] | resilience | `workload-availability-and-quotas` | platform | 1 | 1 | - |
| [x] | secrets | `certificate-lifecycle-automation` | platform | 2 | 1 | - |
| [x] | secrets | `encryption-at-rest-for-secrets` | platform | 1 | 1 | - |
| [x] | secrets | `external-secret-sync` | platform | 1 | 1 | - |
| [x] | secrets | `mounted-secrets` | platform | 1 | 1 | - |
| [x] | secrets | `secret-exposure-detection` | hybrid | 2 | 1 | - |
| [x] | secrets | `secrets-visibility` | platform | 1 | 1 | - |
| [x] | sovereignty | `disconnected-airgapped-operations` | hybrid | 3 | 1 | - |
| [x] | sovereignty | `disconnected-platform-mirroring` | platform | 1 | 1 | - |
| [x] | sovereignty | `gitops-cloud-exit` | platform | 1 | 1 | - |
| [x] | sovereignty | `private-airgapped-signing` | product | 1 | 1 | - |
| [x] | sovereignty | `sovereign-governance-and-portability` | process | 0 | 0 | Explicit |
| [x] | sovereignty | `sovereign-key-and-data-control` | platform | 4 | 1 | - |
| [x] | sovereignty | `sovereign-telemetry-and-logging` | platform | 3 | 1 | - |
| [x] | supply-chain | `automated-dependency-updates` | product | 3 | 1 | - |
| [x] | supply-chain | `golden-paths` | product | 2 | 1 | - |
| [x] | supply-chain | `model-provenance` | hybrid | 2 | 1 | - |
| [x] | supply-chain | `policy-gate-on-promotion` | hybrid | 2 | 1 | - |
| [x] | supply-chain | `signature-verification-at-admission` | hybrid | 2 | 1 | - |
| [x] | supply-chain | `signing-and-provenance` | hybrid | 3 | 1 | - |
| [x] | supply-chain | `trusted-dependencies` | product | 3 | 1 | - |
| [x] | supply-chain | `trusted-sources` | hybrid | 3 | 1 | - |
| [x] | visibility | `assisted-triage` | product | 2 | 1 | - |
| [x] | visibility | `image-inventory` | hybrid | 3 | 1 | - |
| [x] | visibility | `network-flow-map` | hybrid | 2 | 1 | - |
| [x] | visibility | `sbom-inventory` | product | 2 | 1 | - |
| [x] | visibility | `workload-inventory` | hybrid | 3 | 1 | - |
| [x] | vulnerability | `admission-control` | product | 1 | 1 | - |
| [x] | vulnerability | `backported-remediation` | product | 1 | 1 | - |
| [x] | vulnerability | `exploitability-analysis` | product | 2 | 1 | - |
| [x] | vulnerability | `image-vulnerability-scanning` | product | 2 | 1 | - |
| [x] | vulnerability | `impact-search` | hybrid | 3 | 1 | - |
| [x] | vulnerability | `lightwell-dependency-governance` | product | 2 | 0 | Explicit |
| [x] | vulnerability | `minimal-base-images` | product | 1 | 1 | - |
| [x] | vulnerability | `platform-vulnerability-management` | hybrid | 3 | 1 | - |
| [x] | vulnerability | `risk-based-prioritization` | hybrid | 2 | 1 | - |
| [x] | vulnerability | `sbom-management` | product | 3 | 1 | - |
| [x] | vulnerability | `shift-left-scanning` | product | 2 | 1 | - |
| [x] | vulnerability | `vulnerability-evidence` | product | 1 | 1 | - |

### Hands-on Labs Inventory (41 / 41 Ready — All `bash -n` Verified)

- [x] `least-privilege-in-action` (basic, 15 min, 3 steps) — Least Privilege in Action (Why "It Works on My Laptop" Fails Here)
- [x] `rbac-built-in-roles` (basic, 20 min, 3 steps) — Who Really Has Access? (Default RBAC in Action)
- [x] `scc-non-root` (basic, 20 min, 3 steps) — Why This Third-Party App Fails (SCC & Non-Root Realities)
- [x] `quotas-and-limits` (basic, 15 min, 3 steps) — No Free Lunch – Controlling Resource Usage (Quotas & Limits)
- [x] `network-policies-pod-segmentation` (basic, 25 min, 3 steps) — You Shall Not Pass – Segmenting Pod Traffic with NetworkPolicies
- [x] `managing-secrets-right-way` (basic, 20 min, 3 steps) — Don't Hardcode – Managing Secrets the Right Way
- [x] `trusted-sources-allowed-registries` (basic, 20 min, 3 steps) — Trusted Sources Only – Guardrails Against Unapproved Images
- [x] `audit-forensics-who-did-what` (basic, 20 min, 3 steps) — Logs Don't Lie – Tracing Who Did What (Audit Forensics)
- [x] `security-compliance-addons-layered-defense` (basic, 25 min, 3 steps) — Security & Compliance Add-Ons – Building the Layered Defense
- [x] `rebuilding-images-for-openshift` (basic, 25 min, 3 steps) — Secure by Design – Rebuilding Images for OpenShift
- [x] `enforcing-tls-end-to-end` (basic, 20 min, 3 steps) — Friends Don't Let Friends Use HTTP – Enforcing TLS End-to-End
- [x] `threat-modeling-control-mapping` (intermediate, 30 min, 3 steps) — See the Attack Surface – Threat Modeling & Control Mapping
- [x] `custom-rbac-in-action` (intermediate, 25 min, 3 steps) — Write Your Own Keycard – Custom RBAC in Action
- [x] `workload-hardening-scc-seccomp-selinux` (intermediate, 30 min, 3 steps) — Putting Guardrails to Work – Workload Hardening (Custom SCC, Seccomp, SELinux)
- [x] `outbound-identity-egress-ip` (intermediate, 25 min, 3 steps) — Who Am I on the Outside? – Controlling Outbound Identity with EgressIP
- [x] `three-tier-admin-baseline-network-policy` (intermediate, 35 min, 3 steps) — The Three Tiers – Admin vs Developer vs Baseline NetworkPolicy
- [x] `network-policy-egress-verification` (intermediate, 25 min, 3 steps) — Controlling Outbound Destinations – EgressFirewall Verification
- [x] `vlan-dedicated-nodes-multus` (intermediate, 30 min, 3 steps) — Wired for Trust – Binding VLAN Networks to Dedicated Nodes (Multus)
- [x] `shift-left-cicd-scanning-signing` (intermediate, 35 min, 3 steps) — Shift Left – CI/CD Scanning & Signing Pipeline (RHACS & RHTAS)
- [x] `vault-csi-ephemeral-secrets` (intermediate, 30 min, 3 steps) — Secrets Without Static Copies – Vault CSI Integration
- [x] `external-secrets-operator-declarative` (intermediate, 25 min, 3 steps) — Declarative Distribution – External Secrets Operator (ESO)
- [x] `audit-log-monitoring-correlation` (intermediate, 30 min, 3 steps) — See the Story – Audit Log & Monitoring Correlation
- [x] `anomaly-and-alerting-rules` (intermediate, 30 min, 3 steps) — Catch the Oddities – Anomaly & Alerting Rules
- [x] `compliance-operator-tailoring-profile` (intermediate, 30 min, 3 steps) — Meaningful Compliance – Tailoring a Profile
- [x] `sandboxed-workloads-kata` (intermediate, 30 min, 3 steps) — Not All Pods Are Equal – Running Sandboxed Workloads (Kata)
- [x] `seccomp-selinux-security-profiles-operator` (intermediate, 30 min, 3 steps) — Safer by Default – Seccomp & SELinux With Security Profiles Operator (SPO)
- [x] `admission-governance-gatekeeper` (intermediate, 30 min, 3 steps) — Policy at the Front Door – Multi-Cluster Admission Governance (RHACM & Gatekeeper)
- [x] `advanced-audit-logs-threat-detection` (advanced, 45 min, 3 steps) — Using OpenShift Audit Logs for Threat Detection and Incident Response
- [x] `openshift-networking-demo-flow` (intermediate, 30 min, 3 steps) — OpenShift Networking Demo Flow (From Default OVN to Advanced Controls)
- [x] `validating-admission-policy-cel` (intermediate, 15 min, 3 steps) — Zero-Webhook Guardrails – Native ValidatingAdmissionPolicy (CEL)
- [x] `vpa-and-quotas-availability` (basic, 15 min, 3 steps) — Protect Availability – Vertical Pod Autoscaler (VPA) & Quotas
- [x] `ai-modelcar-provenance-signing` (intermediate, 25 min, 3 steps) — AI ModelCar Provenance – Sign & Enforce With Red Hat Trusted Artifact Signer (RHTAS) and ClusterImagePolicy
- [x] `ai-nemo-guardrails-safety` (intermediate, 20 min, 3 steps) — AI Inference Safety – Deploy & Test NVIDIA NeMo Guardrails on OpenShift AI
- [x] `ai-agent-sandboxing-kata-egress` (intermediate, 25 min, 3 steps) — Sandbox Autonomous AI Agents – Kata VM Isolation & Default-Deny Egress
- [x] `oadp-etcd-disaster-recovery` (intermediate, 25 min, 3 steps) — Resilience in Practice – Control-Plane etcd Readiness & OpenShift API for Data Protection (OADP) Backup Verification
- [x] `sovereign-telemetry-disconnected-readiness` (intermediate, 20 min, 3 steps) — Digital Sovereignty Audit – Telemetry Opt-Out, Mirror Sources & Sovereign Logs
- [x] `cluster-workload-image-inventory` (basic, 20 min, 3 steps) — Live Asset Visibility – Auditing Running Workloads, Images & Privileged Pods
- [x] `gitops-rhacm-fleet-governance` (intermediate, 25 min, 3 steps) — Multi-Cluster Governance – Inspecting GitOps Sync & Red Hat Advanced Cluster Management (RHACM) Policy Compliance
- [x] `vex-cve-impact-triage` (intermediate, 20 min, 3 steps) — Zero-Day Triage – Prioritizing Fixable CVEs with Red Hat Advanced Cluster Security (RHACS) & CSAF VEX
- [x] `pqc-tls-and-fips-verification` (intermediate, 20 min, 3 steps) — Crypto Agility – Verifying TLS Profiles, Hybrid PQC TLS 1.3 & FIPS Status
- [x] `cert-manager-automated-certificates` (intermediate, 25 min, 3 steps) — Automated X.509 Certificate Lifecycle with cert-manager Operator

---

## 8. Upstream Evidence Grounding & `reviewed` Promotion Status

- Cached upstream docs locked (`docs/upstream-sources.lock.yaml`): **103** official PDFs/guides
- Verbatim upstream evidence bindings (`docs/evidence-map.yaml`): **99** features, **28** releases, **13** open compliance sources
- Content promotion status: **557** `reviewed` / **39** `draft` (596 status-tracked YAML files)

| Content Layer | `reviewed` | `draft` |
| --- | ---: | ---: |
| `content/capabilities/` | 91 | 0 |
| `content/compliance/` | 27 | 7 |
| `content/gaps/` | 18 | 0 |
| `content/library/` | 101 | 0 |
| `content/people/` | 15 | 0 |
| `content/portfolio/` | 133 | 0 |
| `content/proof/` | 0 | 32 |
| `content/pulse/` | 15 | 0 |
| `content/use-cases/` | 157 | 0 |

---

## 9. Live-Environment Verification Items (Explicitly Tracked — Never Faked)

- [ ] Rehearse the 32 walkthroughs and 41 hands-on labs on a live OpenShift 5.0 cluster and record real `rehearsed:` dates
- [ ] Re-verify `public.cyber.mil/stigs/downloads/` and `ncsc.gov.uk/collection/cyber-assessment-framework` in interactive browser when approving external domain navigation (Docs 2.0 URLs verified HTTP 200 live)
