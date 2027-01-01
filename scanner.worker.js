/*
 * OMR worker for the supplied Vietnamese answer sheet.
 * Runs outside the UI thread. Geometry is based on the user's 2025 form.
 * The worker uses a perspective homography, local square anchors, per-bubble
 * confidence-aware ring positioning, local-plane illumination normalization,
 * pencil-2B fill features, regional quality diagnostics and 3-state decisions.
 */
'use strict';

const TEMPLATE_PROFILES = {
  'BGD-TVL': {
    key: 'BGD-TVL', label: 'Phiếu BGD-TVL',
    form: { w: 1863, h: 2705, outW: 1400, outH: 2034 },
    outerMarkers: [
      [61.5, 73, 0], [1235, 73, null], [1796.5, 73, 1],
      [61.5, 832.5, null], [1227, 832.5, null], [1796.5, 832.5, null],
      [61.5, 2637.5, 3], [1796.5, 2637.5, 2]
    ],
    markerRows: [{ v: 0, count: 3 }, { v: (832.5-73)/(2637.5-73), count: 3 }, { v: 1, count: 2 }],
    internalAnchors: [
      [1588.5, 509, 'id'], [1588.5, 781.5, 'id'],
      [521, 956.5, 'p1'], [928.5, 956.5, 'p1'], [1337.5, 956.5, 'p1'],
      [521, 1443, 'p1'], [928.5, 1443, 'p1'], [1337.5, 1443, 'p1'],
      [521, 1513, 'p2'], [928.5, 1513, 'p2'], [1337.5, 1513, 'p2'],
      [521, 1799, 'p2'], [928.5, 1799, 'p2'], [1337.5, 1799, 'p2'],
      [405.5, 1834.5, 'p3'], [667.5, 1834.5, 'p3'], [1189.5, 1834.5, 'p3'], [1450.5, 1834.5, 'p3'],
      [405.5, 2571.5, 'p3'], [667.5, 2571.5, 'p3'], [928.5, 2571.5, 'p3'], [1189.5, 2571.5, 'p3'], [1450.5, 2571.5, 'p3']
    ],
    idX: [1276, 1314, 1353, 1391, 1429, 1466, 1503, 1541],
    codeX: [1635, 1673, 1711, 1749],
    idY: [264, 319, 373, 427, 482, 536, 591, 645, 699, 754],
    p1X: [[214, 296, 378, 459], [622, 705, 787, 867], [1030, 1112, 1193, 1274], [1438, 1520, 1601, 1682]],
    p1Y: [1023, 1065, 1107, 1149, 1191, 1235, 1277, 1318, 1360, 1403],
    p2X: [[214, 296], [378, 459], [623, 705], [787, 868], [1031, 1112], [1196, 1277], [1441, 1522], [1604, 1685]],
    p2Y: [1634, 1675, 1717, 1759],
    p3X: [[201, 257, 314, 370], [463, 518, 574, 631], [723, 778, 835, 891], [983, 1041, 1097, 1154], [1246, 1301, 1359, 1415], [1507, 1562, 1619, 1675]],
    p3Y: [2097, 2139, 2183, 2227, 2270, 2311, 2355, 2397, 2441, 2486],
    p3MinusY: 2010, p3CommaY: 2050,
    localAnchorMinimum: 12,
    scoreOverlay: 'score-box'
  },
  'BGD-HTK': {
    key: 'BGD-HTK', label: 'Phiếu BGD-HTK',
    // Coordinates measured from the user's 1-page PDF rendered at 2048 x 2924.
    form: { w: 2048, h: 2924, outW: 1400, outH: 1999 },
    // Ten large black square fiducials: five horizontal pairs around the page.
    outerMarkers: [
      [65.5, 53.5, 0], [1992, 52.5, 1],
      [68, 948.5, null], [1992, 948.5, null],
      [68, 1587, null], [1993, 1587, null],
      [65, 1995, null], [1993, 1995, null],
      [65, 2835, 3], [1993, 2835, 2]
    ],
    markerRows: [
      { v: 0, count: 2 },
      { v: (948.5-53)/(2835-53), count: 2 },
      { v: (1587-53)/(2835-53), count: 2 },
      { v: (1995-53)/(2835-53), count: 2 },
      { v: 1, count: 2 }
    ],
    // This artwork has no small square anchors inside the answer blocks.
    // Its ten large fiducials drive the multi-point homography; row/column
    // snapping remains active for every answer bubble.
    internalAnchors: [],
    idX: [1434, 1473, 1513, 1553, 1593, 1633, 1673, 1712],
    codeX: [1791, 1831, 1871, 1911],
    idY: [334, 391, 449, 507, 564, 621, 679, 736, 793, 851],
    p1X: [[221, 303, 386, 467], [685, 766, 849, 929], [1147, 1229, 1311, 1393], [1609, 1691, 1773, 1855]],
    p1Y: [1073, 1122, 1172, 1221, 1271, 1320, 1368, 1418, 1467, 1516],
    p2X: [[223, 303], [386, 467], [685, 766], [849, 929], [1147, 1228], [1311, 1393], [1609, 1690], [1772, 1855]],
    p2Y: [1765, 1814, 1864, 1914],
    p3X: [[211, 260, 309, 358], [506, 555, 604, 654], [801, 851, 900, 949], [1097, 1147, 1196, 1245], [1393, 1442, 1491, 1540], [1688, 1737, 1786, 1835]],
    p3Y: [2246, 2301, 2357, 2412, 2466, 2521, 2576, 2630, 2685, 2741],
    p3MinusY: 2137, p3CommaY: 2192,
    localAnchorMinimum: 0,
    // HTK fiducials are visibly smaller than TVL fiducials on the printed
    // artwork. On a phone preview (downscaled to 720 px) they can be 8–11 px
    // when the sheet is held slightly farther from the lens.
    detection: { threshold: 115, minSideRatio: 0.003, minSideFloor: 4, minDensity: 0.80, minSquareRatio: 0.72, maxSquareRatio: 1.38, cameraMinDensity: 0.68, cameraMinSquareRatio: 0.62, cameraMaxSquareRatio: 1.44 },
    cameraMinFiducials: 5,
    cameraGuideScale: 0.98,
    // Eleven printed horizontal black bars along the outer edge beside the
    // SBD/code grids. The first is a header reference; the next ten align
    // with the ten digit rows. They are used only for BGD-HTK identity-grid
    // refinement after perspective correction.
    identityTicks: {
      x: 1993,
      y: [219.5, 312.5, 369.5, 426.5, 483.5, 541.5, 599, 656.5, 713.5, 770.5, 828.5],
      searchHalfWidth: 60,
      searchHalfHeight: 24,
      threshold: 165,
      minRowDark: 7,
      minAnchors: 4,
      minSpanRatio: 0.46
    },
    scoreOverlay: 'header-banner'
  }
};

// New HTK artwork: the digits 0-9 are printed beside the grid, not inside
// the bubbles. Keep this as a distinct per-session profile so legacy sessions
// continue using the original HTK coordinates and classifier unchanged.
TEMPLATE_PROFILES['BGD-HTK-NEW'] = {
  ...TEMPLATE_PROFILES['BGD-HTK'],
  key: 'BGD-HTK-NEW',
  label: 'Phiếu BGD-HTK (mẫu mới)',
  idX: [1435, 1474, 1514, 1555, 1594, 1634, 1674, 1713],
  codeX: [1793, 1832, 1871, 1910],
  // For each digit row, the new bubbles sit about 16 native pixels below
  // the corresponding identity guide bar. Per-row tick correction then
  // follows paper skew/warp in the captured sheet.
  idY: [328.5, 385.5, 442.5, 499.5, 556.5, 614, 672, 729, 786, 844.5],
  identityReadMode: 'blank-bubble-grid'
};

function isHTKProfile(profile) {
  return String(profile?.key || '').startsWith('BGD-HTK');
}

function getTemplateProfile(formType) {
  return TEMPLATE_PROFILES[formType] || TEMPLATE_PROFILES['BGD-TVL'];
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function median(a) {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}

function makeRotatedData(bitmap, angle, maxWidth) {
  const swap = angle === 90 || angle === 270;
  const rawW = swap ? bitmap.height : bitmap.width;
  const rawH = swap ? bitmap.width : bitmap.height;
  const scale = Math.min(1, maxWidth / rawW);
  // Higher-quality resampling is important when retaining fine graphite detail.
  // The source is never enlarged; this only downsamples oversized camera frames.
  // (The target analysis width is 1800 px for final scans.)
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  if (angle === 0) {
    ctx.drawImage(bitmap, 0, 0, w, h);
  } else if (angle === 90) {
    ctx.translate(w, 0); ctx.rotate(Math.PI / 2);
    ctx.drawImage(bitmap, 0, 0, h, w);
  } else if (angle === 180) {
    ctx.translate(w, h); ctx.rotate(Math.PI);
    ctx.drawImage(bitmap, 0, 0, w, h);
  } else {
    ctx.translate(0, h); ctx.rotate(-Math.PI / 2);
    ctx.drawImage(bitmap, 0, 0, h, w);
  }
  ctx.restore();
  return { canvas, image: ctx.getImageData(0, 0, w, h), w, h };
}

function grayscale(imageData) {
  const { data, width, height } = imageData;
  const g = new Uint8Array(width * height);
  for (let p = 0, i = 0; p < g.length; p++, i += 4) {
    g[p] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
  }
  return g;
}

// Build a local illumination threshold for camera preselection. A summed-area
// table gives a local mean cheaply; the threshold follows shadows/highlights
// without changing the fixed-threshold scanner used by the answer-reading path.
function buildAdaptiveThresholdMap(gray, w, h, baseThreshold = 105) {
  const stride = w + 1;
  const integral = new Uint32Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    let rowSum = 0;
    const src = (y - 1) * w;
    const row = y * stride, prev = (y - 1) * stride;
    for (let x = 1; x <= w; x++) {
      rowSum += gray[src + x - 1];
      integral[row + x] = integral[prev + x] + rowSum;
    }
  }
  const map = new Uint8Array(w * h);
  const radius = clamp(Math.round(Math.min(w, h) * 0.025), 8, 22);
  const minThreshold = Math.max(8, baseThreshold - 95);
  const maxThreshold = Math.min(210, baseThreshold + 60);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius), y1 = Math.min(h, y + radius + 1);
    const top = y0 * stride, bottom = y1 * stride;
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius), x1 = Math.min(w, x + radius + 1);
      const area = Math.max(1, (x1 - x0) * (y1 - y0));
      const sum = integral[bottom + x1] - integral[top + x1]
        - integral[bottom + x0] + integral[top + x0];
      const localMean = sum / area;
      const adaptive = localMean - Math.max(18, localMean * 0.14);
      map[y * w + x] = clamp(Math.round(adaptive), minThreshold, maxThreshold);
    }
  }
  return map;
}

function connectedSquareComponents(gray, w, h, threshold, minSide, maxSide, minRatio = 0.74, maxRatio = 1.28, minDensity = 0.68) {
  const n = w * h;
  const isDark = (index) => gray[index] < (typeof threshold === 'number' ? threshold : threshold[index]);
  const seen = new Uint8Array(n);
  const queue = new Int32Array(n);
  const out = [];
  for (let start = 0; start < n; start++) {
    if (seen[start] || !isDark(start)) continue;
    let head = 0, tail = 0;
    queue[tail++] = start; seen[start] = 1;
    let minX = w, minY = h, maxX = -1, maxY = -1, area = 0;
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w, y = (idx / w) | 0;
      area++;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      let ni;
      if (x > 0) { ni = idx - 1; if (!seen[ni] && isDark(ni)) { seen[ni] = 1; if (tail < queue.length) queue[tail++] = ni; } }
      if (x + 1 < w) { ni = idx + 1; if (!seen[ni] && isDark(ni)) { seen[ni] = 1; if (tail < queue.length) queue[tail++] = ni; } }
      if (y > 0) { ni = idx - w; if (!seen[ni] && isDark(ni)) { seen[ni] = 1; if (tail < queue.length) queue[tail++] = ni; } }
      if (y + 1 < h) { ni = idx + w; if (!seen[ni] && isDark(ni)) { seen[ni] = 1; if (tail < queue.length) queue[tail++] = ni; } }
    }
    const bw = maxX - minX + 1, bh = maxY - minY + 1;
    if (area > maxSide * maxSide * 2.5 || bw < minSide || bh < minSide || bw > maxSide || bh > maxSide) continue;
    const ratio = bw / bh;
    const density = area / (bw * bh);
    if (ratio < minRatio || ratio > maxRatio || density < minDensity) continue;
    out.push({ x: minX + bw / 2, y: minY + bh / 2, w: bw, h: bh, area, density });
  }
  return out;
}

function clusterBySize(items) {
  const sorted = [...items].sort((a, b) => b.w - a.w);
  const clusters = [];
  for (const item of sorted) {
    let best = null, bestDiff = Infinity;
    for (const c of clusters) {
      const diff = Math.abs(item.w - c.mean);
      if (diff <= Math.max(3, c.mean * 0.23) && diff < bestDiff) { best = c; bestDiff = diff; }
    }
    if (!best) clusters.push({ items: [item], mean: item.w });
    else { best.items.push(item); best.mean = best.items.reduce((s, z) => s + z.w, 0) / best.items.length; }
  }
  return clusters.sort((a, b) => b.mean - a.mean);
}

function detectFiducials(imageData, profile = getTemplateProfile()) {
  const g = grayscale(imageData), w = imageData.width, h = imageData.height;
  // Fiducial size is profile-specific: HTK's large squares are smaller than
  // TVL's when expressed relative to the sheet width. A lower floor is needed
  // for live phone frames where the sheet occupies only 70–90% of the image.
  const detection = profile.detection || {};
  const threshold = Number.isFinite(detection.threshold) ? detection.threshold : 105;
  const minOuterSide = Math.max(detection.minSideFloor || 8, Math.round(w * (detection.minSideRatio || 0.017)));
  const components = connectedSquareComponents(g, w, h, threshold, minOuterSide, Math.max(60, Math.round(w * 0.065)), detection.minSquareRatio || 0.58, detection.maxSquareRatio || 1.58, detection.minDensity || 0.68);
  const clusters = clusterBySize(components);
  if (!clusters.length) return { gray: g, markers: [], components };
  // Perspective makes the far-side fiducials smaller. Merge nearby size bands
  // instead of keeping only the largest band (which previously discarded the
  // opposite side of a tilted sheet). Inner anchors are normally < 62% of the
  // largest outer-marker side and are excluded.
  const largestMean = clusters[0].mean;
  const markerCandidates = clusters
    .filter(c => c.mean >= largestMean * 0.62)
    .flatMap(c => c.items)
    .sort((a, b) => b.w - a.w);
  const markers = markerCandidates.slice(0, 16);
  return { gray: g, markers, components };
}

function orientationScore(markers, w, h, profile) {
  if (markers.length < 4) return -100;
  const pairs = getOuterFiducialPairs(markers, profile);
  if (pairs.length < 4) return -100;
  const xs = markers.map(m => m.x), ys = markers.map(m => m.y);
  const sx = Math.max(...xs) - Math.min(...xs), sy = Math.max(...ys) - Math.min(...ys);
  if (sx < w * 0.20 || sy < h * 0.20) return -100;
  const ratio = sx / sy;
  const expectedRatio = profile.form.w / profile.form.h;
  const cornerHits = pairs.filter(p => p.corner != null).length;
  let rowPenalty = 0;
  for (const band of profile.markerRows || []) {
    const actual = pairs.filter(p => Math.abs(p.v - band.v) <= 0.065).length;
    rowPenalty += Math.abs(actual - band.count) * 1.8;
  }
  return pairs.length * 2.1 + cornerHits * 1.4
    - Math.abs(ratio - expectedRatio) * 25 - rowPenalty;
}

