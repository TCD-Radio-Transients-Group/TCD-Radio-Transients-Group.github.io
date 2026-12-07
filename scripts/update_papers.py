"""Write the five most recent papers by E. F. Keane from SciX (ADS API) into research/index.html.

Needs an API token in the ADS_API_TOKEN environment variable
(get one at https://scixplorer.org under Account > Settings > API Token).
"""
import html
import json
import os
import pathlib
import re
import urllib.parse
import urllib.request

PAGE = pathlib.Path(__file__).resolve().parent.parent / "research" / "index.html"
QUERY = 'author:"Keane, E. F." OR author:"Keane, Evan F."'
ROWS = 5

def fetch():
    token = os.environ.get("ADS_API_TOKEN", "").strip()
    if not token:
        raise SystemExit("ADS_API_TOKEN is not set. Add your SciX API token as a repository secret "
                         "(Settings > Secrets and variables > Actions > New repository secret).")
    params = urllib.parse.urlencode({
        "q": QUERY,
        "fq": "database:astronomy",
        "sort": "date desc",
        "rows": ROWS,
        "fl": "title,author,pub,year,bibcode,doi,identifier",
    })
    req = urllib.request.Request(
        f"https://api.adsabs.harvard.edu/v1/search/query?{params}",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)["response"]["docs"]

def authors(names):
    if not names:
        return ""
    last = lambda n: n.split(",")[0].strip()
    if len(names) == 1:
        return last(names[0])
    if len(names) == 2:
        return f"{last(names[0])} and {last(names[1])}"
    return f"{last(names[0])} et al."

def row(d):
    title = (d.get("title") or ["Untitled"])[0]
    url = f"https://scixplorer.org/abs/{d['bibcode']}/abstract"
    e = html.escape
    return (f'              <tr><th scope="row"><a href="{e(url)}">{e(title)}</a></th>'
            f'<td>{e(authors(d.get("author", [])))}</td><td>{e(d.get("pub", ""))}</td>'
            f'<td class="num">{e(d.get("year", ""))}</td></tr>\n')

def main():
    docs = fetch()
    if not docs:
        raise SystemExit("SciX returned no papers; leaving the page unchanged")
    page = PAGE.read_text(encoding="utf-8")
    new = "".join(row(d) for d in docs)
    page, n = re.subn(r"(<!-- papers:start[^>]*-->\n).*?(\s*<!-- papers:end -->)",
                      lambda m: m.group(1) + new.rstrip("\n") + m.group(2), page, flags=re.S)
    if n != 1:
        raise SystemExit("papers markers not found in research/index.html")
    PAGE.write_text(page, encoding="utf-8")
    print(f"wrote {len(docs)} papers")

if __name__ == "__main__":
    main()
