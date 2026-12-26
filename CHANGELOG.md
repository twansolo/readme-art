# Changelog

## GitHub Action v1.0.0

- Self-contained Node 24 action for build and validation, with no npm install or token.
- Workspace-relative paths, symlink protection, explicit overwrite and idempotent outputs.
- Optional hosted artwork and offline calendar input; GitHub step summary and output paths.
- Read-only validation and trusted-branch publication examples; ART format remains v0.1.

## 0.2.0

- Installable Node 22+ CLI: init, validate, build, preview, help and version.
- Offline builds and optional hosted Markdown adapter.
- Loopback-only preview; regular-file checks, output preflight and explicit --force.
- Public unscoped package name `readme-art` with zero runtime dependencies.
- ART document format remains v0.1; no breaking schema changes.

## 0.1.0

- Initial ART v0.1 draft, YAML/JSON parser and TypeScript compiler.
