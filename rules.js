// The warning rules. No page code here, so the same file runs in the browser and in the tests.
(function (root) {
  const DAY = 864e5;
  const DEFAULTS = { drop: 20, news: 3, window: 14 };

  const median = a => {
    const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  // Known values among the n days ending at index end
  const lastDays = (v, end, n) => {
    const out = [];
    for (let k = Math.max(0, end - n + 1); k <= end; k++) if (v[k] != null) out.push(v[k]);
    return out;
  };
  // Seven-day average. Needs at least six known days.
  const weekly = v => v.map((_, k) => {
    const w = lastDays(v, k, 7);
    return w.length >= 6 ? w.reduce((a, b) => a + b) / w.length : null;
  });
  // Seven-day average divided by the median of the 60 days that ended `lag` days earlier.
  // Only earlier days are used, so a replay never sees the future.
  const againstNormal = (v, avg, lag) => v.map((_, k) => {
    if (avg[k] == null || k < lag) return null;
    const w = lastDays(v, k - lag, 60);
    if (w.length < 45) return null;
    const m = median(w);
    return m > 0 ? avg[k] / m : null;
  });

  function prepare(place, newsTotal) {
    const share = place.news.map((v, k) => v == null || !newsTotal[k] ? null : v / newsTotal[k] * 1e4);
    const shipAvg = weekly(place.ships);
    return { shipAvg, shipRatio: againstNormal(place.ships, shipAvg, 14), newsRatio: againstNormal(share, weekly(share), 7) };
  }
  // 0 quiet, 1 ships only, 2 news only, 3 both within the window
  function states(p, opt) {
    const o = { ...DEFAULTS, ...opt }, n = p.shipRatio.length, out = new Array(n);
    let ship = -1e9, news = -1e9;
    for (let k = 0; k < n; k++) {
      if (p.shipRatio[k] != null && p.shipRatio[k] < 1 - o.drop / 100) ship = k;
      if (p.newsRatio[k] != null && p.newsRatio[k] > o.news) news = k;
      out[k] = (k - ship < o.window ? 1 : 0) + (k - news < o.window ? 2 : 0);
    }
    return out;
  }
  // Join days into alerts. A gap of more than 30 days starts a new one.
  function alerts(hit, from) {
    const out = [];
    for (let k = from; k < hit.length; k++) if (hit[k]) {
      const l = out[out.length - 1];
      if (l && k - l[1] <= 30) l[1] = k; else out.push([k, k]);
    }
    return out;
  }
  function score(p, opt, from) {
    const o = { ...DEFAULTS, ...opt };
    return {
      ship: alerts(p.shipRatio.map(v => v != null && v < 1 - o.drop / 100), from),
      news: alerts(p.newsRatio.map(v => v != null && v > o.news), from),
      both: alerts(states(p, o).map(s => s === 3), from)
    };
  }
  const api = { DAY, DEFAULTS, median, weekly, againstNormal, prepare, states, alerts, score };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof self !== 'undefined' ? self : this);
