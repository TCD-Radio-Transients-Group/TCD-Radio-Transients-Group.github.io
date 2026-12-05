# Radio Transients Group website

Static site for GitHub Pages. No build step. Built with Claude

## Recent papers (automatic)

`research/index.html` lists the five most recent papers by E. F. Keane. A GitHub Action
(`.github/workflows/papers.yml`) refreshes them from SciX every Monday and commits the change.

One-time setup: get an API token from https://scixplorer.org (Account > Settings > API Token),
then in the GitHub repo go to Settings > Secrets and variables > Actions and add it as
`ADS_API_TOKEN`. Run it once by hand from the Actions tab ("Update recent papers" > Run workflow).
