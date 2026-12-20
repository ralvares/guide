import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import MiniSearch from 'minisearch';
import { buildData } from './build-data.mjs';
import { parseStrictYaml, walkYamlFiles } from './lib/yaml-loader.mjs';
import {
  FORBIDDEN_CONTENT_PHRASES,
  VENDOR_NEUTRAL_CONCEPT_FORBIDDEN_RE,
  findNarrativeSpecDuplications,
  lintShellCli,
} from './lib/audit-guards.mjs';
import {
  MANIFEST_REL_PATH,
  formatCachedMarkdown,
  isValidPdfBuffer,
  normalizePdfText,
  parseFrontmatter,
  resolveCacheRelPath,
  validateUpstreamManifest,
} from './lib/docs-cache.mjs';
import { quoteExistsInDoc, verifyEvidenceMap } from './lib/evidence.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUILT_SCHEMAS_DIR = path.join(ROOT, 'schemas', 'built');

const GOLDEN_FIXED_NOW = new Date('2026-12-16T00:00:00.000Z');
const GOLDEN_FIXED_META = {
  built: '2026-12-16T00:00:00.000Z',
  commit: 'golden0',
  repoUrl: 'https://github.com/example/security-prep-kit',
  branch: 'main',
};

function walkJsonFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  function walk(curr) {
    for (const entry of fs.readdirSync(curr, { withFileTypes: true })) {
      const full = path.join(curr, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.json')) out.push(full);
    }
  }
  walk(dir);
  return out.sort();
}

function schemaForBuiltJson(rel) {
  if (rel === 'meta.json') return 'meta.schema.json';
  if (rel === 'catalog.json') return 'catalog.schema.json';
  if (rel === 'today.json') return 'today.schema.json';
  if (rel === 'glossary.json') return 'glossary-page.schema.json';
  if (rel === 'resources.json') return 'resources-page.schema.json';
  if (rel === 'portfolio.json') return 'portfolio.schema.json';
  if (rel === 'flashcards.json') return 'flashcards.schema.json';
  if (rel === 'labs.json') return 'labs-page.schema.json';
  if (rel === 'graph.json') return 'graph.schema.json';
  if (rel === 'search-index.json') return null; // MiniSearch serialized index
  if (rel.startsWith('tracks/')) return 'track-page.schema.json';
  if (rel.startsWith('news/')) return 'news-page.schema.json';
  if (rel.startsWith('topics/')) return 'topic-page.schema.json';
  if (rel.startsWith('cves/')) return 'cve-page.schema.json';
  if (rel.startsWith('controls/')) return 'framework-page.schema.json';
  if (rel.startsWith('regulations/')) return 'regulation-region-page.schema.json';
  if (rel.startsWith('products/')) return 'product-page.schema.json';
  if (rel.startsWith('capabilities/')) return 'capability-page.schema.json';
  if (rel.startsWith('demos/')) return 'demo-page.schema.json';
  if (rel.startsWith('pages/')) return 'markdown-page.schema.json';
  throw new Error(`No built schema mapped for output file: ${rel}`);
}

function validateBuiltDir(dataDir) {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const cache = new Map();
  const files = walkJsonFiles(dataDir);
  let checked = 0;

  for (const full of files) {
    const rel = path.relative(dataDir, full).split(path.sep).join('/');
    const schemaName = schemaForBuiltJson(rel);
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));

    if (rel === 'search-index.json') {
      // Verify MiniSearch can reload the serialized index cleanly
      const idx = MiniSearch.loadJSON(JSON.stringify(data), {
        fields: ['title', 'aliases', 'tags', 'text'],
        storeFields: ['title', 'type', 'route', 'official_url', 'segments', 'text'],
      });
      if (idx.documentCount === 0) {
        throw new Error('search-index.json contains 0 documents');
      }
      checked++;
      continue;
    }

    if (!cache.has(schemaName)) {
      const s = JSON.parse(fs.readFileSync(path.join(BUILT_SCHEMAS_DIR, schemaName), 'utf8'));
      cache.set(schemaName, ajv.compile(s));
    }
    const validate = cache.get(schemaName);
    if (!validate(data)) {
      throw new Error(`Built JSON schema failure in ${rel} (${schemaName}): ${JSON.stringify(validate.errors, null, 2)}`);
    }
    checked++;
  }
  return checked;
}

