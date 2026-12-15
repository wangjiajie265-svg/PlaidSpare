const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../web/core.js");
const base = { W: 12, H: 8, w: 4, h: 5, rx: 4, ry: 3, k: 1, bad: [] };
test("The central first cut puts five cells between the two nearest usable edges", () => {
  const r = P.solve(base);
  assert.equal(r.chosen.limit, 5);
  assert.equal(r.compact.limit, 5);
  assert.equal(r.chosen.length, 5);
  assert.equal(r.maxLimit, 5);
  assert.equal(P.solve({ ...base, k: 6 }).met, false);
  const { a, b, c } = r.chosen;
  assert.equal(P.hit(base, r.chosen, b), "c");
  assert.equal(P.hit(base, r.chosen, a), "b");
  assert.equal(P.hit(base, r.chosen, c), "b");
});
test("Two copies only, blocked, wrong phase and invalid files", () => {
  const m = { ...base, W: 8 };
  assert.equal(P.solve(m).chosen.c, null);
  assert.equal(P.solve(m).maxLimit, 0);
  assert.equal(P.solve({ ...m, rx: 5 }).chosen, null);
  assert.equal(P.solve({ ...m, bad: [37] }).compact, null);
  for (const patch of [
    { k: 0 },
    { bad: [-1] },
    { bad: [96] },
    { bad: ["0"] },
    { W: 6.5 },
    { w: 20 },
    { ry: 0 },
    { W: 161 },
    { rx: Infinity },
  ]) {
    assert.throws(() => P.solve({ ...base, ...patch }));
  }
});
test("Alternatives can align vertically", () => {
  const r = P.solve({ ...base, W: 6, H: 21, k: 7 });
  assert.equal(r.chosen.axis, "y");
  assert.equal(r.chosen.length, 17);
  assert.equal(r.chosen.limit, 8);
});
function occupied(m, x, y) {
  const s = [];
  for (let v = y; v < y + m.h; v++) for (let u = x; u < x + m.w; u++) s.push(v * m.W + u);
  return s;
}
// Independent adversary: enumerate all anchors, cells and square marks.
// A first succeeds iff every possible mark leaves at least one second.
function oracle(m) {
  const { W, H, w, h, k } = m;
  const attacks = [];
  for (let size = 1; size <= Math.max(W, H); size++) {
    const masks = [];
    for (let y = 0; y <= Math.max(0, H - size); y++)
      for (let x = 0; x <= Math.max(0, W - size); x++) {
        let mask = 0n;
        for (let j = y; j < Math.min(y + size, H); j++)
          for (let i = x; i < Math.min(x + size, W); i++) mask |= 1n << BigInt(j * W + i);
        masks.push(mask);
      }
    attacks.push(masks);
  }
  const valid = [];
  for (let y = 0; y + h <= H; y++)
    for (let x = 0; x + w <= W; x++) {
      const cells = occupied(m, x, y);
      if (!cells.some((id) => m.bad.includes(id)))
        valid.push({ x, y, bits: cells.reduce((v, id) => v | (1n << BigInt(id)), 0n) });
    }
  const frontier = [];
  for (let length = h; length <= H; length++) {
    const pool = valid.filter((a) => a.y + h <= length);
    let best = -1;
    for (const a of pool) {
      const allowed = pool.filter(
        (p) => (p.x - a.x) % m.rx === 0 && (p.y - a.y) % m.ry === 0 && !(a.bits & p.bits),
      );
      if (!allowed.length) continue;
      const limit = attacks.findIndex((masks) => masks.some((mask) => allowed.every((p) => p.bits & mask)));
      assert.ok(limit >= 0);
      best = Math.max(best, limit);
    }
    frontier.push({ length, limit: best });
  }
  const maxLimit = Math.max(0, frontier.at(-1).limit);
  return {
    maxLimit,
    chosen: frontier.find((t) => t.limit >= Math.min(k, maxLimit)),
    compact: frontier.find((t) => t.limit >= 0),
  };
}
test("Exact prefix, strongest backup and witnesses against exhaustive square attacks", () => {
  let seed = 48;
  const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
  let possible = 0,
    reserved = 0;
  for (let i = 0; i < 1200; i++) {
    const W = 6 + rand(5),
      H = 6 + rand(5);
    const m = {
      W,
      H,
      w: 2 + rand(3),
      h: 2 + rand(3),
      rx: 1 + rand(4),
      ry: 1 + rand(4),
      k: 1 + rand(4),
      bad: Array.from({ length: rand(6) }, () => rand(W * H)),
    };
    const r = P.solve(m),
      expected = oracle(m);
    assert.equal(r.maxLimit, expected.maxLimit);
    for (const key of ["chosen", "compact"]) {
      const q = r[key],
        t = expected[key];
      assert.equal(q?.length, t?.length);
      assert.equal(q?.limit, t?.limit);
      if (!q) continue;
      const used = new Set(m.bad);
      for (const p of [q.a, q.b, q.c].filter(Boolean)) {
        assert.equal(Math.abs(p.x - q.a.x) % m.rx, 0);
        assert.equal(Math.abs(p.y - q.a.y) % m.ry, 0);
        assert.ok(p.x >= 0 && p.x + m.w <= W && p.y >= 0 && p.y + m.h <= q.length);
        for (const id of occupied(m, p.x, p.y)) {
          assert.ok(!used.has(id));
          used.add(id);
        }
      }
      if (q.limit)
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) assert.ok(P.hit({ ...m, k: q.limit }, q, { x, y }));
    }
    possible += !!r.chosen;
    reserved += r.met;
  }
  assert.ok(reserved > 100 && possible > reserved);
  console.log({ possible, reserved });
});
