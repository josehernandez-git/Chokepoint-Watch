{
const $ = i => document.getElementById(i), R = Rules, DAY = R.DAY;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const STATE = ['Quiet', 'Ship counts only', 'News only', 'Both agree'];
// Label position for each pin: x and y offset, text anchor
const LABEL = { sue: [-1, .5, 'end'], hor: [1, -.7, 'start'], bab: [1, 1.6, 'start'], pan: [1, .35, 'start'], mal: [-1, 1.3, 'end'], tai: [1, .4, 'start'], cap: [-1, .6, 'end'], gib: [-1, .5, 'end'], bos: [1, -.2, 'start'] };
// News areas that take in a large city or a busy coast, where matches have been less reliable
const CITY = ['bos', 'gib', 'pan', 'tai'];
// Hand review of the alerts found at the original settings. 1 real, 2 right slowdown but wrong reason, 3 coincidence
const REVIEW = [
  ['pan', '2023-11-12', '2023-11-28', 2, 'Drought cut the number of crossings. The news jump was about protesters shot at a road blockade.', 'https://www.freightwaves.com/news/panama-canal-transits-plunge-as-larger-ships-are-turned-away'],
  ['bab', '2023-12-21', '2024-02-03', 1, 'Maersk and Hapag-Lloyd paused Red Sea trips on December 15 after attacks on ships.', 'https://www.aljazeera.com/news/2023/12/15/yemen-rebels-hit-cargo-ship-in-latest-red-sea-attack'],
  ['gib', '2024-02-26', '2024-03-01', 3, 'The news was mostly about drug seizures, from very few reports. I found no shipping crisis.', ''],
  ['bos', '2025-03-02', '2025-04-18', 3, 'The news was about protests after the arrest of Istanbul’s mayor, not about shipping.', ''],
  ['bos', '2025-12-30', '2026-01-17', 3, 'The news was about police raids on Islamic State suspects in Turkey, not about shipping.', ''],
  ['gib', '2026-01-26', '2026-02-11', 3, 'Winter storms disrupted ports around the strait. The news was about unrelated crime.', 'https://www.elestrechodigital.com/en/imprimir/the-port-of-algeciras-reduces-its-traffic-by-14-until-february-due-to-the-impact-of-the-storms'],
  ['hor', '2026-03-04', '2026-04-06', 1, 'Strikes on Iran began on February 28, and Iran declared the strait closed on March 4.', 'https://en.wikipedia.org/wiki/2026_Strait_of_Hormuz_crisis'],
  ['hor', '2026-07-22', '2026-08-02', 1, 'A short truce broke down and the strait was declared closed again on July 12.', 'https://en.wikipedia.org/wiki/2026_Strait_of_Hormuz_crisis'],
  ['bab', '2026-07-26', '2026-09-15', 1, 'Traffic slowed after Houthi attacks on Saudi oil sites and a threatened blockade.', 'https://gcaptain.com/red-sea-shipping-slows-after-houthi-attack-on-saudi-arabia/'],
  ['hor', '2026-09-03', '2026-09-21', 1, 'Same crisis. Iran declared a prohibited zone on September 5, and more ships were attacked.', 'https://straitinsider.com/strait-of-hormuz/timeline/'],
  ['bos', '2026-09-20', '2026-10-03', 2, 'Attacks on ships in the Black Sea were the likelier cause. The news jump was about a courthouse protest in Istanbul.', 'https://gcaptain.com/ships-turn-to-makeshift-armor-as-black-sea-attacks-surge/']
];
const VERDICT = ['Not reviewed', 'Real', 'Right slowdown, wrong reason', 'Coincidence'];
const PRESETS = [['Red Sea, December 2023', 'bab', '2023-12-24'], ['Detour around Africa, March 2024', 'cap', '2024-03-15'], ['Hormuz, March 2026', 'hor', '2026-03-06'], ['Red Sea, July 2026', 'bab', '2026-07-30'], ['A coincidence, Istanbul 2025', 'bos', '2025-04-02'], ['Latest day with ship counts', '', ''], ['Latest news', '', 'news']];

let shipBase = 0, D, t0, N, FIRST, i = 0, sel = 'bab', timer = null, ART = null, opt = { ...R.DEFAULTS };
const date = k => new Date(t0 + k * DAY), iso = k => date(k).toISOString().slice(0, 10), idx = s => Math.round((Date.parse(s + 'T00:00:00Z') - t0) / DAY);
const fmt = (k, o = { month: 'short', day: 'numeric', year: 'numeric' }) => date(k).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
const usual = (s, k) => s.usual[date(k).getUTCMonth()], place = id => D.straits.find(s => s.id === id);
const level = (s, k) => s.p.shipAvg[k] == null ? null : s.p.shipAvg[k] / usual(s, k);

function prepare() { for (const s of D.straits) { for (const v of [s.ships, s.news]) while (v.length < N) v.push(null); s.p = R.prepare(s, D.newsTotal) } rescore() }
function rescore() {
  // Score only days with ship counts, so newer news doesn't inflate the totals
  const end = lastShipDay() + 1;
  for (const s of D.straits) { s.st = R.states(s.p, opt); s.sc = R.score({ shipRatio: s.p.shipRatio.slice(0, end), newsRatio: s.p.newsRatio.slice(0, end) }, opt, FIRST) }
}
const lastNewsDay = () => { let k = N - 1; while (k > FIRST && D.newsTotal[k] == null) k--; return k };
function fresh() { $('fresh').textContent = `Ship counts through ${fmt(lastShipDay())}. News through ${fmt(lastNewsDay())}.` }
function lastShipDay() { let k = N - 1; while (k > FIRST && D.straits.every(s => s.ships[k] == null)) k--; return k }

function pins() {
  const w = $('map').clientWidth || 1000, k = 2460 / w, r = (w > 700 ? 9 : 6) * k, f = (w > 700 ? 15 : 12) * k;
  $('pins').innerHTML = D.straits.map(s => {
    const x = (s.lon + 100) * 10, y = (52 - s.lat) * 10, o = LABEL[s.id] || [1, .4, 'start'];
    return `<g data-id="${esc(s.id)}" class="${s.id === sel ? 'on' : ''}" tabindex="0" role="button" aria-label="${esc(s.name)}: ${STATE[s.st[i]]}">${s.st[i] === 3 ? `<circle cx="${x}" cy="${y}" r="${r * 2}" style="fill:none;stroke:var(--hot)"/>` : ''}<circle class="s${s.st[i]}" cx="${x}" cy="${y}" r="${r}"/><text x="${x + o[0] * r * 1.9}" y="${y + o[1] * r * 1.6}" text-anchor="${o[2]}" font-size="${f}">${esc(s.short)}</text></g>`;
  }).join('');
}
function chart(el, v, ref, cap) {
  const w = el.clientWidth || 600, h = 150, a = Math.max(FIRST, i - 180), b = Math.min(N - 1, a + 240), n = b - a || 1, X = k => 40 + (k - a) / n * (w - 48);
  let mx = .1; for (let k = a; k <= b; k++) mx = Math.max(mx, v[k] || 0, ref(k) || 0);
  if (cap) mx = Math.min(mx, cap); mx *= 1.08;
  const Y = q => h - 22 - Math.min(q, mx) / mx * (h - 32);
  const line = g => { let d = '', on = 0; for (let k = a; k <= b; k++) { const q = g(k); if (q == null) { on = 0; continue } d += (on ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(q).toFixed(1); on = 1 } return d };
  let ticks = ''; for (let k = a, p = -99; k <= b; k++) if (date(k).getUTCDate() === 1 && X(k) - p > 62 && X(k) < w - 40) { p = X(k); ticks += `<text x="${p}" y="${h - 5}" font-size="13" fill="var(--soft)">${fmt(k, { month: 'short', year: '2-digit' }).replace(' ', ' ’')}</text>` }
  const top = mx / 1.08, lab = top >= 10 ? Math.round(top) : top.toFixed(1);
  el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  el.innerHTML = `<path d="M40 ${Y(0)}H${w - 8}" stroke="var(--line)"/><text x="34" y="${Y(0)}" text-anchor="end" font-size="13" fill="var(--soft)">0</text><text x="34" y="${Y(top) + 8}" text-anchor="end" font-size="13" fill="var(--soft)">${lab}</text>${ticks}<path d="${line(ref)}" fill="none" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="5 4"/><path d="${line(k => k <= i ? v[k] : null)}" fill="none" stroke="${cap ? 'var(--news)' : 'var(--ship)'}" stroke-width="2.5"/><path d="M${X(i)} 4V${h - 22}" stroke="var(--ink)" stroke-width="1.5"/>`;
}
function explain(s) {
  const st = s.st[i], l = level(s, i);
  if (l == null) return 'Ship counts for this day have not been added yet, so only the news can be judged. ' + (st > 1 ? 'Conflict news has jumped recently.' : 'Conflict news shows no sudden jump.');
  const main = ['Neither source shows a sudden change recently.', 'Ship counts dropped suddenly, but conflict news did not rise. Check for weather, holidays or gaps in the data before treating it as a crisis.', 'Conflict news jumped, but ship counts have not dropped suddenly. Treat it as an early sign to watch.', `Conflict news jumped and ship counts dropped within ${opt.window} days of each other. This is the strongest warning, though the two may still have different causes.`][st];
  return main + (l == null ? '' : st !== 3 && l < .6 ? ' Traffic is still far below its usual level from earlier trouble.' : l > 1.4 ? ' Traffic is well above its usual level, which can mean that ships are avoiding another route.' : '');
}
function articles() {
  const s = place(sel), d = date(i), week = new Date(d - ((d.getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
  if (!ART) { $('art').innerHTML = '<li>Loading articles.</li>'; return }
  const out = [];
  for (const [u] of (ART[sel] || {})[week] || []) try {
    const x = new URL(u); if (x.protocol !== 'https:') continue;
    const words = decodeURIComponent(x.pathname).split('/').map(p => p.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').trim()).sort((a, b) => b.split(' ').length - a.split(' ').length)[0] || '';
    const t = /[a-z]{3,} [a-z]{2,}/i.test(words) ? words[0].toUpperCase() + words.slice(1, 110) : 'Article without a readable title';
    out.push(`<li><a href="${esc(x.href)}" rel="noopener nofollow">${esc(t)}</a><br><span>${esc(x.hostname.replace(/^www\./, ''))}</span></li>`);
  } catch { }
  $('art').innerHTML = out.join('') || '<li>No articles recorded for this week.</li>';
}
function strip() {
  const w = Math.max(200, ($('strip').clientWidth || 900) - 94), weeks = Math.ceil((N - FIRST) / 7), bw = w / weeks;
  let yr = ''; for (let k = FIRST; k < N; k++) if (date(k).getUTCDate() === 1 && [0, 6].includes(date(k).getUTCMonth())) { const x = (k - FIRST) / (N - FIRST) * w; if (x < w - 50) yr += `<text x="${x}" y="13" font-size="13" fill="var(--soft)">${fmt(k, { month: 'short', year: '2-digit' }).replace(' ', ' ’')}</text>` }
  $('strip').innerHTML = D.straits.map(s => `<div class="srow"><span>${esc(s.short)}</span><svg data-id="${esc(s.id)}" viewBox="0 0 ${w} 28" preserveAspectRatio="none">${Array.from({ length: weeks }, (_, j) => { let m = 0; for (let k = FIRST + j * 7; k < Math.min(N, FIRST + j * 7 + 7); k++) m = Math.max(m, s.st[k]); return m ? `<rect class="s${m}" x="${(j * bw).toFixed(2)}" width="${(bw + .4).toFixed(2)}" height="28"/>` : '' }).join('')}<path class="cur" d="" stroke="var(--ink)" stroke-width="2"/></svg></div>`).join('') + `<div class="srow yr"><span></span><svg viewBox="0 0 ${w} 18">${yr}</svg></div>`;
  cursor();
}
function cursor() { for (const v of document.querySelectorAll('#strip [data-id]')) { const w = v.viewBox.baseVal.width, x = (i - FIRST) / (N - FIRST) * w; v.querySelector('.cur').setAttribute('d', `M${x} 0V28`) } }

const reviewOf = (id, a, b) => REVIEW.find(r => r[0] === id && a <= idx(r[2]) && b >= idx(r[1]));
function matches() { return D.straits.flatMap(s => s.sc.both.map(([a, b]) => ({ s, a, b, r: reviewOf(s.id, a, b) }))).sort((x, y) => x.a - y.a) }
function scoreboard() {
  const m = matches(), n = k => D.straits.reduce((t, s) => t + s.sc[k].length, 0), c = v => m.filter(x => (x.r ? x.r[3] : 0) === v).length;
  $('hd').textContent = `${n('ship') + n('news')} single alerts, ${m.length} matches, ${c(1)} real`;
  $('sum').textContent = `From ${fmt(FIRST)} to ${fmt(lastShipDay())}, ship counts raised ${n('ship')} alerts and news raised ${n('news')}. They agreed ${m.length} times. ${c(1)} of those were real shipping crises, ${c(2)} caught a real slowdown for the wrong reason, ${c(3)} were coincidences${c(0) ? ` and ${c(0)} are not reviewed` : ''}. Move the settings to see the trade-off.`;
  $('odrop').textContent = opt.drop + '%'; $('onews').textContent = opt.news + '×'; $('owin').textContent = opt.window;
  $('al').innerHTML = m.map((x, j) => { const v = x.r ? x.r[3] : 0; return `<div class="al"><button data-j="${j}">${fmt(x.a)}</button><b>${esc(x.s.name)}</b><span><b class="v${v}">${VERDICT[v]}.</b> ${x.r ? esc(x.r[4]) : (opt.drop === R.DEFAULTS.drop && opt.news === R.DEFAULTS.news && opt.window === R.DEFAULTS.window ? 'New since the last hand review.' : 'This match appears only at the current settings.')}${x.r && x.r[5] ? ` <a href="${esc(x.r[5])}">Report</a>` : ''}</span></div>` }).join('') || '<p>No matches at these settings.</p>';
}
function brief() {
  const list = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' and ' + v[v.length - 1];
  const g = [0, 1, 2, 3].map(v => D.straits.filter(s => s.st[i] === v)), num = v => v == null ? 'unknown' : v.toFixed(v < 10 ? 1 : 0), L = [];
  L.push(`Shipping chokepoint brief, ${fmt(i, { month: 'long', day: 'numeric', year: 'numeric' })}`, '');
  if (D.straits.every(s => s.p.shipAvg[i] == null)) L.push('Note: ship counts for this day have not been added yet. This brief rests on news alone.', '');
  L.push('Bottom line', g[3].length ? `Ship traffic and conflict news both point to disruption in ${g[3].length > 1 ? 'these places' : 'one place'}: ${list(g[3].map(s => s.name))}.` : g[1].length + g[2].length ? 'No place has matching signals. Some have one signal and need watching.' : 'No sudden change at any of the nine places.', '');
  for (const s of [...g[3], ...g[2], ...g[1]]) {
    const l = level(s, i), n = s.p.newsRatio[i];
    L.push(s.name, `Evidence: ${num(s.p.shipAvg[i])} ships a day, ${l == null ? 'level unknown' : Math.round(l * 100) + '% of usual for the month'}. Conflict news is ${n == null ? 'not available' : n.toFixed(1) + ' times its recent normal'}.`);
    L.push(s.st[i] === 3 ? (CITY.includes(s.id) ? 'Confidence: low. The signals match, but news here often concerns the nearby city or coast.' : 'Confidence: moderate. Two independent sources agree, but both can be wrong or unrelated.') : 'Confidence: low. Only one source shows a change.');
    L.push(s.st[i] === 2 ? 'Other explanations: an event on land, or one story repeated by many outlets.' : 'Other explanations: weather, holidays, ships switching off tracking signals, or missing data.', '');
  }
  const low = g[0].filter(s => level(s, i) != null && level(s, i) < .6), high = D.straits.filter(s => level(s, i) > 1.4);
  if (low.length) L.push(`Still far below usual, with no new change: ${list(low.map(s => s.name))}.`);
  if (high.length) L.push(`Well above usual, possibly taking diverted ships: ${list(high.map(s => s.name))}.`);
  const calm = g[0].filter(s => !low.includes(s) && !high.includes(s));
  if (calm.length) L.push(`No recent alert: ${list(calm.map(s => s.name))}.`);
  L.push('', 'What would change this view: ship counts returning to normal within a week, or articles showing that the news concerns something else.', 'Sources: IMF PortWatch ship counts and GDELT news events. Public data only. Ship counts are published about a week late.');
  $('brief').textContent = L.join('\n').replace(/\n{3,}/g, '\n\n');
}
function draw(light) {
  if (!D) return;
  $('slider').value = i; $('day').textContent = fmt(i); $('slider').setAttribute('aria-valuetext', fmt(i)); pins(); cursor();
  $('list').innerHTML = D.straits.map(s => { const l = level(s, i); return `<button data-id="${esc(s.id)}" aria-pressed="${s.id === sel}"><span class="dot s${s.st[i]}"></span><span>${esc(s.name)}<br><span class="st">${STATE[s.st[i]]}</span></span><span>${l == null ? '–' : Math.round(l * 100) + '%'}<br><span class="st">of usual</span></span></button>` }).join('');
  const s = place(sel), a = s.p.shipAvg[i], n = s.p.newsRatio[i];
  $('nm').textContent = s.name; $('say').textContent = explain(s);
  $('fig').innerHTML = `<div><b>${a == null ? '–' : a.toFixed(a < 10 ? 1 : 0)}</b><span>ships seen per day</span></div><div><b>${Math.round(usual(s, i))}</b><span>usual for the month</span></div><div><b>${n == null ? 'No data' : n.toFixed(1) + '×'}</b><span>normal conflict news</span></div>`;
  $('lab2').textContent = `Conflict news against its own recent normal. The dashed line is the alert level, ${opt.news} times normal.`;
  chart($('c1'), s.p.shipAvg, k => usual(s, k)); chart($('c2'), s.p.newsRatio, () => opt.news, 12);
  if (!light) { articles(); brief(); $('cmsg').textContent = '' }
}
const stop = () => { if (timer) { clearInterval(timer); timer = null; $('play').textContent = 'Play'; draw() } };
const link = () => { try { history.replaceState(null, '', `#${sel}-${iso(i)}`) } catch { } };
const go = (k, id, quiet) => { stop(); i = Math.max(FIRST, Math.min(N - 1, k)); if (id) sel = id; draw(); if (!quiet) link() };
function fromLink() { const m = /^#([a-z]{3})-(\d{4}-\d\d-\d\d)$/.exec(location.hash); if (!m || !place(m[1]) || isNaN(Date.parse(m[2]))) return false; go(idx(m[2]), m[1], true); return true }

$('slider').addEventListener('input', e => go(+e.target.value, null, true)); $('slider').addEventListener('change', link);
$('play').addEventListener('click', () => { if (!D) return; if (timer) { stop(); link(); return } if (i >= lastShipDay()) i = FIRST; $('play').textContent = 'Pause'; timer = setInterval(() => { i = Math.min(N - 1, i + 1); draw(true); if (i >= lastShipDay()) stop() }, 110) });
const pick = (e, box) => { const g = e.target.closest('[data-id]'); if (!g) return; const had = $(box).contains(document.activeElement); sel = g.dataset.id; draw(); link(); if (had) $(box).querySelector(`[data-id=${sel}]`)?.focus() };
$('pins').addEventListener('click', e => pick(e, 'pins')); $('pins').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e, 'pins') } }); $('list').addEventListener('click', e => pick(e, 'list'));
$('strip').addEventListener('click', e => { const v = e.target.closest('[data-id]'); if (!v) return; const b = v.getBoundingClientRect(); go(FIRST + Math.round((e.clientX - b.left) / b.width * (N - 1 - FIRST)), v.dataset.id) });
$('pre').innerHTML = PRESETS.map((p, k) => `<button data-k="${k}">${esc(p[0])}</button>`).join('');
$('pre').addEventListener('click', e => { const k = e.target.dataset.k; if (k == null || !D) return; const p = PRESETS[k]; go(p[2] === 'news' ? lastNewsDay() : p[2] ? idx(p[2]) : lastShipDay(), p[1]) });
const settings = () => { if (!D) return; opt = { drop: +$('drop').value, news: +$('news').value, window: +$('win').value }; rescore(); strip(); scoreboard(); draw() };
for (const k of ['drop', 'news', 'win']) $(k).addEventListener('input', settings);
$('reset').addEventListener('click', () => { $('drop').value = R.DEFAULTS.drop; $('news').value = R.DEFAULTS.news; $('win').value = R.DEFAULTS.window; settings() });
$('al').addEventListener('click', e => { const j = e.target.dataset.j; if (j == null) return; const m = matches()[j]; go(m.a, m.s.id); $('day').scrollIntoView({ block: 'center' }) });
$('copy').addEventListener('click', () => navigator.clipboard.writeText($('brief').textContent).then(() => $('cmsg').textContent = 'Copied.', () => $('cmsg').textContent = 'Copying was blocked. Select the text instead.'));
$('csv').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f || !D) return;
  try {
    const L = (await f.text()).replace(/^\uFEFF/, '').split(/\r?\n/), cells = l => l.split(',').map(x => x.replace(/"/g, '').trim()), h = cells(L[0].toLowerCase()), a = h.indexOf('date'), b = h.indexOf('portname'), c = h.indexOf('n_total');
    if (a < 0 || b < 0 || c < 0) { $('msg').textContent = 'That file needs the columns date, portname and n_total.'; return }
    const add = []; let top = 0;
    for (const l of L.slice(1)) { const q = cells(l), m = /^(\d{4})[-\/](\d\d?)[-\/](\d\d?)/.exec(q[a] || ''), s = D.straits.find(z => z.source === q[b]), v = parseFloat(q[c]); if (!m || !s || !(v >= 0)) continue; const k = Math.round((Date.UTC(+m[1], m[2] - 1, +m[3]) - t0) / DAY); if (k < 0 || k > N + 1500) continue; add.push([s, k, v]); top = Math.max(top, k) }
    if (!add.length) { $('msg').textContent = 'No rows for these nine places were found.'; return }
    N = Math.max(N, top + 1); for (const s of D.straits) while (s.ships.length < N) s.ships.push(null);
    for (const [s, k, v] of add) s.ships[k] = v;
    prepare(); fresh(); $('slider').max = N - 1; strip(); scoreboard(); go(top); $('msg').textContent = `Loaded ${add.length.toLocaleString()} rows, up to ${fmt(top)}.`; $('save').hidden = false;
  } catch { $('msg').textContent = 'That file could not be read.' }
});
// Owner's shortcut: a small file with only the nine places and recent days, for the GitHub update
$('save').addEventListener('click', () => {
  const rows = ['date,portname,n_total'];
  for (const s of D.straits) for (let k = Math.max(0, shipBase - 30); k < N; k++) if (s.ships[k] != null) rows.push(`${iso(k)},${s.source},${s.ships[k]}`);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n') + '\n'], { type: 'text/csv' })); a.download = 'ship-counts.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
});
const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json() });
Promise.all([get('data/data.json'), get('data/land.json')]).then(([[d], [l]]) => {
  D = d; t0 = Date.parse(d.start + 'T00:00:00Z'); N = d.newsTotal.length; FIRST = idx('2023-09-15');
  $('land').setAttribute('d', l.d); prepare(); fresh(); shipBase = lastShipDay(); $('slider').min = FIRST; $('slider').max = N - 1; i = idx('2023-12-24');
  strip(); scoreboard(); if (!fromLink()) draw(); addEventListener('hashchange', fromLink);
  let w = 0; const ro = new ResizeObserver(() => { const n = $('map').clientWidth; if (n !== w) { w = n; strip(); draw() } }); ro.observe($('map'));
  get('data/articles.json').then(([a]) => { ART = a; articles() }, () => { ART = {}; articles() });
}).catch(() => { $('day').textContent = 'Data did not load'; $('say').textContent = 'The data files did not load. If you opened this page straight from a folder, run it through a web server instead. The readme shows how.' });
}
