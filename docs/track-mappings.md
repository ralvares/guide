# Track mappings

Each track below is seed content for the knowledge graph, at the same depth as the Vulnerability Management track on the main tab: customer question → capability → feature by lifecycle stage → notes and gaps. Items marked *verify* need product-owner confirmation before publishing.

## Visibility & Inventory

**Primer.** You cannot protect what you cannot see. In Kubernetes, "what is running" changes every minute: pods come and go, images are swapped, and traffic paths appear with every new service. Visibility means a live, trustworthy answer to four questions: what runs, from which image, with which components, talking to whom.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| What is running across all our clusters right now? | Workload inventory | **Runtime** → ACS deployment and risk views across all secured clusters. **Platform** → ACM search across the fleet | ACS answers with security context (privileges, exposure); ACM answers for any resource kind |
| Which images are in production, and where do they come from? | Image inventory | **Runtime** → ACS image view tied to deployments. **At rest** → Quay repositories and tags | Ask how many registries they use; shadow registries are common |
| What components are inside each application? | SBOM inventory | **Source / At rest** → TPA stores and analyzes SPDX and CycloneDX SBOMs and links them to CVEs and advisories | First step toward CRA readiness and supplier questionnaires |
| What talks to what? | Network flow map | **Runtime** → ACS network graph (observed flows vs allowed flows). **Runtime** → Network Observability Operator (eBPF flows, packet drops, network-policy events) | ACS shows the security view; NetObserv shows the network engineer's view, including why a packet was dropped |
| Which workloads are the riskiest? | Risk ranking | **Runtime / Deploy** → ACS risk view combining CVEs, privileges, exposure and runtime activity | Turns inventory into a priority list |
| Can I ask questions in plain language? | Assisted exploration | **Runtime** → OpenShift Lightspeed with ACS data (*verify maturity*) | Demo moment, not a core requirement |

**Gaps.** Assets outside the clusters (VMs elsewhere, SaaS, endpoints) belong to the customer's CMDB or CSPM; the graph should say so instead of overreaching.

## Software Supply Chain

**Primer.** Attackers increasingly go after the factory instead of the product: a poisoned library, a hijacked build, a swapped image in the registry. Supply chain security answers three questions about every artifact: *what is in it* (SBOM), *who built it and how* (provenance, signatures), and *is it allowed to run here* (policy at deploy time).

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| How do we prove an image was built by our pipeline and not tampered with? | Signing and provenance | **Build** → Trusted Artifact Signer (production Sigstore) signs images and attestations. **Build** → RHADS pipelines record provenance | Keyless signing ties a signature to a pipeline identity, not a key on a laptop |
| Can we block images that are not signed? | Signature verification at admission | **Deploy** → ACS policy using the image-signature criterion, enforced by the admission controller | Same check can fail the CI build first with `roxctl` |
| Can we check a release against our own supply-chain rules before promoting it? | Policy gate on promotion | **Build → Deploy** → Conforma (formerly Enterprise Contract) verifies the image is signed and attested by a trusted build system and evaluates OPA/Rego policies, including SLSA-style requirements | This is the "release gate" story for regulated customers |
| Can we restrict which registries images come from? | Trusted sources | **Platform** → OpenShift allowed-registries image configuration. **Deploy** → ACS policy on image registry | The earlier openshift-security-framework repository's basic lab covers this hands-on |
| Are the open source libraries we pull in safe? | Trusted dependencies | **Source** → TPA dependency and vulnerability analysis, trusted content guidance. **Source** → Lightwell signed, patched libraries for eligible packages | Lightwell is the answer when upgrading is not an option |
| Can we start from cleaner base images? | Minimal, maintained bases | **Build** → Red Hat Hardened Images (minimal, frequently rebuilt, free catalog) | Fewer packages means fewer CVEs and a smaller attack surface |
| Can we sign AI models too? | Model provenance | **Build** → Trusted Artifact Signer signs models packaged in OCI format | Relevant for AI governance conversations |
| How do developers get all this without slowing down? | Golden paths | **Source** → Developer Hub templates that ship with signing, scanning and policy wired in | Security by default, not by ticket |

