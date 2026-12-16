# Build specification

This tab is the hand-off for the agent or engineer who builds the Security Prep Kit. It is self-contained: read it top to bottom and you can build the repository, the content model, the build pipeline and the PatternFly web app without asking questions. Where anything elsewhere in this doc or in the mockups conflicts with it, **this tab wins**, except on file formats (folders, IDs, fields), where the YAML reference wins. The other tabs explain the ideas and hold the seed content; the mockups live in the design canvas “Security Prep Kit — UI and journeys” (screens 1 to 5). Section 14 lists the few decisions that still need the project lead.

## 1. What to build

A static, read-only web app that lets a Red Hat SA prepare for a security conversation in two clicks, backed by a community-maintained knowledge base of YAML files in a Git repository.

### Goals

1. **Two clicks to an answer:** segment → track → questions, plus a global search box. No forms, no login, no wizard.
2. **Learn, don't route:** every track teaches the concept first, then shows how the portfolio answers each customer question, stage by stage, with maturity and honest gaps.
3. **Community-driven growth:** anyone at Red Hat can add a question in minutes; practitioners can add depth through pull requests; nothing requires a database or a server.
4. **Write once, reuse everywhere:** a fact (a feature, a control mapping, a regulation) lives in exactly one YAML file and appears wherever it applies, across all segments and tracks.
5. **PatternFly end to end:** the UI is built only with PatternFly 6 components, tokens and icons.

### Non-goals

- No customer names, deal data or anything confidential to a customer.
- No requests for help, ticketing, scheduling or "call an expert" flows.
- No user accounts, analytics back end or server-side code.
- No free-form AI answers in the app. If an assistant is added later, it may only quote reviewed content from the graph.

Also out of scope: calls to any external service while the site is in use, and per-user state beyond the segment, region and audiences remembered in the browser. Anything from outside (VEX data, docs catalogs, crosswalks) is fetched by a script, committed as YAML and reviewed in a pull request.

### Hard constraints

| Constraint | Rule |
| --- | --- |
| Hosting | Runs from GitHub Pages and from a laptop (`npm run dev` or any static file server). |
| Data | YAML files in the repository are the only source of truth. A build step converts them to JSON; the browser never talks to a database. |
| Language | All UI text and content in English. |
| Design system | PatternFly 6 (`@patternfly/react-core`, `@patternfly/react-table`, `@patternfly/react-icons`), default theme, Red Hat Display / Text / Mono fonts as shipped by PatternFly. |
| Accessibility | WCAG 2.1 AA; every interaction works by keyboard. |
| Licensing | Repository content must be shareable inside Red Hat; imported third-party data keeps its license notice (MITRE ATT&CK, CIS, SCF). |

## 1a. The content-only contract: the engine is frozen

The kit is a fixed engine plus content. After launch, **nobody changes JavaScript or HTML to publish information.** The whole lifecycle is: add, change or retire YAML files, open a pull request, merge, and the build publishes new JSON. That is the only way information changes.

```
person or skill → YAML in a pull request → CI: validate → build: YAML → JSON → static site (same app code)
```

Three things must hold for this to work.

### 1. The engine understands every JSON file it can receive

