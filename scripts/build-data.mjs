import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MiniSearch from 'minisearch';
import { parseStrictYaml } from './lib/yaml-loader.mjs';
import { validateRepository } from './validate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
export const SCHEMA_VERSION = '1.0';
export const DEFAULT_DATA_BUDGET_BYTES = 30 * 1024 * 1024; // 30 MB uncompressed per-page JSON (~2 MB zipped)

function gitExec(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function getRepoMeta() {
  const commit = process.env.GITHUB_SHA?.slice(0, 7) || gitExec(['rev-parse', '--short', 'HEAD']) || 'local';
  const branch = process.env.GITHUB_REF_NAME || gitExec(['rev-parse', '--abbrev-ref', 'HEAD']) || 'main';
  let repoUrl = '';
  if (process.env.GITHUB_REPOSITORY) {
    repoUrl = `https://github.com/${process.env.GITHUB_REPOSITORY}`;
  } else {
    const remote = gitExec(['remote', 'get-url', 'origin']);
    if (remote) {
      repoUrl = remote
        .replace(/^git@github\.com:/, 'https://github.com/')
        .replace(/\.git$/, '');
    }
  }
  return { commit, branch, repoUrl };
}

function extractXFields(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('x-')) out[k] = v;
  }
  return out;
}

function isStale(data, now) {
  if (data.status !== 'reviewed' || !data.reviewed) return false;
  const d = new Date(`${data.reviewed}T00:00:00Z`);
  return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) > 183;
}

function nodeMeta(rec, now) {
  const d = rec.data;
  const out = {
    id: rec.id,
    file: rec.file,
    owner: d.owner,
    status: d.status,
    ...extractXFields(d),
  };
  if (d.reviewed) out.reviewed = d.reviewed;
  if (isStale(d, now)) out.stale = true;
  if (d.tags && d.tags.length > 0) out.tags = d.tags;
  if (d.links && d.links.length > 0) out.links = d.links;
  return out;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function computeWhatChanged(store, contentDir, now) {
  if (path.resolve(contentDir) !== path.join(ROOT, 'content')) return [];
  const sinceDate = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const logOut = gitExec(['log', `--since=${sinceDate}`, '--name-status', '--format=COMMIT:%cs', '--', 'content/']);
  if (!logOut) return [];

  const changes = [];
  const seen = new Set();
  let currentDate = now.toISOString().slice(0, 10);

  for (const rawLine of logOut.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('COMMIT:')) {
      currentDate = line.slice('COMMIT:'.length);
      continue;
    }
    const [status, filePath] = line.split(/\t+/);
    if (!filePath || !filePath.startsWith('content/')) continue;

    if (status === 'A') {
      const newsRec = [...store.news.values()].find((r) => r.file === filePath);
      if (newsRec && !seen.has(`news:${newsRec.id}`)) {
        seen.add(`news:${newsRec.id}`);
        changes.push({ kind: 'news', title: newsRec.data.title, route: `/news/${newsRec.id}`, date: currentDate });
        continue;
      }
      const qRec = [...store.questions.values()].find((r) => r.file === filePath);
      if (qRec && !seen.has(`question:${qRec.id}`)) {
        seen.add(`question:${qRec.id}`);
        changes.push({ kind: 'question', title: qRec.data.text, route: `/track/${qRec.track}?q=${qRec.slug}`, date: currentDate });
        continue;
      }
      const demoRec = [...store.demos.values()].find((r) => r.file === filePath);
      if (demoRec && !seen.has(`demo:${demoRec.id}`)) {
        seen.add(`demo:${demoRec.id}`);
        changes.push({ kind: 'demo', title: demoRec.data.title, route: `/demo/${demoRec.id}`, date: currentDate });
        continue;
      }
    } else if (status === 'M' && filePath.includes('/features/')) {
      const fRec = [...store.features.values()].find((r) => r.file === filePath);
      if (fRec && !seen.has(`maturity:${fRec.id}`)) {
        const diff = gitExec(['log', '-p', `-n`, '1', `--since=${sinceDate}`, '--', filePath]);
        if (/^[-+]maturity:/m.test(diff)) {
          seen.add(`maturity:${fRec.id}`);
          const matLabel = store.vocab.maturity.find((m) => m.key === fRec.data.maturity)?.label ?? fRec.data.maturity;
          changes.push({
            kind: 'maturity',
            title: fRec.data.name,
            detail: `Maturity: ${matLabel}`,
            route: `/feature/${fRec.product}/${fRec.slug}`,
            date: currentDate,
          });
        }
      }
    }
  }
  return changes.slice(0, 20);
}

