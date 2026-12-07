# Radio Transients Group website

Static site for GitHub Pages. No build step. Built with Claude

## Recent papers (automatic)

The Research page flips through the five newest arXiv papers by the group, showing each
paper's first figure next to its abstract. `.github/workflows/papers.yml` rebuilds it every
Monday (or on demand: Actions > Update recent papers > Run workflow) with
`scripts/update_papers.py`, which needs no API token. Figures are saved to `assets/papers/`.

To include papers led by other members, add them to `AUTHORS` at the top of the script.