**Gaps.** Secret scanning in Git and SAST on custom code come from the customer's AppSec tooling; RHADS integrates with it rather than replacing it.

## Segmentation & Isolation

**Primer.** By default, every pod in a Kubernetes cluster can talk to every other pod, and workloads of different trust levels can land on the same node. Segmentation limits the blast radius: if one workload is compromised, the attacker should not be able to reach the payment system, the database or the cluster API. It works in layers: **where** a workload runs (nodes), **who** it can talk to (network), and **how strongly** it is isolated from its neighbours (runtime).

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| How do we keep PCI workloads separate from everything else? | Dedicated compute pools | **Platform** → dedicated MachineSets / MachineConfigPools for in-scope workloads, taints and tolerations, node selectors | Shrinks audit scope: only those nodes are in the cardholder data environment |
| How do we enforce a default-deny that app teams cannot override? | Cluster-wide network guardrails | **Deploy / Runtime** → AdminNetworkPolicy (cluster-scoped, overrides namespace policies when set to Allow or Deny) and BaselineAdminNetworkPolicy (the default when nothing else matches) | The earlier openshift-security-framework repository's operationalization plan is the reference design: ANP perimeter, team NetworkPolicies inside, BANP default deny |
| Writing network policies is hard. Can you help? | Policy generation from real traffic | **Runtime** → ACS network graph generates and simulates NetworkPolicies from observed flows, one per deployment | Generated policies only cover traffic already seen; review before enforcing |
| How do we prove segmentation to an auditor? | Segmentation evidence | **Runtime** → ACS network graph (observed vs allowed). **Runtime** → Network Observability shows which policy allowed or dropped a packet. **Platform** → Compliance Operator rule requiring network policies in every namespace (CIS-OCP 5.3.2, NIST AC-4/SC-7), plus CustomRules that flag allow-all policies | Three independent views of the same truth |
| How do we control traffic leaving the cluster? | Egress control | **Deploy / Runtime** → ANP egress rules, EgressFirewall, EgressIP for a stable source address | Firewall teams love EgressIP: one known IP per tenant |
| We need hard network separation between tenants. | Network multi-tenancy | **Platform** → user-defined networks (UDN / cluster UDN) give tenants isolated networks; VLAN / localnet attachments for VMs | Covered in the earlier openshift-security-framework repository's intermediate labs and demo overlays |
| Some workloads run untrusted or sensitive code. | Stronger runtime isolation | **Runtime** → OpenShift sandboxed containers (Kata, VM-level isolation per pod). **Runtime** → confidential containers in trusted execution environments with Red Hat build of Trustee attestation (*verify platform support*) | Confidential containers protect data in use, even from the infrastructure admin |
| Is traffic between services encrypted? | In-transit encryption | **Runtime** → OpenShift Service Mesh mTLS; OVN-Kubernetes IPsec for node-to-node traffic | Network Observability can show which flows are IPsec-encrypted |
| VMs and containers share the cluster. Same rules? | Converged isolation | **Platform / Runtime** → OpenShift Virtualization VMs use the same network policy and UDN model; CIS VM extension profile in the Compliance Operator | A strong message for VMware migrations |

**Gaps.** Layer-7 inspection (WAF, IDS/IPS) and north-south perimeter firewalls come from partners or the customer's existing stack.

## Identity & Access

