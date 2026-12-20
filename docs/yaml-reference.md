# YAML reference

This tab is the single, complete definition of the content files: where each one lives, what it is called, which fields it has, and how files link to each other. The Build specification, the authoring skill, the validator and the templates all follow it. **An agent or contributor never adds a type, a folder or a field that is not on this tab.** Anything new goes under an `x-` field (shown by the generic block) until an engine release adds it here.

## 1. How linking works

### One fact, one file

Every fact is written once, in the file of the thing it describes. A feature's stage lives on the feature. A control's hub lives on the control. A CISO's view of a capability lives on the capability. Nothing is copied into a second file, ever. Other files point to it by ID.

### Links are IDs in typed fields

A link is a plain ID in a field whose name says what it points to: `capabilities: [risk-based-prioritization]`, `hub: vulnerability-management`, `cves: [CVE-2026-31431]`. There are no prefixes, no paths and no URLs to internal content. The validator checks that every ID exists and is of the right type.

### Links only point to more stable layers

Content is arranged in ten layers, from the most stable to the most volatile. **A file may only point to files in its own layer or in a layer above it in this list. It never points to a layer below it.**

| Layer | Types | Changes |
| --- | --- | --- |
| 1 · Vocabularies | stages, maturity, resolution, intents, domains, tags, components, link-types | Almost never |
| 2 · People | segments, audiences | Rarely |
| 3 · Portfolio | products, features | Each product release |
| 4 · Learn | labs (links to hands-on material, wherever it lives) | When labs change |
| 5 · Compliance | hubs, frameworks and controls, regulations | When a standard or law changes |
| 6 · Capabilities | capabilities, gaps | When the portfolio's answer changes |
| 7 · Proof | demos (walkthroughs and demos), manual-rule resolutions | Each product release |
| 8 · Use cases | tracks, questions | As the field asks new things |
| 9 · Library | topics, glossary terms, resources | Weekly |
| 10 · Pulse | CVEs, news | Daily |
| Imported | Compliance Operator rules, ATT&CK techniques, crosswalks, docs catalog, VEX snapshots | By script only |

Imported files can be pointed to from any layer. The validator follows no links out of them; the build matches them to content (section 17).

**Why:** adding something volatile (a news item, a CVE, a demo) never requires editing something stable (a capability, a feature, a control). Stable files stay small and rarely conflict in pull requests.

### Reverse links are computed, never written

Because links only point one way, the other direction is computed by the build. Nobody ever writes "used by" lists.