function runGoldenTests() {
  const goldenInputContent = path.join(ROOT, 'tests', 'golden', 'input', 'content');
  const goldenInputImported = path.join(ROOT, 'tests', 'golden', 'input', 'imported');
  const goldenExpectedDir = path.join(ROOT, 'tests', 'golden', 'expected');

  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-golden-'));
  try {
    buildData({
      contentDir: goldenInputContent,
      importedDir: goldenInputImported,
      outDir: tmpOut,
      now: GOLDEN_FIXED_NOW,
      fixedMeta: GOLDEN_FIXED_META,
      checkIssueForm: false,
      pretty: true,
      quiet: true,
    });
    validateBuiltDir(tmpOut);

    const expectedFiles = walkJsonFiles(goldenExpectedDir);
    if (expectedFiles.length === 0) {
      throw new Error('No golden expected JSON files found in tests/golden/expected/');
    }
    for (const expFull of expectedFiles) {
      const rel = path.relative(goldenExpectedDir, expFull).split(path.sep).join('/');
      const actualFull = path.join(tmpOut, rel);
      if (!fs.existsSync(actualFull)) {
        throw new Error(`Golden test missing output file: ${rel}`);
      }
      const expText = fs.readFileSync(expFull, 'utf8');
      const actText = fs.readFileSync(actualFull, 'utf8');
      if (expText !== actText) {
        throw new Error(`Golden test mismatch in ${rel}.\nExpected length: ${expText.length}, Actual length: ${actText.length}`);
      }
    }
    console.log(`PASS golden tests (${expectedFiles.length} exact JSON snapshots matched).`);
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
}

function runSwapDataTest() {
  const swapContent = path.join(ROOT, 'tests', 'swap-fixtures', 'content');
  const swapImported = path.join(ROOT, 'tests', 'swap-fixtures', 'imported');
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-swap-'));
  try {
    buildData({
      contentDir: swapContent,
      importedDir: swapImported,
      outDir: tmpOut,
      now: GOLDEN_FIXED_NOW,
      fixedMeta: GOLDEN_FIXED_META,
      checkIssueForm: false,
      pretty: true,
      quiet: true,
    });
    const checked = validateBuiltDir(tmpOut);

    // Assert second fixture set contents
    const catalog = JSON.parse(fs.readFileSync(path.join(tmpOut, 'catalog.json'), 'utf8'));
    if (!catalog.tracks.some((t) => t.id === 'alt-vulnerability-management' && t.name.startsWith('Alt '))) {
      throw new Error('Swap test failed: alt-vulnerability-management missing from catalog');
    }
    if (fs.existsSync(path.join(tmpOut, 'demos', 'scc-non-root.json')) || fs.existsSync(path.join(tmpOut, 'demos', 'alt-scc-non-root.json'))) {
      throw new Error('Swap test failed: removed demo scc-non-root still exists');
    }
    if (fs.existsSync(path.join(tmpOut, 'demos', 'pqc-hybrid-key-exchange.json')) || fs.existsSync(path.join(tmpOut, 'demos', 'alt-pqc-hybrid-key-exchange.json'))) {
      throw new Error('Swap test failed: removed demo pqc-hybrid-key-exchange still exists');
    }
    if (!fs.existsSync(path.join(tmpOut, 'demos', 'alt-extra-demo.json'))) {
      throw new Error('Swap test failed: added demo alt-extra-demo missing');
    }
    if (!fs.existsSync(path.join(tmpOut, 'cves', 'CVE-2026-99999.json'))) {
      throw new Error('Swap test failed: alt CVE-2026-99999 missing');
    }
    console.log(`PASS swap fixture build & schema check (${checked} JSON files validated).`);
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
}

function runCodeScan() {
  // Collect fixture IDs & display names from content/ (excluding vocab keys & strings < 6 chars)
  const contentDir = path.join(ROOT, 'content');
  const forbidden = new Set();

  for (const full of walkYamlFiles(contentDir)) {
    const rel = path.relative(contentDir, full).split(path.sep).join('/');
    if (rel.startsWith('_vocab/') || rel === 'pulse/_sources.yaml' || rel === 'proof/manual-rules.yaml') continue;
    const parsed = parseStrictYaml(full);
    if (!parsed.data || Array.isArray(parsed.data)) continue;

    // Collect specific entity display names & IDs (tracks, segments, audiences, demos, products, CVEs)
    const addToken = (val) => {
      if (typeof val !== 'string') return;
      const trimmed = val.trim();
      if (trimmed.length >= 6) forbidden.add(trimmed);
    };

    const basename = path.basename(rel, '.yaml');
    if (
      rel.startsWith('people/segments/') ||
      rel.startsWith('people/audiences/') ||
      rel.startsWith('proof/') ||
      rel.startsWith('pulse/cves/') ||
      rel.startsWith('use-cases/') ||
      rel.startsWith('portfolio/')
    ) {
      if (basename !== '_track' && basename !== '_product' && basename !== 'releases' && basename !== 'cross-industry') {
        addToken(basename);
      }
      if (basename === '_track' || basename === '_product') {
        const folderId = rel.split('/')[1];
        addToken(folderId);
      }
      addToken(parsed.data.name);
      addToken(parsed.data.title);
      addToken(parsed.data.quote);
    }
  }

  // Scan site/src/ except strings.ts and types/generated.ts
  const srcDir = path.join(ROOT, 'site', 'src');
  const violations = [];
  function walkSrc(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkSrc(full);
      } else if (entry.isFile() && /\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const rel = path.relative(srcDir, full).split(path.sep).join('/');
        if (rel === 'strings.ts' || rel === 'types/generated.ts') continue;
        const text = fs.readFileSync(full, 'utf8');
        for (const token of forbidden) {
          if (text.includes(token)) {
            violations.push(`site/src/${rel} contains content string "${token}"`);
          }
        }
      }
    }
  }
  walkSrc(srcDir);

  if (violations.length > 0) {
    for (const v of violations) console.error(`CODE SCAN ERROR: ${v}`);
    throw new Error(`Code scan failed with ${violations.length} violation(s).`);
  }
  console.log(`PASS code scan (${forbidden.size} fixture tokens checked against site/src/).`);
}

