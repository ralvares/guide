# OpenShift Security Prep Kit: framework and knowledge-base spec

Dec 15, 2026 @harpia

## Purpose

The Prep Kit is a self-study tool that lets any Red Hat SA walk into a security conversation prepared, without being a security expert. It is backed by a **security knowledge graph**: a growing network of customer questions, capabilities, product features, lifecycle stages and compliance controls, all linked to each other.

What it is:

- A place to **learn**: every concept is explained in plain language before any product shows up.
- A place to **prepare**: an SA with a central-bank meeting tomorrow picks *FSI → Vulnerability Management* and reads the questions that customer will ask and how Red Hat answers each one.
- A place to **search**: "SBOM", "PCI 6.3", "forensics", "at rest" all land on the right nodes.

What it is not:

- Not a form, not a ticketing or "call an expert" flow.
- Not a product catalog. Products appear only as the features that answer a question.
- Not tied to customer names. The only context is **segment** (FSI, Public Sector, Telco, Energy & Utilities, Healthcare, Cross-industry), classified by business: a central bank is FSI.

All content is in English and organized in **tracks**.

## A new repository, informed by earlier work

The Prep Kit is built in a **new, standalone repository** (working name `security-prep-kit`). The project lead's earlier [openshift-security-framework](https://github.com/ralvares/openshift-security-framework) repository started from role and skill IDs (B0–B10, I1–I11, A1–A10), which is how a practitioner thinks, not how an SA preparing for a customer meeting thinks. Its code and structure are not reused. What it offers is linked, not copied:

| Earlier asset | How the Prep Kit uses it |
| --- | --- |
| Labs (`labs/basic`, `labs/intermediate`, `labs/advanced`) | Linked by URL as entries in `content/learn/labs.yaml`, so capabilities and demos can say "Go deeper" |
| CIS OCP → CIS v8 → MITRE and CIS v8 → NIST mappings (`data/`) | Optional inputs to the crosswalk import script, reviewed like any other import |
| Docs (network segmentation plan, Compliance Operator customization, audit logs) | Ideas for demos and walkthroughs, written fresh in the new repository |

## The mapping model

*Diagram: Every question reaches products and controls through a capability (knowledge graph · node types and how they connect)*

The SA enters from the left (segment, track, question) and the graph does the rest. The capability is the hub: it points right to the features that deliver it, down to its plain-language concept, the threats it stops, the labs that teach it, and the control hub that every framework control, Compliance Operator check and regulation maps into.

## Lifecycle stages

Every feature in the graph is pinned to the stage where it acts. This is what stops answers like "ACS scans images" and forces the precise answer: *which* component, *when*, against *what*.

The stages follow the CNCF lifecycle (Develop, Distribute, Deploy, Runtime), split further where the portfolio behaves differently.

| Stage | What exists at this point | Key question it answers | Portfolio features acting here |
| --- | --- | --- | --- |
| **Source** | Code and declared dependencies, nothing built | "Are the libraries we pull in safe and maintained?" | Trusted Profile Analyzer (dependency and SBOM analysis, VEX), Developer Hub golden paths, Lightwell (patched, signed libraries for eligible open source CVEs) |
| **Build** | An image being produced in CI | "Can we stop a bad image before it is ever pushed?" | `roxctl image scan` / `image check` in the pipeline, SBOM generation, Trusted Artifact Signer (signing and provenance), Hardened Images as base |
| **At rest** | Image stored in a registry, not running anywhere | "What is sitting in our registry and how bad is it?" | Quay with Clair scanning, ACS registry integrations, TPA SBOM inventory |
| **Deploy** | A workload being admitted to a cluster | "Can we block non-compliant or unsigned workloads?" | ACS admission controller (deploy-time policies, signature verification), ACM governance policies across clusters |
| **Runtime** | Workloads running and talking | "Is something behaving abnormally right now?" | ACS runtime policies, process baselines, network graph, Kubernetes audit-log policies, continuous rescan of deployed images |
| **Platform** | Nodes, OS and cluster configuration | "Is the platform itself hardened and patched?" | RHCOS node scanning (ACS Scanner V4), Compliance Operator profiles, File Integrity Operator, SCCs |
| **Evidence** | Records after the fact | "What do I show the auditor or the incident team?" | ACS vulnerability and compliance reports, Compliance Operator results, OpenShift audit logs, notifiers to SIEM |

