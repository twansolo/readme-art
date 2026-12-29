# ART specification v0.1, v0.2, v0.3 and v0.4 (draft)

ART is a declarative, portable profile document format for developer identity.
It is not a replacement for Markdown, and neither GitHub nor GitLab natively renders ART.
A compiler produces standard README.md and SVG assets. This draft is subject to
breaking changes until 1.0.

## Encoding and grammar

A file named README.art contains one UTF-8 YAML 1.2 mapping, up to 32 KiB.
JSON is accepted as a YAML 1.2 subset. YAML duplicate keys, anchors, aliases,
explicit tags and extra documents are rejected. No execution, template interpolation,
remote imports or raw HTML are supported. Unknown fields are errors.
The JSON Schema published alongside this specification describes the structural
rules; the compiler additionally enforces semantic restrictions described here.

Root:

| Field | Required | Meaning |
|---|---|---|
| format | yes | Literal string `readme-art` (distinguishes legacy .art formats) |
| version | yes | Quoted string `"0.1"`, `"0.2"` `"0.3"` or `"0.4"` |
| theme | yes | `paper`, `midnight`, or `terminal` |
| identity | yes | Exactly one GitHub or GitLab handle or GitHub/GitLab repository identifier, plus optional display name and title |
| experience | no | ART 0.4 user profile appearance: preset and layout |
| components | yes | Ordered list of 1–12 components |

Identity: `github` is 1–39 ASCII letters, digits or hyphens, beginning and
ending with a letter or digit; syntax validation does not establish account existence.
ART 0.2 also accepts `gitlab` (GitLab.com username, 2–255 ASCII letters, digits, dots, underscores and hyphens, starting with a letter or digit and not ending in a dot). Use exactly one of `github` or `gitlab`. ART 0.1 remains GitHub-only. Reserved GitLab names and account existence are checked by GitLab, not the compiler.
ART 0.3 also accepts `identity.repository: owner/name` instead of a user handle. Owner follows the GitHub username syntax; name is 1–100 ASCII letters, digits, dots, underscores or hyphens, excluding `.` and `..`. GitHub repository identity targets the repository URL, not the owner profile. GitLab.com project identity uses the mutually exclusive `identity.gitlabRepository: group/subgroup/project` field with ART 0.3. Paths must include at least two segments, up to 400 ASCII characters in total; each segment begins with a letter, digit, or underscore and contains at most 100 letters, digits, underscores, dots or hyphens. It targets GitLab.com, not an arbitrary host. Hosted data is default-branch reachable commits counted by UTC committer date, not account contributions. A supplied offline calendar must represent that same metric.
Optional `name` (80 characters) and `title` (120 characters) are plain text.

Components:

- `{type: identity}`: displays the identity once at most.
- `{type: text, text: "…"}`: plain single-line text (maximum 240 characters).
- `{type: links, links: [{label: "…", url: "https://…"}]}`: 1–6 links.
  Labels are at most 60 characters. URLs are at most 512 characters and must
  be absolute HTTPS URLs without userinfo, whitespace, backslashes or angle brackets.
- `{type: contribution-art, style: summit, palette: paper, year: live}`:
  at most one. Year is the literal string `live` or integer 2007–9999;
  `style` and `palette` are presentation hints. See schema for the complete list.

All text fields are nonblank; ASCII control characters are forbidden. The
reference compiler treats fields as data, escapes XML and Markdown, and never
fetches network resources. Implementations MUST NOT execute content from ART files.

## Rendering contract

The compiler returns an ordered Markdown document and a self-contained SVG
reference profile. Renderers may implement additional visual treatments;
the reference SVG uses a weekly activity chart and the named profile theme
rather than reproducing every style/palette hint. Missing contribution data
is explicitly marked, never synthesized. Calendar data is passed separately
by the caller as `{year, days: [["YYYY-MM-DD", count], ...]}` with unique dates
in the selected year and nonnegative integers up to 1,000,000 per day (366
maximum entries). A fixed-year document must match the calendar year. For a
live document the caller supplies the current calendar; no fetch or clock is
used inside the compiler.

Default Markdown links the contribution component to `./art.svg`; save the
SVG beside README.md. A host may instead supply an HTTPS asset resolver via
`contributionAsset(component, identity)`, returning image URL, optional
click-through HTTPS URL and alt text. It is trusted application code, not
defined by the ART document. The CommitPress application uses this adapter to
render its existing fifteen contribution-art styles. The default reference SVG
is offline and does not depend on CommitPress.

## Compatibility

v0.1 readers reject unsupported versions and unknown components rather than
silently dropping content. New releases document breaking changes. No native
GitHub or GitLab, npm registry, or file association registration is implied. A
conforming reader may support alternative presentation but must preserve
identity, text, link destinations and source ordering.

## ART 0.4 profile experiences

An optional `experience: {preset: terminal, layout: dashboard}` field is valid for ART 0.4 user identities (GitHub or GitLab), with an identity component. Presets are `retro`, `terminal`, `deco`, `cyberpunk` and `minimal`. Layout is `dashboard` or `stacked`. The compiler emits a self-contained themed SVG and ordinary Markdown with accessible text; hosted activity remains a separate image. No scripts, remote imports or CSS are emitted. An offline calendar is optional; absent data is marked rather than invented. Older documents remain valid.