**Primer.** Two kinds of identities act on a cluster: **people** (admins, developers, auditors) and **workloads** (pods, pipelines, operators, AI agents). Most breaches abuse one of them: a stolen admin token, a service account with far more rights than it needs, a secret copied into a config file. The goal is least privilege for both, short-lived credentials, and a record of who did what.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| How do we plug the cluster into our corporate identity and MFA? | Federated authentication | **Platform** → OpenShift OAuth with OIDC, LDAP and other identity providers; MFA enforced at the IdP; Red Hat build of Keycloak where a broker is needed | MFA lives in the IdP, not in OpenShift |
| Who actually has cluster-admin today? | Privilege review | **Runtime** → ACS view of users, groups and service accounts with their effective permissions. **Platform** → Compliance Operator CustomRule with an allow-list for cluster-admin (example from the earlier openshift-security-framework repository example, aligned to CIS 5.1.1) | Ask how often they review this; most can't answer |
| Our service accounts have too much power. | Workload least privilege | **Deploy** → ACS policies flagging privileged service accounts and automounted tokens. **Platform** → short-lived bound service account tokens | Pairs with the SCC / restricted pod security defaults |
| Can workloads authenticate without static secrets? | Workload identity | **Runtime** → Zero Trust Workload Identity Manager (SPIFFE/SPIRE): short-lived, attested identities issued at runtime; v1.1 adds the SPIFFE Helper for legacy apps, cert-manager and Vault as upstream authorities, and Service Mesh mTLS integration | Strong story for zero trust and for agentic AI workloads |
| Where do our secrets live, and how are they rotated? | Secret lifecycle | **Runtime** → Secrets Store CSI driver and External Secrets with an external vault. **Platform** → etcd encryption for secrets at rest | Covered in the earlier openshift-security-framework repository's I6 labs |
| Would we notice if someone read our secrets or opened a shell in production? | Access monitoring | **Runtime** → ACS audit-log policies on secrets and config maps; runtime policies on `exec`, port-forward and pod attach, including `oc debug node` (ACS 4.11) | Bridges into the Threat Detection track |
| How do clusters get cloud credentials safely? | Cloud credential hygiene | **Platform** → Cloud Credential Operator modes, preferring short-lived tokens over long-lived keys | The earlier openshift-security-framework repository's CCO note gives the decision table |

**Gaps.** Privileged access management for humans (session recording, just-in-time elevation) comes from the customer's PAM tool.

## Secrets & Certificates

**Primer.** A Kubernetes Secret is only base64-encoded, not encrypted, and anyone with read access to it sees the value. Most organisations already have a vault (HashiCorp Vault, AWS Secrets Manager, Azure Key Vault) and want it to stay the source of truth. Certificates are the other half: expired certificates cause outages, and manual renewal does not scale.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| Are secrets in the cluster actually encrypted? | Encryption at rest for secrets | **Platform** → etcd encryption for secrets and other sensitive resources | Base64 is encoding, not encryption; this is a common misconception |
| Can secrets stay in our existing vault? | External secret sync | **Runtime** → External Secrets Operator for Red Hat OpenShift (GA, OpenShift 4.20+, based on upstream external-secrets) fetches, refreshes and provisions secrets from external stores | Use when the application expects a standard Kubernetes Secret |
| Can the secret avoid etcd completely? | Mounted secrets | **Runtime** → Secrets Store CSI Driver Operator mounts secrets from the external store as a volume, with automatic rotation (polls about every 2 minutes) | Use when policy says secrets must never be stored in the cluster |
| Certificates keep expiring and breaking things. | Certificate lifecycle automation | **Runtime / Platform** → cert-manager Operator for Red Hat OpenShift issues and renews x.509 certificates from ACME, Vault or an internal CA | Quick win; ties into TLS everywhere |
| Is there one place to see all this? | Secrets visibility | **Runtime** → external secrets management console plug-in showing cert-manager, External Secrets and Secrets Store CSI resources (*Tech Preview*, OpenShift 4.22) | Good demo, not yet a production claim |
| Are passwords hardcoded in our images or environment variables? | Secret exposure detection | **Deploy** → ACS policies on secrets exposed in environment variables and sensitive files | Catch it before it runs |
| Would we know who read a secret? | Secret access monitoring | **Runtime** → ACS audit-log policies on secret access. **Evidence** → API audit logs | Overlaps with Threat Detection |
| Can workloads skip secrets entirely? | Secretless authentication | **Runtime** → Zero Trust Workload Identity Manager issues short-lived SPIFFE identities | The end state for service-to-service auth |