Two rules come from this table:

1. **A capability usually spans several stages.** Vulnerability Management touches all seven. The graph shows the SA the whole chain, not one product.
2. **Each stage has a different failure mode.** At rest catches what was stored; deploy catches what tries to run; runtime catches what was fine yesterday but has a new CVE today. Customers often think one stage is enough; the SA should know why it isn't.

## The data model in one paragraph

Everything is a small YAML file in Git, and the links between files are the graph: a **question** (in a **track**, with optional **segment** notes) points to **capabilities**; a capability points to product **features** (each pinned to a lifecycle **stage** and a maturity), to **hubs** (common controls that framework **controls** and **regulations** also point to), and carries the executive **outcomes** used for every executive and manager **audience**. Around it sit **gaps and labs**, imported **Compliance Operator rules** and **ATT&CK techniques**, and the daily layer: **news** items, **topics**, **glossary terms**, **resources** and "Are we affected?" **CVE cards**. The exact folders, IDs and YAML formats are in the YAML reference tab, which, with the Build specification, is the only reference for implementers.

## Worked track: Vulnerability Management

This is the depth every track should reach: each customer question resolves to capabilities, and each capability to a specific feature at a specific stage. Items marked *verify* need a product owner's confirmation before the track goes live.

### Primer (what the SA reads first)

A vulnerability (CVE) is a known flaw in a piece of software. Container images bundle hundreds of packages, so one image can carry dozens of CVEs. Most are not exploitable in practice, so the real job is not "find them all" but **find, prioritize, fix the ones that matter, and prove it**. Findings appear at different moments: when code is written, when an image is built, while it sits in a registry, when it is deployed, and later, while it runs, when a new CVE is published against something already in production.

### Questions, capabilities and features by stage

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| What vulnerabilities are in our images right now? | Image vulnerability scanning | **At rest** → Quay + Clair scan every pushed image. **Runtime** → ACS Scanner V4 scans images used by deployments and rescans as feeds update | At rest covers what is stored; runtime covers what is running. Different answers to "right now" |
| Can we catch problems before an image reaches the registry? | Shift-left scanning | **Build** → `roxctl image scan` / `image check` in CI fails the build on policy | Works in Tekton, Jenkins, GitHub Actions; same policies as the cluster |
| Can we stop a vulnerable image from running? | Admission control | **Deploy** → ACS admission controller enforcing deploy-time policies (e.g. fixable critical CVE) | Policies start in inform mode; enforcement is switched on per policy |
| We have thousands of CVEs. What do we fix first? | Risk-based prioritization | **Runtime** → ACS risk ranking (fixable, severity, exposure, privileges) and known-exploited (KEV) context. **Source/At rest** → TPA with VEX | Lead with "fixable and exploited and exposed" — usually a small list |
| Is this CVE actually exploitable in our product? | Exploitability analysis | **Source/At rest** → TPA cross-references SBOMs with CVEs and VEX. ACS Scanner V4 uses Red Hat CSAF-VEX data | VEX is how a vendor says "present but not affected" |
| A new critical CVE just dropped. Where are we exposed? | Impact search | **Runtime** → ACS search by CVE across all secured clusters. **At rest/Source** → TPA search by package across the SBOM inventory | The Log4Shell question; answer in minutes, not days |
| What about the nodes and the OS under the cluster? | Platform vulnerability management | **Platform** → ACS Scanner V4 RHCOS node scanning; OpenShift update channels | Customers forget the platform layer; raise it |
| Do you produce and manage SBOMs? | SBOM management | **Build** → ACS SBOM generation from scanned images (*Tech Preview*, verify current status). **Source/At rest** → TPA stores and analyzes SPDX and CycloneDX | Relevant to the EU CRA and supplier questionnaires |
| We can't upgrade this library; the app would break. | Backported remediation | **Source** → Lightwell: signed, backported fixes for eligible open source libraries via Red Hat secured repositories; Clearinghouse to submit specific vulnerabilities | Coverage is by eligible library; check scope per case |
| How do we have fewer CVEs to begin with? | Minimal base images | **Build** → Red Hat Hardened Images as base images | Caveat: ACS 4.11 lists a known issue on vulnerability reporting for hardened images (*verify*) |
| What do I show the auditor? | Vulnerability evidence | **Evidence** → ACS scheduled vulnerability reports and CSV export; Compliance Operator results | Auditors want trend and SLA, not a raw CVE dump |
| Can my team ask questions in plain language? | Assisted triage | **Runtime** → OpenShift Lightspeed querying ACS vulnerability data (*verify maturity*) | Good demo moment, not a core requirement |