export function buildData({
  contentDir = path.join(ROOT, 'content'),
  importedDir = path.join(ROOT, 'imported'),
  outDir = path.join(ROOT, 'site', 'public', 'data'),
  now = new Date(),
  fixedMeta = null,
  checkIssueForm = true,
  dataBudgetBytes = DEFAULT_DATA_BUDGET_BYTES,
  pretty = false,
  quiet = false,
} = {}) {
  const val = validateRepository({ contentDir, importedDir, checkIssueForm, now });
  if (!val.ok) {
    for (const e of val.errors) {
      console.error(`ERROR ${e.file}:${e.line} - ${e.message}`);
    }
    throw new Error(`Validation failed with ${val.errors.length} error(s).`);
  }

  const { store } = val;
  const repoMeta = fixedMeta ?? getRepoMeta();
  const builtIso = fixedMeta?.built ?? now.toISOString();
  const builtDate = builtIso.slice(0, 10);

  fs.mkdirSync(outDir, { recursive: true });

  const writtenFiles = new Set();
  let totalBytes = 0;
  function writeAtomic(full, text) {
    fs.mkdirSync(path.dirname(full), { recursive: true });
    const tmp = `${full}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, text, 'utf8');
    fs.renameSync(tmp, full);
    writtenFiles.add(path.resolve(full));
  }
  function writeOutJson(relPath, obj) {
    const full = path.join(outDir, relPath);
    const text = (pretty ? JSON.stringify(obj, null, 2) : JSON.stringify(obj)) + '\n';
    writeAtomic(full, text);
    totalBytes += Buffer.byteLength(text, 'utf8');
  }
  function writeOutText(relPath, text) {
    const full = path.join(outDir, relPath);
    writeAtomic(full, text);
    totalBytes += Buffer.byteLength(text, 'utf8');
  }
  function pruneStaleFiles(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.resolve(dir, entry.name);
      if (entry.isDirectory()) {
        pruneStaleFiles(full);
        if (fs.readdirSync(full).length === 0) {
          fs.rmdirSync(full);
        }
      } else if (!writtenFiles.has(full)) {
        fs.rmSync(full, { force: true });
      }
    }
  }

  // Ordered lookup helpers
  const stageIndex = new Map(store.vocab.stages.map((s, idx) => [s.key, idx]));
  const componentMap = new Map(store.vocab.components.map((c) => [c.key, c]));

  // 1. Products & Features
  const productsWithFeatures = new Set();
  const builtFeatures = new Map();
  const normalizeDocsUrl = (rawUrl, fallbackUrl) => {
    if (!rawUrl || fixedMeta) return rawUrl ?? fallbackUrl;
    const ocpMatch = /^https:\/\/docs\.redhat\.com\/en\/documentation\/openshift_container_platform\/([^/]+)\/html\/(.+)$/.exec(rawUrl);
    if (ocpMatch) {
      const [, ver, rel] = ocpMatch;
      // Map raw openshift-docs Git subpaths & legacy /html/ links to live Docs 2.0 URLs
      if (rel.startsWith('security/') || rel.startsWith('security_and_compliance/')) {
        if (rel.includes('compliance_operator')) {
          return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/secure-scan_and_remediate_compliance_issues_by_using_the_compliance_operator_con`;
        }
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/secure-security_platform_authentication`;
      }
      if (rel.startsWith('authentication/')) {
        if (rel.includes('security-context-constraints') || rel.includes('scc')) {
          return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/secure-control_pod_privileges_with_security_context_constraints_con`;
        }
        if (rel.includes('rbac')) {
          return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/secure-post_install_using_rbac_to_define_and_apply_permissions`;
        }
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/secure-security_platform_authentication`;
      }
      if (rel.startsWith('observability/network_observability/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/networking-network_observability_con`;
      }
      if (rel.startsWith('networking/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/networking-understand_ovn_kubernetes_network_plugin_con`;
      }
      if (rel.startsWith('backup_and_restore/control_plane_backup_and_restore')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/administer-backup_and_restore_etcd_data_con`;
      }
      if (rel.startsWith('backup_and_restore/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/administer-oadp_intro`;
      }
      if (rel.startsWith('hosted_control_planes/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/discover-hosted_control_planes_overview`;
      }
      if (rel.startsWith('disconnected_environments/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/install-installation_about_restricted_networks_install_on_bare_metal_in_a_disconnected_environment_upi`;
      }
      if (rel.startsWith('nodes/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/optimize-nodes_pods_vertical_autoscaler_about`;
      }
      if (rel.startsWith('sandboxed_containers/')) {
        return fallbackUrl;
      }
      if (rel.startsWith('virt/') || rel.startsWith('virtualization/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/install-virt_planning_bare_metal_cluster_for_ocp_virt_prepare_to_install_on_bare_metal`;
      }
      if (rel.startsWith('updating/') || rel.startsWith('post_installation_configuration/')) {
        return `https://docs.redhat.com/en/documentation/openshift_container_platform/${ver}/secure-security_platform_authentication`;
      }
      if (rel.split('/').length > 2) return fallbackUrl;
    }
    const rhacsMatch = /^https:\/\/docs\.redhat\.com\/en\/documentation\/red_hat_advanced_cluster_security_for_kubernetes\/([^/]+)\/html\/(.+)$/.exec(rawUrl);
    if (rhacsMatch) {
      const [, ver, rel] = rhacsMatch;
      if (rel === 'configuration/enable-offline-mode' || rel.startsWith('configuration/') || rel.startsWith('configuring/')) {
        return `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/${ver}/configure-enable_offline_mode_for_air_gapped_deployments`;
      }
      if (rel.startsWith('integrating/')) {
        return `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/${ver}/discover-welcome_integrating_with_other_products`;
      }
      if (rel.startsWith('operating/')) {
        return `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/${ver}/discover-welcome_operating_acs`;
      }
    }
    const acmMatch = /^https:\/\/docs\.redhat\.com\/en\/documentation\/red_hat_advanced_cluster_management_for_kubernetes\/([^/]+)\/html\/(.+)$/.exec(rawUrl);
    if (acmMatch) {
      const [, ver, rel] = acmMatch;
      if (rel.startsWith('governance/')) {
        return `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_management_for_kubernetes/${ver}/configure-grc_intro`;
      }
      if (rel.startsWith('search/')) {
        return `https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_management_for_kubernetes/${ver}/observe-search_intro`;
      }
    }
    const prodSubpathMatch = /^https:\/\/docs\.redhat\.com\/en\/documentation\/([^/]+)\/([^/]+)\/html\/(.+)$/.exec(rawUrl);
    if (prodSubpathMatch && prodSubpathMatch[3].split('/').length > 2) {
      return fallbackUrl;
    }
    return rawUrl;
  };

  for (const rec of [...store.features.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const prod = store.products.get(rec.product);
    productsWithFeatures.add(rec.product);
    const docsTopic = rec.data.docs_ref ? store.docs.get(rec.data.docs_ref) : null;
    const rawDocsUrl = docsTopic?.url ?? rec.data.docs ?? prod.data.docs;
    const docsUrl = normalizeDocsUrl(rawDocsUrl, rec.data.docs ?? prod.data.docs);
    const obj = {
      ...nodeMeta(rec, now),
      product: rec.product,
      product_short: prod.data.short,
      product_name: prod.data.name,
      name: rec.data.name,
      summary: rec.data.summary,
      stages: rec.data.stages,
      maturity: rec.data.maturity,
      docs_url: docsUrl,
      ...(prod.data.tier ? { product_tier: prod.data.tier } : {}),
      ...(!fixedMeta && prod.data.summary ? { product_summary: prod.data.summary } : {}),
    };
    if (rec.data.since) obj.since = rec.data.since;
    if (rec.data.docs_ref) obj.docs_ref = rec.data.docs_ref;
    if (rec.data.docs) obj.docs = rec.data.docs;
    if (rec.data.versions) obj.versions = rec.data.versions;
    if (rec.data.support) obj.support = rec.data.support;
    if (rec.data.sku) obj.sku = rec.data.sku;
    builtFeatures.set(rec.id, obj);
  }

  // 2. Labs & Gaps (keep compact summary on tracks/capabilities; full steps live in labs.json)
  const productsByLab = new Map();
  for (const capRec of store.capabilities.values()) {
    const capProds = [
      ...new Set((capRec.data.features ?? []).map((fid) => builtFeatures.get(fid)?.product).filter(Boolean)),
    ];
    for (const labKey of capRec.data.labs ?? []) {
      if (!productsByLab.has(labKey)) productsByLab.set(labKey, new Set());
      for (const pid of capProds) productsByLab.get(labKey).add(pid);
    }
  }
  const builtLabs = new Map();
  const fullLabsList = [];
  for (const [key, l] of store.labs.entries()) {
    const { goal: _g, analogy: _a, steps: _st, ...compact } = l.entry;
    if (fixedMeta) delete compact.summary;
    builtLabs.set(key, { ...compact });
    const labProds = productsByLab.has(key) ? [...productsByLab.get(key)].sort() : [];
    fullLabsList.push({ ...l.entry, ...(labProds.length > 0 ? { products: labProds } : {}) });
  }
  const builtGaps = new Map();
  for (const rec of [...store.gaps.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const obj = {
      ...nodeMeta(rec, now),
      name: rec.data.name,
      statement: rec.data.statement,
      who_does_it: rec.data.who_does_it,
    };
    if (rec.data.mitigation) obj.mitigation = rec.data.mitigation;
    if (rec.data.partners) obj.partners = rec.data.partners;
    builtGaps.set(rec.id, obj);
  }

  // 3. Compliance Operator rules & Manual rules -> Control mapping & resolution
  const manualRuleMap = new Map(store.manual_rules.map((m) => [m.entry.rule, m.entry]));
  const rulesByControl = new Map(); // controlId -> rule[]
  const allControls = new Map(); // controlId -> { id, framework, framework_name, key, title, hub, relation, stub? }

  const controlNotes = new Map();
  for (const c of store.controls.values()) {
    const fw = store.frameworks.get(c.framework);
    allControls.set(c.id, {
      id: c.id,
      framework: c.framework,
      framework_name: fw.data.name,
      key: c.entry.key,
      title: c.entry.title,
      hub: c.entry.hub,
      relation: c.entry.relation,
      ...(c.entry.resolution ? { resolution_override: c.entry.resolution } : {}),
    });
    if (c.entry.resolution_note) controlNotes.set(c.id, c.entry.resolution_note);
  }

  // Map Compliance Operator rules to controls using framework co_annotation
  const fwByAnnotation = new Map();
  for (const fw of store.frameworks.values()) {
    if (fw.data.co_annotation?.name) {
      fwByAnnotation.set(fw.data.co_annotation.name, fw);
    }
  }
  const unmappedCoFrameworks = new Set();
  for (const rule of store.co_rules.values()) {
    for (const [annName, values] of Object.entries(rule.controls ?? {})) {
      const fw = fwByAnnotation.get(annName);
      if (!fw) {
        unmappedCoFrameworks.add(annName);
        continue;
      }
      const prefix = fw.data.co_annotation.strip_prefix ?? '';
      for (const rawVal of values) {
        const key = prefix && rawVal.startsWith(prefix) ? rawVal.slice(prefix.length) : rawVal;
        const cid = `${fw.id}:${key}`;
        if (!allControls.has(cid)) {
          // Create stub control per section 7
          const firstHub = [...store.hubs.keys()].sort()[0] ?? 'unmapped';
          allControls.set(cid, {
            id: cid,
            framework: fw.id,
            framework_name: fw.data.name,
            key,
            title: rule.title,
            hub: firstHub,
            relation: 'intersects',
            stub: true,
          });
        }
        if (!rulesByControl.has(cid)) rulesByControl.set(cid, []);
        rulesByControl.get(cid).push(rule);
      }
    }
  }

  // Capabilities by hub (for resolution calculation and reverse links)
  const capsByHub = new Map();
  const capTierInfo = new Map();
  for (const rec of [...store.capabilities.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const feats = (rec.data.features ?? []).map((fid) => builtFeatures.get(fid)).filter(Boolean);
    const platformProducts = [...new Set(feats.filter((f) => f.product_tier === 'core-platform' || f.product_tier === 'included-operator').map((f) => f.product_short))];
    const addonProducts = [...new Set(feats.filter((f) => f.product_tier === 'add-on-product' || f.product_tier === 'partner-ecosystem').map((f) => f.product_short))];
    capTierInfo.set(rec.id, {
      id: rec.id,
      name: rec.data.name,
      concept: rec.data.concept,
      hasFeatures: feats.length > 0,
      platformProducts,
      addonProducts,
      features: feats.map((f) => ({
        id: f.id,
        name: f.name,
        summary: f.summary,
        product_id: f.product,
        product_short: f.product_short,
        product_name: f.product_name,
        ...(f.product_summary ? { product_summary: f.product_summary } : {}),
        ...(f.product_tier ? { product_tier: f.product_tier } : {}),
        maturity: f.maturity,
        ...(f.since ? { since: f.since } : {}),
        ...(f.support ? { support: f.support } : {}),
        docs_url: f.docs_url,
      })),
    });
    for (const h of rec.data.hubs ?? []) {
      if (!capsByHub.has(h.hub)) capsByHub.set(h.hub, []);
      capsByHub.get(h.hub).push({
        id: rec.id,
        name: rec.data.name,
        coverage: h.coverage,
        ...(h.coverage_note ? { coverage_note: h.coverage_note } : {}),
      });
    }
  }

  function buildHubBlueprint(hubId, excludeCapId = null, includeFeatures = true) {
    const hubRec = store.hubs.get(hubId);
    const hubCaps = capsByHub.get(hubId) ?? [];
    const platform_capabilities = [];
    const addon_capabilities = [];
    const process_capabilities = [];
    for (const hc of hubCaps) {
      if (excludeCapId && hc.id === excludeCapId) continue;
      const info = capTierInfo.get(hc.id);
      if (!info) continue;
      const capMeta = {
        ...(info.concept ? { concept: info.concept } : {}),
        ...(hc.coverage_note ? { coverage_note: hc.coverage_note } : {}),
      };
      if (info.platformProducts.length > 0) {
        platform_capabilities.push({
          id: info.id,
          name: info.name,
          products: info.platformProducts,
          ...capMeta,
          ...(includeFeatures ? { features: info.features } : {}),
        });
      } else if (info.addonProducts.length > 0) {
        addon_capabilities.push({
          id: info.id,
          name: info.name,
          products: info.addonProducts,
          ...capMeta,
          ...(includeFeatures ? { features: info.features } : {}),
        });
      } else if (!info.hasFeatures) {
        process_capabilities.push({
          id: info.id,
          name: info.name,
          ...capMeta,
        });
      }
    }
    const bp = { platform_capabilities, addon_capabilities, process_capabilities };
    if (hubRec?.data.summary) {
      bp.hub_summary = hubRec.data.summary;
    }
    if (hubRec?.data.customer_responsibility) {
      bp.customer_responsibility = hubRec.data.customer_responsibility;
    }
    return bp;
  }

  // Compute control resolution once per control (section 7)
  const builtControls = new Map();
  const controlsByHub = new Map();
  for (const [cid, c] of [...allControls.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const mappedRules = rulesByControl.get(cid) ?? [];
    const hasAuto = mappedRules.some((r) => !r.manual);
    const hasManualViaProduct = mappedRules.some(
      (r) => r.manual && manualRuleMap.get(r.name)?.resolution === 'via-product',
    );
    const { resolution_override, ...ctrlBase } = c;
    const hubCaps = capsByHub.get(c.hub) ?? [];
    const hasFullCap = hubCaps.some((hc) => hc.coverage === 'full');
    const hasCombinedTechnicalCaps = !fixedMeta && hubCaps.some((hc) => capTierInfo.get(hc.id)?.hasFeatures);
    const resolution = resolution_override
      ? resolution_override
      : hasAuto
        ? 'automatic'
        : hasManualViaProduct || hasFullCap || hasCombinedTechnicalCaps
          ? 'via-product'
          : 'process';

    const ctrl = { ...ctrlBase, resolution };
    builtControls.set(cid, ctrl);
    if (!controlsByHub.has(ctrl.hub)) controlsByHub.set(ctrl.hub, []);
    controlsByHub.get(ctrl.hub).push(ctrl);
  }

  // 4. Regulations
  const builtRegulations = new Map();
  const regsByHub = new Map();
  for (const rec of [...store.regulations.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const obj = {
      ...nodeMeta(rec, now),
      region: rec.region,
      name: rec.data.name,
      segments: rec.data.segments,
      hubs: rec.data.hubs,
      resolution: rec.data.resolution,
      url: rec.data.url,
    };
    if (rec.data.aliases) obj.aliases = rec.data.aliases;
    if (rec.data.countries) obj.countries = rec.data.countries;
    if (rec.data.kind) obj.kind = rec.data.kind;
    if (rec.data.summary) obj.summary = rec.data.summary;
    if (rec.data.enforcement_note) obj.enforcement_note = rec.data.enforcement_note;
    if (rec.data.in_force) obj.in_force = rec.data.in_force;
    builtRegulations.set(rec.id, obj);
    for (const h of rec.data.hubs) {
      if (!regsByHub.has(h)) regsByHub.set(h, []);
      regsByHub.get(h).push(obj);
    }
  }

  // 5. Capabilities summary
  const builtCapSummaries = new Map();
  for (const rec of [...store.capabilities.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const obj = {
      ...nodeMeta(rec, now),
      name: rec.data.name,
      concept: rec.data.concept,
      features: rec.data.features,
    };
    if (rec.data.hubs) obj.hubs = rec.data.hubs;
    if (rec.data.outcomes) obj.outcomes = rec.data.outcomes;
    if (rec.data.gaps) obj.gaps = rec.data.gaps;
    if (rec.data.mitigates) obj.mitigates = rec.data.mitigates;
    if (rec.data.labs) obj.labs = rec.data.labs;
    if (rec.data.not_applicable) obj.not_applicable = rec.data.not_applicable;
    if (rec.data.not_demonstrable) obj.not_demonstrable = rec.data.not_demonstrable;
    if (rec.data.sku) obj.sku = rec.data.sku;
    if (rec.data.delivery_mode) obj.delivery_mode = rec.data.delivery_mode;
    if (rec.data.solution_layers) obj.solution_layers = rec.data.solution_layers;
    builtCapSummaries.set(rec.id, obj);
  }

  // 6. Demos
  const builtDemos = new Map();
  const demosByCap = new Map();
  for (const rec of [...store.demos.values()].sort((a, b) => a.data.title.localeCompare(b.data.title))) {
    // Earliest stage across capabilities' features
    let earliestIdx = Infinity;
    let earliestStage;
    for (const cid of rec.data.capabilities) {
      const cap = store.capabilities.get(cid);
      if (!cap) continue;
      for (const fid of cap.data.features) {
        const feat = builtFeatures.get(fid);
        if (!feat) continue;
        for (const st of feat.stages) {
          const idx = stageIndex.get(st) ?? Infinity;
          if (idx < earliestIdx) {
            earliestIdx = idx;
            earliestStage = st;
          }
        }
      }
    }

    const obj = {
      ...nodeMeta(rec, now),
      title: rec.data.title,
      capabilities: rec.data.capabilities,
      audiences: rec.data.audiences,
      environment: rec.data.environment,
      steps: rec.data.steps,
      proof: rec.data.proof,
      is_demo: Boolean(rec.data.rehearsed && rec.data.minutes),
    };
    if (rec.data.lab) {
      obj.lab = rec.data.lab;
      if (builtLabs.has(rec.data.lab)) {
        const labProds = !fixedMeta && productsByLab.has(rec.data.lab) ? [...productsByLab.get(rec.data.lab)].sort() : [];
        obj.lab_info = { ...builtLabs.get(rec.data.lab), ...(labProds.length > 0 ? { products: labProds } : {}) };
      }
    }
    if (rec.data.setup) obj.setup = rec.data.setup;
    if (rec.data.if_it_fails) obj.if_it_fails = rec.data.if_it_fails;
    if (rec.data.cleanup) obj.cleanup = rec.data.cleanup;
    if (rec.data.evidence) obj.evidence = rec.data.evidence;
    if (rec.data.rehearsed) obj.rehearsed = rec.data.rehearsed;
    if (rec.data.minutes !== undefined) obj.minutes = rec.data.minutes;
    if (rec.data.sources) obj.sources = rec.data.sources;
    if (earliestStage) obj.earliest_stage = earliestStage;

    builtDemos.set(rec.id, obj);
    for (const cid of rec.data.capabilities) {
      if (!demosByCap.has(cid)) demosByCap.set(cid, []);
      demosByCap.get(cid).push(obj);
    }
  }

  // 7. Resources
  const builtResources = [];
  for (const rec of [...store.resources.values()].sort((a, b) => a.data.title.localeCompare(b.data.title))) {
    const obj = {
      ...nodeMeta(rec, now),
      kind: rec.resKind,
      title: rec.data.title,
      url: rec.data.url,
      read_this_if: rec.data.read_this_if,
    };
    if (rec.data.published) obj.published = rec.data.published;
    if (rec.data.topics) obj.topics = rec.data.topics;
    if (rec.data.tracks) obj.tracks = rec.data.tracks;
    if (rec.data.products) {
      obj.products = rec.data.products;
      const tiers = rec.data.products.map((pid) => store.products.get(pid)?.data?.tier);
      if (tiers.length > 0 && tiers.every((t) => t === 'add-on-product' || t === 'partner-ecosystem')) {
        obj.addon_only = true;
      }
    }
    if (rec.data.audiences) obj.audiences = rec.data.audiences;
    builtResources.push(obj);
  }

  // 8. Questions (joined)
  const builtQuestions = new Map();
  const questionsByTrack = new Map();
  const questionsByCap = new Map();
  for (const rec of [...store.questions.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const trackRec = store.tracks.get(rec.track);
    const capDetails = rec.data.capabilities.map((cid) => builtCapSummaries.get(cid)).filter(Boolean);

    // Features in capability order, de-duplicated
    const featSeen = new Set();
    const qFeatures = [];
    for (const cap of capDetails) {
      for (const fid of cap.features) {
        if (!featSeen.has(fid)) {
          featSeen.add(fid);
          const f = builtFeatures.get(fid);
          if (f) qFeatures.push(f);
        }
      }
    }

    // Stages union ordered by stages.yaml
    const stSet = new Set();
    for (const f of qFeatures) for (const st of f.stages) stSet.add(st);
    const qStages = [...stSet].sort((a, b) => (stageIndex.get(a) ?? 99) - (stageIndex.get(b) ?? 99));

    // Controls from capabilities' hubs, de-duplicated
    const ctrlSeen = new Set();
    const qControls = [];
    for (const cap of capDetails) {
      for (const h of cap.hubs ?? []) {
        for (const ctrl of controlsByHub.get(h.hub) ?? []) {
          if (!ctrlSeen.has(ctrl.id)) {
            ctrlSeen.add(ctrl.id);
            qControls.push(ctrl);
          }
        }
      }
    }

    // Demos: pinned first, then by capability order, then title
    const demoSeen = new Set();
    const qDemos = [];
    if (rec.data.demo && builtDemos.has(rec.data.demo)) {
      demoSeen.add(rec.data.demo);
      qDemos.push(builtDemos.get(rec.data.demo));
    }
    for (const cid of rec.data.capabilities) {
      const capDemos = (demosByCap.get(cid) ?? []).slice().sort((a, b) => a.title.localeCompare(b.title));
      for (const d of capDemos) {
        if (!demoSeen.has(d.id)) {
          demoSeen.add(d.id);
          qDemos.push(d);
        }
      }
    }

    // Labs: directly from this question's capabilities & demos only (never flood track-wide labs onto unrelated Q&As; preserve golden fixture behavior when fixedMeta is set)
    const labSeen = new Set();
    const qLabs = [];
    const addLab = (k) => {
      if (k && !labSeen.has(k) && builtLabs.has(k)) {
        labSeen.add(k);
        qLabs.push(builtLabs.get(k));
      }
    };
    for (const cap of capDetails) for (const k of cap.labs ?? []) addLab(k);
    for (const d of qDemos) {
      if (d.lab && (fixedMeta || (d.capabilities?.length ?? 0) <= 1)) addLab(d.lab);
    }
    if (fixedMeta) {
      for (const k of trackRec?.data.labs ?? []) addLab(k);
    }

    // Gaps from capabilities
    const gapSeen = new Set();
    const qGaps = [];
    for (const cap of capDetails) {
      for (const gid of cap.gaps ?? []) {
        if (!gapSeen.has(gid) && builtGaps.has(gid)) {
          gapSeen.add(gid);
          qGaps.push(builtGaps.get(gid));
        }
      }
    }

    const qObj = {
      ...nodeMeta(rec, now),
      slug: rec.slug,
      track: rec.track,
      text: rec.data.text,
      answer: rec.data.answer,
      capabilities: rec.data.capabilities,
      capability_details: capDetails,
      intent: rec.data.intent,
      features: qFeatures,
      stages: qStages,
      controls: qControls,
      demos: qDemos,
      labs: qLabs,
      gaps: qGaps,
    };
    if (rec.data.why_they_ask) qObj.why_they_ask = rec.data.why_they_ask;
    if (rec.data.say_it_like_this) qObj.say_it_like_this = rec.data.say_it_like_this;
    if (rec.data.variants) qObj.variants = rec.data.variants;
    if (rec.data.difficulty) qObj.difficulty = rec.data.difficulty;
    if (rec.data.audiences) qObj.audiences = rec.data.audiences;
    if (rec.data.demo) qObj.demo = rec.data.demo;
    if (rec.data.segments) qObj.segments = rec.data.segments;
    if (rec.data.segment_notes) qObj.segment_notes = rec.data.segment_notes;

    builtQuestions.set(rec.id, qObj);
    if (!questionsByTrack.has(rec.track)) questionsByTrack.set(rec.track, []);
    questionsByTrack.get(rec.track).push(qObj);
    for (const cid of rec.data.capabilities) {
      if (!questionsByCap.has(cid)) questionsByCap.set(cid, []);
      questionsByCap.get(cid).push({
        id: rec.id,
        slug: rec.slug,
        track: rec.track,
        text: rec.data.text,
        ...(!fixedMeta
          ? { products: [...new Set((qObj.features ?? []).map((f) => f.product).filter(Boolean))] }
          : {}),
      });
    }
  }

  // 9. News & CVE cards
  const newsByCve = new Map();
  const newsByCap = new Map();
  const newsByTopic = new Map();
  const sortedNews = [...store.news.values()].sort((a, b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id));

  const productHasGa = new Map();
  for (const f of builtFeatures.values()) {
    if ((f.maturity ?? 'ga') === 'ga') productHasGa.set(f.product, true);
  }

  function buildNonGaSummary(featObjs, forceMixed = false) {
    if (fixedMeta || !featObjs || featObjs.length === 0) return null;
    const byMat = new Map();
    let hasGa = Boolean(forceMixed);
    for (const raw of featObjs) {
      const f = typeof raw === 'string' ? builtFeatures.get(raw) : raw;
      if (!f) continue;
      const m = f.maturity ?? 'ga';
      if (m === 'ga') {
        hasGa = true;
        continue;
      }
      if (!byMat.has(m)) byMat.set(m, new Set());
      byMat.get(m).add(f.name);
    }
    const mats = [...byMat.keys()].sort();
    if (mats.length === 0) return null;
    return {
      non_ga_maturities: mats,
      non_ga_notes: mats.map((maturity) => ({
        maturity,
        mixed: hasGa,
        features: [...byMat.get(maturity)].sort(),
      })),
    };
  }

  for (const rec of sortedNews) {
    for (const cveId of rec.data.cves ?? []) {
      if (!newsByCve.has(cveId)) newsByCve.set(cveId, []);
      newsByCve.get(cveId).push(rec);
    }
    for (const cid of rec.data.answer_with.capabilities ?? []) {
      if (!newsByCap.has(cid)) newsByCap.set(cid, []);
      newsByCap.get(cid).push({ id: rec.id, title: rec.data.title, date: rec.data.date });
    }
    const topicNewsCapIds = new Set([
      ...(rec.data.answer_with.capabilities ?? []),
      ...(rec.data.answer_with.questions ?? []).flatMap((qid) => builtQuestions.get(qid)?.capabilities ?? []),
    ]);
    const topicNewsFeats = [
      ...new Map(
        [...topicNewsCapIds]
          .flatMap((cid) => store.capabilities.get(cid)?.data.features ?? [])
          .map((fid) => [fid, builtFeatures.get(fid)])
          .filter(([, f]) => Boolean(f)),
      ).values(),
    ];
    const topicNewsNonGa = buildNonGaSummary(topicNewsFeats);
    const topicNewsFeatSummary =
      !fixedMeta && topicNewsFeats.length > 0
        ? topicNewsFeats
            .map((f) => ({ name: f.name, product: f.product, maturity: f.maturity ?? 'ga' }))
            .sort((a, b) => a.product.localeCompare(b.product) || a.name.localeCompare(b.name))
        : null;
    for (const tid of rec.data.topics ?? []) {
      if (!newsByTopic.has(tid)) newsByTopic.set(tid, []);
      newsByTopic.get(tid).push({
        id: rec.id,
        title: rec.data.title,
        date: rec.data.date,
        heat: rec.data.heat,
        talk_track_30s: rec.data.talk_track_30s,
        ...(topicNewsNonGa ?? {}),
        ...(topicNewsFeatSummary ? { features: topicNewsFeatSummary } : {}),
      });
    }
  }

  // Helper: match VEX product entry to graph product with >=1 feature
  function matchVexProduct(vp) {
    for (const prod of store.products.values()) {
      if (!productsWithFeatures.has(prod.id)) continue;
      for (const pat of prod.data.vex_match ?? []) {
        const pLow = pat.toLowerCase();
        if (vp.cpe.toLowerCase().includes(pLow) || vp.name.toLowerCase().includes(pLow)) {
          return prod;
        }
      }
    }
    return null;
  }

  const builtCves = new Map();
  const resolvedVexByCve = new Map();
  for (const rec of [...store.cves.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const comp = componentMap.get(rec.data.component);
    const vexRec = store.vex.get(rec.id)?.data ?? {
      cve: rec.id,
      found: false,
      updated: builtDate,
      url: rec.data.sources[0],
      products: [],
    };

    const rawVexProducts = vexRec.products ?? [];
    let resolvedVexProducts = rawVexProducts;
    if (!fixedMeta) {
      const vexRank = { known_affected: 0, under_investigation: 1, fixed: 2, known_not_affected: 3 };
      const byKey = new Map();
      for (const vp of rawVexProducts) {
        const cleanName = String(vp.name ?? '').trim();
        const cleanCpe = String(vp.cpe ?? '').trim();
        const k = `${cleanName}||${cleanCpe}`;
        const existing = byKey.get(k);
        if (!existing) {
          byKey.set(k, {
            ...vp,
            name: cleanName,
            cpe: cleanCpe,
            fixed_versions: [...(vp.fixed_versions ?? [])],
            advisories: [...(vp.advisories ?? [])],
          });
        } else {
          if ((vexRank[vp.status] ?? 9) < (vexRank[existing.status] ?? 9)) {
            existing.status = vp.status;
          }
          existing.fixed_versions = [...new Set([...existing.fixed_versions, ...(vp.fixed_versions ?? [])])].sort();
          existing.advisories = [...new Set([...existing.advisories, ...(vp.advisories ?? [])])].sort();
          if (!existing.justification && vp.justification) existing.justification = vp.justification;
        }
      }
      resolvedVexProducts = [...byKey.values()]
        .map((p) => {
          if (p.status !== 'known_not_affected') {
            const { justification: _j, ...rest } = p;
            return rest;
          }
          return p;
        })
        .sort((a, b) => a.name.localeCompare(b.name) || a.status.localeCompare(b.status));
    }
    resolvedVexByCve.set(rec.id, { ...vexRec, products: resolvedVexProducts });

    const matchedProducts = [];
    const otherProducts = [];
    for (const vp of resolvedVexProducts) {
      const m = matchVexProduct(vp);
      if (m) {
        matchedProducts.push({ ...vp, product_id: m.id, product_short: m.data.short });
      } else {
        otherProducts.push({ ...vp });
      }
    }

    // Demos: explicit cve.demos, or from news items' answer_with.capabilities
    const relNews = newsByCve.get(rec.id) ?? [];
    const cveDemoSeen = new Set();
    const cveDemos = [];
    if (rec.data.demos && rec.data.demos.length > 0) {
      for (const did of rec.data.demos) {
        if (!cveDemoSeen.has(did) && builtDemos.has(did)) {
          cveDemoSeen.add(did);
          cveDemos.push(builtDemos.get(did));
        }
      }
    } else {
      for (const n of relNews) {
        for (const cid of n.data.answer_with.capabilities ?? []) {
          for (const d of demosByCap.get(cid) ?? []) {
            if (!cveDemoSeen.has(d.id)) {
              cveDemoSeen.add(d.id);
              cveDemos.push(d);
            }
          }
        }
      }
    }

    const card = {
      ...nodeMeta(rec, now),
      summary: rec.data.summary,
      component: rec.data.component,
      component_label: comp?.label ?? rec.data.component,
      component_kind: comp?.kind ?? 'library',
      affected_versions: rec.data.affected_versions,
      sources: rec.data.sources,
      vex: {
        found: vexRec.found,
        updated: vexRec.updated,
        url: vexRec.url,
        matched_products: matchedProducts,
        other_products: otherProducts,
      },
      demos: cveDemos,
      news: relNews.map((n) => ({ id: n.id, title: n.data.title, date: n.data.date })),
    };
    if (rec.data.name) card.name = rec.data.name;
    if (rec.data.fixed_versions) card.fixed_versions = rec.data.fixed_versions;
    if (rec.data.severity) card.severity = rec.data.severity;
    if (rec.data.known_exploited !== undefined) card.known_exploited = rec.data.known_exploited;

    builtCves.set(rec.id, card);
    writeOutJson(`cves/${rec.id}.json`, card);
  }

  // Write news pages & build Today + archived items
  const todayItems = [];
  const archivedNewsItems = [];
  const todayCveSeen = new Set();
  const todayCves = [];
  const todayTopicIds = new Set();

  for (const rec of sortedNews) {
    const nQuestions = (rec.data.answer_with.questions ?? []).map((qid) => builtQuestions.get(qid)).filter(Boolean);
    const nCaps = (rec.data.answer_with.capabilities ?? []).map((cid) => builtCapSummaries.get(cid)).filter(Boolean);

    // Collect demos for news item: capabilities of answer_with + capabilities of answer_with.questions
    const capIdList = [...(rec.data.answer_with.capabilities ?? [])];
    for (const q of nQuestions) {
      for (const cid of q.capabilities) {
        if (!capIdList.includes(cid)) capIdList.push(cid);
      }
    }
    const demoSeen = new Set();
    const nDemos = [];
    for (const cid of capIdList) {
      for (const d of demosByCap.get(cid) ?? []) {
        if (!demoSeen.has(d.id)) {
          demoSeen.add(d.id);
          nDemos.push(d);
        }
      }
    }

    // Controls from capabilities
    const ctrlSeen = new Set();
    const nControls = [];
    for (const cid of capIdList) {
      const cap = builtCapSummaries.get(cid);
      for (const h of cap?.hubs ?? []) {
        for (const ctrl of controlsByHub.get(h.hub) ?? []) {
          if (!ctrlSeen.has(ctrl.id)) {
            ctrlSeen.add(ctrl.id);
            nControls.push(ctrl);
          }
        }
      }
    }

    const nCveCards = (rec.data.cves ?? []).map((cid) => builtCves.get(cid)).filter(Boolean);

    const newsPage = {
      ...nodeMeta(rec, now),
      title: rec.data.title,
      date: rec.data.date,
      shelf_life_days: rec.data.shelf_life_days,
      heat: rec.data.heat,
      what_happened: rec.data.what_happened,
      why_customers_care: rec.data.why_customers_care,
      they_will_ask: rec.data.they_will_ask,
      talk_track_30s: rec.data.talk_track_30s,
      sources: rec.data.sources,
      questions: nQuestions,
      capabilities: nCaps,
      cve_cards: nCveCards,
      demos: nDemos,
      controls: nControls,
    };
    if (rec.data.topics) newsPage.topics = rec.data.topics;
    if (rec.data.cves) newsPage.cves = rec.data.cves;
    if (rec.data.segments) newsPage.segments = rec.data.segments;
    if (rec.data.audiences) newsPage.audiences = rec.data.audiences;
    if (!fixedMeta) {
      const nFeatSeen = new Set();
      const nFeatures = [];
      for (const cap of nCaps) {
        for (const fid of cap.features ?? []) {
          const fObj = builtFeatures.get(fid);
          if (fObj && !nFeatSeen.has(fObj.id)) {
            nFeatSeen.add(fObj.id);
            nFeatures.push(fObj);
          }
        }
      }
      for (const q of nQuestions) {
        for (const fObj of q.features ?? []) {
          if (fObj && !nFeatSeen.has(fObj.id)) {
            nFeatSeen.add(fObj.id);
            nFeatures.push(fObj);
          }
        }
      }
      newsPage.features = nFeatures;
      const nCapIds = new Set();
      for (const cap of nCaps) nCapIds.add(cap.id);
      for (const q of nQuestions) {
        for (const cd of q.capability_details ?? []) nCapIds.add(cd.id);
      }
      for (const d of nDemos) {
        for (const cid of d.capabilities ?? []) nCapIds.add(cid);
      }
      const nCapProds = {};
      for (const cid of [...nCapIds].sort()) {
        const feats = store.capabilities.get(cid)?.data.features ?? [];
        nCapProds[cid] = [...new Set(feats.map((fid) => String(fid).split('/')[0]).filter(Boolean))];
      }
      newsPage.capability_products = nCapProds;
    }
    writeOutJson(`news/${rec.id}.json`, newsPage);

    // Shelf life check: date + shelf_life_days > now
    const itemDate = new Date(`${rec.data.date}T00:00:00Z`);
    const expiresAt = itemDate.getTime() + rec.data.shelf_life_days * 24 * 60 * 60 * 1000;
    const isActive = expiresAt > now.getTime();
    if (isActive || !fixedMeta) {
      const todayItem = {
        ...nodeMeta(rec, now),
        title: rec.data.title,
        date: rec.data.date,
        shelf_life_days: rec.data.shelf_life_days,
        heat: rec.data.heat,
        what_happened: rec.data.what_happened,
        why_customers_care: rec.data.why_customers_care,
        they_will_ask: rec.data.they_will_ask,
        talk_track_30s: rec.data.talk_track_30s,
        sources: rec.data.sources,
        answer_with: rec.data.answer_with,
      };
      if (rec.data.topics) {
        todayItem.topics = rec.data.topics;
        if (isActive) {
          for (const t of rec.data.topics) todayTopicIds.add(t);
        }
      }
      if (rec.data.cves) {
        todayItem.cves = rec.data.cves;
        if (isActive) {
          for (const cveId of rec.data.cves) {
            if (!todayCveSeen.has(cveId) && builtCves.has(cveId)) {
              todayCveSeen.add(cveId);
              todayCves.push(builtCves.get(cveId));
            }
          }
        }
      }
      if (rec.data.segments) todayItem.segments = rec.data.segments;
      if (rec.data.audiences) todayItem.audiences = rec.data.audiences;
      if (nDemos.length > 0) {
        todayItem.first_demo = {
          id: nDemos[0].id,
          title: nDemos[0].title,
          ...(nDemos[0].minutes !== undefined ? { minutes: nDemos[0].minutes } : {}),
          is_demo: nDemos[0].is_demo,
        };
      }
      if (!fixedMeta) {
        // Auto-derive clickable products, tracks, and quick Q&A actions from linked graph (zero YAML duplication)
        const nProdMap = new Map();
        const nProdFeats = new Map();
        const addFeatProd = (raw) => {
          const f = typeof raw === 'string' ? builtFeatures.get(raw) : raw;
          if (!f || !f.product) return;
          if (!nProdFeats.has(f.product)) nProdFeats.set(f.product, new Map());
          nProdFeats.get(f.product).set(f.id, f);
          if (nProdMap.has(f.product)) return;
          const p = store.products.get(f.product);
          nProdMap.set(f.product, {
            id: f.product,
            short: f.product_short,
            name: p?.data.name ?? f.product_name,
            ...(p?.data.tier ? { tier: p.data.tier } : {}),
          });
        };
        for (const c of nCaps) for (const f of c.features ?? []) addFeatProd(f);
        for (const q of nQuestions) for (const f of q.features ?? []) addFeatProd(f);
        for (const [pid, obj] of nProdMap.entries()) {
          const summary = buildNonGaSummary([...(nProdFeats.get(pid)?.values() ?? [])], Boolean(productHasGa.get(pid)));
          if (summary) Object.assign(obj, summary);
        }
        const tierSort = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2, 'partner-ecosystem': 3 };
        const nProds = [...nProdMap.values()].sort(
          (a, b) => (tierSort[a.tier] ?? 9) - (tierSort[b.tier] ?? 9) || a.short.localeCompare(b.short),
        );
        if (nProds.length > 0) todayItem.products = nProds;

        const nTrackMap = new Map();
        for (const q of nQuestions) {
          if (!nTrackMap.has(q.track)) {
            const tr = store.tracks.get(q.track);
            nTrackMap.set(q.track, { id: q.track, name: tr?.data.name ?? q.track });
          }
        }
        if (nTrackMap.size > 0) todayItem.tracks = [...nTrackMap.values()];

        if (nDemos.length > 0) {
          todayItem.demos = nDemos.map((d) => ({
            id: d.id,
            title: d.title,
            ...(d.minutes !== undefined ? { minutes: d.minutes } : {}),
            is_demo: d.is_demo,
            capabilities: d.capabilities ?? [],
            environment: { needs: d.environment?.needs ?? '' },
          }));
        }
        if (newsPage.capability_products && Object.keys(newsPage.capability_products).length > 0) {
          todayItem.capability_products = newsPage.capability_products;
        }
        if (nQuestions.length > 0) {
          todayItem.quick_questions = nQuestions.map((q) => ({
            id: q.id,
            track: q.track,
            slug: q.slug,
            text: q.text,
            products: [...new Set((q.features ?? []).map((f) => f.product).filter(Boolean))],
          }));
        }
      }
      if (isActive) {
        todayItems.push(todayItem);
      } else if (!fixedMeta) {
        archivedNewsItems.push(todayItem);
      }
    }
  }

  // Sort Are we affected? CVEs newest-first by CVE year & sequence number (skip in fixedMeta golden mode)
  if (!fixedMeta) {
    todayCves.sort((a, b) => {
      const ma = /^CVE-(\d{4})-(\d+)$/i.exec(a.id);
      const mb = /^CVE-(\d{4})-(\d+)$/i.exec(b.id);
      const ya = ma ? Number(ma[1]) : 0;
      const yb = mb ? Number(mb[1]) : 0;
      if (yb !== ya) return yb - ya;
      const na = ma ? Number(ma[2]) : 0;
      const nb = mb ? Number(mb[2]) : 0;
      if (nb !== na) return nb - na;
      return b.id.localeCompare(a.id);
    });
  }

  // 10. Tracks (tracks/<track>.json)
  const sortedTracks = [...store.tracks.values()].sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
  const allRegulationsList = [...builtRegulations.values()];

  for (const rec of sortedTracks) {
    const rawQs = questionsByTrack.get(rec.id) ?? [];
    const orderIdx = new Map((rec.data.question_order ?? []).map((slug, idx) => [slug, idx]));
    const orderedQs = rawQs.slice().sort((a, b) => {
      const ia = orderIdx.has(a.slug) ? orderIdx.get(a.slug) : Infinity;
      const ib = orderIdx.has(b.slug) ? orderIdx.get(b.slug) : Infinity;
      if (ia !== ib) return ia - ib;
      return a.slug.localeCompare(b.slug);
    });

    // Stage strip products per stage
    const stageProducts = {};
    for (const s of store.vocab.stages) stageProducts[s.key] = [];
    for (const q of orderedQs) {
      for (const f of q.features) {
        for (const st of f.stages) {
          if (!stageProducts[st]) stageProducts[st] = [];
          if (!stageProducts[st].includes(f.product_short)) {
            stageProducts[st].push(f.product_short);
          }
        }
      }
    }

    const words = rec.data.primer.trim().split(/\s+/).filter(Boolean).length;
    const primerMinutes = Math.max(1, Math.ceil(words / 200));

    // Labs & Gaps for track
    const tLabs = (rec.data.labs ?? []).map((k) => builtLabs.get(k)).filter(Boolean);
    const tGaps = (rec.data.gaps ?? []).map((g) => builtGaps.get(g)).filter(Boolean);
    const tResources = builtResources.filter((r) => r.tracks?.includes(rec.id));

    const trackHubIds = new Set();
    for (const q of orderedQs) {
      for (const cd of q.capability_details ?? []) {
        for (const h of cd.hubs ?? []) trackHubIds.add(h.hub);
      }
    }
    const trackRegulations = fixedMeta
      ? allRegulationsList
      : trackHubIds.size > 0
        ? allRegulationsList.filter((r) => (r.hubs ?? []).some((hid) => trackHubIds.has(hid)))
        : [];

    const trackPage = {
      ...nodeMeta(rec, now),
      name: rec.data.name,
      quote: rec.data.quote,
      primer: rec.data.primer,
      primer_minutes: primerMinutes,
      order: rec.data.order,
      questions: orderedQs,
      stage_products: stageProducts,
      gaps: tGaps,
      labs: tLabs,
      resources: tResources,
      regulations: trackRegulations,
    };
    if (rec.data.featured_for) trackPage.featured_for = rec.data.featured_for;
    if (rec.data.question_order) trackPage.question_order = rec.data.question_order;
    if (rec.data.segment_notes) trackPage.segment_notes = rec.data.segment_notes;
    if (rec.data.discovery) trackPage.discovery = rec.data.discovery;
    if (rec.data.objections) trackPage.objections = rec.data.objections;
    if (rec.data.story) trackPage.story = rec.data.story;

    writeOutJson(`tracks/${rec.id}.json`, trackPage);
  }

  // Standalone views (topics/*.json, today.json, search-index.json, flashcards.json) do not render feature cards underneath or sibling track questions above/below — normalize relative spatial pointers cleanly
  const normalizeStandaloneCardText = (txt) =>
    typeof txt === 'string'
      ? txt
          .replace(/\b(check|see)\s+the\s+([a-z0-9 -]*?)questions?\s+(?:above|below)\b/gi, (_, verb, mod) => `${verb} the related ${mod}question in the track`)
          .replace(/\b(check|see)\s+(?:the\s+)?(?:linked\s+|verified\s+)?([a-z0-9 -]*?)(?:feature\s+(?:cards?|maturity(?:\s+badge)?(?:\s+and\s+(?:verified|version)\s+scope)?|scope)|hardware\s+scope)\s+below\b/gi, (m) => m.replace(/\s+below$/i, ' in the Portfolio').replace(/\blinked\s+/i, ''))
      : txt;

  const formatNonGaSuffix = (mats) => {
    const hasGa = mats.has('ga');
    const nonGa = [];
    if (mats.has('tech-preview')) nonGa.push('Technology Preview');
    if (mats.has('dev-preview')) nonGa.push('Developer Preview');
    if (mats.has('verify')) nonGa.push('Verify before quoting');
    if (nonGa.length === 0) return '';
    return hasGa ? ` (includes ${nonGa.join(' / ')})` : ` (${nonGa.join(' / ')})`;
  };

  const appendNonGaNoticeForQuestion = (q, text) => {
    if (fixedMeta || !text) return text;
    if (/\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/i.test(text)) return text;
    const featObjs = (q.capabilities ?? [])
      .flatMap((cid) => store.capabilities.get(cid)?.data.features ?? [])
      .map((fid) => builtFeatures.get(fid))
      .filter(Boolean);
    if (featObjs.length === 0) return text;
    const mats = new Set(featObjs.map((f) => f.maturity ?? 'ga'));
    const suffix = formatNonGaSuffix(mats);
    if (!suffix) return text;
    const label = suffix.replace(/^\s*\(|\)$/g, '');
    return `${text} [Feature maturity: ${label} — verify scope in the Portfolio.]`;
  };

  const appendNonGaNoticeForCapability = (capId, text) => {
    if (fixedMeta || !text) return text;
    if (/\b(?:Technology Preview|Developer Preview|Verify before quoting)\b/i.test(text)) return text;
    const featObjs = (store.capabilities.get(capId)?.data.features ?? [])
      .map((fid) => builtFeatures.get(fid))
      .filter(Boolean);
    if (featObjs.length === 0) return text;
    const mats = new Set(featObjs.map((f) => f.maturity ?? 'ga'));
    const suffix = formatNonGaSuffix(mats);
    if (!suffix) return text;
    const label = suffix.replace(/^\s*\(|\)$/g, '');
    return `${text} [Feature maturity: ${label} — verify scope in the Portfolio.]`;
  };

  // 11. Topics (topics/<id>.json)
  for (const rec of [...store.topics.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const tQuestions = (rec.data.questions ?? [])
      .map((qid) => builtQuestions.get(qid))
      .filter(Boolean)
      .map((q) => ({
        id: q.id,
        slug: q.slug,
        track: q.track,
        text: q.text,
        answer: fixedMeta ? q.answer : appendNonGaNoticeForQuestion(q, normalizeStandaloneCardText(q.answer)),
        ...(!fixedMeta
          ? { products: [...new Set((q.features ?? []).map((f) => f.product).filter(Boolean))] }
          : {}),
      }));
    const tCaps = (rec.data.capabilities ?? [])
      .map((cid) => builtCapSummaries.get(cid))
      .filter(Boolean)
      .map((c) => (fixedMeta ? c : { ...c, concept: appendNonGaNoticeForCapability(c.id, c.concept) }));
    const tNews = newsByTopic.get(rec.id) ?? [];
    const tRes = builtResources.filter((r) => r.topics?.includes(rec.id));
    writeOutJson(`topics/${rec.id}.json`, {
      ...nodeMeta(rec, now),
      name: rec.data.name,
      summary: rec.data.summary,
      questions: tQuestions,
      capabilities: tCaps,
      news: tNews,
      resources: tRes,
    });
  }

  // 12. Controls per framework (controls/<framework>.json)
  // Load claim-level upstream evidence ledger when building full site data (skipped for golden fixtures)
  let evidenceMap = null;
  if (!fixedMeta) {
    const evPath = path.join(ROOT, 'docs', 'evidence-map.yaml');
    if (fs.existsSync(evPath)) {
      evidenceMap = parseStrictYaml(evPath).data;
    }
  }
  const stripInlineMd = (s) =>
    String(s ?? '')
      .replace(/\*\*([^*\n]+)\*\*/g, '$1')
      .replace(/`([^`\n]+)`/g, '$1');
  const mapEvidenceList = (subject, entries) =>
    (entries ?? [])
      .filter((e) => e && e.claim && e.doc && e.quote)
      .map((e) => ({
        subject,
        claim: stripInlineMd(e.claim),
        doc: e.doc,
        ...(typeof e.page === 'number' ? { page: e.page } : {}),
        quote: stripInlineMd(e.quote),
      }));
  const REG_TO_EVIDENCE_KEY = {
    'de/bsi-grundschutz': { key: 'de-bsi-grundschutz', tier1: true },
    'eu/cra': { key: 'eu-cra', tier1: true },
    'eu/dora': { key: 'eu-dora', tier1: true },
    'eu/eu-ai-act': { key: 'eu-ai-act', tier1: true },
    'eu/eu-cloud-sovereignty': { key: 'eu-cloud-sovereignty', tier1: true },
    'eu/gdpr': { key: 'eu-gdpr', tier1: true },
    'eu/nis2': { key: 'eu-nis2', tier1: true },
    'gb/ncsc-caf': { key: 'gb-ncsc-caf', tier1: true },
    'us/hipaa': { key: 'us-hipaa', tier1: true },
    'sa/nca-ecc': { key: 'sa-nca-ecc', tier1: true },
  };

  for (const fw of [...store.frameworks.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const fwHubData = {};
    const getFwHubData = (hubId) => {
      if (fwHubData[hubId]) return fwHubData[hubId];
      const otherControls = (controlsByHub.get(hubId) ?? []).filter((oc) => oc.framework !== fw.id);
      const rawHubRegs = regsByHub.get(hubId) ?? [];
      const hubRegs = fixedMeta
        ? rawHubRegs
        : rawHubRegs.map(({ summary: _s, enforcement_note: _e, auditor_guidance: _ag, links: _l, tags: _t, ...compactReg }) => compactReg);
      const hubCaps = capsByHub.get(hubId) ?? [];
      const qSeen = new Set();
      const ctrlQuestions = [];
      for (const hc of hubCaps) {
        for (const q of questionsByCap.get(hc.id) ?? []) {
          if (!qSeen.has(q.id)) {
            qSeen.add(q.id);
            ctrlQuestions.push(q);
          }
        }
      }
      fwHubData[hubId] = {
        ...(!fixedMeta && store.hubs.get(hubId)?.data.summary ? { hub_summary: store.hubs.get(hubId).data.summary } : {}),
        other_controls: otherControls,
        regulations: hubRegs,
        capabilities: hubCaps,
        ...(!fixedMeta ? { compliance_blueprint: buildHubBlueprint(hubId) } : {}),
        questions: ctrlQuestions,
      };
      return fwHubData[hubId];
    };

    const fwControls = [...builtControls.values()]
      .filter((c) => c.framework === fw.id)
      .map((c) => {
        const hubRec = store.hubs.get(c.hub);
        const hData = getFwHubData(c.hub);
        const mappedRules = (rulesByControl.get(c.id) ?? []).map((r) => {
          const mr = manualRuleMap.get(r.name);
          return {
            name: r.name,
            title: r.title,
            severity: r.severity,
            manual: r.manual,
            remediation: r.remediation,
            profiles: r.profiles,
            ...(mr ? { manual_resolution: { resolution: mr.resolution, ...(mr.capability ? { capability: mr.capability } : {}), note: mr.note } } : {}),
          };
        });
        return {
          id: c.id,
          key: c.key,
          title: c.title,
          hub: c.hub,
          hub_name: hubRec?.data.name ?? c.hub,
          relation: c.relation,
          resolution: c.resolution,
          ...(controlNotes.has(c.id) ? { resolution_note: controlNotes.get(c.id) } : {}),
          ...(c.stub ? { stub: true } : {}),
          other_controls: fixedMeta ? hData.other_controls : [],
          regulations: fixedMeta ? hData.regulations : [],
          rules: mappedRules,
          capabilities: fixedMeta ? hData.capabilities : [],
          questions: fixedMeta ? hData.questions : [],
        };
      });

    const fwPage = {
      ...nodeMeta(fw, now),
      name: fw.data.name,
      version: fw.data.version,
      publisher: fw.data.publisher,
      url: fw.data.url,
      aliases: fw.data.aliases,
      ...(!fixedMeta ? { hub_data: fwHubData } : {}),
      controls: fwControls,
    };
    if (fw.data.scannable_by) fwPage.scannable_by = fw.data.scannable_by;
    if (fw.data.scannable_note) fwPage.scannable_note = fw.data.scannable_note;
    if (fw.data.license_note) fwPage.license_note = fw.data.license_note;
    if (fw.data.auditor_guidance) fwPage.auditor_guidance = fw.data.auditor_guidance;
    if (!fixedMeta && evidenceMap) {
      const fwClaims = mapEvidenceList(fw.id, evidenceMap.compliance?.[fw.id]);
      if (fwClaims.length > 0) {
        fwPage.trust_tier = 'tier1_source_verified';
        fwPage.evidence = fwClaims;
      } else {
        fwPage.trust_tier = 'tier2_external_reference';
        fwPage.trust_note = 'External reference — official licensed or restricted standard text is not cached locally in this repository.';
      }
    }
    writeOutJson(`controls/${fw.id}.json`, fwPage);
  }

  // 13. Regulations per region (regulations/<region>.json)
  const regsByRegion = new Map();
  for (const reg of builtRegulations.values()) {
    if (!regsByRegion.has(reg.region)) regsByRegion.set(reg.region, []);
    regsByRegion.get(reg.region).push(reg);
  }
  for (const [region, regs] of [...regsByRegion.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const enriched = regs.map((r) => {
      const regRec = store.regulations.get(r.id);
      let trustFields = {};
      if (!fixedMeta && evidenceMap) {
        const regMap = REG_TO_EVIDENCE_KEY[r.id];
        const regClaims = regMap ? mapEvidenceList(r.id, evidenceMap.compliance?.[regMap.key]) : [];
        if (regMap?.tier1 && regClaims.length > 0) {
          trustFields = { trust_tier: 'tier1_source_verified', evidence: regClaims };
        } else {
          trustFields = {
            trust_tier: 'tier2_external_reference',
            trust_note:
              'External reference — official regulatory PDF is not cached locally (add official PDF to sources/pdfs/ to promote to Tier 1).',
            ...(regClaims.length > 0 ? { evidence: regClaims } : {}),
          };
        }
      }
      return {
        ...r,
        ...(regRec?.data.auditor_guidance ? { auditor_guidance: regRec.data.auditor_guidance } : {}),
        ...trustFields,
        hub_details: r.hubs.map((hid) => {
          const h = store.hubs.get(hid);
          return {
            id: hid,
            name: h?.data.name ?? hid,
            summary: h?.data.summary ?? '',
            controls: controlsByHub.get(hid) ?? [],
            capabilities: capsByHub.get(hid) ?? [],
            ...(!fixedMeta ? { compliance_blueprint: buildHubBlueprint(hid) } : {}),
          };
        }),
      };
    });
    writeOutJson(`regulations/${region}.json`, { region, regulations: enriched });
  }

  // 14. Products (products/<product>.json)
  const allIncludedOps = [...store.products.values()]
    .filter((p) => p.data.tier === 'included-operator')
    .sort((a, b) => a.data.name.localeCompare(b.data.name));

  for (const prod of [...store.products.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const pFeats = [...builtFeatures.values()].filter((f) => f.product === prod.id);
    const pFeatIds = new Set(pFeats.map((f) => f.id));
    const pCaps = [...builtCapSummaries.values()]
      .filter((c) => c.features.some((fid) => pFeatIds.has(fid)))
      .map((c) => ({ id: c.id, name: c.name, features: c.features.filter((fid) => pFeatIds.has(fid)) }));
    const prodPage = {
      ...nodeMeta(prod, now),
      name: prod.data.name,
      short: prod.data.short,
      ...(prod.data.tier ? { tier: prod.data.tier } : {}),
      summary: prod.data.summary,
      docs: prod.data.docs,
      features: pFeats,
      capabilities: pCaps,
    };
    if (prod.data.upstream) prodPage.upstream = prod.data.upstream;
    if (prod.data.vex_match) prodPage.vex_match = prod.data.vex_match;
    if (prod.data.sku) prodPage.sku = prod.data.sku;

    if (!fixedMeta) {
      // For Core Platform (e.g. OpenShift), also roll up its included operators' features into use cases & questions
      const matchProdIds = new Set([prod.id]);
      if (prod.data.tier === 'core-platform') {
        for (const op of allIncludedOps) matchProdIds.add(op.id);
        prodPage.included_operators = allIncludedOps.map((op) => {
          const opFeats = [...builtFeatures.values()].filter((f) => f.product === op.id);
          const nonGa = buildNonGaSummary(opFeats);
          return {
            id: op.id,
            name: op.data.name,
            short: op.data.short,
            summary: op.data.summary,
            feature_count: opFeats.length,
            ...(nonGa ?? {}),
          };
        });
      }
      const tierSort = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2, 'partner-ecosystem': 3 };
      const prodQuestions = [];
      const trackQuestionCounts = new Map();
      for (const q of builtQuestions.values()) {
        const ownFeatures = q.features
          .filter((f) => matchProdIds.has(f.product))
          .sort(
            (a, b) =>
              (a.product === prod.id ? 0 : 1) - (b.product === prod.id ? 0 : 1) ||
              a.product_name.localeCompare(b.product_name) ||
              a.name.localeCompare(b.name),
          );
        if (ownFeatures.length === 0) continue;
        const companionMap = new Map();
        const companionFeats = new Map();
        for (const f of q.features) {
          if (matchProdIds.has(f.product)) continue;
          if (!companionFeats.has(f.product)) companionFeats.set(f.product, new Map());
          companionFeats.get(f.product).set(f.id, f);
          if (companionMap.has(f.product)) continue;
          const cp = store.products.get(f.product);
          companionMap.set(f.product, {
            id: f.product,
            short: f.product_short,
            name: cp?.data.name ?? f.product_name,
            ...(cp?.data.tier ? { tier: cp.data.tier } : {}),
          });
        }
        for (const [cid, cobj] of companionMap.entries()) {
          const summary = buildNonGaSummary([...(companionFeats.get(cid)?.values() ?? [])], Boolean(productHasGa.get(cid)));
          if (summary) Object.assign(cobj, summary);
        }
        const sortedCompanions = [...companionMap.values()].sort(
          (a, b) => (tierSort[a.tier] ?? 9) - (tierSort[b.tier] ?? 9) || a.name.localeCompare(b.name),
        );
        const tr = store.tracks.get(q.track);
        prodQuestions.push({
          id: q.id,
          slug: q.slug,
          track: q.track,
          track_name: tr?.data.name ?? q.track,
          text: q.text,
          ...(q.why_they_ask ? { why_they_ask: q.why_they_ask } : {}),
          answer: q.answer,
          ...(q.say_it_like_this ? { say_it_like_this: q.say_it_like_this } : {}),
          product_features: ownFeatures.map((f) => {
            const ownerProd = f.product !== prod.id ? store.products.get(f.product) : null;
            return {
              id: f.id,
              name: f.name,
              summary: f.summary,
              maturity: f.maturity,
              ...(f.since ? { since: f.since } : {}),
              ...(f.support ? { support: f.support } : {}),
              docs_url: f.docs_url,
              ...(f.product !== prod.id
                ? {
                    product: f.product,
                    product_name: ownerProd?.data.name ?? f.product_name,
                    ...(ownerProd?.data.tier ? { product_tier: ownerProd.data.tier } : {}),
                  }
                : {}),
            };
          }),
          ...(sortedCompanions.length > 0 ? { companion_products: sortedCompanions } : {}),
        });
        trackQuestionCounts.set(q.track, (trackQuestionCounts.get(q.track) ?? 0) + 1);
      }
      const trackRank = new Map(sortedTracks.map((tr, i) => [tr.id, i]));
      const qOrderByTrack = new Map(
        sortedTracks.map((tr) => [
          tr.id,
          new Map((tr.data.question_order ?? []).map((slug, idx) => [slug, idx])),
        ]),
      );
      prodPage.tracks = sortedTracks
        .filter((tr) => trackQuestionCounts.has(tr.id))
        .map((tr) => ({
          id: tr.id,
          name: tr.data.name,
          quote: tr.data.quote,
          question_count: trackQuestionCounts.get(tr.id) ?? 0,
        }))
        .sort(
          (a, b) =>
            b.question_count - a.question_count ||
            (trackRank.get(a.id) ?? 999) - (trackRank.get(b.id) ?? 999),
        );
      prodQuestions.sort((a, b) => {
        const tcDiff = (trackQuestionCounts.get(b.track) ?? 0) - (trackQuestionCounts.get(a.track) ?? 0);
        if (tcDiff !== 0) return tcDiff;
        const trDiff = (trackRank.get(a.track) ?? 999) - (trackRank.get(b.track) ?? 999);
        if (trDiff !== 0) return trDiff;
        const featDiff = (b.product_features?.length ?? 0) - (a.product_features?.length ?? 0);
        if (featDiff !== 0) return featDiff;
        const oa = qOrderByTrack.get(a.track)?.get(a.slug) ?? 999;
        const ob = qOrderByTrack.get(b.track)?.get(b.slug) ?? 999;
        return oa - ob || a.id.localeCompare(b.id);
      });
      prodPage.questions = prodQuestions;
      const relRec = store.releases.get(prod.id);
      if (relRec?.data?.releases?.length > 0) {
        prodPage.releases = relRec.data.releases;
      }
      if (evidenceMap) {
        const prodClaims = [];
        for (const f of pFeats) {
          prodClaims.push(...mapEvidenceList(f.name, evidenceMap.features?.[f.id]));
        }
        for (const rel of prodPage.releases ?? []) {
          prodClaims.push(...mapEvidenceList(`Release ${rel.version}`, evidenceMap.releases?.[`${prod.id}@${rel.version}`]));
        }
        if (prodClaims.length === 0) {
          prodPage.trust_tier = 'tier2_external_reference';
          prodPage.trust_note =
            'External reference — no verbatim product quotes bound in docs/evidence-map.yaml yet.';
        } else {
          prodPage.trust_tier = 'tier1_source_verified';
        }
        if (prodClaims.length > 0) prodPage.evidence = prodClaims;
      }
    }
    writeOutJson(`products/${prod.id}.json`, prodPage);
  }

  // 15. Capabilities (capabilities/<id>.json)
  for (const rec of [...store.capabilities.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const cFeats = rec.data.features.map((fid) => builtFeatures.get(fid)).filter(Boolean);
    const cHubDetails = (rec.data.hubs ?? []).map((h) => ({
      id: h.hub,
      name: store.hubs.get(h.hub)?.data.name ?? h.hub,
      coverage: h.coverage,
      ...(h.coverage_note ? { coverage_note: h.coverage_note } : {}),
      ...(!fixedMeta ? { compliance_blueprint: buildHubBlueprint(h.hub, rec.id, true) } : {}),
      controls: controlsByHub.get(h.hub) ?? [],
    }));
    const cGaps = (rec.data.gaps ?? []).map((g) => builtGaps.get(g)).filter(Boolean);
    const cLabs = (rec.data.labs ?? [])
      .map((k) => {
        const base = builtLabs.get(k);
        if (!base) return null;
        const labProds = !fixedMeta && productsByLab.has(k) ? [...productsByLab.get(k)].sort() : [];
        return labProds.length > 0 ? { ...base, products: labProds } : base;
      })
      .filter(Boolean);
    const cDemos = (demosByCap.get(rec.id) ?? []).slice().sort((a, b) => a.title.localeCompare(b.title));
    const cQuestions = questionsByCap.get(rec.id) ?? [];
    const cNews = newsByCap.get(rec.id) ?? [];
    const cMitigates = (rec.data.mitigates ?? [])
      .map((tid) => store.mitre.get(tid))
      .filter(Boolean);

    const capPage = {
      ...nodeMeta(rec, now),
      name: rec.data.name,
      concept: rec.data.concept,
      features: cFeats,
      hub_details: cHubDetails,
      gaps: cGaps,
      labs: cLabs,
      demos: cDemos,
      questions: cQuestions,
      news: cNews,
      mitigates_details: cMitigates,
    };
    if (rec.data.outcomes) capPage.outcomes = rec.data.outcomes;
    if (rec.data.not_applicable) capPage.not_applicable = rec.data.not_applicable;
    if (rec.data.not_demonstrable) capPage.not_demonstrable = rec.data.not_demonstrable;
    if (rec.data.sku) capPage.sku = rec.data.sku;
    if (rec.data.delivery_mode) capPage.delivery_mode = rec.data.delivery_mode;
    if (rec.data.solution_layers) capPage.solution_layers = rec.data.solution_layers;
    writeOutJson(`capabilities/${rec.id}.json`, capPage);
  }

  // 16. Demos (demos/<id>.json)
  for (const [id, demo] of builtDemos.entries()) {
    writeOutJson(`demos/${id}.json`, demo);
  }

  // 17. Glossary & Resources & Markdown pages
  const builtTerms = [...store.terms.values()]
    .sort((a, b) => a.data.term.localeCompare(b.data.term))
    .map((rec) => {
      const obj = {
        ...nodeMeta(rec, now),
        term: rec.data.term,
        definition: rec.data.definition,
      };
      if (rec.data.analogy) obj.analogy = rec.data.analogy;
      if (rec.data.category) obj.category = rec.data.category;
      if (rec.data.aliases) obj.aliases = rec.data.aliases;
      if (rec.data.see_also) obj.see_also = rec.data.see_also;
      return obj;
    });
  writeOutJson('glossary.json', { terms: builtTerms });
  writeOutJson('resources.json', { resources: builtResources });

  const localRoot = path.dirname(contentDir);
  const contributingPath = fs.existsSync(path.join(localRoot, 'CONTRIBUTING.md'))
    ? path.join(localRoot, 'CONTRIBUTING.md')
    : fixedMeta
      ? ''
      : path.join(ROOT, 'CONTRIBUTING.md');
  const readmePath = fs.existsSync(path.join(localRoot, 'README.md'))
    ? path.join(localRoot, 'README.md')
    : fixedMeta
      ? ''
      : path.join(ROOT, 'README.md');
  writeOutJson('pages/contribute.json', {
    title: 'Contribute',
    file: 'CONTRIBUTING.md',
    markdown: contributingPath && fs.existsSync(contributingPath)
      ? fs.readFileSync(contributingPath, 'utf8')
      : '# Contributing\n',
  });
  const rawJourneyMd = readmePath && fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '# Security Prep Kit\n';
  const journeyMd =
    !fixedMeta && repoMeta.repoUrl
      ? rawJourneyMd.replace(/\]\((docs\/[^)]+)\)/g, `](${repoMeta.repoUrl}/blob/${repoMeta.branch}/$1)`)
      : rawJourneyMd;
  writeOutJson('pages/journey.json', {
    title: 'How the kit works',
    file: 'README.md',
    markdown: journeyMd,
  });

  // 18. Today (today.json)
  let oneThing = [
    ...[...store.terms.values()]
      .filter((t) => t.data.status === 'reviewed')
      .map((t) => ({ id: t.id, kind: 'term', title: t.data.term, summary: normalizeStandaloneCardText(t.data.definition), route: `/glossary/${t.id}` })),
    ...[...store.questions.values()]
      .filter((q) => q.data.status === 'reviewed')
      .map((q) => ({
        id: q.id,
        kind: 'question',
        title: q.data.text,
        summary: appendNonGaNoticeForQuestion(
          q.data,
          normalizeStandaloneCardText(fixedMeta ? q.data.answer : (q.data.say_it_like_this ?? q.data.answer)),
        ),
        route: `/track/${q.track}?q=${q.slug}`,
      })),
  ].sort((a, b) => a.id.localeCompare(b.id));
  if (oneThing.length === 0 && !fixedMeta) {
    oneThing = [
      ...[...store.terms.values()].map((t) => ({
        id: t.id,
        kind: 'term',
        title: t.data.term,
        summary: normalizeStandaloneCardText(t.data.definition),
        route: `/glossary/${t.id}`,
      })),
      ...[...store.questions.values()]
        .filter((q) => !q.data.difficulty || q.data.difficulty === 'basic')
        .map((q) => ({
          id: q.id,
          kind: 'question',
          title: q.data.text,
          summary: appendNonGaNoticeForQuestion(q.data, normalizeStandaloneCardText(q.data.say_it_like_this ?? q.data.answer)),
          route: `/track/${q.track}?q=${q.slug}`,
        })),
    ].sort((a, b) => a.id.localeCompare(b.id));
  }

  const allTopicsSummary = [...store.topics.values()]
    .sort((a, b) => a.data.name.localeCompare(b.data.name))
    .map((t) => ({ id: t.id, name: t.data.name, summary: t.data.summary }));
  const todayTopics =
    todayTopicIds.size > 0
      ? allTopicsSummary.filter((t) => todayTopicIds.has(t.id))
      : allTopicsSummary;

  const whatChanged = fixedMeta ? [] : computeWhatChanged(store, contentDir, now);
  writeOutJson('today.json', {
    built_date: builtDate,
    items: todayItems,
    ...(!fixedMeta && archivedNewsItems.length > 0 ? { archived_items: archivedNewsItems } : {}),
    cves: todayCves,
    one_thing_a_day: oneThing,
    topics: todayTopics,
    what_changed: whatChanged,
  });

  // 19. Catalog (catalog.json)
  const catalogSegments = [...store.segments.values()]
    .sort((a, b) => {
      if (a.id === 'cross-industry') return 1;
      if (b.id === 'cross-industry') return -1;
      return a.data.name.localeCompare(b.data.name);
    })
    .map((rec) => ({
      ...nodeMeta(rec, now),
      name: rec.data.name,
      hint: rec.data.hint,
      ...(rec.data.classification ? { classification: rec.data.classification } : {}),
    }));

  const groupOrder = { executive: 0, manager: 1, practitioner: 2 };
  const catalogAudiences = [...store.audiences.values()]
    .sort((a, b) => (groupOrder[a.data.group] - groupOrder[b.data.group]) || a.data.name.localeCompare(b.data.name))
    .map((rec) => ({
      ...nodeMeta(rec, now),
      name: rec.data.name,
      group: rec.data.group,
      cares_about: rec.data.cares_about,
      speak_in: rec.data.speak_in,
      avoid: rec.data.avoid,
      ...(rec.data.first_demo_minutes !== undefined ? { first_demo_minutes: rec.data.first_demo_minutes } : {}),
    }));

  const catalogTracks = sortedTracks.map((rec) => ({
    id: rec.id,
    name: rec.data.name,
    quote: rec.data.quote,
    order: rec.data.order,
    ...(rec.data.category ? { category: rec.data.category } : {}),
    ...(rec.data.featured_for ? { featured_for: rec.data.featured_for } : {}),
    question_count: (questionsByTrack.get(rec.id) ?? []).length,
  }));

  const catalogFrameworks = [...store.frameworks.values()]
    .sort((a, b) => a.data.name.localeCompare(b.data.name))
    .map((fw) => ({
      id: fw.id,
      name: fw.data.name,
      version: fw.data.version,
      publisher: fw.data.publisher,
      url: fw.data.url,
      aliases: fw.data.aliases,
      ...(fw.data.scannable_by ? { scannable_by: fw.data.scannable_by } : {}),
      ...(fw.data.scannable_note ? { scannable_note: fw.data.scannable_note } : {}),
      control_count: [...builtControls.values()].filter((c) => c.framework === fw.id).length,
    }));

  const catalogRegulations = allRegulationsList.map((r) => ({
    id: r.id,
    region: r.region,
    name: r.name,
    ...(r.aliases ? { aliases: r.aliases } : {}),
    ...(r.countries ? { countries: r.countries } : {}),
    segments: r.segments,
    resolution: r.resolution,
    ...(r.kind ? { kind: r.kind } : {}),
    ...(r.summary ? { summary: r.summary } : {}),
    ...(r.enforcement_note ? { enforcement_note: r.enforcement_note } : {}),
    ...(r.in_force ? { in_force: r.in_force } : {}),
    url: r.url,
  }));

  const catalogHubs = !fixedMeta
    ? [...store.hubs.values()]
        .sort((a, b) => a.data.name.localeCompare(b.data.name))
        .map((h) => ({
          id: h.id,
          name: h.data.name,
          summary: h.data.summary,
          capabilities_count: (capsByHub.get(h.id) ?? []).length,
          regulations: (regsByHub.get(h.id) ?? []).map((r) => ({
            id: r.id,
            region: r.region,
            name: r.name,
            ...(r.aliases ? { aliases: r.aliases } : {}),
          })),
        }))
    : undefined;

  writeOutJson('catalog.json', {
    vocab: store.vocab,
    segments: catalogSegments,
    audiences: catalogAudiences,
    tracks: catalogTracks,
    frameworks: catalogFrameworks,
    regulations: catalogRegulations,
    ...(catalogHubs ? { hubs: catalogHubs } : {}),
    topics: allTopicsSummary,
    counts: {
      today: todayItems.length,
      tracks: catalogTracks.length,
      frameworks: catalogFrameworks.length,
      glossary: builtTerms.length,
      resources: builtResources.length,
    },
  });

  // 20. Prebuilt MiniSearch index (search-index.json)
  const searchDocs = [];
  for (const rec of sortedTracks) {
    searchDocs.push({
      id: `track:${rec.id}`,
      type: 'track',
      title: rec.data.name,
      text: `${rec.data.quote} ${rec.data.primer}`,
      aliases: '',
      tags: (rec.data.tags ?? []).join(' '),
      route: `/track/${rec.id}`,
      official_url: '',
      segments: (rec.data.featured_for ?? []).join(','),
    });
  }
  const formatSearchMaturityPrefix = (featObjs) => {
    if (fixedMeta || !featObjs || featObjs.length === 0) return '';
    const mats = new Set(featObjs.map((f) => f.maturity ?? 'ga'));
    const suffix = formatNonGaSuffix(mats);
    if (!suffix) return '';
    const label = suffix.replace(/^\s*\(|\)$/g, '').replace(/^includes /, 'Includes ');
    return `[${label}] `;
  };
  for (const q of builtQuestions.values()) {
    const trRec = store.tracks.get(q.track);
    const inheritedSegs =
      !fixedMeta && (!q.segments || q.segments.length === 0)
        ? (trRec?.data.featured_for ?? [])
        : (q.segments ?? []);
    const qFeatObjs = (q.capabilities ?? [])
      .flatMap((cid) => store.capabilities.get(cid)?.data.features ?? [])
      .map((fid) => builtFeatures.get(fid))
      .filter(Boolean);
    const qProdIds = [...new Set(qFeatObjs.map((f) => f.product).filter(Boolean))];
    searchDocs.push({
      id: `question:${q.id}`,
      type: 'question',
      title: q.text,
      text: fixedMeta
        ? `${q.answer} ${q.why_they_ask ?? ''} ${q.say_it_like_this ?? ''}`
        : `${formatSearchMaturityPrefix(qFeatObjs)}${normalizeStandaloneCardText(`${q.answer} ${q.why_they_ask ?? ''} ${q.say_it_like_this ?? ''}`)}`,
      aliases: (q.variants ?? []).join(' | '),
      tags: (q.tags ?? []).join(' '),
      route: `/track/${q.track}?q=${q.slug}`,
      official_url: '',
      segments: inheritedSegs.join(','),
      ...(!fixedMeta && qProdIds.length > 0 ? { products: qProdIds.join(',') } : {}),
    });
  }
  for (const c of builtCapSummaries.values()) {
    const capFeatObjs = (store.capabilities.get(c.id)?.data.features ?? [])
      .map((fid) => builtFeatures.get(fid))
      .filter(Boolean);
    const capProdIds = [...new Set(capFeatObjs.map((f) => f.product).filter(Boolean))];
    searchDocs.push({
      id: `capability:${c.id}`,
      type: 'capability',
      title: c.name,
      text: fixedMeta ? c.concept : `${formatSearchMaturityPrefix(capFeatObjs)}${c.concept}`,
      aliases: '',
      tags: (c.tags ?? []).join(' '),
      route: `/capability/${c.id}`,
      official_url: '',
      segments: '',
      ...(!fixedMeta && capProdIds.length > 0 ? { products: capProdIds.join(',') } : {}),
    });
  }
  const extraProdAliases = {
    ocp: ['openshift', 'red hat openshift'],
    'connectivity-link': ['RHCL', 'Kuadrant'],
    keycloak: ['RHBK'],
    'openshift-ai': ['RHOAI'],
    'openshift-virtualization': ['vm', 'vms', 'virtual machine', 'virtual machines', 'virtualization', 'CNV'],
    'sandboxed-containers': ['OSC'],
    'service-mesh': ['OSSM'],
    gitops: ['ArgoCD'],
    'file-integrity-operator': ['FIO'],
    conforma: ['Enterprise Contract'],
    tpa: ['Trustify'],
  };
  if (!fixedMeta) {
    const extraProdSearchAliases = {
      quay: ['container registry', 'image registry', 'private registry', 'openshift registry', 'registry'],
    };
    for (const prod of [...store.products.values()].sort((a, b) => a.id.localeCompare(b.id))) {
      const strippedShort = /^RH[A-Z]{2,}/i.test(prod.data.short) ? prod.data.short.replace(/^RH/i, '') : '';
      const noVendorPrefix = prod.data.name.replace(/^Red Hat\s+(?:build of\s+)?/i, '').trim();
      const noPlatformSuffix = noVendorPrefix.replace(/\s+for\s+(?:Red Hat\s+OpenShift|Kubernetes)$/i, '').trim();
      const rawNoPlatformSuffix = prod.data.name.replace(/\s+for\s+(?:Red Hat\s+OpenShift|Kubernetes)$/i, '').trim();
      const derivedNameAliases = [noVendorPrefix, noPlatformSuffix, rawNoPlatformSuffix].filter(
        (v) => v && v.length >= 4 && v !== prod.data.name,
      );
      const exactAliases = [
        prod.id,
        prod.data.short,
        ...(strippedShort ? [strippedShort] : []),
        ...(extraProdAliases[prod.id] ?? []),
        ...derivedNameAliases,
        prod.data.name,
      ];
      const aliasParts = [
        ...exactAliases,
        ...(extraProdSearchAliases[prod.id] ?? []),
        ...(prod.data.upstream ?? []),
      ];
      const docsVerMatch = String(prod.data.docs ?? '').match(/\/(\d+\.\d+)\/?$/);
      const prodTitle =
        prod.data.name.toLowerCase().includes(prod.data.short.toLowerCase()) || prod.data.name.includes('(')
          ? prod.data.name
          : `${prod.data.name} (${prod.data.short})`;
      const prodFeatObjs = [...builtFeatures.values()].filter((f) => f.product === prod.id);
      const knownVerSet = new Set();
      if (docsVerMatch) knownVerSet.add(docsVerMatch[1]);
      for (const f of prodFeatObjs) {
        const s = String(f.since ?? '').trim();
        if (/^\d+(?:\.\d+)*$/.test(s)) {
          const m2 = s.match(/^(\d+(?:\.\d+)?)/);
          if (m2) knownVerSet.add(m2[1]);
        }
      }
      if (prod.id === 'openshift-virtualization') {
        for (const r of store.releases.get('ocp')?.data.releases ?? []) {
          if (r.version) knownVerSet.add(String(r.version));
        }
      }
      searchDocs.push({
        id: `product:${prod.id}`,
        type: 'product',
        title: prodTitle,
        text: `${formatSearchMaturityPrefix(prodFeatObjs)}${prod.data.summary} ${(prod.data.upstream ?? []).join(' ')}`,
        aliases: [...new Set(aliasParts)].join(' | '),
        exact_aliases: [...new Set(exactAliases)].join('|'),
        known_versions: [...knownVerSet].sort().join('|'),
        tier: prod.data.tier ?? '',
        tags: [...(prod.data.tags ?? []), prod.id, ...(docsVerMatch ? [docsVerMatch[1]] : [])].join(' '),
        route: `/product/${prod.id}`,
        official_url: prod.data.docs,
        segments: '',
      });
    }
    for (const lab of fullLabsList) {
      searchDocs.push({
        id: `lab:${lab.key}`,
        type: 'lab',
        title: lab.title,
        text: `${lab.summary ?? ''} ${lab.goal ?? ''} ${lab.analogy ?? ''}`,
        aliases: '',
        tags: `lab labs workshop exercise ${lab.level} ${lab.key}`,
        route: `/lab/${lab.key}`,
        official_url: lab.url,
        segments: '',
        ...(lab.products && lab.products.length > 0 ? { products: lab.products.join(',') } : {}),
      });
    }
  }
  const resolutionLabels = new Map((store.vocab.resolution ?? []).map((r) => [r.key, r.label]));
  for (const f of builtFeatures.values()) {
    searchDocs.push({
      id: `feature:${f.id}`,
      type: 'feature',
      title: f.name,
      text: fixedMeta
        ? `${f.product_short} ${f.product_name} ${f.summary} ${f.stages.join(' ')}`
        : `${f.maturity === 'tech-preview' ? '[Technology Preview] ' : f.maturity === 'dev-preview' ? '[Developer Preview] ' : f.maturity === 'verify' ? '[Verify before quoting] ' : ''}${normalizeStandaloneCardText(`${f.product_name}: ${f.summary}`)}`,
      aliases: fixedMeta ? f.id : '',
      tags: fixedMeta
        ? (f.tags ?? []).join(' ')
        : [
            f.id,
            ...(f.tags ?? []),
            ...f.stages,
            ...(f.product_name.toLowerCase().includes(f.product_short.toLowerCase()) ? [] : [f.product_short]),
          ].join(' '),
      route: `/feature/${f.product}/${f.id.split('/')[1]}`,
      official_url: f.docs_url,
      segments: '',
      ...(!fixedMeta ? { tier: f.product_tier } : {}),
    });
  }
  for (const d of builtDemos.values()) {
    const demoProdIds = [
      ...new Set(
        (d.capabilities ?? [])
          .flatMap((cid) => store.capabilities.get(cid)?.data.features ?? [])
          .map((fid) => builtFeatures.get(fid)?.product)
          .filter(Boolean),
      ),
    ];
    searchDocs.push({
      id: `demo:${d.id}`,
      type: 'demo',
      title: d.title,
      text: `${d.proof} ${d.environment.needs}`,
      aliases: fixedMeta ? '' : 'demo | demos | walkthrough',
      tags: fixedMeta ? (d.tags ?? []).join(' ') : ['demo', 'demos', 'walkthrough', d.id, ...(d.tags ?? [])].join(' '),
      route: `/demo/${d.id}`,
      official_url: d.sources?.[0] ?? '',
      segments: '',
      ...(!fixedMeta
        ? {
            ...(demoProdIds.length > 0 ? { products: demoProdIds.join(',') } : {}),
            ...(d.environment?.needs ? { env_needs: d.environment.needs } : {}),
          }
        : {}),
    });
  }
  const formatFrameworkLabel = (name, version) => {
    if (!version) return name;
    if (name.includes(version)) return name;
    const revMatch = /^r(\d+)\b/i.exec(version);
    if (revMatch && new RegExp(`\\brev\\.?\\s*${revMatch[1]}\\b`, 'i').test(name)) return name;
    const formattedVer = /^[a-z]/i.test(version) || /^\d{4}\b/.test(version) ? version : `v${version}`;
    return `${name} (${formattedVer})`;
  };
  if (!fixedMeta) {
    for (const fw of [...store.frameworks.values()].sort((a, b) => a.id.localeCompare(b.id))) {
      const profs = fw.data.scannable_by ?? [];
      const fwCtrls = [...builtControls.values()].filter((c) => c.framework === fw.id);
      const ctrlCount = fwCtrls.length;
      const fwCtrlKeys = new Set(fwCtrls.map((c) => c.key));
      const rawBareVer = fw.data.version ? String(fw.data.version).replace(/^v(?=\d)/i, '') : '';
      const bareVer = /^\d+\.\d+(?:\.\d+)?$/.test(rawBareVer) && !fwCtrlKeys.has(rawBareVer) ? rawBareVer : '';
      const bareMajorMinor =
        bareVer && /^\d+\.\d+\.\d+$/.test(bareVer) ? bareVer.split('.').slice(0, 2).join('.') : '';
      const fwVerTokens = [
        ...(bareVer ? [bareVer, `v${bareVer}`] : []),
        ...(bareMajorMinor && !fwCtrlKeys.has(bareMajorMinor) ? [bareMajorMinor, `v${bareMajorMinor}`] : []),
      ];
      const unversionedFwAliases = (fw.data.aliases ?? []).filter((a) => !/\bv?\d+(?:\.\d+)*$/i.test(a.trim()));
      const fwAliases = [
        ...(fw.data.aliases ?? []),
        ...(bareVer ? [bareVer, ...unversionedFwAliases.map((a) => `${a} ${bareVer}`)] : []),
        ...(bareMajorMinor && !fwCtrlKeys.has(bareMajorMinor)
          ? [`v${bareMajorMinor}`, ...unversionedFwAliases.map((a) => `${a} v${bareMajorMinor}`)]
          : []),
        fw.id,
      ];
      const fwExactAliases = [
        ...new Set([
          fw.id,
          fw.data.name,
          ...(fw.data.aliases ?? []),
          ...(bareVer ? [bareVer, ...unversionedFwAliases.map((a) => `${a} ${bareVer}`)] : []),
          ...(bareMajorMinor && !fwCtrlKeys.has(bareMajorMinor)
            ? [...unversionedFwAliases.map((a) => `${a} v${bareMajorMinor}`)]
            : []),
        ]),
      ];
      searchDocs.push({
        id: `framework:${fw.id}`,
        type: 'framework',
        title: formatFrameworkLabel(fw.data.name, fw.data.version),
        text: `${fw.data.publisher} — ${ctrlCount} controls.${profs.length > 0 ? ` Compliance Operator: ${profs.join(', ')}.` : ''}${fw.data.scannable_note ? ` ${fw.data.scannable_note}` : ''}`,
        aliases: fwAliases.join(' | '),
        exact_aliases: fwExactAliases.join('|'),
        tags: `framework compliance ${fw.id} ${fw.data.publisher}${fwVerTokens.length > 0 ? ` ${fwVerTokens.join(' ')}` : ''}${profs.length > 0 ? ` compliance operator ${profs.join(' ')}` : ''}`,
        route: `/framework/${fw.id}`,
        official_url: fw.data.url ?? '',
        segments: '',
      });
    }
  }
  for (const c of builtControls.values()) {
    const fw = store.frameworks.get(c.framework);
    const rawFwVer = fw?.data?.version ? String(fw.data.version).replace(/^v(?=\d)/i, '') : '';
    const fwBareVer = /^\d+\.\d+(?:\.\d+)?$/.test(rawFwVer) ? rawFwVer : '';
    const fwMajorMinor =
      fwBareVer && /^\d+\.\d+\.\d+$/.test(fwBareVer) ? fwBareVer.split('.').slice(0, 2).join('.') : '';
    const fwCtrlVerTags = [
      ...(fwBareVer ? [fwBareVer, `v${fwBareVer}`] : []),
      ...(fwMajorMinor ? [fwMajorMinor, `v${fwMajorMinor}`] : []),
    ];
    const aliasPairs = (fw?.data.aliases ?? []).map((a) => `${a} ${c.key}`);
    if (!fixedMeta && /^A\.\d/i.test(c.key)) {
      const bareKey = c.key.slice(2);
      for (const a of fw?.data.aliases ?? []) {
        aliasPairs.push(`${a} ${bareKey}`);
      }
      aliasPairs.push(`${c.framework} ${bareKey}`);
    }
    if (!fixedMeta && fwBareVer) {
      for (const a of (fw?.data.aliases ?? []).filter((al) => !/\bv?\d+(?:\.\d+)*$/i.test(al.trim()))) {
        aliasPairs.push(`${a} ${fwBareVer} ${c.key}`, `${a} v${fwBareVer} ${c.key}`);
        if (fwMajorMinor) {
          aliasPairs.push(`${a} ${fwMajorMinor} ${c.key}`, `${a} v${fwMajorMinor} ${c.key}`);
        }
      }
    }
    aliasPairs.push(`${c.framework} ${c.key}`, c.id);
    const hubName = store.hubs.get(c.hub)?.data.name ?? c.hub;
    const resLabel = resolutionLabels.get(c.resolution) ?? c.resolution;
    searchDocs.push({
      id: `control:${c.id}`,
      type: 'control',
      title: `${c.framework_name} ${c.key} — ${c.title}`,
      text: fixedMeta ? `${c.title} ${c.hub} ${c.resolution}` : `${c.title} — ${hubName} (${resLabel})`,
      aliases: aliasPairs.join(' | '),
      tags: fixedMeta
        ? ''
        : `compliance ${c.hub} ${c.resolution}${fwCtrlVerTags.length > 0 ? ` ${fwCtrlVerTags.join(' ')}` : ''}`,
      route: `/control/${c.framework}/${encodeURIComponent(c.key)}`,
      official_url: fw?.data.url ?? '',
      segments: '',
    });
  }
  const extractRegulationCitations = (regData) => {
    if (!regData) return [];
    const src = [
      regData.summary ?? '',
      regData.enforcement_note ?? '',
      regData.auditor_guidance?.scope_and_isolation ?? '',
      ...(regData.auditor_guidance?.what_auditors_ask ?? []),
      ...(regData.auditor_guidance?.evidence_artifacts ?? []),
    ].join(' ');
    const out = new Set();
    for (const m of src.matchAll(/\bArt(?:icle)?s?\.?\s*(\d+(?:\s*(?:[-–/]\s*\d+|,\s*\d+))*)/gi)) {
      const spec = m[1];
      for (const part of spec.split(/[,/]/)) {
        const rangeMatch = part.trim().match(/^(\d+)\s*[-–]\s*(\d+)$/);
        if (rangeMatch) {
          const a = Number(rangeMatch[1]);
          const b = Number(rangeMatch[2]);
          if (b >= a && b - a <= 10) {
            for (let n = a; n <= b; n++) out.add(`Art ${n}`);
          } else {
            out.add(`Art ${a}`);
            out.add(`Art ${b}`);
          }
        } else {
          const numMatch = part.trim().match(/^(\d+)$/);
          if (numMatch) out.add(`Art ${numMatch[1]}`);
        }
      }
    }
    for (const m of src.matchAll(/(?:§\s*)?(164\.\d+(?:\([a-z0-9]+\))*)/gi)) {
      const full = m[1];
      out.add(full);
      const base = full.match(/^164\.\d+/)?.[0];
      if (base) out.add(base);
    }
    return [...out];
  };
  for (const r of allRegulationsList) {
    const regRec = store.regulations.get(r.id);
    const hubNames = r.hubs.map((hid) => store.hubs.get(hid)?.data.name ?? hid).join(', ');
    const regCitations = fixedMeta ? [] : extractRegulationCitations(regRec?.data);
    searchDocs.push({
      id: `regulation:${r.id}`,
      type: 'regulation',
      title: r.name,
      text: fixedMeta
        ? `${r.region} ${r.segments.join(' ')} ${r.hubs.join(' ')}`
        : regRec?.data.summary || `${r.region.toUpperCase()} — ${hubNames}`,
      aliases: [...(r.aliases ?? []), ...regCitations].join(' | '),
      ...(!fixedMeta
        ? {
            exact_aliases: [...new Set([r.name, ...(r.aliases ?? [])])].join('|'),
            ...(regCitations.length > 0 ? { citations: regCitations.join(' | ') } : {}),
          }
        : {}),
      tags: fixedMeta
        ? (r.tags ?? []).join(' ')
        : ['regulation', 'compliance', ...(r.tags ?? []), r.region, ...r.segments, ...r.hubs].join(' '),
      route: `/regulation/${r.region}/${r.id.split('/')[1]}`,
      official_url: r.url,
      segments: r.segments.join(','),
    });
  }
  for (const t of store.topics.values()) {
    searchDocs.push({
      id: `topic:${t.id}`,
      type: 'topic',
      title: t.data.name,
      text: t.data.summary,
      aliases: '',
      tags: (t.data.tags ?? []).join(' '),
      route: `/topic/${t.id}`,
      official_url: '',
      segments: '',
    });
  }
  for (const n of sortedNews) {
    const qaText = fixedMeta
      ? ''
      : (n.data.they_will_ask ?? [])
          .map((item) => (typeof item === 'string' ? item : `${item.ask} ${item.answer}`))
          .join(' ');
    const nCapIds = new Set([
      ...(n.data.answer_with?.capabilities ?? []),
      ...(n.data.answer_with?.questions ?? []).flatMap((qid) => builtQuestions.get(qid)?.capabilities ?? []),
    ]);
    const nFeatObjs = [...nCapIds]
      .flatMap((cid) => store.capabilities.get(cid)?.data.features ?? [])
      .map((fid) => builtFeatures.get(fid))
      .filter(Boolean);
    searchDocs.push({
      id: `news:${n.id}`,
      type: 'news',
      title: n.data.title,
      text: `${fixedMeta ? '' : formatSearchMaturityPrefix(nFeatObjs)}${n.data.what_happened} ${n.data.why_customers_care} ${n.data.talk_track_30s}${qaText ? ` ${qaText}` : ''}`,
      aliases: (n.data.cves ?? []).join(' | '),
      tags: (n.data.tags ?? []).join(' '),
      route: `/news/${n.id}`,
      official_url: n.data.sources[0] ?? '',
      segments: (n.data.segments ?? []).join(','),
    });
  }
  for (const cve of builtCves.values()) {
    const aliases = [cve.id, ...(cve.name ? [cve.name] : []), cve.component_label, cve.component];
    searchDocs.push({
      id: `cve:${cve.id}`,
      type: 'cve',
      title: cve.name ? `${cve.id} (${cve.name})` : cve.id,
      text: `${cve.summary} ${cve.component_label}`,
      aliases: aliases.join(' | '),
      tags: (cve.tags ?? []).join(' '),
      route: `/cve/${cve.id}`,
      official_url: cve.sources[0] ?? '',
      segments: '',
    });
  }
  for (const term of builtTerms) {
    searchDocs.push({
      id: `term:${term.id}`,
      type: 'term',
      title: term.term,
      text: term.definition,
      aliases: (term.aliases ?? []).join(' | '),
      tags: fixedMeta
        ? (term.tags ?? []).join(' ')
        : [...(term.tags ?? []), ...(term.category ? [term.category] : [])].join(' '),
      route: `/glossary/${term.id}`,
      official_url: '',
      segments: '',
    });
  }
  for (const res of builtResources) {
    searchDocs.push({
      id: `resource:${res.id}`,
      type: 'resource',
      title: res.title,
      text: res.read_this_if,
      aliases: res.kind,
      tags: (res.tags ?? []).join(' '),
      route: `/resources`,
      official_url: res.url,
      segments: '',
      ...(!fixedMeta
        ? {
            ...(res.products && res.products.length > 0 ? { products: res.products.join(',') } : {}),
            ...(res.addon_only ? { addon_only: '1' } : {}),
          }
        : {}),
    });
  }

  if (!fixedMeta) {
    for (const [prodId, relRec] of store.releases.entries()) {
      const prod = store.products.get(prodId);
      if (!prod) continue;
      for (const rel of relRec.data.releases ?? []) {
        const hlText = (rel.highlights ?? [])
          .map((h) => `${h.title} ${h.what_changed} ${h.why_it_matters}`)
          .join(' ');
        const depText = (rel.deprecations ?? [])
          .map((d) => `${d.item} ${d.impact} ${d.replacement}`)
          .join(' ');
        const strippedRelShort = /^RH[A-Z]{2,}/i.test(prod.data.short) ? prod.data.short.replace(/^RH/i, '') : '';
        const noVendorRelName = prod.data.name.replace(/^Red Hat\s+(?:build of\s+)?/i, '').trim();
        const noPlatRelName = noVendorRelName.replace(/\s+for\s+(?:Red Hat\s+OpenShift|Kubernetes)$/i, '').trim();
        const derivedRelNames = [noVendorRelName, noPlatRelName].filter(
          (v) => v && v.length >= 4 && v !== prod.data.name,
        );
        const majorMatch = String(rel.version).match(/^(\d+)\.0$/);
        const majorVer = majorMatch ? majorMatch[1] : '';
        const relExtraAliases = [...(extraProdAliases[prodId] ?? []), ...derivedRelNames];
        const relAliasList = [
          `${prod.data.short} ${rel.version}`,
          ...(strippedRelShort ? [`${strippedRelShort} ${rel.version}`] : []),
          `${prodId} ${rel.version}`,
          ...relExtraAliases.map((a) => `${a} ${rel.version}`),
          ...(majorVer
            ? [
                `${prod.data.short} ${majorVer}`,
                ...(strippedRelShort ? [`${strippedRelShort} ${majorVer}`] : []),
                `${prodId} ${majorVer}`,
                ...relExtraAliases.map((a) => `${a} ${majorVer}`),
              ]
            : []),
          'whats new',
          'release notes',
        ];
        searchDocs.push({
          id: `release:${prodId}:${rel.version}`,
          type: 'product',
          title: `${prod.data.name} ${rel.version} — What's new`,
          text: `${rel.headline} ${rel.summary} ${hlText} ${depText}`,
          aliases: [...new Set(relAliasList)].join(' | '),
          tags: `release ${rel.version}${majorVer ? ` ${majorVer}` : ''} ${rel.status}`,
          route: `/product/${prodId}?tab=whats-new&v=${encodeURIComponent(rel.version)}`,
          official_url: rel.release_notes_url,
          segments: '',
        });
      }
    }
  }

  if (!fixedMeta) {
    const extractCamelPhrases = (raw) => {
      const seen = new Set();
      for (const m of String(raw ?? '').match(/\b[A-Z][a-z]+[A-Z][A-Za-z0-9]*\b/g) ?? []) {
        const split = m
          .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
          .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
          .toLowerCase();
        if (split.includes(' ') && split !== 'open shift' && split !== 'red hat') seen.add(split);
      }
      return [...seen];
    };
    for (const doc of searchDocs) {
      doc.text = String(doc.text ?? '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1$2')
        .replace(/`([^`]+)`/g, '$1');
      const titleCamelAliases = extractCamelPhrases(doc.title ?? '');
      if (titleCamelAliases.length > 0) {
        doc.aliases = [doc.aliases, ...titleCamelAliases].filter(Boolean).join(' | ');
      }
      if (/\bair-?gap(?:ped)?\b/i.test(doc.title ?? '')) {
        const extras = [];
        if (!/\bairgap\b/i.test(doc.aliases ?? '')) extras.push('airgap');
        if (!/\bair-gap\b/i.test(doc.aliases ?? '')) extras.push('air-gap');
        if (!/\bairgapped\b/i.test(doc.aliases ?? '')) extras.push('airgapped');
        if (extras.length > 0) doc.aliases = [doc.aliases, ...extras].filter(Boolean).join(' | ');
      }
    }
  }

  const miniSearch = new MiniSearch({
    fields: ['title', 'aliases', 'tags', 'text'],
    storeFields: fixedMeta
      ? ['title', 'type', 'route', 'official_url', 'segments', 'text']
      : [
          'title',
          'type',
          'route',
          'official_url',
          'segments',
          'text',
          'exact_aliases',
          'known_versions',
          'tier',
          'products',
          'env_needs',
          'addon_only',
          'citations',
        ],
    ...(!fixedMeta
      ? {
          tokenize: (text) =>
            text
              .toLowerCase()
              .split(/[^a-z0-9.]+|(?<!\d)\.(?!\d)|(?<![a-z0-9])\.|\.(?![a-z0-9])/)
              .filter(Boolean),
        }
      : {}),
  });
  miniSearch.addAll(searchDocs);
  writeOutJson('search-index.json', miniSearch.toJSON());

  // 21. RSS feed (rss.xml)
  const ghPagesMatch = repoMeta.repoUrl?.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/i);
  const siteBase =
    process.env.SITE_URL?.replace(/\/?$/, '/') ||
    (ghPagesMatch ? `https://${ghPagesMatch[1]}.github.io/${ghPagesMatch[2]}/` : repoMeta.repoUrl ? `${repoMeta.repoUrl.replace(/\/?$/, '/')}` : 'https://localhost/');
  const rssItems = sortedNews
    .map(
      (n) => `    <item>
      <title>${escapeXml(n.data.title)}</title>
      <link>${escapeXml(`${siteBase}#/news/${n.id}`)}</link>
      <guid isPermaLink="false">${escapeXml(n.id)}</guid>
      <pubDate>${new Date(`${n.data.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${escapeXml(n.data.talk_track_30s)}</description>
    </item>`,
    )
    .join('\n');
  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Security Prep Kit Pulse</title>
    <link>${escapeXml(siteBase)}</link>
    <description>Security news mapped to Red Hat answers.</description>
    <lastBuildDate>${new Date(builtIso).toUTCString()}</lastBuildDate>
${rssItems}
  </channel>
</rss>
`;
  writeOutText('rss.xml', rssXml);

  // 22. Debug graph.json (build-spec section 8 contract)
  const mapToObj = (m, fn = (v) => v) => {
    const out = {};
    for (const [k, v] of [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      out[k] = fn(v);
    }
    return out;
  };
  const graph = {
    meta: {
      schema_version: SCHEMA_VERSION,
      built: builtIso,
      commit: repoMeta.commit,
      repo_url: repoMeta.repoUrl,
      branch: repoMeta.branch,
    },
    vocab: store.vocab,
    segments: mapToObj(store.segments, (r) => ({ ...r.data, file: r.file })),
    audiences: mapToObj(store.audiences, (r) => ({ ...r.data, file: r.file })),
    products: mapToObj(store.products, (r) => ({ ...r.data, file: r.file })),
    features: mapToObj(builtFeatures),
    labs: mapToObj(builtLabs),
    hubs: mapToObj(store.hubs, (r) => ({ ...r.data, file: r.file })),
    frameworks: mapToObj(store.frameworks, (r) => ({ ...r.data, file: r.file })),
    controls: mapToObj(builtControls),
    regulations: mapToObj(builtRegulations),
    capabilities: mapToObj(builtCapSummaries),
    gaps: mapToObj(builtGaps),
    demos: mapToObj(builtDemos),
    manual_rules: Object.fromEntries(store.manual_rules.map((m) => [m.entry.rule, m.entry])),
    tracks: mapToObj(store.tracks, (r) => {
      const qs = (questionsByTrack.get(r.id) ?? []).map((q) => q.id);
      const stSet = new Set();
      for (const q of questionsByTrack.get(r.id) ?? []) for (const s of q.stages) stSet.add(s);
      return {
        ...r.data,
        questions: qs,
        stages: [...stSet].sort((a, b) => (stageIndex.get(a) ?? 99) - (stageIndex.get(b) ?? 99)),
        file: r.file,
      };
    }),
    questions: mapToObj(builtQuestions, (q) => ({
      text: q.text,
      answer: q.answer,
      intent: q.intent,
      capabilities: q.capabilities,
      features: q.features.map((f) => f.id),
      stages: q.stages,
      controls: q.controls.map((c) => ({ id: c.id, resolution: c.resolution })),
      demos: q.demos.map((d) => d.id),
      segments: q.segments ?? [],
      segment_notes: q.segment_notes ?? {},
      owner: q.owner,
      status: q.status,
      ...(q.reviewed ? { reviewed: q.reviewed } : {}),
      file: q.file,
    })),
    topics: mapToObj(store.topics, (r) => ({ ...r.data, file: r.file })),
    terms: Object.fromEntries(builtTerms.map((t) => [t.id, t])),
    resources: Object.fromEntries(builtResources.map((r) => [r.id, r])),
    cves: mapToObj(builtCves),
    news: mapToObj(store.news, (r) => ({ ...r.data, file: r.file })),
    rules: mapToObj(store.co_rules),
    techniques: mapToObj(store.mitre),
    vex: mapToObj(store.vex, (v) => resolvedVexByCve.get(v.data.cve) ?? v.data),
  };
  writeOutJson('graph.json', graph);

  // 22b. Portfolio Cheat Sheet & What's New (portfolio.json)
  const tierOrder = { 'core-platform': 0, 'included-operator': 1, 'add-on-product': 2, 'partner-ecosystem': 3 };
  const portfolioProducts = [...store.products.values()]
    .map((prod) => {
      const pFeats = [...builtFeatures.values()].filter((f) => f.product === prod.id);
      const pFeatIds = new Set(pFeats.map((f) => f.id));
      const stSet = new Set();
      for (const f of pFeats) for (const st of f.stages) stSet.add(st);
      const capCount = [...builtCapSummaries.values()].filter((c) =>
        c.features.some((fid) => pFeatIds.has(fid)),
      ).length;
      const inferredTier =
        prod.data.tier ??
        (prod.id === 'ocp'
          ? 'core-platform'
          : (prod.data.sku?.offerings ?? []).some((o) => /included with/i.test(o))
            ? 'included-operator'
            : 'add-on-product');
      const relRec = store.releases.get(prod.id);
      const latestRel = relRec?.data?.releases?.[0];
      return {
        id: prod.id,
        name: prod.data.name,
        short: prod.data.short,
        tier: inferredTier,
        summary: prod.data.summary,
        docs: prod.data.docs,
        stages: [...stSet].sort((a, b) => (stageIndex.get(a) ?? 99) - (stageIndex.get(b) ?? 99)),
        feature_count: pFeats.length,
        capability_count: capCount,
        ...(prod.data.sku?.offerings ? { offerings: prod.data.sku.offerings } : {}),
        ...(latestRel
          ? {
              latest_release: {
                version: latestRel.version,
                status: latestRel.status,
                headline: latestRel.headline,
                release_count: relRec.data.releases.length,
              },
            }
          : {}),
        features: pFeats.map((f) => ({
          id: f.id,
          name: f.name,
          summary: f.summary,
          maturity: f.maturity,
          ...(f.since ? { since: f.since } : {}),
          stages: f.stages,
          docs_url: f.docs_url,
        })),
      };
    })
    .sort((a, b) => (tierOrder[a.tier] - tierOrder[b.tier]) || a.name.localeCompare(b.name));

  if (!fixedMeta) {
    // Curated per-product releases.yaml powers What's New directly; keep whats_new clean (no raw scraped AsciiDoc noise)
    writeOutJson('portfolio.json', { products: portfolioProducts, whats_new: [] });
    writeOutJson('labs.json', { labs: fullLabsList });
  }

  // 22c. Interactive Flashcards Practice Deck (flashcards.json) — Security 101 first!
  const flashcards = [];
  // Deck 1: Security 101 Fundamentals (common concepts: Risk, Threat vs Vulnerability, Zero Trust, etc.)
  const fundamentalTerms = builtTerms.filter((t) => t.category === 'fundamentals');
  const complianceTerms = builtTerms.filter((t) => t.category === 'compliance');
  const otherTerms = builtTerms.filter((t) => t.category !== 'fundamentals' && t.category !== 'compliance');
  // Put "Risk" first if present so beginners start right at the core concept
  fundamentalTerms.sort((a, b) => {
    if (a.id === 'risk') return -1;
    if (b.id === 'risk') return 1;
    return a.term.localeCompare(b.term);
  });
  const formatTermPrompt = (term) =>
    /\bvs\.?\b/i.test(term) ? `Explain the difference: ${term}` : `What is ${term}?`;
  const deliveryModeLabels = {
    process: 'Process-led',
    architecture: 'Architecture-led',
    platform: 'Built-in platform',
    product: 'Add-on product',
    hybrid: 'Multi-layer',
  };
  const gapFirstTrack = new Map();
  for (const rec of sortedTracks) {
    for (const gid of rec.data.gaps ?? []) {
      if (!gapFirstTrack.has(gid)) gapFirstTrack.set(gid, rec.id);
    }
  }

  for (const t of fundamentalTerms) {
    flashcards.push({
      id: `fund:${t.id}`,
      deck: 'fundamentals',
      prompt: formatTermPrompt(t.term),
      answer: t.definition,
      ...(t.analogy ? { analogy: t.analogy } : {}),
      ...(t.aliases?.length ? { hint: `Also called: ${t.aliases.join(', ')}` } : {}),
      difficulty: 'basic',
      route: `/glossary/${t.id}`,
    });
  }
  // Deck 2: Compliance & Audits 101 (universal compliance concepts + 14 shared control-hub blueprints + global frameworks — no country-specific spam!)
  complianceTerms.sort((a, b) => {
    if (a.id === 'regulation-vs-framework-vs-benchmark') return -1;
    if (b.id === 'regulation-vs-framework-vs-benchmark') return 1;
    return a.term.localeCompare(b.term);
  });
  for (const t of complianceTerms) {
    flashcards.push({
      id: `comp:term:${t.id}`,
      deck: 'compliance',
      prompt: formatTermPrompt(t.term),
      answer: t.definition,
      ...(t.analogy ? { analogy: t.analogy } : {}),
      ...(t.aliases?.length ? { hint: `Compliance concept · Also called: ${t.aliases.join(', ')}` } : { hint: 'Compliance & audit fundamental' }),
      difficulty: 'basic',
      route: `/glossary/${t.id}`,
    });
  }
  const formatProdLabel = (f) =>
    f.product_name.toLowerCase().includes(f.product_short.toLowerCase()) || f.product_name.includes('(')
      ? f.product_name
      : `${f.product_name} (${f.product_short})`;
  const formatScenarioProdLabels = (feats) => {
    const byLabel = new Map();
    for (const f of feats) {
      const label = formatProdLabel(f);
      if (!byLabel.has(label)) byLabel.set(label, new Set());
      byLabel.get(label).add(f.maturity ?? 'ga');
    }
    return [...byLabel.entries()].map(([label, mats]) => `${label}${formatNonGaSuffix(mats)}`);
  };

  for (const hub of [...store.hubs.values()].sort((a, b) => a.data.name.localeCompare(b.data.name))) {
    const hubFeatObjs = (capsByHub.get(hub.id) ?? [])
      .flatMap((hc) => store.capabilities.get(hc.id)?.data.features ?? [])
      .map((fid) => builtFeatures.get(fid))
      .filter(Boolean);
    const platNames = formatScenarioProdLabels(
      hubFeatObjs.filter((f) => f.product_tier === 'core-platform' || f.product_tier === 'included-operator'),
    );
    const addonNames = formatScenarioProdLabels(
      hubFeatObjs.filter((f) => f.product_tier === 'add-on-product'),
    );
    const parts = [hub.data.summary];
    if (platNames.length > 0) parts.push(`Included with OpenShift: ${platNames.join(', ')}.`);
    if (addonNames.length > 0) parts.push(`Optional add-ons: ${addonNames.join(', ')}.`);
    const customerPart = hub.data.customer_responsibility
      ? `Customer & external responsibility: ${hub.data.customer_responsibility}`
      : 'Organizational policies, approvals, and formal audit sign-off stay with your GRC team.';
    flashcards.push({
      id: `comp:hub:${hub.id}`,
      deck: 'compliance',
      prompt: `How do platform controls and your team share compliance for: ${hub.data.name}?`,
      answer: parts.join(' '),
      talk_track: customerPart,
      hint: `Shared control hub · NIST pivot: ${(hub.data.nist_pivot ?? []).join(', ')}`,
      difficulty: 'intermediate',
      route: '/frameworks',
    });
  }

  for (const fw of [...store.frameworks.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const profs = fw.data.scannable_by ?? [];
    const scanNote = fw.data.scannable_note ? ` ${fw.data.scannable_note}` : '';
    const fwLabel = formatFrameworkLabel(fw.data.name, fw.data.version);
    flashcards.push({
      id: `comp:fw:${fw.id}`,
      deck: 'compliance',
      prompt: `How does OpenShift support technical evidence for ${fwLabel}?`,
      answer: `Published by ${fw.data.publisher}. ${profs.length > 0 ? `Once installed and scheduled, the included OpenShift Compliance Operator scans technical platform rules using profiles (${profs.join(', ')}), while manual and organizational controls stay with process and GRC.` : 'Mapped across shared technical control hubs on OpenShift so built-in platform controls (and optional add-ons where chosen) supply objective technical evidence while people and GRC complete formal audit sign-off.'}`,
      talk_track: profs.length > 0
        ? `Instead of annual manual checklists, the included OpenShift Compliance Operator runs ${profs.join(', ')} on schedule to produce repeatable technical platform and node evidence alongside your manual and organizational controls.${scanNote}`
        : `Because related controls map into shared hubs, technical evidence collected once on OpenShift supports ${fw.data.name} alongside other mapped benchmarks and regulations.${scanNote}`,
      hint: `Global framework · ${fw.data.publisher}`,
      difficulty: 'basic',
      route: `/framework/${fw.id}`,
    });
  }
  // Deck 3: Which Product Solves It? (4-Layer Scenario Quiz — zero YAML duplication!)
  for (const cap of [...store.capabilities.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const featObjs = (cap.data.features ?? []).map((fid) => builtFeatures.get(fid)).filter(Boolean);
    const platProds = formatScenarioProdLabels(
      featObjs.filter((f) => f.product_tier === 'core-platform' || f.product_tier === 'included-operator'),
    );
    const addonProds = formatScenarioProdLabels(
      featObjs.filter((f) => f.product_tier === 'add-on-product'),
    );
    const prodParts = [cap.data.concept];
    if (platProds.length > 0) prodParts.push(`Included with OpenShift: ${platProds.join(', ')}.`);
    if (addonProds.length > 0) prodParts.push(`Optional add-ons: ${addonProds.join(', ')}.`);
    const sl = cap.data.solution_layers ?? {};
    const layerSummary = [
      sl.process ? `1. Process: ${sl.process}` : null,
      sl.architecture ? `2. Architecture: ${sl.architecture}` : null,
      sl.platform ? `3. OpenShift Built-in: ${sl.platform}` : null,
      sl.products ? `4. Add-on Products: ${sl.products}` : null,
      sl.partners ? `Partners: ${sl.partners}` : null,
    ].filter(Boolean);
    const layerKeys = ['process', 'architecture', 'platform', 'products', 'partners'].filter((k) => Boolean(sl[k]));
    const modeLabel = deliveryModeLabels[cap.data.delivery_mode ?? 'platform'] ?? (cap.data.delivery_mode ?? 'Built-in platform');
    flashcards.push({
      id: `scen:${cap.id}`,
      deck: 'scenario',
      prompt: `How does the 4-layer model solve: ${cap.data.name}?`,
      answer: prodParts.join(' '),
      ...(layerSummary.length > 0 ? { talk_track: layerSummary.join(' | ') } : {}),
      hint: `Scenario · ${modeLabel} solution`,
      ...(layerKeys.length > 0 ? { layers: layerKeys } : {}),
      difficulty: 'intermediate',
      route: `/capability/${cap.id}`,
    });
  }
  // Deck 4: Plain-English Glossary & Platform Terms
  for (const t of otherTerms) {
    flashcards.push({
      id: `term:${t.id}`,
      deck: 'glossary',
      prompt: formatTermPrompt(t.term),
      answer: t.definition,
      ...(t.analogy ? { analogy: t.analogy } : {}),
      ...(t.aliases?.length ? { hint: `Also called: ${t.aliases.join(', ')}` } : {}),
      route: `/glossary/${t.id}`,
    });
  }
  // Deck 3 & 4: Customer Objections & Customer Q&As
  for (const rec of sortedTracks) {
    for (let i = 0; i < (rec.data.objections ?? []).length; i++) {
      const obj = rec.data.objections[i];
      flashcards.push({
        id: `obj:${rec.id}:${i}`,
        deck: 'objection',
        prompt: `"${obj.they_say}"`,
        answer: obj.reply,
        hint: `Customer objection · ${rec.data.name}`,
        track_id: rec.id,
        track_name: rec.data.name,
        route: `/track/${rec.id}`,
      });
    }
    const trackQs = questionsByTrack.get(rec.id) ?? [];
    for (const q of trackQs) {
      const layerSet = new Set();
      for (const cid of q.capabilities) {
        const cap = builtCapSummaries.get(cid);
        if (cap?.solution_layers) {
          for (const k of Object.keys(cap.solution_layers)) layerSet.add(k);
        }
      }
      flashcards.push({
        id: `q:${q.id}`,
        deck: 'question',
        prompt: q.text,
        answer: appendNonGaNoticeForQuestion(q, q.answer),
        ...(q.say_it_like_this ? { talk_track: q.say_it_like_this } : {}),
        ...(q.why_they_ask ? { hint: q.why_they_ask } : {}),
        track_id: rec.id,
        track_name: rec.data.name,
        ...(q.difficulty ? { difficulty: q.difficulty } : {}),
        ...(layerSet.size > 0 ? { layers: [...layerSet] } : {}),
        route: `/track/${rec.id}?q=${q.slug}`,
      });
    }
  }
  // Deck 5: Honest Limits ("Know when to say no")
  for (const g of builtGaps.values()) {
    const gapTrack = gapFirstTrack.get(g.id);
    flashcards.push({
      id: `gap:${g.id}`,
      deck: 'limit',
      prompt: `Customer asks about "${g.name}" — does Red Hat cover this?`,
      answer: `${g.statement}${g.mitigation ? ` ${g.mitigation}` : ''}`,
      hint: `Handled by: ${g.who_does_it}`,
      route: gapTrack ? `/track/${gapTrack}` : '/tracks',
    });
  }
  if (!fixedMeta) {
    for (const c of flashcards) {
      if (c.answer) c.answer = normalizeStandaloneCardText(c.answer);
      if (c.talk_track) c.talk_track = normalizeStandaloneCardText(c.talk_track);
    }
    writeOutJson('flashcards.json', { cards: flashcards });
  }

  // 23. Meta (meta.json) — written last so data_size_bytes reflects the full release
  const counts = {
    segments: store.segments.size,
    audiences: store.audiences.size,
    products: store.products.size,
    features: store.features.size,
    capabilities: store.capabilities.size,
    tracks: store.tracks.size,
    questions: store.questions.size,
    demos: store.demos.size,
    frameworks: store.frameworks.size,
    controls: builtControls.size,
    regulations: store.regulations.size,
    topics: store.topics.size,
    terms: store.terms.size,
    resources: store.resources.size,
    news: store.news.size,
    cves: store.cves.size,
  };
  const metaPayload = {
    schema_version: SCHEMA_VERSION,
    built: builtIso,
    commit: repoMeta.commit,
    repo_url: repoMeta.repoUrl,
    branch: repoMeta.branch,
    counts,
    data_size_bytes: totalBytes,
  };
  writeOutJson('meta.json', metaPayload);
  pruneStaleFiles(outDir);

  if (totalBytes > dataBudgetBytes) {
    throw new Error(
      `Built data size (${totalBytes} bytes) exceeds budget (${dataBudgetBytes} bytes).`,
    );
  }

  if (!quiet) {
    console.log(
      `Built data release into ${path.relative(ROOT, outDir)} (${(totalBytes / 1024).toFixed(1)} KB, ${Object.values(counts).reduce((a, b) => a + b, 0)} nodes, ${searchDocs.length} search docs).`,
    );
  }

  return { totalBytes, counts, unmappedCoFrameworks: [...unmappedCoFrameworks], warnings: val.warnings };
}

// CLI entry point
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let contentDir = path.join(ROOT, 'content');
  let importedDir = path.join(ROOT, 'imported');
  let outDir = path.join(ROOT, 'site', 'public', 'data');
  let checkIssueForm = true;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--content' && args[i + 1]) {
      contentDir = path.resolve(args[++i]);
      checkIssueForm = false;
    } else if (args[i] === '--imported' && args[i + 1]) {
      importedDir = path.resolve(args[++i]);
    } else if (args[i] === '--out' && args[i + 1]) {
      outDir = path.resolve(args[++i]);
    }
  }
  buildData({ contentDir, importedDir, outDir, checkIssueForm });
}