**Gaps.** The vault itself (HSM-backed key storage, secret governance) is the customer's or a partner's; OpenShift integrates with it rather than replacing it.

## Threat Detection & Forensics

**Primer.** Prevention eventually fails, so the question becomes: how fast do we notice, how fast do we contain, and can we explain afterwards what happened? Containers help here. A container normally runs a small, predictable set of processes, so anything outside that set (a shell, a package manager, a miner) stands out. The evidence sits in three places: **process activity** inside containers, **API activity** against the cluster (audit logs), and **network activity** between workloads.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| Would we detect a cryptominer or a reverse shell? | Runtime threat detection | **Runtime** → ACS default runtime policies (categories such as Cryptocurrency Mining, Anomalous Activity, Network Tools, Package Management) | Works out of the box; tuning reduces noise |
| How do you spot "unusual" without writing rules for everything? | Behavioral baselines | **Runtime** → ACS process baselines: learn each container's processes, then lock the baseline so anything new raises a violation | Lead with this; it is the clearest container-native advantage |
| Can it stop the attack automatically? | Automated containment | **Runtime** → ACS runtime enforcement deletes pods that match a policy; **Deploy** → admission controller and sensor enforcement stop the bad workload coming back | Always start in inform mode, enforce once tuned |
| Would we know if someone opened a shell, read secrets or changed RBAC? | API activity detection | **Runtime** → ACS policies on `exec`, port-forward, pod attach and audit-log events for secrets, config maps and role bindings. **Evidence** → OpenShift API audit logs | The earlier openshift-security-framework repository's advanced audit-log lab shows detection queries |
| We had an incident. Can we reconstruct what happened? | Investigation trail | **Evidence** → ACS violation details with process arguments and ancestor processes; API audit logs for who, what, when; Network Observability flow history for who talked to whom | Retention is the usual weak point; ask how long logs are kept |
| How do alerts reach our SOC and SIEM? | Detection integration | **Evidence** → ACS notifiers (for example Splunk, syslog, generic webhook); OpenShift Logging forwards audit and infrastructure logs; Event-Driven Ansible for automated response playbooks | The SOC keeps its tools; OpenShift feeds them with context |
| Would we see lateral movement between services? | Network anomaly detection | **Runtime** → ACS network graph showing flows outside the baseline; Network Observability packet drops and network-policy events | Segmentation (previous track) is what makes anomalies visible |
| How does this map to MITRE ATT&CK? | Threat coverage mapping | **Evidence** → graph `mitigates` edges from capabilities to ATT&CK for Containers techniques, seeded from the earlier openshift-security-framework repository's CIS → MITRE mapping | Lets the SA talk to a SOC in its own language |

**Gaps.** Full packet capture, memory forensics and disk imaging of nodes are partner or customer-SOC territory. Network Observability's CLI packet capture is useful for short investigations (*verify maturity*).

## Compliance & Audit

