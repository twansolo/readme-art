# Changelog

## 0.7.0

- Accept six custom colors for standard GitHub and GitLab repository artwork in the CLI and hosted Markdown.
- Apply paper, ink and sun to the offline chart. Keep named palettes and Artist Series designs compatible.

## 0.6.0

- Introduce ART 0.6 portable widgets: banner, stack, badges, projects, timeline and status.
- Ordered visual cards with accessible Markdown and strict validation.
- Community template and editor support; prior formats remain compatible.

## 0.5.0

- ART 0.4 profile experiences: retro, terminal, deco, cyberpunk and minimal presets; dashboard and stacked layouts.
- Accessible Markdown plus self-contained SVG, optional live contribution art, backwards-compatible compilation.

### Creator Studio (ART 0.5)

- Strict declarative custom themes with five hex colors, three safe font families and bounded corner radius.
- Ordered visual component cards in dashboard or stacked layouts; native Markdown retains readable content.
- Reviewed community templates may use profile experiences; prior formats remain compatible.

## 0.4.0

- ART 0.3 supports public GitHub and GitLab.com repository identities, repository-specific hosted artwork and offline commit calendars.
- CLI initialization with `--repo owner/name` or `--gitlab-repo group/project`; existing ART 0.1 and 0.2 files remain valid.
- Dogfood repository artwork in the compiler README.

## 0.3.0

- ART 0.2 supports GitLab.com identities and portable GitLab profile Markdown.
- GitLab CLI initialization, authenticated event export and local calendar compilation.
- GitLab CI starter and component source; existing ART 0.1 files remain compatible.
- VS Code v0.2.0 adds GitLab snippets, identity completion and new-profile platform selection.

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
