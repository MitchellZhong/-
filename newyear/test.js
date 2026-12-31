const fs = require('fs');
const L = require('./logic.js');
const ROSTER = new Function(fs.readFileSync(__dirname + '/roster.js', 'utf8') + '; return ROSTER;')()
  .map(([id, name]) => ({ id, name }));
let fails = 0;
const check = (c, msg) => { if (!c) { if (fails < 10) console.log('FAIL', msg); fails++; } };
check(ROSTER.length === 46, 'roster 46');
check(new Set(ROSTER.map(s => s.id)).size === 46, 'unique ids');
for (let t = 0; t < 2000; t++) {
  const r = L.exchange(ROSTER, Math.random);
  for (const g of [r.boys, r.girls]) {
    check(g.leftover.length === 0, 'no leftover');
    const all = g.pairs.flat().sort((a, b) => a - b);
    check(new Set(all).size === all.length, 'no one twice');
    g.pairs.forEach(([a, b]) => check(a < b, 'partner larger'));
  }
  const boyIds = r.boys.pairs.flat().sort((a, b) => a - b);
  const girlIds = r.girls.pairs.flat().sort((a, b) => a - b);
  check(boyIds.length === 32 && boyIds.every(x => x <= 32), 'boys exactly 1-32');
  check(girlIds.length === 14 && girlIds.every(x => x > 32), 'girls exactly 33-46');
  const w = L.drawWinners(ROSTER, 2, Math.random);
  check(w.length === 2 && w[0].id !== w[1].id, 'two distinct winners');
}
const ex = L.pairGroup([1, 2, 3, 4], () => 0);
check(JSON.stringify(ex.pairs) === '[[1,2],[3,4]]', 'deterministic example ' + JSON.stringify(ex.pairs));
console.log(fails ? 'FAILED ' + fails : 'ALL PASS (boys 32, girls 14)');
