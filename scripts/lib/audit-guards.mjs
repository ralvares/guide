export const CLUSTER_SCOPED_ALL_NS_RE =
  /\boc[ \t]+get[ \t]+(?:[^\n|;&]*,)?(?:adminnetworkpolic(?:y|ies)|baselineadminnetworkpolic(?:y|ies)|clusterextensions?|clusterimagepolic(?:y|ies)|clusterissuers?|clusterrolebindings?|clusterroles?|clustersecretstores?|clusterspiffeids?|clusteruserdefinednetworks?|egressips?|flowcollectors?|imagedigestmirrorsets?|imagetagmirrorsets?|machineconfigpools?|machineconfigs?|nodes?|runtimeclass(?:es)?|scc|securitycontextconstraints?|validatingadmissionpolic(?:y|ies)|validatingadmissionpolicybindings?)(?:,[^\n|;&]*)?[ \t]+(?:[^\n|;&]*[ \t])?(?:-A|--all-namespaces)\b/i;

export const FORBIDDEN_CONTENT_PHRASES = [
  { id: 'no_ibm_sel_acronym', re: /\bIBM SEL\b/, msg: 'Use full name "IBM Secure Execution for IBM Z and LinuxONE" instead of opaque "IBM SEL"' },
  { id: 'no_trustee_coco_conflation', re: /\bTrustee Confidential Containers\b/i, msg: 'Use "OpenShift Sandboxed Containers (Confidential Containers)" paired with "Red Hat build of Trustee"' },
  { id: 'no_agentless_rhacs_vm', re: /\bagentless RHACS VM\b/i, msg: 'RHACS 5.0 RHEL VM scanning uses the roxagent guest VM agent over vsock, not agentless scanning' },
  { id: 'no_trusteeconfig_restrictive', re: /TrusteeConfig Permissive and Restrictive\b/, msg: 'TrusteeConfig spec.profileType enum is Permissive and Restricted (not Restrictive)' },
  { id: 'no_lowercase_core_bpf', re: /\bcore-bpf\b/, msg: 'RHACS Collector eBPF enum is uppercase CORE_BPF, not core-bpf' },
  { id: 'no_built_into_built_in', re: /\bBuilt into built-in\b/i, msg: 'Garbled duplicated wording "Built into built-in"' },
  { id: 'no_zero_breaking_upgrades', re: /\bZero Breaking Upgrades\b/i, msg: 'Banned absolute claim "Zero Breaking Upgrades"' },
  { id: 'no_turnkey_supply_chain_proof', re: /\bturnkey software supply-chain proof\b/i, msg: 'Banned compliance overclaim "turnkey software supply-chain proof"' },
  { id: 'no_quay_sboms', re: /\bQuay SBOMs\b/, msg: 'Red Hat Quay does not generate SBOMs (CI/RHACS generate SBOMs; RHTPA analyzes them)' },
  { id: 'no_sama_level_3_defined', re: /Maturity Level 3 \(Defined\)/, msg: 'Official SAMA CSF Maturity Level 3 label is "Structured and formalized", not "Defined"' },
  { id: 'no_dora_24h_from_detection', re: /24h[- ]from[- ]detection/i, msg: 'Reg. (EU) 2025/301 Art. 5 uses "24h from becoming aware", not "from detection"' },
  { id: 'no_helm_enable_secret_rotation', re: /\benableSecretRotation\b/, msg: 'Red Hat OpenShift Secrets Store CSI Operator rotates secrets automatically every 2 minutes by default via ClusterCSIDriver (do not cite upstream Helm enableSecretRotation)' },
  { id: 'no_100_percent_overclaim', re: /\b100%\s+of\s+(?:control-plane API|production clusters|production MCP|deployed AI|autonomous AI|external inference)|\b100%\s+visibility into production exec\b/i, msg: 'Banned "100%" absolute coverage overclaim' },
  { id: 'no_rhacs_3yr_els', re: /\b3-year ELS\b|\bExtended Lifecycle Support \(ELS\)/i, msg: 'RHACS 5.0 lifecycle is 24-month standard support + optional 36-month Extended Life Cycle (ELC) add-on (up to 5 years total)' },
  { id: 'no_oadp_restic_active', re: /\bOADP\)?\/Restic\b/, msg: 'OADP 1.5-1.6 on OCP 4.22/5.0 uses Kopia repository encryption (Restic is removed for active backups)' },
  { id: 'no_quay_sla_reports', re: /\bQuay\s+(?:periodic\s+)?vulnerability(?:\s+management|\s+assessment)?\s+(?:SLA|reports?)\b/i, msg: 'Red Hat Quay / Clair v4 does not track remediation SLAs or emit scheduled vulnerability reports' },
  { id: 'no_removed_rhacs_compliance_v1_pdf', re: /Compliance \(1\.0\)|\b(?:PDF\/CSV|CSV\/PDF|on-demand PDF)\s+(?:compliance|evidence|dashboard|report|export)|compliance\s+PDF\/CSV\b/i, msg: 'Legacy RHACS Compliance V1 (1.0) and its PDF dashboard export were removed in RHACS 4.11/5.0; RHACS 5.0 exports scheduled/on-demand CSV compliance and vulnerability reports' },
  { id: 'no_fabricated_ogx_name', re: /\bOpenShift Gen AI Experience\b/i, msg: 'Official Red Hat OpenShift AI 3.6 expansion for OGX is "Open GenAI Stack (OGX)", not "OpenShift Gen AI Experience"' },
  { id: 'no_rhacs_runtime_scale_to_zero', re: /\b(?:kill(?:ing)?(?:\s+the)?\s+pod\s+or\s+scal(?:e|ing)(?:\s+the)?\s+deployment\s+to\s+zero|pod\s+deletion\s+or\s+deployment\s+scale-down|Kill Pod\s*\/\s*Scale Deployment to Zero)\b/i, msg: 'RHACS Scale to Zero is a Deploy-stage action only; Runtime process enforcement uses Kill Pod only' },
  { id: 'no_fake_rhacs_secret_policies', re: /\bAWS Access Key,\s*Private Key,\s*or Environment Variable Secret\b/, msg: 'Use real RHACS deploy-stage secret policy names (Environment Variable Contains Secret, Secret Mounted as Environment Variable, Improper Usage of Orchestrator Secrets Volume)' },
  { id: 'no_role_master_flag', re: /--role=master\b/, msg: 'Use --role=control-plane instead of deprecated --role=master in oc adm node-logs' },
  { id: 'no_cluster_scoped_all_namespaces_cli', re: CLUSTER_SCOPED_ALL_NS_RE, msg: 'Do not pass -A (--all-namespaces) to cluster-scoped Kubernetes/OpenShift CRDs' },
  { id: 'no_prometheus_flow_exporter', re: /\bPrometheus\/Kafka exporters\b/i, msg: 'NetObserv FlowCollector exporters are Kafka/IPFIX/OpenTelemetry (Prometheus scrapes aggregated metrics)' },
  { id: 'no_dil_ddil_typo', re: /Disconnected,\s*Intermittent,\s*Low-bandwidth/i, msg: 'Official DDIL expansion is "Denied, Disrupted, Intermittent, and Limited (DDIL)"' },
  { id: 'no_unqualified_mintmaker_option', re: /\bor MintMaker automatically opens\b/i, msg: 'MintMaker is an upstream Konflux service, not a verified GA downstream RHADS-SSC component' },
  { id: 'no_unqualified_tufcli_hsm_kms', re: /\btufcli(?:\s+and|\s+with)\s+HSM\/KMS\b/i, msg: 'RHTAS 1.5 PKCS#11 HSM signing for Fulcio/CTLog is Technology Preview alongside GA KMS backends' },
  { id: 'no_llama_stack_ahead_of_ga', re: /Llama Stack[^\n.]*ahead of GA/i, msg: 'Llama Stack Operator was removed in OpenShift AI 3.6 and superseded by GA Open GenAI Stack (OGX)' },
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
