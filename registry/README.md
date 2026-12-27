# ART template registry

This is the official, curated, MIT-licensed ART template registry. The versioned registry is [v1/index.json](v1/index.json). Each entry contains a complete declarative ART v0.1 document, a stable lower-case slug, title, category and description. It contains no executable code, remote imports or credentials.

The registry is independent of the compiler package and does not introduce new ART syntax. The website mirrors this JSON byte-for-byte and validates each document with the reference compiler.

## Use a template

1. Browse https://readme.commit.press/templates or read the JSON catalog.
2. Download a personalized README.art, or copy a template document locally and set identity.github to your GitHub handle. JSON is valid ART v0.1.
3. Run `npx readme-art@0.2.0 validate README.art` then `npx readme-art@0.2.0 build README.art --hosted`.
4. Review and publish README.md and art.svg in your profile repository. GitHub displays Markdown, not ART natively.

The two official GitHub starter repositories include a pinned compiler Action. No GitHub token or repository access is requested by the template browser.

## Contribute

Open a pull request to propose a template. Add a unique slug, useful title and description, and a valid public ART document with the example identity `octocat`. Do not include private information, scripts or tracking links. Registry changes are reviewed by the maintainers; automated tests validate all entries.