| Page | Computed from |
| --- | --- |
| A capability's questions, demos and news | Every question, demo and news item whose `capabilities` lists it |
| A question's features and stages | Its capabilities' `features`, and those features' `stages` |
| A question's frameworks and regulations | Its capabilities' `hubs` → every control and regulation pointing to those hubs |
| A question's demos | Every demo whose `capabilities` overlaps the question's (the question's `demo` field pins one first) |
| A track's stage strip | The union of the stages of all its questions |
| A product page | Its `features/` folder, and the capabilities that list those features |
| A control page | Its hub → every capability pointing to that hub → every question using those capabilities |
| A CVE page | The news items whose `cves` lists it, its VEX snapshot, its demos |
| A topic page | Its own `questions` and `capabilities`, plus every news item and resource whose `topics` lists it |
| A segment's view | Every `segment_notes.<segment>`; every question, regulation and news item whose `segments` lists it; every track whose `featured_for` lists it |
| An audience's view | Every `outcomes` (for executives and managers), `audiences.<id>` framing, every demo, lab, resource and track objection whose `audiences` lists it, and every news item with an `audiences.<id>` framing |

### What lives in a segment or an audience file

Segment and audience files are **definitions, not containers**. `fsi.yaml` says what FSI is; it does not list FSI questions. `ciso.yaml` says what a CISO cares about; it does not hold CISO answers.

Content specific to a segment or an audience lives **inside the fact it changes**, keyed by the segment or audience ID:

| To say… | Write it in | Field |
| --- | --- | --- |
| "For FSI, mention remediation SLAs" on one question | the question | `segment_notes.fsi` |
| "FSI customers usually ask about the regulator" for a whole track | the track | `segment_notes.fsi` |
| "This question only matters to Public Sector" | the question | `segments: [public-sector]` |
| "DORA applies to FSI" | the regulation | `segments: [fsi]` |
| "This news matters most to Telco" | the news item | `segments: [telco]` |
| What a capability means to a CISO (risk, metric, effort, money) | the capability | `outcomes` (one block, used for every executive and manager audience) |
| A better CISO answer for one specific question (rare) | the question | `audiences.ciso` |
| "This demo is right for a CISO" | the demo | `audiences: [ciso]` |
| "This whitepaper is for architects" | the resource | `audiences: [security-architect]` |
| What to tell a platform engineer about a news item | the news item | `audiences.platform-engineer` |

### Worked example: Copy Fail, end to end

1. `content/pulse/news/2026/04/copy-fail.yaml` (layer 10) says what happened and points to `cves: [CVE-2026-31431]`, `topics: [ai-found-vulnerabilities, container-escape-mitigation]` and `answer_with.capabilities: [behavioral-baselines, platform-vulnerability-management, stronger-runtime-isolation, workload-privilege-guardrails]`.
2. `content/pulse/cves/2026/CVE-2026-31431.yaml` (layer 10) says the component is `linux-kernel`, which versions are affected and fixed, and points to the demos for "are your own workloads affected".
3. `imported/vex/2026/CVE-2026-31431.yaml` holds Red Hat's status per product, from `npm run import:vex`.
4. `content/capabilities/detection/behavioral-baselines.yaml` (layer 6) points to the RHACS feature and its hub, and has the executive `outcomes`. It does not know the news exists.
5. The build joins it all: the Today card shows the news, the VEX verdicts and the walkthroughs, and the news page adds the controls and, for a CISO, the capability outcomes. Not one sentence was copied, and no stable file was edited.

## 2. Folder tree

```
content/
├─ _vocab/                          LAYER 1 · one file per vocabulary
│  ├─ stages.yaml  maturity.yaml  resolution.yaml  intents.yaml
│  └─ domains.yaml  tags.yaml  components.yaml  link-types.yaml
├─ people/                          LAYER 2
│  ├─ segments/<segment>.yaml
│  └─ audiences/<audience>.yaml
├─ portfolio/                       LAYER 3
│  └─ <product>/
│     ├─ _product.yaml
│     ├─ releases.yaml              optional: verbose per-version What's New & deprecations
│     └─ features/<feature>.yaml
├─ learn/labs.yaml                  LAYER 4 · one list file
├─ compliance/                      LAYER 5
│  ├─ hubs/<hub>.yaml
│  ├─ frameworks/<framework>/
│  │  ├─ _framework.yaml
│  │  └─ controls.yaml
│  └─ regulations/<region>/<regulation>.yaml
├─ capabilities/<domain>/<capability>.yaml    LAYER 6 · <domain> is a sorting folder
├─ gaps/<gap>.yaml                            LAYER 6
├─ proof/                           LAYER 7
│  ├─ <domain>/<demo>.yaml          <domain> is a sorting folder
│  └─ manual-rules.yaml             resolutions of manual Compliance Operator rules
├─ use-cases/                       LAYER 8
│  └─ <track>/
│     ├─ _track.yaml
│     └─ questions/<question>.yaml
├─ library/                         LAYER 9
│  ├─ topics/<topic>.yaml
│  ├─ glossary/<a-z>/<term>.yaml    <a-z> is a sorting folder: first letter of the file name, 0-9 when it starts with a digit
│  └─ resources/<kind>/<resource>.yaml   <kind> is a sorting folder: a key from link-types.yaml
└─ pulse/                           LAYER 10
   ├─ _sources.yaml                 feeds the triage queue reads (not content)
   ├─ cves/<yyyy>/<CVE-ID>.yaml     <yyyy> is a sorting folder: the CVE's year
   └─ news/<yyyy>/<mm>/<news>.yaml  sorting folders: year and month of `date`
imported/                           SCRIPT-GENERATED ONLY
├─ compliance-operator/rules.yaml
├─ mitre/attack-containers.yaml
├─ crosswalks/_sources.yaml         hand-edited: crosswalk input files to import
├─ crosswalks/<source>-to-<target>.yaml
├─ docs/_sources.yaml               hand-edited: documentation repositories to harvest
├─ docs/<product>/<version>.yaml
├─ docs/<product>/<version>-whats-new.yaml
└─ vex/<yyyy>/<CVE-ID>.yaml
```

No folder is expected to hold more than about 100 files: capabilities and demos are split by domain, glossary by letter, resources by kind, news by month and CVEs by year.

## 3. IDs

**Rule 1: the ID comes from the path, never from a field.** Files have no `id:` field.

**Rule 2: sorting folders are not part of the ID.** Folders marked as sorting folders exist only to keep folders small. The ID of a file inside one is its file name alone, so moving a file between sorting folders never changes its ID or breaks a link. The validator checks that the sorting folder is right (a valid domain, the first letter, the year of the date) and that file names are unique within the type.

**Rule 3: everything else in the path is part of the ID.**

| Type | Path | ID |
| --- | --- | --- |
| vocabulary entry | `content/_vocab/stages.yaml`, entry `key: runtime` | `runtime` (unique within that vocabulary) |
| segment | `content/people/segments/fsi.yaml` | `fsi` |
| audience | `content/people/audiences/ciso.yaml` | `ciso` |
| product | `content/portfolio/rhacs/_product.yaml` | `rhacs` |
| product releases | `content/portfolio/rhacs/releases.yaml` | `rhacs` (keyed by product folder) |
| feature | `content/portfolio/rhacs/features/risk-ranking.yaml` | `rhacs/risk-ranking` |
| lab | entry `key: rbac-built-in-roles` in `content/learn/labs.yaml` | `rbac-built-in-roles` |
| hub | `content/compliance/hubs/vulnerability-management.yaml` | `vulnerability-management` |
| framework | `content/compliance/frameworks/pci-dss-4/_framework.yaml` | `pci-dss-4` |
| control | entry `key: "6.3"` in `content/compliance/frameworks/pci-dss-4/controls.yaml` | `pci-dss-4:6.3` |
| regulation | `content/compliance/regulations/eu/dora.yaml` | `eu/dora` |
| capability | `content/capabilities/vulnerability/risk-based-prioritization.yaml` | `risk-based-prioritization` |
| gap | `content/gaps/virtual-patching.yaml` | `virtual-patching` |
| demo | `content/proof/identity/rbac-default-roles.yaml` | `rbac-default-roles` |
| manual-rule resolution | entry in `content/proof/manual-rules.yaml` | the rule name it resolves |
| track | `content/use-cases/vulnerability-management/_track.yaml` | `vulnerability-management` |
| question | `content/use-cases/vulnerability-management/questions/what-to-fix-first.yaml` | `vulnerability-management/what-to-fix-first` |
| topic | `content/library/topics/post-quantum-readiness.yaml` | `post-quantum-readiness` |
| term | `content/library/glossary/v/vex.yaml` | `vex` |
| resource | `content/library/resources/whitepaper/nist-sp-800-190.yaml` | `nist-sp-800-190` |
| CVE | `content/pulse/cves/2026/CVE-2026-31431.yaml` | `CVE-2026-31431` |
| news | `content/pulse/news/2026/04/copy-fail.yaml` | `copy-fail` |
| Compliance Operator rule | entry in `imported/compliance-operator/rules.yaml` | the rule name |
| ATT&CK technique | entry in `imported/mitre/attack-containers.yaml` | the technique ID, for example `T1610` |
| docs topic | entry in `imported/docs/<product>/<version>.yaml` | `<product>-<version>:<book>/<section>`, for example `rhacs-5.0:operating/evaluate-security-risks` |
| VEX snapshot | `imported/vex/2026/CVE-2026-31431.yaml` | the CVE ID; always reached through the CVE file |

Hubs and tracks live in separate namespaces, so a hub and a track may share a name (`vulnerability-management`).

**IDs for seed content.** Take the name from the seed tables (Concepts and tracks, Track mappings) and convert it: lowercase, `&` becomes `and`, every other character that is not a letter or a digit becomes a hyphen, and repeated hyphens collapse.

- **Tracks:** the track name. `Data Protection & Confidential Computing` → `data-protection-and-confidential-computing`.
- **Capabilities:** the name in the Capability column. `Risk-based prioritization` → `risk-based-prioritization`; `Behavioral baselines` → `behavioral-baselines`. A cell that names several (`Post-quantum key exchange; crypto agility; crypto inventory`) is several capabilities. The same name in two tracks is one capability. These pairs are one capability and use the first ID: `Risk-based prioritization` and Risk ranking; `Minimal base images` and Minimal, maintained bases; `Encryption in transit` and In-transit encryption.
- **Questions:** the shortest phrase from the question's own words that identifies it, two to six words: `what-to-fix-first`, `new-critical-cve`, `are-we-ready-for-post-quantum`.
- **Features:** what the feature is, in two to four words, under its product folder: `rhacs/risk-ranking`.
- **Hubs:** the shared idea, without words like "continuous" or "management of": `vulnerability-management`.

**File names and list keys:** lowercase kebab-case, ASCII, at most 60 characters: `what-to-fix-first.yaml`, `key: rbac-built-in-roles`. The one exception: CVE files use the CVE ID exactly (`CVE-2026-31431.yaml`). A leading underscore marks a folder's own description file (`_track.yaml`, `_product.yaml`, `_framework.yaml`).

## 4. Writing rules for every file

- Start with the schema line, so editors autocomplete and underline errors: `# yaml-language-server: $schema=<relative path>/schemas/<type>.schema.json`. Templates already have it.
- Two spaces of indentation. At most three levels: a top-level field, the list or map inside it, and the fields of each entry (as in `steps` or `discovery`).
- Rich text fields (`answer`, `primer`, `what_happened`, `releases.yaml` `summary`/`what_changed`/`why_it_matters`, `labs.yaml` `goal`/`why`/`expect`) render Markdown. Plain-text UI fields (`name`, `title`, `term`, `say_it_like_this`, `why_they_ask`, `story.*`, `objections[].reply`, `discovery.*`, `segment_notes.*`, `talk_track_30s`, `they_will_ask`, `solution_layers.*`, `outcomes.*`, `coverage_note`, `auditor_guidance.*`, `controls[].title/resolution_note`) MUST stay plain text with zero raw Markdown (`**`, `*`, `` ` ``).
- Long text uses `|` (keep line breaks) or `>` (fold into one paragraph).
- Dates are written `'2026-12-15'` (quoted ISO text). Versions are always quoted: `"5.0"`.
- No anchors (`&`), aliases (`*`), merge keys (`<<`), tags (`!`), or multiple documents (`---`) in one file.
- Lists of IDs on one line when short: `capabilities: [risk-based-prioritization, exploitability-analysis]`.
- An optional field that has nothing to say is left out, never written empty.

## 5. Common fields

Every file under `content/` accepts these, except list files (vocabularies, learn, controls, manual rules), `content/portfolio/<product>/releases.yaml`, and the files of section 17, whose entries carry only their own fields.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `owner` | text | yes | GitHub handle of the person responsible (a person, not a team) |
| `status` | `draft` \| `reviewed` | yes | Drafts show a grey "Draft" label and never enter training exports |
| `reviewed` | date | when `status: reviewed` | Last review date; after 6 months the UI shows "Review due" |
| `tags` | list of keys from `tags.yaml` | no | Clickable search filters |
| `links` | list of `{type, title, url}` | no | External links; `type` is a key from `link-types.yaml` |
| `x-<name>` | any simple value or list | no | Experimental field, shown in a generic block until an engine release adds it here |

The optional blocks `sku`, `labs`, `versions`, `support` and `partners` are defined on the types that accept them.

## 6. Layer 1 · Vocabularies (`content/_vocab/`)

Each vocabulary file is a list. Every entry has `key` (kebab-case, unique in the file) and `label` (display text), plus the fields below. Only the project owner changes vocabularies.

| File | Extra fields per entry | Day-one keys |
| --- | --- | --- |
| `stages.yaml` | `description` | `source`, `build`, `at-rest`, `deploy`, `runtime`, `platform`, `evidence` |
| `maturity.yaml` | `color` (PatternFly Label color), `guidance` | `ga` (green, "Sell it"), `tech-preview` (orange, "Show it, don't promise it"), `dev-preview` (purple), `verify` (grey, "Check with the product team") |
| `resolution.yaml` | `description` | `automatic` (a Compliance Operator rule checks it), `via-product` (a feature covers it), `process` (the customer does it; we help evidence it) |
| `intents.yaml` | `description` | `what-is-it`, `why-it-matters`, `how-it-works`, `how-to-prove`, `how-to-roll-out`, `cost-and-consolidation`, `comparison`, `limits`, `compliance`, `whats-new` |
| `domains.yaml` | `description` | `visibility`, `vulnerability`, `supply-chain`, `network`, `identity`, `secrets`, `detection`, `compliance`, `governance`, `platform`, `data-protection`, `resilience`, `sovereignty`, `ai-security` |
| `tags.yaml` | none | grows by pull request |
| `components.yaml` | `kind`: `library` \| `kernel` \| `platform`; `purl` (optional package URL prefix) | `linux-kernel` (kernel), `log4j-core` (library), `openssl` (library), `openssh` (platform), `runc` (platform) |
| `link-types.yaml` | `icon` (PatternFly icon name) | `docs`, `release-notes`, `blog`, `video`, `interactive-demo`, `whitepaper`, `reference-architecture`, `advisory`, `regulator-guidance`, `analyst-note` |

```yaml
# content/_vocab/components.yaml
- key: linux-kernel
  label: Linux kernel
  kind: kernel
- key: log4j-core
  label: Apache Log4j core
  kind: library
  purl: pkg:maven/org.apache.logging.log4j/log4j-core
```

The component `kind` is shown as a label on the CVE card and tells the SA where to look; it never picks walkthroughs (the CVE `demos` field does, section 14): `library` → inside images and SBOMs; `kernel` and `platform` → on the nodes, not in the images.

## 7. Layer 2 · People

### Segment · `content/people/segments/<segment>.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | Tile title: "Financial Services" |
| `hint` | text | yes | One line under the title: "Banks, insurers, central banks, payments" |
| `classification` | text | no | How to classify borderline customers |

A segment never lists tracks or questions (that would point to a more volatile layer). Tracks say which segments they are featured for, with `featured_for` (section 13).

```yaml
# yaml-language-server: $schema=../../../schemas/segment.schema.json
name: Financial Services
hint: Banks, insurers, central banks, payments
classification: By business, not legal form. A central bank is FSI.
owner: jdoe
status: reviewed
reviewed: '2026-12-15'
```

Day-one segments: `fsi`, `public-sector`, `telco`, `energy-and-utilities`, `healthcare`, `cross-industry`. `cross-industry` means "no segment filter": its tile shows every question, with no notes and no regulations. No question, track, regulation or news item may list it; the validator rejects it.

### Audience · `content/people/audiences/<audience>.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | "CISO / head of security" |
| `group` | `executive` \| `manager` \| `practitioner` | yes | Decides how answers are composed (Build specification, section 6a) |
| `cares_about` | list of text | yes | Two to four lines, shown as a reminder above every answer for this audience |
| `speak_in` | text | yes | How to talk to them |
| `avoid` | text | yes | What not to do in front of them |
| `first_demo_minutes` | number | no | Demos longer than this are not offered by default (executives: 5) |

```yaml
# yaml-language-server: $schema=../../../schemas/audience.schema.json
name: CISO / head of security
group: executive
cares_about:
  - Lower and measurable risk
  - Regulatory exposure and board reporting
  - Budget, consolidation, total cost
speak_in: Risk, outcomes, timelines and money. One number beats ten features.
avoid: CLI commands, YAML, product internals, feature lists.
first_demo_minutes: 5
owner: jdoe
status: reviewed
reviewed: '2026-12-15'
```

Day-one audiences: `ciso`, `it-director` (executive); `risk-compliance` (manager); `security-architect`, `security-engineer`, `platform-engineer`, `devsecops-engineer`, `developer`, `network-engineer` (practitioner).

## 8. Layer 3 · Portfolio

### Product · `content/portfolio/<product>/_product.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | Full product name |
| `short` | text | yes | Name used on chips and tables: "RHACS" |
| `summary` | text | yes | One or two sentences, plain language |
| `upstream` | list of text | no | Open source projects it is built on |
| `docs` | URL | yes | Product documentation home on docs.redhat.com |
| `vex_match` | list of text | no | CPE patterns or product names in Red Hat VEX files that mean this product, for CVE cards |
| `sku` | block | no | `offerings` (list of names), `sku_ids` (list of internal part numbers, never guessed), `notes` |
| `links`, `tags` | common | no |  |

```yaml
# yaml-language-server: $schema=../../../schemas/product.schema.json
name: Red Hat Advanced Cluster Security for Kubernetes
short: RHACS
tier: add-on-product
summary: Kubernetes-native security from build to runtime, across every cluster.
upstream: [StackRox]
docs: https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/
vex_match: ["cpe:/a:redhat:advanced_cluster_security"]
sku:
  offerings: [Red Hat Advanced Cluster Security for Kubernetes, Red Hat OpenShift Platform Plus]
  notes: Also available as a managed cloud service.
owner: jdoe
status: reviewed
reviewed: '2026-12-15'
```

Product folder names (34 OpenShift-ecosystem products; do NOT add standalone RHEL or Ansible): `ocp`, `cert-manager`, `compliance-operator`, `external-secrets`, `file-integrity-operator`, `gitops`, `netobserv`, `oadp`, `openshift-logging`, `openshift-pipelines`, `openshift-virtualization`, `sandboxed-containers`, `secrets-store-csi`, `security-profiles-operator`, `service-mesh`, `trustee`, `ztwim`, `acm`, `conforma`, `connectivity-link`, `hardened-images`, `keycloak`, `lightspeed`, `lightwell`, `openshift-ai`, `quay`, `rhacs`, `rhads-ssc`, `rhcs`, `rhda`, `rhdh`, `tas`, `tpa`, `trusted-libraries`. Operators that ship as their own product get their own folder; platform features (SCCs, TLS profiles, etcd encryption) live under `ocp`.

### Product releases · `content/portfolio/<product>/releases.yaml`

Optional verbose per-version "What's new" & deprecations briefing (validated by `schemas/releases.schema.json`). Newest version MUST be first in `releases:`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `product` | product ID | yes | Must match the parent product folder name (`rhacs`, `ocp`, etc.) |
| `updated` | quoted date | yes | Last verification date (`"2026-12-16"`) |
| `releases` | list | yes | Ordered newest-first; each entry has `version` (quoted), `status` (`current` \| `eus` \| `previous` \| `upcoming`), `released`, `headline`, `summary`, `highlights` (`title`, `kind`: `new` \| `enhanced` \| `security` \| `tech-preview` \| `dev-preview` \| `deprecated` \| `removed`, `what_changed`, `why_it_matters`, `source`), optional `deprecations` (`item`, `impact`, `replacement`), and `release_notes_url` |

### Feature · `content/portfolio/<product>/features/<feature>.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | What it is, not the menu name: "Risk ranking across deployments" |
| `summary` | text | yes | One sentence: what it does and how |
| `stages` | list of stage keys | yes | Every stage where it acts. This is the only place stages are written |
| `maturity` | maturity key | yes | From the release notes of the version in `since` |
| `since` | version | no | Product version where it reached this maturity |
| `docs_ref` | docs topic ID | one of these two | Preferred: a topic from `imported/docs/` |
| `docs` | URL | one of these two | Only when no docs catalog exists yet for the product |
| `versions` | block | no | `ga_in`, `deprecated_in`, `removed_in` (quoted versions) |
| `support` | text | no | Platform limits, shown in a popover on the maturity label |
| `sku`, `links`, `tags` |  | no | As on the product, when the feature is sold differently |

The product is never written: it is the folder.

```yaml
# yaml-language-server: $schema=../../../../schemas/feature.schema.json
name: Risk ranking across deployments
summary: Ranks deployments by combined risk from fixable CVEs, severity, exposure and privileges.
stages: [runtime, deploy]
maturity: ga
since: "4.0"
docs_ref: rhacs-5.0:operating/evaluate-security-risks
owner: jdoe
status: reviewed
reviewed: '2026-12-15'
```

## 9. Layer 4 · Learn (`content/learn/labs.yaml`)

Self-contained, digestible hands-on lab guides rendered directly inside the app (`#/labs` and `#/lab/<key>`). Never link to raw external `.adoc` files on GitHub; use `url` strictly for the official `docs.redhat.com` reference documentation.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `key` | kebab-case text | yes | The lab ID |
| `title` | text | yes |  |
| `url` | URL | yes | Official `docs.redhat.com` reference documentation link |
| `level` | `basic` \| `intermediate` \| `advanced` | yes |  |
| `audiences` | list of audience IDs | no | Who it is right for; drives "Go deeper" |
| `minutes` | number | no | Typical time to complete |
| `lab_status` | `ready` \| `wip` | yes | `wip` labs are shown greyed with "In progress" |
| `summary` | text | no | Plain-English 1-sentence overview |
| `goal` | text | no | What the learner proves by completing this lab |
| `analogy` | text | no | Everyday analogy explaining the concept without jargon |
| `steps` | list of `{title, why, command?, expect}` | no | 3–4 digestible in-app steps with copyable commands |

```yaml
# content/learn/labs.yaml
- key: rbac-built-in-roles
  title: Who Really Has Access? (Default RBAC in Action)
  url: https://docs.redhat.com/en/documentation/openshift_container_platform/5.0/secure-post_install_using_rbac_to_define_and_apply_permissions
  level: basic
  audiences: [platform-engineer, security-engineer]
  minutes: 20
  lab_status: ready
  summary: Verify what built-in view, edit, and admin roles allow using oc auth can-i.
  goal: Prove least-privilege RBAC enforcement on a disposable project without logging in as the test user.
  analogy: Built-in RBAC roles work like office keycards that unlock only the rooms a role needs.
  steps:
    - title: Create a disposable project and bind view access
      why: Isolates RBAC experiments from shared workloads.
      command: oc new-project rbac-lab && oc policy add-role-to-user view dev-user -n rbac-lab
      expect: Project rbac-lab created and view role bound to dev-user.
```

Capabilities point to labs with `labs`, demos with `lab`, tracks with `labs`.

## 10. Layer 5 · Compliance

### Hub · `content/compliance/hubs/<hub>.yaml`

A hub is a common control: the one idea that equivalent controls in many frameworks share.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | "Continuous vulnerability management" |
| `summary` | text | yes | One sentence |
| `customer_responsibility` | text | no | What stays on the customer's organization / external systems (shown in the Shared Responsibility Blueprint) |
| `nist_pivot` | list of text | yes | NIST SP 800-53 Rev 5 control IDs that anchor the hub: `[RA-5, SI-2]` |

### Framework · `content/compliance/frameworks/<framework>/_framework.yaml`

One folder per major version (`pci-dss-4`, `nist-800-53-r5`, `iso-27001-2022`, `cis-controls-v8`, `cis-ocp`, `disa-stig-ocp`, `nerc-cip`). Minor revisions change `version`, not the folder.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | Name of the version in force: "PCI DSS v4.0.1" |
| `version` | version | yes | `"4.0.1"` |
| `publisher` | text | yes |  |
| `url` | URL | yes | Official page |
| `aliases` | list of text | yes | What people type: `[PCI, PCI DSS, PCI DSS 4]`; every control is searchable as "\<alias> \<key>" |
| `scannable_by` | list of text | no | Compliance Operator profile names that check it |
| `scannable_note` | text | no | Explicit version-alignment or scope caveat displayed alongside `scannable_by` profiles on Framework, Control, Search, and Flashcard surfaces (e.g., NIST Rev 4 baselines vs Rev 5; CIS OCP v2.0.0 vs v1.8) |
| `co_annotation` | block | no | How Compliance Operator rules name this framework: `name`, the suffix of the rule annotation (`PCI-DSS` in `control.compliance.openshift.io/PCI-DSS`), and `strip_prefix`, the text removed from each annotation value before it is matched to a control `key` (`Req-` for PCI DSS, so `Req-6.3` matches `"6.3"`). Without it, no rule maps to this framework |
| `license_note` | text | no | When control titles must stay short for licensing (ISO) |
| `auditor_guidance` | block | no | Auditor's Lens card rendered on the Framework detail page: `scope_and_isolation` (hard-isolation & audit-scope boundary), `what_auditors_ask` (list), `dont_say_this` (list of SA traps to avoid), and `evidence_artifacts` (list of artifacts to prepare) |

### Controls · `content/compliance/frameworks/<framework>/controls.yaml`

A list; one entry per control. Only keys and short titles, never the licensed text.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `key` | text, quoted | yes | The control ID within the framework: `"6.3"`, `"RA-5"`, `"A.8.8"` |
| `title` | text | yes | Short paraphrased or public-domain title only (never copy verbatim copyrighted text from ISO, PCI, or CIS) |
| `hub` | hub ID | yes | The one hub it maps to. A control that fits two hubs is mapped to the closer one |
| `relation` | `equal` \| `subset` \| `superset` \| `intersects` | yes | How the control relates to the hub (NIST IR 8477) |
| `resolution` | `automatic` \| `via-product` \| `process` | no | Optional override when the control itself is organizational, legal, physical, HR/training, or outside container scope (`process`), even if its hub has technical capabilities |
| `resolution_note` | text | no | Optional plain-English auditor scope/evidence note (shown as a warning alert on `process` controls and an info scope alert on `via-product`/`automatic` controls) |

```yaml
- key: "6.3"
  title: Security vulnerabilities are identified and addressed
  hub: vulnerability-management
  relation: intersects
```

### Regulation · `content/compliance/regulations/<region>/<regulation>.yaml`

`<region>` is `eu`, `gcc`, or an ISO 3166 two-letter country code in lowercase (`ae`, `sa`, `qa`, `gb`, `de`, `us`).

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | "Digital Operational Resilience Act (DORA)" |
| `aliases` | list of text | no | `[DORA]` |
| `kind` | `binding-regulation` \| `directive` \| `national-standard` \| `assessment-framework` \| `procurement-framework` | no | Legal/normative classification displayed on the Frameworks page and Regulation detail page |
| `summary` | text | no | Plain-English scope summary explaining who it applies to and how platform controls support (not replace) customer compliance |
| `countries` | list of ISO codes | no | Absent: the whole region |
| `segments` | list of segment IDs | yes | Where it usually applies |
| `hubs` | list of hub IDs | yes | The control areas it cites |
| `resolution` | resolution key | yes | Always `process` for laws, directives, national standards, and assessment frameworks |
| `in_force` | date | no | Primary effective or full-application date |
| `enforcement_note` | text | no | Staggered enforcement milestones, reporting deadlines, or revision context |
| `auditor_guidance` | block | no | Auditor's Lens card rendered on the Regulation detail page: `scope_and_isolation`, `what_auditors_ask`, `dont_say_this`, and `evidence_artifacts` |
| `url` | URL | yes | Official journal or regulator page only |

## 11. Layer 6 · Capabilities and gaps

### Capability · `content/capabilities/<domain>/<capability>.yaml`

The center of the graph: a vendor-neutral thing a customer needs, and how the portfolio delivers it. The domain is a sorting folder; it is not written in the file.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | Vendor-neutral: "Risk-based prioritization" |
| `concept` | text | yes | Plain-language primer, two to four sentences, no product names |
| `features` | list of feature IDs | yes | In the order they should be shown |
| `hubs` | list of `{hub, coverage, coverage_note}` | yes once reviewed | `coverage`: `partial` (with `"Covered: ... Still needed: ..."` `coverage_note`). Required when the capability is `reviewed` or used by a question in a reviewed track |
| `outcomes` | block | yes once reviewed | `risk`, `metric`, `effort`, `money`: one sentence each; the executive view used for every executive and manager audience. Same rule as `hubs` |
| `gaps` | list of gap IDs | no | Limits of this capability |
| `mitigates` | list of ATT&CK technique IDs | no |  |
| `labs` | list of lab keys | no | "Try it" |
| `not_applicable` | list of `{to, reason}` | no | Frameworks or regulations this capability does not address, each with a one-line reason; `to` is a framework ID, a regulation ID or an intent key. Read by the coverage report |
| `not_demonstrable` | text | no | Why no live demo or walkthrough is possible; accepted by validate, coverage, and audit-strict in place of a demo |
| `sku`, `links`, `tags` |  | no |  |

```yaml
# yaml-language-server: $schema=../../../schemas/capability.schema.json
name: Risk-based prioritization
concept: |
  Rank findings by real risk (fixable, known to be exploited, exposed, privileged)
  instead of by count, so effort goes to the few issues that matter.
features: [ocp/cluster-workload-visibility, rhacs/risk-ranking, tpa/vex-analysis]
hubs:
  - hub: vulnerability-management
    coverage: partial
    coverage_note: >-
      Covered: cluster workload inventory, combined CVE/exposure/privilege risk ranking, and VEX exploitability triage.
      Still needed: formal remediation SLAs, patching approvals, and non-container/OS vulnerability scanning.
outcomes:
  risk: Remediation effort goes to the small set of issues that are fixable, exploited and exposed.
  metric: Mean time to remediate critical, exploitable CVEs in production.
  effort: Uses scanners the platform already runs.
  money: Fewer emergency patch cycles; one policy engine from build to runtime.
mitigates: [T1190]
owner: jdoe
status: reviewed
reviewed: '2026-12-15'
```

### Gap · `content/gaps/<gap>.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | The need: "Blocking an exploit against an unpatched running app" |
| `statement` | text | yes | What is true today: "Not a portfolio feature today." |
| `mitigation` | text | no | What the portfolio can do instead |
| `who_does_it` | text | yes | Partner category or the customer's existing tools |
| `partners` | list of `{category, name, url}` | no | Certified partners only |

## 12. Layer 7 · Proof

### Demo or walkthrough · `content/proof/<domain>/<demo>.yaml`

One type for both. Without `rehearsed` it is shown as a **Walkthrough**; with `rehearsed` and `minutes` it is a **Demo**.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `title` | text | yes | What the audience will see proven |
| `capabilities` | list of capability IDs | yes | What it proves. This is how demos attach: capabilities never list demos |
| `audiences` | list of audience IDs | yes | Who it is right for |
| `environment` | block | yes | `needs`: one sentence on what must exist beforehand |
| `steps` | list of `{say, do, show, expect}` | yes | `say`: talk track. `do`: one command or one console path with →. `show`: what to point at. `expect`: what the audience sees |
| `proof` | text | yes | The one sentence the customer repeats to their boss |
| `lab` | lab key | no | The lab it comes from |
| `setup` | list of commands | no | Run before the meeting, never live |
| `if_it_fails` | list of text | no | Known failures and the recovery line |
| `cleanup` | list of commands | no |  |
| `evidence` | text | no | The audit artefact it produces |
| `rehearsed` | date | no | Last run end to end on a clean cluster by someone other than the author |
| `minutes` | number | with `rehearsed` | Running time |
| `sources` | list of URLs | no | Official pages behind the steps |

```yaml
# yaml-language-server: $schema=../../../schemas/demo.schema.json
# shortened from Build specification 6b, Example 1, shown in its rehearsed form
title: Who really has access? Least privilege with built-in roles
capabilities: [privilege-review]
audiences: [ciso, platform-engineer, security-architect, risk-compliance]
lab: rbac-built-in-roles
environment:
  needs: Any OpenShift 4.x / 5.0 cluster; a user who can create projects and role bindings.
setup:
  - oc new-project rbac-demo
steps:
  - say: Let's ask the platform what this person can do, without logging in as them.
    do: oc auth can-i create deployment --as=dev-user
    show: Read is allowed, change is not.
    expect: "no"
proof: Access follows documented built-in tiers, and every grant is checkable.
if_it_fails:
  - If oc auth can-i returns "yes", confirm dev-user was not previously granted cluster-admin or edit in rbac-demo.
cleanup:
  - oc delete project rbac-demo --wait=false
rehearsed: '2026-12-10'
minutes: 5
owner: jdoe
status: reviewed
reviewed: '2026-12-15'
```

### Manual-rule resolutions · `content/proof/manual-rules.yaml`

A list; one entry per manual Compliance Operator rule.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `rule` | rule name | yes | From `imported/compliance-operator/rules.yaml` |
| `resolution` | resolution key | yes | `via-product` or `process` |
| `capability` | capability ID | when `via-product` | What covers it |
| `note` | text | yes | One sentence the SA can say |

## 13. Layer 8 · Use cases

### Track · `content/use-cases/<track>/_track.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | "Vulnerability Management" |
| `quote` | text | yes | The customer's sentence on the tile: "Too many CVEs, I don't know what to fix first." |
| `primer` | text | yes | One to three short paragraphs, plain language, no product names |
| `order` | number | yes | Default position on the Tracks page |
| `featured_for` | list of segment IDs | no | Segments for which this track is shown first on the Tracks page |
| `question_order` | list of question file names | no | File names of questions in this track; questions it does not list follow, alphabetically |
| `gaps` | list of gap IDs | no | Track-level limits |
| `labs` | list of lab keys | no | Track-level "Go deeper" |
| `segment_notes` | map of segment ID → text | no | Shown under the title for that segment |
| `discovery` | list of `{ask, listen_for, leads_to}` | no | Questions the SA asks; `leads_to` is a list of question IDs |
| `objections` | list of `{they_say, reply, audiences}` | no | `audiences`: list of audience IDs |
| `story` | block | no | `headline`, `today`, `if_nothing_changes`, `after`: one sentence each, shown at the top of the prep sheet |

### Question · `content/use-cases/<track>/questions/<question>.yaml`

The track is the folder; it is never written in the file. Questions never list frameworks, products, features or stages: the validator rejects those fields.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `text` | text | yes | Exactly as a customer says it |
| `answer` | text | yes | One to three sentences, the default answer |
| `capabilities` | list of capability IDs | yes | Ordered. Features, stages, frameworks, regulations, demos and outcomes all come from these |
| `intent` | intent key | yes | One of the ten intents |
| `why_they_ask` | text | no | The pain behind it |
| `say_it_like_this` | text | no | One sentence in the SA's voice |
| `variants` | list of text | no | Other ways customers ask it; used by search only |
| `difficulty` | `basic` \| `intermediate` \| `advanced` | no |  |
| `audiences` | map of audience ID → text | no | Rare override of the composed answer for one audience |
| `demo` | demo ID | no | Pins one demo first when several apply |
| `segments` | list of segment IDs | no | Absent: every segment. Present: only those |
| `segment_notes` | map of segment ID → text | no |  |

```yaml
# yaml-language-server: $schema=../../../../schemas/question.schema.json
text: We have thousands of CVEs. What do we fix first?
answer: Fix what is fixable, known to be exploited, and exposed. That is usually a short list.
capabilities: [risk-based-prioritization, exploitability-analysis, minimal-base-images]
intent: why-it-matters
why_they_ask: Scanners produce more findings than teams can fix.
say_it_like_this: We turn a scanner report into a remediation plan the regulator can follow.
variants:
  - Which vulnerabilities should we patch first?
  - how do we prioritise scanner findings
difficulty: basic
segment_notes:
  fsi: Mention remediation SLAs; regulators ask for them.
owner: jdoe
status: reviewed
reviewed: '2026-12-15'
```

## 14. Layers 9 and 10 · Library and Pulse

### Topic · `content/library/topics/<topic>.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | yes | "Post-quantum readiness" |
| `summary` | text | yes | Two or three sentences |
| `questions` | list of question IDs | no | The standing answers for this theme |
| `capabilities` | list of capability IDs | no |  |

News and resources attach themselves to a topic through their own `topics` field.

### Glossary term · `content/library/glossary/<letter>/<term>.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `term` | text | yes | The word as highlighted in the app: "VEX" |
| `aliases` | list of text | no | Other spellings, also highlighted |
| `definition` | text | yes | One or two plain sentences |
| `see_also` | list of term IDs | no |  |

Terms are found in text automatically with whole-word and hyphenated-token boundary checks (case-sensitive for words under four characters and for ALL-CAPS acronyms of any length, case-insensitive otherwise, and bare ALL-CAPS acronyms do not partially highlight when immediately followed by a multi-digit standard number). Nobody links a term by hand.

### Resource · `content/library/resources/<kind>/<resource>.yaml`

`<kind>` is a key from `link-types.yaml`.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `title` | text | yes |  |
| `url` | URL | yes | Official location |
| `read_this_if` | text | yes | One sentence: who should read it and why |
| `published` | date | no |  |
| `topics` | list of topic IDs | no |  |
| `tracks` | list of track IDs | no |  |
| `products` | list of product IDs | no | Optional portfolio product IDs this resource specifically documents (powers Customer Stack filtering and compiled `addon_only` derivation on Track & Prep Sheet views) |
| `audiences` | list of audience IDs | no |  |

### CVE · `content/pulse/cves/<yyyy>/<CVE-ID>.yaml`

A CVE file exists only because a news item names it: the validator rejects a CVE file that no news item lists in `cves`. Red Hat's status per product is never written here: it comes from `imported/vex/<yyyy>/<CVE-ID>.yaml`, created by `npm run import:vex -- <CVE-ID>` in the same pull request.

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `name` | text | no | The nickname from the news: "Copy Fail" |
| `summary` | text | yes | One sentence: what an attacker gets |
| `component` | component key | yes | From `components.yaml` |
| `affected_versions` | list of text | yes | Upstream version ranges as published |
| `fixed_versions` | list of text | no | First fixed upstream versions |
| `severity` | `critical` \| `important` \| `moderate` \| `low` | no | Red Hat's rating, from the CVE page |
| `known_exploited` | `true` \| `false` | no | On the CISA KEV list |
| `demos` | list of demo IDs | no | "Are your own workloads affected?" walkthroughs. Absent: every demo whose `capabilities` overlap the `answer_with.capabilities` of the news items that list this CVE |
| `sources` | list of URLs | yes | The Red Hat CVE page first |

```yaml
# yaml-language-server: $schema=../../../../schemas/cve.schema.json
name: Copy Fail
summary: A local user can become root on the host through a Linux kernel flaw.
component: linux-kernel
affected_versions: ["[VERSION RANGE FROM THE ADVISORY]"]
severity: important
sources:
  - https://access.redhat.com/security/cve/CVE-2026-31431
owner: jdoe
status: draft
```

### News · `content/pulse/news/<yyyy>/<mm>/<news>.yaml`

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `title` | text | yes | The headline, corrected if the press got it wrong |
| `date` | date | yes | Date of the event; decides the sorting folders |
| `shelf_life_days` | number | yes | Days it stays on Today; afterwards only on its topic page and in search |
| `heat` | `high` \| `medium` \| `low` | yes | How often customers will raise it |
| `what_happened` | text | yes | Facts only, with dates |
| `why_customers_care` | text | yes |  |
| `they_will_ask` | list of `{ask, answer}` (or legacy text) | yes | Two to five customer questions paired with direct plain-English SA answers so no question is left unanswered |
| `answer_with` | block | yes | `questions` and `capabilities`: lists of IDs. At least one of the two. The answers come from these, never copied |
| `talk_track_30s` | text | yes | What to say in thirty seconds |
| `sources` | list of URLs | yes | At least one primary source |
| `topics` | list of topic IDs | no |  |
| `cves` | list of CVE IDs | no | Each creates an "Are we affected?" card |
| `segments` | list of segment IDs | no | Absent: everyone |
| `audiences` | map of audience ID → text | no | One framing per audience that needs its own |

A full example is the post-quantum item in section 6c of the Build specification.

## 15. How answers are composed

Composition is behavior, not format, so it is defined once, in the Build specification: segment and region filtering in section 6, audience framing in section 6a, which demos a question offers in section 6b, and how a control's resolution is computed in section 7.

## 16. Adding things: which files to touch

| To add… | Create | Edit |
| --- | --- | --- |
| A customer question | one question file | nothing (or `question_order` in the track) |
| A news item with a CVE | the news file, the CVE file, the VEX snapshot (by script) | nothing |
| A demo for a capability | one demo file | nothing |
| A new feature | one feature file | the capabilities that use it (`features`) |
| A new framework | its folder with `_framework.yaml` and `controls.yaml` | nothing: controls point to existing hubs |
| A new country regulation | one regulation file | nothing |
| A glossary term | one term file | nothing |
| A new segment or audience | one file | nothing |
| A new track | its folder with `_track.yaml` | nothing |

Adding a segment or a track also changes the dropdowns of the question issue form: run `npm run sync:forms` and commit its change in the same pull request (CI checks it). If a change needs a field that is not on this tab, use `x-<name>` and propose it for the next engine release.

## 17. Imported and source files

Scripts write the files under `imported/`; the project owner edits the three `_sources.yaml` files. The validator checks all of them against `schemas/imported/`. Neither kind takes the common fields of section 5.

Every script-written file starts with this header. Nothing below it is edited by hand; CI recomputes the checksum.

```yaml
# source: <URL or command the script read>
# source_version: <version, tag or date of the source>
# imported: 2026-12-15
# license: <license notice of the source>
# checksum: sha256:<hash of every line after the header>
```

| File | Shape | Fields |
| --- | --- | --- |
| `imported/compliance-operator/rules.yaml` | list | `name`, `title`, `severity`, `description`, `rationale`, `manual` (true when the rule has no automated check), `remediation` (true \| false), `profiles` (list), `controls` (map of annotation suffix → list of values, split on `;` and trimmed, otherwise as published: `PCI-DSS: [Req-2.2]`), `instructions` (manual rules only) |
| `imported/mitre/attack-containers.yaml` | list | `id` (`T1610`), `name`, `tactics` (list), `url` |
| `imported/crosswalks/<source>-to-<target>.yaml` | list | `source` and `target` (control IDs `framework:key`, or an ATT&CK technique ID), `relation` (`equal` \| `subset` \| `superset` \| `intersects`) |
| `imported/docs/<product>/<version>.yaml`, `<version>-whats-new.yaml` | list | `id` (`<book>/<section>`), `title`, `headings` (list), `summary`, `tech_preview` (true \| false), `url` (official docs.redhat.com link) |
| `imported/vex/<yyyy>/<CVE-ID>.yaml` | map | `cve`, `found` (false when Red Hat publishes no VEX file for the CVE), `updated` (the VEX file's last-updated date), `url`, `products`: list of `{name, cpe, version, status, fixed_versions, advisories, justification}`, with `status` exactly as published |
| `content/pulse/_sources.yaml` | list | `name`, `url`, `kind` (`rss` \| `atom` \| `page`) |
| `imported/crosswalks/_sources.yaml` | list | `name`, `url` or `path`, `source_framework`, `target_framework`, `license`, optional `snapshot_only` (boolean) |
| `imported/docs/_sources.yaml` | list | `product` (a product folder name), `version` (quoted), `repo`, `ref` (tag or branch), optional `paths` (list of AsciiDoc doc paths), optional `release_notes_paths` (list of release-note paths) |

The `_sources.yaml` files have no header and no checksum. Crosswalks are never shown in the app: they are schema- and checksum-validated reference mappings (with `cis-ocp-to-mitre-attack.yaml` ATT&CK targets verified by `npm run audit:strict`), not consumed by `npm run coverage` or the UI.

## 18. Schema Extensions (v1.1 — Use-Case-First 4-Layer Model, Flashcards & In-App Labs)

The following optional fields extend the base schemas cleanly without breaking existing files or golden snapshots:

- **Tracks (`schemas/track.schema.json`)**:
  - `category`: `see-and-prevent | protect-and-isolate | detect-and-govern | sovereignty-resilience-ai` — groups Conversation Tracks into 4 clear journey themes on `#/tracks`.
- **Products (`schemas/product.schema.json`)**:
  - `tier`: `core-platform | included-operator | add-on-product | partner-ecosystem` — powers the tiered Portfolio Cheat Sheet (`#/portfolio`) and distinguishes core platform, included operators (no extra SKU), add-on products, and partners.
- **Capabilities (`schemas/capability.schema.json`)**:
  - `features`: now permits `minItems: 0` (`features: []`) so pure process or architecture capabilities are never forced onto an unrelated product feature.
  - `delivery_mode`: `process | architecture | platform | product | hybrid`.
  - `solution_layers`: `{ process?, architecture?, platform?, products?, partners? }` — plain-English 4-layer decomposition rendered on tracks, Q&As, and capability pages.
- **Glossary Terms (`schemas/term.schema.json`)**:
  - `analogy`: 1-sentence everyday analogy shown on Glossary cards and Practice Flashcards.
  - `category`: `fundamentals | platform | compliance | architecture` — `fundamentals` automatically populates the **Security 101** flashcard deck (`#/practice`).
- **Labs (`schemas/labs.schema.json`)**:
  - `summary`, `goal`, `analogy`, and `steps: [{ title, why, command?, expect }]` — compiled to `data/labs.json` and rendered natively at `#/labs` and `#/lab/<key>` (no external GitHub `.adoc` links).
- **Additional Built JSON Outputs (`scripts/build-data.mjs`)**:
  - `portfolio.json` (`schemas/built/portfolio.schema.json`): tiered product catalog + curated release summary metadata from per-product `releases.yaml` (`whats_new` kept empty to avoid raw AsciiDoc noise).
  - `flashcards.json` (`schemas/built/flashcards.schema.json`): compiled tactile study decks (`fundamentals`, `compliance`, `scenario`, `glossary`, `objection`, `question`, `limit`).
  - `labs.json` (`schemas/built/labs-page.schema.json`): full self-contained lab steps.
- **Frameworks (`schemas/framework.schema.json`)**:
  - `scannable_note`: plain-text baseline-alignment caveat surfaced alongside `scannable_by` profiles across Framework pages, Control pages, Search snippets, and Compliance Flashcards.
- **Resources (`schemas/resource.schema.json`)**:
  - `products`: optional list of portfolio product IDs documented by the resource (used to derive `addon_only` in built JSON and filter add-on documentation under Customer Stack filtering).
- **Vocabulary Additions**:
  - Domains (`content/_vocab/domains.yaml`): `sovereignty`, `ai-security`.
  - Tags (`content/_vocab/tags.yaml`): `sovereignty`, `air-gapped`.
