---
title: "Static deployment"
description: "The editor and documentation can be hosted as a static website. This guide covers the build output, hosting requirements and checks to make after deployment."
created: 2026-12-16
updated: 2026-12-16
status: published
---

# Static deployment

The editor and documentation can be hosted as a static website. This guide covers the build output, hosting requirements and checks to make after deployment.

## Build locally

```sh
npm ci
npm ci --prefix web
npm run build:web
```

The web postinstall prepares Monaco. The prebuild step creates renderer assets. Next.js emits web/out. Publish that directory at the origin root. Paths such as /renderer/ and /diagrams/ are root-relative.

## Verify the host

- Load /docs and directly reload /docs/sequence. A static host must resolve extensionless paths to exported HTML files.
- Search for crosshatch. Confirm /docs/search.json returns JSON instead of an HTML fallback.
- Open a guide example. Verify the layout worker, fonts and WASM load locally, then export a PNG.
- Open a full-size diagram and a linked architecture .puml source. A missing asset usually indicates that the publish directory is incomplete.

## Vercel settings

The checked-in vercel.json uses the repository root, installs both dependency trees including dev dependencies and publishes web/out. A successful build writes files locally. Deployment is a separate action. No rendering API or runtime secrets are needed.
