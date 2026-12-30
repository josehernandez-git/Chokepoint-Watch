#!/usr/bin/env python3
"""Update Chokepoint Watch data. Needs only Python 3.9 or newer.

  python tools/update.py --news                 add missing days of news events (automatic download, GDELT)
  python tools/update.py --ships FILE.csv ...   add ship counts from a file you downloaded by hand from PortWatch

Ship counts are never downloaded here. The IMF's terms ask for permission before
bulk automated downloads, so that step stays manual.
"""
import argparse, csv, datetime as dt, io, json, pathlib, sys, time, urllib.error, urllib.request, zipfile
from concurrent.futures import ProcessPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
PLACES = json.loads((ROOT / "tools/places.json").read_text())
DATA, ARTICLES = ROOT / "data/data.json", ROOT / "data/articles.json"
START, NEWS_START = dt.date(2023, 4, 15), dt.date(2023, 7, 1)
URL = "https://storage.googleapis.com/data.gdeltproject.org/events/{:%Y%m%d}.export.CSV.zip"
# GDELT event families: show of force, coerce, assault, fight, mass violence
CONFLICT = {"15", "17", "18", "19", "20"}
COL_TYPE, COL_MENTIONS, COL_LAT, COL_LON, COL_URL = 28, 31, 53, 54, 57


def near(place, lat, lon):
    return abs(lat - place["lat"]) < place["box"] and abs(lon - place["lon"]) < place["box"]


def count_day(lines):
    """Return (all events, {place: conflict events}, {place: {url: mentions}})."""
    total, counts, urls = 0, {p["id"]: 0 for p in PLACES}, {p["id"]: {} for p in PLACES}
    for line in lines:
        c = line.rstrip("\n").split("\t")
        if len(c) <= COL_URL:
            continue
        total += 1
        if c[COL_TYPE] not in CONFLICT:
            continue
        try:
            lat, lon = float(c[COL_LAT]), float(c[COL_LON])
        except ValueError:
            continue
        for p in PLACES:
            if near(p, lat, lon):
                counts[p["id"]] += 1
                u = c[COL_URL].strip()
                if u.startswith("https://") and len(u) < 220:
                    urls[p["id"]][u] = urls[p["id"]].get(u, 0) + int(c[COL_MENTIONS] or 0)
    return total, counts, urls


def fetch_day(day):
    for attempt in range(3):
        try:
            raw = urllib.request.urlopen(URL.format(day), timeout=40).read()
            z = zipfile.ZipFile(io.BytesIO(raw))
            with z.open(z.namelist()[0]) as f:
                return day, count_day(io.TextIOWrapper(f, "utf-8", errors="replace"))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return day, None  # GDELT has no file for that day
        except Exception:
            pass
        time.sleep(2 * (attempt + 1))
    return day, "error"


def load():
    if DATA.exists():
        d = json.loads(DATA.read_text())[0]
    else:
        d = {"start": str(START), "newsTotal": [], "straits": []}
    old = {s["id"]: s for s in d["straits"]}
    d["straits"] = [{**{"ships": [], "news": [], "usual": []}, **old.get(p["id"], {}), **p} for p in PLACES]
    return d


def put(series, i, value):
    series.extend([None] * (i + 1 - len(series)))
    series[i] = value


def save(d):
    n = max([len(d["newsTotal"])] + [len(s[k]) for s in d["straits"] for k in ("ships", "news")])
    for series in [d["newsTotal"]] + [s[k] for s in d["straits"] for k in ("ships", "news")]:
        series.extend([None] * (n - len(series)))
    DATA.parent.mkdir(exist_ok=True)
    DATA.write_text(json.dumps([d], separators=(",", ":")))


def add_news(d, until, workers):
    start = dt.date.fromisoformat(d["start"])
    have = d["newsTotal"]
    days = [NEWS_START + dt.timedelta(k) for k in range((until - NEWS_START).days + 1)]
    todo = [x for x in days if (x - start).days >= len(have) or have[(x - start).days] is None]
    articles = json.loads(ARTICLES.read_text())[0] if ARTICLES.exists() else {}
    done = missing = failed = 0
    with ProcessPoolExecutor(workers) as pool:
        for day, result in pool.map(fetch_day, todo):
            if result == "error":
                failed += 1
                continue
            if result is None:
                missing += 1
                continue
            total, counts, urls = result
            i = (day - start).days
            put(have, i, total)
            week = str(day - dt.timedelta(day.weekday()))
            for s in d["straits"]:
                put(s["news"], i, counts[s["id"]])
                best = dict((u, m) for u, m in articles.setdefault(s["id"], {}).get(week, []))
                for u, m in urls[s["id"]].items():
                    best[u] = best.get(u, 0) + m
                articles[s["id"]][week] = sorted(best.items(), key=lambda x: -x[1])[:4]
            done += 1
    ARTICLES.parent.mkdir(exist_ok=True)
    ARTICLES.write_text(json.dumps([articles], separators=(",", ":")))
    print(f"News: added {done} days, {missing} days have no file at the source, {failed} failed and will be retried next time.")


def add_ships(d, path):
    start = dt.date.fromisoformat(d["start"])
    by_name = {s["source"]: s for s in d["straits"]}
    added, usual = 0, {}
    with open(path, newline="", encoding="utf-8-sig") as f:
        rows = csv.DictReader(f)
        rows.fieldnames = [x.strip().lower() for x in rows.fieldnames or []]
        need = {"date", "portname", "n_total"}
        if not need <= set(rows.fieldnames):
            sys.exit(f"This file needs the columns {', '.join(sorted(need))}.")
        for r in rows:
            s = by_name.get(r["portname"])
            if not s:
                continue
            day = dt.date(*map(int, r["date"][:10].replace("/", "-").split("-")))
            value = int(float(r["n_total"]))
            if value < 0 or day > dt.date.today():
                sys.exit(f"Row for {day} looks wrong, so nothing was changed.")
            if 2019 <= day.year <= 2022:
                usual.setdefault(s["id"], {}).setdefault(day.month, []).append(value)
            if day >= start:
                put(s["ships"], (day - start).days, value)
                added += 1
    for s in d["straits"]:
        u = usual.get(s["id"], {})
        if len(u) == 12 and min(map(len, u.values())) > 100:
            s["usual"] = [round(sum(u[m]) / len(u[m]), 1) for m in range(1, 13)]
    if not added:
        sys.exit("No rows for the nine places were found, so nothing was changed.")
    print(f"Ships: read {added} daily counts for {len(by_name)} places.")


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--news", action="store_true")
    a.add_argument("--ships", metavar="FILE.csv", nargs="+", default=[])
    a.add_argument("--until", type=dt.date.fromisoformat, default=dt.date.today() - dt.timedelta(1))
    a.add_argument("--workers", type=int, default=4)
    o = a.parse_args()
    if not (o.news or o.ships):
        a.error("choose --news, --ships FILE.csv, or both")
    d = load()
    for path in o.ships:
        add_ships(d, path)
    if o.news:
        add_news(d, o.until, o.workers)
    save(d)
