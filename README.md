# PlaidSpare · 格纹余地

[下载离线版](https://github.com/wangjiajie265-svg/PlaidSpare/releases/download/v0.1.0/PlaidSpare.html) · [手机界面](docs/mobile.png)

从有破损的格纹旧衣上，裁出一对图案位置相同的矩形贴袋。第一片 A 检查完好并取走后，余布上又发现一处污渍，第二片还能放在哪里？

![旧衬衫的可用起点、裁片位置和格纹画布](docs/preview.png)

## 试一下

打开网页，点击「最省长度」。松林格示例用 16 cm 布长就能放下一对。这时试放污渍在 B，预定位置不可用。换到「留有备选」，多留 13 cm，锁定 A，再点「试放在 B」。黄色标记切到 C，第一片保持在原位。

![污渍落在 B 后，第二片切换至 C](docs/alternate.png)

1. 量出一块平整的可用布料。尺寸按整数厘米输入，裁片尺寸包括缝份。横纵周期都填一次完整重复的距离。单向条纹的自由轴填 1。
2. 用「标记瑕疵」涂过破洞、旧缝线、污点和要避开的边缘，留足自行需要的余量。选择新污渍可能触及的最大格数 K，横纵方向均不得超过 K。若污渍横跨两格，哪怕实际宽度不到一厘米，也要计两格。
3. 比较两种布局。以布料左上角为原点，右下为正，坐标对应裁片左上角。核对 A 后锁定。B、C 两处只裁一片。保存 JSON 可在本机重开并恢复锁定和试放位置。
4. 原尺寸 SVG 的实线框内标 CUT，备用框内标 SKIP。导出文件使用 mm 物理尺寸，请按 100% 比例输出并量尺核对。请核实实际花纹、布纹方向和材料伸缩后再操作。

## Why two backup positions suffice

Existing marker tools such as [AutoNester-T](https://www.scai.fraunhofer.de/en/business-research-areas/optimization/products/autonester-t.html) support stripes, plaid and material defects. PlaidSpare focuses on a small two-stage decision. Given an inspected first cut, precompute two alternative locations for the second cut that withstand **any one additional mark** inside a K × K grid box. The first cut is already detached and the box may straddle the resulting hole.

Use identical fixed-orientation rectangles of w × h cells. For one prefix of the cloth, group all clear top-left anchors by their residues modulo both pattern periods. For each first anchor A, let S contain all other anchors of the same phase with no overlap with A. Empty S means the pair is infeasible.

A K-cell interval beginning at u touches a horizontal span of w cells beginning at x exactly when x − K + 1 ≤ u ≤ x + w − 1. A single square touches **all** options in S precisely when these intervals have a common start on both axes. Thus the largest K for which a second cut is guaranteed equals

```text
max(0, maxX(S) − minX(S) − w + 1, maxY(S) − minY(S) − h + 1).
```

Picking the extreme two anchors along the winning axis witnesses this bound. At zero protection, any one available second is sufficient for the unprotected plan.

- A summed area table enumerates clear anchors. Within each phase, four directional sweeps accumulate the extrema outside A's overlap region. This takes linear work per prefix after sorting.
- Availability is monotone in the retained cloth length. Binary search selects the shortest prefix meeting the target, or the strongest attainable guarantee if the target is infeasible. Ties at that length favor greater protection and then earlier A in row-major order. Compact mode minimizes length first.
- With N clear anchors the total time is O(WH + N log N + N log H) and memory is O(WH + N). Inputs are limited to 160 × 220 cells.

The model covers two rectangular panels, one later mark and whole-cell positions. It assumes the first panel passes inspection. Multiple new defects, tilted or stretched patterns, cutting tolerances and fractional repeats fall outside the guarantee. The woven pattern is a procedural illustration. The tool has been tested with simulated grids.

## Replay

```sh
node --test tests/core.test.js
node tools/audit.js
python build.py
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

An independent test enumerates every allowed anchor and square attack using cell sets on 1,200 seeded small layouts. It checks the guarantee and minimum length in both modes and validates each returned placement. The browser test checks editing, recovery, locking, file round trips and SVG dimensions without a network connection.

A separate seeded experiment uses 2,000 synthetic remnants between 32 and 70 cm per dimension, 10–18 cm panels, 3–12 cm repeats, zero to eight rectangular marks and K from 2 to 8. Of these, 43 had no pair, 140 could only offer less protection than requested, 780 met the request at minimum pair length and 1,037 needed extra length. Median additional length in that last subset was 14 cm. These frequencies describe the generated layouts only.

MIT
