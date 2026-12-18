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
  { id: 'no_100_percent_overclaim', re: /\b100%\s+of\s+(?:control-plane API|production clusters|production MCP|deployed AI|autonomous AI|external inference)|\b100%\s+visibility into production exec\b/i, msg: 'Banned "100%" absolute coverage overclaim' },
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
  { id: 'no_pci_dss_4_0_1_co_profile', re: /\bPCI DSS 4\.0\/4\.0\.1\b/, msg: 'Compliance Operator ships PCI DSS 4.0 profiles (ocp4-pci-dss-4-0 / rhcos4-pci-dss-4-0), not 4.0.1' },
  { id: 'no_mend_renovate_branding', re: /\bMend Renovate\b/i, msg: 'Cached Lightwell docs refer to Renovate (third-party), not Mend Renovate' },
  { id: 'no_dora_art_12_5_backup_segregation', re: /DORA\s+Art\.\s*12\(5\)[^\n.]{0,80}(?:backup|segregated)/i, msg: 'DORA physically and logically segregated backup restoration systems are mandated in Art. 12(3) (Art. 12(5) covers CSD secondary processing sites)' },
  { id: 'no_cip_008_r4_1_1hour_timeline', re: /R4\.1\s+reporting[^\n.]{0,80}1\s+hour/i, msg: 'NERC CIP-008-6 1-hour / next-calendar-day initial reporting timelines are in Requirement R4.2 (R4.1 defines minimum report attributes)' },
  { id: 'no_rox_plaintext_hyphen_typo', re: /\bROX-PLAINTEXT_ENDPOINTS\b/, msg: 'RHACS Central environment variable uses underscore ROX_PLAINTEXT_ENDPOINTS (not hyphen ROX-PLAINTEXT_ENDPOINTS)' },
  { id: 'no_fips_mode_setup_rhel10', re: /\bfips-mode-setup\b/, msg: 'fips-mode-setup was removed in RHEL 10 / RHCOS 10.2 (OpenShift 5.0 default); use update-crypto-policies --show and /proc/sys/crypto/fips_enabled' },
  { id: 'no_cosign_v2_fulcio_rekor_env', re: /\b(?:COSIGN_FULCIO_URL|COSIGN_REKOR_URL)\b/, msg: 'RHTAS 1.5 uses Cosign v3 TUF signing_config (cosign initialize --mirror ... --root .../1.root.json --root-checksum ...) + COSIGN_OIDC_CLIENT_ID rather than legacy v2 COSIGN_FULCIO_URL / COSIGN_REKOR_URL' },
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
    msg: 'Do not hardcode Red Hat product version pins in durable narrative files (capabilities, tracks, non-whats-new Q&As, gaps, glossary, durable topics, unversioned resources); version specs live exclusively in content/portfolio/ and render live in the UI',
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