function chooseOrientation(bitmap, maxWidth, angles = [0, 90, 180, 270], profile = getTemplateProfile()) {
  let best = null;
  for (const angle of angles) {
    const item = makeRotatedData(bitmap, angle, maxWidth);
    const detected = detectFiducials(item.image, profile);
    const score = orientationScore(detected.markers, item.w, item.h, profile);
    if (!best || score > best.score) best = { ...item, ...detected, angle, score };
  }
  return best;
}

function solveLinear(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[maxRow][i])) maxRow = r;
    [A[i], A[maxRow]] = [A[maxRow], A[i]]; [b[i], b[maxRow]] = [b[maxRow], b[i]];
    const pivot = A[i][i];
    if (Math.abs(pivot) < 1e-9) throw new Error('Không giải được homography');
    for (let c = i; c < n; c++) A[i][c] /= pivot;
    b[i] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = A[r][i];
      if (!f) continue;
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  return b;
}

function homographyFromMany(src, dst) {
  if (src.length !== dst.length || src.length < 4) throw new Error('Cần ít nhất 4 mốc tương ứng để nắn phiếu');
  const n = 8;
  const normal = Array.from({ length: n }, () => Array(n).fill(0));
  const rhs = Array(n).fill(0);
  for (let i = 0; i < src.length; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    const rows = [
      { a: [x, y, 1, 0, 0, 0, -u * x, -u * y], b: u },
      { a: [0, 0, 0, x, y, 1, -v * x, -v * y], b: v }
    ];
    for (const row of rows) {
      for (let r = 0; r < n; r++) {
        rhs[r] += row.a[r] * row.b;
        for (let c = 0; c < n; c++) normal[r][c] += row.a[r] * row.a[c];
      }
    }
  }
  // A very small diagonal term stabilizes the normal equations for phone
  // frames whose points are close to a perfect rectangle.
  for (let i = 0; i < n; i++) normal[i][i] += 1e-10;
  return solveLinear(normal, rhs);
}