## ART 0.5: Creator themes

ART 0.5 profile experiences preserve the existing preset and layout and optionally include a strict `custom` mapping:

```yaml
experience:
  preset: terminal
  layout: dashboard
  custom:
    background: "#081410"
    panel: "#10251c"
    text: "#d5f8dc"
    accent: "#8bff9f"
    border: "#2e7c60"
    font: mono
    radius: 12
```

All seven custom properties are required when the mapping is present. Colors are exactly #RRGGBB hex values, font is mono, serif or sans, and radius is an integer from 0 to 24. Arbitrary CSS, HTML, remote fonts, images and scripts are not accepted. ART 0.4 does not accept the custom mapping. ART 0.5 visual cards follow the source component order (two columns for dashboard, one for stacked); the resulting SVG is a static image, while the generated Markdown retains all complete text and clickable links. Offline activity uses only supplied calendar data; hosted activity is a separate Markdown image. Older document rendering is unchanged. 

## ART 0.6: Portable widgets

Widgets are ordered components requiring a personal GitHub or GitLab profile with an experience. Existing 0.1 through 0.5 documents compile unchanged.

| Type | Fields | Limits |
|---|---|---|
| banner | heading, subtitle | 36 and 120 characters |
| stack | items (plain labels) | 1–8 labels, 36 characters each |
| badges | items (plain labels) | 1–6 labels, 36 characters each; self-described, not verified achievements |
| projects | items (name, provider, repo, description) | 1–3 items; GitHub owner/repo or GitLab namespace/project; name 36 and description 100 characters |
| timeline | items (date, title, description) | 1–3 entries; YYYY-MM, title 36 and description 100 characters |
| status | items (label, state) | 1–5 entries; active, maintained, planned, paused, archived; self-reported |

No external media or custom code is executed or retrieved. The SVG is static; Markdown includes complete accessible text and links to specified public repository paths. Project visibility and ownership are not verified. Reusable community templates exclude project and link cards and reject URLs or HTML in remaining text. Guestbooks and live status integrations are not part of the portable format.

### Artist Series contribution styles

The updated compiler accepts ten additive style identifiers: `artist-van-gogh`,
`artist-monet`, `artist-mondrian`, `artist-kandinsky`, `artist-klimt`,
`artist-hokusai`, `artist-okeeffe`, `artist-rodin`, `artist-brancusi`, and
`artist-michelangelo`. They are original generative studies, not reproductions.
The chronological sequence of 53 weekly aggregates controls each composition;
intensity is square-root normalized against the maximum week, with exact totals
and per-week counts retained in SVG titles. Empty calendars show zero
contributions; missing calendars are labeled explicitly. Their artwork palettes
are intrinsic to the styles; the profile’s custom theme colors remain editable.
Older compiler builds do not recognize these additive identifiers. Use a compiler
built from the updated source for offline rendering.

### Artist Series: ART DNA v1

An artist composition with a supplied calendar uses deterministic SHA-256 fingerprints.
The calendar is normalized to all 365 or 366 UTC dates of its declared year, in chronological
order, with omitted days treated as zero. Duplicate days, invalid dates and counts are rejected.
The exact UTF-8 bytes for Calendar DNA are the compact JSON representation of
`["art-dna-v1","calendar",year,metric,dailyCounts]`, where metric is either
`"contributions"` or `"default-branch commits"`.
Artwork DNA hashes the compact JSON representation of
`["art-dna-v1","artwork",calendarDNA,artistStyle,"artist-renderer-v2"]`.
Both hashes are lowercase 64-character hexadecimal SHA-256 digests.

The artwork fingerprint refers to the artist composition, not the surrounding profile,
display name, SVG bytes, CSS, platform, identity, or proof of ownership. Artist colors are
intrinsic to the renderer. Weekly totals govern visual scale, active-day frequency governs
selected motifs, and deterministic hash-derived variation governs texture and orientation.
A missing calendar has no fingerprint; an explicit empty calendar has a valid zero-activity
fingerprint. Identical normalized data and metric deliberately yield identical Calendar DNA
even across users or platforms. To reproduce an edition, retain the original calendar,
artist style and renderer version. Future renderer revisions must change the renderer version.
The full digests are embedded in SVG metadata attributes; short IDs are display-only.
No public registry or signature is implied by the fingerprints.

### Custom repository artwork colors

For standard GitHub and GitLab repository designs, set the contribution-art
palette to six RGB hex values in paper, ink, sun, far, middle and near order.
Use a hyphen between values and omit the hash marks. For example, SiteHowl uses
`palette: custom-fef7e7-0a233b-fa6926-e8ab76-b85b39-763e37` with `style: summit`.
The same value works with CLI init --palette and the hosted repository URL.
The offline reference chart uses paper, ink and sun. Artist Series designs
retain their intrinsic colors. Profile themes and ART Everywhere are independent.
Older compilers require a named preset.
