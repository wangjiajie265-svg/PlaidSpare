"use strict";
const { solve } = require("../web/core.js");
let seed = 20261215;
const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
const summary = {
  cases: 2000,
  impossible: 0,
  compactEnough: 0,
  needMore: 0,
  unattainable: 0,
  medianExtra: null,
};
const extra = [];
for (let n = 0; n < summary.cases; n++) {
  const W = 32 + rand(39),
    H = 32 + rand(39),
    bad = [];
  const d = rand(9);
  for (let i = 0; i < d; i++) {
    const x = rand(W - 3),
      y = rand(H - 3),
      w = 1 + rand(4),
      h = 1 + rand(4);
    for (let j = 0; j < h; j++) for (let u = 0; u < w; u++) bad.push(x + u + W * (y + j));
  }
  const m = {
    W,
    H,
    w: 10 + rand(9),
    h: 10 + rand(9),
    rx: 3 + rand(10),
    ry: 3 + rand(10),
    k: 2 + rand(7),
    bad,
  };
  const { chosen: q, compact: c, met } = solve(m);
  if (!q) summary.impossible++;
  else if (!met) summary.unattainable++;
  else if (c.limit >= m.k) summary.compactEnough++;
  else {
    summary.needMore++;
    extra.push(q.length - c.length);
  }
}
extra.sort((a, b) => a - b);
summary.medianExtra = (extra[Math.floor(extra.length / 2)] + extra[Math.floor((extra.length - 1) / 2)]) / 2;
console.log(JSON.stringify(summary, null, 2));