function runGuardSelfTests(dataDir) {
  // 1. Verify every forbidden content phrase guard actually catches a real bad string
  const badSamples = {
    no_ibm_sel_acronym: 'IBM SEL on IBM Z',
    no_trustee_coco_conflation: 'Trustee Confidential Containers',
    no_agentless_rhacs_vm: 'agentless RHACS VM scanning',
    no_trusteeconfig_restrictive: 'TrusteeConfig Permissive and Restrictive',
    no_lowercase_core_bpf: 'Collector core-bpf',
    no_built_into_built_in: 'Built into built-in OpenShift',
    no_zero_breaking_upgrades: 'Zero Breaking Upgrades guaranteed',
    no_turnkey_supply_chain_proof: 'turnkey software supply-chain proof',
    no_quay_sboms: 'Quay SBOMs generated on push',
    no_sama_level_3_defined: 'Maturity Level 3 (Defined)',
    no_dora_24h_from_detection: '24h from detection',
    no_helm_enable_secret_rotation: 'enableSecretRotation=true',
    no_100_percent_overclaim: '100% of production clusters enforcing',
    no_rhacs_3yr_els: '3-year ELS lifecycle',
    no_oadp_restic_active: 'OADP/Restic encryption',
    no_quay_sla_reports: 'Quay periodic vulnerability assessment reports',
    no_removed_rhacs_compliance_v1_pdf: 'Compliance (1.0) on-demand PDF compliance report',
    no_fabricated_ogx_name: 'OpenShift Gen AI Experience (OGX)',
    no_rhacs_runtime_scale_to_zero: 'killing the pod or scaling the deployment to zero',
    no_fake_rhacs_secret_policies: 'AWS Access Key, Private Key, or Environment Variable Secret',
    no_role_master_flag: 'oc adm node-logs --role=master --path=kube-apiserver/audit.log',
    no_cluster_scoped_all_namespaces_cli: 'oc get clusterissuers,issuers -A',
    no_prometheus_flow_exporter: 'Prometheus/Kafka exporters',
    no_dil_ddil_typo: 'Disconnected, Intermittent, Low-bandwidth links',
    no_unqualified_mintmaker_option: 'Mend Renovate or MintMaker automatically opens PRs',
    no_unqualified_tufcli_hsm_kms: 'PQC-ready tufcli with HSM/KMS backends',
    no_llama_stack_ahead_of_ga: 'evaluate unified Llama Stack agent workflows ahead of GA',
    no_ocp_421_adminack_required: 'pre-upgrade AdminAckRequired checks when mirrored signatures are absent',
    no_unsupported_conf_gpu_models: 'NVIDIA Hopper/Blackwell Confidential GPUs',
    no_trusted_libraries_tech_preview: 'Red Hat Trusted Libraries (Technology Preview)',
    no_trusted_libraries_missing_python_path: 'packages.redhat.com/trusted-libraries',
    no_rhacs5_resolves_hardened_images_vex: 'RHACS 5.0 resolves the temporary RHACS 4.11 VEX suspension for Red Hat Hardened Images',
    no_rhads_ssc_konflux_powered: 'Konflux-powered Red Hat Advanced Developer Suite (RHADS-SSC)',
    no_eu_seal_operator_citizenship: 'EU operator citizenship required by SOV-4',
    no_hcp_mixed_node_kata: 'combine Hosted Control Planes isolation with selective Kata VM worker nodes',
    no_lightwell_lens_hcc: 'Lightwell Lens on Red Hat Hybrid Cloud Console',
    no_rhacm5_unsupported_upgrade_warnings: 'surfaces unsupported upgrade-path warnings',
    no_pqc_422_default: 'OpenShift 4.22+ and 5.0 negotiate X25519MLKEM768 hybrid post-quantum TLS 1.3 by default',
    no_mcp_gateway_1_0: 'Red Hat Connectivity Link 1.5 delivers GA MCP Gateway 1.0',
    no_rhacs_hipaa_compliance_2: 'RHACS 5.0 Compliance 2.0 supports HIPAA benchmark profiles',
    no_short_secrets_console_plugin: 'Enable the Secrets Console Plug-in for visibility',
    no_internal_docs_cache_leak: 'Details are not cached locally in .docs-cache/ (NOT_IN_CACHED_DOCS)',
    no_unverified_rhacs_rhel_only_vm: 'non-RHEL guest VMs remain out of scope for RHACS 5.0',
    no_unverified_keycloak_oke_matrix: 'Keycloak is excluded from OpenShift Kubernetes Engine [OKE]',
    no_csi_tmpfs_memory: 'Secrets Store CSI mounts secrets straight into pod memory via vault-to-pod tmpfs',
    no_secrets_plugin_422: 'OpenShift 4.22–5.0 includes the external secrets management console plug-in',
    no_openshell_kernel_level: 'OpenShell kernel-level agent sandboxing blocks syscalls',
    no_rhacs_sbom_generation: 'Optional Red Hat Advanced Cluster Security (RHACS) generates container image SBOMs directly',
    no_lightspeed_read_only_interactive: 'Lightspeed remains read-only in interactive mode',
    no_lightwell_csaf: 'Lightwell Network delivers CycloneDX SBOMs and CSAF VEX advisories',
    no_nemo_ga_since_3_4: 'NVIDIA NeMo Guardrails (GA since 3.4, managed via TrustyAI)',
    no_enterprisecontractpolicy_crd: 'oc get enterprisecontractpolicy -A',
    no_rhacs_risk_priority_sort: 'RHACS console -> Risk -> sort by Risk Priority',
    no_kmip_unverified: 'Integrate your HSM via KMIP and PKCS#11',
    no_volsync_unverified: 'Use VolSync cross-site replication with OADP',
    no_pci_dss_4_0_1_co_profile: 'Compliance Operator profiles cover PCI DSS 4.0/4.0.1',
    no_mend_renovate_branding: 'Use Mend Renovate presets for Lightwell updates',
    no_dora_art_12_5_backup_segregation: 'DORA Art. 12(5) requires backup restoration systems physically and logically segregated',
    no_cip_008_r4_1_1hour_timeline: 'Mandatory R4.1 reporting of Reportable Cyber Security Incidents within 1 hour',
    no_rox_plaintext_hyphen_typo: 'Deprecated ROX-PLAINTEXT_ENDPOINTS in RHACS 4.11',
    no_fips_mode_setup_rhel10: 'Run oc debug node -- chroot /host fips-mode-setup --check on OCP 5.0',
    no_cosign_v2_fulcio_rekor_env: 'Export COSIGN_FULCIO_URL and COSIGN_REKOR_URL for private RHTAS 1.5',
    no_loki_35_day_rotation: 'Loki AWS S3 VPC endpoint validation with 35-day internal certificate rotation',
    no_netobserv_ga_policy_drops: 'Network Observability Operator gives you live kernel-level pod flow visibility and policy drops',
    no_csi_cloud_kms: 'Secrets Store CSI Driver mounts secrets ephemerally supporting Vault, cloud KMS, and CyberArk Conjur',
    no_stale_eu_ai_act_high_risk_2026: 'General application 2026-08-02 · Art. 6(1) embedded high-risk AI 2027-08-02',
    no_psa_restricted_by_default: 'Deny root execution by default via platform pod-security guardrails and restricted Pod Security Admission',
    no_exclusively_fips_validated: 'Operate clusters exclusively on FIPS-validated cryptographic modules selected at install time',
    no_rhacs_v1_standalone_compliance: 'Red Hat Advanced Cluster Security (RHACS) evaluates workload-level compliance across clusters',
    no_uncached_lightwell_plus_rhlw: 'Lightwell publishes PEP 440 +rhlw.1 local identifiers for PyPI',
    no_satisfy_regulatory_mandates: 'Store SBOMs to satisfy customer supplier questionnaires and regulatory mandates like EU CRA.',
    no_databases_etcd_encryption: 'At Rest (saved on disks/databases — protected by disk & etcd encryption)',
    no_rhacm_placement_rules: 'Add RHACM when you need central policy rollups, placement rules, and governance.',
    no_rhacs_compliance_dashboard_active: 'RHACS adds CI checks via roxctl and fleet-wide compliance dashboards.',
    no_model_transparency_go_ga: 'tufcli Replaces tuftool & model-transparency-go Reaches GA (OMS v1.0)',
    no_ztwim_ga_since_1_0: 'Zero Trust Workload Identity Manager (GA since 1.0.0; v1.1.1 in OCP 5.0 docs)',
    no_satisfies_strict_policies: 'Satisfies strict policies forbidding sensitive credentials from touching etcd.',
    no_security_in_a_box_overclaim: 'Repeatable day-1 security in a box.',
    no_nonexistent_overview_tab: 'check the feature card on the Overview tab or Portfolio',
    no_gitops_ensures_match: 'OpenShift GitOps (Argo CD) continuously ensures live clusters match Git and heals drift.',
    no_onboard_full_security_stack: 'automatically onboard newly provisioned clusters with the full security stack',
    no_automatically_signed_compliant_path: 'so the fastest path for developers is automatically the signed, compliant path',
    no_blocks_bad_registries_natively: 'OpenShift blocks bad registries natively.',
    no_git_history_proves_cluster_match: 'Git history proves every cluster matches approved baselines.',
    no_tuf_kms_delegation: 'centralizing CA and TUF root key custody in enterprise KMS backends',
    no_cntr_os_000020_omits_kubelet: 'verify API server and ingress TLS profiles only, NOT route re-encrypt, KubeletConfig TLS, or east-west mTLS.',
    no_oadp_automated_etcd: 'Still needed: automated etcd and persistent-volume backups via OpenShift API for Data Protection (OADP).',
    no_satisfy_fips_requirements: 'PKCS#11 signing to satisfy FIPS 140-2 and FIPS 140-3 requirements.',
    no_pipelines_already_automates: 'Included OpenShift Pipelines already automates CI builds and provenance.',
    no_gitops_unqualified_continuous: 'OpenShift GitOps (Argo CD) continuously reconciles cluster and app configuration from Git.',
    no_compliance_operator_continuous: 'Compliance Operator continuously checks host OS and OpenShift cluster benchmarks.',
    no_agent_sandbox_bundled_inside_osc: 'included OpenShift Sandboxed Containers (Kata and Agent Sandbox)',
    no_hcp_only_two_profiles: 'on Hosted Control Planes, only ocp4-cis and ocp4-pci-dss are supported.',
    no_gitops_can_already_reconcile: 'Included Red Hat OpenShift GitOps (Argo CD) can already reconcile declarative manifests.',
    no_pipelines_records_without_optin: 'Included OpenShift Pipelines records how every artifact was built.',
    no_truncated_logging_roles: 'requires cluster-logging-application-view, infrastructure-view, or audit-view roles.',
    no_remediation_always_human_reviewed: 'Remediation is always opt-in and human-reviewed.',
    no_never_becomes_data_breach: 'RHACS runtime detection so one component flaw never becomes a data breach.',
    no_automates_compliance_signoff: 'Automates release compliance sign-off.',
    no_from_ever_running: 'Prevents unauthorized or tampered images from ever running in production clusters.',
    no_prevents_upstream_malware: 'prevents upstream malware or build-time tampering from entering enterprise Python workloads.',
    no_stops_container_escapes: 'Blocking root by default is what stops container escapes.',
    no_logging_netobserv_stream_natively: 'included OpenShift Logging and Network Observability stream audit and flow logs natively.',
    no_hardened_images_supported_footprint: 'step up to hardened images where you need the leanest supported footprint.',
    no_active_database_encryption_status: 'Show auditors active database encryption status and certificate renewals.',
    no_tamper_proof_overclaim: 'Level 3 proves the factory line was sealed and tamper-proof.',
    no_government_validated_crypto: 'run OpenShift and supported operators on government-validated cryptography.',
    no_rhtpa_indexes_running_images: 'optional RHACS and Red Hat Trusted Profile Analyzer (RHTPA) continuously index every running image.',
    no_continuous_cis_pci_nist_scans: 'for continuous CIS, PCI DSS, and NIST platform benchmark scans, see the Compliance & Audit track.',
    no_vm_udn_no_layer3: 'OpenShift Virtualization supports Layer2 and Localnet topologies only, not Layer3.',
    no_policydependencies_crd: 'externally deployed policies lack PolicyDependencies, PolicyGenerator, and PolicyAutomation.',
    no_blocking_host_escape: 'Contains blast radius by blocking host escape.',
    no_read_only_immutable_host_os: 'starts secure by default: a read-only, immutable host OS.',
    no_eliminates_secrets_in_git: 'Eliminates secrets committed in Git or copied manually.',
    no_syncsecret_helm_key: 'Kubernetes Secret syncing (syncSecret / secretObjects) is enabled.',
    no_built_in_admission_image_sig: 'Built-in OpenShift admission signature policies prove nobody swapped the image.',
    no_quantum_proof_overclaim: 'Like exchanging a shared padlock inside a quantum-proof puzzle box.',
    no_prevents_credential_leaks: 'Prevents credential leaks without manual manifest reviews.',
    no_recreate_exact_approved_state: 'let OpenShift GitOps recreate the exact approved state automatically.',
    no_anp_dns_name_conflation: 'opt-in per-namespace L3/L4 CIDR and DNS-name outbound destination restrictions (EgressFirewall, AdminNetworkPolicy egress — not L7/URL filtering).',
    no_uncached_tier1_compliance_dates: 'NIST also issued SP 800-53 Release 5.2.0 on August 27, 2025 adding SA-15(13).',
    no_eso_eliminates_static_credentials: 'eliminate static API credentials across distributed sites via External Secrets Operator (ESO).',
    no_signed_rhacs_offline_bundles: 'RHACS in offline mode using signed offline vulnerability bundles.',
    no_uncached_gcc_policy_v2: 'UAE National Cloud Security Policy v2.0 and Haseen reporting.',
    no_keycloak_postgres_only_db: 'Production deployments require a customer-managed external relational database on a supported PostgreSQL version.',
    no_rhdh_scorecard_remains_tp: 'The Scorecard plugin remains Technology Preview in RHDH 2.1.',
    no_builtin_hyok_hsm_integration: 'built-in cluster monitoring for in-country observability, and customer-owned HYOK/HSM integration; plus opt-in included operators.',
    no_spo_alongside_default_restricted_scc: 'distributes custom seccomp and SELinux profiles alongside default built-in restricted non-root SCCs.',
    no_rhacs_container_node_only_scan: 'optional Red Hat Advanced Cluster Security (RHACS) and Quay cover container/node scanning only.',
  };
  for (const rule of FORBIDDEN_CONTENT_PHRASES) {
    const sample = badSamples[rule.id];
    if (!sample) throw new Error(`Missing unit-test sample for audit guard "${rule.id}"`);
    if (!rule.re.test(sample)) {
      throw new Error(`Audit guard "${rule.id}" failed to catch negative sample: "${sample}"`);
    }
  }
  const rhacsSbomRule = FORBIDDEN_CONTENT_PHRASES.find((r) => r.id === 'no_rhacs_sbom_generation');
  if (!rhacsSbomRule?.re.test('SPDX SBOMs generated in CI/CD (e.g., OpenShift Pipelines or Red Hat Advanced Cluster Security (RHACS))')) {
    throw new Error('Audit guard "no_rhacs_sbom_generation" failed to catch parenthetical CI/CD SBOM generation mention');
  }

  // 2. Verify OpenShift 5.0 CLI/CRD linter catches bad commands and accepts split valid commands
  const badCommands = [
    'oc get clusterissuers,issuers -A',
    'oc get clusteruserdefinednetworks -A',
    'oc get secretstore,clustersecretstore -A',
    'oc get adminnetworkpolicy,networkpolicy -A',
    'oc adm node-logs --role=master --path=kube-apiserver/audit.log',
    'oc get enterprisecontractpolicy,releaseplanadmission -A',
    'oc run foo --image=ubi9 --limits=cpu=100m',
    'oc auth can-i get pods/log',
    'oc set volume deploy/app --add --secret-name=my-secret --mount-path=/etc/secret',
    'oc exec deploy/app -- whoami',
    `oc get etcd cluster -o jsonpath='{.status.conditions[?(@.type=="Available")].status}'`,
    'oc get nodes -o name | xargs -I{} oc adm node-logs {} --path=audit.log',
    'openssl s_client -connect api.example.com:6443',
    'oc get pods -o custom-columns=NAME:.metadata.name,IMG:.spec.containers[*].image',
  ];
  for (const cmd of badCommands) {
    if (lintShellCli(cmd).length === 0) {
      throw new Error(`CLI linter failed to reject invalid command: "${cmd}"`);
    }
  }
  const goodCommands = [
    'oc get adminnetworkpolicy\noc get networkpolicy -A',
    'oc get clusterissuers || true\noc get issuers -A || true',
    'oc adm node-logs --role=control-plane --path=kube-apiserver/audit.log',
  ];
  for (const cmd of goodCommands) {
    const errs = lintShellCli(cmd);
    if (errs.length > 0) {
      throw new Error(`CLI linter false-positived on valid command "${cmd}": ${errs.join('; ')}`);
    }
  }

  // 3. Verify compiled regulation blueprint feature objects expose product_id (not dead product)
  const euReg = JSON.parse(fs.readFileSync(path.join(dataDir, 'regulations', 'eu.json'), 'utf8'));
  const aiAct = (euReg.regulations ?? []).find((r) => r.id === 'eu/eu-ai-act');
  const aiProducts = new Set();
  for (const hd of aiAct?.hub_details ?? []) {
    const bp = hd.compliance_blueprint ?? {};
    for (const cap of [...(bp.platform_capabilities ?? []), ...(bp.addon_capabilities ?? [])]) {
      for (const f of cap.features ?? []) aiProducts.add(f.product_id);
    }
  }
  if (!aiProducts.has('openshift-ai') || !aiProducts.has('connectivity-link')) {
    throw new Error(`Compiled eu/eu-ai-act blueprint missing expected product_id fields (found: ${[...aiProducts].join(', ')})`);
  }

  // 4. Verify Pillar 8 anti-duplication guard catches Red Hat version pins / preview tags / CR flags and allows external standards
  const badNarrative = [
    'OpenShift 5.0 enables X25519MLKEM768 by default.',
    'RHACS (RHACS) 5.0 introduces Technology Preview SPDX scanning.',
    'Monitor RHCL MissingDependency and TechPreviewNoUpgrade flags.',
    'AI workflows in Technology\n      Preview across clusters.',
    'Red Hat Connectivity\n  Link 1.5 adds gateway auth in Dev Preview.',
  ];
  for (const s of badNarrative) {
    if (findNarrativeSpecDuplications(s).length === 0) {
      throw new Error(`Pillar 8 anti-duplication guard failed to catch: "${s}"`);
    }
  }
  const goodNarrative = [
    'Supports PCI DSS 4.0.1, ISO 27001:2022, TLS 1.3, OAuth 2.0, SAML 2.0, FIPS 140-3, ML-DSA (FIPS 204), SPDX 2.3, CycloneDX 1.6, and Python 3.12.',
    'Optional Red Hat Advanced Cluster Security (RHACS) ranks runtime risk while OpenShift enforces non-root SCCs by default.',
  ];
  for (const s of goodNarrative) {
    const hits = findNarrativeSpecDuplications(s);
    if (hits.length > 0) {
      throw new Error(`Pillar 8 anti-duplication guard false-positived on "${s}": ${hits.map((h) => h.id).join(', ')}`);
    }
  }
  // 5. Verify vendor-neutral capability.concept guard catches included-operator / add-on product names & proprietary APIs
  for (const badConcept of [
    'Combine included Compliance Operator benchmark scans across clusters.',
    'Check the Network Observability feature card for OVN policy-event tracking.',
    'Enforce non-root workloads via Security Context Constraints (SCCs).',
    'Consume signed Validated, Remediated, and Predisclosure repositories.',
  ]) {
    if (!VENDOR_NEUTRAL_CONCEPT_FORBIDDEN_RE.test(badConcept)) {
      throw new Error(`Vendor-neutral concept guard failed to catch: "${badConcept}"`);
    }
  }

  console.log(`PASS guard self-tests (${FORBIDDEN_CONTENT_PHRASES.length} phrase guards + 3 Pillar-8 anti-duplication rules + ${badCommands.length} CLI negatives + ${goodCommands.length} CLI positives + regulation product_id check).`);
}

