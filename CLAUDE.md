# Security Prep Kit — instructions for Claude Code

You are building the Security Prep Kit, in this new, standalone repository: a static PatternFly 6 web app that reads YAML content, compiled to JSON at build time. No database, no server, no runtime calls to external services.

## Sources of truth (read before doing anything)

1. `docs/build-spec.md` — what to build and how. Section 13 is the build plan you follow.
2. `docs/yaml-reference.md` — the only authority on folders, IDs, links and every field of every content type.
3. `docs/concepts-and-tracks.md` and `docs/track-mappings.md` — background and seed content (use only for fixtures and examples).

If two documents disagree: `yaml-reference.md` wins on file formats (folders, IDs, fields), `build-spec.md` wins on everything else (both say so). Never invent a type, folder, field or product fact. When the spec is silent, choose the simplest option and list it in your step summary.

## How we work

- Follow section 13 of `docs/build-spec.md`, **one step per prompt**. Do only the step you are asked for.
- At the end of each step: run what the step's "Done when" says, show the result, list any choice you made, commit with the message `step <n>: <name>`, then **stop and wait** for "next".
- **No content in code.** Every demo, question, answer, track, segment, audience, product, news item, CVE and label comes from YAML under `content/`, through the built JSON. The only text allowed in `site/src/` is interface chrome in `site/src/strings.ts`. Examples in the spec become fixture YAML files, never strings in components. The swap test and code scan (build spec, section 1a) must pass from step 5 on.
- PatternFly 6 only (`@patternfly/react-core`, `@patternfly/react-table`, `@patternfly/react-icons`). No other UI library, no custom colors.
- Fixture content: follow step 2 of section 13 exactly. Facts only from `docs/`; any required value the docs do not give uses the placeholder step 2 names, and that file carries `x-fixture: true`. Every fixture is `status: draft`. Never invent SKU IDs, versions, maturity or CVE statuses.
- Everything is reviewed locally (`npm run dev`, then `npm run build && npx serve site/dist`). GitHub Pages is step 9 only (for a private repository without a paid GitHub plan, step 9 publishes `site/dist/` to internal static hosting instead).

## Commands (once step 0 exists)

- `npm run dev` — local app with live reload on YAML changes
- `npm run validate` — content checks
- `npm run test` — golden tests, schema check on built JSON, swap test and code scan
- `npm run build && npx serve site/dist` — production build, checked locally
