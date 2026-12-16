---
name: release-and-docs-harvester
description: Discover the latest official Red Hat OpenShift, RHACS, ACM, Service Mesh, and security operator documentation branches directly from Git, harvest per-version security topics and release notes into imported/docs/, extract deprecations/GA/Tech Preview changes, refresh MITRE ATT&CK and Red Hat CSAF VEX feeds, and propose schema-exact YAML updates.
---

# Release and documentation harvester

Never rely on stale web searches or memorized product versions. Always check the live official documentation Git branches, release notes, and Red Hat CSAF VEX feeds directly.

## Step 1: Discover the latest official branches
Run:
```bash
npm run import:docs -- --discover
```
Inspect `newest_detected` vs `configured` for every product (`ocp`, `rhacs`, `acm`, `service-mesh`, and any additional repositories in `imported/docs/_sources.yaml`).
When a newer version branch exists (for example OpenShift `5.0`, RHACS `5.0`, ACM `5.0`), add a new version entry in `imported/docs/_sources.yaml` (keeping the previous supported version alongside it so per-version comparisons and deprecations remain traceable).

## Step 2: Harvest per-version security docs and release notes
Run:
```bash
npm run import:docs
```
This sparse-checks out only the security, authentication, network security, network observability, sandboxed containers, backup/restore, governance, and release notes directories, and writes checksummed YAML catalogs:
- `imported/docs/<product>/<version>.yaml` — security documentation topics with official `docs.redhat.com` URLs and `tech_preview` flags.
- `imported/docs/<product>/<version>-whats-new.yaml` — release notes capturing new features, GA promotions, Technology Previews, deprecations, and removals.

## Step 3: Refresh threat, compliance, and VEX snapshots
Run as needed:
```bash
npm run import:mitre
npm run import:crosswalks
npm run import:vex -- <CVE-ID>
```
Never hand-edit files under `imported/` (except `_sources.yaml`); CI enforces SHA-256 checksums.

## Step 4: Diff release notes against `content/portfolio/` features
Compare the newest `imported/docs/<product>/<version>-whats-new.yaml` against `content/portfolio/<product>/features/*.yaml`:
1. **Promotions to GA**: update `maturity: ga`, `since: "<version>"`, and `versions.ga_in: "<version>"`.
2. **Technology Previews**: set `maturity: tech-preview`, `since: "<version>"`, and explain limits in `support:`.
3. **Deprecations and removals**: record `versions.deprecated_in: "<version>"` or `versions.removed_in: "<version>"` (always quoted strings).
4. **Moved or removed docs topics**: update `docs_ref:` to the exact topic ID in `imported/docs/<product>/<version>.yaml`.
5. **Plain-English SA language**: keep summaries clear for non-security SAs and sales reps, using simple analogies and avoiding unnecessary jargon while keeping technical mappings and official sources exact.

## Step 5: Validate, build, and report
1. Run `npm run validate` — fix any broken `docs_ref` or schema issues.
2. Run `npm run test` — confirm golden tests, built JSON schemas, swap test, and code scan pass.
3. Run `npm run report` and summarize version promotions, deprecations, and any items marked `maturity: verify` under "Needs a human" in the pull request description.
