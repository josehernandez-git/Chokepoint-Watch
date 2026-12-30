# Chokepoint Watch

An interactive map that replays how nine shipping chokepoints reacted to crises. It compares daily ship counts with conflict news and flags places where both change at once.

It uses public data only, shows daily totals only, and was built with AI assistance.

## The question

Can two weak, public signals together give a better warning than either one alone?

## What it found (September 15, 2023 to December 27, 2026)

| Signal | Alerts |
|---|---|
| Ship counts alone | 39 |
| News alone | 39 |
| Both within 14 days | 11 |

Of the 11 matches, 5 were real shipping crises, 2 caught a real slowdown for the wrong reason, and 4 were coincidences. All 5 real ones were at the Red Sea entrance and the Strait of Hormuz. Matches near Istanbul and Gibraltar came from city news and bad weather.

## How it works

1. **Ship alert.** The seven-day average falls more than 20% below the median of a 60-day period that ended 14 days earlier.
2. **News alert.** Conflict events near the place, as a share of all world news events, rise above three times the median of a 60-day period that ended 7 days earlier.
3. **Match.** Both have fired within the past 14 days.

Medians are used because one strange day barely moves them. The gap before the 60-day period keeps a new crisis from hiding itself in the baseline. A day needs at least 6 of 7 recent days and 45 of 60 baseline days, or it gives no answer. Alerts less than 31 days apart count as one.

## Choices worth knowing

- The thresholds were picked by judgment, not fitted. They were set before testing on news data from late July to December 2026, and before Gibraltar, the Bosporus and the Cape of Good Hope were added.
- The news area around Suez was narrowed after the first test, because the larger one took in Gaza.
- The news area is a box: 3.5 degrees each way for most places and 1.5 for Suez, Gibraltar and the Bosporus. News tagged only to a small country can land inside a box.
- The replay uses each day's data as if it arrived that day. PortWatch publishes about once a week, so live ship alerts would come later.
- Ships are counted only when their tracking signal is on.
- GDELT has no daily files for June 14 to July 1, 2025.

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css`, `app.js` | The page |
| `rules.js` | The warning rules, used by the page and the tests |
| `data/data.json` | Daily ship and news counts |
| `data/articles.json` | Most-mentioned articles for each place and week |
| `data/land.json` | Map outline |
| `tools/places.json` | The nine places and their news areas |
| `tools/update.py` | Adds new data |
| `.github/workflows/update.yml` | Daily update and publishing on GitHub |
| `tests/` | Tests for the rules and the update tool |

## Run it on your computer

You need Python 3.9 or newer. From this folder:

    python -m http.server 8000

Then open http://localhost:8000. Opening `index.html` directly won't work, because browsers block the data files.

## Automatic updates

`.github/workflows/update.yml` runs on GitHub every day. It adds new days of news and publishes the site. Ship counts are added when the owner uploads a `ship-counts.csv` file. `HOSTING.md` has the steps.

## Update the data by hand

    python tools/update.py --news
    python tools/update.py --ships Daily_Chokepoints_Data.csv

The first command downloads missing days of news. For the second, download the daily chokepoint CSV by hand from https://portwatch.imf.org. This project doesn't automate that download, because the IMF asks for permission before bulk automated downloads.

New alerts show as "Not reviewed" until you add a judgment to the `REVIEW` list in `app.js`.

## Tests

    node --test
    python -m unittest discover tests

The first needs Node 20 or newer.

## Data and terms

- **Ship counts:** Source: International Monetary Fund, PortWatch, Daily Chokepoints Data, https://portwatch.imf.org. This is an extract, and the averages, comparisons and alerts were added here. The data is free from the IMF. Commercial use needs the IMF's permission: https://www.imf.org/en/about/copyright-and-terms
- **News events and article links:** GDELT Project, https://www.gdeltproject.org
- **Map outline:** Natural Earth, through the world-atlas package

This is a personal project. It isn't connected with the IMF or any government agency.
