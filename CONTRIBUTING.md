# Contributing to the Security Prep Kit

The Security Prep Kit is a frozen static web app backed by YAML files under `content/`. All knowledge updates arrive as YAML pull requests — never by editing JavaScript or HTML.

For the full authority on folders, IDs, linking rules, and every field of every type, see [docs/yaml-reference.md](docs/yaml-reference.md).

## The five-minute version (Path A)

No Git required:

1. In the app, click **Suggest a question** (on a track page, empty search result, or this page).
2. Fill in the customer's question in their own words, the segment, and the track (never include customer names or confidential deal details).
3. Submit the GitHub issue. The track owner turns it into a YAML pull request with `npm run new -- --from-issue <number>`.

## Content model

```
Layer 10 · Pulse        news, cves (links down to layers 1-9 only)
Layer  9 · Library      topics, glossary terms, resources
Layer  8 · Use cases    tracks, questions
Layer  7 · Proof        demos / walkthroughs, manual-rule resolutions
Layer  6 · Capabilities capabilities (outcomes, hubs, features), gaps
Layer  5 · Compliance   hubs, frameworks + controls, regulations
Layer  4 · Learn        labs (URL links only)
Layer  3 · Portfolio    products, features (stages + maturity live here)
Layer  2 · People       segments, audiences
Layer  1 · Vocabularies stages, maturity, resolution, intents, domains, tags, components, link-types
```

## No-repetition rules

1. **One fact, one file.** Never copy a sentence or product fact into a second file.
2. **Links only point upward** to your own layer or a more stable layer.
3. **Never write reverse links** ("used by" lists are computed at build time).
4. **Questions never list frameworks, products, features, or stages** — link to capabilities instead.
5. **Stages live only on features.**
6. **Segments and audiences are definitions, not containers.** Segment- and audience-specific text lives on the fact it modifies (`segment_notes`, `segments`, `audiences`, `outcomes`).
7. **Never hand-edit `imported/`** (except `_sources.yaml`); CI verifies file checksums.
8. **Executive outcomes live on capabilities** (`outcomes: { risk, metric, effort, money }`).

## Style guide

- **Questions:** write in the customer's own words. Put alternative phrasings in `variants:` for search.
- **Answers:** 1–3 plain sentences grounded in linked capabilities and official docs.
- **Say it like this:** one sentence in an SA's natural speaking voice.
- **No marketing adjectives:** be direct, concrete, and honest about gaps and Tech Preview limits.
- **No confidential data:** never include customer names, deal details, internal pricing, or unannounced roadmap items.
- **Sources:** every feature claim requires `docs_ref` or an official `docs` URL. Never guess SKU IDs or maturity (`maturity: verify`, `status: draft` when unsure).

## Running locally

```bash
npm install
npm run dev          # http://localhost:5173 (auto-rebuilds data on YAML save)
npm run new          # scaffold a new YAML file from templates/
npm run validate     # validate schemas, references, vocabularies, checksums
npm run test         # golden tests, built JSON schemas, swap test, code scan
npm run build        # production build + headless browser & accessibility check
```
