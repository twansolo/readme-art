# README.art for VS Code

Edit developer identity documents with the ART 0.1 through 0.6 reference compiler, right inside VS Code. Open a `README.art` file to get syntax highlighting, compiler diagnostics in Problems, property/value suggestions and YAML snippets. Both YAML and JSON documents are validated; completions are optimized for block YAML and simple JSON editing.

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


### Custom repository palettes

In a blank README.art, expand `art-palette` in VS Code 0.6.0 or later.
Tab through the project and six RGB values. The colors run from **paper, ink, sun**
to **far, middle and near**. Use six hex digits per color without a hash.
Choose contrasting paper and ink so labels stay legible.

```yaml
format: readme-art
version: "0.3"
theme: paper
identity:
  repository: twansolo/sitehowl
components:
  - type: contribution-art
    style: summit
    palette: custom-fef7e7-0a233b-fa6926-e8ab76-b85b39-763e37
    year: live
```

Replace the repository with your own or use `gitlabRepository: group/subgroup/project`.
All 15 standard repository designs accept these colors. Profiles and Artist Series
designs use their own palettes. The offline preview shows a reference chart.
To see the mountains, open the [SiteHowl example](https://readme.commit.press/repository?repo=twansolo%2Fsitehowl&art=summit&palette=custom-fef7e7-0a233b-fa6926-e8ab76-b85b39-763e37) or build hosted Markdown with Node 22 or later.

```sh
npx readme-art@0.7.0 validate README.art
npx readme-art@0.7.0 build README.art --hosted --out hosted-dist
```

Copy the image link from hosted-dist/README.md into your existing README.
The hosted URL exposes the public project name and colors. Never include credentials.

## ART 0.5 Creator themes

Use the `art-creator` snippet for a customizable profile experience, or export a source from [Creator Studio](https://readme.commit.press/creator-studio). Edit the five hex colors, font, radius and component order. Existing ART 0.1–0.4 sources remain supported. Preview and compile without any network access.

## ART 0.6 widgets

Use the `art-widgets` snippet to create a portable profile with banners, stack, personal badges, featured repositories, timeline and project status cards. The editor validates and previews these widgets offline.
