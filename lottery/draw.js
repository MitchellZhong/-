// 抽签核心逻辑（无依赖，浏览器与 Node 通用）
// 共抽 n 次，每次抽 m 人。保证：
//  1) 每人至少被抽中一次（要求 n*m >= 人数）；
//  2) 每次抽出的 m 人互不相同；
//  3) 可选（默认开启）：相邻两次抽签不能有同一人（即"同一人不能连续被抽中"）。
(function (root) {
  function parseNames(text) {
    return text
      .split(/[\n,，、;；\s]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .filter((s, i, arr) => arr.indexOf(s) === i); // 去重（同名只保留一个）
  }

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 返回 n 个数组，每个数组是一次抽签抽中的 m 个人的索引
  function generate(N, n, m, opts) {
    const rng = (opts && opts.rng) || Math.random;
    const noConsecutive = !opts || opts.noConsecutive !== false;
    if (N < 1) throw new Error('名单为空');
    if (!Number.isInteger(m) || m < 1 || m > N) throw new Error(`每次抽取人数 m 必须在 1 到 ${N} 之间`);
    if (!Number.isInteger(n) || n < 1) throw new Error('抽签次数 n 必须是正整数');
    if (n * m < N) throw new Error(`n×m = ${n * m} 小于人数 ${N}，无法保证每人至少被抽中一次`);
    if (noConsecutive && n >= 2 && 2 * m > N) throw new Error(`相邻两次抽签不能有同一人时，需满足 2m ≤ 人数（当前 m=${m}，人数=${N}）`);

    const counts = new Array(N).fill(0);
    const covered = new Array(N).fill(false);
    let prev = new Set();
    const rounds = [];

    for (let r = 0; r < n; r++) {
      const order = shuffle([...Array(N).keys()], rng);
      // 相邻抽签不能重复时，上一次的人不参与本次
      const eligible = order.filter(i => !noConsecutive || !prev.has(i));
      // 优先选还没被抽中过的人，再从其余人中选被抽次数最少的
      const chosen = eligible.filter(i => !covered[i]).slice(0, m);
      if (chosen.length < m) {
        const rest = eligible
          .filter(i => !chosen.includes(i))
          .sort((a, b) => counts[a] - counts[b]);
        chosen.push(...rest.slice(0, m - chosen.length));
      }
      if (chosen.length < m) throw new Error('无法生成满足约束的抽签结果');
      chosen.forEach(i => { counts[i]++; covered[i] = true; });
      prev = new Set(chosen);
      rounds.push(chosen);
    }

    if (covered.some(c => !c)) throw new Error('无法保证每人至少被抽中一次，请增加 n 或 m');
    return rounds;
  }

  // 校验结果
  function verify(rounds, N) {
    const hits = new Array(N).fill(0);
    let withinDup = false;
    let adjacentConflict = false;
    rounds.forEach((round, r) => {
      const set = new Set(round);
      if (set.size !== round.length) withinDup = true;
      round.forEach(i => hits[i]++);
      if (r > 0 && round.some(i => rounds[r - 1].includes(i))) adjacentConflict = true;
    });
    return {
      rounds: rounds.length,
      allCovered: hits.every(h => h >= 1),
      withinDup,
      hasConsecutive: adjacentConflict,
      hits,
    };
  }

  const api = { parseNames, generate, verify };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lottery = api;
})(typeof self !== 'undefined' ? self : this);