### Gaps to state honestly

- **Application code flaws** (SAST/DAST on custom code) are outside this track; point to the customer's AppSec tools and the Developer Hub integrations.
- **Exploit blocking for an unpatched running app** (virtual patching) is not a portfolio feature today; mitigation is network policy plus runtime detection.

## Track catalog

Twelve tracks cover the security conversations SAs run into on OpenShift. Each one is built to the depth of the Vulnerability Management track above; capabilities are shared between tracks, so the graph grows without duplicating content.

| Track | The customer says | Core capabilities | Main stages |
| --- | --- | --- | --- |
| Visibility & Inventory | "I don't know what's running in production." | Workload inventory, image inventory, SBOM inventory, network flow map | At rest, Runtime |
| Vulnerability Management | "Too many CVEs, I don't know what to fix first." | Scanning, prioritization, admission control, remediation, evidence | All |
| Software Supply Chain | "I'm afraid of malicious images or libraries." | Signing and verification, provenance, SBOM, trusted content, curated libraries | Source, Build, At rest, Deploy |
| Segmentation & Isolation | "Workloads that should be separate are mixed." | Network policy, dedicated node pools, taints and tolerations, multi-tenancy, VM isolation | Deploy, Runtime, Platform |
| Identity & Access | "Too many people and services have too much access." | RBAC analysis, OIDC integration, service account hygiene, secrets management, workload identity | Deploy, Runtime, Platform |
| Threat Detection & Forensics | "We had an incident and couldn't investigate." | Process baselines, runtime policies, Kubernetes audit-log detection, response actions, investigation trail | Runtime, Evidence |
| Compliance & Audit | "We're being audited." | Benchmark scanning, continuous compliance, remediation, evidence reports | Platform, Deploy, Evidence |
| Multi-cluster Governance | "Too many clusters, each one different." | Policy distribution, drift detection, central security policy, fleet visibility | Deploy, Platform |
| Platform Hardening | "Is the platform itself secure?" | Immutable OS, SCCs and pod security, seccomp and SELinux profiles, file integrity, TLS profiles, audit policy | Platform, Runtime |
| Resilience & Recovery | "Can we rebuild after a ransomware hit?" | GitOps reconstruction, backup and restore, immutable infrastructure | Platform, Evidence |
| Secrets & Certificates | "Our secrets are in config files and certificates keep expiring." | etcd encryption, External Secrets, Secrets Store CSI, cert-manager, secretless workload identity | Deploy, Runtime, Platform |
| Data Protection & Confidential Computing | "Can we protect data even from our cloud provider?" | mTLS and IPsec, disk encryption with NBDE, FIPS, confidential containers with attestation | Platform, Runtime |

Zero Trust and AI workloads are not separate tracks: they show up as capabilities inside Identity & Access, Segmentation and Software Supply Chain (for example, signing AI models with Trusted Artifact Signer).

The full question-by-question mapping of the other eleven tracks is in the Track mappings tab.

## Framework overlap

Compliance frameworks ask for the same things in different words. The graph models this with **hubs** (common controls): every framework control points to a hub, and every capability points to the hubs it addresses. One capability therefore answers PCI, CIS, ISO, NIST and STIG at once, and the SA can say so with confidence.

### Example hub: continuous vulnerability management

