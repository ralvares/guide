export const CLUSTER_SCOPED_ALL_NS_RE =
  /\boc[ \t]+get[ \t]+(?:[^\n|;&]*,)?(?:adminnetworkpolic(?:y|ies)|baselineadminnetworkpolic(?:y|ies)|clusterextensions?|clusterimagepolic(?:y|ies)|clusterissuers?|clusterrolebindings?|clusterroles?|clustersecretstores?|clusterspiffeids?|clusteruserdefinednetworks?|egressips?|flowcollectors?|imagedigestmirrorsets?|imagetagmirrorsets?|machineconfigpools?|machineconfigs?|nodes?|runtimeclass(?:es)?|scc|securitycontextconstraints?|validatingadmissionpolic(?:y|ies)|validatingadmissionpolicybindings?)(?:,[^\n|;&]*)?[ \t]+(?:[^\n|;&]*[ \t])?(?:-A|--all-namespaces)\b/i;

export const FORBIDDEN_CONTENT_PHRASES = [
  { id: 'no_ibm_sel_acronym', re: /\bIBM SEL\b/, msg: 'Use full name "IBM Secure Execution for IBM Z and LinuxONE" instead of opaque "IBM SEL"' },
  { id: 'no_trustee_coco_conflation', re: /\bTrustee Confidential Containers\b/i, msg: 'Use "OpenShift Sandboxed Containers (Confidential Containers)" paired with "Red Hat build of Trustee"' },
  { id: 'no_agentless_rhacs_vm', re: /\bagentless RHACS VM\b/i, msg: 'RHACS 5.0 VM vulnerability management on OpenShift Virtualization requires an in-guest VM agent, not agentless scanning' },
  { id: 'no_trusteeconfig_restrictive', re: /TrusteeConfig Permissive and Restrictive\b/, msg: 'TrusteeConfig spec.profileType enum is Permissive and Restricted (not Restrictive)' },
  { id: 'no_lowercase_core_bpf', re: /\bcore-bpf\b/, msg: 'RHACS Collector eBPF enum is uppercase CORE_BPF, not core-bpf' },
  { id: 'no_built_into_built_in', re: /\bBuilt into built-in\b/i, msg: 'Garbled duplicated wording "Built into built-in"' },
  { id: 'no_zero_breaking_upgrades', re: /\bZero Breaking Upgrades\b/i, msg: 'Banned absolute claim "Zero Breaking Upgrades"' },
  { id: 'no_turnkey_supply_chain_proof', re: /\bturnkey software supply-chain proof\b/i, msg: 'Banned compliance overclaim "turnkey software supply-chain proof"' },
  { id: 'no_quay_sboms', re: /\bQuay SBOMs\b/, msg: 'Red Hat Quay does not generate SBOMs (CI/CD pipelines / RHADS-SSC generate SBOMs; RHTPA stores and analyzes them)' },
  { id: 'no_sama_level_3_defined', re: /Maturity Level 3 \(Defined\)/, msg: 'Official SAMA CSF Maturity Level 3 label is "Structured and formalized", not "Defined"' },
  { id: 'no_dora_24h_from_detection', re: /24h[- ]from[- ]detection/i, msg: 'Reg. (EU) 2025/301 Art. 5 uses "24h from becoming aware", not "from detection"' },
  { id: 'no_helm_enable_secret_rotation', re: /\benableSecretRotation\b/, msg: 'Red Hat OpenShift Secrets Store CSI Operator rotates secrets automatically every 2 minutes by default via ClusterCSIDriver (do not cite upstream Helm enableSecretRotation)' },
  { id: 'no_100_percent_overclaim', re: /\b100%\s+of\b|\b100%\s+visibility into production exec\b/i, msg: 'Banned "100% of" / "100%" absolute coverage overclaim (use "Share of" or "Percentage of")' },
  { id: 'no_rhacs_3yr_els', re: /\b3-year ELS\b|\bExtended Lifecycle Support \(ELS\)/i, msg: 'RHACS 5.0 lifecycle is 24-month standard support + optional 36-month Extended Life Cycle (ELC) add-on (up to 5 years total)' },
  { id: 'no_oadp_restic_active', re: /\bOADP\)?\/Restic\b/, msg: 'OADP 1.5-1.6 on OCP 4.22/5.0 uses Kopia repository encryption (Restic is removed for active backups)' },
  { id: 'no_quay_sla_reports', re: /\bQuay\s+(?:periodic\s+)?vulnerability(?:\s+management|\s+assessment)?\s+(?:SLA|reports?)\b/i, msg: 'Red Hat Quay / Clair v4 does not track remediation SLAs or emit scheduled vulnerability reports' },
  { id: 'no_removed_rhacs_compliance_v1_pdf', re: /Compliance \(1\.0\)|\b(?:PDF\/CSV|CSV\/PDF|on-demand PDF)\s+(?:compliance|evidence|dashboard|report|export)|compliance\s+PDF\/CSV\b/i, msg: 'Legacy RHACS Compliance V1 (1.0) and its PDF dashboard export were removed in RHACS 4.11/5.0; RHACS 5.0 exports scheduled/on-demand CSV compliance and vulnerability reports' },
  { id: 'no_fabricated_ogx_name', re: /\b(?:OpenShift Gen AI Experience|Open GenAI Stack)\b/i, msg: 'Cached Red Hat OpenShift AI 3.5/3.6 docs refer to "OGX (formerly Llama Stack)" (never "OpenShift Gen AI Experience" or "Open GenAI Stack")' },
  { id: 'no_rhacs_runtime_scale_to_zero', re: /\b(?:kill(?:ing)?(?:\s+the)?\s+pod\s+or\s+scal(?:e|ing)(?:\s+the)?\s+deployment\s+to\s+zero|pod\s+deletion\s+or\s+deployment\s+scale-down|Kill Pod\s*\/\s*Scale Deployment to Zero)\b/i, msg: 'RHACS Scale to Zero is a Deploy-stage action only; Runtime process enforcement uses Kill Pod only' },
  { id: 'no_fake_rhacs_secret_policies', re: /\bAWS Access Key,\s*Private Key,\s*or Environment Variable Secret\b/, msg: 'Use real RHACS deploy-stage secret policy names (Environment Variable Contains Secret, Secret Mounted as Environment Variable, Improper Usage of Orchestrator Secrets Volume)' },
  { id: 'no_role_master_flag', re: /--role=master\b/, msg: 'Use --role=control-plane instead of deprecated --role=master in oc adm node-logs' },
  { id: 'no_cluster_scoped_all_namespaces_cli', re: CLUSTER_SCOPED_ALL_NS_RE, msg: 'Do not pass -A (--all-namespaces) to cluster-scoped Kubernetes/OpenShift CRDs' },
  { id: 'no_prometheus_flow_exporter', re: /\bPrometheus\/Kafka exporters\b/i, msg: 'NetObserv FlowCollector exporters are Kafka/IPFIX/OpenTelemetry (Prometheus scrapes aggregated metrics)' },
  { id: 'no_dil_ddil_typo', re: /Disconnected,\s*Intermittent,\s*Low-bandwidth/i, msg: 'Official DDIL expansion is "Denied, Disrupted, Intermittent, and Limited (DDIL)"' },
  { id: 'no_unqualified_mintmaker_option', re: /\bor MintMaker automatically opens\b/i, msg: 'MintMaker is an upstream Konflux service, not a verified GA downstream RHADS-SSC component' },
  { id: 'no_unqualified_tufcli_hsm_kms', re: /\btufcli(?:\s+and|\s+with)\s+HSM\/KMS\b/i, msg: 'RHTAS 1.5 PKCS#11 HSM signing for Fulcio/CTLog is Technology Preview alongside GA KMS backends' },
  { id: 'no_llama_stack_ahead_of_ga', re: /Llama Stack[^\n.]*ahead of GA/i, msg: 'Llama Stack Operator was removed from DataScienceCluster v3 in OpenShift AI 3.6 and superseded by GA OGX (formerly Llama Stack)' },
  { id: 'no_ocp_421_adminack_required', re: /\bAdminAckRequired\b/, msg: 'OpenShift 4.21 release notes do not document AdminAckRequired for ClusterImagePolicy (document Upgradeable=False and OCPBUGS-70297 oc-mirror v2 instead)' },
  { id: 'no_unsupported_conf_gpu_models', re: /\b(?:H100\/H200|Hopper\/Blackwell|Blackwell B200|H100 or B200)\b/i, msg: 'OpenShift Sandboxed Containers 1.14 / OpenShift AI 3.6 Confidential GPU Technology Preview supports NVIDIA H100 GPUs only' },
  { id: 'no_trusted_libraries_tech_preview', re: /Trusted Libraries\s*\(Tech(?:nology)?\s*Preview/i, msg: 'Red Hat Trusted Libraries 1.0 reached GA (July 2026) for Python 3.12.x manylinux wheels' },
  { id: 'no_trusted_libraries_missing_python_path', re: /packages\.redhat\.com\/trusted-libraries(?!\/python)/i, msg: 'Official Red Hat Trusted Libraries 1.0 pip index URL is https://packages.redhat.com/trusted-libraries/python/' },
  { id: 'no_rhacs5_resolves_hardened_images_vex', re: /RHACS\s*5\.0[^\n]{0,120}(?:resolves|re-introduces)[^\n]{0,80}(?:Hardened Images|VEX[^\n]{0,40}suspension)/i, msg: 'RHACS 5.0 release notes do not state that the RHACS 4.11 Project Hummingbird Hardened Images VEX gap is resolved' },
  { id: 'no_rhads_ssc_konflux_powered', re: /\bKonflux-powered\b|(?:powered downstream by Konflux|Konflux downstream)[^\n]{0,80}RHADS-SSC|RHADS-SSC[^\n]{0,80}(?:powered downstream by Konflux|Konflux downstream)/i, msg: 'Official RHADS-SSC 1.8/1.9 docs never describe RHADS-SSC or Red Hat supply-chain docs as Konflux-powered or hermetic' },
  { id: 'no_eu_seal_operator_citizenship', re: /\boperator[- ]citizenship\b|\bstaffing\/citizenship\b/i, msg: 'EU Cloud Sovereignty Framework v1.2.1 SOV-4 specifies EU-based operators and support delivered from within the EU under EU legal frameworks, not "operator citizenship"' },
  { id: 'no_hcp_mixed_node_kata', re: /combine Hosted Control Planes[^\n.]{0,80}(?:Kata|mixed-node)/i, msg: 'OSC 1.14 mixed-node clusters require x86_64 MachineConfig mode and are NOT supported on Hosted Control Planes (DaemonSet mode)' },
  { id: 'no_lightwell_lens_hcc', re: /Lightwell Lens on (?:the )?Red Hat Hybrid Cloud Console/i, msg: 'Lightwell Lens is an SBOM/manifest catalog-coverage evaluator (not described as hosted on Red Hat Hybrid Cloud Console in Lightwell Network docs)' },
  { id: 'no_rhacm5_unsupported_upgrade_warnings', re: /unsupported upgrade(?:-path)? warnings/i, msg: 'RHACM 5.0 release notes do not document "unsupported upgrade-path warnings"' },
  { id: 'no_pqc_422_default', re: /OpenShift\s+4\.22\+?(?:\s*(?:\/|or|and)\s*5\.0)?[^\n.]{0,120}(?:X25519MLKEM768|hybrid\s+post-quantum|post-quantum\s+TLS\s+1\.3)/i, msg: 'Hybrid PQC TLS 1.3 key exchange (X25519MLKEM768) is enabled by default in OpenShift 5.0 on predefined TLS profiles (not OpenShift 4.22)' },
  { id: 'no_mcp_gateway_1_0', re: /\bMCP\s+[Gg]ateway\s+1\.0\b/, msg: 'Red Hat Connectivity Link 1.5 docs refer to "MCP gateway" (no "1.0" version label; supports MCP protocol 2025-11-25 and 2026-07-28)' },
  { id: 'no_rhacs_hipaa_compliance_2', re: /(?:Compliance\s*(?:2\.0|Operator)|RHACS\s*5\.0)[^\n.]{0,100}\bHIPAA\b[^\n.]{0,60}(?:profile|benchmark|scan|support)/i, msg: 'HIPAA and NIST SP 800-190 benchmarks were removed with legacy RHACS Compliance 1.0 in RHACS 4.11/5.0' },
  { id: 'no_short_secrets_console_plugin', re: /(?<!External\s)(?<!Management\s)\bSecrets\s+Console\s+Plug-in\b/, msg: 'Use full official OpenShift name "External Secrets Management Console Plug-in"' },
  { id: 'no_internal_docs_cache_leak', re: /\bNOT_IN_CACHED_DOCS\b|\.docs-cache\b/i, msg: 'Never leak internal audit sentinels (NOT_IN_CACHED_DOCS) or local cache paths (.docs-cache) into customer-facing content' },
  { id: 'no_unverified_rhacs_rhel_only_vm', re: /\bnon-RHEL\s+(?:guest\s+)?VMs\b/i, msg: 'RHACS 5.0 VM vulnerability management docs specify an in-guest VM agent and guest OS filtering (do not assert an unverified RHEL-only exclusion)' },
  { id: 'no_unverified_keycloak_oke_matrix', re: /excluded from OpenShift Kubernetes Engine/i, msg: 'Keycloak entitlement matrix (Application Foundations / Runtimes / OKE exclusion) is not verified in cached docs; refer readers to verify subscription entitlement scope' },
  { id: 'no_csi_tmpfs_memory', re: /\b(?:into pod memory|into container memory|vault-to-pod tmpfs|in-memory pod volumes|in-memory CSI volume|temporary in-memory volumes|ephemeral memory mounts|mounted ephemerally in memory)\b/i, msg: 'OpenShift 5.0 Secrets Store CSI docs describe "CSI inline ephemeral volumes" (which do not persist after pod termination), not tmpfs/pod memory' },
  { id: 'no_secrets_plugin_422', re: /external secrets management console plug-in[^\n.]{0,60}4\.22|4\.22[–-]5\.0[^\n.]{0,60}external secrets management console plug-in/i, msg: 'External Secrets Management Console Plug-in v0.1.0 Technology Preview is documented in OpenShift 5.0 only (not 4.22)' },
  { id: 'no_openshell_kernel_level', re: /OpenShell\s+kernel-level|kernel\/VM agent sandboxing|layered kernel- and VM-enforced sandboxes/i, msg: 'OpenShift AI 3.6 docs describe OpenShell as gateway-mediated agent sandboxing over Agent Sandbox / Kubernetes compute driver, not kernel-level sandboxing' },
  { id: 'no_rhacs_sbom_generation', re: /RHACS\)?\s+generates?\s+container(?:\s+image)?\s+SBOMs|RHACS-generated\s+SBOMs|SBOMs?\s+generated(?:(?!\.\s+[A-Z])[^\n]){0,180}\bRHACS\b/i, msg: 'Cached RHACS 5.0 docs verify Technology Preview SPDX 2.3 SBOM scanning via Scanner V4 APIs, not GA SBOM generation' },
  { id: 'no_lightspeed_read_only_interactive', re: /remains read-only in interactive\s+mode/i, msg: 'OpenShift Lightspeed 2.0 Kubernetes MCP server supports both read and write operations gated by default UI HITL approval (toolsApprovalConfig.approvalType: tool_annotations)' },
  { id: 'no_lightwell_csaf', re: /Lightwell[^\n.]{0,120}\bCSAF\b/i, msg: 'Cached Red Hat Lightwell docs document CycloneDX SBOMs, SLSA L3, and VEX/OSV disclosures (not CSAF)' },
  { id: 'no_nemo_ga_since_3_4', re: /NeMo Guardrails[^\n.]{0,60}GA since 3\.4|GA since 3\.4[^\n.]{0,60}TrustyAI/i, msg: 'Cached OpenShift AI 3.5/3.6 docs do not verify "GA since 3.4" for NVIDIA NeMo Guardrails' },
  { id: 'no_enterprisecontractpolicy_crd', re: /\boc\s+get\s+enterprisecontractpolicy\b|\bEnterpriseContractPolicy\b/, msg: 'RHADS-SSC 1.9 / Conforma 0.7 policies live in Git repos and run via ec CLI / Tekton tasks (EnterpriseContractPolicy is an upstream Konflux CRD)' },
  { id: 'no_rhacs_risk_priority_sort', re: /sort by Risk Priority/i, msg: 'Sorting by Risk Priority is deprecated in RHACS 5.0 in favor of Risk Score' },
  { id: 'no_kmip_unverified', re: /\bKMIP\b/, msg: 'KMIP is not documented in cached OpenShift / ESO / Trustee / RHCS docs' },
  { id: 'no_volsync_unverified', re: /\bVolSync\b/i, msg: 'VolSync is not a verified portfolio resilience feature (OADP 1.3+ uses built-in Kopia Data Mover)' },
  { id: 'no_pci_dss_4_0_1_co_profile', re: /\bPCI DSS 4\.0\/4\.0\.1\b/, msg: 'Compliance Operator ships PCI DSS 4.0 profiles (ocp4-pci-dss-4-0 / ocp4-pci-dss-node-4-0), not 4.0.1' },
  { id: 'no_mend_renovate_branding', re: /\bMend Renovate\b/i, msg: 'Cached Lightwell docs refer to Renovate (third-party), not Mend Renovate' },
  { id: 'no_dora_art_12_5_backup_segregation', re: /DORA\s+Art\.\s*12\(5\)[^\n.]{0,80}(?:backup|segregated)/i, msg: 'DORA physically and logically segregated backup restoration systems are mandated in Art. 12(3) (Art. 12(5) covers CSD secondary processing sites)' },
  { id: 'no_cip_008_r4_1_1hour_timeline', re: /R4\.1\s+reporting[^\n.]{0,80}1\s+hour/i, msg: 'NERC CIP-008-6 1-hour / next-calendar-day initial reporting timelines are in Requirement R4.2 (R4.1 defines minimum report attributes)' },
  { id: 'no_rox_plaintext_hyphen_typo', re: /\bROX-PLAINTEXT_ENDPOINTS\b/, msg: 'RHACS Central environment variable uses underscore ROX_PLAINTEXT_ENDPOINTS (not hyphen ROX-PLAINTEXT_ENDPOINTS)' },
  { id: 'no_fips_mode_setup_rhel10', re: /\bfips-mode-setup\b/, msg: 'fips-mode-setup was removed in RHEL 10 / RHCOS 10.2 (OpenShift 5.0 default); use update-crypto-policies --show and /proc/sys/crypto/fips_enabled' },
  { id: 'no_cosign_v2_fulcio_rekor_env', re: /\b(?:COSIGN_FULCIO_URL|COSIGN_REKOR_URL)\b/, msg: 'RHTAS 1.5 uses Cosign v3 TUF signing_config (cosign initialize --mirror ... --root .../1.root.json --root-checksum ...) + COSIGN_OIDC_CLIENT_ID rather than legacy v2 COSIGN_FULCIO_URL / COSIGN_REKOR_URL' },
  { id: 'no_loki_35_day_rotation', re: /\b35-day\s+(?:internal\s+)?certificate\s+rotation\b/i, msg: 'OpenShift Logging 6.7 (RFE-8485) rotates Loki Operator certificates when 35 days of validity remain (ahead of <30-day alerts), not on a 35-day rotation interval' },
  { id: 'no_netobserv_ga_policy_drops', re: /(?:pod flow visibility|eBPF packet flows) and policy drops/i, msg: 'Network Observability GA opt-in PacketDrop tracks kernel packet drops only; OVN network-policy allow/deny event attribution (NetworkEvents / OVNObservability) is Technology Preview only' },
  { id: 'no_csi_cloud_kms', re: /Secrets Store (?:Container Storage Interface \(CSI\)|CSI) Driver[^\n.]{0,140}\bcloud KMS\b|\bcloud (?:Key Management Service \(KMS\)|KMS)\b[^\n.]{0,140}(?:External Secrets Operator|Secrets Store (?:Container Storage Interface \(CSI\)|CSI) Driver|apps pull secrets)|\bcloud KMS platforms\s*\([^)]*(?:Secrets Manager|HashiCorp Vault)|external Vault\/KMS\s*\(connected via|Preserves existing Vault\/KMS|\bcloud KMS\/Secrets Managers\b/i, msg: 'External Secrets Operator and Secrets Store CSI Driver integrate with cloud secret managers (AWS Secrets Manager / Parameter Store, Azure Key Vault, Google Secret Manager, IBM Cloud Secrets Manager) and HashiCorp Vault, not cloud KMS' },
  { id: 'no_stale_eu_ai_act_high_risk_2026', re: /Art\.\s*6\(1\)\s+embedded\s+high-risk\s+AI\s+2027-08-02|General\s+application\s+2026-08-02\s*·\s*Art\.\s*6\(1\)/i, msg: 'Digital Omnibus on AI (Regulation (EU) 2026/1744, in force July 27, 2026) postponed Annex III High-Risk AI to 2027-12-02 and Annex I (Art. 6(1)) embedded High-Risk AI to 2028-08-02' },
  { id: 'no_psa_restricted_by_default', re: /by default via[^\n.]{0,80}restricted Pod Security Admission/i, msg: 'OpenShift denies root by default via restricted SCCs; Pod Security Admission globally enforces privileged and restricted PSA enforcement remains Technology Preview' },
  { id: 'no_exclusively_fips_validated', re: /exclusively on FIPS-validated cryptographic modules/i, msg: 'OpenShift FIPS mode uses RHEL cryptographic libraries submitted to NIST for FIPS 140-2/140-3 validation (including Modules In Process) and OCP 5.0 documents TLS FIPS caveats' },
  { id: 'no_rhacs_v1_standalone_compliance', re: /Red Hat Advanced Cluster Security \(RHACS\) evaluates workload-level compliance across clusters|Still needed:\s*OpenShift host\/control-plane CIS\/STIG benchmark scanning \(Compliance Operator\)/i, msg: 'RHACS Compliance V1 was removed in 4.11/5.0; RHACS Compliance (2.0) orchestrates OpenShift Compliance Operator benchmark scans rather than scanning workloads standalone without Compliance Operator' },
  { id: 'no_uncached_lightwell_plus_rhlw', re: /\+rhlw\b|PEP 440[^\n.]{0,30}rhlw/i, msg: 'Cached Lightwell docs verify .rhlw-00001 / .rhlw-00002 (and -nxxxx for Predisclosure novel builds); do not assert uncached +rhlw / PEP 440 suffix claims' },
  { id: 'no_satisfy_regulatory_mandates', re: /to satisfy[^\n.]{0,60}regulatory mandates/i, msg: 'Avoid overclaiming that tooling alone "satisfies regulatory mandates" (use "support evidence requirements under regulatory mandates")' },
  { id: 'no_databases_etcd_encryption', re: /disks\/databases\s*[—-]\s*protected by disk & etcd encryption/i, msg: 'Kubernetes etcd encryption covers Secrets, ConfigMaps, Routes, and OAuth tokens only — not application databases or persistent volumes' },
  { id: 'no_rhacm_placement_rules', re: /\bplacement rules\b/i, msg: 'RHACM deprecated PlacementRule in favor of label-based Placement bindings (do not say "placement rules")' },
  { id: 'no_rhacs_compliance_dashboard_active', re: /\bfleet-wide compliance dashboards?\b/i, msg: 'RHACS Compliance V1 Dashboard was removed in RHACS 4.11/5.0; image-signature checks report in centralized policy violation views' },
  { id: 'no_model_transparency_go_ga', re: /model-transparency-go\s*\(GA\)|model-transparency-go\s+Reaches\s+GA/i, msg: 'RHTAS 1.5 Secure guide marks CLI-based AI/ML model signing/verification Technology Preview only (do not label model-transparency-go GA)' },
  { id: 'no_ztwim_ga_since_1_0', re: /Zero Trust Workload Identity Manager[^\n.]{0,40}GA since 1\.0/i, msg: 'Zero Trust Workload Identity Manager reached GA in 0.1.0 (June 16, 2025); 1.0.0 added SPIRE federation and PostgreSQL production persistence' },
  { id: 'no_satisfies_strict_policies', re: /\bSatisfies strict policies\b/i, msg: 'Avoid absolute compliance overclaim "Satisfies strict policies" (use "Helps support strict policies")' },
  { id: 'no_security_in_a_box_overclaim', re: /\bsecurity in a box\b|ships with the full security stack from day one/i, msg: 'Avoid overclaiming opt-in GitOps/RHACM onboarding as "security in a box" or "ships with the full security stack from day one"' },
  { id: 'no_nonexistent_overview_tab', re: /\bon the Overview tab\b/i, msg: 'TrackPage has no "Overview tab" (tabs are 1. Learn the basics, 2. Customer Q&A, 3. Pitch & objections, 4. Show & prove); point readers to "in the Portfolio"' },
  { id: 'no_gitops_ensures_match', re: /OpenShift GitOps[^\n.]{0,30}continuously ensures live clusters match Git/i, msg: 'Avoid "ensures" overclaim; opt-in OpenShift GitOps reconciles explicitly tracked manifests when automated sync and self-heal are enabled per Application' },
  { id: 'no_onboard_full_security_stack', re: /onboard newly provisioned clusters with the full security stack/i, msg: 'Avoid overclaiming "full security stack" — RHACM PolicySets deploy configured, entitled operators/policies only (external SIEM/HSM/WAF/PAM/GRC remain customer-owned)' },
  { id: 'no_automatically_signed_compliant_path', re: /automatically the signed, compliant path/i, msg: 'Avoid overclaiming golden-path templates as "automatically the signed, compliant path" (Conforma blocking gates, RHDH RBAC, and audit governance still require explicit configuration)' },
  { id: 'no_blocks_bad_registries_natively', re: /blocks bad registries natively/i, msg: 'OpenShift allowedRegistries / blockedRegistries is an opt-in Day-2 configuration (not blocking registries by default)' },
  { id: 'no_git_history_proves_cluster_match', re: /Git history proves every cluster matches/i, msg: 'Git history proves approved configuration in Git only — live cluster compliance requires pairing Git history with live Argo CD sync status and policy reporting' },
  { id: 'no_tuf_kms_delegation', re: /CA and TUF root key custody in enterprise KMS/i, msg: 'RHTAS 1.5 KMS key delegation covers Fulcio, Rekor, and Timestamp Authority (TSA); TUF uses Go-based tufcli production signing backends' },
  { id: 'no_cntr_os_000020_omits_kubelet', re: /CNTR-OS-000020[^\n.]{0,140}without also inspecting KubeletConfig TLS|NOT[^\n.]{0,60}KubeletConfig TLS/i, msg: 'DISA STIG CNTR-OS-000020 explicitly checks kubeletconfigs TLS alongside API server and Ingress Controller (ocp4-kubelet-configure-tls-cipher-suites)' },
  { id: 'no_oadp_automated_etcd', re: /automated etcd and (?:persistent-volume backups via )?(?:OADP|OpenShift API for Data Protection)/i, msg: 'OADP does not back up etcd (and native automated etcd backups are Technology Preview only); separate externally scheduled etcd snapshots from OADP app/PV backups' },
  { id: 'no_satisfy_fips_requirements', re: /to satisfy FIPS 140/i, msg: 'Avoid absolute compliance overclaim "to satisfy FIPS 140" (use "to help support FIPS 140 key-custody requirements")' },
  { id: 'no_pipelines_already_automates', re: /Included OpenShift Pipelines already automates/i, msg: 'OpenShift Pipelines is an opt-in included operator and Tekton Chains signing requires explicit configuration' },
  { id: 'no_gitops_unqualified_continuous', re: /OpenShift GitOps\s*\(Argo CD(?:,\s*included operator)?\)\s+continuously reconciles/i, msg: 'OpenShift GitOps is an opt-in included Operator and automated sync/selfHeal are opt-in per Argo CD Application' },
  { id: 'no_compliance_operator_continuous', re: /Compliance Operator(?:\s*\(included operator\))?[^\n.,]{0,80}\bcontinuous(?:ly)?\b|\bcontinuously\b[^\n.,]{0,80}Compliance Operator|remediations on demand or continuously|continuous\s+(?:platform\s+(?:scans?|evidence)|benchmark\s+evidence|Compliance Operator)|benchmark compliance drift continuously/i, msg: 'Compliance Operator is an opt-in included Operator running scheduled scans/remediations once installed and configured via ScanSettingBindings (not continuous/continuously)' },
  { id: 'no_agent_sandbox_bundled_inside_osc', re: /Sandboxed Containers(?:\s+1\.14)?(?:\s*\((?:Kata(?:\s+VMs)?|kata RuntimeClass|with)|\s+with Kata)\s+(?:and\s+)?Agent Sandbox/i, msg: 'Red Hat build of Agent Sandbox is a separate opt-in Operator (disabled by default until enabled) under the OpenShift Sandboxed Containers umbrella' },
  { id: 'no_hcp_only_two_profiles', re: /on Hosted Control Planes,\s+only ocp4-cis and ocp4-pci-dss are supported/i, msg: 'Qualify as self-managed Hosted Control Planes management clusters (Technology Preview); ROSA HCP worker nodes additionally support node profiles across 7 benchmarks' },
  { id: 'no_gitops_can_already_reconcile', re: /OpenShift GitOps\s*\(Argo CD\)\s+can already reconcile/i, msg: 'OpenShift GitOps is an opt-in included Operator with opt-in automated sync/selfHeal per Application' },
  { id: 'no_pipelines_records_without_optin', re: /(?<!opt-in )Included OpenShift Pipelines records how every artifact was built/i, msg: 'OpenShift Pipelines is an opt-in included Operator requiring Tekton Chains signing configuration' },
  { id: 'no_truncated_logging_roles', re: /cluster-logging-application-view,\s*infrastructure-view,\s*or\s*audit-view/i, msg: 'Use full OpenShift Logging ClusterRole names: cluster-logging-application-view, cluster-logging-infrastructure-view, cluster-logging-audit-view' },
  { id: 'no_remediation_always_human_reviewed', re: /Remediation is always opt-in and human-reviewed/i, msg: 'Compliance Operator remediation is off by default and opt-in, but built-in default-auto-apply can apply remediations automatically if chosen — never claim it is "always human-reviewed"' },
  { id: 'no_never_becomes_data_breach', re: /never becomes a data breach/i, msg: 'Avoid absolute zero-breach guarantees ("never becomes a data breach") — use "reduces blast radius and helps prevent"' },
  { id: 'no_automates_compliance_signoff', re: /Automates release compliance sign-off/i, msg: 'Policy engines automate technical release-gate verification and audit evidence, not formal GRC compliance sign-off' },
  { id: 'no_from_ever_running', re: /from ever running in production/i, msg: 'Avoid absolute universal guarantees ("from ever running in production") — scope admission verification to configured registry policies' },
  { id: 'no_prevents_upstream_malware', re: /prevents upstream malware or build-time tampering from entering/i, msg: 'Use "helps guard against / reduces exposure to upstream malware or build-time tampering in curated packages" rather than absolute prevention' },
  { id: 'no_stops_container_escapes', re: /Blocking root by default is what stops container escapes/i, msg: 'Non-root SCCs shrink blast radius and help prevent privilege-escalation container escapes (cannot guarantee against kernel zero-days)' },
  { id: 'no_logging_netobserv_stream_natively', re: /OpenShift Logging and Network Observability stream[^\n.]{0,60}natively/i, msg: 'OpenShift Logging and Network Observability are opt-in included Operators requiring ClusterLogForwarder and FlowCollector exporter configuration' },
  { id: 'no_hardened_images_supported_footprint', re: /hardened images[^\n.]{0,60}supported footprint/i, msg: 'Red Hat Hardened Images is a no-subscription catalog; do not promise "supported footprint" without telling readers to verify commercial support terms with Red Hat' },
  { id: 'no_active_database_encryption_status', re: /active database encryption status/i, msg: 'Qualify as opt-in cluster secret-store (etcd) encryption for Kubernetes Secrets — never unqualified "database encryption status"' },
  { id: 'no_tamper_proof_overclaim', re: /(?<!not\s)\btamper-proof\b/i, msg: 'Avoid unnegated "tamper-proof" absolute claims — use "tamper-evident" or "hardware-isolated"' },
  { id: 'no_government_validated_crypto', re: /\bgovernment-validated cryptography\b/i, msg: 'Use "RHEL cryptographic libraries submitted to NIST for FIPS validation (confirm current CMVP status and TLS caveats)" rather than blanket "government-validated cryptography"' },
  { id: 'no_rhtpa_indexes_running_images', re: /RHTPA\)?\s+continuously index(?:es)?\s+every running image/i, msg: 'RHTPA indexes ingested SBOMs against CVE/VEX advisories — it does not watch live running images across clusters (RHACS tracks live running images)' },
  { id: 'no_continuous_cis_pci_nist_scans', re: /continuous CIS,\s*PCI DSS,\s*and NIST platform benchmark scans/i, msg: 'Compliance Operator runs scheduled (not continuous) platform benchmark scans once installed and configured via ScanSettingBindings' },
  { id: 'no_vm_udn_no_layer3', re: /OpenShift Virtualization supports Layer2 and[^\n.]{0,30}only,\s*not Layer3/i, msg: 'OpenShift 5.0 UDN supports both Layer2 and Layer3 segments for pods and VMs (Layer2 is preferred for VM persistent IPs and live migration)' },
  { id: 'no_policydependencies_crd', re: /\bPolicyDependencies\b/, msg: 'RHACM has no CRD named PolicyDependencies — use plain-English "policy dependencies" alongside real CRDs PolicyGenerator and PolicyAutomation' },
  { id: 'no_blocking_host_escape', re: /by blocking host escape/i, msg: 'Avoid absolute prevention claims ("by blocking host escape") — use "by hardening isolation against host escape"' },
  { id: 'no_read_only_immutable_host_os', re: /a read-only,\s*immutable host OS/i, msg: 'Qualify RHCOS as an immutable host OS with a read-only core filesystem (/usr), since /etc and /var remain writable' },
  { id: 'no_eliminates_secrets_in_git', re: /Eliminates secrets committed in Git/i, msg: 'ESO removes the need to commit secrets in Git (it does not scan or block Git commits; pair with upstream Git secret scanning)' },
  { id: 'no_syncsecret_helm_key', re: /\bsyncSecret\b/, msg: 'syncSecret is an upstream Helm chart key; OpenShift Secrets Store CSI Driver documents Kubernetes Secret syncing via SecretProviderClass spec.secretObjects only' },
  { id: 'no_built_in_admission_image_sig', re: /\b(?:built-in|opt-in)(?:\s+OpenShift)?\s+admission(?:\s+image)?\s+signature\s+(?:checks|policies)\b|ClusterImagePolicy\s+or\s+RHACS\s+Admission\s+Controller\s+for\s+(?:cluster-side\s+)?admission\s+enforcement/i, msg: 'Built-in OpenShift ClusterImagePolicy/ImagePolicy verifies image signatures in CRI-O at image pull time on worker nodes (not Kubernetes API admission; optional RHACS Admission Controller handles API admission)' },
  { id: 'no_quantum_proof_overclaim', re: /\bquantum-proof\b/i, msg: 'Use "quantum-resistant" / "post-quantum" rather than absolute "quantum-proof"' },
  { id: 'no_prevents_credential_leaks', re: /Prevents credential leaks without manual manifest reviews/i, msg: 'Admission/deploy policies catch plaintext credentials in Kubernetes deployment manifests only (pair with Git and image-layer secret scanners)' },
  { id: 'no_recreate_exact_approved_state', re: /recreate the exact approved state automatically/i, msg: 'OpenShift GitOps reconciles explicitly tracked Kubernetes manifests when automated sync is enabled (PVs, databases, and external secrets are restored separately)' },
  { id: 'no_anp_dns_name_conflation', re: /DNS-name[^\n.]{0,45}\(EgressFirewall,\s*AdminNetworkPolicy\s+egress\b/i, msg: 'Separate per-namespace EgressFirewall (L3/L4 CIDR and DNS-name rules) from cluster-scoped AdminNetworkPolicy egress (no FQDN/DNS-name peer matching)' },
  { id: 'no_uncached_tier1_compliance_dates', re: /IT-Grundschutz\+\+|BSI-Standard 300-1|\bNIS2UmsuCG\b|Release 5\.2\.0\s+on\s+August 27, 2025|\bCIP-003-11\b|FERC Order No\. 907|released August 6, 2025/i, msg: 'Do not cite uncached external compliance release/amendment dates in Tier-1 reviewed files without syncing their official primary PDFs into .docs-cache/ and binding them in docs/evidence-map.yaml' },
  { id: 'no_eso_eliminates_static_credentials', re: /eliminate static[^\n.]{0,55}External Secrets Operator/i, msg: 'ESO syncs vault-managed credentials into Kubernetes Secrets (it does not eliminate static credentials; ZTWIM eliminates static service-to-service credentials)' },
  { id: 'no_signed_rhacs_offline_bundles', re: /\bsigned\s+(?:offline\s+)?(?:scanner|vulnerability)\s+bundles\b/i, msg: 'RHACS offline Scanner vulnerability definition bundles (scanner-vuln-updates.zip) are not documented as cryptographically signed in RHACS 5.0 docs' },
  { id: 'no_uncached_gcc_policy_v2', re: /National Cloud Security Policy v2\.0|CBUAE Sovereign Financial Cloud|\bHaseen\b/i, msg: 'Do not cite uncached GCC policy versions, sub-titles, or reporting portals in Tier-1 reviewed files without caching their official primary PDFs in .docs-cache/' },
  { id: 'no_keycloak_postgres_only_db', re: /external relational database on a supported PostgreSQL version/i, msg: 'Keycloak supports a list of external relational databases (use "on a supported database version (for example, a supported PostgreSQL version)")' },
  { id: 'no_rhdh_scorecard_remains_tp', re: /(?:keeps Scorecard plugins? in|Scorecard plugin remains) Technology Preview/i, msg: 'In RHDH 2.1, the Scorecard plugin newly moves from Developer Preview to Technology Preview (do not say "keeps" or "remains")' },
  { id: 'no_builtin_hyok_hsm_integration', re: /built-in cluster monitoring for in-country observability,\s*and customer-owned HYOK\/HSM integration/i, msg: 'Customer-owned HSM-backed vault integration uses opt-in included operators (ESO / Secrets Store CSI) or optional add-ons; built-in etcd external KMS v2 is Technology Preview (Vault Enterprise only)' },
  { id: 'no_spo_alongside_default_restricted_scc', re: /custom\s+seccomp\s+and\s+SELinux[^\n.]{0,45}alongside\s+default\s+(?:built-in\s+)?restricted\s+non-root\s+SCCs/i, msg: 'Recording or applying custom SPO seccomp/SELinux profiles requires scoped custom/elevated SCC and Pod Security Admission permissions (default restricted-v2/v3 SCCs disallow custom SELinux/seccomp policies)' },
  { id: 'no_rhacs_container_node_only_scan', re: /\(RHACS\)\s+and\s+Quay\s+(?:scan|cover|update)\s+(?:internal\s+)?container(?:\/node|\s+(?:images\s+)?and\s+(?:Red Hat Enterprise Linux CoreOS \(RHCOS\)\s+)?node)[^\n.]{0,35}only\b/i, msg: 'RHACS 5.0 also includes GA vulnerability scanning for OpenShift Virtualization VMs via an in-guest VM agent (do not say RHACS scans container images and RHCOS nodes only)' },
];

export function lintShellCli(cmd) {
  const errors = [];
  if (!cmd || typeof cmd !== 'string') return errors;
  if (/oc\s+run\b[^\n]*--(requests|limits)\b/.test(cmd)) {
    errors.push('Uses removed oc run --requests/--limits flag (removed in K8s 1.24)');
  }
  if (/oc\s+auth\s+can-i\b[^\n]*\bpods\/log\b/.test(cmd)) {
    errors.push('Uses pods/log instead of pods --subresource=log');
  }
  if (/oc\s+set\s+volume\b[^\n]*--secret-name/.test(cmd) && !/--type=secret/.test(cmd)) {
    errors.push('oc set volume --secret-name is missing --type=secret');
  }
  if (/oc\s+(run|exec)\b[^\n]*--\s*whoami\b/.test(cmd)) {
    errors.push('Runs whoami inside container (fails under restricted-v2 arbitrary UID; use id)');
  }
  if (/oc\s+get\s+etcd\s+cluster\b[^\n]*@\.type=="Available"/.test(cmd)) {
    errors.push('etcd/cluster has no bare Available condition; use EtcdMembersAvailable or StaticPodsAvailable');
  }
  if (/node-role\.kubernetes\.io\/master\b|--role=master\b/.test(cmd)) {
    errors.push('Uses deprecated master node role label/--role=master (use control-plane)');
  }
  if (/oc\s+get\s+nodes\b[^\n]*-o\s+name\b[\s\S]*oc\s+adm\s+node-logs\b/.test(cmd)) {
    errors.push('Passes node/<name> from -o name into oc adm node-logs (use -o jsonpath bare node names)');
  }
  if (CLUSTER_SCOPED_ALL_NS_RE.test(cmd)) {
    errors.push('Passes -A/--all-namespaces to a cluster-scoped Kubernetes/OpenShift resource (split cluster-scoped and namespaced oc get calls)');
  }
  if (/\boc[ \t]+get[ \t]+[^\n|;&]*releaseplanadmission\b/i.test(cmd)) {
    errors.push('Queries upstream Konflux ReleasePlanAdmission CRD not installed by RHADS-SSC 1.9');
  }
  if (/openssl\s+s_client\b/.test(cmd) && !/-servername\b/.test(cmd)) {
    errors.push('openssl s_client omits -servername SNI flag');
  }
  if (/(?<!['"])custom-columns=[^\s'"]*\[\*\]/.test(cmd)) {
    errors.push('Unquoted [*] glob in custom-columns breaks in zsh (quote the custom-columns value)');
  }
  return errors;
}

export const NARRATIVE_SPEC_DUPLICATION_RULES = [
  {
    id: 'rh_product_version_pin',
    re: /\b(?:OpenShift(?:\s+(?:Container Platform|AI|Sandboxed Containers|GitOps|Logging|Pipelines|Service Mesh|Lightspeed|Virtualization))?|OCP|RHOAI|RHACS|RHACM|Quay|OSC|Trustee|RHADS-SSC|Conforma|RHTPA|RHTAS|Keycloak|RHCS|Lightspeed|Connectivity Link|RHCL|OADP|Trusted Libraries|Agent Sandbox|Compliance Operator|Developer Hub|RHDH)\)?\s+(?:v?\d+\.\d+|4\.x)\b|\b(?:GA\s+)?since\s+(?:(?:OpenShift|OCP|RHACS|RHACM|Quay|OADP|RHOAI|OSC)\s+)?\d+\.\d+\b|\b(?:removed|deprecated|introduced|added)\s+in\s+(?:[A-Za-z]+\s+)?\d+\.\d+\b/gi,
    msg: 'Do not hardcode Red Hat product version pins in durable narrative files (capabilities, tracks, non-whats-new Q&As, gaps, compliance hubs/regulations/controls, glossary, durable topics, unversioned resources); version specs live exclusively in content/portfolio/ and render live in the UI',
  },
  {
    id: 'duplicated_preview_tag',
    re: /\b(?:Technology|Tech|Developer|Dev)\s+Preview\b/gi,
    msg: 'Do not hand-type Technology/Tech/Developer/Dev Preview labels in durable narrative files; maturity badges and support boundaries render live from content/portfolio/<product>/features/*.yaml',
  },
  {
    id: 'duplicated_cr_bug_spec',
    re: /\b(?:TechPreviewNoUpgrade|OCPBUGS-\d+|CONNLINK-\d+|RHSA-\d{4}:\d+|KATA-\d+|MissingDependency|DATA_MODEL_CACHE_CONFIG|IS_ALLOWED_WORKFLOW_ID|FEATURE_ROBOT_API_TOKENS|attestationTokenVerificationSpec|toolsApprovalConfig|userDataCollection|introspectionEnabled|OVNObservability|NemoGuardrails\.spec\.MCPGatewayConfig)\b/g,
    msg: 'Do not copy internal CR flags, FeatureGates, or bug IDs into durable narrative files; keep them in single-owner content/portfolio/ files',
  },
];

export const VENDOR_NEUTRAL_CONCEPT_FORBIDDEN_RE =
  /\b(OpenShift|Red Hat|RHEL|RHACS|RHACM|Quay|Keycloak|RHTAS|RHTPA|Lightwell|Conforma|Konflux|Compliance Operator|Network Observability|NetObserv|File Integrity Operator|Security Profiles Operator|External Secrets Operator|OADP|Trustee|ZTWIM|Lightspeed|Developer Hub|RHDH|Connectivity Link|Kuadrant|Trusted Libraries|Hardened Images|RHADS-SSC|RHCS|RHDA|OpenShell|TrustyAI|OVN(?:-Kubernetes)?|Security Context Constraints|SCCs?|Validated,\s*Remediated,\s*and\s*Predisclosure)\b/i;

export function findNarrativeSpecDuplications(text) {
  const hits = [];
  if (!text || typeof text !== 'string') return hits;
  // Normalize wrapped YAML newlines/indentation so multi-line phrases cannot bypass Pillar 8
  const normalized = text.replace(/\s+/g, ' ');
  for (const rule of NARRATIVE_SPEC_DUPLICATION_RULES) {
    const matches = normalized.match(rule.re);
    if (matches && matches.length > 0) {
      hits.push({ id: rule.id, samples: [...new Set(matches)], msg: rule.msg });
    }
  }
  return hits;
}
