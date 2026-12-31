// 元旦抽签核心逻辑
(function (root) {
  const BOY_MAX_ID = 32; // 1–32 男生，其余女生

  // 按学号顺序逐个处理：取当前学号最小的人，再从号码更大的剩余人中随机抽一人交换，两人都移出名单
  function pairGroup(ids, rng) {
    const remaining = ids.slice().sort((a, b) => a - b);
    const pairs = [];
    while (remaining.length >= 2) {
      const a = remaining.shift();
      const k = Math.floor(rng() * remaining.length);
      const b = remaining.splice(k, 1)[0];
      if (!(b > a)) throw new Error('配对错误：伙伴学号应更大');
      pairs.push([a, b]);
    }
    return { pairs, leftover: remaining };
  }

  function exchange(roster, rng) {
    const boys = roster.filter(s => s.id <= BOY_MAX_ID).map(s => s.id);
    const girls = roster.filter(s => s.id > BOY_MAX_ID).map(s => s.id);
    return { boys: pairGroup(boys, rng), girls: pairGroup(girls, rng) };
  }

  // 从全部人员中随机抽 k 人（不重复）
  function drawWinners(roster, k, rng) {
    if (k > roster.length) throw new Error('人数不足');
    const pool = roster.slice();
    const winners = [];
    for (let i = 0; i < k; i++) {
      const j = Math.floor(rng() * pool.length);
      winners.push(pool.splice(j, 1)[0]);
    }
    return winners;
  }

  const api = { BOY_MAX_ID, pairGroup, exchange, drawWinners };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NewYear = api;
})(typeof self !== 'undefined' ? self : this);