function getOuterFiducialPairs(markers, profile = getTemplateProfile()) {
  if (!markers || markers.length < 4) return [];
  const xs = markers.map(m => m.x), ys = markers.map(m => m.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = maxX - minX, spanY = maxY - minY;
  if (spanX < 20 || spanY < 20) return [];
  const targetMarkers = profile.outerMarkers;
  const targetMinX = Math.min(...targetMarkers.map(m => m[0]));
  const targetMaxX = Math.max(...targetMarkers.map(m => m[0]));
  const targetMinY = Math.min(...targetMarkers.map(m => m[1]));
  const targetMaxY = Math.max(...targetMarkers.map(m => m[1]));
  const target = targetMarkers.map(([x, y, corner], index) => ({
    index, x, y, corner: corner == null ? null : corner,
    u: (x - targetMinX) / Math.max(1, targetMaxX - targetMinX),
    v: (y - targetMinY) / Math.max(1, targetMaxY - targetMinY)
  }));
  const edges = [];
  markers.forEach((m, markerIndex) => {
    const u = (m.x - minX) / spanX, v = (m.y - minY) / spanY;
    target.forEach(t => {
      const d = Math.hypot((u - t.u) * 0.82, v - t.v);
      edges.push({ markerIndex, target: t, distance: d, marker: m });
    });
  });
  edges.sort((a, b) => a.distance - b.distance);
  const usedMarkers = new Set(), usedTargets = new Set(), pairs = [];
  for (const edge of edges) {
    if (edge.distance > 0.18) break;
    if (usedMarkers.has(edge.markerIndex) || usedTargets.has(edge.target.index)) continue;
    usedMarkers.add(edge.markerIndex); usedTargets.add(edge.target.index);
    pairs.push({
      index: edge.target.index, corner: edge.target.corner,
      templateX: edge.target.x, templateY: edge.target.y, u: edge.target.u, v: edge.target.v,
      x: edge.marker.x, y: edge.marker.y, distance: edge.distance
    });
  }
  return pairs.sort((a, b) => a.index - b.index);
}

function matchCameraCorners(pairs, w, h, profile = getTemplateProfile()) {
  const targets = getCameraGuideTargets(w, h, profile);
  const byCorner = new Map(pairs.filter(p => p.corner != null).map(p => [p.corner, p]));
  const toleranceX = Math.max(13, (targets[1].x - targets[0].x) * (isHTKProfile(profile) ? 0.085 : 0.055));
  const toleranceY = Math.max(13, (targets[3].y - targets[0].y) * (isHTKProfile(profile) ? 0.08 : 0.04));
  return [0, 1, 2, 3].map(index => {
    const pair = byCorner.get(index);
    if (!pair) return false;
    const target = targets[index];
    return Math.abs(pair.x - target.x) <= toleranceX
      && Math.abs(pair.y - target.y) <= toleranceY;
  });
}


// Multi-sheet pre-selector. It only detects and ranks paper regions; answer
// reading/scoring below remains the existing pipeline.
function orderQuad(points) {
  const pick = (fn) => points.reduce((best, p) => fn(p) < fn(best) ? p : best);
  const tl = pick(p => p.x + p.y);
  const br = pick(p => -(p.x + p.y));
  const tr = pick(p => -(p.x - p.y));
  const bl = pick(p => p.x - p.y);
  const ordered = [tl, tr, br, bl];
  if (new Set(ordered).size !== 4) return null;
  const cross = [];
  for (let i = 0; i < 4; i++) {
    const a = ordered[i], b = ordered[(i + 1) % 4], c = ordered[(i + 2) % 4];
    cross.push((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x));
  }
  if (cross.some(v => v <= 1)) return null;
  return ordered;
}

function distance2(a, b) { return (a.x - b.x) ** 2 + (a.y - b.y) ** 2; }

// Four detected outer fiducials must describe one large, rectangle-like sheet.
// Perspective can skew a printed rectangle, so the limits are deliberately
// wider than exact 90-degree geometry while rejecting collapsed/mixed quads.
function assessLargeRectangle(quad, imageWidth, imageHeight) {
  if (!Array.isArray(quad) || quad.length !== 4) return { ok: false, score: 0, areaRatio: 0 };
  const [tl, tr, br, bl] = quad;
  const edge = (a, b) => ({ x: b.x - a.x, y: b.y - a.y });
  const length = v => Math.hypot(v.x, v.y);
  const topV = edge(tl, tr), rightV = edge(tr, br);
  const bottomV = edge(bl, br), leftV = edge(tl, bl);
  const top = length(topV), right = length(rightV), bottom = length(bottomV), left = length(leftV);
  if ([top, right, bottom, left].some(v => !Number.isFinite(v) || v < 1))
    return { ok: false, score: 0, areaRatio: 0 };

  const angleAt = (prev, current, next) => {
    const a = { x: prev.x - current.x, y: prev.y - current.y };
    const b = { x: next.x - current.x, y: next.y - current.y };
    const denominator = Math.max(1e-9, length(a) * length(b));
    return Math.acos(clamp((a.x * b.x + a.y * b.y) / denominator, -1, 1)) * 180 / Math.PI;
  };
  const angles = [
    angleAt(bl, tl, tr), angleAt(tl, tr, br),
    angleAt(tr, br, bl), angleAt(br, bl, tl)
  ];
  const minAngle = Math.min(...angles), maxAngle = Math.max(...angles);
  // An oblique camera view is allowed, but a near-flat or severely skewed
  // four-point shape is not accepted as a sheet rectangle.
  if (minAngle < 38 || maxAngle > 142) return { ok: false, score: 0, areaRatio: 0, angles };

  const directionDifference = (a, b) => {
    const aa = Math.atan2(a.y, a.x), bb = Math.atan2(b.y, b.x);
    let d = Math.abs((aa - bb) * 180 / Math.PI) % 360;
    if (d > 180) d = 360 - d;
    return Math.min(d, 180 - d);
  };
  const horizontalSkew = directionDifference(topV, bottomV);
  const verticalSkew = directionDifference(leftV, rightV);
  const horizontalBalance = Math.min(top, bottom) / Math.max(top, bottom);
  const verticalBalance = Math.min(left, right) / Math.max(left, right);
  if (horizontalBalance < 0.45 || verticalBalance < 0.45
      || horizontalSkew > 48 || verticalSkew > 48)
    return { ok: false, score: 0, areaRatio: 0, angles };

  const polygonArea = Math.abs(quad.reduce((sum, point, index) => {
    const next = quad[(index + 1) % 4];
    return sum + point.x * next.y - next.x * point.y;
  }, 0)) / 2;
  const areaRatio = polygonArea / Math.max(1, imageWidth * imageHeight);
  // Reject tiny groups of four black squares: the markers must form the
  // dominant, large rectangle of a complete sheet in the camera frame.
  if (areaRatio < 0.04) return { ok: false, score: 0, areaRatio, angles };

  const meanAngleError = angles.reduce((sum, value) => sum + Math.abs(90 - value), 0) / 4;
  const angleScore = clamp(1 - meanAngleError / 60, 0, 1);
  const skewScore = clamp(1 - (horizontalSkew + verticalSkew) / 100, 0, 1);
  const balanceScore = (horizontalBalance + verticalBalance) / 2;
  const score = angleScore * 0.45 + skewScore * 0.25 + balanceScore * 0.30;
  return { ok: score >= 0.42, score, areaRatio, angles,
    horizontalSkew, verticalSkew, horizontalBalance, verticalBalance };
}
function projectWithHomography(H, u, v) {
  const den = H[6] * u + H[7] * v + 1;
  if (Math.abs(den) < 1e-9) return null;
  return { x: (H[0] * u + H[1] * v + H[2]) / den,
    y: (H[3] * u + H[4] * v + H[5]) / den };
}

function buildPairsFromCorners(cornersNormalized, markerComponents, w, h, profile = getTemplateProfile()) {
  if (!Array.isArray(cornersNormalized) || cornersNormalized.length !== 4) return [];
  const targets = profile.outerMarkers;
  const minX = Math.min(...targets.map(m => m[0])), maxX = Math.max(...targets.map(m => m[0]));
  const minY = Math.min(...targets.map(m => m[1])), maxY = Math.max(...targets.map(m => m[1]));
  const templateCorners = targets.filter(m => m[2] != null).sort((a, b) => a[2] - b[2]);
  if (templateCorners.length !== 4) return [];
  const src = templateCorners.map(([x, y]) => [(x - minX) / Math.max(1, maxX - minX), (y - minY) / Math.max(1, maxY - minY)]);
  const actualCorners = cornersNormalized.map(p => ({ x: p.x * w, y: p.y * h }));
  const dst = actualCorners.map(p => [p.x / w, p.y / h]);
  let H;
  try { H = homographyFromMany(src, dst); } catch (_) { return []; }

  const used = new Set();
  const pairs = [];
  const widthPx = (Math.hypot(actualCorners[1].x - actualCorners[0].x, actualCorners[1].y - actualCorners[0].y)
    + Math.hypot(actualCorners[2].x - actualCorners[3].x, actualCorners[2].y - actualCorners[3].y)) / 2;
  const tolerance = Math.max(8, widthPx * 0.045);
  const cornerByIndex = new Map(templateCorners.map((m, i) => [m[2], actualCorners[i]]));

  for (let index = 0; index < targets.length; index++) {
    const [tx, ty, corner] = targets[index];
    const u = (tx - minX) / Math.max(1, maxX - minX);
    const v = (ty - minY) / Math.max(1, maxY - minY);
    let point = null, distance = 0;
    if (corner != null) {
      point = cornerByIndex.get(corner);
      // Reserve the corresponding detected connected component when present.
      let nearestIndex = -1, nearestD2 = Infinity;
      markerComponents.forEach((m, i) => {
        const d2 = distance2(m, point);
        if (d2 < nearestD2) { nearestD2 = d2; nearestIndex = i; }
      });
      if (nearestIndex >= 0 && nearestD2 <= Math.max(8, tolerance * 0.55) ** 2) used.add(nearestIndex);
    } else {
      const projected = projectWithHomography(H, u, v);
      if (!projected) continue;
      const expected = { x: projected.x * w, y: projected.y * h };
      let nearestIndex = -1, nearestD2 = tolerance * tolerance;
      markerComponents.forEach((m, i) => {
        if (used.has(i)) return;
        const d2 = distance2(m, expected);
        if (d2 < nearestD2) { nearestD2 = d2; nearestIndex = i; }
      });
      if (nearestIndex < 0) continue;
      used.add(nearestIndex);
      point = markerComponents[nearestIndex];
      distance = Math.sqrt(nearestD2);
    }
    if (!point) continue;
    pairs.push({ index, corner: corner == null ? null : corner, templateX: tx, templateY: ty,
      u, v, x: point.x, y: point.y, distance });
  }
  return pairs.sort((a, b) => a.index - b.index);
}

function preselectionSettings(w, profile) {
  const detection = profile.detection || {};
  const minSideRatio = Number.isFinite(detection.preselectMinSideRatio)
    ? detection.preselectMinSideRatio : (profile.key === 'BGD-TVL' ? 0.009 : (detection.minSideRatio || 0.003));
  const minSideFloor = Number.isFinite(detection.preselectMinSideFloor)
    ? detection.preselectMinSideFloor : (profile.key === 'BGD-TVL' ? 5 : (detection.minSideFloor || 4));
  return {
    baseThreshold: Number.isFinite(detection.threshold) ? detection.threshold : 105,
    minSide: Math.max(minSideFloor, Math.round(w * minSideRatio)),
    maxSide: Math.max(60, Math.round(w * 0.065)),
    minRatio: detection.cameraMinSquareRatio || detection.minSquareRatio || 0.58,
    maxRatio: detection.cameraMaxSquareRatio || detection.maxSquareRatio || 1.58,
    minDensity: detection.cameraMinDensity || detection.minDensity || 0.68
  };
}

function findPreselectionComponents(gray, w, h, profile = getTemplateProfile()) {
  const settings = preselectionSettings(w, profile);
  const thresholdMap = buildAdaptiveThresholdMap(gray, w, h, settings.baseThreshold);
  return connectedSquareComponents(gray, w, h, thresholdMap, settings.minSide, settings.maxSide,
    settings.minRatio, settings.maxRatio, settings.minDensity);
}

function findSheetCandidates(imageData, profile = getTemplateProfile(), suppliedGray = null, suppliedComponents = null) {
  const w = imageData.width, h = imageData.height;
  const gray = suppliedGray || grayscale(imageData);
  const components = suppliedComponents || findPreselectionComponents(gray, w, h, profile);
  // Stage 1: keep a bounded pool of square-like components. Stage 2 below
  // applies cheap size/quad/ratio tests before attempting perspective support
  // matching, which avoids expensive homography work for implausible groups.
  const pool = components.slice().sort((a, b) => b.w - a.w).slice(0, 24);
  if (pool.length < 4) return [];

  const targets = profile.outerMarkers;
  const nonCornerCount = targets.filter(m => m[2] == null).length;
  const expectedRatio = profile.form.w / profile.form.h;
  const candidates = [];
  let rectangleRejectedCount = 0;
  for (let a = 0; a < pool.length - 3; a++) for (let b = a + 1; b < pool.length - 2; b++)
    for (let c = b + 1; c < pool.length - 1; c++) for (let d = c + 1; d < pool.length; d++) {
      const raw = [pool[a], pool[b], pool[c], pool[d]];
      const sizes = raw.map(m => (m.w + m.h) / 2);
      const minSize = Math.min(...sizes), maxSize = Math.max(...sizes);
      if (minSize / Math.max(1, maxSize) < 0.43) continue;
      const quad = orderQuad(raw);
      if (!quad) continue;
      const rectangleCheck = assessLargeRectangle(quad, w, h);
      if (!rectangleCheck.ok) { rectangleRejectedCount++; continue; }
      const [tl, tr, br, bl] = quad;
      const top = Math.hypot(tr.x - tl.x, tr.y - tl.y);
      const bottom = Math.hypot(br.x - bl.x, br.y - bl.y);
      const left = Math.hypot(bl.x - tl.x, bl.y - tl.y);
      const right = Math.hypot(br.x - tr.x, br.y - tr.y);
      const widthPx = (top + bottom) / 2, heightPx = (left + right) / 2;
      const ratio = widthPx / Math.max(1, heightPx);
      if (ratio < Math.max(0.42, expectedRatio * 0.62) || ratio > Math.min(0.92, expectedRatio * 1.25)) continue;
      if (top / Math.max(1, bottom) < 0.42 || top / Math.max(1, bottom) > 2.35) continue;
      if (left / Math.max(1, right) < 0.42 || left / Math.max(1, right) > 2.35) continue;
      const area = Math.abs(quad.reduce((sum, point, index) => {
        const next = quad[(index + 1) % 4]; return sum + point.x * next.y - next.x * point.y;
      }, 0)) / 2;
      if (area < w * h * 0.04) continue;

      const corners = quad.map(point => ({ x: point.x / w, y: point.y / h }));
      const pairs = buildPairsFromCorners(corners, pool, w, h, profile);
      const cornerPairs = pairs.filter(pair => pair.corner != null);
      const supportCount = pairs.length - cornerPairs.length;
      // Never extrapolate a missing corner. Additional template fiducials
      // prevent four corners from different sheets being combined.
      if (cornerPairs.length !== 4 || pairs.length < Math.max(6, profile.cameraMinFiducials || 5) || supportCount < 2) continue;
      const supportResiduals = pairs.filter(pair => pair.corner == null).map(pair => pair.distance || 0);
      const maxSupportResidual = supportResiduals.length ? Math.max(...supportResiduals) : Infinity;
      const supportResidualLimit = Math.max(4, widthPx * 0.017);
      if (maxSupportResidual > supportResidualLimit) continue;
      const supportRatio = supportCount / Math.max(1, nonCornerCount);
      const sizeConsistency = minSize / Math.max(1, maxSize);
      const ratioScore = clamp(1 - Math.abs(ratio - expectedRatio) / 0.42, 0, 1);
      const horizontalBalance = clamp(1 - Math.abs(Math.log(top / Math.max(1, bottom))) / 1.15, 0, 1);
      const verticalBalance = clamp(1 - Math.abs(Math.log(left / Math.max(1, right))) / 1.15, 0, 1);
      const density = raw.reduce((sum, marker) => sum + (marker.density || 0), 0) / raw.length;
      const geometryScore = ratioScore * 0.55 + horizontalBalance * 0.225 + verticalBalance * 0.225;
      const residualScore = clamp(1 - maxSupportResidual / supportResidualLimit, 0, 1);
      const score = Math.round(18 * sizeConsistency + 20 * geometryScore + 38 * supportRatio
        + 5 * clamp(density, 0, 1) + 9 * residualScore + 10 * rectangleCheck.score);
      const center = { x: corners.reduce((sum, point) => sum + point.x, 0) / 4,
        y: corners.reduce((sum, point) => sum + point.y, 0) / 4 };
      // Preserve each detected outer square's bounding box alongside its
      // center, so the UI can require the complete square to sit inside its
      // corresponding on-screen alignment rectangle.
      const cornerBoxes = quad.map(point => ({
        x: (point.x - point.w / 2) / w,
        y: (point.y - point.h / 2) / h,
        w: point.w / w,
        h: point.h / h
      }));
      const stabilityPoints = pairs.map(pair => ({ index: pair.index, x: pair.x / w, y: pair.y / h }));
      if (score < 65) continue;
      candidates.push({ corners, cornerBoxes, center, score, ratio: Number(ratio.toFixed(3)),
        rectangularityScore: Number(rectangleCheck.score.toFixed(3)),
        areaRatio: Number(rectangleCheck.areaRatio.toFixed(4)),
        fiducialCount: pairs.length, supportCount, maxSupportResidual, stabilityPoints, pairs });
    }

  candidates.sort((a, b) => b.score - a.score);
  const unique = [];
  for (const candidate of candidates) {
    const duplicate = unique.some(existing => {
      const centerDistance = Math.hypot(candidate.center.x - existing.center.x, candidate.center.y - existing.center.y);
      const cornerDistance = candidate.corners.reduce((sum, point, index) => sum + Math.hypot(point.x - existing.corners[index].x, point.y - existing.corners[index].y), 0) / 4;
      return centerDistance < 0.012 && cornerDistance < 0.015;
    });
    if (!duplicate) unique.push(candidate);
    if (unique.length >= 8) break;
  }
  // Keep this diagnostic on the local array for the camera status message.
  unique.rectangleRejectedCount = rectangleRejectedCount;
  return unique;
}

function chooseSheetCandidate(candidates, selectedCenter = null) {
  if (!candidates.length) return { selected: null, ambiguous: false };
  if (selectedCenter && Number.isFinite(selectedCenter.x) && Number.isFinite(selectedCenter.y)) {
    const nearest = candidates.map(candidate => {
      const centerDistance = Math.hypot(candidate.center.x - selectedCenter.x, candidate.center.y - selectedCenter.y);
      const cornerDistance = Array.isArray(selectedCenter.corners) && selectedCenter.corners.length === 4
        ? candidate.corners.reduce((sum, point, index) => sum + Math.hypot(point.x - selectedCenter.corners[index].x, point.y - selectedCenter.corners[index].y), 0) / 4
        : 0;
      return { candidate, centerDistance, cornerDistance, d: centerDistance + cornerDistance * 0.65 };
    }).sort((a, b) => a.d - b.d)[0];
    const sameSheet = nearest && nearest.centerDistance <= 0.12
      && (!Array.isArray(selectedCenter.corners) || nearest.cornerDistance <= 0.085);
    return sameSheet
      ? { selected: nearest.candidate, ambiguous: false, manuallySelected: true }
      : { selected: null, ambiguous: false, selectedLost: true };
  }
  const first = candidates[0], second = candidates[1];
  const ambiguous = !!second && second.score >= Math.max(58, first.score - 12);
  return { selected: ambiguous ? null : first, ambiguous };
}

function warpToTemplate(input, pairs, profile = getTemplateProfile()) {
  const outW = profile.form.outW, outH = profile.form.outH;
  const SX = outW / profile.form.w, SY = outH / profile.form.h;
  const sourceNormalized = pairs.map(p => [p.templateX * SX / outW, p.templateY * SY / outH]);
  const destinationNormalized = pairs.map(p => [p.x / input.width, p.y / input.height]);
  const H = homographyFromMany(sourceNormalized, destinationNormalized);
  const src = input.data, inW = input.width, inH = input.height;
  const out = new ImageData(outW, outH);
  const dst = out.data;
  for (let y = 0; y < outH; y++) {
    const yn = y / outH;
    for (let x = 0; x < outW; x++) {
      const xn = x / outW;
      const den = H[6] * xn + H[7] * yn + 1;
      const sx = ((H[0] * xn + H[1] * yn + H[2]) / den) * inW;
      const sy = ((H[3] * xn + H[4] * yn + H[5]) / den) * inH;
      const di = (y * outW + x) * 4;
      if (sx < 0 || sy < 0 || sx >= inW - 1 || sy >= inH - 1) {
        dst[di] = dst[di + 1] = dst[di + 2] = 255; dst[di + 3] = 255; continue;
      }
      const x0 = sx | 0, y0 = sy | 0, dx = sx - x0, dy = sy - y0;
      const i00 = (y0 * inW + x0) * 4, i10 = i00 + 4, i01 = i00 + inW * 4, i11 = i01 + 4;
      for (let c = 0; c < 3; c++) {
        const a = src[i00 + c] * (1 - dx) + src[i10 + c] * dx;
        const b = src[i01 + c] * (1 - dx) + src[i11 + c] * dx;
        dst[di + c] = a * (1 - dy) + b * dy;
      }
      dst[di + 3] = 255;
    }
  }
  return out;
}

function getCameraGuideTargets(w, h, profile = getTemplateProfile()) {
  // Match the on-screen guide to the actual sheet fiducials. HTK markers sit
  // very close to the print edge, so a 90% guide was too inset and produced
  // false 0/4 corner matches even when all 10 markers were detected.
  const ratio = profile.form.w / profile.form.h;
  const guideScale = profile.cameraGuideScale || 0.90;
  const guideW = Math.min(w * guideScale, h * guideScale * ratio);
  const guideH = guideW / ratio;
  const left = (w - guideW) / 2, top = (h - guideH) / 2;
  const cornerMarkers = profile.outerMarkers.filter(m => m[2] != null).sort((a, b) => a[2] - b[2]);
  return cornerMarkers.map(([x, y]) => ({ x: left + guideW * x / profile.form.w, y: top + guideH * y / profile.form.h }));
}

function findLocalAnchorOffsets(warped, profile = getTemplateProfile()) {
  const g = grayscale(warped);
  const outputScale = profile.form.outW / 1100;
  const comps = connectedSquareComponents(g, warped.width, warped.height, 105, Math.max(1, Math.round(7 * outputScale)), Math.max(2, Math.round(23 * outputScale)))
    .filter(c => c.w <= 20 * outputScale && c.h <= 20 * outputScale);
  const offsets = [];
  const used = new Set();
  const groupCounts = { id: 0, p1: 0, p2: 0, p3: 0 };
  const SX = profile.form.outW / profile.form.w, SY = profile.form.outH / profile.form.h;
  for (const [nx, ny, zone] of profile.internalAnchors) {
    const ex = nx * SX, ey = ny * SY;
    let bestIndex = -1, bestD = Infinity;
    for (let i = 0; i < comps.length; i++) {
      if (used.has(i)) continue;
      const c = comps[i];
      const d = Math.hypot(c.x - ex, c.y - ey);
      if (d < bestD) { bestIndex = i; bestD = d; }
    }
    if (bestIndex >= 0 && bestD <= 12 * outputScale) {
      used.add(bestIndex);
      const best = comps[bestIndex];
      offsets.push({ x: ex, y: ey, dx: best.x - ex, dy: best.y - ey, zone });
      groupCounts[zone]++;
    }
  }
  return { gray: g, offsets, groupCounts };
}

function fitLine(points, xKey, yKey) {
  if (!points || points.length < 2) return null;
  const xs = points.map(p => p[xKey]), ys = points.map(p => p[yKey]);
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
  let numerator = 0, denominator = 0;
  for (let i = 0; i < xs.length; i++) {
    numerator += (xs[i] - meanX) * (ys[i] - meanY);
    denominator += (xs[i] - meanX) ** 2;
  }
  const slope = denominator > 1e-8 ? numerator / denominator : 0;
  return { slope, intercept: meanY - slope * meanX };
}

function estimateIdentityRowAdjustmentsFromAnchors(profile, offsets) {
  // BGD-TVL does not print the HTK side tick bars, but it has two internal
  // square anchors alongside the identity block. Use their measured residuals
  // to estimate a conservative linear row drift for the SBD/code rows.
  const points = (offsets || []).filter(item => item.zone === 'id')
    .sort((a, b) => a.y - b.y);
  if (points.length < 2 || Math.abs(points[points.length - 1].y - points[0].y) < 80) return null;
  const first = points[0], last = points[points.length - 1];
  const outputScale = profile.form.outW / 1100;
  const interpolate = (y, key) => {
    const t = clamp((y - first.y) / Math.max(1, last.y - first.y), 0, 1);
    const a = Number(first[key]) || 0, b = Number(last[key]) || 0;
    return clamp(a + (b - a) * t, -7 * outputScale, 7 * outputScale);
  };
  const SY = profile.form.outH / profile.form.h;
  return profile.idY.map(nativeY => {
    const y = nativeY * SY;
    return { dx: interpolate(y, 'dx'), dy: interpolate(y, 'dy') };
  });
}

function detectHTKIdentityTicks(gray, w, h, profile = getTemplateProfile()) {
  const spec = profile.identityTicks;
  if (!isHTKProfile(profile) || !spec) {
    return { rowAdjustments: null, detected: 0, total: 0, anchors: [] };
  }
  const SX = profile.form.outW / profile.form.w;
  const SY = profile.form.outH / profile.form.h;
  const outputScale = profile.form.outW / 1100;
  const expectedX = spec.x * SX;
  const halfX = Math.max(8, Math.round(spec.searchHalfWidth * SX));
  const halfY = Math.max(5, Math.round(spec.searchHalfHeight * SY));
  const x0 = clamp(Math.round(expectedX - halfX), 0, w - 2);
  const x1 = clamp(Math.round(expectedX + halfX), x0 + 1, w - 1);
  const fallbackThreshold = spec.threshold || 165;
  const minDark = Math.max(5, Math.round(spec.minRowDark * SX / (1100 / 2048)));
  const anchors = [];

  for (let tickIndex = 0; tickIndex < spec.y.length; tickIndex++) {
    const expectedY = spec.y[tickIndex] * SY;
    const y0 = clamp(Math.round(expectedY - halfY), 0, h - 2);
    const y1 = clamp(Math.round(expectedY + halfY), y0 + 1, h - 1);
    const rowScores = new Int16Array(y1 - y0 + 1);
    const rowThresholds = new Uint8Array(y1 - y0 + 1);
    let bestScore = 0, bestRow = -1;
    for (let y = y0; y <= y1; y++) {
      // Estimate the local paper level from the margins of the search window,
      // away from the expected horizontal bar. This adapts to shadows and
      // mild glare without interpreting a completely clipped bar as present.
      const offset = y * w;
      const marginWidth = Math.max(3, Math.round((x1 - x0 + 1) * 0.14));
      const margins = [];
      for (let x = x0; x < Math.min(x1 + 1, x0 + marginWidth); x++) margins.push(gray[offset + x]);
      for (let x = Math.max(x0, x1 - marginWidth + 1); x <= x1; x++) margins.push(gray[offset + x]);
      const localPaper = margins.length ? median(margins) : fallbackThreshold + 35;
      const threshold = clamp(Math.round(localPaper - Math.max(20, localPaper * 0.12)), 72, 222);
      rowThresholds[y - y0] = threshold;
      let score = 0;
      for (let x = x0; x <= x1; x++) if (gray[offset + x] < threshold) score++;
      rowScores[y - y0] = score;
      if (score > bestScore) { bestScore = score; bestRow = y; }
    }
    if (bestRow < 0 || bestScore < minDark) continue;

    // Use the full horizontal bar's vertical centroid, not its top edge.
    const rowCut = Math.max(3 * outputScale, bestScore * 0.42);
    let yWeight = 0, ySum = 0;
    for (let y = y0; y <= y1; y++) {
      const score = rowScores[y - y0];
      if (score >= rowCut && Math.abs(y - bestRow) <= 5 * outputScale) {
        const weight = Math.max(1, score - rowCut * 0.35);
        ySum += y * weight; yWeight += weight;
      }
    }
    if (!yWeight) continue;
    const centerY = ySum / yWeight;

    // Locate the bar's horizontal center from a narrow band around its center.
    const cy = Math.round(centerY);
    const colScores = new Int16Array(x1 - x0 + 1);
    let bestColScore = 0, bestCol = -1;
    for (let x = x0; x <= x1; x++) {
      let score = 0;
      for (let y = Math.max(y0, cy - Math.round(3 * outputScale)); y <= Math.min(y1, cy + Math.round(3 * outputScale)); y++) {
        if (gray[y * w + x] < rowThresholds[y - y0]) score++;
      }
      colScores[x - x0] = score;
      if (score > bestColScore) { bestColScore = score; bestCol = x; }
    }
    if (bestCol < 0 || bestColScore < Math.max(1.5, 1.8 * outputScale)) continue;
    const colCut = Math.max(2 * outputScale, bestColScore * 0.42);
    // Select the full contiguous horizontal stroke. Restricting around the
    // first maximum biases the center to the left because many bar pixels
    // share the same projection score.
    const runs = [];
    let runStart = -1;
    for (let x = x0; x <= x1 + 1; x++) {
      const on = x <= x1 && colScores[x - x0] >= colCut;
      if (on && runStart < 0) runStart = x;
      if (!on && runStart >= 0) {
        runs.push({ start: runStart, end: x - 1, length: x - runStart });
        runStart = -1;
      }
    }
    if (!runs.length) continue;
    runs.sort((a, b) => b.length - a.length || Math.abs((a.start + a.end) / 2 - expectedX) - Math.abs((b.start + b.end) / 2 - expectedX));
    const chosenRun = runs[0];
    let xWeight = 0, xSum = 0;
    for (let x = chosenRun.start; x <= chosenRun.end; x++) {
      const score = colScores[x - x0];
      const weight = Math.max(1, score - colCut * 0.35);
      xSum += x * weight; xWeight += weight;
    }
    if (!xWeight) continue;
    anchors.push({
      index: tickIndex,
      expectedX,
      expectedY,
      x: xSum / xWeight,
      y: centerY,
      strength: bestScore,
      confidence: clamp(bestScore / Math.max(1, (37 * SX)), 0, 1)
    });
  }

  const requiredAnchors = spec.minAnchors || 4;
  const anchorSpan = anchors.length > 1
    ? (Math.max(...anchors.map(a => a.expectedY)) - Math.min(...anchors.map(a => a.expectedY)))
      / Math.max(1, (spec.y[spec.y.length - 1] - spec.y[0]) * SY)
    : 0;
  if (anchors.length < requiredAnchors || anchorSpan < (spec.minSpanRatio || 0.46)) {
    return { rowAdjustments: null, detected: anchors.length, total: spec.y.length, anchors, anchorSpan };
  }

  // Fit the residual field from all usable ticks. This corrects the slight
  // row-wise shift/scale caused by paper curl and camera perspective in the
  // SBD/code area, while leaving all other HTK answer sections untouched.
  const ordered = [...anchors].sort((a, b) => a.expectedY - b.expectedY);
  const interpolateResidual = (targetY, field) => {
    let left = null, right = null;
    for (let i = 0; i < ordered.length; i++) {
      if (ordered[i].expectedY <= targetY) left = ordered[i];
      if (ordered[i].expectedY >= targetY) { right = ordered[i]; break; }
    }
    if (!left) { left = ordered[0]; right = ordered[1]; }
    else if (!right) { left = ordered[ordered.length - 2]; right = ordered[ordered.length - 1]; }
    if (!left || !right) return 0;
    const leftResidual = field === 'x' ? left.x - expectedX : left.y - left.expectedY;
    const rightResidual = field === 'x' ? right.x - expectedX : right.y - right.expectedY;
    if (left === right || Math.abs(right.expectedY - left.expectedY) < 1e-6) return leftResidual;
    const t = (targetY - left.expectedY) / (right.expectedY - left.expectedY);
    return leftResidual + (rightResidual - leftResidual) * t;
  };
  const rowAdjustments = profile.idY.map(nativeY => {
    const baseY = nativeY * SY;
    // Piecewise interpolation preserves local row-specific drift instead of
    // applying one global shift to all ten digit rows.
    return {
      dx: clamp(interpolateResidual(baseY, 'x'), -9 * outputScale, 9 * outputScale),
      dy: clamp(interpolateResidual(baseY, 'y'), -9 * outputScale, 9 * outputScale)
    };
  });
  return {
    rowAdjustments, detected: anchors.length, total: spec.y.length,
    anchors
  };
}

function localCorrection(x, y, offsets, zone = '', outputScale = 1) {
  if (!offsets.length) return [0, 0];
  const zoneOffsets = zone ? offsets.filter(o => o.zone === zone) : [];
  const pool = zoneOffsets.length ? zoneOffsets : offsets;
  const nearest = pool.map(o => ({ o, d2: (o.x - x) ** 2 + (o.y - y) ** 2 }))
    .sort((a, b) => a.d2 - b.d2).slice(0, Math.min(4, pool.length));
  let sx = 0, sy = 0, sw = 0;
  for (const item of nearest) {
    const weight = 1 / (item.d2 + 100 * outputScale * outputScale);
    sx += item.o.dx * weight; sy += item.o.dy * weight; sw += weight;
  }
  return [clamp(sx / Math.max(sw, 1e-9), -7 * outputScale, 7 * outputScale), clamp(sy / Math.max(sw, 1e-9), -7 * outputScale, 7 * outputScale)];
}

function ringEdgeScore(gray, w, h, x, y, radius) {
  let total = 0, count = 0;
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    const dx = Math.cos(a), dy = Math.sin(a);
    const x1 = Math.round(x + dx * (radius - 1.2)), y1 = Math.round(y + dy * (radius - 1.2));
    const x2 = Math.round(x + dx * (radius + 1.2)), y2 = Math.round(y + dy * (radius + 1.2));
    if (x1 < 1 || y1 < 1 || x2 >= w - 1 || y2 >= h - 1) continue;
    total += Math.abs(gray[y1 * w + x1] - gray[y2 * w + x2]); count++;
  }
  return count ? total / count : 0;
}