function runDocsCacheSelfTests() {
  // 1. Validate docs/upstream-sources.yaml covers every portfolio product
  const portfolioDir = path.join(ROOT, 'content', 'portfolio');
  const prodIds = fs
    .readdirSync(portfolioDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(portfolioDir, d.name, '_product.yaml')))
    .map((d) => d.name)
    .sort();
  const manifest = parseStrictYaml(path.join(ROOT, MANIFEST_REL_PATH)).data;
  const errors = validateUpstreamManifest(manifest, prodIds);
  if (errors.length > 0) {
    throw new Error(`Upstream docs manifest failed validation:\n${errors.join('\n')}`);
  }

  // 2. Verify PDF magic check rejects HTML error pages and accepts real PDF headers
  if (!isValidPdfBuffer(Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj'))) {
    throw new Error('isValidPdfBuffer failed to accept valid PDF header');
  }
  if (isValidPdfBuffer(Buffer.from('<!DOCTYPE html><html>403 Forbidden</html>'))) {
    throw new Error('isValidPdfBuffer failed to reject HTML payload');
  }

  // 3. Verify PDF text normalization + frontmatter round-trip
  const norm = normalizePdfText('Title\uFB01le\n12\nContents..........4\fSecond page\n');
  if (!norm.includes('<!-- page 1 -->') || !norm.includes('Titlefile') || !norm.includes('<!-- page 2 -->') || norm.includes('..........4')) {
    throw new Error(`normalizePdfText output unexpected: ${norm}`);
  }
  const md = formatCachedMarkdown(
    {
      category: 'portfolio',
      id: 'rhacs',
      version: '5.0',
      guide: 'discover',
      format: 'pdf',
      source_url: 'https://example.com/a.pdf',
      sha256: 'abc123',
      pages: 10,
      fetched_at: '2026-12-18T00:00:00.000Z',
    },
    norm,
  );
  const fm = parseFrontmatter(md);
  if (fm?.id !== 'rhacs' || fm?.sha256 !== 'abc123' || fm?.pages !== 10) {
    throw new Error(`parseFrontmatter round-trip failed: ${JSON.stringify(fm)}`);
  }
  const rel = resolveCacheRelPath('portfolio', 'openshift-ai', '3.6', 'whats-new');
  if (rel !== '.docs-cache/portfolio/openshift-ai/3.6/whats-new.md') {
    throw new Error(`resolveCacheRelPath unexpected: ${rel}`);
  }

  console.log(`PASS docs-cache self-tests (${prodIds.length} portfolio products covered in ${MANIFEST_REL_PATH}, PDF/frontmatter helpers verified).`);
}

