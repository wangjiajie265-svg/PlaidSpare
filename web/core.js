"use strict";
const Plaid = (() => {
  function check(model) {
    if (!model || typeof model !== "object") throw Error("未找到布料参数");
    const { W, H, w, h, rx, ry, k, bad } = model;
    for (const [v, min, max] of [
      [W, 6, 160],
      [H, 6, 220],
      [w, 2, W],
      [h, 2, H],
      [rx, 1, 160],
      [ry, 1, 220],
      [k, 1, 30],
    ])
      if (!Number.isInteger(v) || v < min || v > max)
        throw Error("请检查布幅、裁片及格纹尺寸，使用界面范围内的整数。");
    if (
      !Array.isArray(bad) ||
      bad.length > W * H ||
      bad.some((id) => !Number.isInteger(id) || id < 0 || id >= W * H)
    )
      throw Error("瑕疵标记超出布料范围");
    return { W, H, w, h, rx, ry, k, bad: [...new Set(bad)].sort((a, b) => a - b) };
  }
  function overlap(a, b, w, h, d = w, e = h) {
    return a.x < b.x + d && b.x < a.x + w && a.y < b.y + e && b.y < a.y + h;
  }
  // Integral image of the damaged cells. Each top-left anchor is tested once.
  function index(m) {
    const { W, H, w, h, rx, ry, bad } = m;
    const stride = W + 1,
      sum = new Int32Array((W + 1) * (H + 1));
    for (const id of bad) sum[(Math.floor(id / W) + 1) * stride + (id % W) + 1] = 1;
    for (let y = 1; y <= H; y++)
      for (let x = 1; x <= W; x++) {
        const i = y * stride + x;
        sum[i] += sum[i - 1] + sum[i - stride] - sum[i - stride - 1];
      }
    const groups = new Map();
    let count = 0;
    for (let y = 0; y <= H - h; y++)
      for (let x = 0; x <= W - w; x++) {
        const i = y * stride + x;
        if (sum[i] + sum[i + h * stride + w] !== sum[i + w] + sum[i + h * stride]) continue;
        const phase = (y % ry) * rx + (x % rx);
        if (!groups.has(phase)) groups.set(phase, { y: [] });
        const a = groups.get(phase).y;
        a.push({ x, y, id: a.length });
        count++;
      }
    const active = [];
    for (const g of groups.values()) {
      if (g.y.length < 2) continue;
      g.x = g.y.slice().sort((a, b) => a.x - b.x || a.y - b.y);
      active.push(g);
    }
    return { active, count, phases: groups.size };
  }
  const empty = () => ({ l: null, r: null, t: null, b: null });
  function include(s, p) {
    if (!s.l || s.l.x > p.x) s.l = p;
    if (!s.r || s.r.x < p.x) s.r = p;
    if (!s.t || s.t.y > p.y) s.t = p;
    if (!s.b || s.b.y < p.y) s.b = p;
  }
  function merge(s, q) {
    if (!q.l) return;
    if (!s.l || s.l.x > q.l.x) s.l = q.l;
    if (!s.r || s.r.x < q.r.x) s.r = q.r;
    if (!s.t || s.t.y > q.t.y) s.t = q.t;
    if (!s.b || s.b.y < q.b.y) s.b = q.b;
  }
  // Each sweep contributes one half-plane of eligible second anchors to every first.
  // The excluded overlap rectangle's complement is exactly their union.
  function sweep(anchors, key, distance, direction, sets) {
    const acc = empty(),
      start = direction > 0 ? 0 : anchors.length - 1,
      end = direction > 0 ? anchors.length : -1;
    let j = start;
    for (let i = start; i !== end; i += direction) {
      const a = anchors[i];
      while (j !== end && (a[key] - anchors[j][key]) * direction >= distance) {
        include(acc, anchors[j]);
        j += direction;
      }
      merge(sets[a.id], acc);
    }
  }
  const order = (a, b) => a.y - b.y || a.x - b.x;
  function solve(input) {
    const m = check(input),
      { w, h, H, k } = m;
    const { active, count, phases } = index(m);
    const pos = (p) => ({ x: p.x, y: p.y });
    function find(length) {
      let best = null;
      for (const group of active) {
        const ys = group.y.filter((p) => p.y + h <= length);
        if (ys.length < 2) continue;
        const xs = group.x.filter((p) => p.y + h <= length);
        // y order is unchanged by the length cutoff, so IDs are a contiguous prefix.
        const sets = ys.map(empty);
        for (const dir of [1, -1]) {
          sweep(ys, "y", h, dir, sets);
          sweep(xs, "x", w, dir, sets);
        }
        for (const a of ys) {
          const s = sets[a.id];
          if (!s.l) continue;
          const dx = s.r.x - s.l.x - w + 1,
            dy = s.b.y - s.t.y - h + 1;
          const limit = Math.max(0, dx, dy);
          if (best && (best.limit > limit || (best.limit === limit && order(a, best.a) >= 0))) continue;
          const pair = limit === 0 ? [s.t] : dx >= dy ? [s.l, s.r] : [s.t, s.b];
          pair.sort(order);
          best = {
            a: pos(a),
            b: pos(pair[0]),
            c: pair[1] ? pos(pair[1]) : null,
            limit,
            length,
            axis: limit === 0 ? null : dx >= dy ? "x" : "y",
          };
        }
      }
      return best;
    }
    const strongest = find(H),
      memo = new Map([[H, strongest]]);
    function shortest(required) {
      if (!strongest || strongest.limit < required) return null;
      let lo = h - 1,
        hi = H;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (!memo.has(mid)) memo.set(mid, find(mid));
        if ((memo.get(mid)?.limit ?? -1) >= required) hi = mid;
        else lo = mid;
      }
      return memo.get(hi);
    }
    const compact = shortest(0),
      maxLimit = strongest?.limit ?? 0;
    const chosen = shortest(Math.min(k, maxLimit));
    return { count, phases, compact, chosen, maxLimit, met: !!chosen && chosen.limit >= k };
  }
  function hit(m, plan, spot) {
    if (!plan) return null;
    const unsafe = (p) => !!(spot && overlap(p, spot, m.w, m.h, m.k, m.k));
    if (!unsafe(plan.b)) return "b";
    if (plan.c && !unsafe(plan.c)) return "c";
    return null;
  }
  return { check, solve, hit, overlap };
})();
if (typeof module !== "undefined") module.exports = Plaid;