function fitLocalBackgroundPlane(samples) {
  if (!samples.length) return { intercept: 190, bx: 0, by: 0, noise: 8 };
  let active = samples.slice();
  let intercept = median(active.map(s => s.value)), bx = 0, by = 0, noise = 0;
  // The annulus is sampled around the complete bubble. A local plane follows
  // smooth shadow/illumination gradients; robust trimming prevents a few
  // printed pixels or nearby graphite specks from biasing the paper estimate.
  for (let pass = 0; pass < 2; pass++) {
    let sx2 = 0, sy2 = 0, sxv = 0, syv = 0;
    for (const sample of active) {
      sx2 += sample.dx * sample.dx;
      sy2 += sample.dy * sample.dy;
      sxv += sample.dx * (sample.value - intercept);
      syv += sample.dy * (sample.value - intercept);
    }
    bx = sx2 > 1 ? sxv / sx2 : 0;
    by = sy2 > 1 ? syv / sy2 : 0;
    intercept = median(active.map(s => s.value - bx * s.dx - by * s.dy));
    const residuals = active.map(s => s.value - (intercept + bx * s.dx + by * s.dy));
    const residualCenter = median(residuals);
    const deviations = residuals.map(v => Math.abs(v - residualCenter));
    noise = 1.4826 * median(deviations);
    if (pass === 0 && active.length >= 12) {
      const limit = Math.max(8, noise * 3.2);
      const filtered = active.filter((s, i) => deviations[i] <= limit);
      if (filtered.length >= 12 && filtered.length < active.length) active = filtered;
    }
  }
  return { intercept, bx: clamp(bx, -8, 8), by: clamp(by, -8, 8), noise: clamp(noise, 1, 28) };
}

function measureBubble(gray, w, h, nativeX, nativeY, offsets, zone = '', profile = getTemplateProfile(), extraOffset = null) {
  const SX = profile.form.outW / profile.form.w, SY = profile.form.outH / profile.form.h;
  const baseX = nativeX * SX, baseY = nativeY * SY;
  const outputScale = profile.form.outW / 1100;
  const [corrX, corrY] = localCorrection(baseX, baseY, offsets, zone, outputScale);
  const px = baseX + corrX + (extraOffset?.dx || 0), py = baseY + corrY + (extraOffset?.dy || 0);
  const radius = 8.7 * outputScale;
  const baseEdge = ringEdgeScore(gray, w, h, px, py, radius);
  let best = { x: px, y: py, edge: baseEdge };
  // Ring snapping is used only when a real edge peak is distinguishable from
  // noise. On a blurred/faded ring, retain the geometry-derived center rather
  // than chasing the largest random contrast inside the 7x7 search window.
  let peak = { x: px, y: py, edge: baseEdge };
  const snapWindow = Math.max(1, Math.round((zone === 'id' ? 5 : 3) * outputScale));
  for (let dy = -snapWindow; dy <= snapWindow; dy++) for (let dx = -snapWindow; dx <= snapWindow; dx++) {
    const edge = ringEdgeScore(gray, w, h, px + dx, py + dy, radius);
    if (edge > peak.edge) peak = { x: px + dx, y: py + dy, edge };
  }
  const snapGain = peak.edge - baseEdge;
  const identityZone = zone === 'id';
  if (peak.edge >= (identityZone ? 9.5 : 11) && (snapGain >= (identityZone ? 1.8 : 2.5) || baseEdge < (identityZone ? 9 : 8))) best = peak;
  const edgeConfidence = clamp((best.edge - 6) / 18, 0, 1);

  // Sample a complete annulus and estimate a local illumination plane. This
  // compensates for gradual shadows and multi-lamp brightness gradients even
  // when the whole local paper area is darker than the former fixed 90 floor.
  const bgSamples = [];
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const dx = Math.cos(a) * 11.1 * outputScale, dy = Math.sin(a) * 11.1 * outputScale;
    const x = Math.round(best.x + dx), y = Math.round(best.y + dy);
    if (x >= 0 && y >= 0 && x < w && y < h) bgSamples.push({ dx, dy, value: gray[y * w + x] });
  }
  const background = fitLocalBackgroundPlane(bgSamples);
  const bg = clamp(background.intercept, 35, 255);
  let sum = 0, darkCount = 0, strongCount = 0, n = 0, variance = 0, clippedCount = 0, glareCount = 0;
  const vals = [];
  const quadrants = [0, 0, 0, 0];
  const quadrantTotal = [0, 0, 0, 0];
  const r = 5.8 * outputScale;
  const sampleExtent = Math.ceil(r);
  for (let dy = -sampleExtent; dy <= sampleExtent; dy++) for (let dx = -sampleExtent; dx <= sampleExtent; dx++) {
    if (dx * dx + dy * dy > r * r) continue;
    const x = Math.round(best.x + dx), y = Math.round(best.y + dy);
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const pixel = gray[y * w + x];
    const localBg = clamp(background.intercept + background.bx * dx + background.by * dy, 35, 255);
    const denominator = Math.max(70, localBg);
    const val = clamp((localBg - pixel) / denominator, 0, 1);
    const noiseCut = clamp((background.noise * 2.6) / denominator, 0.10, 0.22);
    vals.push(val); sum += val; n++;
    const q = (dy < 0 ? 0 : 2) + (dx >= 0 ? 1 : 0);
    quadrantTotal[q]++;
    if (val > noiseCut) { darkCount++; quadrants[q]++; }
    if (val > Math.max(0.27, noiseCut * 1.8)) strongCount++;
    if (pixel >= 250) clippedCount++;
    if (pixel >= 245 && pixel - localBg >= 16) glareCount++;
  }
  const mean = n ? sum / n : 0;
  for (const v of vals) variance += (v - mean) ** 2;
  const texture = n ? Math.sqrt(variance / n) : 0;
  const coverage = n ? darkCount / n : 0;
  const strongCoverage = n ? strongCount / n : 0;
  const highlightFraction = n ? clippedCount / n : 0;
  const glareFraction = n ? glareCount / n : 0;
  const activeQuadrants = quadrants.filter((v, i) => v / Math.max(1, quadrantTotal[i]) >= 0.08).length;
  // Keep the historic score scale and 62/38 weighting; only improve the
  // underlying illumination normalization and locally adaptive ink mask.
  const score = mean * 0.62 + coverage * 0.38;
  return {
    x: best.x, y: best.y, score, mean, coverage, texture, edge: best.edge,
    edgeConfidence, snapGain, background: bg, backgroundNoise: background.noise,
    backgroundGradient: Math.hypot(background.bx, background.by) * outputScale,
    strongCoverage, highlightFraction, glareFraction, activeQuadrants
  };
}

function summarizeBubbleQuality(bubbles) {
  const items = (bubbles || []).filter(Boolean);
  if (!items.length) return { samples: 0, medianEdge: 0, weakEdgeFraction: 0, medianBackground: 0, backgroundRange: 0, clippedFraction: 0 };
  const edges = items.map(v => Number(v.edge) || 0);
  const backgrounds = items.map(v => Number(v.background) || 0).sort((a, b) => a - b);
  const clipped = items.map(v => Number(v.highlightFraction) || 0);
  const glare = items.map(v => Number(v.glareFraction) || 0).sort((a, b) => a - b);
  const gradients = items.map(v => Number(v.backgroundGradient) || 0).sort((a, b) => a - b);
  const noises = items.map(v => Number(v.backgroundNoise) || 0).sort((a, b) => a - b);
  const percentile = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.floor((a.length - 1) * q)))];
  return {
    samples: items.length,
    medianEdge: Number(median(edges).toFixed(1)),
    weakEdgeFraction: Number((edges.filter(v => v < 10).length / items.length).toFixed(3)),
    medianBackground: Number(median(backgrounds).toFixed(1)),
    medianBackgroundNoise: Number(median(noises).toFixed(1)),
    medianBackgroundGradient: Number(median(gradients).toFixed(2)),
    backgroundRange: Number((percentile(backgrounds, 0.9) - percentile(backgrounds, 0.1)).toFixed(1)),
    clippedFraction: Number((clipped.reduce((a, b) => a + b, 0) / clipped.length).toFixed(3)),
    glareP90: Number(percentile(glare, 0.9).toFixed(3))
  };
}

function findSeverelyUnclearZones(imageQuality) {
  // Evaluate SBD and exam-code grids independently so a poor patch in one
  // region does not hide which identity field needs a retake.
  const identityEntries = imageQuality?.identitySbd || imageQuality?.identityCode
    ? [['identitySbd', 'SBD'], ['identityCode', 'mã đề']]
    : [['identity', 'SBD/mã đề']];
  const entries = [...identityEntries, ['p1', 'Phần I'], ['p2', 'Phần II'], ['p3', 'Phần III']];
  return entries
    .filter(([key]) => {
      const q = imageQuality?.[key];
      return q?.samples >= 24 && q.medianEdge < 2.2
        && q.weakEdgeFraction >= 0.98 && q.medianBackgroundNoise >= 18;
    })
    .map(([, label]) => label);
}

function addImageQualityWarnings(warnings, imageQuality) {
  const identityEntries = imageQuality?.identitySbd || imageQuality?.identityCode
    ? [['identitySbd', 'SBD'], ['identityCode', 'mã đề']]
    : [['identity', 'SBD/mã đề']];
  const entries = [...identityEntries, ['p1', 'Phần I'], ['p2', 'Phần II'], ['p3', 'Phần III']];
  for (const [key, label] of entries) {
    const q = imageQuality?.[key];
    if (!q?.samples) continue;
    if (q.medianEdge < 6.5 && q.weakEdgeFraction >= 0.75) {
      addWarning(warnings, `${label}: viền ô in có tương phản thấp; các ô không chắc chắn sẽ được đánh dấu để rà soát.`);
    }
    if (q.medianBackgroundNoise > 15 && q.medianBackgroundGradient > 3.5) {
      addWarning(warnings, `${label}: nền có bóng/nhiễu cục bộ mạnh; cần rà soát các ô được đánh dấu vàng.`);
    }
    if (q.glareP90 > 0.20 || (q.medianBackground > 250 && q.clippedFraction > 0.82 && q.medianEdge < 10)) {
      addWarning(warnings, `${label}: có vùng lóa mạnh; nét chì nhạt tại vùng này có thể bị mất chi tiết.`);
    }
  }
}

// Very faint, sparse graphite after erasing is intentionally ignored rather
// than shown yellow. This also means a genuinely very light, tiny 2B mark can
// be missed; that trade-off follows the classroom pattern that students
// generally fill dark and very light fills are uncommon.
function isDiscardableLightGraphite(mark) {
  if (!mark) return false;
  const score = Number(mark.score) || 0;
  const coverage = Number(mark.coverage) || 0;
  const strongCoverage = Number(mark.strongCoverage) || 0;
  const activeQuadrants = Number(mark.activeQuadrants) || 0;
  return score >= 0.075 && score < 0.22
    && coverage < 0.11
    && strongCoverage < 0.012
    && activeQuadrants <= 1;
}

// Yellow is reserved for a visible, sparse graphite trace. Dust-like marks
// and very weak isolated 2B marks are filtered separately and do not produce
// a warning or enter answer construction.
function isLikelyErasureTrace(mark) {
  if (!mark) return false;
  const score = Number(mark.score) || 0;
  const coverage = Number(mark.coverage) || 0;
  const strongCoverage = Number(mark.strongCoverage) || 0;
  const activeQuadrants = Number(mark.activeQuadrants) || 0;
  return score >= 0.22 && score < 0.34
    && coverage >= 0.105 && coverage < 0.18
    && strongCoverage < 0.018
    && activeQuadrants <= 1;
}