**Primer.** Compliance means proving, to someone outside the team, that required controls are in place and stay in place. Auditors care about three things: the **requirement** (which framework, which clause), the **evidence** (a report, a log, a configuration), and **continuity** (that it was true last month too, not only on audit day). Tools can check configuration; they cannot make the organisation compliant on their own.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| Which frameworks can you check automatically? | Benchmark scanning | **Platform** → Compliance Operator profiles: CIS OpenShift, NIST 800-53 Moderate and High, PCI DSS 3.2.1 and 4.0, DISA STIG, NERC CIP, ACSC Essential Eight, BSI IT-Grundschutz, CIS and STIG VM extensions | Platform and node profiles must run together |
| Can failed checks be fixed automatically? | Automated remediation | **Platform** → Compliance Operator remediations applied on demand or automatically; node fixes roll out through MachineConfig | Node remediations reboot nodes; plan the window |
| We have requirements no benchmark covers. | Custom controls | **Platform** → TailoredProfiles to switch rules on and off and tune values; CustomRules (CEL) for organisation-specific checks | The earlier openshift-security-framework repository's Compliance Operator customization guide has worked examples |
| Is this a snapshot or continuous? | Continuous compliance | **Platform** → scheduled scans via ScanSettingBinding. **Runtime** → ACS compliance views and reports across clusters | Auditors increasingly ask for continuous evidence |
| What about the workloads, not just the platform? | Workload compliance | **Deploy / Runtime** → ACS policies (privileged containers, root user, host mounts, missing resource limits) mapped to the same control hubs | Profiles cover the platform; ACS covers what teams deploy |
| We run dozens of clusters. | Fleet compliance | **Platform** → ACM governance distributes scan settings and policies to every cluster and aggregates results, with policies annotated by standard and control | One dashboard for the auditor |
| What do I hand the auditor? | Evidence packages | **Evidence** → Compliance Operator results and raw reports, ACS compliance and vulnerability reports, API audit logs | Map each artefact to the clause it proves before the audit starts |
| How does this help with DORA, NIS2 or our local regulator? | Regulation mapping | **Evidence** → graph links from regulation controls to the same hubs (see main tab) | The platform supports technical controls; governance, risk and reporting duties stay with the customer |

**Gaps.** The Compliance Operator is not an auditor, and nothing here certifies the customer. Organisational controls (policies, training, risk management) live in the customer's GRC tooling.

## Multi-cluster Governance

**Primer.** One well-secured cluster is easy; fifty clusters across data centres, clouds and edge sites drift apart within weeks. Governance means defining security once, applying it everywhere, detecting drift, and showing the whole fleet's status in one place.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| How do we keep many clusters configured the same way? | Policy distribution | **Platform** → ACM governance: configuration policies placed on cluster sets, grouped in PolicySets | Define once on the hub, apply everywhere |
| How do we know when a cluster drifts? | Drift detection | **Platform** → ACM policies in inform mode report non-compliance with violation history; enforce mode corrects it | Start with inform; enforce what is stable |
| Can we enforce admission rules on every cluster? | Fleet admission control | **Deploy** → ACM distributes OPA Gatekeeper constraints. **Deploy** → ACS Central pushes the same security policies to every secured cluster | Gatekeeper for configuration rules, ACS for security-specific rules |
| How do we roll out the security stack itself consistently? | Security tooling as policy | **Platform** → OpenShift Platform Plus PolicySet deploys ACS, Quay and the Compliance Operator to managed clusters | A good "day 1 in a box" story |
| Can violations be fixed automatically? | Automated remediation | **Platform** → ACM enforce mode; Ansible Automation Platform integration to remediate and collect audit information | Bridges to the customer's automation team |
| Can policy live in Git with reviews? | Policy as code | **Platform** → OpenShift GitOps with ACM policies (Policy Generator) | The earlier openshift-security-framework repository's network plan is GitOps-first; same pattern |
| We also run EKS, AKS or GKE. | Cross-platform security view | **Runtime** → ACS secures supported Kubernetes distributions from the same Central; ACM manages them as clusters | Check the support matrix for each platform |

**Gaps.** Cloud account posture (IAM, storage buckets, cloud networking outside the cluster) belongs to CSPM tools.

## Platform Hardening

