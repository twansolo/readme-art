# README.art for VS Code

Edit developer identity documents with the ART v0.1, v0.2 and v0.3 reference compiler, right inside VS Code. Open a `README.art` file to get syntax highlighting, compiler diagnostics in Problems, property/value suggestions and YAML snippets. Both YAML and JSON documents are validated; completions are optimized for block YAML and simple JSON editing.

## Commands

- **ART: New README.art** asks for a GitHub or GitLab profile or repository and opens an editable example. Save it as README.art.
- **ART: Validate** checks the active document.
- **ART: Open Live Preview** opens the generated offline artwork and Markdown beside the source; edits refresh the preview.
- **ART: Compile Markdown and SVG** exports README.md and art.svg to a directory you choose. Existing differing files are never overwritten. Identical files are left alone. Export requires a trusted workspace.

The preview is offline, uses no scripts or network requests and does not fetch contribution history. The CLI and GitHub Action support hosted artwork and calendar data. No GitHub or GitLab token or account is used by the extension.

Requires VS Code 1.95 or newer (desktop or supported remote extension host; not vscode.dev). 

- [ART documentation](https://readme.commit.press/docs)
- [GitHub Action](https://github.com/marketplace/actions/art-readme-compiler-by-commitpress)
- [Source and issues](https://github.com/twansolo/readme-art)

MIT licensed.

## GitLab

Use the `art-gitlab` snippet or choose GitLab when creating a document. GitLab identity keys, diagnostics, Markdown links and offline artwork are supported. See [GitLab studio](https://readme.commit.press/gitlab).

## Repository artwork

Choose GitHub repository or GitLab repository when creating a document, or use `art-repo` / `art-gitlab-repo`. Repository identities and nested GitLab namespaces are validated by ART 0.3. Preview and export remain offline.

## ART 0.5 Creator themes

Use the `art-creator` snippet for a customizable profile experience, or export a source from [Creator Studio](https://readme.commit.press/creator-studio). Edit the five hex colors, font, radius and component order. Existing ART 0.1–0.4 sources remain supported. Preview and compile without any network access.

## ART 0.6 widgets

Use the `art-widgets` snippet to create a portable profile with banners, stack, personal badges, featured repositories, timeline and project status cards. The editor validates and previews these widgets offline.