// A second bubble becomes yellow only when there is strong evidence of a
// darker, well-formed current answer and the weaker bubble contains mostly
// low-intensity residual graphite. Small light 2B marks are not enough to
// trigger yellow. Yellow residue never enters answer construction/scoring.
function isClearlyWeakerResidual(strong, weak) {
  if (!strong || !weak) return false;
  const strongScore = Number(strong.score) || 0;
  const weakScore = Number(weak.score) || 0;
  const strongCoverage = Number(strong.coverage) || 0;
  const weakCoverage = Number(weak.coverage) || 0;
  const strongCore = Number(strong.strongCoverage) || 0;
  const weakCore = Number(weak.strongCoverage) || 0;
  const strongQuadrants = Number(strong.activeQuadrants) || 0;
  if (strongScore < 0.24 || strongCoverage < 0.10 || strongCore < 0.035 || strongQuadrants < 2) return false;
  if (weakScore < 0.20 || weakCoverage < 0.09) return false;
  // The secondary mark must have substantially less dark core than the
  // dominant mark; a broad, genuinely filled light 2B answer is not yellowed.
  if (weakCore > Math.max(0.018, strongCore * 0.50)) return false;
  const gap = strongScore - weakScore;
  const ratio = weakScore / Math.max(0.001, strongScore);
  return ratio <= 0.62 && gap >= Math.max(0.10, strongScore * 0.30);
}

function isComparableDoublePair(first, second, minRatio = 0.78) {
  if (!first || !second) return false;
  const firstScore = Number(first.score) || 0;
  const secondScore = Number(second.score) || 0;
  if (firstScore <= 0 || secondScore <= 0) return false;
  const scoreRatio = secondScore / firstScore;
  const coverageRatio = (Number(second.coverage) || 0) / Math.max(0.001, Number(first.coverage) || 0);
  const coreRatio = (Number(second.strongCoverage) || 0) / Math.max(0.001, Number(first.strongCoverage) || 0);
  return scoreRatio >= minRatio && coverageRatio >= 0.62 && coreRatio >= 0.38;
}

function rankBubbleEvidence(scores) {
  const ranked = scores.map((mark, i) => ({ ...mark, i }))
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
  const ignoredDust = ranked.filter(isDiscardableLightGraphite);
  const ignoredDustIndices = new Set(ignoredDust.map(mark => mark.i));
  const eligible = ranked.filter(mark => !ignoredDustIndices.has(mark.i));
  const traces = eligible.filter(isLikelyErasureTrace);
  const coherent = eligible.filter(mark => (Number(mark.score) || 0) >= 0.075 && !isLikelyErasureTrace(mark));
  const firstRaw = coherent[0] || null;
  const weakerResidues = firstRaw
    ? coherent.slice(1).filter(mark => isClearlyWeakerResidual(firstRaw, mark))
    : [];
  const residueMarks = [...traces, ...weakerResidues]
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
  const residueIndexSet = new Set(weakerResidues.map(mark => mark.i));
  const candidates = coherent.filter(mark => !residueIndexSet.has(mark.i));
  const empty = { score: 0, i: -1, coverage: 0, mean: 0, strongCoverage: 0, activeQuadrants: 0 };
  const first = candidates[0] || empty;
  const second = candidates[1] || empty;
  const residue = residueMarks[0] || null;
  return {
    first, second, trace: residue,
    traceOnly: residueMarks.length > 0 && candidates.length === 0,
    traceCount: residueMarks.length,
    weakerResidueCount: weakerResidues.length,
    ignoredDustCount: ignoredDust.length,
    residueIndices: residueMarks.map(mark => mark.i)
  };
}

// SBD and exam-code columns use a dedicated, more sensitive classifier.
// Keep its thresholds separate from answer bubbles so reducing yellow residue
// warnings in Parts I/II/III cannot make identity digits harder to read.
const IDENTITY_SENSITIVITY = Object.freeze({
  sbd: Object.freeze({
    minScore: 0.155, minContrast: 0.048, minMargin: 0.042,
    minCoverage: 0.055, minStrongCoverage: 0.007, minQuadrants: 2,
    candidateScore: 0.105, candidateContrast: 0.030, candidateCoverage: 0.035,
    doubleFirst: 0.205, doubleSecond: 0.155, doubleMargin: 0.060
  }),
  code: Object.freeze({
    minScore: 0.150, minContrast: 0.045, minMargin: 0.038,
    minCoverage: 0.052, minStrongCoverage: 0.006, minQuadrants: 2,
    candidateScore: 0.102, candidateContrast: 0.028, candidateCoverage: 0.034,
    doubleFirst: 0.200, doubleSecond: 0.152, doubleMargin: 0.058
  })
});

function isIdentityDiscardableDust(mark) {
  if (!mark) return false;
  const score = Number(mark.score) || 0;
  const coverage = Number(mark.coverage) || 0;
  const strongCoverage = Number(mark.strongCoverage) || 0;
  const activeQuadrants = Number(mark.activeQuadrants) || 0;
  // Identity grids are intentionally more sensitive than answer bubbles.
  // Only near-background specks are discarded; light but spatially distributed
  // 2B fills remain candidates for column-relative evaluation.
  return score < 0.095 && coverage < 0.035
    && strongCoverage < 0.004 && activeQuadrants <= 1;
}

function rankIdentityBubbleEvidence(scores) {
  const ranked = (scores || []).map((mark, i) => ({ ...mark, i }))
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
  const eligible = ranked.filter(mark => !isIdentityDiscardableDust(mark));
  const empty = { score: 0, i: -1, coverage: 0, mean: 0, strongCoverage: 0, activeQuadrants: 0 };
  return {
    first: eligible[0] || empty,
    second: eligible[1] || empty,
    ignoredDustCount: ranked.length - eligible.length
  };
}

function classifyIdentityDigitColumn(scores, region = 'sbd') {
  const cfg = IDENTITY_SENSITIVITY[region] || IDENTITY_SENSITIVITY.sbd;
  const ranked = rankIdentityBubbleEvidence(scores);
  const first = ranked.first, second = ranked.second;
  const values = (scores || []).map(s => Number(s?.score) || 0);
  const baseline = median(values);
  const noise = median(values.map(v => Math.abs(v - baseline)));
  const contrast = first.score - baseline;
  const margin = first.score - second.score;
  const coverage = Number(first.coverage) || 0;
  const strongCoverage = Number(first.strongCoverage) || 0;
  const activeQuadrants = Number(first.activeQuadrants) || 0;
  const spatialEvidence = activeQuadrants >= cfg.minQuadrants
    || strongCoverage >= cfg.minStrongCoverage;
  const double = first.score >= cfg.doubleFirst && second.score >= cfg.doubleSecond
    && margin < cfg.doubleMargin && isComparableDoublePair(first, second, 0.78);
  const selectedEvidence = first.score >= cfg.minScore
    && contrast >= Math.max(cfg.minContrast, noise * 1.55)
    && margin >= cfg.minMargin
    && coverage >= cfg.minCoverage
    && spatialEvidence;
  const candidateEvidence = first.score >= cfg.candidateScore
    && contrast >= Math.max(cfg.candidateContrast, noise * 1.35)
    && coverage >= cfg.candidateCoverage;
  let selected = null, candidate = null, status = 'EMPTY';
  if (double) {
    status = 'DOUBLE';
  } else if (selectedEvidence && (first.edgeConfidence ?? 1) >= 0.12) {
    selected = first.i;
    status = 'MARKED';
  } else if (candidateEvidence) {
    candidate = first.i;
    status = 'UNCERTAIN';
  }
  return {
    selected, candidate, status, top: first.score, second: second.score,
    margin, baseline, contrast, noise,
    topMean: first.mean, secondMean: second.mean,
    topCoverage: first.coverage, secondCoverage: second.coverage,
    confidence: first.score > 0
      ? clamp((contrast / Math.max(0.06, first.score)) * (margin / Math.max(0.06, first.score)), 0, 1) : 0,
    residueCandidate: null, residueOnly: false, identityRegion: region,
    sensitivity: cfg, ignoredDustCount: ranked.ignoredDustCount
  };
}

function classifyChoice(scores) {
  const ranked = rankBubbleEvidence(scores);
  const first = ranked.first, second = ranked.second;
  let status = 'EMPTY', selected = null, candidate = null;
  if (ranked.traceOnly) {
    status = 'RESIDUE';
    candidate = ranked.trace.i;
  } else if (first.score >= 0.075 && first.score < 0.48 && (first.edgeConfidence ?? 1) < 0.22) {
    status = 'UNCERTAIN';
    candidate = first.i;
  } else if (first.score >= 0.23 && second.score >= 0.20 && first.score - second.score < 0.13
      && isComparableDoublePair(first, second, 0.78)) {
    status = 'DOUBLE';
  } else if (first.score >= 0.23) {
    // Prefer the dominant mark; a weak secondary mark is ignored unless it
    // meets the stricter residual criteria above.
    selected = first.i;
    status = ranked.trace ? 'RESIDUE' : 'MARKED';
  } else if (first.score >= 0.17 && ranked.trace
      && (first.score - ranked.trace.score) >= 0.05 && first.coverage >= 0.07) {
    // A moderate 2B fill can still be accepted when it is clearly darker than
    // the residual trace in the same question; the residual stays warning-only.
    selected = first.i;
    status = 'RESIDUE';
  } else if (first.score >= 0.11) {
    status = 'UNCERTAIN';
    candidate = first.i;
  }
  return { selected, candidate, status, top: first.score, second: second.score,
    margin: first.score - second.score, residueCandidate: ranked.trace?.i ?? null,
    residueOnly: ranked.traceOnly };
}

function classifyDigitColumn(scores) {
  const ranked = rankBubbleEvidence(scores);
  const first = ranked.first, second = ranked.second;
  const values = scores.map(s => s.score);
  const baseline = median(values);
  const deviations = values.map(v => Math.abs(v - baseline));
  const noise = median(deviations);
  const contrast = first.score - baseline;
  const margin = first.score - second.score;
  const candidate = ranked.traceOnly ? ranked.trace.i :
    (first.score >= 0.075 && contrast >= Math.max(0.04, noise * 2.2) ? first.i : null);
  let selected = null, status = 'EMPTY';
  if (ranked.traceOnly) {
    status = 'RESIDUE';
  } else if (first.score >= 0.075 && first.score < 0.48 && (first.edgeConfidence ?? 1) < 0.22) {
    status = 'UNCERTAIN';
  } else if (first.score >= 0.22 && second.score >= 0.16 && margin < 0.075
      && isComparableDoublePair(first, second, 0.78)) {
    status = 'DOUBLE';
  } else if (first.score >= 0.17 && contrast >= 0.095 && (margin >= 0.055 || ranked.trace)) {
    selected = first.i;
    status = ranked.trace ? 'RESIDUE' : 'MARKED';
  } else if (first.score >= 0.11 && contrast >= 0.065 && (margin >= 0.04 || ranked.trace) && first.coverage >= 0.07) {
    selected = first.i;
    status = ranked.trace ? 'RESIDUE' : 'MARKED';
  } else if (candidate != null) {
    status = 'UNCERTAIN';
  }
  return { selected, candidate, status, top: first.score, second: second.score,
    margin, baseline, contrast, noise, secondRatio: first.score > 0 ? second.score / first.score : 0,
    topMean: first.mean, secondMean: second.mean,
    topCoverage: first.coverage, secondCoverage: second.coverage,
    confidence: first.score > 0 ? clamp((contrast / Math.max(0.08, first.score)) * (margin / Math.max(0.08, first.score)), 0, 1) : 0,
    residueCandidate: ranked.trace?.i ?? null, residueOnly: ranked.traceOnly };
}

// Classifier for the revised HTK identity grid. Its bubbles are blank
// (no digit glyph inside), so the ten alternatives can be scored against the
// per-column median/noise baseline. It intentionally ignores weak secondary
// signals caused by paper texture or nearby handwriting.
function classifyHTKNewIdentityColumn(scores, region = 'sbd') {
  // Blank-bubble HTK artwork benefits from the same regional sensitivity as
  // legacy identity grids, while retaining its own lower thresholds because
  // no printed digit glyph is inside these circles.
  const cfg = region === 'code'
    ? { ...IDENTITY_SENSITIVITY.code, minScore: 0.138, minContrast: 0.040, minMargin: 0.033,
        minCoverage: 0.047, minStrongCoverage: 0.005, candidateScore: 0.095,
        candidateContrast: 0.024, candidateCoverage: 0.030, doubleFirst: 0.185,
        doubleSecond: 0.140, doubleMargin: 0.060 }
    : { ...IDENTITY_SENSITIVITY.sbd, minScore: 0.142, minContrast: 0.042, minMargin: 0.035,
        minCoverage: 0.048, minStrongCoverage: 0.0055, candidateScore: 0.098,
        candidateContrast: 0.026, candidateCoverage: 0.031, doubleFirst: 0.190,
        doubleSecond: 0.145, doubleMargin: 0.062 };
  const ranked = rankIdentityBubbleEvidence(scores);
  const first = ranked.first, second = ranked.second;
  const values = (scores || []).map(s => Number(s?.score) || 0);
  const baseline = median(values);
  const noise = median(values.map(v => Math.abs(v - baseline)));
  const contrast = first.score - baseline;
  const margin = first.score - second.score;
  const coverage = Number(first.coverage) || 0;
  const strongCoverage = Number(first.strongCoverage) || 0;
  const activeQuadrants = Number(first.activeQuadrants) || 0;
  const spatialEvidence = activeQuadrants >= cfg.minQuadrants
    || strongCoverage >= cfg.minStrongCoverage;
  const double = first.score >= cfg.doubleFirst && second.score >= cfg.doubleSecond
    && margin < cfg.doubleMargin && isComparableDoublePair(first, second, 0.78);
  const selectedEvidence = first.score >= cfg.minScore
    && contrast >= Math.max(cfg.minContrast, noise * 1.50)
    && margin >= cfg.minMargin && coverage >= cfg.minCoverage && spatialEvidence;
  const candidateEvidence = first.score >= cfg.candidateScore
    && contrast >= Math.max(cfg.candidateContrast, noise * 1.30)
    && coverage >= cfg.candidateCoverage;
  let selected = null, candidate = null, status = 'EMPTY';
  if (double) {
    status = 'DOUBLE';
  } else if (selectedEvidence && (first.edgeConfidence ?? 1) >= 0.11) {
    selected = first.i;
    status = 'MARKED';
  } else if (candidateEvidence) {
    candidate = first.i;
    status = 'UNCERTAIN';
  }
  return {
    selected, candidate, status, top: first.score, second: second.score,
    margin, baseline, contrast, noise, secondRatio: first.score > 0 ? second.score / first.score : 0,
    topMean: first.mean, secondMean: second.mean,
    topCoverage: first.coverage, secondCoverage: second.coverage,
    confidence: first.score > 0
      ? clamp((contrast / Math.max(0.06, first.score)) * (margin / Math.max(0.06, first.score)), 0, 1) : 0,
    residueCandidate: null, residueOnly: false, identityRegion: region,
    sensitivity: cfg, ignoredDustCount: ranked.ignoredDustCount
  };
}

function readDigitColumns(gray, w, h, xs, ys, offsets, zone = 'id', classifier = classifyChoice, profile = getTemplateProfile(), rowAdjustments = null) {
  return xs.map(x => {
    const scores = ys.map((y, rowIndex) => measureBubble(gray, w, h, x, y, offsets, zone, profile, rowAdjustments?.[rowIndex] || null));
    const choice = classifier(scores);
    return { value: choice.selected == null ? null : String(choice.selected), ...choice, bubbles: scores };
  });
}

function scoreSingleGroup(gray, w, h, xs, y, offsets, zone = '', classifier = classifyChoice, profile = getTemplateProfile()) {
  const scores = xs.map(x => measureBubble(gray, w, h, x, y, offsets, zone, profile));
  return { ...classifier(scores), bubbles: scores };
}