**Primer.** The platform is the foundation every workload trusts. OpenShift ships hardened by default: an immutable host OS (RHCOS), workloads denied root and host access unless explicitly allowed, and a managed update path. The SA's job is to explain what is already secure by default, and which knobs a regulated customer will want to tighten.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| How is the host OS protected? | Immutable, managed OS | **Platform** → RHCOS, read-only by design and updated as a whole through the cluster update process | The earlier openshift-security-framework repository's fundamentals doc tells this as a story |
| What stops a container from becoming root on the node? | Workload privilege guardrails | **Deploy** → Security Context Constraints and Pod Security Admission (restricted by default) | Explain why "it worked on my laptop" images fail, and why that is good |
| Can we restrict system calls and SELinux further? | Workload restriction profiles | **Runtime** → seccomp profiles; Security Profiles Operator to record, distribute and manage seccomp and SELinux profiles | Advanced; for high-assurance workloads |
| Would we notice if someone changed files on a node? | Host file integrity | **Platform** → File Integrity Operator (AIDE-based checks on nodes) | Common PCI and STIG requirement |
| Is the API server traffic using strong TLS? | TLS policy | **Platform** → TLS security profiles (Old, Intermediate, Modern, Custom) for the API server, ingress and kubelet | Regulators often ask for TLS 1.2+ only |
| Do we log enough at the API level? | Audit policy | **Platform** → configurable audit log policy profiles; viewing and forwarding audit logs | Balance detail against storage |
| Are the platform's own components hardened against a benchmark? | Benchmark conformance | **Platform** → Compliance Operator CIS / STIG node and platform profiles | Links to Compliance & Audit |
| How quickly do platform fixes arrive? | Platform patching | **Platform** → OpenShift update channels; node vulnerability scanning in ACS | Ask about their update cadence; it is usually the real risk |

**Gaps.** Physical and hypervisor security of the underlying infrastructure is the infrastructure provider's responsibility.

## Data Protection & Confidential Computing

**Primer.** Data exists in three states, and each needs its own protection: **in transit** (moving over the network), **at rest** (on disk), and **in use** (in memory while being processed). Encryption in transit and at rest is standard practice. Protecting data in use is newer: confidential computing runs workloads inside hardware-isolated trusted execution environments (TEEs), so even the infrastructure admin or cloud provider cannot read their memory.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| Is traffic encrypted inside the cluster? | Encryption in transit | **Runtime** → OpenShift Service Mesh mTLS between services; OVN-Kubernetes IPsec between nodes; route TLS at the edge | The earlier openshift-security-framework repository's basic lab forces HTTPS on routes |
| Which ciphers and protocols do you allow? | TLS policy | **Platform** → TLS security profiles for API server, ingress and kubelet | Same control as Platform Hardening |
| Are node disks encrypted, and who holds the keys? | Disk encryption | **Platform** → RHCOS disk encryption with TPM or network-bound disk encryption (NBDE); NBDE Tang Server Operator runs the Tang key servers | NBDE unlocks disks only on the trusted network, so a stolen disk stays locked |
| Is cluster data in etcd encrypted? | Control-plane data encryption | **Platform** → etcd encryption | Same control as Secrets & Certificates |
| Do you support FIPS? | Validated cryptography | **Platform** → FIPS mode set at install time, using FIPS-validated cryptographic modules; also supported by operators such as External Secrets | Must be chosen at install; cannot be switched on later |
| Can we protect data even from our cloud provider or admins? | Confidential containers | **Runtime** → OpenShift sandboxed containers with confidential containers (CoCo): pods run in a confidential VM inside a TEE (Intel TDX, AMD SEV-SNP); Red Hat build of Trustee provides remote attestation and key release | Platform support varies by release and cloud (*verify*); bare metal support and encrypted persistent volumes arrived in sandboxed containers 1.12 |
| How do we know the confidential environment is genuine? | Attestation | **Runtime** → Trustee attestation service verifies the TEE before releasing secrets or keys | Attestation is what turns "encrypted memory" into trust |
| Who gets to identify a workload before it receives data? | Attested workload identity | **Runtime** → Zero Trust Workload Identity Manager issues identities only after attestation | Pairs naturally with confidential computing |
| Are we ready for post-quantum cryptography? | Post-quantum key exchange; crypto agility; crypto inventory | Platform → OpenShift 4.22 negotiates hybrid X25519MLKEM768 over TLS 1.3 by default; Modern TLS profile for TLS 1.3 only. Platform → RHEL 10.1+ includes PQC in the DEFAULT crypto policy; RHEL 10.2 PQC fully supported. Evidence → Red Hat Certificate System 11 signs CAs with ML-DSA | Lead with: the platform already does hybrid key exchange; the customer's work is the inventory and long-lived secrets. Application-level crypto inventory is a gap: partner or customer tooling. Status per product: access.redhat.com/security/pqc |

