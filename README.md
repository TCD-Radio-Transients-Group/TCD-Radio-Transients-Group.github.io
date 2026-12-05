# Radio Transients Group website

Static site for GitHub Pages. No build step.

## Deploy

This folder is already a git repo with `origin` set to the GitHub repo. To publish:

```sh
git add -A
git commit -m "First version of the group site"
git push -u origin main
```

To preview locally, open `index.html` in a browser, or run `python3 -m http.server` here and visit http://localhost:8000.

It goes live at https://tcd-radio-transients-group.github.io (Settings → Pages → deploy from branch `main`, folder `/`).

## Files

- `index.html`: home, served at `/`
- `research/`, `group/`, `observatories/`: one folder per page, served at `/research/` and so on
- `assets/site.css`: page styles; `assets/tokens.css`: colours (Trinity blue `#0569b9`), fonts and spacing; `assets/base.css`: resets
- `assets/pulsar.js`: the rotating pulsar model and pulse trace (no libraries); starts at half speed

## Still to fill

- Current openings: search `index.html` for `class="fill"`.
- Member photos: put a square photo in `assets/people/` and add it inside that person's avatar box in `group/index.html`, e.g.
  `<div class="avatar" ...><img src="../assets/people/letizia-vincetti.jpg" alt="Letizia Vincetti"> <svg ...></div>`
  The placeholder icon hides itself once a photo is there.
- When someone finishes, move them from "Current members" to the "Former postgraduate students" table.

## Recent papers (automatic)

`research/index.html` lists the five most recent papers by E. F. Keane. A GitHub Action
(`.github/workflows/papers.yml`) refreshes them from SciX every Monday and commits the change.

One-time setup: get an API token from https://scixplorer.org (Account > Settings > API Token),
then in the GitHub repo go to Settings > Secrets and variables > Actions and add it as
`ADS_API_TOKEN`. Run it once by hand from the Actions tab ("Update recent papers" > Run workflow).
