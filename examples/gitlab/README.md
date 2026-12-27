# GitLab profile ART starter

Change the example GitLab handle in README.art. Create a public project in your personal namespace with its slug exactly matching your GitLab username (including case), then add README.art and the generated README.md. GitLab renders Markdown, not ART directly.

Build a GitLab-capable compiler from the reviewed source revision on https://readme.commit.press/docs#gitlab. Run its CLI with `init --gitlab YOUR_HANDLE`, `validate README.art` and `build README.art --hosted`. The hosted SVG queries public current-year activity only. For offline/fixed-year output, supply `--calendar calendar.json` instead; do not use --hosted.

Use the included .gitlab-ci.yml with an ART_COMPILER_REF CI/CD variable set to a reviewed 40-character compiler commit SHA. The pipeline generates artifacts without GitLab credentials or write permissions. Download and review them, then commit README.md and art.svg manually. No branch push or private project access is attempted.
