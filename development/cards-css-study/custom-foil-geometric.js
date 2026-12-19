(() => {
  const FALLBACK_WIDTH = 360;
  const FALLBACK_HEIGHT = 501;
  const TAU = Math.PI * 2;

  const number = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const range = (random, min, max) => min + random() * (max - min);
  const color = (hue, saturation = 94, lightness = 66, alpha = 1) =>
    `hsla(${((hue % 360) + 360) % 360} ${saturation}% ${lightness}% / ${alpha})`;

  function lightLevel(light, phase) {
    const x = number(light.x, 0);
    const y = number(light.y, 0);
    const angleMatch = x * Math.cos(phase) + y * Math.sin(phase);
    const movement = Math.min(1, Math.hypot(x, y));
    const slide = number(light.slide, 0);
    return clamp(0.35 + Math.cos(phase) * 0.12 + angleMatch * 0.29 + movement * 0.33 + Math.sin(phase + slide * Math.PI) * 0.07, 0.12, 1);
  }

  function foilGradient(ctx, x, y, length, hue, phase, light) {
    const xShift = number(light.x, 0) * 0.55 + number(light.slide, 0) * 0.38;
    const yShift = number(light.y, 0) * 0.55 - number(light.slide, 0) * 0.22;
    const dx = Math.cos(phase) * length * 0.5;
    const dy = Math.sin(phase) * length * 0.5;
    const gradient = ctx.createLinearGradient(
      x - dx + xShift * length, y - dy + yShift * length,
      x + dx + xShift * length, y + dy + yShift * length,
    );
    const bright = lightLevel(light, phase);
    const colorPhase = number(light.x, 0) * 55 + number(light.y, 0) * 33 + number(light.slide, 0) * 74;
    gradient.addColorStop(0, color(hue + colorPhase - 52, 92, 59, 0.18 + bright * 0.45));
    gradient.addColorStop(0.43, color(hue + colorPhase + 8, 98, 68, 0.28 + bright * 0.48));
    gradient.addColorStop(0.51, color(hue + colorPhase + 35, 42, 97, 0.26 + bright * 0.45));
    gradient.addColorStop(0.61, color(hue + colorPhase + 94, 98, 68, 0.23 + bright * 0.46));
    gradient.addColorStop(1, color(hue + colorPhase + 148, 92, 57, 0.14 + bright * 0.4));
    return gradient;
  }

  function polygon(points) {
    const path = new Path2D();
    path.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y);
    path.closePath();
    return path;
  }

  function drawDots(ctx, light, dots) {
    for (const dot of dots) {
      const level = lightLevel(light, dot.phase);
      const { x, y } = dot;
      const gradient = ctx.createRadialGradient(
        x - (light.x * 0.60 + light.glossX * 0.20) * dot.radius,
        y - (light.y * 0.60 + light.glossY * 0.20) * dot.radius,
        dot.radius * 0.04,
        x,
        y,
        dot.radius,
      );
      const spectrum = dot.hue + number(light.x, 0) * 48 + number(light.y, 0) * 28 + number(light.slide, 0) * 54;
      gradient.addColorStop(0, color(spectrum, 34, 100, 0.2 + level * 0.62));
      gradient.addColorStop(0.18, color(spectrum, 100, 79, 0.24 + level * 0.68));
      gradient.addColorStop(0.36, color(spectrum + 62, 100, 68, 0.24 + level * 0.64));
      gradient.addColorStop(0.54, color(spectrum + 132, 98, 65, 0.2 + level * 0.62));
      gradient.addColorStop(0.72, color(spectrum + 204, 100, 66, 0.17 + level * 0.58));
      gradient.addColorStop(0.88, color(spectrum + 276, 100, 72, 0.12 + level * 0.48));
      gradient.addColorStop(1, color(spectrum + 360, 100, 50, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, dot.radius, 0, TAU);
      ctx.fill();
    }
  }

  function createDotPattern({ width, height, random, settings }) {
    const scale = Math.sqrt(number(settings.glitterSize, 30) / 30 * number(settings.patternSize, 1));
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const count = Math.round(150 * density * clamp(Math.sqrt(30 / number(settings.glitterSize, 30)), 0.7, 1.35));
    const clusters = Array.from({ length: 11 }, () => ({
      x: range(random, 0, width), y: range(random, 0, height),
      spread: range(random, 22, 74), count: Math.round(count / 11),
    }));
    const dots = [];
    for (const cluster of clusters) {
      for (let i = 0; i < cluster.count; i++) {
        const x = cluster.x + (random() + random() + random() - 1.5) * cluster.spread;
        const y = cluster.y + (random() + random() + random() - 1.5) * cluster.spread;
        if (x < -8 || x > width + 8 || y < -8 || y > height + 8) continue;
        dots.push({
          x, y,
          radius: range(random, 1.65, 5.2) * scale,
          hue: range(random, 0, 360),
          phase: range(random, 0, TAU),
        });
      }
    }
    return (ctx, light) => drawDots(ctx, light, dots);
  }

  function createShardPattern({ width, height, random, settings }) {
    const maximumLength = width / (6 * Math.hypot(1, 1 / 3));
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const spacing = clamp(number(settings.lineSpace, 5) / density, 2, 10);
    const scale = Math.sqrt(number(settings.glitterSize, 45) / 45 * number(settings.patternSize, 1));
    const count = Math.round(56 * Math.sqrt(5 / spacing));
    const shards = [];

    for (let i = 0; i < count; i++) {
      const length = Math.min(maximumLength, range(random, maximumLength * 0.27, maximumLength) * scale);
      const thickness = length / 3;
      const xMin = -length / 2;
      const xMax = length / 2;
      const yMin = -thickness / 2;
      const yMax = thickness / 2;
      // Cut across a long rectangle, retaining either its triangle or its trapezoid.
      const cutX = xMin + length * range(random, 0.16, 0.57);
      const local = random() < 0.42
        ? [{ x: xMin, y: yMin }, { x: xMax, y: yMin }, { x: cutX, y: yMax }]
        : [{ x: cutX, y: yMin }, { x: xMax, y: yMin }, { x: xMax, y: yMax }, { x: xMin, y: yMax }];
      const rotation = range(random, 0, TAU);
      const cosine = Math.cos(rotation);
      const sine = Math.sin(rotation);
      const centerX = range(random, 0, width);
      const centerY = range(random, 0, height);
      const points = local.map((point) => ({
        x: centerX + point.x * cosine - point.y * sine,
        y: centerY + point.x * sine + point.y * cosine,
      }));
      const center = points.reduce((result, point) => ({ x: result.x + point.x / points.length, y: result.y + point.y / points.length }), { x: 0, y: 0 });
      shards.push({
        path: polygon(points), center, length,
        hue: range(random, 0, 360), phase: rotation + range(random, -0.7, 0.7),
      });
    }

    return (ctx, light) => {
      for (const shard of shards) {
        const level = lightLevel(light, shard.phase);
        ctx.globalAlpha = 0.10 + level ** 1.8 * 0.90;
        ctx.fillStyle = foilGradient(ctx, shard.center.x, shard.center.y, shard.length, shard.hue, shard.phase, light);
        ctx.fill(shard.path);
        ctx.globalAlpha = 0.22 + level * 0.55;
        ctx.lineWidth = 0.42;
        ctx.strokeStyle = color(shard.hue + number(light.slide, 0) * 76 + 34, 90, 91, 0.74);
        ctx.stroke(shard.path);
        ctx.globalAlpha = 1;
      }
    };
  }

  function createSquarePattern({ width, height, random, settings }) {
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const size = clamp(number(settings.patternSize, 1), 0.5, 1.8);
    const cellSize = clamp((29 + (number(settings.lineSpace, 5) - 5) * 2.1) * size / density, 12, 60) * 4;
    const offsetX = range(random, -cellSize, 0);
    const offsetY = range(random, -cellSize, 0);
    const tiles = [];
    for (let y = offsetY; y < height + cellSize; y += cellSize) {
      for (let x = offsetX; x < width + cellSize; x += cellSize) {
        const gap = clamp(cellSize * 0.06, 3, 12);
        const inset = range(random, gap * 0.42, gap * 0.58);
        const w = cellSize - inset * 2;
        const h = cellSize - inset * 2;
        const path = new Path2D();
        path.rect(x + inset, y + inset, w, h);
        tiles.push({
          x: x + inset, y: y + inset, w, h,
          hue: (x / cellSize * 37 + y / cellSize * 71 + range(random, 0, 48)) % 360,
          phase: range(random, 0, TAU),
          path,
        });
      }
    }
    return (ctx, light) => {
      for (const tile of tiles) {
        const level = lightLevel(light, tile.phase);
        ctx.fillStyle = color(tile.hue + number(light.x, 0) * 62 + number(light.slide, 0) * 36, 95, 66, 0.035 + level * 0.08);
        ctx.fill(tile.path);
        ctx.lineWidth = 1.35;
        ctx.strokeStyle = foilGradient(ctx, tile.x + tile.w / 2, tile.y + tile.h / 2, cellSize * 1.4, tile.hue, tile.phase, light);
        ctx.globalAlpha = 0.44 + level * 0.48;
        ctx.stroke(tile.path);
        ctx.globalAlpha = 1;
      }
    };
  }

  function makeTrace(points) {
    const path = new Path2D();
    path.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y);
    return path;
  }

  function chipTrace(ctx, trace, light) {
    const level = lightLevel(light, trace.phase);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = trace.width * 3.9;
    ctx.globalAlpha = 0.055 + level * 0.115;
    ctx.strokeStyle = color(trace.hue, 100, 68, 0.7);
    ctx.stroke(trace.path);
    ctx.lineWidth = trace.width * 1.7;
    ctx.globalAlpha = 0.33 + level * 0.56;
    ctx.strokeStyle = foilGradient(ctx, trace.x, trace.y, trace.length, trace.hue, trace.phase, light);
    ctx.stroke(trace.path);
    ctx.globalAlpha = 1;
  }

  function createChipOne({ width, height, random, settings }) {
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const size = clamp(number(settings.patternSize, 1), 0.5, 1.8);
    const center = { x: width * 0.5, y: height * 0.49 };
    const chipWidth = width * 0.22 * size;
    const chipHeight = height * 0.16 * size;
    const traces = [];
    const nodes = [];
    const add = (points, traceWidth = 1) => {
      const x = points.reduce((sum, point) => sum + point.x / points.length, 0);
      const y = points.reduce((sum, point) => sum + point.y / points.length, 0);
      const length = points.reduce((sum, point, index) => index ? sum + Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y) : sum, 0);
      traces.push({ path: makeTrace(points), x, y, length, width: traceWidth, phase: range(random, 0, TAU), hue: range(random, 0, 360) });
    };

    for (const side of [-1, 1]) {
      const routeCount = Math.round(9 * density);
      for (let i = 0; i < routeCount; i++) {
        const progress = routeCount > 1 ? i / (routeCount - 1) : 0.5;
        const startY = center.y - chipHeight * 0.4 + progress * chipHeight * 0.8;
        const stopX = side < 0 ? range(random, 6, width * 0.28) : range(random, width * 0.72, width - 6);
        const laneX = side < 0 ? center.x - chipWidth * range(random, 0.9, 1.5) : center.x + chipWidth * range(random, 0.9, 1.5);
        const laneY = clamp(startY + range(random, -76, 76), 12, height - 12);
        add([{ x: center.x + side * chipWidth * 0.5, y: startY }, { x: laneX, y: startY }, { x: laneX, y: laneY }, { x: stopX, y: laneY }], range(random, 0.55, 1.3) * size);
        nodes.push({ x: laneX, y: laneY, radius: range(random, 1.1, 2.6) * size, phase: range(random, 0, TAU), hue: range(random, 0, 360) });
      }
    }

    for (let i = 0, count = Math.round(11 * density); i < count; i++) {
      const y = range(random, 20, height - 20);
      const x = range(random, 18, width - 18);
      const widthLane = range(random, width * 0.18, width * 0.58);
      const stopX = clamp(x + widthLane * (random() < 0.5 ? -1 : 1), 12, width - 12);
      add([{ x, y }, { x: x + range(random, -20, 20), y }, { x: x + range(random, -20, 20), y: y + range(random, -30, 30) }, { x: stopX, y: y + range(random, -30, 30) }], range(random, 0.4, 0.85) * size);
    }

    const chip = new Path2D();
    chip.rect(center.x - chipWidth * 0.5, center.y - chipHeight * 0.5, chipWidth, chipHeight);
    const inner = new Path2D();
    inner.rect(center.x - chipWidth * 0.34, center.y - chipHeight * 0.33, chipWidth * 0.68, chipHeight * 0.66);
    const pins = [];
    for (let i = 0; i < 8; i++) {
      const x = center.x - chipWidth * 0.36 + i * chipWidth * 0.72 / 7;
      pins.push(makeTrace([{ x, y: center.y - chipHeight * 0.5 }, { x, y: center.y - chipHeight * 0.72 }]), makeTrace([{ x, y: center.y + chipHeight * 0.5 }, { x, y: center.y + chipHeight * 0.72 }]));
    }

    return (ctx, light) => {
      for (const trace of traces) chipTrace(ctx, trace, light);
      for (const path of pins) {
        ctx.lineWidth = 1.65;
        ctx.globalAlpha = 0.42 + Math.min(1, Math.hypot(number(light.x, 0), number(light.y, 0))) * 0.45;
        ctx.strokeStyle = color(175 + number(light.slide, 0) * 100, 93, 74, 0.8);
        ctx.stroke(path);
      }
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.72 + Math.min(1, Math.hypot(number(light.x, 0), number(light.y, 0))) * 0.25;
      ctx.strokeStyle = foilGradient(ctx, center.x, center.y, chipWidth, 184, Math.atan2(number(light.y, 0), number(light.x, 1)), light);
      ctx.stroke(chip);
      ctx.lineWidth = 1.15;
      ctx.stroke(inner);
      for (const node of nodes) {
        const level = lightLevel(light, node.phase);
        ctx.globalAlpha = 0.28 + level * 0.58;
        ctx.fillStyle = color(node.hue + number(light.slide, 0) * 70, 100, 73, 0.94);
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  }

  function createChipTwo({ width, height, random, settings }) {
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const size = clamp(number(settings.patternSize, 1), 0.5, 1.8);
    const center = { x: width * 0.5, y: height * 0.49 };
    const traces = [];
    const nodes = [];
    const hexes = [];
    const add = (points, traceWidth = 0.8) => {
      const x = points.reduce((sum, point) => sum + point.x / points.length, 0);
      const y = points.reduce((sum, point) => sum + point.y / points.length, 0);
      const length = points.reduce((sum, point, index) => index ? sum + Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y) : sum, 0);
      traces.push({ path: makeTrace(points), x, y, length, width: traceWidth, phase: range(random, 0, TAU), hue: range(random, 0, 360) });
    };

    const hexPath = (x, y, radius, rotation) => {
      const vertices = Array.from({ length: 6 }, (_, index) => {
        const angle = rotation + index * TAU / 6;
        return { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
      });
      return polygon(vertices);
    };

    for (let ring = 0, ringCount = Math.max(2, Math.round(4 * density)); ring < ringCount; ring++) {
      hexes.push({ path: hexPath(center.x, center.y, (21 + ring * 23) * size, Math.PI / 6), phase: ring * 0.78, hue: 173 + ring * 49 });
    }
    for (let ring = 0, ringCount = Math.max(3, Math.round(6 * density)); ring < ringCount; ring++) {
      const radius = (48 + ring * 38) * size;
      for (let side = 0; side < 6; side++) {
        const angle = side * TAU / 6 + range(random, -0.09, 0.09);
        const start = { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
        const middleRadius = Math.min(width * 0.48, radius + range(random, 28, 75));
        const middle = { x: center.x + Math.cos(angle + range(random, -0.2, 0.2)) * middleRadius, y: center.y + Math.sin(angle + range(random, -0.2, 0.2)) * middleRadius };
        const direction = random() < 0.5 ? -1 : 1;
        const stop = { x: middle.x + Math.cos(angle + direction * Math.PI / 3) * range(random, 20, 78), y: middle.y + Math.sin(angle + direction * Math.PI / 3) * range(random, 20, 78) };
        add([start, middle, stop], range(random, 0.42, 1.0) * size);
        nodes.push({ x: middle.x, y: middle.y, radius: range(random, 1.2, 2.4) * size, phase: angle, hue: range(random, 0, 360) });
      }
    }
    for (let i = 0, count = Math.round(18 * density); i < count; i++) {
      const angle = range(random, 0, TAU);
      const startR = range(random, 58, 180);
      const endR = Math.min(width * 0.72, startR + range(random, 22, 70));
      const middleR = (startR + endR) * 0.5;
      const bend = range(random, -0.38, 0.38);
      add([
        { x: center.x + Math.cos(angle) * startR, y: center.y + Math.sin(angle) * startR },
        { x: center.x + Math.cos(angle + bend) * middleR, y: center.y + Math.sin(angle + bend) * middleR },
        { x: center.x + Math.cos(angle + bend) * endR, y: center.y + Math.sin(angle + bend) * endR },
      ], range(random, 0.4, 0.85) * size);
    }

    return (ctx, light) => {
      for (const trace of traces) chipTrace(ctx, trace, light);
      for (const hex of hexes) {
        const level = lightLevel(light, hex.phase);
        ctx.lineWidth = 1.5 + level * 0.9;
        ctx.globalAlpha = 0.41 + level * 0.48;
        ctx.strokeStyle = foilGradient(ctx, center.x, center.y, width * 0.7, hex.hue, hex.phase + number(light.slide, 0), light);
        ctx.stroke(hex.path);
      }
      for (const node of nodes) {
        const level = lightLevel(light, node.phase);
        ctx.globalAlpha = 0.29 + level * 0.57;
        ctx.fillStyle = color(node.hue + number(light.x, 0) * 76, 100, 75, 0.93);
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  }

  const width = (value) => Math.max(1, number(value, FALLBACK_WIDTH));
  const height = (value) => Math.max(1, number(value, FALLBACK_HEIGHT));
  const createPattern = (factory) => (options = {}) => factory({
    ...options,
    width: width(options.width),
    height: height(options.height),
    random: typeof options.random === "function" ? options.random : Math.random,
    settings: options.settings || {},
  });

  Object.assign(window.NikkeCustomFoilPatterns ||= {}, {
    studio_shards: createPattern(createShardPattern),
    studio_square: createPattern(createSquarePattern),
    studio_chip_1: createPattern(createChipOne),
  });
})();

// Previewer-only candidate patterns retained from Request 1 (not in game).
(() => {
  const FALLBACK_WIDTH = 504;
  const FALLBACK_HEIGHT = 702;
  const TAU = Math.PI * 2;

  const number = (value, fallback) => (Number.isFinite(value) ? value : fallback);
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const range = (random, min, max) => min + random() * (max - min);

  function polygon(points) {
    const path = new Path2D();
    path.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) path.lineTo(points[i].x, points[i].y);
    path.closePath();
    return path;
  }

  function tracePolyline(ctx, points) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }

  function carveScanlines(ctx, width, height, pitch, cutAlpha = 0.36) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = `rgba(0,0,0,${cutAlpha})`;
    const bar = Math.max(0.8, pitch * 0.42);
    for (let y = 0; y < height; y += pitch) {
      ctx.fillRect(0, y, width, bar);
    }
    ctx.restore();
  }

  // 2. 芯片闪 2 · RKC: interlocking 45°/90° geometric circuit chevrons & stepped parallel bus blocks inside an elliptical hotspot.
  function createChipTwo({ width, height, random, settings, optical }) {
    const unit = optical.unit;
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const size = clamp(number(settings.patternSize, 1), 0.5, 1.8);
    const maskBuf = optical.createBuffer(width, height);
    const workBuf = optical.createBuffer(width, height);
    const mctx = maskBuf.ctx;

    mctx.save();
    mctx.strokeStyle = "#ffffff";
    mctx.fillStyle = "#ffffff";
    mctx.lineCap = "square";
    mctx.lineJoin = "miter";

    const clusterCount = Math.max(6, Math.round(12 * density));
    const step = 4.4 * unit * Math.sqrt(size);

    for (let k = 0; k < clusterCount; k += 1) {
      const originX = range(random, 0.08, 0.92) * width;
      const originY = range(random, 0.08, 0.92) * height;
      const lanes = 3 + Math.floor(random() * 4);
      const dirX = random() < 0.5 ? 1 : -1;
      const dirY = random() < 0.5 ? 1 : -1;
      const traceW = range(random, 1.7, 2.6) * unit * size;
      mctx.lineWidth = traceW;

      const leg1 = range(random, 26, 64) * unit * size;
      const leg2 = range(random, 24, 58) * unit * size;
      const leg3 = range(random, 22, 62) * unit * size;

      for (let l = 0; l < lanes; l += 1) {
        const off = (l - (lanes - 1) / 2) * step;
        const p0 = { x: originX + off, y: originY - off * 0.35 };
        const p1 = { x: p0.x + dirX * leg1 * 0.45, y: p0.y };
        const p2 = { x: p1.x + dirX * leg2 * 0.707, y: p1.y + dirY * leg2 * 0.707 };
        const p3 = { x: p2.x, y: p2.y + dirY * leg3 * 0.6 };
        const p4 = { x: p3.x - dirX * leg1 * 0.5, y: p3.y + dirY * leg1 * 0.5 };
        tracePolyline(mctx, [p0, p1, p2, p3, p4]);
      }

      // Octagonal/chamfered silicon node at cluster anchor
      if (random() < 0.75) {
        const bw = range(random, 14, 28) * unit * size;
        const bh = range(random, 14, 28) * unit * size;
        const ch = Math.min(bw, bh) * 0.28;
        const x = originX - bw / 2;
        const y = originY - bh / 2;
        mctx.beginPath();
        mctx.moveTo(x + ch, y);
        mctx.lineTo(x + bw - ch, y);
        mctx.lineTo(x + bw, y + ch);
        mctx.lineTo(x + bw, y + bh - ch);
        mctx.lineTo(x + bw - ch, y + bh);
        mctx.lineTo(x + ch, y + bh);
        mctx.lineTo(x, y + bh - ch);
        mctx.lineTo(x, y + ch);
        mctx.closePath();
        mctx.fill();
      }
    }

    // Concentric stepped chamfered circuit frames around center-ish hubs
    const hubs = [
      { x: width * 0.52, y: height * 0.44 },
      { x: width * 0.32, y: height * 0.64 },
      { x: width * 0.68, y: height * 0.28 },
    ];
    for (const hub of hubs) {
      const rings = Math.max(2, Math.round(3 * density));
      for (let r = 0; r < rings; r += 1) {
        const rad = (18 + r * 14) * unit * size;
        const ch = rad * 0.35;
        mctx.lineWidth = (1.35 + (r % 2) * 0.55) * unit * size;
        mctx.beginPath();
        mctx.moveTo(hub.x - rad + ch, hub.y - rad);
        mctx.lineTo(hub.x + rad - ch, hub.y - rad);
        mctx.lineTo(hub.x + rad, hub.y - rad + ch);
        mctx.lineTo(hub.x + rad, hub.y + rad - ch);
        mctx.lineTo(hub.x + rad - ch, hub.y + rad);
        mctx.lineTo(hub.x - rad + ch, hub.y + rad);
        mctx.lineTo(hub.x - rad, hub.y + rad - ch);
        mctx.lineTo(hub.x - rad, hub.y - rad + ch);
        mctx.closePath();
        mctx.stroke();
      }
    }

    // Fine horizontal micro-grating lines
    carveScanlines(mctx, width, height, 2.2 * unit, 0.36);
    mctx.restore();

    const spotAngle = -26 * Math.PI / 180;
    const rx = width * 0.31;
    const ry = height * 0.41;

    return (ctx, light) => {
      const { cx, cy, phase } = optical.lightCenter(light, width, height);
      const hueShift = phase + (light.y || 0) * 55;

      optical.composeLitMask(
        ctx,
        workBuf,
        maskBuf.canvas,
        width,
        height,
        (wctx) => {
          wctx.fillStyle = optical.makeRainbowGradient(
            wctx,
            cx - width * 0.28,
            cy - height * 0.28,
            cx + width * 0.28,
            cy + height * 0.28,
            hueShift,
            1,
            1.5,
            64,
            100,
          );
          wctx.fillRect(0, 0, width, height);
        },
        (wctx) => {
          optical.makeSpotMask(wctx, cx, cy, rx, ry, spotAngle, 1, 0);
        },
        0.06,
      );

      // Crisp inner spotlight core
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.55;
      optical.composeLitMask(
        ctx,
        workBuf,
        maskBuf.canvas,
        width,
        height,
        (wctx) => {
          wctx.fillStyle = optical.makeRainbowGradient(
            wctx,
            cx - width * 0.14,
            cy - height * 0.16,
            cx + width * 0.14,
            cy + height * 0.16,
            hueShift + 70,
            1,
            1.1,
            84,
            90,
          );
          wctx.fillRect(0, 0, width, height);
        },
        (wctx) => {
          optical.makeSpotMask(wctx, cx, cy, rx * 0.48, ry * 0.5, spotAngle, 1, 0);
        },
        0,
      );
      ctx.restore();
    };
  }

  // 4. 方形闪 · DTC: tight Duel Terminal mosaic checkerboard with micro-grating lines inside a sweeping specular band.
  function createDtcSquares({ width, height, random, settings, optical }) {
    const unit = optical.unit;
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const size = clamp(number(settings.patternSize, 1), 0.5, 1.8);
    const cols = Math.max(6, Math.round(11 * density / Math.sqrt(size)));
    const cell = width / cols;
    const rows = Math.ceil(height / cell);
    const gap = Math.max(1.4 * unit, cell * 0.08);
    const tileSize = Math.max(4, cell - gap);

    // Pre-build micro-grating patterns (vertical and horizontal)
    const pitch = Math.max(2.0 * unit, 2.5 * unit);
    const makeGrating = (vertical) => {
      const buf = optical.createBuffer(Math.ceil(pitch * 4), Math.ceil(pitch * 4));
      const gctx = buf.ctx;
      gctx.fillStyle = "rgba(255,255,255,1)";
      gctx.fillRect(0, 0, buf.canvas.width, buf.canvas.height);
      gctx.fillStyle = "rgba(255,255,255,0.42)";
      gctx.globalCompositeOperation = "destination-out";
      for (let p = 0; p < buf.canvas.width; p += pitch) {
        if (vertical) gctx.fillRect(p, 0, pitch * 0.44, buf.canvas.height);
        else gctx.fillRect(0, p, buf.canvas.width, pitch * 0.44);
      }
      return gctx.createPattern(buf.canvas, "repeat");
    };
    const vGrating = makeGrating(true);
    const hGrating = makeGrating(false);

    const tiles = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = c * cell + gap * 0.5;
        const y = r * cell + gap * 0.5;
        tiles.push({
          x,
          y,
          cx: x + tileSize * 0.5,
          cy: y + tileSize * 0.5,
          vertical: (r + c) % 2 === 0,
          hue: ((c * 43 + r * 79) + range(random, -18, 18)) % 360,
          shimmer: 0.72 + random() * 0.28,
          phase: range(random, -0.35, 0.35),
        });
      }
    }

    const workTile = optical.createBuffer(Math.ceil(tileSize + 4), Math.ceil(tileSize + 4));

    return (ctx, light) => {
      const { cx, cy, phase } = optical.lightCenter(light, width, height);
      const halfBand = width * 0.175;
      const cosA = Math.cos(0.42);
      const sinA = Math.sin(0.42);

      for (const tile of tiles) {
        const dx = tile.cx - cx;
        const dy = tile.cy - cy;
        const across = dx * cosA + dy * sinA;
        const along = -dx * sinA + dy * cosA;
        const band = optical.beam(across + tile.phase * halfBand * 0.55, halfBand)
          * optical.beam(along, height * 0.40);
        const flash = band * tile.shimmer;
        if (flash < 0.045) continue;

        const wctx = workTile.ctx;
        const tw = workTile.canvas.width;
        const th = workTile.canvas.height;
        wctx.save();
        wctx.globalCompositeOperation = "source-over";
        wctx.clearRect(0, 0, tw, th);
        const h0 = tile.hue + phase * 1.5;
        const grad = wctx.createLinearGradient(0, 0, tileSize, tileSize);
        const lightness = 60 + flash * 18;
        grad.addColorStop(0, optical.spectrumColor(h0, 1, lightness, 100));
        grad.addColorStop(0.5, optical.spectrumColor(h0 + 78, 1, lightness + 10, 100));
        grad.addColorStop(1, optical.spectrumColor(h0 + 156, 1, lightness, 100));
        wctx.fillStyle = grad;
        wctx.fillRect(0, 0, tileSize, tileSize);

        // Apply crisp Duel Terminal vertical/horizontal micro-grating
        wctx.globalCompositeOperation = "destination-in";
        wctx.fillStyle = tile.vertical ? vGrating : hGrating;
        wctx.fillRect(0, 0, tileSize, tileSize);
        wctx.restore();

        ctx.save();
        ctx.globalAlpha = clamp(flash * 1.05, 0, 1);
        ctx.drawImage(workTile.canvas, 0, 0, tileSize, tileSize, tile.x, tile.y, tileSize, tileSize);
        ctx.globalAlpha = flash * 0.68;
        ctx.lineWidth = 0.75 * unit;
        ctx.strokeStyle = optical.hsla(h0 + 72, 95, 86, 0.9);
        ctx.strokeRect(tile.x + 0.5, tile.y + 0.5, tileSize - 1, tileSize - 1);
        ctx.restore();
      }
    };
  }

  // 5. 点状块闪 · DT: crisp tiny circular holographic sequins twinkling only inside the moving specular sweep.
  function createDotPattern({ width, height, random, settings, optical }) {
    const unit = optical.unit;
    const density = clamp(number(settings.patternDensity, 1), 0.4, 2);
    const size = clamp(number(settings.patternSize, 1), 0.5, 1.8);
    const cols = Math.max(9, Math.round(14 * Math.sqrt(density)));
    const rows = Math.max(12, Math.round(20 * Math.sqrt(density)));
    const cellW = width / cols;
    const cellH = height / rows;
    const dots = [];

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (random() < 0.1) continue;
        const x = (c + 0.5 + range(random, -0.36, 0.36)) * cellW;
        const y = (r + 0.5 + range(random, -0.36, 0.36)) * cellH;
        dots.push({
          x,
          y,
          radius: range(random, 2.3, 4.9) * unit * Math.sqrt(size),
          hue: range(random, 0, 360),
          phase: range(random, -0.45, 0.45),
          angle: range(random, 0, Math.PI),
        });
      }
    }

    return (ctx, light) => {
      const { cx, cy, nx, ny, phase } = optical.lightCenter(light, width, height);
      const halfBand = width * 0.22;
      const cosA = Math.cos(0.45);
      const sinA = Math.sin(0.45);

      for (const dot of dots) {
        const dx = dot.x - cx;
        const dy = dot.y - cy;
        const across = dx * cosA + dy * sinA;
        const along = -dx * sinA + dy * cosA;
        const sweep = optical.beam(across + dot.phase * halfBand * 0.7, halfBand)
          * optical.beam(along, height * 0.44);
        const tiltShimmer = 0.72 + 0.28 * Math.cos(dot.phase * 9 + nx * 3.4 - ny * 2.2);
        const flash = sweep * tiltShimmer;
        if (flash < 0.04) continue;

        const r = dot.radius;
        const gx = Math.cos(dot.angle) * r;
        const gy = Math.sin(dot.angle) * r;
        const h0 = dot.hue + phase * 1.4;
        const grad = ctx.createLinearGradient(dot.x - gx, dot.y - gy, dot.x + gx, dot.y + gy);
        grad.addColorStop(0, optical.spectrumColor(h0, 1, 64, 100));
        grad.addColorStop(0.5, optical.spectrumColor(h0 + 84, 1, flash > 0.55 ? 86 : 70, 100));
        grad.addColorStop(1, optical.spectrumColor(h0 + 168, 1, 64, 100));

        ctx.save();
        ctx.globalAlpha = clamp(flash * 1.35, 0, 1);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, r, 0, TAU);
        ctx.fill();

        if (flash > 0.38) {
          ctx.fillStyle = `rgba(255,255,255,${clamp((flash - 0.38) * 1.55)})`;
          ctx.beginPath();
          ctx.arc(dot.x - r * 0.22, dot.y - r * 0.22, Math.max(0.8, r * 0.38), 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    };
  }

  const width = (value) => Math.max(1, number(value, 504));
  const height = (value) => Math.max(1, number(value, 702));
  const createPattern = (factory) => (options = {}) => factory({
    ...options,
    width: width(options.width),
    height: height(options.height),
    random: typeof options.random === "function" ? options.random : Math.random,
    settings: options.settings || {},
  });

  Object.assign(window.NikkeCustomFoilPatterns ||= {}, {
    studio_dtc_squares: createPattern(createDtcSquares),
    studio_dot_blocks: createPattern(createDotPattern),
    studio_chip_2: createPattern(createChipTwo),
  });
})();
