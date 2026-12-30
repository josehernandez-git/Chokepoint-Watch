// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = require('../rules.js');
const flat = (n, v) => new Array(n).fill(v);
const place = (ships, news) => R.prepare({ ships, news }, flat(ships.length, 10000));

test('steady traffic and news stay quiet', () => {
  const s = R.states(place(flat(200, 50), flat(200, 4)));
  assert.ok(s.every(x => x === 0));
});
test('a drop in ships alone is only a ship alert', () => {
  const s = R.states(place([...flat(150, 50), ...flat(20, 20)], flat(170, 4)));
  assert.equal(s[169], 1);
});
test('a jump in news alone is only a news alert', () => {
  const s = R.states(place(flat(170, 50), [...flat(150, 4), ...flat(20, 40)]));
  assert.equal(s[160], 2);
});
test('both within the window agree, and the match expires', () => {
  const p = place([...flat(150, 50), ...flat(10, 20), ...flat(60, 50)], [...flat(150, 4), ...flat(10, 40), ...flat(60, 4)]);
  const s = R.states(p);
  assert.equal(s[158], 3);
  assert.equal(s[200], 0);
});
test('an alert never uses later days', () => {
  const ships = [...flat(150, 50), ...flat(20, 20)], news = [...flat(150, 4), ...flat(20, 40)];
  const all = R.states(place(ships, news));
  for (const n of [140, 153, 160]) assert.deepEqual(R.states(place(ships.slice(0, n), news.slice(0, n))), all.slice(0, n));
});
test('too many missing days give no answer', () => {
  const p = place([...flat(100, 50), ...flat(7, null)], flat(107, 4));
  assert.equal(p.shipRatio[106], null);
});
test('days join into one alert until a gap of more than 30 days', () => {
  const hit = flat(100, false); hit[10] = hit[40] = hit[71] = true;
  assert.deepEqual(R.alerts(hit, 0), [[10, 40], [71, 71]]);
});
test('real data still gives the two known crises', () => {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/data.json')))[0], t0 = Date.parse(d.start);
  const at = s => Math.round((Date.parse(s) - t0) / R.DAY);
  const st = (id, day) => R.states(R.prepare(d.straits.find(s => s.id === id), d.newsTotal))[at(day)];
  assert.equal(st('bab', '2023-12-24'), 3);
  assert.equal(st('hor', '2026-03-06'), 3);
  assert.equal(st('mal', '2023-12-24'), 0);
});
