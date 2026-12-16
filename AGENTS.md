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
