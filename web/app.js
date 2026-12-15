"use strict";
const $ = (id) => document.getElementById(id);
const parts = ["W", "H", "w", "h", "rx", "ry", "k"];
const examples = [
  {
    W: 56,
    H: 44,
    w: 15,
    h: 16,
    rx: 9,
    ry: 7,
    k: 6,
    bad: [1859, 159, 1461, 1359, 653].flatMap((x) =>
      [1, 2, 56, 57, 58, 59, 113, 114, 115, 169].map((j) => x + j),
    ),
  },
  {
    W: 48,
    H: 42,
    w: 13,
    h: 12,
    rx: 6,
    ry: 10,
    k: 5,
    bad: [505, 506, 507, 554, 555, 556, 1570, 1571, 1572],
  },
  { W: 24, H: 45, w: 16, h: 15, rx: 6, ry: 8, k: 4, bad: [196, 220] },
];
let model = Plaid.check(examples[0]),
  result = Plaid.solve(model),
  theme = 0,
  tool = "spot",
  mode = "chosen",
  spot = null,
  drag = null,
  frame = null;
let locked = false,
  exampleId = 0;
const prev = [],
  fabric = $("fabric");
function notify(s) {
  $("error").textContent = s;
}
function historyStep() {
  prev.push({ model, theme, sample: exampleId });
  if (prev.length > 48) prev.shift();
}
function state(next, palette = theme, sample = 3, record = true) {
  const valid = Plaid.check(next);
  if (record) historyStep();
  model = valid;
  theme = palette;
  $("example").value = exampleId = sample;
  spot = drag = null;
  for (const id of parts) $(id).value = model[id];
  notify("");
  result = Plaid.solve(model);
  update();
}
function draw() {
  const m = drag ? { ...model, bad: [...drag.bad] } : model;
  frame = Cloth.draw(fabric, m, drag ? null : result[mode], spot, theme);
}
function update() {
  const m = model,
    q = result[mode],
    next = Plaid.hit(m, q, spot);
  const strong = q && q.limit >= m.k;
  for (const btn of document.querySelectorAll("[data-mode]"))
    btn.setAttribute("aria-pressed", mode === btn.dataset.mode);
  for (const btn of document.querySelectorAll("[data-tool]"))
    btn.setAttribute("aria-pressed", tool === btn.dataset.tool);
  $("length").textContent = q ? q.length : "—";
  $("dimensions").textContent = m.W + " × " + m.H + " cm";
  $("badge").innerHTML = q ? `保障上限<b>${q.limit} 格</b>单处污渍` : "无可行解";
  $("message").classList.toggle("warn", !strong);
  $("message").textContent = !q
    ? "已知瑕疵和格纹周期下放不下两片。请调整裁片尺寸或更换布料。"
    : !strong
      ? `目标 ${m.k} 格未满足。${result.met ? "切到「留有备选」可满足要求。" : "整块布最多保障 " + result.maxLimit + " 格。"}`
      : `能避开横纵均不超过 ${m.k} 格的一处新污渍。比最省方案多用 ${q.length - result.compact.length} cm 布长。`;
  $("pieces").innerHTML = q
    ? ["a", "b", "c"]
        .map((tag) => {
          const point = q[tag],
            active = tag === "a" || next === tag;
          return `<div class="slot ${active ? "" : "inactive"}"><b class="${tag}">${tag.toUpperCase()}</b>${tag === "a" ? "先验布，再裁第一片" : !point ? "无备用位置" : active ? "第二片取这里" : spot && Plaid.overlap(point, spot, m.w, m.h, m.k, m.k) ? "被污渍覆盖" : "备用 · 暂不裁"}<em>${point ? point.x + " × " + point.y : "—"}</em></div>`;
        })
        .join("")
    : "";
  $("labTitle").textContent =
    tool === "paint"
      ? "记录已知瑕疵"
      : tool === "erase"
        ? "擦除已知瑕疵"
        : spot
          ? next
            ? "第二片取 " + next.toUpperCase()
            : "预定位置不可用"
          : "模拟新污渍";
  $("status").textContent =
    tool !== "spot"
      ? "拖动涂抹，松开后重新计算第一片和备用位置。此操作适用于尚未开裁时。"
      : !q
        ? "请先找出可行排版。"
        : !spot
          ? `点击布面试放 ${m.k} × ${m.k} 格的污渍，观察第二片是否需要换位。`
          : `污渍左上角（${spot.x}, ${spot.y}）。A 已经取走。` +
            (next ? (next === "c" ? "B 被挡住，使用 C。" : "B 仍然可用。") : "请停下检查剩余布料。");
  $("stats").textContent =
    `${result.count} 个可用起点　·　${result.phases} 组花纹位置　·　${m.bad.length} 格已知瑕疵`;
  $("tryBad").disabled = !q;
  $("resetSpot").disabled = !spot;
  $("svg").disabled = !next;
  for (const el of document.querySelectorAll(
    "#params input,#params button,#open,#upload,#paint,#erase,#example,[data-mode]",
  ))
    el.disabled = locked;
  $("pin").disabled = !q;
  $("pin").setAttribute("aria-pressed", locked);
  $("pin").textContent = locked ? "解锁 A" : "锁定 A";
  if (locked) $("labTitle").textContent = "A 已锁定　·　" + $("labTitle").textContent;
  $("clear").disabled = locked || !m.bad.length;
  $("undo").disabled = locked || !prev.length;
  draw();
}
$("pin").onclick = () => {
  locked = !locked;
  tool = "spot";
  for (const id of parts) $(id).value = model[id];
  notify("");
  update();
};
$("params").oninput = () => notify("参数尚未应用，当前排版仍按原尺寸计算。");
$("example").onchange = (e) => {
  const n = +e.target.value;
  if (n < 3) {
    state(examples[n], n, n);
  } else state({ ...model, bad: [] }, theme);
};
$("params").onsubmit = (e) => {
  e.preventDefault();
  try {
    const m = Object.fromEntries(parts.map((id) => [id, +$(id).value]));
    const bad = model.bad
      .map((id) => [id % model.W, Math.floor(id / model.W)])
      .filter(([x, y]) => x < m.W && y < m.H)
      .map(([x, y]) => y * m.W + x);
    state({ ...m, bad });
  } catch (err) {
    notify(err.message);
  }
};
$("clear").onclick = () => state({ ...model, bad: [] });
$("undo").onclick = () => {
  const old = prev.pop();
  if (old) state(old.model, old.theme, old.sample, false);
};
$("modes").onclick = (e) => {
  if (e.target.dataset.mode) {
    mode = e.target.dataset.mode;
    spot = null;
    update();
  }
};
$("tools").onclick = (e) => {
  if (e.target.dataset.tool) {
    tool = e.target.dataset.tool;
    spot = null;
    update();
  }
};
function putSpot(x, y) {
  tool = "spot";
  spot = { x: Math.min(model.W - 1, Math.max(0, x)), y: Math.min(model.H - 1, Math.max(0, y)) };
  update();
}
$("tryBad").onclick = () => {
  const p = result[mode].b;
  putSpot(p.x, p.y);
};
$("resetSpot").onclick = () => {
  spot = null;
  update();
};
function coords(e) {
  const rect = fabric.getBoundingClientRect(),
    { x0, y0, size } = frame;
  const x = Math.floor((e.clientX - rect.left - x0) / size),
    y = Math.floor((e.clientY - rect.top - y0) / size);
  return x >= 0 && y >= 0 && x < model.W && y < model.H ? { x, y } : null;
}
function move(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const p = coords(e);
  if (!p) return;
  const a = drag.last,
    n = Math.max(1, Math.abs(p.x - a.x), Math.abs(p.y - a.y));
  for (let i = 0; i <= n; i++) {
    const id = Math.round(a.x + ((p.x - a.x) * i) / n) + model.W * Math.round(a.y + ((p.y - a.y) * i) / n);
    if (tool === "paint") drag.bad.add(id);
    else drag.bad.delete(id);
  }
  drag.last = p;
  draw();
}
fabric.onpointerdown = (e) => {
  if (drag || e.button !== 0) return;
  const p = coords(e);
  if (!p) return;
  if (tool === "spot") {
    if (result[mode]) putSpot(p.x - Math.floor(model.k / 2), p.y - Math.floor(model.k / 2));
    return;
  }
  drag = { last: p, bad: new Set(model.bad), id: e.pointerId };
  fabric.setPointerCapture(e.pointerId);
  move(e);
};
fabric.onpointermove = move;
fabric.onpointerup = (e) => {
  if (drag && drag.id === e.pointerId) {
    move(e);
    const bad = [...drag.bad];
    state({ ...model, bad });
  }
};
fabric.onlostpointercapture = fabric.onpointercancel = () => {
  drag = null;
  draw();
};
$("help").onclick = () => $("guide").showModal();
$("close").onclick = () => $("guide").close();
function download(name, type, data) {
  const el = document.createElement("a");
  el.href = URL.createObjectURL(new Blob([data], { type }));
  el.download = name;
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 5000);
}
$("save").onclick = () =>
  download(
    "PlaidSpare.json",
    "application/json",
    JSON.stringify({ version: 1, model, theme, mode, locked, spot, solution: result }, null, 2),
  );
$("svg").onclick = () => download("PlaidSpare.svg", "image/svg+xml", Cloth.svg(model, result[mode], spot));
$("open").onclick = () => $("upload").click();
$("upload").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1000000) throw Error("方案文件过大");
    const data = JSON.parse(await file.text());
    if (data.version !== 1 || ![0, 1, 2].includes(data.theme) || !["compact", "chosen"].includes(data.mode))
      throw Error("无效的方案文件");
    const m = Plaid.check(data.model);
    if (
      data.spot != null &&
      (!Number.isInteger(data.spot.x) ||
        !Number.isInteger(data.spot.y) ||
        data.spot.x < 0 ||
        data.spot.y < 0 ||
        data.spot.x >= m.W ||
        data.spot.y >= m.H)
    )
      throw Error();
    mode = data.mode;
    tool = "spot";
    state(m, data.theme);
    locked = data.locked === true && !!result[mode];
    spot = data.spot && result[mode] ? { x: data.spot.x, y: data.spot.y } : null;
    update();
  } catch (err) {
    notify("打开失败，请检查 JSON 文件。");
  } finally {
    e.target.value = "";
  }
};
new ResizeObserver(draw).observe(fabric);
state(model, 0, 0, false);
