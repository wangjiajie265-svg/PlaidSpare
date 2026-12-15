"use strict";
const Cloth = (() => {
  const colors = [
    ["#29605a", "#122f31", "#bd5b42", "#eabd72", "#f9ddaf"],
    ["#94444c", "#491e39", "#d28272", "#f7bf72", "#efd4b4"],
    ["#47659d", "#162d50", "#6188a9", "#f0ba5d", "#ededdb"],
  ];
  let cachedKey, tile;
  function textile(ctx, m, size, theme) {
    const key = [m.rx, m.ry, size, theme].join(".");
    if (key !== cachedKey) {
      const [base, low, red, honey, milk] = colors[theme];
      tile = document.createElement("canvas");
      tile.width = tile.height = 384;
      const g = tile.getContext("2d");
      g.fillStyle = base;
      g.fillRect(0, 0, 384, 384);
      for (let pass = 0; pass < 2; pass++) {
        for (const [x, w, c, a] of [
          [0, 95, low, 0.72],
          [302, 82, low, 0.72],
          [117, 31, red, 0.83],
          [235, 31, red, 0.83],
          [51, 7, honey, 0.88],
          [333, 5, honey, 0.88],
          [163, 5, milk, 0.77],
          [217, 5, milk, 0.77],
          [8, 2, milk, 0.56],
          [187, 11, low, 0.55],
          [179, 2, honey, 0.6],
          [203, 2, honey, 0.6],
        ]) {
          g.globalAlpha = a;
          g.fillStyle = c;
          g.fillRect(x, 0, w, 384);
        }
        g.translate(384, 0);
        g.rotate(Math.PI / 2);
      }
      g.globalAlpha = 1;
      for (let n = 0; n < 384; n += 4) {
        g.fillStyle = "#f7ead420";
        g.fillRect(n, 0, 1, 384);
        g.fillStyle = "#00000021";
        g.fillRect(0, n, 384, 1);
      }
      cachedKey = key;
    }
    const pattern = ctx.createPattern(tile, "repeat");
    pattern.setTransform(new DOMMatrix().scale((m.rx * size) / 384, (m.ry * size) / 384));
    return pattern;
  }
  function draw(canvas, m, q, spot, theme) {
    const ctx = canvas.getContext("2d");
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      D = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * D);
    canvas.height = Math.round(height * D);
    ctx.scale(D, D);
    const textSize = width < 550 ? 10 : 12;
    const size = Math.min((width - 52) / m.W, (height - 53) / m.H);
    const w = size * m.W,
      h = size * m.H,
      x0 = (width - w) / 2 + 6,
      y0 = (height - h) / 2 + 7;
    ctx.save();
    ctx.translate(x0, y0);
    ctx.shadowColor = "#241b136b";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = "#273a36";
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = textile(ctx, m, size, theme);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffead815";
    for (let i = 0; i < w; i += 2.25) ctx.fillRect(i, 0, 0.7, h);
    ctx.fillStyle = "#17100f26";
    for (let j = 0; j < h; j += 2.25) ctx.fillRect(0, j, w, 0.7);
    ctx.font = textSize + "px Consolas, monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for (const horizontal of [true, false]) {
      const limit = horizontal ? m.W : m.H;
      const gap = [1, 2, 5, 10, 20, 25, 50, 100].find((v) => v * size >= 28) || 100;
      for (let i = 0; i <= limit; i++) {
        const major = i % gap === 0,
          x = i * size;
        ctx.fillStyle = "#797061";
        if (major || size > 4) {
          if (horizontal) ctx.fillRect(x, -2, 1, major ? -6 : -3);
          else ctx.fillRect(-2, x, major ? -6 : -3, 1);
        }
        if ((major && (limit - i) * size >= 18) || i === limit)
          ctx.fillText(i, horizontal ? x : -18, horizontal ? -16 : x);
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    if (q) {
      ctx.fillStyle = "#e8e1cc55";
      ctx.fillRect(0, q.length * size, w, h);
      if (m.H - q.length >= 2) {
        ctx.setLineDash([7, 4]);
        ctx.strokeStyle = "#ffebc2";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, q.length * size);
        ctx.lineTo(w, q.length * size);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    for (const id of m.bad) {
      const x = (id % m.W) * size,
        y = Math.floor(id / m.W) * size;
      ctx.fillStyle = "#9e3129";
      ctx.fillRect(x, y, size + 0.6, size + 0.6);
      ctx.strokeStyle = "#ffc5a9";
      ctx.lineWidth = Math.min(1.5, size * 0.15);
      ctx.beginPath();
      ctx.moveTo(x + 0.17 * size, y + 0.17 * size);
      ctx.lineTo(x + 0.83 * size, y + 0.83 * size);
      ctx.moveTo(x + 0.17 * size, y + 0.83 * size);
      ctx.lineTo(x + 0.83 * size, y + 0.17 * size);
      ctx.stroke();
    }
    if (q)
      for (const tag of ["a", "b", "c"]) {
        const p = q[tag];
        if (!p) continue;
        const x = p.x * size,
          y = p.y * size,
          W = m.w * size,
          H = m.h * size,
          active = tag === "a" || tag === Plaid.hit(m, q, spot);
        const ink = tag === "a" ? "#fff6de" : active ? "#ffce54" : "#fff0d0";
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = tag === "a" ? "#e8fff52e" : active ? "#ffd56042" : "#17121448";
        ctx.fillRect(0, 0, W, H);
        ctx.lineWidth = active ? 2.5 : 1.8;
        ctx.strokeStyle = ink;
        if (!active) ctx.setLineDash([6, 5]);
        ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
        if (active && Math.min(W, H) > 55) {
          ctx.setLineDash([3, 4]);
          ctx.lineWidth = 1;
          ctx.strokeRect(6.5, 6.5, W - 13, H - 13);
        }
        ctx.setLineDash([]);
        const r = Math.min(width < 500 ? 14 : 20, Math.min(W, H) * 0.32);
        ctx.fillStyle = tag === "a" ? "#173b37" : ink;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = ink;
        ctx.stroke();
        ctx.font = "bold " + r * 1.25 + "px Georgia,serif";
        ctx.fillStyle = tag === "a" ? ink : "#28372e";
        ctx.fillText(tag.toUpperCase(), W / 2, H / 2 + 1);
        ctx.restore();
      }
    if (spot) {
      const x = spot.x * size,
        y = spot.y * size,
        S = size * m.k;
      ctx.fillStyle = "#f35d3c95";
      ctx.fillRect(x, y, S, S);
      ctx.strokeStyle = "#ffe3ac";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, S, S);
      ctx.beginPath();
      ctx.moveTo(x + S * 0.25, y + S * 0.25);
      ctx.lineTo(x + S * 0.75, y + S * 0.75);
      ctx.moveTo(x + S * 0.75, y + S * 0.25);
      ctx.lineTo(x + S * 0.25, y + S * 0.75);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return { x0, y0, size };
  }
  function svg(m, q, spot) {
    const next = Plaid.hit(m, q, spot);
    const box = (p, W, H, style) => `<rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" ${style}/>`;
    const out = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${m.W * 10}mm" height="${m.H * 10}mm" viewBox="0 0 ${m.W} ${m.H}">`,
      `<title>PlaidSpare | A + ${next ? next.toUpperCase() : "unresolved"} | cut ONE second only | cm | ${m.w} x ${m.h}</title>`,
      `<defs><pattern id="grid" width="${m.rx}" height="${m.ry}" patternUnits="userSpaceOnUse"><path d="M0 ${m.ry}V0H${m.rx}" stroke="#aaa" stroke-width=".05" fill="none"/></pattern></defs>`,
      box({ x: 0, y: 0 }, m.W, m.H, 'fill="url(#grid)" stroke="#444" stroke-width=".05"'),
    ];
    for (const id of m.bad) out.push(box({ x: id % m.W, y: Math.floor(id / m.W) }, 1, 1, 'fill="#be5d49"'));
    out.push(
      `<path d="M0 ${q.length}H${m.W}" stroke="#777" stroke-width=".035" stroke-dasharray=".3 .2"/>`,
    );
    for (const tag of ["a", "b", "c"]) {
      const p = q[tag];
      if (!p) continue;
      const active = tag === "a" || tag === next;
      out.push(
        box(
          p,
          m.w,
          m.h,
          active
            ? 'fill="none" stroke="#122f2a" stroke-width=".04"'
            : 'fill="none" stroke="#8e8170" stroke-width=".03" stroke-dasharray=".2 .2"',
        ),
      );
      out.push(
        `<text x="${p.x + m.w / 2}" y="${p.y + m.h / 2}" text-anchor="middle" font-size="${Math.min(0.7, m.w / 11)}" fill="${active ? "#122f2a" : "#8e8170"}">${tag.toUpperCase()} ${active ? "CUT" : "SKIP"}</text>`,
      );
    }
    if (spot) out.push(box(spot, m.k, m.k, 'fill="#e47d42" opacity=".4"'));
    return out.join("\n") + "\n</svg>";
  }
  return { draw, svg };
})();
