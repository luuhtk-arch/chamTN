/*
 * OMR worker for the supplied Vietnamese answer sheet.
 * Runs outside the UI thread. Geometry is based on the user's 2025 form.
 * The worker uses a perspective homography, local square anchors, per-bubble
 * ring snapping, illumination-normalized fill scoring and 3-state decisions.
 */
'use strict';

const TEMPLATE_PROFILES = {
  'BGD-TVL': {
    key: 'BGD-TVL', label: 'Phiếu BGD-TVL',
    form: { w: 1863, h: 2705, outW: 1100, outH: 1598 },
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
    form: { w: 2048, h: 2924, outW: 1100, outH: 1571 },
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
      minAnchors: 6
    },
    scoreOverlay: 'header-banner'
  }
};
function getTemplateProfile(formType) {
  return TEMPLATE_PROFILES[formType] || TEMPLATE_PROFILES['BGD-TVL'];
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function median(a) {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}

function makeRotatedData(bitmap, angle, maxWidth, readPixels = true) {
  const swap = angle === 90 || angle === 270;
  const rawW = swap ? bitmap.height : bitmap.width;
  const rawH = swap ? bitmap.width : bitmap.height;
  const scale = Math.min(1, maxWidth / rawW);
  const w = Math.max(1, Math.round(rawW * scale));
  const h = Math.max(1, Math.round(rawH * scale));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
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
  return { canvas, image: readPixels ? ctx.getImageData(0, 0, w, h) : null, w, h };
}

function grayscale(imageData) {
  const { data, width, height } = imageData;
  const g = new Uint8Array(width * height);
  for (let p = 0, i = 0; p < g.length; p++, i += 4) {
    g[p] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
  }
  return g;
}

// Reuse camera-preselection scratch buffers between worker messages. The
// threshold map and connected-component labels are consumed synchronously, so
// they can be safely overwritten by the next quality/scan request.
let adaptiveIntegralScratch = new Uint32Array(0);
let adaptiveThresholdScratch = new Uint8Array(0);
let componentSeenScratch = new Uint8Array(0);
let componentQueueScratch = new Int32Array(0);

// Build a local illumination threshold for camera preselection. A summed-area
// table gives a local mean cheaply; the threshold follows shadows/highlights
// without changing the fixed-threshold scanner used by the answer-reading path.
function buildAdaptiveThresholdMap(gray, w, h, baseThreshold = 105) {
  const stride = w + 1;
  const integralSize = (w + 1) * (h + 1);
  if (adaptiveIntegralScratch.length < integralSize) adaptiveIntegralScratch = new Uint32Array(integralSize);
  const integral = adaptiveIntegralScratch;
  integral.fill(0, 0, w + 1);
  for (let y = 1; y <= h; y++) {
    let rowSum = 0;
    const src = (y - 1) * w;
    const row = y * stride, prev = (y - 1) * stride;
    integral[row] = 0;
    for (let x = 1; x <= w; x++) {
      rowSum += gray[src + x - 1];
      integral[row + x] = integral[prev + x] + rowSum;
    }
  }
  const mapSize = w * h;
  if (adaptiveThresholdScratch.length < mapSize) adaptiveThresholdScratch = new Uint8Array(mapSize);
  const map = adaptiveThresholdScratch;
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
  if (componentSeenScratch.length < n) componentSeenScratch = new Uint8Array(n);
  else componentSeenScratch.fill(0, 0, n);
  if (componentQueueScratch.length < n) componentQueueScratch = new Int32Array(n);
  const seen = componentSeenScratch;
  const queue = componentQueueScratch;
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
  const toleranceX = Math.max(13, (targets[1].x - targets[0].x) * (profile.key === 'BGD-HTK' ? 0.085 : 0.055));
  const toleranceY = Math.max(13, (targets[3].y - targets[0].y) * (profile.key === 'BGD-HTK' ? 0.08 : 0.04));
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

function findPreselectionComponents(gray, w, h, profile = getTemplateProfile(), perf = null) {
  const settings = preselectionSettings(w, profile);
  const thresholdStart = performance.now();
  const thresholdMap = buildAdaptiveThresholdMap(gray, w, h, settings.baseThreshold);
  if (perf) perf.thresholdMapMs = performance.now() - thresholdStart;
  const componentsStart = performance.now();
  const components = connectedSquareComponents(gray, w, h, thresholdMap, settings.minSide, settings.maxSide,
    settings.minRatio, settings.maxRatio, settings.minDensity);
  if (perf) perf.componentsMs = performance.now() - componentsStart;
  return components;
}

function findSheetCandidates(imageData, profile = getTemplateProfile(), suppliedGray = null, suppliedComponents = null, perf = null) {
  const candidateStart = performance.now();
  const w = imageData.width, h = imageData.height;
  const gray = suppliedGray || grayscale(imageData);
  const components = suppliedComponents || findPreselectionComponents(gray, w, h, profile, perf);
  // Stage 1: keep a bounded pool of square-like components. Stage 2 below
  // applies cheap size/quad/ratio tests before attempting perspective support
  // matching, which avoids expensive homography work for implausible groups.
  const pool = components.slice().sort((a, b) => b.w - a.w).slice(0, 24);
  if (pool.length < 4) { if (perf) perf.candidateSearchMs = performance.now() - candidateStart; return []; }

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
  if (perf) perf.candidateSearchMs = performance.now() - candidateStart;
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

function warpToTemplate(input, pairs, profile = getTemplateProfile(), sourceFrame = null) {
  const outW = profile.form.outW, outH = profile.form.outH;
  const SX = outW / profile.form.w, SY = outH / profile.form.h;
  const sourceNormalized = pairs.map(p => [p.templateX * SX / outW, p.templateY * SY / outH]);
  const sourceOffsetX = Number(sourceFrame?.x) || 0, sourceOffsetY = Number(sourceFrame?.y) || 0;
  const sourceWidth = Number(sourceFrame?.width) || input.width, sourceHeight = Number(sourceFrame?.height) || input.height;
  const destinationNormalized = pairs.map(p => [(p.x + sourceOffsetX) / sourceWidth, (p.y + sourceOffsetY) / sourceHeight]);
  const H = homographyFromMany(sourceNormalized, destinationNormalized);
  const src = input.data, inW = input.width, inH = input.height;
  const out = new ImageData(outW, outH);
  const dst = out.data;
  // Perspective mapping is a rational function of x for each output row.
  // Increment its numerator and denominator across the row instead of
  // recalculating six multiplications for every pixel. Bilinear RGB writes
  // are unrolled to keep the 1.7M-pixel warp loop light on mobile CPUs.
  const stepX = H[0] / outW, stepY = H[3] / outW, stepDen = H[6] / outW;
  for (let y = 0; y < outH; y++) {
    const yn = y / outH;
    let numeratorX = H[1] * yn + H[2];
    let numeratorY = H[4] * yn + H[5];
    let denominator = H[7] * yn + 1;
    let di = y * outW * 4;
    for (let x = 0; x < outW; x++, di += 4) {
      if (denominator <= 1e-9) {
        dst[di] = dst[di + 1] = dst[di + 2] = 255; dst[di + 3] = 255;
      } else {
        const sx = (numeratorX / denominator) * sourceWidth - sourceOffsetX;
        const sy = (numeratorY / denominator) * sourceHeight - sourceOffsetY;
        if (sx < 0 || sy < 0 || sx >= inW - 1 || sy >= inH - 1) {
          dst[di] = dst[di + 1] = dst[di + 2] = 255; dst[di + 3] = 255;
        } else {
          const x0 = sx | 0, y0 = sy | 0;
          const dx = sx - x0, dy = sy - y0;
          const i00 = (y0 * inW + x0) * 4, i10 = i00 + 4;
          const i01 = i00 + inW * 4, i11 = i01 + 4;
          const topWeight = 1 - dy, leftWeight = 1 - dx;
          const rTop = src[i00] * leftWeight + src[i10] * dx;
          const gTop = src[i00 + 1] * leftWeight + src[i10 + 1] * dx;
          const bTop = src[i00 + 2] * leftWeight + src[i10 + 2] * dx;
          const rBottom = src[i01] * leftWeight + src[i11] * dx;
          const gBottom = src[i01 + 1] * leftWeight + src[i11 + 1] * dx;
          const bBottom = src[i01 + 2] * leftWeight + src[i11 + 2] * dx;
          dst[di] = rTop * topWeight + rBottom * dy;
          dst[di + 1] = gTop * topWeight + gBottom * dy;
          dst[di + 2] = bTop * topWeight + bBottom * dy;
          dst[di + 3] = 255;
        }
      }
      numeratorX += stepX;
      numeratorY += stepY;
      denominator += stepDen;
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
  const comps = connectedSquareComponents(g, warped.width, warped.height, 105, 7, 23)
    .filter(c => c.w <= 20 && c.h <= 20);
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
    if (bestIndex >= 0 && bestD <= 12) {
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

function detectHTKIdentityTicks(gray, w, h, profile = getTemplateProfile()) {
  const spec = profile.identityTicks;
  if (profile.key !== 'BGD-HTK' || !spec) {
    return { rowAdjustments: null, detected: 0, total: 0, anchors: [] };
  }
  const SX = profile.form.outW / profile.form.w;
  const SY = profile.form.outH / profile.form.h;
  const expectedX = spec.x * SX;
  const halfX = Math.max(8, Math.round(spec.searchHalfWidth * SX));
  const halfY = Math.max(5, Math.round(spec.searchHalfHeight * SY));
  const x0 = clamp(Math.round(expectedX - halfX), 0, w - 2);
  const x1 = clamp(Math.round(expectedX + halfX), x0 + 1, w - 1);
  const threshold = spec.threshold || 165;
  const minDark = Math.max(5, Math.round(spec.minRowDark * SX / (1100 / 2048)));
  const anchors = [];

  for (let tickIndex = 0; tickIndex < spec.y.length; tickIndex++) {
    const expectedY = spec.y[tickIndex] * SY;
    const y0 = clamp(Math.round(expectedY - halfY), 0, h - 2);
    const y1 = clamp(Math.round(expectedY + halfY), y0 + 1, h - 1);
    const rowScores = new Int16Array(y1 - y0 + 1);
    let bestScore = 0, bestRow = -1;
    for (let y = y0; y <= y1; y++) {
      let score = 0;
      const offset = y * w;
      for (let x = x0; x <= x1; x++) if (gray[offset + x] < threshold) score++;
      rowScores[y - y0] = score;
      if (score > bestScore) { bestScore = score; bestRow = y; }
    }
    if (bestRow < 0 || bestScore < minDark) continue;

    // Use the full horizontal bar's vertical centroid, not its top edge.
    const rowCut = Math.max(3, bestScore * 0.42);
    let yWeight = 0, ySum = 0;
    for (let y = y0; y <= y1; y++) {
      const score = rowScores[y - y0];
      if (score >= rowCut && Math.abs(y - bestRow) <= 5) {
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
      for (let y = Math.max(y0, cy - 3); y <= Math.min(y1, cy + 3); y++) {
        if (gray[y * w + x] < threshold) score++;
      }
      colScores[x - x0] = score;
      if (score > bestColScore) { bestColScore = score; bestCol = x; }
    }
    if (bestCol < 0 || bestColScore < 3) continue;
    const colCut = Math.max(2, bestColScore * 0.42);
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

  if (anchors.length < (spec.minAnchors || 6)) {
    return { rowAdjustments: null, detected: anchors.length, total: spec.y.length, anchors };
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
      dx: clamp(interpolateResidual(baseY, 'x'), -7, 7),
      dy: clamp(interpolateResidual(baseY, 'y'), -7, 7)
    };
  });
  return {
    rowAdjustments, detected: anchors.length, total: spec.y.length,
    anchors
  };
}

function localCorrection(x, y, offsets, zone = '') {
  if (!offsets.length) return [0, 0];
  const zoneOffsets = zone ? offsets.filter(o => o.zone === zone) : [];
  const pool = zoneOffsets.length ? zoneOffsets : offsets;
  const nearest = pool.map(o => ({ o, d2: (o.x - x) ** 2 + (o.y - y) ** 2 }))
    .sort((a, b) => a.d2 - b.d2).slice(0, Math.min(4, pool.length));
  let sx = 0, sy = 0, sw = 0;
  for (const item of nearest) {
    const weight = 1 / (item.d2 + 100);
    sx += item.o.dx * weight; sy += item.o.dy * weight; sw += weight;
  }
  return [clamp(sx / Math.max(sw, 1e-9), -7, 7), clamp(sy / Math.max(sw, 1e-9), -7, 7)];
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

function measureBubble(gray, w, h, nativeX, nativeY, offsets, zone = '', profile = getTemplateProfile(), extraOffset = null) {
  const SX = profile.form.outW / profile.form.w, SY = profile.form.outH / profile.form.h;
  const baseX = nativeX * SX, baseY = nativeY * SY;
  const [corrX, corrY] = localCorrection(baseX, baseY, offsets, zone);
  const px = baseX + corrX + (extraOffset?.dx || 0), py = baseY + corrY + (extraOffset?.dy || 0);
  const radius = 8.7;
  let best = { x: px, y: py, edge: -1 };
  // Individual ring snapping is the final row/column drift correction.
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const edge = ringEdgeScore(gray, w, h, px + dx, py + dy, radius);
    if (edge > best.edge) best = { x: px + dx, y: py + dy, edge };
  }
  // Estimate local illumination from the annulus, rather than using one global threshold.
  const bgSamples = [];
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    const x = Math.round(best.x + Math.cos(a) * 11.1), y = Math.round(best.y + Math.sin(a) * 11.1);
    if (x >= 0 && y >= 0 && x < w && y < h) bgSamples.push(gray[y * w + x]);
  }
  const bg = Math.max(90, median(bgSamples));
  let sum = 0, darkCount = 0, n = 0, variance = 0;
  const vals = [];
  const r = 5.8;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    if (dx * dx + dy * dy > r * r) continue;
    const x = Math.round(best.x + dx), y = Math.round(best.y + dy);
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const val = clamp((bg - gray[y * w + x]) / bg, 0, 1);
    vals.push(val); sum += val; n++;
    if (val > 0.20) darkCount++;
  }
  const mean = n ? sum / n : 0;
  for (const v of vals) variance += (v - mean) ** 2;
  const texture = n ? Math.sqrt(variance / n) : 0;
  const coverage = n ? darkCount / n : 0;
  // Soft score combines mean darkness and the share of dark pixels.
  const score = mean * 0.62 + coverage * 0.38;
  return { x: best.x, y: best.y, score, mean, coverage, texture, edge: best.edge };
}

function estimateMarkBaseline(scores) {
  const values = scores.map(item => Number(item?.score) || 0).sort((a, b) => a - b);
  if (values.length >= 8) return median(values);
  if (values.length >= 4) return Math.min(0.13, values[1] ?? 0.09);
  return 0.09;
}

function isDenseFilledBubble(bubble) {
  return !!bubble && Number(bubble.score) >= 0.20
    && Number(bubble.mean) >= 0.12
    && Number(bubble.coverage) >= 0.24;
}

function getEraseTraceMetrics(top, second, baseline = 0, noise = 0) {
  const topScore = Number(top?.score) || 0;
  const secondScore = Number(second?.score) || 0;
  const topMean = Number(top?.mean) || 0;
  const secondMean = Number(second?.mean) || 0;
  const topCoverage = Number(top?.coverage) || 0;
  const secondCoverage = Number(second?.coverage) || 0;
  const topTexture = Number(top?.texture) || 0;
  const secondTexture = Number(second?.texture) || 0;
  const scoreRatio = secondScore / Math.max(0.001, topScore);
  const coverageRatio = secondCoverage / Math.max(0.01, topCoverage);
  const meanRatio = secondMean / Math.max(0.01, topMean);
  const textureDensityRatio = (secondTexture / Math.max(0.025, secondMean))
    / Math.max(0.05, topTexture / Math.max(0.025, topMean));

  // Increased erasure sensitivity (V.1.1.029): accept weaker but still visible
  // residual graphite. The relative tests prevent faint paper texture from
  // being interpreted as an erased answer.
  const abovePaper = secondScore >= Math.max(0.10, baseline + Math.max(0.035, noise * 1.8));
  const hasVisibleInk = secondMean >= 0.065 && secondCoverage >= 0.12 && secondTexture >= 0.045;
  // A real second filled bubble tends to have a compact, continuous fill.
  // Eraser traces are more fragmented (higher texture/mean ratio) or have
  // markedly weaker coverage as well as weaker mean darkness.
  const fragmentedTrace = textureDensityRatio >= 1.08
    || (coverageRatio <= 0.68 && meanRatio <= 0.80);
  const isWeakerTrace = scoreRatio <= 0.86
    && (coverageRatio <= 0.88 || meanRatio <= 0.84)
    && (secondCoverage < 0.42 || secondMean < 0.20)
    && fragmentedTrace;

  return {
    isResidue: abovePaper && hasVisibleInk && isWeakerTrace,
    scoreRatio, coverageRatio, meanRatio, textureDensityRatio,
    abovePaper, hasVisibleInk, fragmentedTrace,
    topScore, secondScore, topMean, secondMean, topCoverage, secondCoverage,
    topTexture, secondTexture, baseline: Number(baseline) || 0, noise: Number(noise) || 0
  };
}

function isEraseResidueTrace(top, second, baseline = 0, noise = 0) {
  return getEraseTraceMetrics(top, second, baseline, noise).isResidue;
}

function classifyChoice(scores) {
  const sorted = scores.map((s, i) => ({ ...s, i })).sort((a, b) => b.score - a.score);
  const first = sorted[0] || { score: 0, i: -1, mean: 0, coverage: 0, texture: 0 };
  const second = sorted[1] || { score: 0, i: -1, mean: 0, coverage: 0, texture: 0 };
  const baseline = estimateMarkBaseline(scores);
  // Estimate paper/background noise from the remaining bubbles. Excluding the
  // two strongest candidates prevents a genuine filled mark from inflating
  // the noise floor and hiding a weaker erased-pencil trace.
  const backgroundScores = scores.filter((_, index) => index !== first.i && index !== second.i);
  const noise = backgroundScores.length
    ? median(backgroundScores.map(s => Math.abs((Number(s?.score) || 0) - baseline)))
    : 0;
  const margin = first.score - second.score;
  const trace = getEraseTraceMetrics(first, second, baseline, noise);
  const residueTrace = trace.isResidue;
  const firstFilled = isDenseFilledBubble(first);
  const secondFilled = isDenseFilledBubble(second);
  const dominantGap = margin >= Math.max(0.07, first.score * 0.14);
  let status = 'EMPTY', selected = null;

  // Decide whether the weaker second mark looks erased BEFORE calling it a
  // double mark. A clear dominant bubble plus fragmented residual graphite is
  // accepted with RESIDUE; two compact filled bubbles remain DOUBLE.
  if (firstFilled && residueTrace && dominantGap) {
    selected = first.i;
    status = 'RESIDUE';
  } else if (firstFilled && secondFilled) {
    status = 'DOUBLE';
  } else if (firstFilled && residueTrace) {
    // Trace-like signal without a sufficiently dominant answer: do not guess.
    status = 'UNCERTAIN';
  } else if (firstFilled && margin >= 0.13) {
    selected = first.i;
    status = 'MARKED';
  } else if (first.score >= 0.13 && first.score - baseline >= 0.04) {
    status = (second.score >= 0.16 && margin < 0.13) ? 'DOUBLE' : 'UNCERTAIN';
  }
  return {
    selected, status, top: first.score, second: second.score, margin, baseline, noise,
    topMean: first.mean, secondMean: second.mean,
    topCoverage: first.coverage, secondCoverage: second.coverage,
    topTexture: first.texture, secondTexture: second.texture,
    residueEvidence: residueTrace, dominantGap,
    scoreRatio: trace.scoreRatio, coverageRatio: trace.coverageRatio,
    meanRatio: trace.meanRatio, textureDensityRatio: trace.textureDensityRatio,
    traceAbovePaper: trace.abovePaper, traceHasVisibleInk: trace.hasVisibleInk,
    traceFragmented: trace.fragmentedTrace
  };
}

function classifyDigitColumn(scores) {
  // Ten alternatives share a column. Median and noise suppress the printed-ring baseline.
  const ranked = scores.map((score, i) => ({ ...score, i })).sort((a, b) => b.score - a.score);
  const first = ranked[0] || { score: 0, i: -1, coverage: 0, mean: 0, texture: 0 };
  const second = ranked[1] || { score: 0, i: -1, coverage: 0, mean: 0, texture: 0 };
  const values = scores.map(s => s.score);
  const baseline = median(values);
  const backgroundValues = ranked.slice(2).map(item => Math.abs(item.score - baseline));
  const noise = backgroundValues.length ? median(backgroundValues) : 0;
  const contrast = first.score - baseline;
  const margin = first.score - second.score;
  const candidate = first.score >= 0.075 && contrast >= Math.max(0.04, noise * 2.2)
    ? first.i : null;
  const trace = getEraseTraceMetrics(first, second, baseline, noise);
  const residueTrace = trace.isResidue;
  const firstStrong = first.score >= 0.17 && contrast >= Math.max(0.095, noise * 2.0)
    && margin >= 0.055 && first.coverage >= 0.07;
  const secondFilled = isDenseFilledBubble(second);
  const dominantGap = margin >= Math.max(0.07, first.score * 0.14);
  let selected = null, status = 'EMPTY';

  if (firstStrong && residueTrace && dominantGap) {
    selected = first.i;
    status = 'RESIDUE';
  } else if (firstStrong && secondFilled) {
    status = 'DOUBLE';
  } else if (firstStrong && residueTrace) {
    status = 'UNCERTAIN';
  } else if (firstStrong) {
    selected = first.i;
    status = 'MARKED';
  } else if (candidate != null) {
    status = (first.score >= 0.18 && second.score >= 0.16 && margin < 0.075)
      ? 'DOUBLE' : 'UNCERTAIN';
  }
  return {
    selected, candidate, secondCandidate: status === 'DOUBLE' ? second.i : null, status, top: first.score, second: second.score,
    margin, baseline, contrast, noise, residueEvidence: residueTrace, dominantGap,
    scoreRatio: trace.scoreRatio, coverageRatio: trace.coverageRatio,
    meanRatio: trace.meanRatio, textureDensityRatio: trace.textureDensityRatio,
    traceAbovePaper: trace.abovePaper, traceHasVisibleInk: trace.hasVisibleInk,
    traceFragmented: trace.fragmentedTrace,
    topMean: first.mean, secondMean: second.mean,
    topCoverage: first.coverage, secondCoverage: second.coverage,
    topTexture: first.texture, secondTexture: second.texture,
    confidence: first.score > 0 ? clamp((contrast / Math.max(0.08, first.score)) * (margin / Math.max(0.08, first.score)), 0, 1) : 0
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
  const occupied = active.map((c, i) => c.token != null || c.candidateToken != null ? i : -1)
    .filter(i => i >= 0);
  const lastSelected = occupied.length ? Math.max(...occupied) : -1;
  const activeColumns = lastSelected >= 0 ? active.slice(0, lastSelected + 1) : [];
  const hasGap = activeColumns.some(c => c.token == null && c.candidateToken == null);
  const hasAmbiguous = active.some(c => ['DOUBLE', 'UNCERTAIN'].includes(c.status));
  const hasResidue = active.some(c => c.status === 'RESIDUE');
  const tokensByColumn = active.map(c => c.token ?? null);
  const candidateTokensByColumn = active.map(c => c.token ?? c.candidateToken ?? null);
  const secondCandidateTokensByColumn = active.map(c => c.token == null ? (c.secondCandidateToken ?? null) : null);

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
    invalidReason = 'có cột chứa lựa chọn chưa rõ hoặc tô nhiều ô; cần xác nhận';
  } else if (hasGap) {
    invalidReason = 'có cột bị bỏ trống ở giữa dãy lựa chọn';
  } else if (lastSelected >= 0) {
    const tokens = activeColumns.map(c => c.token);
    const checked = validateTokens(tokens);
    if (checked.valid) answer = checked.answer;
    else invalidReason = checked.reason;
  }

  if (!answer && lastSelected >= 0) {
    const candidateTokens = candidateTokensByColumn.slice(0, lastSelected + 1);
    const candidateChecked = validateTokens(candidateTokens);
    if (candidateChecked.valid) candidateAnswer = candidateChecked.answer + (hasAmbiguous ? '?' : '');
  }

  let status = 'EMPTY';
  if (invalidReason) status = hasAmbiguous ? (active.some(c => c.status === 'DOUBLE') ? 'DOUBLE' : 'UNCERTAIN') : 'UNCERTAIN';
  else if (hasResidue) status = 'RESIDUE';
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
    answer, candidateAnswer, status, invalidReason, lastSelected,
    tokensByColumn, candidateTokensByColumn, secondCandidateTokensByColumn, columnStatuses: active.map(c => c.status),
    columnDiagnostics: active.map((c, index) => ({ column: index + 1, status: c.status,
      top: Number((c.top || 0).toFixed(3)), second: Number((c.second || 0).toFixed(3)),
      margin: Number((c.margin || 0).toFixed(3)), scoreRatio: Number((c.scoreRatio || 0).toFixed(3)),
      meanRatio: Number((c.meanRatio || 0).toFixed(3)), coverageRatio: Number((c.coverageRatio || 0).toFixed(3)),
      textureDensityRatio: Number((c.textureDensityRatio || 0).toFixed(3)), dominantGap: !!c.dominantGap })),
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
      secondCandidateToken: tokenFor(choice.secondCandidate),
      status: choice.status, selectedIndex: choice.selected, candidateIndex: choice.candidate,
      top: choice.top, second: choice.second, margin: choice.margin,
      confidence: choice.confidence, baseline: choice.baseline, contrast: choice.contrast,
      digitScores, specialScore, specialToken, bubbles: options
    };
  });
  return decodeShortAnswerColumns(columns);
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

function p3BubbleOverlayColor(meta, columnIndex, optionToken, selectedColorOverride = null) {
  const mode = p3ColumnOverlayMode(meta, columnIndex);
  if (mode === 'UNUSED') return null;
  const token = meta?.tokensByColumn?.[columnIndex] ?? null;
  const candidate = meta?.candidateTokensByColumn?.[columnIndex] ?? null;
  if (mode === 'ANSWER') {
    const status = meta?.columnStatuses?.[columnIndex] || 'MARKED';
    if (token !== optionToken) return '#aab5ae';
    if (status === 'RESIDUE') return '#d69e00';
    if (status === 'DOUBLE' || status === 'UNCERTAIN') return '#8b35c9';
    // A wrong but valid short answer changes the selected bubble's normal
    // green ring to red. Do not draw a second, larger ring over the green one.
    return selectedColorOverride || '#16834a';
  }
  if (mode === 'CANDIDATE') {
    const secondCandidate = meta?.secondCandidateTokensByColumn?.[columnIndex] ?? null;
    if (candidate !== optionToken && !(meta?.columnStatuses?.[columnIndex] === 'DOUBLE' && secondCandidate === optionToken)) return '#aab5ae';
    return meta?.columnStatuses?.[columnIndex] === 'DOUBLE' ? '#d32f2f' : '#8b35c9';
  }
  return '#aab5ae';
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

function getCameraGeometryResult(bitmap, formType = 'BGD-TVL', selectedCenter = null, measureSharpness = false) {
  const startedAt = performance.now();
  const perf = {};
  const profile = getTemplateProfile(formType);
  // Live preview uses one downscale, one grayscale buffer and one adaptive
  // component pass. Sharpness sampling is deliberately decimated.
  let stage = performance.now();
  const frame = makeRotatedData(bitmap, 0, 720);
  perf.resizeMs = performance.now() - stage;
  stage = performance.now();
  const gray = grayscale(frame.image);
  perf.grayscaleMs = performance.now() - stage;
  const components = findPreselectionComponents(gray, frame.w, frame.h, profile, perf);
  const candidates = findSheetCandidates(frame.image, profile, gray, components, perf);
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
  let previewSharpness = null;
  if (measureSharpness) {
    stage = performance.now();
    previewSharpness = Math.round(analyzeBlur(gray, frame.w, frame.h));
    perf.sharpnessMs = performance.now() - stage;
  } else {
    perf.sharpnessMs = 0;
  }
  perf.totalMs = performance.now() - startedAt;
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
    previewSharpness, perf, reason
  };
}

function qualityForBitmap(bitmap, formType = 'BGD-TVL', selectedCenter = null, measureSharpness = false) {
  // Preview sharpness is informational only. Autofocus can produce a soft
  // preview frame for one sampling instant; geometry tracking must continue.
  return getCameraGeometryResult(bitmap, formType, selectedCenter, measureSharpness);
}

function captureQualityForBitmap(bitmap, formType = 'BGD-TVL', selectedCenter = null) {
  // This runs on a fresh bitmap copied from the native-resolution capture,
  // never on the live-preview bitmap. Geometry and sharpness are rechecked
  // immediately before the unchanged scan/scoring pipeline receives the image.
  const geometry = getCameraGeometryResult(bitmap, formType, selectedCenter, true);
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
  const perf = {};
  const profile = getTemplateProfile(formType);
  const activeCounts = normalizeActiveCounts(requestedCounts || {});
  const minimumFiducials = profile.cameraMinFiducials || 5;
  const cameraPath = preferredOrientation === 0 && selectedCandidate?.corners?.length === 4;
  // Camera captures have already been orientation-locked by live preview.
  // Reuse one adaptive grayscale/component pass for final candidate search;
  // do not rerun fixed-threshold orientation detection on the same pixels.
  const angles = preferredOrientation === 0
    ? [0]
    : Number.isInteger(preferredOrientation) && [90, 180, 270].includes(Number(preferredOrientation))
      ? [Number(preferredOrientation)]
      : [0, 90, 180, 270];
  const warnings = [];
  let best, candidateSet, selectedCenterForScan = null;
  if (cameraPath) {
    let stage = performance.now();
    // Keep the full-size canvas for final quality sampling, but do not read its
    // full ImageData. Crop a padded ROI around the already-selected preview
    // quadrilateral so the high-resolution component search examines the sheet
    // rather than the entire camera background.
    const fullFrame = makeRotatedData(bitmap, 0, 1400, false);
    perf.resizeMs = performance.now() - stage;
    const fullCorners = selectedCandidate.corners.map(point => ({
      x: Number(point.x) * fullFrame.w, y: Number(point.y) * fullFrame.h
    }));
    const minX = Math.min(...fullCorners.map(point => point.x));
    const maxX = Math.max(...fullCorners.map(point => point.x));
    const minY = Math.min(...fullCorners.map(point => point.y));
    const maxY = Math.max(...fullCorners.map(point => point.y));
    const marginX = Math.max(8, (maxX - minX) * 0.035);
    const marginY = Math.max(8, (maxY - minY) * 0.035);
    const roiX = clamp(Math.floor(minX - marginX), 0, fullFrame.w - 8);
    const roiY = clamp(Math.floor(minY - marginY), 0, fullFrame.h - 8);
    const roiRight = clamp(Math.ceil(maxX + marginX), roiX + 8, fullFrame.w);
    const roiBottom = clamp(Math.ceil(maxY + marginY), roiY + 8, fullFrame.h);
    const roiW = roiRight - roiX, roiH = roiBottom - roiY;
    const roiCanvas = new OffscreenCanvas(roiW, roiH);
    const roiCtx = roiCanvas.getContext('2d', { willReadFrequently: true });
    roiCtx.drawImage(fullFrame.canvas, roiX, roiY, roiW, roiH, 0, 0, roiW, roiH);
    const roiCropMs = performance.now() - stage - perf.resizeMs;
    best = { canvas: roiCanvas, image: roiCtx.getImageData(0, 0, roiW, roiH), w: roiW, h: roiH, angle: 0, sourceFrame: { x: roiX, y: roiY, width: fullFrame.w, height: fullFrame.h } };
    perf.roiCropMs = Math.max(0, roiCropMs);
    selectedCenterForScan = {
      x: (selectedCandidate.center?.x * fullFrame.w - roiX) / roiW,
      y: (selectedCandidate.center?.y * fullFrame.h - roiY) / roiH,
      corners: fullCorners.map(point => ({ x: (point.x - roiX) / roiW, y: (point.y - roiY) / roiH }))
    };
    // Match the previous final-quality scale exactly: create a 720px (maximum,
    // never upscaled) copy directly from the captured bitmap, not from the
    // intermediate 1400px canvas. This preserves the existing blur threshold.
    stage = performance.now();
    const sharpFrame = makeRotatedData(bitmap, 0, 720);
    const qGray = grayscale(sharpFrame.image);
    const captureSharpness = Math.round(analyzeBlur(qGray, sharpFrame.w, sharpFrame.h));
    perf.captureSharpness = captureSharpness;
    perf.captureSharpnessMs = performance.now() - stage;
    perf.captureSharpnessSize = `${sharpFrame.w}×${sharpFrame.h}`;
    if (captureSharpness <= 16) {
      addWarning(warnings, `Ảnh chụp chưa đủ nét (${captureSharpness}/16). Giữ máy chắc để camera lấy nét lại.`);
      perf.totalMs = performance.now() - scanStartedAt;
      return { valid: false, warnings, markerCount: 0, fiducialCount: 0,
        orientation: 0, answers: null, overlayBlob: null, warpedBlob: null, perf };
    }
    stage = performance.now();
    best.gray = grayscale(best.image);
    perf.grayscaleMs = performance.now() - stage;
    const components = findPreselectionComponents(best.gray, best.w, best.h, profile, perf);
    best.markers = components;
    candidateSet = findSheetCandidates(best.image, profile, best.gray, components, perf);
    perf.candidateFrameAreaRatio = Number((roiW * roiH / (fullFrame.w * fullFrame.h)).toFixed(3));
  } else {
    let stage = performance.now();
    best = chooseOrientation(bitmap, 1400, angles, profile);
    perf.orientationAndMarkersMs = performance.now() - stage;
    stage = performance.now();
    candidateSet = findSheetCandidates(best.image, profile, null, null, perf);
    perf.candidateSearchMs = performance.now() - stage;
  }
  let choice;
  if (selectedCenterForScan) {
    choice = chooseSheetCandidate(candidateSet, selectedCenterForScan);
  } else if (selectedCandidate?.corners?.length === 4) {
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
    perf.totalMs = performance.now() - scanStartedAt;
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: 0, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null, perf };
  }
  if (choice.selectedLost) {
    addWarning(warnings, 'Phiếu đã chọn không còn khớp với ảnh chụp cuối cùng. Vui lòng căn lại phiếu và chụp lại.');
    perf.totalMs = performance.now() - scanStartedAt;
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: 0, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null, perf };
  }
  if (!choice.selected) {
    addWarning(warnings, 'Không tìm được một phiếu có đủ 4 góc và các mốc định vị cần thiết. Không chấm để tránh ghép nhầm góc từ nhiều phiếu.');
    perf.totalMs = performance.now() - scanStartedAt;
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: 0, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null, perf };
  }
  const fiducials = choice.selected.pairs;
  if (fiducials.length < minimumFiducials) {
    addWarning(warnings, `Chỉ nhận diện được ${fiducials.length}/${profile.outerMarkers.length} mốc định vị ngoài; cần ít nhất ${minimumFiducials}.`);
    perf.totalMs = performance.now() - scanStartedAt;
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null, perf };
  }
  const cornerHits = new Set(fiducials.filter(p => p.corner != null).map(p => p.corner));
  if (cornerHits.size !== 4) {
    addWarning(warnings, `Phiếu chưa thấy đủ 4/4 góc (hiện ${cornerHits.size}/4). Không chấm để tránh ghép nhầm góc từ nhiều phiếu.`);
    perf.totalMs = performance.now() - scanStartedAt;
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null, perf };
  }
  const warpStart = performance.now();
  let warped;
  try { warped = warpToTemplate(best.image, fiducials, profile, best.sourceFrame || null); }
  catch (err) {
    addWarning(warnings, 'Không hiệu chỉnh được phối cảnh từ các mốc vuông: ' + err.message);
    perf.totalMs = performance.now() - scanStartedAt;
    return { valid: false, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers: null, overlayBlob: null, warpedBlob: null, perf };
  }
  perf.warpMs = performance.now() - warpStart;
  const readStart = performance.now();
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
  // continues through the original, unchanged coordinate path.
  const identityGuides = detectHTKIdentityTicks(gray, w, h, profile);
  const identityRowAdjustments = profile.key === 'BGD-HTK' ? identityGuides.rowAdjustments : null;
  if (profile.key === 'BGD-HTK' && !identityRowAdjustments) {
    addWarning(warnings, `Chỉ nhận diện được ${identityGuides.detected}/${identityGuides.total} vạch căn SBD/mã đề; vùng số đang dùng tọa độ chuẩn, cần kiểm tra kỹ SBD và mã đề.`);
  }
  // When SBD scanning is disabled, skip only the SBD grid. Exam-code reading
  // remains mandatory and all answer-area recognition follows the same path.
  const sbdDigits = readSbd
    ? readDigitColumns(gray, w, h, profile.idX, profile.idY, offsets, 'id', classifyChoice, profile, identityRowAdjustments)
    : [];
  const codeDigits = readDigitColumns(gray, w, h, profile.codeX, profile.idY, offsets, 'id', classifyChoice, profile, identityRowAdjustments);
  const sbd = readSbd ? sbdDigits.map(d => d.value == null ? '?' : d.value).join('') : '';
  const examCode = codeDigits.map(d => d.value == null ? '?' : d.value).join('');
  const markReviewDetails = [];
  const addMarkReviewDetail = (label, item) => {
    if (!item || !['RESIDUE', 'DOUBLE', 'UNCERTAIN'].includes(item.status)) return;
    markReviewDetails.push({
      label, status: item.status,
      top: Number((item.top || 0).toFixed(3)), second: Number((item.second || 0).toFixed(3)),
      margin: Number((item.margin || 0).toFixed(3)),
      scoreRatio: Number((item.scoreRatio || 0).toFixed(3)),
      meanRatio: Number((item.meanRatio || 0).toFixed(3)),
      coverageRatio: Number((item.coverageRatio || 0).toFixed(3)),
      textureDensityRatio: Number((item.textureDensityRatio || 0).toFixed(3)),
      baseline: Number((item.baseline || 0).toFixed(3)), noise: Number((item.noise || 0).toFixed(3)),
      dominantGap: !!item.dominantGap,
      traceAbovePaper: !!item.traceAbovePaper,
      traceHasVisibleInk: !!item.traceHasVisibleInk,
      traceFragmented: !!item.traceFragmented
    });
  };
  if (readSbd) sbdDigits.forEach((item, i) => addMarkReviewDetail(`SBD cột ${i + 1}`, item));
  codeDigits.forEach((item, i) => addMarkReviewDetail(`Mã đề cột ${i + 1}`, item));
  const addDigitReviewWarnings = (label, digits) => digits.forEach((digit, index) => {
    if (digit.status === 'RESIDUE') addWarning(warnings, `${label} cột ${index + 1}: có dấu vết tẩy; đã chọn chữ số đậm nhất, cần rà soát.`);
    else if (digit.status === 'DOUBLE') addWarning(warnings, `${label} cột ${index + 1}: có hai chữ số được tô rõ; không tự động chọn.`);
    else if (digit.status === 'UNCERTAIN') addWarning(warnings, `${label} cột ${index + 1}: độ đậm/hình dạng nét chưa đủ tin cậy; cần xác nhận.`);
  });
  if (readSbd) addDigitReviewWarnings('SBD', sbdDigits);
  addDigitReviewWarnings('Mã đề', codeDigits);
  if (readSbd && (!/^[0-9]{8}$/.test(sbd) || sbdDigits.some(d => ['DOUBLE', 'UNCERTAIN'].includes(d.status)))) addWarning(warnings, 'Số báo danh chưa đủ 8 số, có ô chưa đọc rõ hoặc tô nhiều đáp án.');
  if (!/^[0-9]{4}$/.test(examCode) || codeDigits.some(d => ['DOUBLE', 'UNCERTAIN'].includes(d.status))) addWarning(warnings, 'Mã đề chưa đủ 4 chữ số, có ô chưa đọc rõ hoặc tô nhiều đáp án.');

  const p1 = [], p1Status = [];
  for (let q = 0; q < 40; q++) {
    if (q >= activeCounts.p1) { p1.push(null); p1Status.push('UNUSED'); continue; }
    const block = Math.floor(q / 10), row = q % 10;
    const g = scoreSingleGroup(gray, w, h, profile.p1X[block], profile.p1Y[row], offsets, 'p1', classifyChoice, profile);
    p1.push(g.selected == null ? null : 'ABCD'[g.selected]);
    p1Status.push(g.status);
    addMarkReviewDetail(`Phần I câu ${q + 1}`, g);
    if (g.status === 'RESIDUE') addWarning(warnings, `Phần I câu ${q + 1}: có dấu vết tẩy; đã chọn ô đậm nhất và tạm tính điểm theo lựa chọn đó, cần rà soát.`);
    if (g.status === 'DOUBLE') addWarning(warnings, `Phần I câu ${q + 1}: có ít nhất hai ô được tô rõ; không tự động chọn đáp án, cần xác nhận.`);
    if (g.status === 'UNCERTAIN') addWarning(warnings, `Phần I câu ${q + 1}: độ đậm/hình dạng nét chưa đủ tin cậy; chưa tự động chọn đáp án.`);
  }

  const p2 = [], p2Status = [];
  for (let q = 0; q < 8; q++) {
    if (q >= activeCounts.p2) { p2.push(Array(4).fill(null)); p2Status.push(Array(4).fill('UNUSED')); continue; }
    const rowAnswers = [], rowStates = [];
    for (let part = 0; part < 4; part++) {
      const g = scoreSingleGroup(gray, w, h, profile.p2X[q], profile.p2Y[part], offsets, 'p2', classifyChoice, profile);
      rowAnswers.push(g.selected == null ? null : g.selected === 0);
      rowStates.push(g.status);
      addMarkReviewDetail(`Phần II câu ${q + 1}${'abcd'[part]}`, g);
      if (g.status === 'RESIDUE') addWarning(warnings, `Phần II câu ${q + 1}${'abcd'[part]}: có dấu vết tẩy; đã chọn ô đậm nhất và tạm tính điểm theo lựa chọn đó, cần rà soát.`);
      if (g.status === 'DOUBLE') addWarning(warnings, `Phần II câu ${q + 1}${'abcd'[part]}: có hai ô Đúng/Sai được tô rõ; không tự động chọn.`);
      if (g.status === 'UNCERTAIN') addWarning(warnings, `Phần II câu ${q + 1}${'abcd'[part]}: độ đậm/hình dạng nét chưa đủ tin cậy; cần xác nhận.`);
    }
    p2.push(rowAnswers); p2Status.push(rowStates);
  }

  const p3 = [], p3Status = [], p3Meta = [];
  for (let q = 0; q < 6; q++) {
    if (q >= activeCounts.p3) { p3.push(''); p3Status.push('UNUSED'); p3Meta.push(null); continue; }
    const decoded = readShortAnswer(gray, w, h, profile.p3X[q], profile.p3Y, offsets, profile);
    p3.push(decoded.answer);
    p3Status.push(decoded.status);
    p3Meta.push(decoded);
    (decoded.columnDiagnostics || []).forEach((item) => addMarkReviewDetail(`Phần III câu ${q + 1} cột ${item.column}`, item));
    if (decoded.status === 'RESIDUE') addWarning(warnings, `Phần III câu ${q + 1}: có dấu vết tẩy; đã chọn chữ số/ký hiệu đậm nhất và tạm tính điểm theo đáp án đó, cần rà soát.`);
    if (decoded.status === 'DOUBLE') addWarning(warnings, `Phần III câu ${q + 1}: có cột chứa hai lựa chọn được tô rõ; không tự động chọn, cần xác nhận.`);
    if (decoded.status === 'UNCERTAIN') addWarning(warnings, `Phần III câu ${q + 1}: ${decoded.invalidReason || 'độ đậm/hình dạng nét chưa đủ tin cậy; chưa tự động chọn.'}`);
  }

  perf.answerReadMs = performance.now() - readStart;
  const idStates = { sbd: sbdDigits.map(d => d.status), code: codeDigits.map(d => d.status) };
  const allMarkStates = [...idStates.sbd, ...idStates.code, ...p1Status, ...p2Status.flat(), ...p3Status];
  const markReviewSummary = {
    residue: allMarkStates.filter(status => status === 'RESIDUE').length,
    double: allMarkStates.filter(status => status === 'DOUBLE').length,
    uncertain: allMarkStates.filter(status => status === 'UNCERTAIN').length
  };
  const answers = { sbd, examCode, p1, p1Status, p2, p2Status, p3, p3Status, p3Meta,
    idStates,
    diagnostics: { markerCount: best.markers.length, outerFiducials: fiducials.length, localAnchors: offsets.length, localAnchorGroups: groupCounts, identityGuideBars: identityGuides.detected, identityGuideBarsExpected: identityGuides.total, identityGridRefined: !!identityRowAdjustments, identityRowAdjustments: identityRowAdjustments || null, activeCounts, orientation: best.angle, sharpness: Math.round(analyzeBlur(gray, w, h)), markReviewSummary, markReviewDetails, markClassifierConfig: { residueScoreFloor: 0.10, residueMeanFloor: 0.065, residueCoverageFloor: 0.12, residueTextureFloor: 0.045, scoreRatioMax: 0.86, coverageRatioMax: 0.88, meanRatioMax: 0.84, textureDensityRatioMin: 1.08, dominantGapRatio: 0.14, dominantGapFloor: 0.07 } } };
  const expectedKey = requestedAnswerKeys && requestedAnswerKeys[examCode] ? requestedAnswerKeys[examCode] : null;

  // The recognition/scoring path is complete at this point. Publish the raw
  // answers before optional overlay drawing and PNG/JPEG encoding so the main
  // thread can calculate and show the score without waiting for those images.
  perf.recognitionMs = performance.now() - scanStartedAt;
  answers.diagnostics.performance = { ...perf };
  if (typeof onRecognized === 'function') {
    onRecognized({ valid: true, warnings: [...warnings], markerCount: best.markers.length,
      fiducialCount: fiducials.length, orientation: best.angle, answers, perf: { ...perf } });
  }

  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.putImageData(warped, 0, 0);
  const SX = profile.form.outW / profile.form.w, SY = profile.form.outH / profile.form.h;
  const drawBubble = (x, y, color, r = 10) => {
    ctx.beginPath(); ctx.arc(x * SX, y * SY, r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 2.3; ctx.stroke();
  };
  const candidateIndices = (group, status) => {
    const bubbles = Array.isArray(group?.bubbles) ? group.bubbles : [];
    if (!bubbles.length || !['DOUBLE', 'UNCERTAIN'].includes(status)) return [];
    const ranked = bubbles.map((bubble, index) => ({ index, ...bubble, score: Number(bubble?.score) || 0 }))
      .sort((a, b) => b.score - a.score);
    if (status === 'DOUBLE') return ranked.slice(0, 2)
      .filter(item => item.score >= 0.16 && (item.coverage >= 0.17 || item.mean >= 0.09))
      .map(item => item.index);
    return ranked[0]?.score >= 0.11 ? [ranked[0].index] : [];
  };
  const expectedTrue = value => ['Đ', 'D', 'TRUE', 'T', '1'].includes(String(value ?? '').trim().toUpperCase());
  const parseComparable = value => {
    const raw = String(value ?? '').trim().replace(/[−–—﹣]/g, '-').replace(/,/g, '.').replace(/\s/g, '');
    if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return null;
    const number = Number(raw);
    return Number.isFinite(number) ? number : null;
  };
  const isInvalidMarkStatus = status => ['DOUBLE', 'UNCERTAIN'].includes(status);
  // Yellow means a dominant answer was accepted with an erasure warning.
  // Red candidates plus ! mean two clearly filled alternatives; purple means unresolved.
  const isUnresolvedMarkStatus = status => ['DOUBLE', 'UNCERTAIN'].includes(status);
  const statusColor = (group, optionIndex, status, selectedIndex = null, selectedColorOverride = null) => {
    if (selectedIndex === optionIndex) {
      if (status === 'RESIDUE') return '#d69e00';
      if (isUnresolvedMarkStatus(status)) return '#8b35c9';
      return selectedColorOverride || '#16834a';
    }
    if (candidateIndices(group, status).includes(optionIndex)) {
      return status === 'DOUBLE' ? '#d32f2f' : '#8b35c9';
    }
    return '#aab5ae';
  };
  const drawDecisionBadge = (x, y, status, radius = 10) => {
    if (!['RESIDUE', 'DOUBLE', 'UNCERTAIN'].includes(status)) return;
    const color = status === 'RESIDUE' ? '#b78100' : status === 'DOUBLE' ? '#d32f2f' : '#8b35c9';
    const label = status === 'RESIDUE' ? '~' : status === 'DOUBLE' ? '!' : '?';
    const bx = x + radius + 3, by = y - radius - 2;
    ctx.save();
    ctx.beginPath(); ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1.7; ctx.strokeStyle = color; ctx.stroke();
    ctx.fillStyle = color; ctx.font = 'bold 9px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 0.3);
    ctx.restore();
  };
  const drawWrongResidueDot = (x, y, radius = 10) => {
    ctx.save(); ctx.beginPath(); ctx.arc(x + radius + 1, y + radius + 1, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d32f2f'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
  };
  // Light-blue square ticks show where the internal printed anchors were
  // detected and used for block-specific local correction.
  ctx.save();
  ctx.strokeStyle = '#1687d9'; ctx.lineWidth = 2;
  for (const anchor of offsets) {
    const ax = anchor.x + anchor.dx, ay = anchor.y + anchor.dy;
    ctx.strokeRect(ax - 4.5, ay - 4.5, 9, 9);
  }
  ctx.restore();
  if (readSbd) {
    for (let col = 0; col < sbdDigits.length; col++) {
      const group = sbdDigits[col];
      const selectedIndex = group.value == null ? null : Number(group.value);
      for (let digit = 0; digit < 10; digit++) {
        drawBubble(profile.idX[col], profile.idY[digit], statusColor(group, digit, group.status, selectedIndex), 7.5);
      }
      if (group.status === 'RESIDUE' && selectedIndex != null) drawDecisionBadge(profile.idX[col], profile.idY[selectedIndex], group.status, 7.5);
      if (isUnresolvedMarkStatus(group.status)) {
        const candidate = candidateIndices(group, group.status)[0];
        if (candidate != null) drawDecisionBadge(profile.idX[col], profile.idY[candidate], group.status, 7.5);
      }
    }
  }
  for (let col = 0; col < codeDigits.length; col++) {
    const group = codeDigits[col];
    const selectedIndex = group.value == null ? null : Number(group.value);
    for (let digit = 0; digit < 10; digit++) {
      drawBubble(profile.codeX[col], profile.idY[digit], statusColor(group, digit, group.status, selectedIndex), 7.5);
    }
    if (group.status === 'RESIDUE' && selectedIndex != null) drawDecisionBadge(profile.codeX[col], profile.idY[selectedIndex], group.status, 7.5);
    if (isUnresolvedMarkStatus(group.status)) {
      const candidate = candidateIndices(group, group.status)[0];
      if (candidate != null) drawDecisionBadge(profile.codeX[col], profile.idY[candidate], group.status, 7.5);
    }
  }
  for (let q = 0; q < activeCounts.p1; q++) {
    const b = Math.floor(q / 10), r = q % 10;
    const group = scoreSingleGroup(gray, w, h, profile.p1X[b], profile.p1Y[r], offsets, 'p1', classifyChoice, profile);
    const selectedIndex = /^[ABCD]$/.test(String(p1[q] || '')) ? 'ABCD'.indexOf(p1[q]) : null;
    const expected = String(expectedKey?.p1?.[q] ?? '').trim().toUpperCase();
    const selected = String(p1[q] ?? '').toUpperCase();
    const wrongSelectedIndex = selected && !isInvalidMarkStatus(p1Status[q]) && /^[ABCD]$/.test(expected) && selected !== expected
      ? selectedIndex : null;
    for (let c = 0; c < 4; c++) {
      const selectedColor = wrongSelectedIndex === c && p1Status[q] !== 'RESIDUE' ? '#d32f2f' : null;
      drawBubble(profile.p1X[b][c], profile.p1Y[r], statusColor(group, c, p1Status[q], selectedIndex, selectedColor), 10);
    }
    if (p1Status[q] === 'RESIDUE' && selectedIndex != null) {
      drawDecisionBadge(profile.p1X[b][selectedIndex], profile.p1Y[r], 'RESIDUE', 10);
      if (wrongSelectedIndex === selectedIndex) drawWrongResidueDot(profile.p1X[b][selectedIndex], profile.p1Y[r], 10);
    }
    if (isUnresolvedMarkStatus(p1Status[q])) {
      const candidate = candidateIndices(group, p1Status[q])[0];
      if (candidate != null) drawDecisionBadge(profile.p1X[b][candidate], profile.p1Y[r], p1Status[q], 10);
    }
  }
  for (let q = 0; q < activeCounts.p2; q++) for (let r = 0; r < 4; r++) {
    const st = p2Status[q][r];
    const group = scoreSingleGroup(gray, w, h, profile.p2X[q], profile.p2Y[r], offsets, 'p2', classifyChoice, profile);
    const got = p2[q]?.[r];
    const expected = String(expectedKey?.p2?.[q]?.[r] ?? '').trim().toUpperCase();
    const expectedValid = ['Đ', 'D', 'S', 'SAI', 'TRUE', 'FALSE', '1', '0'].includes(expected);
    const wrong = got != null && expectedValid && !isInvalidMarkStatus(st) && got !== expectedTrue(expected);
    const selectedIndex = got == null ? null : (got ? 0 : 1);
    for (let c = 0; c < 2; c++) {
      const selectedColor = wrong && selectedIndex === c && st !== 'RESIDUE' ? '#d32f2f' : null;
      drawBubble(profile.p2X[q][c], profile.p2Y[r], statusColor(group, c, st, selectedIndex, selectedColor), 10);
    }
    if (st === 'RESIDUE' && selectedIndex != null) {
      drawDecisionBadge(profile.p2X[q][selectedIndex], profile.p2Y[r], st, 10);
      if (wrong && selectedIndex != null) drawWrongResidueDot(profile.p2X[q][selectedIndex], profile.p2Y[r], 10);
    }
    if (isUnresolvedMarkStatus(st)) {
      const candidate = candidateIndices(group, st)[0];
      if (candidate != null) drawDecisionBadge(profile.p2X[q][candidate], profile.p2Y[r], st, 10);
    }
  }
  for (let q = 0; q < activeCounts.p3; q++) {
    const meta = p3Meta[q];
    const expected = parseComparable(expectedKey?.p3?.[q]);
    const got = parseComparable(p3[q]);
    const wrong = expected != null && got != null && !((meta?.columnStatuses || []).some(isInvalidMarkStatus)) && Math.abs(expected - got) > 1e-8;
    const selectedTokens = meta?.tokensByColumn || [];
    for (let c = 0; c < 4; c++) {
      const mode = p3ColumnOverlayMode(meta, c);
      if (mode === 'UNUSED') continue;
      const selectedToken = selectedTokens[c] == null ? null : String(selectedTokens[c]);
      const selectedColor = wrong && selectedToken != null ? '#d32f2f' : null;
      for (let r = 0; r < 10; r++) {
        const token = String(r);
        const color = p3BubbleOverlayColor(meta, c, token, selectedToken === token ? selectedColor : null);
        drawBubble(profile.p3X[q][c], profile.p3Y[r], color || '#aab5ae', 9.5);
      }
      const columnStatus = meta?.columnStatuses?.[c] || 'EMPTY';
      const candidateToken = meta?.candidateTokensByColumn?.[c] ?? null;
      if (['RESIDUE', 'DOUBLE', 'UNCERTAIN'].includes(columnStatus)) {
        const badgeToken = selectedToken ?? candidateToken;
        if (/^\d$/.test(String(badgeToken ?? ''))) drawDecisionBadge(profile.p3X[q][c], profile.p3Y[Number(badgeToken)], columnStatus, 9.5);
      }
      if (wrong && columnStatus === 'RESIDUE' && selectedToken != null && /^\d$/.test(selectedToken)) {
        drawWrongResidueDot(profile.p3X[q][c], profile.p3Y[Number(selectedToken)], 9.5);
      }
      const specialY = c === 0 ? profile.p3MinusY : (c === 1 || c === 2 ? profile.p3CommaY : null);
      const specialToken = c === 0 ? '-' : (c === 1 || c === 2 ? ',' : null);
      if (specialY != null) {
        const color = p3BubbleOverlayColor(meta, c, specialToken, selectedToken === specialToken ? selectedColor : null);
        drawBubble(profile.p3X[q][c], specialY, color || '#aab5ae', 9.5);
        const specialCandidate = candidateToken === specialToken
          || (columnStatus === 'DOUBLE' && meta?.secondCandidateTokensByColumn?.[c] === specialToken);
        if (specialCandidate && ['RESIDUE', 'DOUBLE', 'UNCERTAIN'].includes(columnStatus)) {
          drawDecisionBadge(profile.p3X[q][c], specialY, columnStatus, 9.5);
        }
        if (wrong && columnStatus === 'RESIDUE' && selectedToken === specialToken) {
          drawWrongResidueDot(profile.p3X[q][c], specialY, 9.5);
        }
      }
    }
  }
  // Identity is rendered in the scored-summary area by app.js so it does not
  // obscure the printed form title on the worker's intermediate overlay.
  const encodeStart = performance.now();
  const overlayBlob = await canvas.convertToBlob({ type: 'image/png' });
  const warpedCanvas = new OffscreenCanvas(w, h);
  warpedCanvas.getContext('2d').putImageData(warped, 0, 0);
  const warpedBlob = await warpedCanvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
  perf.encodeMs = performance.now() - encodeStart;
  perf.totalMs = performance.now() - scanStartedAt;
  answers.diagnostics.performance = { ...perf };
  return { valid: true, warnings, markerCount: best.markers.length, fiducialCount: fiducials.length, orientation: best.angle, answers, overlayBlob, warpedBlob, perf };
}

self.onmessage = async (event) => {
  const { id, type, bitmap, orientation, activeCounts, answerKeys, formType, selectedCandidate, selectedCenter, readSbd = true, measureSharpness = false, streamRecognition = false } = event.data || {};
  try {
    if (!bitmap) throw new Error('Thiếu dữ liệu ảnh');
    if (type === 'quality') {
      const result = qualityForBitmap(bitmap, formType, selectedCenter, measureSharpness);
      bitmap.close?.();
      self.postMessage({ id, type, result });
    } else if (type === 'captureQuality') {
      const result = captureQualityForBitmap(bitmap, formType, selectedCenter);
      bitmap.close?.();
      self.postMessage({ id, type, result });
    } else if (type === 'scan') {
      const result = await scanBitmap(bitmap, orientation, activeCounts, answerKeys, formType, selectedCandidate, readSbd !== false,
        streamRecognition ? partial => self.postMessage({ id, type, stage: 'recognized', result: partial }) : null);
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
self.__OMR_TEST__ = { measureBubble, readShortAnswer, decodeShortAnswerColumns, p3ColumnOverlayMode, p3BubbleOverlayColor, normalizeActiveCounts, classifyDigitColumn, detectHTKIdentityTicks, readDigitColumns, classifyChoice, getTemplateProfile, findSheetCandidates, buildPairsFromCorners, chooseSheetCandidate, buildAdaptiveThresholdMap, findPreselectionComponents, getCameraGeometryResult, captureQualityForBitmap };