- **One schema per file type**, in `schemas/`, used on the YAML (does the author's file make sense?). `schemas/built/` extends each one with the fields the build adds (`file`, and the computed links of the `graph.json` contract in section 8) and checks the built JSON (is this exactly what the app expects?). Field names are identical in YAML and JSON (snake\_case); the build never renames a field. The app's TypeScript types are generated from `schemas/built/`, so the app and the data can't drift apart.
- **Every field the app can show is known in advance.** Pages are templates per node type (question, capability, news item and so on). Optional blocks (`tags`, `labs`, `sku`, `links`, `versions` and the rest) have one generic renderer each; a block that is absent is simply not shown.
- **Unknown is safe, never broken.** Fields under `x-` are rendered by one generic key-value block, so new data can appear without code. Anything else unknown fails validation before merge; it never reaches the site.
- **A schema version** is stamped in `meta.json`. The app checks it on load. Content work never bumps it; only an engine release does, and that is rare and deliberate.

### No content in code, ever

The app contains **no content at all**: no demo, walkthrough step, command, talk track, question, answer, track, segment, audience, product, framework, news item, CVE, glossary term or label text that describes the portfolio. All of it comes from YAML, through the built JSON. The only text in `site/` is interface chrome (button labels such as "Print", "Copy", "Show all products", empty-state messages) kept in one file, `site/src/strings.ts`.

- **Demos in particular** are only ever files under `content/proof/`. The Show it tab, rehearse mode, the Demo or Walkthrough label, the minutes, the copy buttons and the "if it fails" section are all rendered from the demo's fields. Adding, changing or removing a demo is a YAML pull request.
- **Lists the UI shows are never fixed in code:** navigation counts, segment tiles, track tiles, audience chips, stage names, maturity labels and colors, and link types all come from `content/` (vocabularies included). Labels for fixed value sets that are not vocabularies (heat, severity, VEX status, coverage, relation, level, lab status, audience group) are interface chrome in `strings.ts`.
- **The examples in this spec are content, not code.** In the build they become fixture YAML files (section 13, step 2), never strings in components.
- **Enforced by two checks in `npm run test`:**
  1. *Swap test:* the build and page check run a second time against a different fixture set (other segment, track, demo and news names, two demos removed, one added). Every page must render and show the second set's text; any first-set text still on screen fails the test.
  2. *Code scan:* a script fails if any file under `site/src/` other than `strings.ts` contains a fixture ID or display name (tracks, segments, audiences, demos, products, CVE IDs). Vocabulary keys and words shorter than six letters are not scanned, so ordinary words such as `build` never fail it.

### 2. YAML to JSON is exact and tested

- **Parser settings fixed:** YAML 1.2 core schema (so `no`, `on` or `NO` as a country code stay strings), unique keys enforced (a duplicated key is an error, not "last one wins"), no anchors, aliases, merge keys, tags or multi-document files.
- **Dates are written as `2026-12-15` and stay strings** in JSON; versions like `4.10` must be quoted strings (the validator rejects a bare `4.1` that was meant to be `4.10`).
- **Markdown text is passed through as-is**; the build never rewrites author text.
- **Golden tests:** a folder of sample YAML files with the exact JSON they must produce. CI runs them on every pull request, so a parser or build change that alters output fails loudly.
- **Page check:** the build renders every page once in a headless browser and fails if any page throws an error or shows an empty required section.

### 3. The YAML stays simple enough for a person or a skill

- **Flat by default:** at most three levels (YAML reference, section 4), and lists of plain strings wherever possible. No computed fields, no expressions, no includes.
- **Few required fields:** most files need only a `name` (or `title`), the one or two fields that define the thing, and `owner` and `status`. Everything else is optional and can be added later.
- **No IDs to invent:** the ID comes from the file name; references are those IDs (YAML reference, section 3).
- **One template per type** in `templates/`, with a comment on every field. `npm run new` fills one in.
- **Plain error messages** that name the file, the line and the fix, for example: `content/pulse/news/2026/04/copy-fail.yaml line 7: cves must be a list, write cves: [CVE-2026-31431]`.
- **The skill writes the same YAML a person would**, from the same templates, and runs the same validation before opening a pull request.

If a new kind of information can't be expressed with the existing fields, `x-` fields or optional blocks, that is an engine change: it goes through a separate, reviewed release, not a content pull request.

## 2. Architecture

The whole system is files in Git plus a build. There is no database and no server at runtime.

1. **Authoring.** YAML files under `content/` are written by people and drafted by an AI authoring skill (section 10a) that follows the schemas exactly. Machine-harvested data lives under `imported/` and is never edited by hand.
2. **Validation.** On every pull request, a GitHub Action validates every file against its JSON Schema and checks that every reference resolves. A failing check blocks the merge and comments the errors in plain English, which the AI skill can also read and fix.
3. **Build.** A GitHub Action reads all YAML, resolves references, applies the no-repetition rules and writes **one JSON file per page** (for example `tracks/vulnerability-management.json` with everything that page shows, already joined), a small `catalog.json`, and **one prebuilt search index**. Section 8a defines the outputs.
4. **Web app.** A Vite + React + PatternFly 6 app. Each route loads one JSON file. Segment and audience choices filter data already in that file, in the browser. Search runs locally on the prebuilt index. Optional fields that are absent are simply not rendered.
5. **Publishing and offline.** The same build produces two things: the site for GitHub Pages (installable, cached for offline use) and a **portable offline zip** that opens by double-clicking `index.html` with no server. The AI-ready and Parquet exports of `npm run export` (section 10b) are never published.

### Why a build step instead of reading YAML in the browser

| Concern | YAML parsed in the browser | YAML → JSON per page at build time (chosen) |
| --- | --- | --- |
| Broken references | Found by readers, at runtime | Caught in CI before merge |
| Page load | Many file fetches plus a YAML parser | One small JSON file per page |
| Search | Index built in every browser | One index built in CI, shipped with the site |
| Offline | Hard | Cached by the browser; also a portable zip |
| Joins and overlays | Recomputed in the UI | Joins done once in CI; overlays are simple filters |
| Contributor experience | Same YAML files | Same YAML files |

The contributor never sees JSON. YAML stays the source; JSON is a build artifact and is not committed.

## 3. Repository layout

The `content/` and `imported/` folders, every content type, every ID rule and every field are defined in the **YAML reference** tab, which is authoritative and is committed to the repository as `docs/yaml-reference.md`. Do not invent folders or fields. The rest of the repository:

```
security-prep-kit/          a new, standalone repository (working name)
├─ content/          see the YAML reference, section 2
├─ imported/         see the YAML reference, section 2
├─ schemas/          one JSON Schema per type, written 1:1 from the YAML reference; built/ for the built JSON, imported/ for the files of YAML reference section 17
├─ templates/        one commented YAML template per type, with the schema line
├─ tests/golden/     sample YAML and the exact JSON it must build to
├─ scripts/          validate, build, new, rename, rename-field, find, coverage, report, import-*, sync-forms, export
├─ skills/knowledge-graph-author/SKILL.md
├─ AGENTS.md         copy of the skill for agents that read this file
├─ CLAUDE.md         instructions for Claude Code during the build (section 13)
├─ docs/             build-spec.md, yaml-reference.md (these tabs), concepts-and-tracks.md, track-mappings.md
├─ site/             Vite + React + PatternFly 6 app (the frozen engine)
├─ .github/          ISSUE_TEMPLATE/ (add-question.yml, suggest-news.yml), workflows/ (validate.yml, pages.yml, import.yml, digest.yml, assign.yml), PULL_REQUEST_TEMPLATE.md, CODEOWNERS
├─ CONTRIBUTING.md   links to docs/yaml-reference.md
└─ README.md
```

Nothing is copied from earlier repositories. Hands-on labs that live elsewhere (including the project lead's earlier `openshift-security-framework` repository) are linked by URL from `content/learn/labs.yaml`, and earlier mapping data is only ever an input to an import script.

## 4. IDs, links and the no-repetition rules

How IDs are formed, how files link, the ten-layer ladder (a file only points to its own layer or the layers above it) and the list of computed reverse links are defined in sections 1 and 3 of the YAML reference. The validator enforces these rules:

1. **One fact, one file.** Duplicate names within a type are flagged.
2. **Links only point to more stable layers.** A file points to its own layer or the layers listed above it in the YAML reference ladder; a link to a more volatile layer is an error.
3. **Reverse links are never written.** "Used by" lists do not exist as fields.
4. **Questions never list frameworks, products, features or stages.** Those fields are rejected on a question.
5. **Stages live only on features.**
6. **Segments and audiences are definitions, not containers.** Segment- and audience-specific text lives inside the fact it changes (`segment_notes`, `segments`, `audiences`, `outcomes`).
7. **Imported data is never hand-edited.** Every file under `imported/` (except the hand-edited `crosswalks/_sources.yaml` and `docs/_sources.yaml`) carries its script's header and a checksum; CI fails on a mismatch.
8. **Display text comes from vocabularies.**
9. **Executive outcomes live on capabilities.** A warning when more than a third of a track's questions override the same audience.
10. **Sorting folders are checked.** A capability or demo in the wrong domain, a term under the wrong letter, or a news item or CVE under the wrong year or month is an error.

`npm run rename <old-id> <new-id>` moves a file and rewrites every reference to it.

## 5. YAML formats

Every type, field, type of value, required flag and example is in the YAML reference (sections 4 to 14 and 17). The JSON Schemas are written from it field by field; a field that is in a schema but not in the reference, or the other way round, is a bug. What follows here is only how optional blocks render and how the model is extended.

### Optional blocks: rich when present, invisible when absent

Every node type has a small set of **required** fields and a growing set of **optional blocks**. The rule for the app is simple: **a block that is present is rendered; a block that is absent leaves no trace** (no empty heading, no "N/A", no placeholder). This lets the AI skill and contributors add depth over time without breaking pages.

| Optional block | On which types | What it holds | Rendered as |
| --- | --- | --- | --- |
| `tags` | all | Keys from `content/_vocab/tags.yaml` | PatternFly `LabelGroup`; tags are clickable search filters |
| `links` | all | List of `type`, `title`, `url`; `type` is a key from `link-types.yaml` | Grouped link list with type icons |
| `sku` | product, feature, capability | `offerings` (names), `sku_ids` (internal part numbers, never guessed), `notes` | "How it's sold" `DescriptionList` |
| `labs` | capability, track (`lab` on a demo) | Keys from `content/learn/labs.yaml` | "Try it" `List` with lab status labels |
| `partners` | gap | List of `category`, `name`, `url` | Inside the gap card |
| `versions` | feature | `ga_in`, `deprecated_in`, `removed_in` (quoted strings) | Version line under the feature |
| `support` | feature | One short text: platform limits (clouds, bare metal, architectures) | `Popover` on the maturity label |
| `x-*` | all | Experimental fields, any simple value or list | One generic key-value block at the bottom of the page |

"Read more" cards on track and topic pages are not a block: they are computed from the resources whose `tracks` or `topics` include the page.

Which type accepts which block is defined in the YAML reference; this table only says how each block renders. A capability that is `reviewed`, or is used by a question in a reviewed track (a track whose `_track.yaml` is `reviewed`), must have `hubs`, `outcomes` and at least one demo file pointing to it.

### How to extend the model

- **Try it as content:** add the field as `x-<name>` in a few files. The build passes it through and the generic block shows it. No code change.
- **Promote it (engine release):** add the field to the type's JSON Schema, a golden test and, if it needs its own look, one renderer under `site/src/blocks/<name>.tsx`. Renderers are looked up by field name, so no page code changes. This is the only kind of change that touches the app, and it ships as a versioned engine release (section 1a).
- **Never repurpose a field.** Rename through `npm run rename-field`, which rewrites all files in one pull request.

Schemas set `additionalProperties: false` except for `x-*`, so typos are errors, not silent data loss.

## 6. Segment and region overlays

The same track page serves every segment. The selected segment (and, optionally, a region) only filters and annotates it. The app resolves a track view in this order:

1. **Questions:** take every question in the track that has no `segments`, or whose `segments` contains the selected segment. Order them by the track's `question_order`, then alphabetically.
2. **Segment notes:** if the track or a question has `segment_notes.<segment>`, show it as an inline note (track level: under the title; question level: inside the expanded question).
3. **Features and stages:** for each question, collect features from its capabilities, in capability order, de-duplicated. The stage strip lights every stage any of those features acts at.
4. **Frameworks:** for each capability, follow `hubs` to every control whose `hub` matches, grouped by framework. Show the union per question, de-duplicated, with the resolution (computed once per control by the control resolution rule in section 7).
5. **Regulations:** show regulations whose `segments` contains the selected segment, filtered by region if one is selected. Each opens its regulation page.
6. **Track order on the Tracks page:** tracks whose `featured_for` includes the selected segment first, then the rest; both groups by each track's `order`.

With no segment selected, or the `cross-industry` tile (which means "no segment filter"), steps 2 and 5 are skipped, every question is shown and tracks follow `order` alone.

**Region** is an optional filter (a PatternFly `Select`, "All regions" by default) inside the segment note on the track page. It only affects which regulations appear; it never hides questions. Its options are the folder names under `content/compliance/regulations/` that hold a regulation for the selected segment. A regulation is shown for region R when its folder is R or its `countries` include R, so a GCC-wide regulation lists its countries to appear under `ae`.

## 6a. Audiences: one answer, framed for whoever is in the room

The same question means different things to different people. A CISO asking "what do we fix first?" wants lower risk, a defensible plan for the regulator and a sense of cost. A platform engineer asking the same thing wants to know where the scanner runs and what it blocks. The SA picks **one or more audiences** ("Talking to: CISO + security engineer") and every answer, the prep sheet and the demo choice adapt.

### Audience set (day one)

| ID | Audience | Group | Cares about |
| --- | --- | --- | --- |
| `ciso` | CISO / head of security | executive | Risk reduction, regulatory exposure, board reporting, budget and tool consolidation, time to detect and respond |
| `it-director` | Director or head of platform / IT | executive | Delivery speed, operational cost, team effort, vendor consolidation, outages avoided |
| `risk-compliance` | Risk, compliance and audit | manager | Evidence, control coverage, audit findings, continuous compliance |
| `security-architect` | Security architect | practitioner | Reference architecture, zero trust, segmentation model, integration with existing tools |
| `security-engineer` | Security engineer / SOC | practitioner | Detection quality, alert noise, investigation, SIEM and SOAR integration |
| `platform-engineer` | Platform engineer / operator | practitioner | Hardening, upgrades, multi-cluster consistency, day-2 effort |
| `devsecops-engineer` | DevSecOps engineer | practitioner | Pipeline gates, signing, policy as code, feedback to developers |
| `developer` | Application developer | practitioner | Not being slowed down, clear fixes, golden paths |
| `network-engineer` | Network and infrastructure engineer | practitioner | Segmentation, egress control, encryption, traffic visibility |

Practitioner audiences also get a "Go deeper" list on each question: the labs (YAML reference, section 9) named by the question's capabilities (`labs`), its demos (`lab`) and its track (`labs`), de-duplicated, keeping labs with no `audiences` or whose `audiences` include a selected audience.

The audience file format is in the YAML reference, section 7.

Capabilities carry the executive view once, in `outcomes` (risk, metric, effort, money; YAML reference, section 11), so it is never repeated per question. A question may add a framing for one audience, as a single string, only when the default is not good enough:

```yaml
# added to a question file
audiences:
  ciso: You get a short, ranked list instead of thousands of findings, and a report the regulator can follow.
  developer: The pipeline tells you which CVE to fix and which base image to move to, before you push.
```

Objections ("we already have a scanner") are not per question; they live once per track in `objections` (section 6c).

### Resolution rules

1. For each selected audience: use `question.audiences.<id>` if present.
2. Otherwise, for `executive` and `manager` audiences: compose the answer from the `outcomes` of the question's capabilities in capability order: one block per capability, with its name and four lines labelled Risk, Metric, Effort and Money. Capabilities without `outcomes` are skipped; if none has them, the default `answer` is shown.
3. Otherwise, for practitioners: show the default `answer` plus the features table and the first demo offered (section 6b).
4. With several audiences selected, show one block per audience, in the order selected, each headed with the audience name and its `cares_about` reminder.
5. With no audience selected, show the default answer.

## 6b. Demonstrations: the "Show it" tab

Every question that can be shown live has a **Show it** tab: a short, rehearsable demo script that proves the answer in front of the customer. It is not the lab (the lab teaches the SA); it is the performance (the demo convinces the room). Demos are written fresh from the official documentation; when a public lab covers the same ground, the demo links it with `lab:`.

### Where demos live and how they attach

- One file per demo or walkthrough in `content/proof/<domain>/<demo>.yaml` (YAML reference, section 12).
- **Demos point to capabilities** with `capabilities: [...]`; capabilities never list demos. A question offers its pinned `demo` first, then every demo whose `capabilities` overlap its own, in the order of the question's capabilities, then by title. With audiences selected, only demos whose `audiences` include one of them are offered, and an `executive` audience is offered only Demos (files with `rehearsed`) no longer than its `first_demo_minutes`.
- Each demo can name the lab it comes from (`lab: rbac-built-in-roles`), so "Go deeper" and the demo always agree.
- `npm run new demo -- --from-lab <lab-key>` drafts a demo from a lab whose `url` points to an AsciiDoc or Markdown file: title, any CIS, MITRE and audit-evidence attributes it carries, and its commands as steps. The author then adds `capabilities`, the talk track and trims the steps.

### Demo format

Fields are defined in the YAML reference, section 12. The three examples below show realistic steps; each is a complete file and becomes a fixture as it stands.

### Example 1: least privilege without custom roles (lab rbac-built-in-roles)

```yaml
# content/proof/identity/rbac-default-roles.yaml
# yaml-language-server: $schema=../../../schemas/demo.schema.json
title: Who really has access? Least privilege with built-in roles
capabilities: [privilege-review]
lab: rbac-built-in-roles
minutes: 6
audiences: [ciso, platform-engineer, security-architect, risk-compliance]
environment:
  needs: Any OpenShift 4 cluster; a user who can create projects and role bindings in them.
setup:
  - oc new-project rbac-demo
steps:
  - say: Most access incidents are ordinary over-permission, not clever attacks. OpenShift ships graduated roles so nobody needs cluster-admin.
    do: oc create rolebinding dev-view --clusterrole=view --user=dev-user
    show: The binding uses a built-in role; no custom YAML.
    expect: rolebinding created
  - say: Let's ask the platform what this person can do, without logging in as them.
    do: |
      oc auth can-i get pods --as=dev-user
      oc auth can-i create deployment --as=dev-user
    show: Read is allowed, change is not.
    expect: "yes, then no"
  - say: Promote to edit. They can now deploy, but still cannot grant themselves more rights.
    do: |
      oc delete rolebinding dev-view
      oc create rolebinding dev-edit --clusterrole=edit --user=dev-user
      oc auth can-i create rolebinding --as=dev-user
    show: The escalation path stops before permissions can be changed.
    expect: "no"
  - say: Service accounts start with nothing.
    do: |
      oc create sa app-sa
      oc auth can-i list secrets --as=system:serviceaccount:rbac-demo:app-sa
    show: Default restraint for workloads.
    expect: "no"
proof: Access follows documented built-in tiers, and every grant is checkable without logging in as the user.
if_it_fails:
  - "'Forbidden' creating the binding: your own user lacks admin on the project; use a project you created."
cleanup:
  - oc delete project rbac-demo --wait=false
evidence: "'oc auth can-i' shows view read-only, edit mutates without RBAC changes, admin adds RoleBinding and secret management."
owner: jdoe
status: draft
```

### Example 2: why the vendor image fails, and why that is good (from lab scc-non-root)

```yaml
# content/proof/platform/scc-non-root.yaml
# yaml-language-server: $schema=../../../schemas/demo.schema.json
title: Secure by default - why this third-party app will not run as root
capabilities: [workload-privilege-guardrails]
lab: scc-non-root
minutes: 7
audiences: [platform-engineer, developer, security-architect, ciso]
environment:
  needs: Any OpenShift 4 cluster; project admin. Cluster-admin only if you show the anyuid exception.
setup:
  - oc new-project scc-demo
steps:
  - say: This is a typical vendor image that wants root and port 80. Watch what the platform does by default.
    do: |
      oc create deployment vendor-app --image=registry.access.redhat.com/ubi9/python-311 -- python3 -m http.server 80
      oc logs -l app=vendor-app --tail=50
    show: The container cannot bind port 80.
    expect: CrashLoopBackOff with PermissionError
  - say: Even asking for root explicitly is refused.
    do: |
      oc patch deployment vendor-app --type=json -p='[{"op":"add","path":"/spec/template/spec/securityContext","value":{"runAsUser":0}}]'
      oc get events --sort-by=.lastTimestamp | grep vendor-app | tail -n 5
    show: The restricted policy rejects UID 0.
    expect: invalid UID range / runAsUser error
  - say: If the business accepts the risk, the exception is explicit, approved and auditable, not silent.
    do: |
      oc annotate namespace scc-demo openshift.io/risk-accepted.vendor-app="Requires anyuid for privileged port" openshift.io/risk-accepted-approved-by.vendor-app="InfoSec Team" --overwrite
      oc get ns scc-demo -o yaml | grep risk-accepted
    show: Who accepted what, recorded on the platform.
    expect: the two annotations
proof: Containers run without root by default; any exception is a visible, approved decision.
if_it_fails:
  - "The pod starts: the cluster or project already grants anyuid; check with 'oc get scc' and use a fresh project."
cleanup:
  - oc delete project scc-demo --wait=false
evidence: "Port 80 start and runAsUser=0 fail under restricted; after anyuid grant pod runs as UID 0 illustrating risky exception."
owner: jdoe
status: draft
```

### How the tab renders

- PatternFly `Tabs` inside each expanded question: **Answer** · **For your audience** · **Show it** · **Frameworks**.
- Show it: a header with `Label`s for minutes and audiences, an `Alert` (info) with environment needs, then an ordered list of steps. Each step shows the talk track in italics, commands in a `CodeBlock` with `ClipboardCopyButton`, and "Point at" and "Expect" lines. Then the proof sentence (highlighted), an `ExpandableSection` "If it fails" and one for cleanup.
- A "Rehearse mode" `Switch` shows one step at a time with large type, for presenting from a second screen.
- The prep sheet lists the chosen demo with its minutes and proof sentence.

### Day-one demo set

At launch: a walkthrough for every capability, and at least one rehearsed demo per track, written fresh (RBAC with built-in roles, non-root by default with SCCs, ACS vulnerability prioritisation, runtime detection, network policy generation, post-quantum key exchange). A demo gets its `rehearsed` date only after someone other than its author has run it end to end on a clean cluster.

### Rule: every answer shows how, not only why

SAs win when they can show the customer exactly how something is done. So **every question resolves to at least one walkthrough**, and the validator enforces it for reviewed tracks.

- **One file type, two labels.** Everything under `content/proof/` uses the format above. A file without `rehearsed` is a **Walkthrough**: the precise click path or command, what to say, what appears on screen. A file with `rehearsed` and `minutes` is a **Demo**, offered for presenting live. No screenshots are needed; precise click paths and expected results are.
- **Every capability has at least one file**, so every question shows how, through its capabilities. The validator makes this an **error** for reviewed tracks; a track without at least one rehearsed demo is a **warning**.
- **Click paths use the product's current menu names** (`ACS console → Vulnerability Management → Workload CVEs → filter Fixable`) and are checked by the folder owner at each product release; the stale label catches the rest.
- **Writing style:** one action per step; menu path with →; the exact words to say in the customer's language; the expected result in observable terms ("the list drops to the top deployments", "the request is denied with the policy name").

### Example 3: post-quantum key exchange on the platform, in five minutes

```yaml
# content/proof/data-protection/pqc-hybrid-key-exchange.yaml
# yaml-language-server: $schema=../../../schemas/demo.schema.json
title: Show that the cluster already speaks post-quantum
capabilities: [post-quantum-key-exchange]
minutes: 5
audiences: [ciso, security-architect, platform-engineer]
environment:
  needs: OpenShift 4.22 cluster; a laptop with OpenSSL 3.5 or later (RHEL 10.1+ or Fedora). Verify output wording on your OpenSSL version.
steps:
  - say: The headlines asked whether encryption is broken. Let's look at what this cluster negotiates today.
    do: openssl s_client -connect api.<cluster-domain>:6443 -groups X25519MLKEM768 </dev/null 2>&1 | grep -i -E 'protocol|group'
    show: TLS 1.3 and the hybrid group X25519MLKEM768
    expect: The handshake succeeds with the hybrid post-quantum group
  - say: Hybrid means classical and post-quantum together; if either holds, the session holds.
    do: openssl s_client -connect api.<cluster-domain>:6443 -groups X25519 </dev/null 2>&1 | grep -i -E 'protocol|group'
    show: Older clients still work; they just don't get the post-quantum protection
    expect: Handshake with classical X25519
  - say: The platform's TLS policy is one setting, cluster-wide.
    do: oc get apiserver cluster -o jsonpath='{.spec.tlsSecurityProfile}'
    show: The current profile; Modern means TLS 1.3 only
    expect: The profile type, or empty for the default (Intermediate)
proof: Your platform already protects its traffic with hybrid post-quantum key exchange; the remaining work is your inventory and your long-lived secrets.
if_it_fails:
  - "No hybrid group negotiated: your local OpenSSL is older than 3.5, or the cluster is older than 4.22."
evidence: TLS handshake output showing the negotiated group.
sources:
  - https://www.redhat.com/en/blog/road-to-quantum-safe-cryptography-red-hat-openshift
owner: jdoe
status: draft
```

## 6c. The daily layer: Pulse, topics, glossary, meeting prep

Tracks answer "how do we solve X". People also need to know **what everyone is talking about this week**, **what the words mean**, and **what Red Hat's answer is**. These node types, plus the CVE files that news items name, turn the graph from a reference into something people open every day.

| Node type | Folder | What it is |
| --- | --- | --- |
| `news` | `content/pulse/news/YYYY/MM/` (CVEs in `content/pulse/cves/YYYY/`) | One news item that customers will raise, translated into: what happened, what it means, what customers will ask, how we answer, per audience, with sources and a shelf life |
| `topic` | `content/library/topics/` | A cross-cutting theme that outlives the news (post-quantum readiness, AI agent security, software supply chain attacks, regulation deadlines). News items, questions, capabilities and resources attach to it |
| `term` | `content/library/glossary/` | A plain-language definition (CVE, SBOM, VEX, zero trust, ML-KEM, harvest now decrypt later). Every occurrence of a term anywhere in the app shows its definition on hover |
| `resource` | `content/library/resources/` | Whitepapers, reference architectures, Red Hat blogs and advisories, regulator guidance, analyst notes, each with a one-paragraph "read this if" and the tracks, topics and audiences it serves |
| `discovery` | inside `_track.yaml` | Questions the SA should **ask** the customer, and the objections the customer will **raise**, with the reply |

Formats for news, CVEs, topics, glossary terms and resources are in the YAML reference, section 14. News and resources attach to topics through their own `topics` field; topics list their standing questions and capabilities.

### Pulse: news mapped to answers

The Pulse page is the first thing people see each morning: five to eight items, each readable in under a minute, each ending in "what to say".

```yaml
# content/pulse/news/2026/12/pqc-lattice-papers-and-rsa-rumor.yaml
# yaml-language-server: $schema=../../../../../schemas/news.schema.json
title: "No, RSA was not broken: what the Anthropic lattice papers and the NSA advisory mean"
date: 2026-12-03
shelf_life_days: 45                       # after this, it moves to the topic page only
topics: [post-quantum-readiness]
heat: high                                # high | medium | low: how often customers will raise it
what_happened: |
  On 30 November 2026 Anthropic published four theoretical papers on lattice cryptography,
  the mathematics behind the NIST post-quantum standards ML-KEM and ML-DSA. A rumor spread
  that RSA had been broken; it had not. National cryptography authorities said the work does
  not threaten the deployed standards and that migration should continue on plan. On 2 December
  the NSA told national security systems to accelerate their move to post-quantum cryptography.
why_customers_care: |
  Boards read "encryption broken" headlines. Regulators and governments are bringing deadlines
  forward. Data stolen today can be decrypted later (harvest now, decrypt later).
they_will_ask:
  - Is RSA broken? Are we exposed right now?
  - What is Red Hat's post-quantum status?
  - Do we need to change anything on OpenShift?
  - Where do we even start?
answer_with:                              # graph references, not copied text
  questions: [data-protection-and-confidential-computing/are-we-ready-for-post-quantum]
  capabilities: [post-quantum-key-exchange, crypto-agility, crypto-inventory]
audiences:
  ciso: >
    RSA was not broken and the deployed post-quantum standards stand. The direction is
    unchanged, but faster: inventory your cryptography, protect long-lived secrets first,
    migrate on plan. Your OpenShift 4.22 clusters already negotiate hybrid post-quantum key
    exchange by default with capable clients.
  platform-engineer: >
    OpenShift 4.22 negotiates X25519MLKEM768 over TLS 1.3 automatically. Check which clients
    and ingress paths still use TLS 1.2, and consider the Modern TLS profile for TLS 1.3 only.
talk_track_30s: >
  The headline was wrong, the trend is right. Nobody broke RSA, but every authority is
  pushing post-quantum migration earlier. The good news: the platform you run already does
  hybrid post-quantum key exchange by default; your job is the inventory and the long-lived secrets.
sources:
  - https://www.itpro.com/cybersecurity/encryption/anthropic-research-does-not-threaten-post-quantum-cryptography-says-ncsc
  - https://www.redhat.com/en/blog/road-to-quantum-safe-cryptography-red-hat-openshift
  - https://access.redhat.com/security/pqc/openshift
  - https://access.redhat.com/security/pqc/rhel
owner: jdoe
status: draft
```

### How Pulse is fed

1. **Watched sources** (`content/pulse/_sources.yaml`): Red Hat security blog and product security bulletins, Red Hat Product Security Center pages, CISA KEV additions and advisories, NIST and national cryptography and cyber agencies (NCSC, ENISA, BSI, ANSSI and the pilot region's agencies), regulator publications, Kubernetes and CNCF security announcements, and a short list of reputable security news outlets.
2. **Feed triage (a queue, not a live service).** Someone runs it, by hand with the authoring skill or as a scheduled GitHub Action: it reads the feeds, drops anything already covered or irrelevant to the graph's topics, and opens one pull request per candidate with a drafted news YAML file. The draft always links its sources and is `status: draft`. Nothing reaches the site until a reviewer merges it.
3. **The Pulse editor** (a rotating role among track owners, one week each) approves, edits or closes candidates each morning, Dubai time for the pilot and then follow-the-sun.
4. **Rules:** no item without at least one primary source; no speculation presented as fact; every item ends in graph references, so news always lands on a reviewed answer. Items expire after `shelf_life_days` and remain on their topic page as history.

### Discovery and objections, inside each track

```yaml
# added to content/use-cases/vulnerability-management/_track.yaml
discovery:                     # what the SA asks; answers reveal the pain
  - ask: How long did it take you to find every affected workload when Log4Shell was announced?
    listen_for: Days or weeks, manual spreadsheets, "we never fully knew"
    leads_to: [vulnerability-management/new-critical-cve]
  - ask: Who decides which vulnerabilities get fixed first, and on what basis?
    listen_for: Severity only, developer push-back, audit findings repeating
    leads_to: [vulnerability-management/what-to-fix-first]
objections:
  - they_say: We already have a scanner.
    audiences: [ciso, it-director]
    reply: A scanner finds. This decides what matters, blocks it at the gate and proves it to the auditor, with the same policy from pipeline to runtime.
```

### Habit features (no server, no personal data)

| Feature | How it works |
| --- | --- |
| Pulse as the home page | The app opens on the Pulse: the current news items, newest first, each linked to its Red Hat answers. Segments and tracks are one click away |
| One thing a day | A daily card: one glossary term or one question with its 30-second answer, picked in the browser from the list in `today.json` (every reviewed term and question, sorted by ID): entry number (days since 1970-01-01, UTC) modulo the list length, so everyone sees the same card, offline too |
| Weekly digest | `digest.yml` posts, once a week, the news items whose `date` falls in the last 7 days to a Slack or Google Chat channel through the incoming webhook in the repository secret `DIGEST_WEBHOOK_URL` (it does nothing while the secret is unset). The build also writes `rss.xml` with every news item |
| "What changed" | Each data release lists new news items, questions, demos and maturity changes (for example, a feature moving from Tech Preview to GA), computed at build time from Git: the news items, questions and demos added in the last 14 days, and the features whose `maturity` changed in that time |

Everything here is static: news items are YAML files like any other node, compiled into the data release. There is no calendar, no meeting list and no per-user state.

### "Are we affected?": CVE answers from Red Hat VEX data

After every high-profile vulnerability, the first customer question is "are we affected by CVE-X?" or "by component Y?". Red Hat publishes the authoritative answer as CSAF VEX files, one per CVE, at `https://security.access.redhat.com/data/csaf/v2/vex/`, with each product marked `fixed`, `known_affected`, `known_not_affected` or `under_investigation`. Nobody should have to read those files by hand: the kit reads them and answers in plain language, inside the news item and in search.

**Two answers, always side by side:**

1. **Is Red Hat's software affected?** From VEX: one row per relevant Red Hat product and version, with a plain status, the fixing advisory and a link to the Red Hat CVE page.
2. **Are your own workloads affected?** From the graph: the walkthroughs that answer it in the customer's environment. ACS search by CVE across all clusters, TPA search by component across SBOMs, Quay for stored images. This is where the conversation moves from reassurance to value.

**How it is fed:**

- A news item lists the CVEs it is about: `cves: [CVE-2026-31431]`. Each CVE has its own small file in `content/pulse/cves/<yyyy>/` with its component, affected and fixed versions, severity and optional walkthroughs (YAML reference, section 14). A CVE file that no news item lists is rejected.
- `npm run import:vex -- CVE-2026-31431` downloads Red Hat's VEX file once and writes `imported/vex/2026/CVE-2026-31431.yaml`: per product and version, the status, fixed component versions, advisory IDs, the "not affected" justification where given, and the VEX file's last-updated date. When Red Hat publishes no VEX file for the CVE, it still writes the snapshot, with `found: false`, and the card shows the grey "No Red Hat record" row. The skill runs it in the same pull request as the news and CVE files. The site never calls Red Hat at runtime.
- VEX products are matched to graph products through each product's `vex_match` patterns. The card shows first the VEX products that match a product with at least one feature file, and the rest behind "Show all products".

**Scope: only CVEs trending in the news. Everything is static YAML.** There is no CVE list, no watchlist and nothing computed at runtime. A CVE gets an "Are we affected?" card only because a Pulse news YAML file names it in `cves:`. That file is written by a person or by the authoring skill (section 10a), goes in through a pull request, and is merged after review, like everything else. If an SA needs a CVE that is not in the news, they open an issue (or run the skill themselves) and the result is the same: one news YAML file in a pull request.

Shelf life is applied at build time: the build puts an item on the Today page only while its `date` plus `shelf_life_days` is in the future, and after that the item and its card appear only on its topic page and in search. Nothing changes until the next build, so pages.yml also rebuilds once a day (section 11).

The Copy Fail news item, its CVE file and its VEX snapshot are worked through end to end in the YAML reference, section 1.

**The "your workloads" half for kernel bugs.** For kernel privilege escalations the customer's own images are not the issue; the shared host kernel is. The card then links to different walkthroughs: patch status of the nodes (RHCOS node scanning in ACS, OpenShift update), behavioral baselines and runtime policies in ACS that flag unexpected privilege transitions, enforcing a seccomp profile and other mitigations across the fleet with ACM governance policies, and stronger isolation with sandboxed containers for untrusted workloads. The walkthroughs come from the CVE file's `demos` or, when it lists none, from the demos of the news item's `answer_with.capabilities` (YAML reference, section 14); the component's `kind` is shown as a label so the SA knows to look at nodes, not images.

**Plain-language verdicts:**

| VEX status | Shown as | Label color |
| --- | --- | --- |
| `known_not_affected` | Not affected (with Red Hat's justification when provided) | green |
| `fixed` | Fixed in \<version>, advisory \<RHSA ID> | blue |
| `known_affected` | Affected, fix not yet available | red |
| `under_investigation` | Under investigation by Red Hat Product Security | orange |
| `found: false` | No Red Hat record for this CVE; check the Red Hat CVE page | grey |

**Rules:**

- The kit summarizes; it never changes a status. The Red Hat CVE page stays the authoritative source, linked on every card with the VEX file's last-updated date.
- A missing VEX file is never shown as "affected". Red Hat's security data changelog notes that VEX files for third-party CVEs and CVEs that affect no supported product are no longer generated, so absence usually means no Red Hat record, not exposure.
- Search indexes CVE IDs, bug names and component names, so typing `copy fail` or `CVE-2026-31431` opens the card directly.

## 7. Imported data

Import scripts write YAML under `imported/`. They are queues, not live feeds: someone runs them by hand, or the `import.yml` workflow runs them weekly or on demand, and the result is always a pull request with the diff for a human to review. The site only ever reads what was merged. File formats are in the YAML reference, section 17.

| Script | Source | Output | What is kept per item |
| --- | --- | --- | --- |
| `import:compliance-operator` | Compliance Operator `Rule` objects: from a cluster (`oc get rules.compliance -n openshift-compliance -o json`) or from the ComplianceAsCode content release the operator ships | `imported/compliance-operator/rules.yaml` | rule name, title, severity, description, rationale, manual `instructions` if any, whether a remediation exists, profiles that include it (`compliance.openshift.io/profiles`), and every `control.compliance.openshift.io/<FRAMEWORK>` annotation (CIS-OCP, NIST-800-53, PCI-DSS, NERC-CIP and others) |
| `import:mitre` | MITRE ATT&CK STIX bundle (enterprise), filtered to the Containers platform | `imported/mitre/attack-containers.yaml` | technique ID, name, tactics, URL |
| `import:crosswalks` | CIS Controls v8.1 → NIST 800-53 (published by CIS), CIS OpenShift benchmark → CIS v8 and MITRE ATT&CK. Source files are listed in `imported/crosswalks/_sources.yaml`; an earlier mapping (such as the one in the project lead's `openshift-security-framework` repository) can be listed there as an input | `imported/crosswalks/*.yaml` | source control, target control, relation |
| import:vex | Red Hat CSAF VEX files, one per CVE, at security.access.redhat.com/data/csaf/v2/vex/, only for CVEs listed in news items | `imported/vex/<yyyy>/<cve-id>.yaml` | per product and version: status, fixed versions, advisory IDs, not-affected justification, VEX last-updated date (a committed snapshot) |

### How imported data joins the graph

- A rule's `controls` entry is matched to a framework through that framework's `co_annotation.name`, and each value, with `co_annotation.strip_prefix` removed, to a control `key`. A value whose framework has no folder or no `co_annotation` is listed in `report.md` and ignored. If the control is missing, the build creates a stub control (title from the rule) and reports it so a human can add the proper title and hub.
- A rule is **automatic** if it has an automated check; **manual** rules appear in the "needs a resolution" report until an entry exists in `content/proof/manual-rules.yaml`.
- **Control resolution**, computed once per control and used on every page, in search and in exports: `automatic` when at least one rule that is not `manual` maps to it; otherwise `via-product` when a manual rule mapped to it has a `manual-rules.yaml` entry with `resolution: via-product`, or when a capability lists the control's hub with `coverage: full`; otherwise `process`.
- Every imported file starts with the header defined in YAML reference section 17. Never edit below it.

### The docs catalog: harvested from documentation Git repositories, never scraped

The graph points to official documentation; it never copies it. To point precisely and keep links alive, a harvester builds a catalog of documentation topics from the **documentation source repositories** (AsciiDoc), at each product release tag.

- Input: a list of repositories, branches and tags per product in `imported/docs/_sources.yaml` (to be provided by the project lead).
- Output per product and version: `imported/docs/<product>/<version>.yaml` with one entry per topic: `id` (book and section IDs), `title`, `headings`, `summary` (first paragraph, a few sentences at most), `tech_preview` (from the Technology Preview admonitions and attributes in the source), and the computed **official URL** on docs.redhat.com.
- Release notes are harvested the same way into `imported/docs/<product>/<version>-whats-new.yaml`.
- Features reference topics by ID (`docs_ref: ocp-4.22:security_and_compliance/compliance-operator`). The build turns the ID into the official link. When a new version moves or removes a topic, CI reports every broken reference.
- For products without a public documentation repository, the fallback is titles and URLs only, from the official site's sitemap, subject to the sources the project lead approves.

## 8. Build pipeline and validation

### Scripts (Node.js 20+, no other runtime required)

| Command | What it does |
| --- | --- |
| `npm run validate` | Schema, reference, vocabulary and checksum checks; plain-English errors. Fast; runs on every pull request. |
| `npm run test` | Golden tests (YAML → exact JSON), the schema check on every built JSON file, and the swap test and code scan of section 1a. |
| `npm run build:data` | Validate, then write the data release of section 8a into `site/public/data/`. |
| `npm run build` | `build:data` plus the production web build into `site/dist/`, then the page check (every route rendered once in a headless browser). |
| `npm run build:offline` | The portable offline zip (section 8a). |
| `npm run dev` | Watches `content/` and `imported/`, rebuilds data on save, serves the app with hot reload. |
| `npm run new` | Scaffolder: asks for the type and title, writes a file from `templates/`. `--from-issue <n>` fills it from an issue (read with `gh issue view <n> --json body`); `new demo -- --from-lab <lab-key>` drafts a demo from a lab (section 6b). `npm run rename-field <type> <old> <new>` renames a field in every file of a type. |
| `npm run rename <old-id> <new-id>` | Moves a file and rewrites every reference to it. |
| `npm run find -- "<words>"` | Searches all nodes and doc topics by words, aliases and variants; used before creating anything. |
| `npm run coverage -- --seed <id>` | Coverage report for a seed (section 10a), as Markdown and JSON. |
| `npm run report` | `report.md`: completeness per track, stale and draft nodes, stub controls, manual rules without a resolution. |
| `npm run import:compliance-operator`, `import:mitre`, `import:crosswalks`, `import:docs` | Regenerate the matching files under `imported/`. |
| `npm run import:vex -- <CVE-ID>` | Snapshot one CVE's Red Hat VEX file into `imported/vex/` (section 6c). |
| `npm run sync:forms` | Regenerates the issue-form dropdowns from `content/people/segments/` and `content/use-cases/`. |
| `npm run export` | AI-ready exports and the optional Parquet files (section 10b). |

Suggested libraries: `yaml` (YAML 1.2 core schema, unique keys, line numbers for errors), `ajv` + `ajv-formats` (JSON Schema), `json-schema-to-typescript` (app types from the same schemas), `fast-glob`, `minisearch` (index built at build time), `playwright` (page check), `@inquirer/prompts` (scaffolder). `@duckdb/node-api` only for the optional Parquet export.

### Validation rules (errors block the merge, warnings do not)

| Check | Level |
| --- | --- |
| File parses with the fixed parser settings (no duplicate keys, anchors, tags or multi-document files) | error |
| File matches its JSON Schema (required fields, types, allowed keys; only `x-*` may be unknown) | error |
| Every reference resolves to an existing ID of the right type, in the same or a more stable layer; sorting folders are right; nothing lists `cross-industry`; `question_order` names only questions of that track | error |
| Vocabulary keys exist (all eight vocabularies) | error |
| A feature has `docs_ref` or `docs` | error |
| A question has at least one capability; a capability at least one feature | error |
| Two questions with the same text | error |
| A news item names a CVE with no CVE file or no `imported/vex/<yyyy>/<CVE-ID>.yaml`; a CVE file that no news item lists | error |
| A file under `imported/` does not match its checksum header | error |
| Issue-form dropdowns differ from what `sync:forms` would write | error |
| A `reviewed` capability, or one used in a reviewed track, without `hubs`, `outcomes` or a demo file | error |
| A track without a rehearsed demo; a track with fewer than 10 questions; a draft capability with no hub | warning |
| More than a third of a track's questions override the same audience | warning |
| A node with `status: reviewed` older than 6 months | warning (shown as "Review due" in the UI) |
| A manual Compliance Operator rule with no resolution; a `reviewed` file that points to a `draft` file; two files of one type with the same `name` or `title`; a question's pinned `demo` that shares no capability with it | warning |

Error messages name the file, the line and the fix, in plain English, for example: `content/use-cases/vulnerability-management/questions/what-to-fix-first.yaml:9 - capability "risk-based-prioritisation" does not exist. Did you mean "risk-based-prioritization"?`

### The `graph.json` contract

The build's internal graph has this shape, and \`graph.json\` is written as a debug export; the per-page files of section 8a are slices of it:

```json
{
  "meta": { "schema_version": "1.0", "built": "2026-12-15T12:00:00Z", "commit": "abc1234", "repo_url": "https://github.com/<org>/security-prep-kit", "branch": "main" },
  "vocab": { "stages": [], "maturity": [], "resolution": [], "intents": [], "domains": [], "tags": [], "components": [], "link_types": [] },
  "segments": {}, "audiences": {},
  "products": {}, "features": {}, "labs": {},
  "hubs": {}, "frameworks": {}, "controls": {}, "regulations": {},
  "capabilities": {}, "gaps": {}, "demos": {}, "manual_rules": {},
  "tracks": { "vulnerability-management": { "name": "...", "quote": "...", "primer": "...", "order": 2, "featured_for": ["fsi"], "questions": ["vulnerability-management/what-to-fix-first"], "stages": ["source", "build"], "gaps": [], "labs": [], "segment_notes": {} } },
  "questions": { "vulnerability-management/what-to-fix-first": { "text": "...", "answer": "...", "intent": "why-it-matters", "capabilities": [], "features": [], "stages": [], "controls": [{ "id": "pci-dss-4:6.3", "resolution": "via-product" }], "demos": [], "segments": [], "segment_notes": {}, "file": "content/use-cases/...yaml" } },
  "topics": {}, "terms": {}, "resources": {}, "cves": {}, "news": {},
  "rules": {}, "techniques": {}, "vex": {}
}
```

Every node includes `file` (its path in the repository), so the UI can show an "Edit on GitHub" link, plus `owner`, `status` and `reviewed`.

## 8a. Static data, search and offline

The runtime is files only. Pages read JSON, search reads one index, and everything is cached for offline use.

### Build outputs (`site/public/data/`)

| File | Contents |
| --- | --- |
| `meta.json` | Schema version, build time, commit, counts, total data size, and `repo_url` and `branch` for the Edit on GitHub and Suggest links (from `GITHUB_REPOSITORY` in CI, `git remote get-url origin` locally). Loaded first; the app refuses data with a schema version it does not know |
| `catalog.json` | Segments, tracks (name, quote, order, `featured_for`), audiences, vocabularies, frameworks and regulations (names only), navigation counts |
| `today.json` | Current Pulse items (by shelf life at build time), each joined to its answers and its "Are we affected?" cards; the one-thing-a-day list; what changed in this release |
| `tracks/<track>.json` | Everything a track page shows: questions, answers, audience framings, segment notes, features by stage, frameworks with resolution, demos and walkthroughs, gaps, discovery, objections, optional blocks |
| `news/<id>.json`, `topics/<id>.json`, `cves/<cve-id>.json` | One file per news item, topic and CVE card |
| `controls/<framework>.json`, `regulations/<region>.json` | Controls and what maps to them |
| `products/<product>.json`, `capabilities/<id>.json`, `demos/<id>.json` | Detail pages |
| `glossary.json`, `resources.json` | All terms; all resources. Also `pages/contribute.json` and `pages/journey.json` (the Markdown of `CONTRIBUTING.md` and `README.md`) and `rss.xml` (every news item) |
| `search-index.json` | Prebuilt MiniSearch index (see Search below) |

Per-page files carry overlays (segment notes, audience framings) inside them, so selecting FSI or CISO is a filter in the browser, not a new request.

### Search

- One document per track, question, capability, feature, demo, control, regulation, topic, news item, CVE card, term and resource, with fields `title`, `text`, `aliases`, `tags`, `type` and the pointer (`route`, `official_url`).
- Aliases are generated so people find things the way they say them: every control under each framework alias (`aliases: [PCI, PCI DSS]` in `_framework.yaml`), so "PCI 6.3" and "PCI DSS 6.3" both find `pci-dss-4:6.3` first; question `variants`; glossary `aliases`; CVE IDs and bug names ("copy fail").
- Field boosts: title and aliases, then tags, then text. Prefix and fuzzy matching on. Results grouped as Controls and regulations, Questions, Capabilities and features, Demos, News and CVEs, Tracks, topics and terms; questions in the selected segment are boosted.
- Every result shows where the item lives: its page in the app and, when it exists, its official documentation link. The index loads on first use of the search box and is cached with everything else.

### Offline, two ways

1. **Installable web app.** A service worker precaches the app shell, every JSON file and the index on first visit; afterwards the site works with no network and updates in the background when online.
2. **Portable zip.** `npm run build:offline` produces `security-kit-offline-<date>.zip`, where the data and index are bundled as JavaScript modules instead of fetched JSON (browsers block fetching from `file://`). Unzip, double-click `index.html`, done: laptop, USB stick or shared drive, no server, no install. `pages.yml` publishes it with the site as `offline/security-kit-offline.zip`, linked from the Contribute page.

The build fails if the total data size grows past a configured budget, so the offline bundle stays small.

### Optional exports

`npm run export` can also write Parquet files of nodes and edges, for analysis or for other tools such as an MCP server. The app never depends on them. If the content ever grows beyond what one search index handles comfortably, the search component alone can switch to DuckDB-Wasm over those files; pages are unaffected.

## 9. Web app

### Stack

- Vite, React 18, TypeScript, React Router (hash router).
- PatternFly 6 only: `@patternfly/react-core`, `@patternfly/react-table`, `@patternfly/react-icons`, `@patternfly/patternfly` CSS. No other UI kit, no custom color values: use PatternFly design tokens for any styling PatternFly components don't cover.
- `minisearch` for local search over the prebuilt index (section 8a).
- A service worker (via `vite-plugin-pwa`) caches the app and all data for offline use.
- `react-markdown` to render Markdown text fields, with raw HTML disabled.
- The Red Hat logo is the official asset from the Red Hat brand portal, placed in `site/public/` and used in `MastheadLogo`. Never redraw it.

### Routes

| Route | Screen | Mockup |
| --- | --- | --- |
| `#/` | **Today**: Pulse items, "Are we affected?" cards, one thing a day, CVEs in the news, topics, what changed | 1 · Today |
| `#/tracks` | Hero search, segment tiles, track tiles | 2 · Tracks |
| `#/track/:trackId?q=:questionSlug` | Track page; `q` opens that question | 3 · Track page |
| `#/search?q=:text&type=:types` | Search results | 4 · Search |
| `#/prep/:trackId` | Printable prep sheet | 5 · Prep sheet |
| `#/news/:id`, `#/cve/:cveId`, `#/topic/:id` | News item, CVE card, topic page | Same cards as on Today |
| `#/frameworks`, `#/framework/:id`, `#/control/:frameworkId/:key`, `#/regulation/:region/:id` | Frameworks and regulations list; pages listing everything that maps to them | Same layout as the control card in Search |
| `#/capability/:id`, `#/product/:id`, `#/feature/:product/:feature`, `#/demo/:id` | Detail pages; `#/demo/:id` opens rehearse mode full screen | — |
| `#/glossary`, `#/glossary/:term`, `#/resources` | Glossary and resources lists | — |
| `#/contribute`, `#/journey` | How to contribute and how the kit works, rendered from `CONTRIBUTING.md` and `README.md`, which the build copies as Markdown into `pages/contribute.json` and `pages/journey.json` | Contribute; End-to-end SA journey |

The masthead is the same on every screen: logo, "Security Prep Kit", navigation **Today · Tracks · Frameworks · Glossary · Contribute**, and a search box. Glossary terms are highlighted wherever they appear and show their definition in a PatternFly `Popover`.

The selected segment, region and audiences live in the URL (`segment=fsi&region=ae&aud=ciso,security-engineer`) and in `localStorage`, so links are shareable and the choice survives reloads. Every route accepts these parameters.

### Components per screen

| Screen area | PatternFly 6 component(s) | Notes |
| --- | --- | --- |
| App frame | `Page`, `Masthead` (`MastheadMain`, `MastheadBrand`, `MastheadLogo`, `MastheadContent`), horizontal `Nav`, `SearchInput`, `PageSection` | Dark masthead; Enter in search navigates to `#/search` |
| Today: news items | `Card` per item, `Label` (heat, topic), `Title`, `Content` with "Say:" line | Newest first |
| Today: "Are we affected?" | `Card`, `LabelGroup` (CVE, component), compact `Table` (product, status `Label`, details), secondary `Button` per walkthrough | Status colors from the verdict table in 6c |
| Today: side column | `Card`s: one thing a day, CVEs in the news (`List`), topics, what changed | Stacks under the main column on narrow screens |
| Tracks: hero and tiles | `PageSection` (dark), `Title`, `SearchInput`; `Gallery` of selectable `Card`s (segments, single-select) and clickable `Card`s (tracks: `CardTitle` quote, `CardFooter` name) |  |
| Breadcrumb | `Breadcrumb`, `BreadcrumbItem` | Tracks / segment / track |
| Segment note | `Alert` (inline, info) with a `LabelGroup` of regulations and a `Select` "All regions" | Region only filters regulations; hidden when no note and no regulation applies |
| Talking to | `ToggleGroup`, multi-select, one toggle per audience file |  |
| Primer | `Content` | Markdown rendered |
| Stage strip | `Grid` of compact `Card`s | Lit stages use the brand color token; unlit are disabled style |
| Questions | `Accordion`, single-expand; inside, `Tabs`: Answer · For your audience · Show it · Frameworks | Deep-linkable via `q=` |
| Features in a question | compact `Table`: stage, feature, product, maturity | Feature name links to its detail page |
| Maturity | `Label`: GA green, Tech Preview orange, Dev Preview purple, Verify grey | Colors from `maturity.yaml` |
| Frameworks | `LabelGroup` of outline `Label`s, each with a `Tooltip` showing resolution | Click opens the control page |
| Show it | `Label`s (Demo or Walkthrough, minutes), `Alert` (needs), ordered `List` of steps, `CodeBlock` + `ClipboardCopyButton`, `ExpandableSection` (if it fails, cleanup), `Switch` "Rehearse mode" |  |
| "Say it like this" | `Card` with plain background |  |
| Gaps | `Card` with a `List` |  |
| Side panel | `Sidebar` (panel right), primary `Button` "Build my prep sheet", `Card` "Go deeper" | Stacks under content on narrow screens |
| Search | `Sidebar` filters (`Checkbox` types, `Radio` segment), `Card` best control match, `DataList` questions, `Gallery` capabilities | `EmptyState` with "Suggest this question" |
| Glossary terms | `Popover` | On every highlighted term |
| Edit, draft, stale | link `Button` with `ExternalLinkAltIcon` "Edit on GitHub"; grey `Label` "Draft"; yellow `Label` "Review due" | On every detail page and question |
| Optional blocks | One component per block under `site/src/blocks/`, looked up by field name; `x-*` uses the generic `DescriptionList` | Absent block renders nothing |
| Prep sheet | `Content`, `Grid`, `Label`; print stylesheet hides the masthead | "Print" (`window.print()`) and "Copy as Markdown"; includes one section per selected audience |

### What each screen shows

Every value comes from the built JSON; the only text in code is the labels in `strings.ts`.

- **Today:** the build date; the news items whose shelf life is current, newest `date` first, each with its heat label, first topic, date, title, `what_happened`, `they_will_ask` and talk track (the first selected audience's `audiences.<id>` framing when the item has one, otherwise `talk_track_30s`), an "Open the full answer" link (`#/news/:id`) and a "Show it" button (the first demo offered for its `answer_with` capabilities and for the capabilities of its `answer_with` questions, with minutes). Then one "Are we affected?" card per CVE of those items: CVE ID, `name`, component and its `kind`, the VEX date, the verdict table and one button per walkthrough. Side column: one thing a day; CVEs in the news (the CVEs of the current items); topics (those the current items list, otherwise all); what changed.
- **Tracks:** hero search; one tile per segment file (`name`, `hint`), single-select; one tile per track (`quote`, `name`), ordered as in section 6.
- **Track page:** breadcrumb; `name`, `quote`, owner and reviewed date; segment note and regulations with the region select (section 6); Talking to; primer with its reading time (words ÷ 200, rounded up, in minutes); stage strip, each stage showing the short names of the products whose features act there for this track's questions; the questions in order; side panel with the prep sheet button, Go deeper (the labs of section 6a), Read more (resources whose `tracks` include the track) and a maturity legend (every `maturity.yaml` entry with its `guidance`).
- **Question tabs:** Answer (default `answer`, features table, `say_it_like_this`); For your audience (section 6a); Show it (the demos of section 6b, the first one open; with none, an empty state that links to Contribute); Frameworks (controls with resolution, grouped by framework, and the regulations for the selected segment).
- **Control page, and the control card in Search:** framework name and version, control key and title, and its resolution (section 7); "The same requirement elsewhere": controls of other frameworks with the same hub, and regulations that cite that hub; the Compliance Operator rules that map to it, with their profiles; the capabilities that list its hub, with coverage; the questions that use those capabilities. The three-row breakdown in mockup 4 is illustrative: the page shows one resolution.
- **Prep sheet** (for the track, the selected segment and the selected audiences): the build date and the oldest `reviewed` date among the files shown; segment and track name; the track's `story` (headline, today, if nothing changes, after), when it has one; every question shown on the track page, with its `answer`; one block per selected audience with the framing (section 6a) of the track's first question; "What to show": the demos offered for the track's questions, de-duplicated, ordered by the earliest stage of their capabilities' features, labelled with that stage, at most three; frameworks and regulations as on the Frameworks tab, de-duplicated; "Say it honestly": the `statement` of the track's and the capabilities' gaps, and every feature that is not `ga` with its maturity `guidance`; "Before the meeting": the Go deeper labs and the Read more resources. "Copy as Markdown" copies the same sections.
- **Other pages** show the node's own fields, then its computed links (YAML reference, section 1): news item (its fields; the answers of its `answer_with` questions framed for the selected audiences as in section 6a; for executive and manager audiences the `outcomes` of its `answer_with` capabilities; its CVE cards); CVE (the card); topic; capability (concept, features table, outcomes, hubs and their controls, gaps, labs, demos, questions, news); product (summary, features grouped by stage, the capabilities that use them); feature (its fields and the capabilities that use it); demo (Show it in rehearse mode, full screen); framework (its controls grouped by hub); regulation (its fields, its hubs and their controls); glossary (all terms, A to Z); resources (grouped by kind).

### Accessibility and responsiveness

- Use PatternFly components as documented; do not replace buttons or links with clickable `div`s.
- Every screen works at 375 px width: galleries collapse to one column, the side panel stacks under content.

## 10. Contribution workflow

Three ways to contribute, from easiest to deepest. All end in a reviewed pull request; nobody edits `main` directly.

### Path A: "A customer asked me this" (no Git, two minutes)

1. In the app, the SA clicks **Suggest a question** (track page, empty search result, or contribute page).
2. The button opens a GitHub issue form, prefilled through URL query parameters with the segment and track they were looking at.
3. The form asks for: the question in the customer's words, segment, track, optional context, optional suggested answer.
4. The issue gets the label `content:new-question` and is auto-assigned to the track owner through `assign.yml`, which reads `CODEOWNERS`.
5. The track owner runs `npm run new -- --from-issue <number>`, which writes the question file from the issue fields, then completes capabilities and answer and opens the pull request.

Example issue form, `.github/ISSUE_TEMPLATE/add-question.yml`:

```yaml
name: Add a customer question
description: A customer asked something the Prep Kit does not answer yet.
labels: ["content:new-question"]
body:
  - type: textarea
    id: question
    attributes:
      label: The question, in the customer's words
    validations:
      required: true
  - type: dropdown
    id: segment
    attributes:
      label: Segment
      options: [Financial Services, Public Sector, Telco, Energy & Utilities, Healthcare, Cross-industry]
    validations:
      required: true
  - type: dropdown
    id: track
    attributes:
      label: Track
      options: [Vulnerability Management, Software Supply Chain, Segmentation & Isolation, "..."]
  - type: textarea
    id: context
    attributes:
      label: Context (no customer names)
  - type: textarea
    id: answer
    attributes:
      label: Suggested answer (optional)
```

The dropdown options come from `content/people/segments/` and `content/use-cases/`: `npm run sync:forms` rewrites them and CI fails if they are out of date, so the form never goes stale.

A second form, `.github/ISSUE_TEMPLATE/suggest-news.yml` ("Suggest a news item or CVE"), asks for the link, one line on why customers will ask, and optional CVE IDs. It is linked from Today and from the empty search result for a CVE. The Pulse editor or the authoring skill turns it into one file under `content/pulse/` (plus its VEX snapshot) in a pull request.

### Path B: "I know this area" (edit YAML in the browser)

1. Every question and detail page has **Edit on GitHub**, which opens the file in GitHub's web editor.
2. The schema line at the top of each file gives autocomplete in VS Code and github.dev.
3. Saving creates a branch and a pull request. CI validates and comments errors with file, line and fix.

### Path C: "I'm adding a new track, product or framework" (local clone)

1. `npm install`, then `npm run new` and pick the type; the scaffolder copies the template and fills the path.
2. `npm run dev` shows the change live in the app.
3. `npm run validate` before pushing; open a pull request with the template checklist.

### Ownership and review

- `CODEOWNERS` assigns one owner per folder: `content/use-cases/<track>/`, `content/portfolio/<product>/`, `content/compliance/regulations/<region>/`. Owners must approve changes in their folders.
- Pull request template checklist: no customer names; every feature claim has `docs_ref` or an official `docs` URL; maturity is correct for the current release; `status` and `reviewed` updated.
- Merged content keeps `status: draft` until its owner marks it `reviewed`. The UI shows a grey "Draft" label on draft items.

### `CONTRIBUTING.md` must cover

The five-minute version (Path A), the content model in one diagram, the no-repetition rules from section 4, the style guide (customer's words for questions, one to three sentences for answers, "Say it like this" in the SA's voice, no marketing adjectives), and how to run the app locally.

## 10a. The AI authoring skill

Most YAML will be drafted by an AI agent (Claude, Codex or similar) and reviewed by people. The repository ships the instructions as a skill, so any agent produces files in exactly the required format. Path: `skills/knowledge-graph-author/SKILL.md`, plus a copy as `AGENTS.md` at the repository root for agents that read that file.

```markdown
---
name: knowledge-graph-author
description: Create, update or exhaustively expand the security knowledge graph in this repository from any seed (a docs page or topic ID, a product feature, a customer question, a requirement or control, a news item). Writes schema-exact YAML with sources, loops until the coverage report shows no gaps, and validates.
---

# Knowledge graph author

## Modes
- **Single:** create or update one node ("add this question", "fix this walkthrough").
- **Expand:** given a seed, cover the whole use case around it, in a loop, until `npm run coverage -- --seed <id>` reports no gaps. This is the default when the user points at a page, feature or requirement.

## Before writing
1. Read docs/yaml-reference.md first: folders, IDs, the linking ladder (point only to your own layer or the layers
   above it; never write reverse links), and every field of every type. It is the only authority on formats.
   Then read CONTRIBUTING.md (style guide) and the JSON Schemas in schemas/.
2. Resolve the seed to graph nodes: `npm run find -- "<words>"` and imported/docs/ for doc topics. Extend existing nodes; never duplicate.
3. Start new files from templates/<type>.yaml. Never invent fields; experimental fields go under `x-`.

## Expand mode: the loop
Repeat until the coverage report is clean or every remaining gap is listed as needing a human:
1. **Plan:** run `npm run coverage -- --seed <id>` and read the gap list.
2. **Generate one batch** (at most 25 files) that closes the largest gaps first.
3. **Validate:** `npm run validate`; fix every error before continuing.
4. **Re-run coverage** and go back to step 1.
5. **Stop** when no gaps remain, or when the remaining gaps need facts you cannot source (put them under "Needs a human" in the pull request description). Never stop because a batch felt long enough.

## What "covered" means for a seed capability or feature
- **Question intents:** at least one question for each intent that applies:
  what is it · why does it matter (risk) · how does it work · how do we prove it (evidence, audit) ·
  how do we roll it out (effort, day 2) · what does it cost or replace (money, consolidation) ·
  how does it compare ("we already have X") · what happens when it fails (limits, gaps) ·
  what about our regulator (compliance) · what is new or coming (versions, maturity).
- **Distinct intents, not paraphrases:** a reworded question is a `variants:` entry on the existing question
  (variants feed search), never a new file.
- **Audiences:** each question answers every audience group (executive, manager, practitioner) through
  capability `outcomes` or a question-level framing; practitioners always get a walkthrough.
- **Stages:** every lifecycle stage where the capability's features act has a feature with `docs_ref`.
- **Frameworks and regulations:** for every framework under content/compliance/frameworks/ and every regulation under
  content/compliance/regulations/ (all regions and countries), the capability's hubs either map to a control with a
  `relation`, or the capability's not_applicable field records it with a one-line reason. Missing country
  regulations become stub regulation files (`status: draft`) with an official source, or a "Needs a human" item.
- **Segments:** a `segment_notes` entry wherever the segment changes the answer (for example FSI and remediation
  timelines, Public Sector and STIG); otherwise none.
- **Proof:** at least one walkthrough per capability; a demo when it can be shown in 10 minutes or less; otherwise not_demonstrable says why.
- **Optional blocks:** fill `labs`, `links`, `sku`, `partners`, `tags` when a source supports them;
  leave them out otherwise.

## Generating questions that are good enough to train and evaluate AI
This graph is also a training and evaluation dataset, so every generated question must be:
- **Realistic:** phrased the way that audience actually talks (a CISO asks about risk and regulators, a developer about friction); include short, vague and badly worded `variants`, not only clean ones.
- **Diverse:** spread across intents, audiences, segments, regions and difficulty (`difficulty: basic | intermediate | advanced`).
- **Grounded:** the answer follows only from the linked capabilities, features and sources; nothing the graph cannot support.
- **Honest about limits:** include questions whose correct answer is "not today", "Tech Preview" or "a partner does that", linked to the gap node. Models must learn when to say no.
- **Non-leaking:** no customer names, deal data, internal prices or roadmap in any field.
- **Never copied** from third-party text; written fresh, with the source linked.

## Facts
- Every feature claim needs an official source: a docs topic ID (`docs_ref`) or an official URL.
- Maturity and versions come from release notes only. If unsure: `maturity: verify`, `status: draft`.
- Never guess SKU IDs, prices, roadmap or customer names. Leave `sku_ids` empty if not given.
- Control keys and titles only; never copy licensed framework text.

## Writing
- Questions in the customer's words. Answers: 1-3 sentences. Executive outcomes on the capability.
- Walkthroughs: one action per step; console paths with →; say / do / show / expect on every step.
- News items: what happened, why customers care, what they will ask, answer_with references,
  one talk_track_30s, an audiences framing only where an audience needs its own, primary sources, shelf life.
  Add `cves:` only for CVEs trending in the news. For each, create content/pulse/cves/<yyyy>/<CVE-ID>.yaml
  (component, versions, sources) and run `npm run import:vex -- <CVE-ID>`, all in the same pull request.
- Every question gets an `intent` from content/_vocab/intents.yaml; every demo lists the `capabilities` it proves.
- Plain English, no marketing adjectives.

## Finish
1. `npm run validate` clean, `npm run coverage -- --seed <id>` clean or explained.
2. `npm run build:data`; spot-check the affected page JSON.
3. One pull request per seed (split into several if over 100 files), all new files `status: draft`,
   with the final coverage report and the "Needs a human" list in the description.
```

Typical prompts the skill handles: "expand everything around this docs page", "expand the requirement PCI DSS 6.3 across all tracks", "draft the Pulse item for this advisory", "create walkthroughs for every capability in the Segmentation track", "the 4.23 release notes are harvested; propose feature updates", "add the SKU block to the ACS product from this price list".

### The coverage report that drives the loop

`npm run coverage -- --seed <id>` is a deterministic script, so the agent always knows what is left. A seed that is not a capability (a question, feature, control, docs topic or news item) is first resolved to the capabilities it touches; for each, the script walks the graph and prints, per row, covered or missing:

| Dimension | Checked against |
| --- | --- |
| Question intents | The ten intents, per capability; an intent that does not apply is a `not_applicable` entry whose `to` is the intent key |
| Audience framing | Per question: executive and manager are covered when a capability has `outcomes` or the question has an `audiences` framing for that group; practitioner is covered when a walkthrough exists |
| Stages | Every linked feature has `docs_ref` or `docs` and at least one stage |
| Frameworks | Every framework folder: a mapped control or a `not_applicable` entry on the capability |
| Regulations | Every regulation file: shares a hub with the capability, or has a `not_applicable` entry on it |
| Segments | Segments whose regulations apply but have no `segment_notes` |
| Proof | Walkthrough present; demo present or `not_demonstrable` set |
| Sources | Every feature has an official source (`docs_ref` or `docs`) |

The report is written as Markdown for the pull request and as JSON for the agent. It never decides content; it only shows the gaps.

### Example: seed "ACS vulnerability scanner"

Pointed at the ACS vulnerability scanning docs topic, one expand run produces, across several batches: the question set for every intent (what to fix first, how scanning works at rest and at runtime, how to prove remediation to an auditor, what it replaces, what happens with images ACS cannot scan, what changed in the latest release), each with `variants`; framings for CISO, risk and compliance, platform engineer, developer and security engineer; walkthroughs for scanning, prioritisation, admission blocking and reporting; control mappings to every framework in the repository; one line per regulation and country (mapped or not applicable); and segment notes for FSI and Public Sector. Anything it could not source (a country regulator's exact clause, an SKU ID) is listed under "Needs a human".

## 10b. AI-ready exports: the graph as a dataset

At full scale the graph becomes one of the largest reviewed, sourced, audience-aware security Q&A collections about the Red Hat portfolio. `npm run export` writes it in formats ready for retrieval, evaluation and model training, without any extra authoring. Exports are never published with the site; whoever needs them runs the command on a clone.

| Export | Contents | Use |
| --- | --- | --- |
| `qa.jsonl` | One record per question × audience: `question`, `variants`, `answer` (audience-framed), audience, segments, difficulty, `track`, `capabilities`, `features`, `controls`, `sources`, `status`, `reviewed` | Fine-tuning and instruction data |
| `eval.jsonl` | A held-out slice (fixed by a hash of the question ID, about 10%), including the "not today" and partner-gap questions, with the composed answer as the expected answer and the capability and feature IDs as required citations | Measuring any assistant, including the MCP surface, before it is trusted |
| `chunks.jsonl` | Retrieval chunks per node with title, text, pointer and official URL | Retrieval-augmented generation |
| `walkthroughs.jsonl` | Step sequences (say, do, show, expect) per capability | Teaching assistants to explain "how", not only "why" |
| Parquet nodes and edges | The full graph | Analysis and graph-aware retrieval |

Rules:

- Only `status: reviewed` items go into training exports; drafts go only into `drafts.jsonl`. A record's `sources` are the docs links of its features.
- Every record keeps its provenance: repository path, commit, reviewer, sources.
- Licensed third-party text (framework clauses, documentation) is never included; only keys, titles, our own words and links.
- Before any use for model training, the dataset's intended use is cleared with Red Hat legal and data governance. The export exists from day one; using it for training is a separate decision.

## 11. Run locally and deploy

### Locally

```bash
git clone https://github.com/<org>/security-prep-kit
cd security-prep-kit
npm install
npm run dev          # http://localhost:5173, rebuilds data on every YAML save
npm run build        # production build into site/dist/
npx serve site/dist  # any static server works; opening index.html from disk does not, browsers block fetch() on file://
```

### GitHub Pages

- `vite.config.ts` sets `base` to `./` (relative), so the same build works under `https://<org>.github.io/<repo>/` and from any local static server.
- `.github/workflows/pages.yml` runs on push to `main` and once a day on a schedule (so shelf life is applied daily): checkout with full history (`fetch-depth: 0`) for "What changed", `npm ci`, `npm run validate`, `npm run build`, `npm run build:offline` (the zip goes into `site/dist/offline/`), then `actions/upload-pages-artifact` with `site/dist` and `actions/deploy-pages`.
- `.github/workflows/validate.yml` runs `npm run validate` and `npm run report` on every pull request and posts the report as a comment.
- If the repository moves to an internal Git host, the same `site/dist/` folder can be served by any static web server or an OpenShift `httpd` container; nothing else changes.

## 12. Where to find the information

Use only authoritative sources for feature claims. Product documentation beats blogs; release notes decide maturity (GA, Tech Preview) and the version a feature appeared in. Point the feature at the exact topic with `docs_ref` (or, until a docs catalog exists, the exact URL in `docs`).

| Domain | Authoritative source | What to extract |
| --- | --- | --- |
| Seed content | This doc: Concepts and tracks tab (lifecycle stages, Vulnerability Management track) and the Track mappings tab (the other eleven tracks) | Tracks, questions, capabilities, feature-to-stage mapping, gaps |
| Earlier work (optional input) | [ralvares/openshift-security-framework](https://github.com/ralvares/openshift-security-framework): the project lead's earlier work. Not reused as code; its labs can be linked from `labs.yaml` and its mapping files listed as crosswalk inputs | Lab URLs for `labs.yaml`; CIS → MITRE and CIS → NIST mapping files as crosswalk inputs |
| OpenShift platform security | [OpenShift Security and compliance](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/security_and_compliance/index) (container security, certificates, Compliance Operator, File Integrity Operator, Security Profiles Operator, NBDE Tang Server Operator, secrets management, External Secrets Operator, cert-manager, Zero Trust Workload Identity Manager, audit logs, TLS and seccomp profiles) | Platform features, maturity, versions |
| Compliance Operator profiles and rules | [Supported profiles](https://docs.okd.io/4.20/security/compliance_operator/co-scans/compliance-operator-supported-profiles.html), [Rule object](https://docs.redhat.com/en/documentation/red_hat_openshift/4.21/secure-compliance_crd_rule), ComplianceAsCode content (GitHub) | Profiles per framework; rule annotations for the import |
| Network security | [OpenShift Network security](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/observability/network_security/index) (AdminNetworkPolicy, BaselineAdminNetworkPolicy, EgressFirewall), [Network Observability](https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/observability/network_observability/index) | Segmentation and network evidence features |
| ACS | [RHACS documentation](https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_security_for_kubernetes/) (operating guide: policies, vulnerability management, network graph, compliance; release notes per version) | Build, deploy and runtime features; enforcement behavior; maturity |
| ACM | [ACM Governance 2.15](https://docs.redhat.com/en/documentation/red_hat_advanced_cluster_management_for_kubernetes/2.15/html-single/governance/index) | Policy framework, Gatekeeper, PolicySets |
| Supply chain | [Advanced Developer Suite](https://www.redhat.com/en/products/advanced-developer-suite), [Trusted Profile Analyzer docs](https://access.redhat.com/products/red-hat-trusted-profile-analyzer), [Conforma](https://docs.redhat.com/en/documentation/red_hat_advanced_developer_suite_-_software_supply_chain/1.8/html/managing_compliance_with_conforma/conforma-for-rhads_conforma-rhads), Trusted Artifact Signer docs | SBOM, VEX, signing, provenance, policy gate |
| Remediation and base images | [Lightwell](https://www.redhat.com/en/lightwell), [Lightwell Network scope](https://access.redhat.com/support/policy/updates/lightwell), [Red Hat Hardened Images](https://www.redhat.com/en/products/hardened-images) | Scope, eligibility, delivery model |
| Confidential computing | [OpenShift sandboxed containers](https://docs.redhat.com/en/documentation/openshift_sandboxed_containers/) (confidential containers, Trustee) | Platform support per release and cloud |
| Demos | [Red Hat interactive demos: security](https://www.redhat.com/en/interactive-experiences/kiosk/security) | `links` of type `interactive-demo` on features and capabilities |
| Frameworks | PCI SSC document library, NIST SP 800-53 Rev 5 and OSCAL catalogs, ISO/IEC 27001:2022 Annex A (licensed text: titles only), CIS Controls v8.1, DISA STIG for OpenShift, [Secure Controls Framework](https://securecontrolsframework.com/) for crosswalks | Control keys and short titles only; never copy full licensed text |
| Threats | MITRE ATT&CK STIX data (enterprise, Containers platform) | Technique IDs and names |
| Regulations | Official journals and regulator sites only (EUR-Lex for DORA, NIS2, CRA; each regulator's own site for national rules) | Name, scope, segments, cited control areas |

**Rules for the agent:** never invent a feature, version or maturity. If a source cannot be found, add the item with `maturity: verify` and `status: draft`, and list it in `report.md`.

## 13. Build plan: engine and GUI in about an hour

The engine and the GUI are built first by a coding agent (Claude Code or similar) working from this tab: about an hour of agent time. Content grows afterwards, slowly, with no code changes. Everything is reviewed **locally**; GitHub Pages is the last step and takes minutes. The pace is set by the project lead's review between steps, not by the code.

**How to run it:** create a new, empty repository (working name `security-prep-kit`), put `CLAUDE.md` and the four files of `docs/` in it, open the agent in it, and run the steps below **in order, one prompt per step**. After each step the agent shows the result and stops; the project lead checks the "Done when" line locally before saying "next". Never let the agent skip ahead: later steps depend on the schemas being right.

| Step | What the agent builds | Agent time | Done when (checked locally) |
| --- | --- | --- | --- |
| 0 · Scaffold | Repository layout from section 3; `package.json` with every script of section 8 (stubs are fine); Vite + React + TypeScript + PatternFly 6 installed; `vite.config.ts` with `base: './'`; app shell with the masthead | 5 min | `npm install && npm run dev` opens an empty PatternFly page with the masthead and the five nav items |
| 1 · Schemas and templates | One JSON Schema per type and per imported file (YAML reference, section 17), written field by field from `docs/yaml-reference.md`, plus `schemas/built/` with `additionalProperties: false` except `x-*`; one commented template per type; app TypeScript types generated from `schemas/built/` | 5 min | Every complete example in `docs/` validates (blocks that start `# added to` are excerpts and are skipped); a misspelled field fails |
| 2 · Test content | The fixture set, not real content, in the folders of the YAML reference: every file shown as a complete example in `docs/`, and a file for every ID those examples reference, with its required fields. Also: all vocabularies with their day-one keys (`tags.yaml` holds one key, `fixture`); the 6 segments and 9 audiences (YAML reference section 7, Build specification 6a); all 12 `_track.yaml` files from the Track catalog (`order` 1 to 12 in catalog order, primer from the seed tabs); for each fixture capability, its features from the seed tables (feature ID rule, stages from the Stage column); the 2 labs of YAML reference section 9; the 3 demos of 6b; the Copy Fail news item of YAML reference section 1 with its CVE file and a VEX snapshot with `found: false`; hub `vulnerability-management` with PCI DSS 6.3 and 11.3 and NIST RA-5 and SI-2 (titles from Concepts and tracks); regulation `eu/dora` with `segments: [fsi]`. Facts come only from `docs/`. A required value the docs do not give is a placeholder: text `"[FIXTURE] <field>"`, URL `https://example.com/fixture`, date `2026-01-01`, an ID or ID list the first fixture ID of that type, and vocabulary keys `what-is-it` (intent), `verify` (maturity), `process` (resolution), `intersects` (relation), `basic` (level), `wip` (lab status) and `low` (heat). Every file holding a placeholder carries `x-fixture: true`. Where one file appears twice (the RBAC demo), Build specification 6b wins; examples marked `reviewed` become `draft` | 10 min | Nothing invented: every fact is from `docs/` or marked `[FIXTURE]`; all `status: draft`. Plus the second set for the swap test of section 1a: a copy with every ID and display text prefixed (`alt-` for IDs, ` Alt  ` for display text), two demos removed and one demo copied under a new ID |
| 3 · Validator | `npm run validate`: fixed parser settings (1a), schema, references, vocabularies, checksums, the rules of sections 4 and 8, plain-English messages with file and line | 5 min | Fixtures pass; breaking any reference prints the file, the line and the fix |
| 4 · Build to JSON | `npm run build:data`: the joins of sections 6 to 7 and the screen contents of section 9, overlays inside per-page files, shelf life, CVE cards, every output of section 8a, the search index, `meta.json`. `npm run test`: golden tests and a schema check on every JSON file | 10 min | Golden tests pass; changing one fixture line changes exactly the expected JSON. From step 5 on, the swap test and the code scan of section 1a also run in every step's check |
| 5 · GUI: Tracks and Track page | Mockups 2 and 3 and the component table of section 9: segment and region, Talking to, primer, stage strip, questions with four tabs, Show it with rehearse mode, frameworks with tooltips, gaps, Go deeper, Edit on GitHub, block registry | 10 min | Two clicks from Tracks reach FSI · Vulnerability Management; switching CISO on and off changes the answer; `q=` links work |
| 6 · GUI: Today, Search and the rest | Today (mockup 1) with news and "Are we affected?" cards; Search (mockup 4); Prep sheet (mockup 5) with print and copy; CVE, news, topic, control, framework, glossary, resources, contribute and journey routes; glossary popovers | 10 min | "PCI 6.3" finds the control first; "copy fail" opens the CVE card; the prep sheet prints with the masthead hidden and every section listed in section 9 |
| 7 · Offline and checks | Service worker, `build:offline` zip, page check of every route, data-size budget, accessibility check | 5 min | `npm run build && npx serve site/dist` works offline after first load; the zip opens from disk |
| 8 · Contribution and skill | Issue forms, `assign.yml`, `import.yml`, `digest.yml` (inactive until a webhook secret is set), `sync:forms`, `new --from-issue`, `rename`, `find`, `coverage`, `import:*`, PR template, CODEOWNERS, CONTRIBUTING.md, `SKILL.md` and `AGENTS.md` from section 10a | 5 min | `npm run new` writes a valid file; `coverage` prints a gap list |
| 9 · Publish | `validate.yml` and `pages.yml`; enable GitHub Pages | 2 min | The site on Pages matches the local build |

About an hour of agent time in total. The project lead's review of steps 1 and 4 matters most: the schemas and the joins are what gets frozen.

**Rules for the agent during the build:**

- Follow this tab literally; when it is silent, choose the simplest option and list the choice in the step's summary.
- PatternFly 6 components only (section 9); no other UI library; no custom colors.
- Fixture content follows step 2: facts only from `docs/`, placeholders marked, every fixture `status: draft`. Never invent product facts, SKU IDs or CVE statuses.
- Commit after each step with the step name, so any step can be redone.

**After the build: freeze, then grow content.** Once step 9 is done, the engine is version 1.0 and `site/` changes only through an engine release (section 1a). From then on, content arrives as YAML pull requests: fixtures are replaced by reviewed content track by track, using the authoring skill (section 10a). The order: Vulnerability Management first, then the tracks the pilot region needs, then the rest.

### Definition of done for the whole project

- Every screen in the canvas exists, built with PatternFly components only.
- No database, no server code, no runtime calls to external services; the site runs from GitHub Pages, from `npx serve` and from the offline zip.
- **The engine is frozen:** a content-only pull request (a new news item with a CVE, a new question, a retired item) is merged and published with no change to `site/`.
- Every feature claim has a source; every Tech Preview is labelled; every capability has a walkthrough with click paths, and every track has at least one rehearsed demo.
- A new segment, region, regulation, framework, news item or CVE can be added without editing any track or question file.

## 14. Open decisions for the project lead

None of these blocks the build plan in section 13; each has a safe default.

| Decision | Default until decided |
| --- | --- |
| Name of the new repository and where it lives (GitHub organisation, internal Git host) | `security-prep-kit` under the project lead's account, private |
| Hosting and visibility: public GitHub Pages or an internal site (gaps and Tech Preview notes may not belong in public) | Private repository. GitHub Pages for a private repository needs a paid GitHub plan; without one, step 9 publishes `site/dist/` to internal static hosting instead |
| Documentation repositories and branches for `imported/docs/_sources.yaml`, and allowed sources for products without a public docs repository | Official docs URLs typed in `docs:` until the list exists |
| Which earlier labs and mapping files to link or import (from `openshift-security-framework` or elsewhere) | Only the two labs in YAML reference section 9 are linked; demos and crosswalks are built fresh |
| Owners for the twelve tracks, the product folders and the pilot region | Project lead owns everything in `CODEOWNERS` |
| Source of SKU IDs (internal price list access) | `sku_ids` left empty; offerings by name only |
| Hub vocabulary: NIST 800-53 as the pivot, SCF only for ISO and regional regulations | As stated |
| Usage analytics approved by Red Hat IT | None; GitHub traffic statistics |
| Final product name and logo use, with Red Hat brand | "Security Prep Kit" as working name |
| Product facts to confirm: ACS SBOM generation maturity, ACS reporting on Hardened Images, OpenShift Lightspeed with ACS, Lightwell eligibility scope | `maturity: verify` |