// Part III: four unified vertical columns. Each column has one mutually
// exclusive choice: digit 0-9, or (where printed) a minus/comma symbol.
// Column 1: minus OR digit; column 2: comma-after-1-digit OR digit;
// column 3: comma-after-2-digits OR digit; column 4: digit only.
function decodeShortAnswerColumns(columns) {
  const active = columns.map((col, i) => ({ ...col, index: i }));
  // Only confirmed tokens (token) define the answer that can be scored.
  // Candidate tokens are displayed in yellow for review only and MUST NOT
  // extend the answer, fill a gap, or contribute a digit to the score.
  const confirmedOccupied = active.map((c, i) => c.token != null ? i : -1)
    .filter(i => i >= 0);
  const lastSelected = confirmedOccupied.length ? Math.max(...confirmedOccupied) : -1;
  const candidateOccupied = active.map((c, i) => c.token != null || c.candidateToken != null ? i : -1)
    .filter(i => i >= 0);
  const candidateLastSelected = candidateOccupied.length ? Math.max(...candidateOccupied) : -1;
  const activeColumns = lastSelected >= 0 ? active.slice(0, lastSelected + 1) : [];
  const hasGap = activeColumns.some(c => c.token == null);
  // Ambiguous/yellow candidates inside the confirmed answer span prevent
  // automatic scoring. Candidates after the last confirmed token are
  // warning-only; they remain visible in yellow but are excluded from score.
  const hasAmbiguous = activeColumns.some(c => ['DOUBLE', 'UNCERTAIN'].includes(c.status));
  const hasResidue = activeColumns.some(c => c.status === 'RESIDUE');
  const warningOnlyColumns = active.map((c, i) =>
    i > lastSelected && c.token == null && c.candidateToken != null &&
    ['DOUBLE', 'UNCERTAIN', 'RESIDUE'].includes(c.status) ? i : -1
  ).filter(i => i >= 0);
  const tokensByColumn = active.map(c => c.token ?? null);
  const candidateTokensByColumn = active.map(c => c.token ?? c.candidateToken ?? null);
  const residueTokensByColumn = active.map(c => c.residueCandidateToken ?? null);

  const validateTokens = (tokens) => {
    if (!tokens.length || tokens.length > 4 || tokens.some(t => t == null)) {
      return { valid: false, reason: 'cần tô liên tiếp từ 1 đến 4 cột' };
    }
    const compact = tokens.join('');
    const minusCount = tokens.filter(t => t === '-').length;
    const commaCount = tokens.filter(t => t === ',').length;
    const digitTokens = tokens.filter(t => /^[0-9]$/.test(String(t)));
    if (digitTokens.length < 1) return { valid: false, reason: 'cần có ít nhất một chữ số từ 0 đến 9' };
    if (minusCount > 1 || (minusCount && tokens[0] !== '-')) {
      return { valid: false, reason: 'dấu trừ chỉ được chọn ở cột thứ nhất' };
    }
    if (commaCount > 1) return { valid: false, reason: 'chỉ được chọn một dấu phẩy' };
    if (commaCount) {
      const commaIndex = tokens.indexOf(',');
      if (![1, 2].includes(commaIndex)) return { valid: false, reason: 'dấu phẩy chỉ được chọn ở cột thứ hai hoặc thứ ba' };
      const before = tokens.slice(0, commaIndex).filter(t => /^[0-9]$/.test(String(t))).length;
      const after = tokens.slice(commaIndex + 1).filter(t => /^[0-9]$/.test(String(t))).length;
      if (before < 1 || after < 1) return { valid: false, reason: 'dấu phẩy phải nằm giữa các chữ số' };
    }
    if (tokens.some((t, i) => t === '-' && i !== 0)) return { valid: false, reason: 'dấu trừ không đúng vị trí' };
    if (compact.length > 4) return { valid: false, reason: 'đáp án tối đa 4 ký tự' };
    return { valid: true, answer: compact };
  };

  let answer = '', invalidReason = '', candidateAnswer = '';
  if (hasAmbiguous) {
    invalidReason = 'có cột trong chuỗi đáp án chứa lựa chọn chưa rõ hoặc tô nhiều ô; cần xác nhận';
  } else if (hasGap) {
    invalidReason = 'có cột bị bỏ trống ở giữa chuỗi đáp án đã xác nhận';
  } else if (lastSelected >= 0) {
    const tokens = activeColumns.map(c => c.token);
    const checked = validateTokens(tokens);
    if (checked.valid) answer = checked.answer;
    else invalidReason = checked.reason;
  } else if (candidateLastSelected >= 0) {
    invalidReason = 'chỉ có ô ứng viên màu vàng, chưa có chữ số được xác nhận để tính điểm';
  }

  // Candidate answer is diagnostic only. It can help a teacher inspect an
  // uncertain column, but it is never copied into `answer` or score inputs.
  if (!answer && candidateLastSelected >= 0) {
    const candidateTokens = candidateTokensByColumn.slice(0, candidateLastSelected + 1);
    const candidateChecked = validateTokens(candidateTokens);
    if (candidateChecked.valid) candidateAnswer = candidateChecked.answer + (hasAmbiguous ? '?' : '');
  }

  let status = 'EMPTY';
  if (invalidReason) status = hasAmbiguous ? (activeColumns.some(c => c.status === 'DOUBLE') ? 'DOUBLE' : 'UNCERTAIN') : 'UNCERTAIN';
  else if (hasResidue || warningOnlyColumns.length) status = 'RESIDUE';
  else if (answer) status = 'MARKED';

  const digitsByColumn = active.map(c => c.token && /^[0-9]$/.test(c.token) ? c.token : null);
  const candidateDigitsByColumn = active.map(c => {
    const token = c.token ?? c.candidateToken;
    return token != null && /^[0-9]$/.test(token) ? token : null;
  });
  const digitStatuses = active.map(c => c.token && /^[0-9]$/.test(c.token) ? c.status :
    (c.token === '-' || c.token === ',' ? 'SPECIAL' : c.candidateToken === '-' || c.candidateToken === ',' ? c.status : c.status));
  const commaIndex = tokensByColumn.indexOf(',');
  return {
    answer, candidateAnswer, status, invalidReason, lastSelected, candidateLastSelected,
    warningOnlyColumns, yellowWarningOnly: warningOnlyColumns.length > 0,
    tokensByColumn, candidateTokensByColumn, residueTokensByColumn, columnStatuses: active.map(c => c.status),
    digits: digitsByColumn.filter(v => v != null).join(''),
    digitsByColumn, candidateDigitsByColumn, digitStatuses,
    digitConfidenceByColumn: active.map(c => Number((c.confidence || 0).toFixed(3))),
    digitScoreByColumn: active.map(c => Number((c.top || 0).toFixed(3))),
    signSelected: tokensByColumn[0] === '-', signStatus: active[0]?.status || 'EMPTY',
    signCandidate: candidateTokensByColumn[0] === '-' ? 0 : null,
    decimalSelected: commaIndex === 1 ? 0 : commaIndex === 2 ? 1 : null,
    decimalCandidate: candidateTokensByColumn.indexOf(',') === 1 ? 0 : candidateTokensByColumn.indexOf(',') === 2 ? 1 : null,
    decimalPosition: commaIndex < 0 ? null : tokensByColumn.slice(0, commaIndex).filter(t => /^[0-9]$/.test(String(t))).length,
    decimalStatus: commaIndex >= 0 ? active[commaIndex].status : active.slice(1, 3).find(c => c.candidateToken === ',')?.status || 'EMPTY',
    signScore: Number((active[0]?.top || 0).toFixed(3)),
    decimalScores: active.slice(1, 3).map(c => Number((c.specialScore || 0).toFixed(3)))
  };
}

function readShortAnswer(gray, w, h, xs, ys, offsets, profile = getTemplateProfile()) {
  const columns = xs.map((x, columnIndex) => {
    const digitScores = ys.map(y => measureBubble(gray, w, h, x, y, offsets, 'p3', profile));
    let special = null, specialToken = null, specialScore = null;
    if (columnIndex === 0) { special = measureBubble(gray, w, h, x, profile.p3MinusY, offsets, 'p3', profile); specialToken = '-'; }
    else if (columnIndex === 1 || columnIndex === 2) { special = measureBubble(gray, w, h, x, profile.p3CommaY, offsets, 'p3', profile); specialToken = ','; }
    const options = special ? [...digitScores, special] : digitScores;
    const choice = classifyDigitColumn(options);
    const tokenFor = index => index == null ? null : (special && index === 10 ? specialToken : String(index));
    specialScore = special?.score ?? null;
    return {
      token: tokenFor(choice.selected), candidateToken: tokenFor(choice.candidate),
      residueCandidateToken: tokenFor(choice.residueCandidate),
      status: choice.status, selectedIndex: choice.selected, candidateIndex: choice.candidate,
      top: choice.top, second: choice.second, margin: choice.margin,
      confidence: choice.confidence, baseline: choice.baseline, contrast: choice.contrast,
      digitScores, specialScore, specialToken, bubbles: options
    };
  });
  const decoded = decodeShortAnswerColumns(columns);
  decoded._bubbleQuality = columns.flatMap(column => column.bubbles || []);
  return decoded;
}

function p3ColumnOverlayMode(meta, columnIndex) {
  const tokens = meta?.tokensByColumn || [];
  const candidates = meta?.candidateTokensByColumn || [];
  const statuses = meta?.columnStatuses || [];
  const last = Number.isInteger(meta?.lastSelected) ? meta.lastSelected :
    tokens.reduce((lastIndex, value, i) => value == null ? lastIndex : i, -1);
  const token = tokens[columnIndex] ?? null;
  const candidate = candidates[columnIndex] ?? null;
  const status = statuses[columnIndex] || 'EMPTY';
  if (last < 0) return candidate != null && ['DOUBLE', 'UNCERTAIN', 'RESIDUE'].includes(status) ? 'CANDIDATE' : (columnIndex === 0 ? 'GAP' : 'UNUSED');
  if (columnIndex > last) return candidate != null && ['DOUBLE', 'UNCERTAIN', 'RESIDUE'].includes(status) ? 'CANDIDATE' : 'UNUSED';
  if (token != null) return 'ANSWER';
  if (candidate != null || ['DOUBLE', 'UNCERTAIN', 'RESIDUE'].includes(status)) return 'CANDIDATE';
  return 'GAP';
}

function p3BubbleOverlayColor(meta, columnIndex, optionToken) {
  const mode = p3ColumnOverlayMode(meta, columnIndex);
  if (mode === 'UNUSED') return null;
  const token = meta?.tokensByColumn?.[columnIndex] ?? null;
  const candidate = meta?.candidateTokensByColumn?.[columnIndex] ?? null;
  const residue = meta?.residueTokensByColumn?.[columnIndex] ?? null;
  if (residue != null && residue === optionToken) return '#e58a18';
  if (mode === 'ANSWER') return token === optionToken ? '#16834a' : '#aab5ae';
  if (mode === 'CANDIDATE') return candidate === optionToken ? '#e58a18' : '#aab5ae';
  return '#d74343';
}

function analyzeBlur(gray, w, h) {
  let sum = 0, sum2 = 0, n = 0;
  for (let y = 2; y < h - 2; y += 3) for (let x = 2; x < w - 2; x += 3) {
    const i = y * w + x;
    const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
    sum += lap; sum2 += lap * lap; n++;
  }
  const mean = sum / Math.max(1, n);
  return sum2 / Math.max(1, n) - mean * mean;
}

function pointInsideQuad(x, y, quad) {
  let inside = false;
  for (let i = 0, j = quad.length - 1; i < quad.length; j = i++) {
    const a = quad[i], b = quad[j];
    const crosses = ((a.y > y) !== (b.y > y))
      && (x < (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1e-9) + a.x);
    if (crosses) inside = !inside;
  }
  return inside;
}

function analyzeCaptureRegion(gray, w, h, quad) {
  if (!Array.isArray(quad) || quad.length !== 4) return { sharpness: 0, clippedFraction: 0, samples: 0 };
  const minX = clamp(Math.floor(Math.min(...quad.map(p => p.x))), 1, w - 2);
  const maxX = clamp(Math.ceil(Math.max(...quad.map(p => p.x))), minX + 1, w - 2);
  const minY = clamp(Math.floor(Math.min(...quad.map(p => p.y))), 1, h - 2);
  const maxY = clamp(Math.ceil(Math.max(...quad.map(p => p.y))), minY + 1, h - 2);
  let sum = 0, sum2 = 0, count = 0, clipped = 0;
  // A two-pixel stride keeps preview checks inexpensive while sampling the
  // identity grid itself instead of relying only on whole-page sharpness.
  for (let y = minY; y <= maxY; y += 2) for (let x = minX; x <= maxX; x += 2) {
    if (!pointInsideQuad(x, y, quad)) continue;
    const i = y * w + x;
    const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
    sum += lap; sum2 += lap * lap; count++;
    if (gray[i] >= 252) clipped++;
  }
  const mean = sum / Math.max(1, count);
  return {
    sharpness: count ? sum2 / count - mean * mean : 0,
    clippedFraction: count ? clipped / count : 0,
    samples: count
  };
}

function analyzeIdentityCaptureRegions(gray, w, h, profile, sheetCorners) {
  if (!Array.isArray(sheetCorners) || sheetCorners.length !== 4) return null;
  const markerTargets = profile.outerMarkers || [];
  if (!markerTargets.length || !profile.idY?.length) return null;
  const minX = Math.min(...markerTargets.map(m => m[0]));
  const maxX = Math.max(...markerTargets.map(m => m[0]));
  const minY = Math.min(...markerTargets.map(m => m[1]));
  const maxY = Math.max(...markerTargets.map(m => m[1]));
  const interpolate = (u, v) => {
    const [tl, tr, br, bl] = sheetCorners;
    return {
      x: ((1-u)*(1-v)*tl.x + u*(1-v)*tr.x + u*v*br.x + (1-u)*v*bl.x) * w,
      y: ((1-u)*(1-v)*tl.y + u*(1-v)*tr.y + u*v*br.y + (1-u)*v*bl.y) * h
    };
  };
  const region = (columns) => {
    if (!Array.isArray(columns) || !columns.length) return { sharpness: 0, clippedFraction: 0, samples: 0 };
    const padX = 24, padY = 24;
    const x0 = Math.min(...columns) - padX, x1 = Math.max(...columns) + padX;
    const y0 = profile.idY[0] - padY, y1 = profile.idY[profile.idY.length - 1] + padY;
    const quad = [
      interpolate((x0-minX)/(maxX-minX), (y0-minY)/(maxY-minY)),
      interpolate((x1-minX)/(maxX-minX), (y0-minY)/(maxY-minY)),
      interpolate((x1-minX)/(maxX-minX), (y1-minY)/(maxY-minY)),
      interpolate((x0-minX)/(maxX-minX), (y1-minY)/(maxY-minY))
    ];
    return analyzeCaptureRegion(gray, w, h, quad);
  };
  return { sbd: region(profile.idX), code: region(profile.codeX) };
}

