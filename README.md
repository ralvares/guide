# Security Prep Kit

A static, read-only web app that helps a Red Hat SA prepare for a security conversation in two clicks, backed by a community-maintained knowledge base of YAML files in this repository.

YAML files under `content/` are validated and compiled to JSON at build time. There is no database, no server, and no runtime call to external services.

## How it works

1. **Today** opens on current security news items mapped to Red Hat answers and "Are we affected?" CVE cards.
2. **Tracks** lets you pick a customer segment and a security track, choose who is in the room, and see tailored answers, features by lifecycle stage, compliance mappings, and rehearsable demos.
3. **Search** runs locally over a prebuilt index so queries like `PCI 6.3`, `SBOM`, or a CVE ID land directly on the right page.
4. **Prep sheet** formats the selected track, segment, and audience view for printing or copying as Markdown.

## Run locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build into site/dist/
npx serve site/dist  # serve the production build locally
```

## Documentation

- [Build specification](docs/build-spec.md)
- [YAML reference](docs/yaml-reference.md)
- [Concepts and tracks](docs/concepts-and-tracks.md)
- [Track mappings](docs/track-mappings.md)
