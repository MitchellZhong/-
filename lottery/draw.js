// 抽签核心逻辑（无依赖，浏览器与 Node 通用）
// 保证：1) 每个人至少被抽中一次；2) 共抽 n 次；3) 可选：同一人不能连续被抽中
(function (root) {
  function parseNames(text) {
    return text
      .split(/[\n,，、;；\s]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .filter((s, i, arr) => arr.indexOf(s) === i); // 去重（同名只保留一个）
  }

  function randInt(max, rng) {
    return Math.floor(rng() * max);
  }

  // 生成 n 次抽签的索引序列
  function generate(count, n, opts) {
    const rng = (opts && opts.rng) || Math.random;
    const noConsecutive = !opts || opts.noConsecutive !== false;
    const N = count;
    if (N < 1) throw new Error('名单为空');
    if (n < N) throw new Error(`抽签次数 (${n}) 不能少于人数 (${N})，否则无法保证每人至少一次`);
    if (noConsecutive && N < 2 && n > 1) throw new Error('只有 1 人时无法保证"不连续抽到同一人"');

    const maxAllowed = noConsecutive ? Math.ceil(n / 2) : n;
    for (let outer = 0; outer < 1000; outer++) {
      // 每人先占一次，剩余 n-N 次随机分配；若某人次数超过可排列上限则重抽
      const c = new Array(N).fill(1);
      for (let k = 0; k < n - N; k++) c[randInt(N, rng)]++;
      if (Math.max(...c) > maxAllowed) continue;

      if (!noConsecutive) {
        const seq = [];
        c.forEach((v, i) => { for (let k = 0; k < v; k++) seq.push(i); });
        for (let i = seq.length - 1; i > 0; i--) {
          const j = randInt(i + 1, rng);
          [seq[i], seq[j]] = [seq[j], seq[i]];
        }
        return seq;
      }

      // 带约束的随机排列：贪心 + 重试
      for (let attempt = 0; attempt < 200; attempt++) {
        const rem = c.slice();
        const seq = [];
        let prev = -1;
        let ok = true;
        for (let step = 0; step < n; step++) {
          const left = n - step;
          // 剩余次数最多的人若已接近"占满"，必须优先放他
          let maxI = -1;
          for (let i = 0; i < N; i++) if (i !== prev && rem[i] > 0 && (maxI < 0 || rem[i] > rem[maxI])) maxI = i;
          let pick;
          if (maxI >= 0 && rem[maxI] * 2 > left) {
            pick = maxI;
          } else {
            const cand = [];
            let total = 0;
            for (let i = 0; i < N; i++) if (i !== prev && rem[i] > 0) { cand.push(i); total += rem[i]; }
            if (cand.length === 0) { ok = false; break; }
            let r = rng() * total;
            pick = cand[cand.length - 1];
            for (const i of cand) { r -= rem[i]; if (r < 0) { pick = i; break; } }
          }
          if (pick === undefined || pick === prev || rem[pick] === 0) { ok = false; break; }
          rem[pick]--;
          seq.push(pick);
          prev = pick;
        }
        if (ok) return seq;
      }
    }
    throw new Error('无法生成满足约束的序列，请增加抽签次数');
  }

  // 校验结果
  function verify(seq, count) {
    const hits = new Array(count).fill(0);
    let consecutive = false;
    seq.forEach((v, i) => {
      hits[v]++;
      if (i > 0 && seq[i - 1] === v) consecutive = true;
    });
    return {
      total: seq.length,
      allCovered: hits.every(h => h >= 1),
      hasConsecutive: consecutive,
      hits,
    };
  }

  const api = { parseNames, generate, verify };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lottery = api;
})(typeof self !== 'undefined' ? self : this);