| Framework | Control (verify exact IDs before publishing) |
| --- | --- |
| PCI DSS v4.0.1 | Req. 6.3 (identify and address vulnerabilities), Req. 11.3 (vulnerability scans) |
| CIS Controls v8 | Control 7, Continuous Vulnerability Management |
| CIS Red Hat OpenShift Benchmark | Platform configuration items that reduce exposure (via the earlier openshift-security-framework repository's CIS OCP 1.8 mapping) |
| NIST SP 800-53 Rev 5 | RA-5 Vulnerability Monitoring and Scanning, SI-2 Flaw Remediation |
| ISO/IEC 27001:2022 | Annex A 8.8, Management of technical vulnerabilities |
| DISA STIG (OpenShift) | Related STIG rules, mapped rule by rule |
| EU Cyber Resilience Act | Vulnerability handling; reporting obligations apply from 11 Sep 2026, the rest from 11 Dec 2027 |

### How the crosswalk is built

- **Start from what exists.** The earlier openshift-security-framework repository already chains CIS OpenShift → CIS v8 → NIST 800-53. That chain becomes the first set of hubs.
- **Add PCI and ISO through the Secure Controls Framework** (SCF), which publishes crosswalks for more than 200 laws and frameworks, EMEA included. Each control records its `relation` to the hub (equal, subset, superset, intersects), following NIST IR 8477 set-theory mapping, so "partially covers" is never presented as "fully covers".
- **Regional regulations attach to hubs, not to products.** DORA, NIS2, the UAE IA standard or SAMA cite controls; their controls point to the same hubs. Adding a country never touches the capability layer.

### Out-of-the-box scanning flag

Each framework node carries a `scannable_by` field naming the Compliance Operator profiles that check it directly: CIS OpenShift, NIST 800-53 Moderate and High, PCI DSS (3.2.1 and 4.0), ACSC Essential Eight, NERC CIP and BSI IT-Grundschutz profiles exist today. The SA can then say which frameworks are checked automatically and which need mapping work.

### Compliance Operator content as the control backbone

The fastest way to build the overlap layer is to import it from the Compliance Operator rather than map it by hand. Every `Rule` it ships already carries the controls it satisfies in each framework, the profiles that include it, the rationale, manual audit instructions and, for many rules, an automatic remediation.

Example, as the operator exposes it today:

```yaml
rule: api-server-api-priority-gate-enabled
annotations:
  control.compliance.openshift.io/CIS-OCP: "1.2.9"
  control.compliance.openshift.io/NIST-800-53: "CM-6;CM-6(1)"
  control.compliance.openshift.io/PCI-DSS: "Req-2.2"
  control.compliance.openshift.io/NERC-CIP: "CIP-003-8 R6;CIP-004-6 R3;CIP-007-3 R6.1"
```

One rule, four frameworks: the overlap is already there.

**Profiles available to import:** CIS OpenShift (latest and pinned versions), NIST 800-53 Moderate and High, PCI DSS 3.2.1 and 4.0, DISA STIG (current V2R6, plus a VM extension), NERC CIP, ACSC Essential Eight, BSI IT-Grundschutz, and the CIS OpenShift Virtualization extension. Each comes in platform and node variants.

**How it enters the graph:**

- Import every `Rule` (from a cluster with `oc get rules.compliance -n openshift-compliance -o json`, or from the ComplianceAsCode content) into `imported/compliance-operator/rules.yaml`: automated or manual, severity, rationale, instructions, remediation, profiles.
- Each `control.compliance.openshift.io/<framework>` annotation links the rule to a control. The crosswalk builds itself.
- Use **NIST 800-53 as the hub pivot**: nearly every rule carries a NIST reference, and the earlier openshift-security-framework repository already maps CIS v8 to NIST. ISO 27001 and regional regulations join through SCF.
- Capabilities point to the same hubs, so the SA sees requirements in the track they belong to ("network policy in every namespace" → Segmentation).

**Manual rules are where the SA adds value.** A rule marked manual cannot be verified automatically by the operator. Each one gets an entry in `content/proof/manual-rules.yaml` naming the capability that covers it another way:

| Resolution path | Example |
| --- | --- |
| ACS policy | Detect privileged containers or `exec` into pods at runtime |
| ACM governance policy, or another policy engine (Gatekeeper, Kyverno) | Enforce the same setting across every cluster |
| Compliance Operator `CustomRule` (CEL) | Custom checks such as an allow-list for cluster-admin, already shown in the earlier openshift-security-framework repository |
| Process and evidence | A documented procedure plus the audit-log trail that proves it ran |

The SA can then say, per requirement: *checked automatically*, *checked by ACS or ACM*, or *a process we help you evidence*. Note the limit: these profiles cover platform and node configuration. Vulnerability management, runtime detection and supply chain come from the capability layer, not from the profiles.

## How the graph grows

The graph lives as plain YAML files in Git and is rebuilt into the site on every merge. It grows through five channels, all ending in a reviewed pull request: field questions from the in-app issue form; the AI authoring skill expanding a seed (a docs page, a feature, a requirement) until coverage is complete; product release notes reviewed by folder owners; import scripts for Compliance Operator rules, ATT&CK, crosswalks, docs catalogs and VEX snapshots; and Pulse news items. Track owners, product reviewers and region owners approve changes in their folders, and anything not reviewed for six months shows "Review due". The Build specification tab defines all of it.

## SA experience

The SA never sees node types, IDs or files. The app opens on **Today** (the news customers will raise, each mapped to an answer); **Tracks** is one click away: pick the segment, pick the customer's pain, pick who is in the room, and every question opens to the answer for that audience, the features by stage, the frameworks and a Show it tab. Search finds questions, controls ("PCI 6.3"), CVEs and terms. The segment changes only the notes, the regulations and the order of tracks. The screens are in the design canvas; the open decisions are in section 14 of the Build specification.

## Sources

- [openshift-security-framework repository](https://github.com/ralvares/openshift-security-framework)
- [CNCF Cloud Native Security Whitepaper v2](https://contribute.cncf.io/community/tags/security-and-compliance/publications/security-whitepaper/)
- [NIST CSF 2.0 Resource & Overview Guide](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.1299.pdf)
- [Red Hat guide to NIST SP 800-190 in container environments](https://www.redhat.com/en/resources/guide-nist-compliance-container-environments-detail)
- [MITRE ATT&CK Containers matrix](https://attack.mitre.org/matrices/enterprise/containers/)
- [Secure Controls Framework](https://securecontrolsframework.com/) and [STRM crosswalk method](https://securecontrolsframework.com/start-here/set-theory-relationship-mapping-strm)
- [Compliance Operator supported profiles (OKD 4.20)](https://docs.okd.io/4.20/security/compliance_operator/co-scans/compliance-operator-supported-profiles.html) and [Compliance Operator release notes](https://docs.redhat.com/en/documentation/openshift_container_platform/4.20/html/security_and_compliance/compliance-operator)
- [Compliance Operator Rule object](https://docs.redhat.com/en/documentation/red_hat_openshift/4.21/secure-compliance_crd_rule) and [rule annotation example](https://issues.redhat.com/browse/OCPBUGS-34982)
- [RHACS: examining images for vulnerabilities (4.10)](https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/4.10/html/operating/examine-images-for-vulnerabilities), [RHACS 4.11 release notes](https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/4.11/html/release_notes/release-notes-411), [SBOM generation](https://docs.redhat.com/ko/documentation/red_hat_advanced_cluster_security_for_kubernetes/4.7/html/operating/scanner-generate-sbom)
- [Red Hat Trusted Profile Analyzer](https://access.redhat.com/products/red-hat-trusted-profile-analyzer) and [Advanced Developer Suite](https://www.redhat.com/en/products/advanced-developer-suite)
- [Lightwell](https://www.redhat.com/en/lightwell) and [Lightwell Network scope](https://access.redhat.com/support/policy/updates/lightwell)
- [Red Hat Hardened Images](https://www.redhat.com/en/products/hardened-images)
- [EU CRA reporting obligations](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
- [Diátaxis](https://www.diataxis.fr/start-here/) and [Command of the Message](https://umbrex.com/resources/frameworks/sales-frameworks/command-of-the-message/)