function runEvidenceSelfTests() {
  // 1. Positive match across PDF line-wrap & hyphenation
  const sampleDoc = 'OpenShift Container Platform 5.0 adds support for quantum-\nsafe key encapsulation across all Go-based TLS servers.';
  if (!quoteExistsInDoc(sampleDoc, 'quantum-safe key encapsulation across all Go-based TLS servers')) {
    throw new Error('quoteExistsInDoc failed to match wrapped PDF quote');
  }
  // 2. Negative match rejects fabricated claim & too-short quotes
  if (quoteExistsInDoc(sampleDoc, 'AdminAckRequired pre-upgrade check for disconnected clusters')) {
    throw new Error('quoteExistsInDoc falsely matched fabricated quote');
  }
  if (quoteExistsInDoc(sampleDoc, 'OpenShift 5.0')) {
    throw new Error('quoteExistsInDoc failed to reject short (<20 char) quote');
  }
  // 3. verifyEvidenceMap catches missing feature & frontmatter-only quotes
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-ev-'));
  try {
    fs.mkdirSync(path.join(tmpDir, '.docs-cache', 'portfolio', 'ocp', '5.0'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, '.docs-cache', 'portfolio', 'ocp', '5.0', 'test.md'),
      '---\ntitle: "Fake frontmatter secret phrase that should not match"\n---\n\n# Heading\nActual upstream body text verifying the feature.\n',
      'utf8',
    );
    const badRes = verifyEvidenceMap({
      rootDir: tmpDir,
      evidenceMap: {
        features: {
          'ocp/demo': [{ doc: 'portfolio/ocp/5.0/test.md', quote: 'Fake frontmatter secret phrase that should not match' }],
        },
        releases: {},
        compliance: {},
      },
      requiredFeatureIds: ['ocp/demo', 'ocp/missing'],
      requiredReleaseKeys: [],
      requiredComplianceIds: [],
    });
    if (badRes.errors.length !== 2) {
      throw new Error(`Expected 2 errors from verifyEvidenceMap negative test, got ${badRes.errors.length}: ${badRes.errors.join('; ')}`);
    }
    const goodRes = verifyEvidenceMap({
      rootDir: tmpDir,
      evidenceMap: {
        features: {
          'ocp/demo': [{ doc: 'portfolio/ocp/5.0/test.md', quote: 'Actual upstream body text verifying the feature.' }],
        },
        releases: {},
        compliance: {},
      },
      requiredFeatureIds: ['ocp/demo'],
      requiredReleaseKeys: [],
      requiredComplianceIds: [],
    });
    if (goodRes.errors.length !== 0 || goodRes.checkedQuotes !== 1) {
      throw new Error(`Expected 0 errors from verifyEvidenceMap positive test, got: ${goodRes.errors.join('; ')}`);
    }
    // 4. Reject Table-of-Contents snippet as low-quality quote
    const tocRes = verifyEvidenceMap({
      rootDir: tmpDir,
      evidenceMap: {
        features: {
          'ocp/demo': [{ doc: 'portfolio/ocp/5.0/test.md', quote: 'Contents 1 Secure User access Manage RBAC concepts overview' }],
        },
        releases: {},
        compliance: {},
      },
      requiredFeatureIds: ['ocp/demo'],
      requiredReleaseKeys: [],
      requiredComplianceIds: [],
      structuralOnly: true,
    });
    if (tocRes.errors.length === 0) {
      throw new Error('verifyEvidenceMap failed to reject PDF Table-of-Contents snippet');
    }
    // 5. Reject page-marker and Markdown heading quotes
    const headerRes = verifyEvidenceMap({
      rootDir: tmpDir,
      evidenceMap: {
        features: {
          'ocp/demo': [{ doc: 'portfolio/ocp/5.0/test.md', quote: '# Document Title <!-- page 1 -->' }],
        },
        releases: {},
        compliance: {},
      },
      requiredFeatureIds: ['ocp/demo'],
      requiredReleaseKeys: [],
      requiredComplianceIds: [],
      structuralOnly: true,
    });
    if (headerRes.errors.length === 0) {
      throw new Error('verifyEvidenceMap failed to reject Markdown title / page-marker quote');
    }
    // 6. Reject internal extraction sentinels or .docs-cache paths leaked into claim strings
    const sentinelRes = verifyEvidenceMap({
      rootDir: tmpDir,
      evidenceMap: {
        features: {
          'ocp/demo': [{
            claim: 'Feature matrix is NOT_IN_CACHED_DOCS under .docs-cache/portfolio/ocp/.',
            doc: 'portfolio/ocp/5.0/test.md',
            quote: 'Actual upstream body text verifying the feature.',
          }],
        },
        releases: {},
        compliance: {},
      },
      requiredFeatureIds: ['ocp/demo'],
      requiredReleaseKeys: [],
      requiredComplianceIds: [],
      structuralOnly: true,
      requireClaims: true,
    });
    if (sentinelRes.errors.length === 0) {
      throw new Error('verifyEvidenceMap failed to reject NOT_IN_CACHED_DOCS / .docs-cache sentinel in claim');
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  console.log('PASS evidence-binding self-tests (quote matcher, hyphen unwrap, frontmatter strip, TOC rejection, missing-feature guard).');
}

function main() {
  // 1. Build primary data into an isolated temp directory (never clobbering live site/public/data/)
  // and validate every output JSON against schemas/built/. Also read-only validate live site/public/data/ if present.
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-test-primary-'));
  try {
    buildData({ outDir: tmpDataDir, quiet: true });
    const primaryChecked = validateBuiltDir(tmpDataDir);
    const liveDataDir = path.join(ROOT, 'site', 'public', 'data');
    if (fs.existsSync(path.join(liveDataDir, 'meta.json'))) {
      validateBuiltDir(liveDataDir);
    }
    console.log(`PASS built JSON schema check (${primaryChecked} files validated against schemas/built/).`);

    // 2. Golden tests
    runGoldenTests();

    // 3. Swap fixture test
    runSwapDataTest();

    // 4. Code scan
    runCodeScan();

    // 5. Audit guard & CLI linter self-tests
    runGuardSelfTests(tmpDataDir);
  } finally {
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }

  // 6. Upstream docs cache manifest & helper self-tests
  runDocsCacheSelfTests();

  // 7. Evidence-binding verifier self-tests
  runEvidenceSelfTests();
}

main();
