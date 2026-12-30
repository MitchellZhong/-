const L = require('./draw.js');
const names = L.parseNames(`付致远 林靖睿 王云祺 卓辰烨
蔡煜铭 戴晔洋 胡梓彬 王墨
肖羽凡 叶谨豪 元昊 何昊阳
黄禹滔 麦修乾 肖肖龙 林立成`);
const N = names.length;
console.log('人数', N);
let fails = 0;
const cases = [[4, 4], [4, 5], [10, 2], [40, 1], [2, 1], [9, 1], [5, 5], [3, 3], [1, 4], [20, 8], [7, 8]];
for (const [n, m] of cases) {
  for (const noConsecutive of [true, false]) {
    for (let t = 0; t < 300; t++) {
      let rounds;
      try { rounds = L.generate(N, n, m, { noConsecutive }); }
      catch (e) { if (n * m < N || (noConsecutive && n >= 2 && 2 * m > N)) break; fails++; console.log('unexpected', n, m, e.message); break; }
      const v = L.verify(rounds, N);
      const bad = !v.allCovered || v.withinDup || rounds.length !== n || rounds.some(r => r.length !== m) || (noConsecutive && v.hasConsecutive);
      if (bad) { fails++; console.log('FAIL', n, m, noConsecutive, v); break; }
    }
  }
  console.log('ok n=%d m=%d', n, m);
}
// 默认值 n=4, m=4 应该每人恰好一次
const d = L.generate(N, 4, 4);
console.log('默认 n=4 m=4 每人次数:', L.verify(d, N).hits.join(','));
for (const [n, m] of [[3, 4], [4, 9], [4, 17]]) {
  try { L.generate(N, n, m); console.log('should throw', n, m); fails++; } catch (e) { console.log('正确拒绝:', e.message); }
}
console.log(fails ? 'FAILED ' + fails : 'ALL PASS');