function getCameraGeometryResult(bitmap, formType = 'BGD-TVL', selectedCenter = null) {
  const profile = getTemplateProfile(formType);
  // Camera is kept in the native orientation. Reuse this one grayscale image
  // and one adaptive component pass for both the fiducial count and sheet search.
  const frame = makeRotatedData(bitmap, 0, 720);
  const gray = grayscale(frame.image);
  const components = findPreselectionComponents(gray, frame.w, frame.h, profile);
  const candidates = findSheetCandidates(frame.image, profile, gray, components);
  const rectangleRejectedCount = Number(candidates.rectangleRejectedCount) || 0;
  const choice = chooseSheetCandidate(candidates, selectedCenter);
  const selected = choice.selected;
  const minFiducials = profile.cameraMinFiducials || 5;
  const enoughFiducials = !!selected && selected.fiducialCount >= minFiducials;
  const ratio = selected?.ratio || 0;
  const geometryOk = !!selected && !choice.ambiguous && !choice.selectedLost
    && enoughFiducials && selected.score >= 58 && ratio > 0.42 && ratio < 0.98;
  const leadingScore = candidates[0]?.score || 0;
  const contenders = candidates.filter(candidate => candidate.score >= leadingScore - 12).slice(0, 8);
  let reason;
  if (choice.ambiguous) reason = `Phát hiện ${contenders.length} phiếu có độ tin cậy gần nhau · chạm vào khung phiếu muốn chấm`;
  else if (choice.selectedLost) reason = 'Không còn thấy phiếu đã chọn · hãy chạm chọn lại một khung phiếu';
  else if (!selected && rectangleRejectedCount > 0) reason = 'Đã thấy các ô vuông nhưng 4 góc chưa tạo thành hình chữ nhật phiếu đủ lớn · hãy căn lại phiếu';
  else if (!selected) reason = 'Chưa nhận diện được phiếu có đủ 4 góc · hãy đặt trọn phiếu vào khung';
  else if (!enoughFiducials) reason = `Đã thấy đủ 4 góc nhưng chỉ nhận ${selected.fiducialCount}/${profile.outerMarkers.length} mốc · cần ít nhất ${minFiducials} mốc`;
  else if (!geometryOk) reason = 'Hình học phiếu chưa khớp mẫu · căn thẳng và đặt trọn phiếu vào khung';
  else reason = `Đã xác nhận đủ 4/4 góc · ${selected.fiducialCount}/${profile.outerMarkers.length} mốc · ${profile.label}`;
  const previewSharpness = Math.round(analyzeBlur(gray, frame.w, frame.h));
  const identityQuality = selected
    ? analyzeIdentityCaptureRegions(gray, frame.w, frame.h, profile, selected.corners)
    : null;
  return {
    ok: geometryOk, geometryOk, ambiguous: choice.ambiguous, selectedLost: !!choice.selectedLost,
    candidates: contenders.map((candidate, index) => ({ index, corners: candidate.corners,
      cornerBoxes: candidate.cornerBoxes, center: candidate.center,
      score: candidate.score, fiducialCount: candidate.fiducialCount })),
    selectedCandidate: selected ? { corners: selected.corners, cornerBoxes: selected.cornerBoxes,
      center: selected.center, score: selected.score, rectangularityScore: selected.rectangularityScore, areaRatio: selected.areaRatio, fiducialCount: selected.fiducialCount } : null,
    formType: profile.key, formLabel: profile.label, markerCount: components.length,
    rectangleRejectedCount,
    fiducialCount: selected?.fiducialCount || (candidates[0]?.fiducialCount || 0),
    expectedFiducials: profile.outerMarkers.length, minimumFiducials: minFiducials,
    orientation: 0, cornerMatches: selected ? [true, true, true, true] : [false, false, false, false],
    matchedCornerCount: selected ? 4 : 0, enoughCornersMatched: !!selected,
    stabilityPoints: selected?.stabilityPoints || null, ratio: Number(ratio.toFixed(3)),
    frameWidth: frame.w, frameHeight: frame.h, sharpness: previewSharpness,
    identityQuality, previewSharpness, reason
  };
}

function qualityForBitmap(bitmap, formType = 'BGD-TVL', selectedCenter = null) {
  // Preview sharpness is informational only. Autofocus can produce a soft
  // preview frame for one sampling instant; geometry tracking must continue.
  return getCameraGeometryResult(bitmap, formType, selectedCenter);
}

function captureQualityForBitmap(bitmap, formType = 'BGD-TVL', selectedCenter = null) {
  // This runs on a fresh bitmap copied from the native-resolution capture,
  // never on the live-preview bitmap. Geometry and sharpness are rechecked
  // immediately before the unchanged scan/scoring pipeline receives the image.
  const geometry = getCameraGeometryResult(bitmap, formType, selectedCenter);
  const blur = Number(geometry.sharpness) || 0;
  const sharpnessThreshold = 16;
  const sharpnessOk = blur > sharpnessThreshold;
  const ok = !!geometry.geometryOk && sharpnessOk;
  let reason = geometry.reason;
  if (geometry.geometryOk && !sharpnessOk) reason = `Đã nhận đúng 4 góc nhưng ảnh chụp chưa đủ nét (${Math.round(blur)}/${sharpnessThreshold}). Giữ máy chắc để camera lấy nét lại.`;
  else if (ok) reason = `Ảnh chụp đạt chất lượng · độ nét ${Math.round(blur)} · đủ 4/4 góc`;
  return { ...geometry, ok, geometryOk: geometry.geometryOk, sharpness: Math.round(blur),
    sharpnessOk, sharpnessThreshold, reason };
}

function addWarning(warnings, message) {
  if (!warnings.includes(message)) warnings.push(message);
}

function normalizeActiveCounts(input = {}) {
  const number = (value, fallback, maximum) => {
    const n = Number(value);
    return Number.isFinite(n) ? clamp(Math.round(n), 0, maximum) : fallback;
  };
  return {
    p1: number(input.p1, 40, 40),
    p2: number(input.p2, 8, 8),
    p3: number(input.p3, 6, 6)
  };
}