**Gaps.** Data classification, DLP and database-level encryption policies come from the customer's data security stack.

## Resilience & Recovery

**Primer.** Resilience is the ability to keep operating, or recover fast, after something breaks, whether that is ransomware, a bad change or a lost data centre. Regulations such as DORA make this an explicit obligation for financial entities. On OpenShift, recovery rests on two ideas: everything that defines the platform and applications lives in Git, and the data that cannot be rebuilt is backed up somewhere the attacker cannot reach.

| Customer question | Capability | Stage → feature | Notes for the SA |
| --- | --- | --- | --- |
| If a cluster is compromised, how fast can we rebuild it? | Declarative rebuild | **Platform** → OpenShift GitOps (Argo CD) and ACM recreate configuration, policies and applications from Git | A compromised cluster is replaced, not cleaned |
| How do we back up and restore applications and their data? | Application backup | **Platform** → OpenShift API for Data Protection (OADP, based on Velero) backs up namespaces, resources and persistent volumes | Ask where backups land and who can delete them |
| Can we protect the control plane state? | Control-plane backup | **Platform** → etcd backup and restore procedures | Part of every DR runbook |
| How do we know the images we redeploy are clean? | Trusted rebuild artifacts | **Build / Deploy** → signed images (Trusted Artifact Signer) verified at admission (ACS, Conforma) | Recovery is only as good as what you restore |
| Can we survive losing a site? | Multi-site operations | **Platform** → ACM placement and application lifecycle across clusters and sites | Architecture conversation, not a single feature |
| How do we prove resilience to a regulator? | Resilience evidence | **Evidence** → documented restore tests, GitOps history, backup reports | DORA-style testing obligations sit with the customer |

**Gaps.** Immutable or air-gapped backup storage comes from the storage or backup vendor (*verify the customer's target*).

## Upstream community projects

Every capability above is built on open source. The graph should record the upstream project behind each feature: it reassures customers about transparency and lock-in, and gives the SA a way to try things in a lab.

| Product or feature | Upstream project |
| --- | --- |
| Advanced Cluster Security | StackRox |
| ACS Scanner V4, Quay vulnerability scanning | Claircore / Clair |
| Quay | Project Quay |
| Advanced Cluster Management | Open Cluster Management |
| ACM admission policies | OPA Gatekeeper |
| Trusted Artifact Signer | Sigstore (cosign, Fulcio, Rekor) |
| Trusted Profile Analyzer | Trustification, GUAC |
| Conforma | Conforma (formerly Enterprise Contract), OPA/Rego |
| Developer Hub | Backstage |
| Compliance Operator | ComplianceAsCode, OpenSCAP |
| Zero Trust Workload Identity Manager | SPIFFE / SPIRE |
| External Secrets Operator | external-secrets |
| Secrets Store CSI Driver Operator | secrets-store-csi-driver |
| cert-manager Operator | cert-manager |
| Security Profiles Operator | Security Profiles Operator (Kubernetes SIGs) |
| Sandboxed and confidential containers | Kata Containers, Confidential Containers, Trustee |
| Network Observability | NetObserv |
| AdminNetworkPolicy, UDN | OVN-Kubernetes, Kubernetes Network Policy API |
| OADP | Velero |
| OpenShift GitOps | Argo CD |
| Hardened Images | Project Hummingbird |
