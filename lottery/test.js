const L = require('./draw.js');
const names = L.parseNames(`何敦远 林靖睿 王云祺 卓辰烨
蔡煜铭 戴晖洋 胡梓彬 王墨
肖羽凡 叶谨豪 元昊 何昊阳
黄禹希 麦修乾 肖俊龙 林立成`);
console.log('人数', names.length);
let fails = 0;
for (const [N, n] of [[16, 16], [16, 17], [16, 40], [16, 200], [2, 2], [2, 9], [5, 5], [3, 100]]) {
  const cnt = N === 16 ? names.length : N;
  for (let t = 0; t < 300; t++) {
    const seq = L.generate(cnt, n, { noConsecutive: true });
    const v = L.verify(seq, cnt);
    if (!v.allCovered || v.hasConsecutive || v.total !== n) { fails++; console.log('FAIL', N, n, v); break; }
  }
  console.log('ok', N, n);
}
try { L.generate(16, 10); console.log('should throw'); fails++; } catch (e) { console.log('正确拒绝:', e.message); }
try { L.generate(1, 3); console.log('should throw'); fails++; } catch (e) { console.log('正确拒绝:', e.message); }
console.log(fails ? 'FAILED ' + fails : 'ALL PASS');