async function scanBitmap(bitmap, preferredOrientation = null, requestedCounts = null, requestedAnswerKeys = null, formType = 'BGD-TVL', selectedCandidate = null, readSbd = true, onRecognized = null) {
  const scanStartedAt = performance.now();
  const profile = getTemplateProfile(formType);
  const activeCounts = normalizeActiveCounts(requestedCounts || {});
  // A camera capture explicitly passes 0 and is never rotated. Uploaded image
  // batches without a preferred orientation retain automatic orientation
  // detection so files from scanners/phones remain convenient to import.
  const angles = preferredOrientation === 0
    ? [0]
    : Number.isInteger(preferredOrientation) && [90, 180, 270].includes(Number(preferredOrientation))
      ? [Number(preferredOrientation)]
      : [0, 90, 180, 270];
  // Cap the source-side analysis at 1800 px; smaller originals stay native.
  const best = chooseOrientation(bitmap, 1800, angles, profile);
  const warnings = [];
  const minimumFiducials = profile.cameraMinFiducials || 5;
  const candidateSet = findSheetCandidates(best.image, profile);
  let choice;
  if (selectedCandidate?.corners?.length === 4) {
    const normalizedCorners = selectedCandidate.corners.map(p => ({ x: Number(p.x), y: Number(p.y) }));
    const selectedCenter = {
      x: normalizedCorners.reduce((sum, p) => sum + p.x, 0) / 4,
      y: normalizedCorners.reduce((sum, p) => sum + p.y, 0) / 4,
      corners: normalizedCorners
    };
    choice = chooseSheetCandidate(candidateSet, selectedCenter);
  } else {
    choice = chooseSheetCandidate(candidateSet, null);
  }
  if (choice.ambiguous) {
    addWarning(warnings, `Ảnh có ${candidateSet.length} phiếu ứng viên với độ tin cậy gần nhau. Hãy chọn một phiếu trên màn hình camera hoặc chụp riêng từng phiếu.`);
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: 0, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null };
  }
  if (choice.selectedLost) {
    addWarning(warnings, 'Phiếu đã chọn không còn khớp với ảnh chụp cuối cùng. Vui lòng căn lại phiếu và chụp lại.');
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: 0, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null };
  }
  if (!choice.selected) {
    addWarning(warnings, 'Không tìm được một phiếu có đủ 4 góc và các mốc định vị cần thiết. Không chấm để tránh ghép nhầm góc từ nhiều phiếu.');
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: 0, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null };
  }
  const fiducials = choice.selected.pairs;
  if (fiducials.length < minimumFiducials) {
    addWarning(warnings, `Chỉ nhận diện được ${fiducials.length}/${profile.outerMarkers.length} mốc định vị ngoài; cần ít nhất ${minimumFiducials}.`);
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null };
  }
  const cornerHits = new Set(fiducials.filter(p => p.corner != null).map(p => p.corner));
  if (cornerHits.size !== 4) {
    addWarning(warnings, `Phiếu chưa thấy đủ 4/4 góc (hiện ${cornerHits.size}/4). Không chấm để tránh ghép nhầm góc từ nhiều phiếu.`);
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null };
  }
  let warped;
  try { warped = warpToTemplate(best.image, fiducials, profile); }
  catch (err) {
    addWarning(warnings, 'Không hiệu chỉnh được phối cảnh từ các mốc vuông: ' + err.message);
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null };
  }
  const { gray, offsets, groupCounts } = findLocalAnchorOffsets(warped, profile);
  const w = warped.width, h = warped.height;
  if (profile.localAnchorMinimum > 0) {
    if (offsets.length < profile.localAnchorMinimum) addWarning(warnings, 'Ít ô vuông neo bên trong được nhận diện; cần kiểm tra tọa độ các phần.');
    for (const [zone, label] of [['id', 'SBD/mã đề'], ['p1', 'Phần I'], ['p2', 'Phần II'], ['p3', 'Phần III']]) {
      if ((groupCounts[zone] || 0) < (zone === 'id' ? 1 : 3)) addWarning(warnings, `Thiếu mốc neo nội bộ tại ${label}; độ tin cậy định vị vùng giảm.`);
    }
  }

  // BGD-HTK only: use the 11 dedicated black horizontal guide bars beside
  // the identity grids to refine per-row SBD/code bubble centers. BGD-TVL
  // uses its two nearby internal square anchors for a conservative row drift.
  const identityGuides = detectHTKIdentityTicks(gray, w, h, profile);
  const htkProfile = isHTKProfile(profile);
  const tvlIdentityAdjustments = !htkProfile
    ? estimateIdentityRowAdjustmentsFromAnchors(profile, offsets) : null;
  const identityRowAdjustments = htkProfile
    ? identityGuides.rowAdjustments
    : tvlIdentityAdjustments;
  const identityAdjustmentSource = htkProfile
    ? (identityRowAdjustments ? 'adaptive-htk-ticks' : 'homography-fallback')
    : (identityRowAdjustments ? 'tvl-internal-anchors' : 'homography-fallback');
  if (htkProfile && !identityRowAdjustments) {
    addWarning(warnings, `Chỉ nhận diện được ${identityGuides.detected}/${identityGuides.total} vạch căn SBD/mã đề hoặc các vạch phân bố chưa đủ rộng; vùng số đang dùng tọa độ chuẩn, cần kiểm tra kỹ SBD và mã đề.`);
  }
  // When SBD scanning is disabled, skip only the SBD grid. Exam-code reading
  // remains mandatory and all answer-area recognition follows the same path.
  const identityClassifierFor = region => profile.identityReadMode === 'blank-bubble-grid'
    ? scores => classifyHTKNewIdentityColumn(scores, region)
    : scores => classifyIdentityDigitColumn(scores, region);
  const sbdDigits = readSbd
    ? readDigitColumns(gray, w, h, profile.idX, profile.idY, offsets, 'id', identityClassifierFor('sbd'), profile, identityRowAdjustments)
    : [];
  const codeDigits = readDigitColumns(gray, w, h, profile.codeX, profile.idY, offsets, 'id', identityClassifierFor('code'), profile, identityRowAdjustments);
  const identityQualityPrecheck = {
    identitySbd: summarizeBubbleQuality((readSbd ? sbdDigits : []).flatMap(d => d.bubbles || [])),
    identityCode: summarizeBubbleQuality(codeDigits.flatMap(d => d.bubbles || []))
  };
  const severeIdentityZones = findSeverelyUnclearZones(identityQualityPrecheck);
  if (severeIdentityZones.length) {
    addWarning(warnings, `Vùng ${severeIdentityZones.join(', ')} quá mờ để tự xác nhận; app sẽ giữ phần trả lời và yêu cầu giáo viên nhập lại thông tin định danh.`);
  }
  if (severeIdentityZones.includes('SBD')) {
    for (const digit of sbdDigits) { digit.value = null; digit.selected = null; digit.status = 'UNCERTAIN'; }
  }
  if (severeIdentityZones.includes('mã đề')) {
    for (const digit of codeDigits) { digit.value = null; digit.selected = null; digit.status = 'UNCERTAIN'; }
  }
  const sbd = readSbd ? sbdDigits.map(d => d.value == null ? '?' : d.value).join('') : '';
  const examCode = codeDigits.map(d => d.value == null ? '?' : d.value).join('');
  const identitySbdBubbleScores = (readSbd ? sbdDigits : []).flatMap(d => d.bubbles || []);
  const identityCodeBubbleScores = codeDigits.flatMap(d => d.bubbles || []);
  const identityBubbleScores = [...identitySbdBubbleScores, ...identityCodeBubbleScores];
  const p1BubbleScores = [], p2BubbleScores = [], p3BubbleScores = [];
  if (readSbd && (!/^[0-9]{8}$/.test(sbd) || sbdDigits.some(d => ['DOUBLE', 'UNCERTAIN'].includes(d.status)))) addWarning(warnings, 'Số báo danh chưa đủ 8 số, có ô chưa đọc rõ hoặc tô nhiều đáp án.');
  if (!/^[0-9]{4}$/.test(examCode) || codeDigits.some(d => ['DOUBLE', 'UNCERTAIN'].includes(d.status))) addWarning(warnings, 'Mã đề chưa đủ 4 số, có ô chưa đọc rõ hoặc tô nhiều đáp án.');
  if (readSbd && sbdDigits.some(d => d.status === 'RESIDUE')) addWarning(warnings, sbdDigits.some(d => d.status === 'RESIDUE' && d.selected == null) ? 'SBD có cột chỉ còn dấu chì mờ/có thể là vết tẩy; cột đó không được tự chọn, cần kiểm tra lại.' : 'SBD có cột còn dấu vết tẩy bên cạnh chữ số đã chọn; cần kiểm tra lại.');
  if (codeDigits.some(d => d.status === 'RESIDUE')) addWarning(warnings, codeDigits.some(d => d.status === 'RESIDUE' && d.selected == null) ? 'Mã đề có cột chỉ còn dấu chì mờ/có thể là vết tẩy; cột đó không được tự chọn, cần kiểm tra lại.' : 'Mã đề có cột còn dấu vết tẩy bên cạnh chữ số đã chọn; cần kiểm tra lại.');

  const p1 = [], p1Status = [], p1ResidueCandidates = [];
  for (let q = 0; q < 40; q++) {
    if (q >= activeCounts.p1) { p1.push(null); p1Status.push('UNUSED'); p1ResidueCandidates.push(null); continue; }
    const block = Math.floor(q / 10), row = q % 10;
    const g = scoreSingleGroup(gray, w, h, profile.p1X[block], profile.p1Y[row], offsets, 'p1', classifyChoice, profile);
    p1BubbleScores.push(...g.bubbles);
    p1.push(g.selected == null ? null : 'ABCD'[g.selected]);
    p1Status.push(g.status);
    p1ResidueCandidates.push(g.residueCandidate ?? null);
    if (g.status === 'RESIDUE') addWarning(warnings, g.selected == null ? `Phần I câu ${q + 1}: chỉ còn dấu chì mờ/có thể là vết tẩy; không tự tính là đáp án.` : `Phần I câu ${q + 1}: có dấu vết tẩy ở lựa chọn khác; đáp án đậm/rõ hơn được giữ lại.`);
    if (g.status === 'DOUBLE' || g.status === 'UNCERTAIN') addWarning(warnings, `Phần I câu ${q + 1}: cần xác nhận lại lựa chọn.`);
  }

  const p2 = [], p2Status = [], p2ResidueCandidates = [];
  for (let q = 0; q < 8; q++) {
    if (q >= activeCounts.p2) { p2.push(Array(4).fill(null)); p2Status.push(Array(4).fill('UNUSED')); p2ResidueCandidates.push(Array(4).fill(null)); continue; }
    const rowAnswers = [], rowStates = [], rowResidues = [];
    for (let part = 0; part < 4; part++) {
      const g = scoreSingleGroup(gray, w, h, profile.p2X[q], profile.p2Y[part], offsets, 'p2', classifyChoice, profile);
      p2BubbleScores.push(...g.bubbles);
      rowAnswers.push(g.selected == null ? null : g.selected === 0);
      rowStates.push(g.status);
      rowResidues.push(g.residueCandidate ?? null);
      if (g.status === 'RESIDUE') addWarning(warnings, g.selected == null ? `Phần II câu ${q + 1}${'abcd'[part]}: chỉ còn dấu chì mờ/có thể là vết tẩy; không tự tính là đáp án.` : `Phần II câu ${q + 1}${'abcd'[part]}: có dấu vết tẩy ở lựa chọn khác; dấu rõ hơn được giữ lại.`);
      if (g.status === 'DOUBLE' || g.status === 'UNCERTAIN') addWarning(warnings, `Phần II câu ${q + 1}${'abcd'[part]}: cần xác nhận Đúng/Sai.`);
    }
    p2.push(rowAnswers); p2Status.push(rowStates); p2ResidueCandidates.push(rowResidues);
  }

  const p3 = [], p3Status = [], p3Meta = [];
  for (let q = 0; q < 6; q++) {
    if (q >= activeCounts.p3) { p3.push(''); p3Status.push('UNUSED'); p3Meta.push(null); continue; }
    const decoded = readShortAnswer(gray, w, h, profile.p3X[q], profile.p3Y, offsets, profile);
    p3BubbleScores.push(...(decoded._bubbleQuality || []));
    delete decoded._bubbleQuality;
    p3.push(decoded.answer);
    p3Status.push(decoded.status);
    p3Meta.push(decoded);
    if (decoded.status === 'RESIDUE') {
      if (decoded.warningOnlyColumns?.length) {
        const columnsText = decoded.warningOnlyColumns.map(i => i + 1).join(', ');
        addWarning(warnings, `Phần III câu ${q + 1}: có ô ứng viên màu vàng ở cột ${columnsText}; chỉ để cảnh báo, không tham gia ghép đáp án hoặc tính điểm.`);
      } else addWarning(warnings, `Phần III câu ${q + 1}: có dấu vết tẩy ở cột đã xác nhận, cần rà soát.`);
    }
    if (decoded.status === 'DOUBLE' || decoded.status === 'UNCERTAIN') {
      addWarning(warnings, `Phần III câu ${q + 1}: ${decoded.invalidReason || 'cần xác nhận đáp án ngắn.'}`);
    }
  }

  const imageQuality = {
    // Keep aggregate identity quality for compatibility, while preserving
    // separate SBD and exam-code diagnostics and warning decisions.
    identity: summarizeBubbleQuality(identityBubbleScores),
    identitySbd: summarizeBubbleQuality(identitySbdBubbleScores),
    identityCode: summarizeBubbleQuality(identityCodeBubbleScores),
    p1: summarizeBubbleQuality(p1BubbleScores),
    p2: summarizeBubbleQuality(p2BubbleScores),
    p3: summarizeBubbleQuality(p3BubbleScores)
  };
  addImageQualityWarnings(warnings, imageQuality);
  const severelyUnclearZones = findSeverelyUnclearZones(imageQuality);
  const severeAnswerZones = severelyUnclearZones.filter(zone => zone !== 'SBD' && zone !== 'mã đề');
  // Identity-only blur/glare is kept separate from answer-zone quality.
  // Digits that remain uncertain are returned with UNCERTAIN states; the main
  // thread refuses the scan and asks the teacher to reposition/re-scan. No
  // manual identity override is offered. Severe blur in answer zones remains
  // a hard refusal.
  if (severeAnswerZones.length) {
    const reason = `Ảnh chưa đủ rõ tại ${severeAnswerZones.join(', ')} (viền ô quá mờ/tương phản thấp). Chấm TN chưa chấm và không lưu kết quả; hãy giữ máy chắc, lấy nét lại, tăng ánh sáng tản đều và tránh bóng che phiếu.`;
    addWarning(warnings, reason);
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length,
      orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null,
      diagnostics: { imageQuality, sharpness: Math.round(analyzeBlur(gray, w, h)) } };
  }
  const answers = { sbd, examCode, p1, p1Status, p1ResidueCandidates, p2, p2Status, p2ResidueCandidates, p3, p3Status, p3Meta,
    idStates: { sbd: sbdDigits.map(d => d.status), code: codeDigits.map(d => d.status) },
    diagnostics: { markerCount: best.markers.length, outerFiducials: fiducials.length, localAnchors: offsets.length, localAnchorGroups: groupCounts, identityGuideBars: identityGuides.detected, identityGuideBarsExpected: identityGuides.total, identityGridRefined: !!identityRowAdjustments, identityAdjustmentSource, severeIdentityZones, identityRowAdjustments: identityRowAdjustments || null, identityReadMode: profile.identityReadMode || 'legacy-printed-digit', identitySbdColumns: sbdDigits.map(d => ({ value: d.value, status: d.status, top: d.top, second: d.second, margin: d.margin, baseline: d.baseline, contrast: d.contrast, confidence: d.confidence })), identityCodeColumns: codeDigits.map(d => ({ value: d.value, status: d.status, top: d.top, second: d.second, margin: d.margin, baseline: d.baseline, contrast: d.contrast, confidence: d.confidence })), imageQuality, activeCounts, orientation: best.angle, sharpness: Math.round(analyzeBlur(gray, w, h)) } };
  const recognitionMs = performance.now() - scanStartedAt;
  const recognizedResult = { valid: true, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers,
    perf: { recognitionMs } };
  // Send the decoded answers before the more expensive overlay rendering and
  // image encoding. The main thread can score and show the result while this
  // worker continues preparing the annotated images.
  if (typeof onRecognized === 'function') onRecognized(recognizedResult);
  const expectedKey = requestedAnswerKeys && requestedAnswerKeys[examCode] ? requestedAnswerKeys[examCode] : null;

  const overlayRenderStartedAt = performance.now();
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.putImageData(warped, 0, 0);
  const SX = profile.form.outW / profile.form.w, SY = profile.form.outH / profile.form.h;
  const outputScale = profile.form.outW / 1100;
  const drawBubble = (x, y, color, r = 10) => {
    ctx.beginPath(); ctx.arc(x * SX, y * SY, r * outputScale, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 2.3 * outputScale; ctx.stroke();
  };
  const drawWrongX = (x, y, r = 7.2) => {
    ctx.save();
    ctx.strokeStyle = '#8b35c9'; ctx.lineWidth = 3.2 * outputScale; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo((x - r) * SX, (y - r) * SY); ctx.lineTo((x + r) * SX, (y + r) * SY);
    ctx.moveTo((x + r) * SX, (y - r) * SY); ctx.lineTo((x - r) * SX, (y + r) * SY);
    ctx.stroke(); ctx.restore();
  };
  const expectedTrue = value => ['Đ', 'D', 'TRUE', 'T', '1'].includes(String(value ?? '').trim().toUpperCase());
  const parseComparable = value => {
    const raw = String(value ?? '').trim().replace(/[−–—﹣]/g, '-').replace(/,/g, '.').replace(/\s/g, '');
    if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return null;
    const number = Number(raw);
    return Number.isFinite(number) ? number : null;
  };
  // Only the selected bubble is green; other alternatives stay neutral.
  const colorFor = status => status === 'RESIDUE' || status === 'UNCERTAIN' ? '#e58a18'
    : status === 'MARKED' ? '#aab5ae' : '#d74343';
  // Light-blue square ticks show where the internal printed anchors were
  // detected and used for block-specific local correction.
  ctx.save();
  ctx.strokeStyle = '#1687d9'; ctx.lineWidth = 2 * outputScale;
  for (const anchor of offsets) {
    const ax = anchor.x + anchor.dx, ay = anchor.y + anchor.dy;
    ctx.strokeRect(ax - 4.5 * outputScale, ay - 4.5 * outputScale, 9 * outputScale, 9 * outputScale);
  }
  ctx.restore();
  if (readSbd) {
    for (let col = 0; col < sbdDigits.length; col++) {
      for (let digit = 0; digit < 10; digit++) {
        const state = sbdDigits[col];
        const selected = state.selected === digit && state.selected != null;
        const isResidue = state.residueCandidate === digit;
        const color = isResidue ? '#e58a18' : selected ? '#16834a'
          : state.status === 'UNCERTAIN' || state.status === 'DOUBLE' ? '#e58a18' : '#aab5ae';
        drawBubble(profile.idX[col], profile.idY[digit], color, 7.5);
      }
    }
  }
  for (let col = 0; col < codeDigits.length; col++) {
    for (let digit = 0; digit < 10; digit++) {
      const state = codeDigits[col];
      const selected = state.selected === digit && state.selected != null;
      const isResidue = state.residueCandidate === digit;
      const color = isResidue ? '#e58a18' : selected ? '#16834a'
        : state.status === 'UNCERTAIN' || state.status === 'DOUBLE' ? '#e58a18' : '#aab5ae';
      drawBubble(profile.codeX[col], profile.idY[digit], color, 7.5);
    }
  }
  for (let q = 0; q < activeCounts.p1; q++) {
    const b = Math.floor(q / 10), r = q % 10;
    for (let c = 0; c < 4; c++) {
      const selected = p1[q] === 'ABCD'[c] && p1[q] != null;
      const residue = p1ResidueCandidates[q] === c;
      const color = residue ? '#e58a18' : selected ? '#16834a'
        : ['DOUBLE', 'UNCERTAIN'].includes(p1Status[q]) ? '#e58a18' : '#aab5ae';
      drawBubble(profile.p1X[b][c], profile.p1Y[r], color, 10);
    }
    const expected = String(expectedKey?.p1?.[q] ?? '').trim().toUpperCase();
    const selected = String(p1[q] ?? '').toUpperCase();
    if (selected && /^[ABCD]$/.test(expected) && selected !== expected) drawWrongX(profile.p1X[b]['ABCD'.indexOf(selected)], profile.p1Y[r]);
  }
  for (let q = 0; q < activeCounts.p2; q++) for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
    const st = p2Status[q][r];
    const selected = p2[q][r] != null && (p2[q][r] === (c === 0));
    const residue = p2ResidueCandidates[q][r] === c;
    const color = residue ? '#e58a18' : selected ? '#16834a'
      : ['DOUBLE', 'UNCERTAIN'].includes(st) ? '#e58a18' : '#aab5ae';
    drawBubble(profile.p2X[q][c], profile.p2Y[r], color, 10);
  }
  if (expectedKey) {
    for (let q = 0; q < activeCounts.p2; q++) for (let r = 0; r < 4; r++) {
      const expected = String(expectedKey.p2?.[q]?.[r] ?? '').trim().toUpperCase();
      const got = p2[q]?.[r];
      if (got == null || !['Đ', 'D', 'S', 'SAI', 'TRUE', 'FALSE', '1', '0'].includes(expected)) continue;
      const correct = expectedTrue(expected);
      if (got !== correct) drawWrongX(profile.p2X[q][got ? 0 : 1], profile.p2Y[r]);
    }
  }
  for (let q = 0; q < activeCounts.p3; q++) {
    const meta = p3Meta[q];
    for (let c = 0; c < 4; c++) {
      const mode = p3ColumnOverlayMode(meta, c);
      if (mode === 'UNUSED') continue;
      for (let r = 0; r < 10; r++) {
        const color = p3BubbleOverlayColor(meta, c, String(r));
        drawBubble(profile.p3X[q][c], profile.p3Y[r], color || '#aab5ae', 9.5);
      }
      const specialY = c === 0 ? profile.p3MinusY : (c === 1 || c === 2 ? profile.p3CommaY : null);
      const specialToken = c === 0 ? '-' : (c === 1 || c === 2 ? ',' : null);
      if (specialY != null) {
        const color = p3BubbleOverlayColor(meta, c, specialToken);
        drawBubble(profile.p3X[q][c], specialY, color || '#aab5ae', 9.5);
      }
    }
    const expected = parseComparable(expectedKey?.p3?.[q]);
    const got = parseComparable(p3[q]);
    if (expected != null && got != null && Math.abs(expected - got) > 1e-8) {
      const tokens = meta?.tokensByColumn || [];
      tokens.forEach((token, c) => {
        if (token == null) return;
        if (/^[0-9]$/.test(String(token))) drawWrongX(profile.p3X[q][c], profile.p3Y[Number(token)], 6.8);
        else if (token === '-') drawWrongX(profile.p3X[q][c], profile.p3MinusY, 6.8);
        else if (token === ',') drawWrongX(profile.p3X[q][c], profile.p3CommaY, 6.8);
      });
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(24 * outputScale, 12 * outputScale, 490 * outputScale, 42 * outputScale);
  ctx.fillStyle = '#122033'; ctx.font = `bold ${20 * outputScale}px sans-serif`;
  ctx.fillText(`SBD: ${sbd}   Mã đề: ${examCode}`, 36 * outputScale, 40 * outputScale);
  const overlayRenderMs = performance.now() - overlayRenderStartedAt;
  const overlayEncodeStartedAt = performance.now();
  const overlayBlob = await canvas.convertToBlob({ type: 'image/png' });
  const overlayEncodeMs = performance.now() - overlayEncodeStartedAt;
  const warpedEncodeStartedAt = performance.now();
  const warpedCanvas = new OffscreenCanvas(w, h);
  warpedCanvas.getContext('2d').putImageData(warped, 0, 0);
  const warpedBlob = await warpedCanvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
  const warpedEncodeMs = performance.now() - warpedEncodeStartedAt;
  const perf = { recognitionMs, overlayRenderMs, overlayEncodeMs, warpedEncodeMs,
    workerTotalMs: performance.now() - scanStartedAt };
  return { valid: true, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers, overlayBlob, warpedBlob, perf };
}

self.onmessage = async (event) => {
  const { id, type, bitmap, orientation, activeCounts, answerKeys, formType, selectedCandidate, selectedCenter, readSbd = true } = event.data || {};
  try {
    if (!bitmap) throw new Error('Thiếu dữ liệu ảnh');
    if (type === 'quality') {
      const result = qualityForBitmap(bitmap, formType, selectedCenter);
      bitmap.close?.();
      self.postMessage({ id, type, result });
    } else if (type === 'captureQuality') {
      const result = captureQualityForBitmap(bitmap, formType, selectedCenter);
      bitmap.close?.();
      self.postMessage({ id, type, result });
    } else if (type === 'scan') {
      const result = await scanBitmap(bitmap, orientation, activeCounts, answerKeys, formType, selectedCandidate, readSbd !== false,
        recognized => self.postMessage({ id, type, stage: 'recognized', result: recognized }));
      bitmap.close?.();
      self.postMessage({ id, type, stage: 'complete', result });
    } else {
      bitmap.close?.();
      throw new Error('Loại tác vụ không hợp lệ');
    }
  } catch (error) {
    bitmap?.close?.();
    self.postMessage({ id, type, error: error?.message || String(error) });
  }
};

// Pure helpers are exposed for deterministic automated tests only.
self.__OMR_TEST__ = { readShortAnswer, decodeShortAnswerColumns, p3ColumnOverlayMode, p3BubbleOverlayColor, normalizeActiveCounts, classifyDigitColumn, classifyIdentityDigitColumn, classifyHTKNewIdentityColumn, detectHTKIdentityTicks, readDigitColumns, classifyChoice, getTemplateProfile, findSheetCandidates, buildPairsFromCorners, chooseSheetCandidate, buildAdaptiveThresholdMap, findPreselectionComponents, getCameraGeometryResult, captureQualityForBitmap, analyzeIdentityCaptureRegions, analyzeCaptureRegion, measureBubble, summarizeBubbleQuality, fitLocalBackgroundPlane, findSeverelyUnclearZones, addImageQualityWarnings, estimateIdentityRowAdjustmentsFromAnchors, isDiscardableLightGraphite, isLikelyErasureTrace, isClearlyWeakerResidual, isComparableDoublePair, rankBubbleEvidence, rankIdentityBubbleEvidence, IDENTITY_SENSITIVITY };
