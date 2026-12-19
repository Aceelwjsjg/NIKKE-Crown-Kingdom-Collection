(() => {
  const WIDTH = 504;
  const HEIGHT = 702;
  const UNIT = WIDTH / 360;
  const MATERIAL_PREFIX = "foil_";
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const ease = (start, end, value) => {
    const amount = clamp((value - start) / (end - start));
    return amount * amount * (3 - 2 * amount);
  };
  const between = (random, min, max) => min + random() * (max - min);
  const hueNorm = (value) => ((value % 360) + 360) % 360;
  const hsla = (hue, saturation = 98, lightness = 58, alpha = 1) =>
    `hsla(${hueNorm(hue).toFixed(1)}, ${saturation}%, ${lightness}%, ${clamp(alpha)})`;
  const beam = (distance, halfWidth) => Math.exp(-((distance / Math.max(1e-4, halfWidth)) ** 2));

  function createBuffer(width = WIDTH, height = HEIGHT) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const ctx = canvas.getContext("2d");
    return { canvas, ctx };
  }

  function spectrumColor(hue, alpha = 1, lightness = 58, saturation = 98) {
    return hsla(hue, saturation, lightness, alpha);
  }

  function makeRainbowGradient(
    ctx,
    x0,
    y0,
    x1,
    y1,
    hueOffset = 0,
    alpha = 1,
    cycles = 1.2,
    lightness = 58,
    saturation = 98,
  ) {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    const stops = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
    // Anchor full prism hues: red-pink -> orange -> gold -> emerald -> cyan -> cobalt -> violet -> magenta
    const anchors = [346, 22, 50, 142, 186, 226, 274, 314, 346];
    for (let i = 0; i < stops.length; i += 1) {
      const t = stops[i];
      const baseHue = anchors[i] + hueOffset + t * 360 * (cycles - 1);
      gradient.addColorStop(t, hsla(baseHue, saturation, lightness, alpha));
    }
    return gradient;
  }

  function makeBeamMask(ctx, width, height, cx, cy, angleRad, halfWidth, peakAlpha = 1, baseAlpha = 0) {
    const nx = -Math.sin(angleRad);
    const ny = Math.cos(angleRad);
    const extent = halfWidth * 2.35;
    const gradient = ctx.createLinearGradient(
      cx - nx * extent,
      cy - ny * extent,
      cx + nx * extent,
      cy + ny * extent,
    );
    const stops = [0, 0.14, 0.28, 0.4, 0.5, 0.6, 0.72, 0.86, 1];
    for (const stop of stops) {
      const dist = (stop - 0.5) * 2 * extent;
      const g = beam(dist, halfWidth);
      const a = baseAlpha + (peakAlpha - baseAlpha) * g;
      gradient.addColorStop(stop, `rgba(255,255,255,${clamp(a)})`);
    }
    return gradient;
  }

  function makeSpotMask(ctx, cx, cy, rx, ry, angleRad = 0, peakAlpha = 1, baseAlpha = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);
    ctx.scale(Math.max(1e-3, rx), Math.max(1e-3, ry));
    const grad = ctx.createRadialGradient(0, 0, 0.04, 0, 0, 1);
    grad.addColorStop(0, `rgba(255,255,255,${clamp(peakAlpha)})`);
    grad.addColorStop(0.28, `rgba(255,255,255,${clamp(baseAlpha + (peakAlpha - baseAlpha) * 0.82)})`);
    grad.addColorStop(0.56, `rgba(255,255,255,${clamp(baseAlpha + (peakAlpha - baseAlpha) * 0.36)})`);
    grad.addColorStop(0.82, `rgba(255,255,255,${clamp(baseAlpha + (peakAlpha - baseAlpha) * 0.08)})`);
    grad.addColorStop(1, `rgba(255,255,255,${clamp(baseAlpha)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.restore();
  }

  function lightCenter(light, width = WIDTH, height = HEIGHT) {
    const gx = Number.isFinite(light.glossX) ? light.glossX : 0;
    const gy = Number.isFinite(light.glossY) ? light.glossY : 0;
    const lx = Number.isFinite(light.x) ? light.x : 0;
    const ly = Number.isFinite(light.y) ? light.y : 0;
    const slide = Number.isFinite(light.slide) ? light.slide : 0;
    const isIdle = Math.abs(gx) < 0.005 && Math.abs(gy) < 0.005 && Math.abs(lx) < 0.005 && Math.abs(ly) < 0.005;
    const nx = isIdle ? 0.14 : clamp(gx * 0.65 + lx * 0.35 + slide * 0.12, -1.08, 1.08);
    const ny = isIdle ? -0.12 : clamp(gy * 0.65 + ly * 0.35 - slide * 0.08, -1.08, 1.08);
    return {
      cx: width * (0.5 + nx * 0.5),
      cy: height * (0.5 + ny * 0.5),
      nx,
      ny,
      tilt: lx * 0.72 + ly * 0.48 + slide * 0.36,
      phase: lx * 58 + ly * 38 + slide * 44,
    };
  }

  function composeLitMask(targetCtx, workBuf, maskCanvas, width, height, drawSpectrum, drawEnvelope, baseAlpha = 0) {
    if (!workBuf?.ctx || !maskCanvas) return;
    if (baseAlpha > 0.002) {
      targetCtx.save();
      targetCtx.globalAlpha = baseAlpha;
      targetCtx.drawImage(maskCanvas, 0, 0, width, height);
      targetCtx.restore();
    }
    const wctx = workBuf.ctx;
    wctx.save();
    wctx.globalCompositeOperation = "source-over";
    wctx.globalAlpha = 1;
    wctx.clearRect(0, 0, width, height);
    drawSpectrum(wctx);
    wctx.globalCompositeOperation = "destination-in";
    wctx.drawImage(maskCanvas, 0, 0, width, height);
    if (typeof drawEnvelope === "function") {
      if (!workBuf._env || workBuf._env.canvas.width !== width || workBuf._env.canvas.height !== height) {
        workBuf._env = createBuffer(width, height);
      }
      const ectx = workBuf._env.ctx;
      ectx.save();
      ectx.globalCompositeOperation = "source-over";
      ectx.globalAlpha = 1;
      ectx.clearRect(0, 0, width, height);
      drawEnvelope(ectx);
      ectx.restore();
      wctx.globalCompositeOperation = "destination-in";
      wctx.drawImage(workBuf._env.canvas, 0, 0, width, height);
    }
    wctx.restore();
    targetCtx.drawImage(workBuf.canvas, 0, 0, width, height);
  }

  const optical = {
    unit: UNIT,
    clamp,
    ease,
    hue: hueNorm,
    hsla,
    beam,
    createBuffer,
    spectrumColor,
    makeRainbowGradient,
    makeBeamMask,
    makeSpotMask,
    lightCenter,
    composeLitMask,
  };

  function markSets(seed) {
    const random = window.NikkeHoloCards.mulberry32(seed);
    const dust = Array.from({ length: 148 }, () => ({
      x: random() * WIDTH,
      y: random() * HEIGHT,
      radius: between(random, 0.55, 1.35),
      phase: between(random, -0.8, 0.8),
      hue: between(random, 184, 320),
    }));
    const stars = Array.from({ length: 44 }, () => ({
      x: random() * WIDTH,
      y: random() * HEIGHT,
      arm: between(random, 5.5, 13.5),
      phase: between(random, -0.75, 0.75),
      hue: between(random, 185, 326),
      tilt: between(random, -0.14, 0.14),
    }));
    const scanBuf = createBuffer(WIDTH, HEIGHT);
    const sctx = scanBuf.ctx;
    sctx.strokeStyle = "rgba(255,255,255,0.68)";
    sctx.lineWidth = 0.85;
    sctx.beginPath();
    for (let y = -18; y < HEIGHT + 18; y += 3.2) {
      sctx.moveTo(0, y);
      sctx.lineTo(WIDTH, y - 14);
    }
    sctx.stroke();
    return { dust, stars, scanCanvas: scanBuf.canvas, workBuf: createBuffer(WIDTH, HEIGHT) };
  }

  function drawFourPointStar(context, x, y, arm, fill, coreAlpha) {
    const waist = Math.max(0.75, arm * 0.14);
    context.fillStyle = fill;
    context.beginPath();
    context.moveTo(x, y - arm);
    context.lineTo(x + waist, y - waist);
    context.lineTo(x + arm, y);
    context.lineTo(x + waist, y + waist);
    context.lineTo(x, y + arm);
    context.lineTo(x - waist, y + waist);
    context.lineTo(x - arm, y);
    context.lineTo(x - waist, y - waist);
    context.closePath();
    context.fill();
    context.fillStyle = `rgba(255,255,255,${clamp(coreAlpha)})`;
    context.beginPath();
    context.arc(x, y, Math.max(0.8, arm * 0.15), 0, Math.PI * 2);
    context.fill();
  }

  function paintGhostFoil(context, marks, light, visual) {
    const { cx, cy, nx, ny, phase } = lightCenter(light, WIDTH, HEIGHT);
    const beamAngle = -0.44 + nx * 0.18 - ny * 0.10;
    const cosA = Math.cos(beamAngle);
    const sinA = Math.sin(beamAngle);

    // Layer A1: Wide opalescent mother-of-pearl holographic veil
    const veilSpan = WIDTH * 0.62;
    const veil = context.createLinearGradient(
      cx - cosA * veilSpan, cy - sinA * veilSpan,
      cx + cosA * veilSpan, cy + sinA * veilSpan,
    );
    veil.addColorStop(0, "rgba(190,228,255,0)");
    veil.addColorStop(0.24, hsla(196 + phase * 0.35, 86, 84, 0.11));
    veil.addColorStop(0.39, hsla(296 + phase * 0.35, 78, 88, 0.20));
    veil.addColorStop(0.50, "rgba(255,255,255,0.30)");
    veil.addColorStop(0.61, hsla(182 + phase * 0.35, 88, 86, 0.19));
    veil.addColorStop(0.77, hsla(246 + phase * 0.35, 80, 84, 0.10));
    veil.addColorStop(1, "rgba(210,228,250,0)");
    context.fillStyle = veil;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // Layer A2: Crisp counter-gliding specular pearl-platinum mirror ribbon
    const rcx = WIDTH * (0.5 - nx * 0.28);
    const rcy = HEIGHT * (0.5 - ny * 0.22);
    const rSpan = WIDTH * 0.30;
    const ribbon = context.createLinearGradient(
      rcx - cosA * rSpan, rcy - sinA * rSpan,
      rcx + cosA * rSpan, rcy + sinA * rSpan,
    );
    ribbon.addColorStop(0, "rgba(220,242,255,0)");
    ribbon.addColorStop(0.34, "rgba(182,234,255,0.10)");
    ribbon.addColorStop(0.47, "rgba(246,248,255,0.28)");
    ribbon.addColorStop(0.52, "rgba(255,255,255,0.36)");
    ribbon.addColorStop(0.62, "rgba(232,208,255,0.12)");
    ribbon.addColorStop(1, "rgba(220,242,255,0)");
    context.fillStyle = ribbon;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    // Layer B: Ultra-fine hologram interference scanlines masked to the optical ridge
    composeLitMask(
      context,
      marks.workBuf,
      marks.scanCanvas,
      WIDTH,
      HEIGHT,
      (wctx) => {
        const opalescent = wctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
        opalescent.addColorStop(0, hsla(192 + phase * 0.5, 92, 82, 0.92));
        opalescent.addColorStop(0.35, hsla(268 + phase * 0.5, 85, 86, 0.92));
        opalescent.addColorStop(0.65, hsla(332 + phase * 0.5, 86, 86, 0.92));
        opalescent.addColorStop(1, hsla(184 + phase * 0.5, 92, 82, 0.92));
        wctx.fillStyle = opalescent;
        wctx.fillRect(0, 0, WIDTH, HEIGHT);
      },
      (ectx) => {
        ectx.fillStyle = makeBeamMask(ectx, WIDTH, HEIGHT, cx, cy, beamAngle + Math.PI / 2, WIDTH * 0.22, 0.30, 0);
        ectx.fillRect(0, 0, WIDTH, HEIGHT);
        ectx.globalCompositeOperation = "lighter";
        makeSpotMask(ectx, cx, cy, WIDTH * 0.42, HEIGHT * 0.34, beamAngle, 0.20, 0);
      },
      0.025,
    );

    // Layer C: Pinpoint silver micro-dust & crisp 4-point diamond star glints
    const density = clamp(visual.patternDensity ?? 1, 0.4, 2);
    const scale = Math.sqrt((visual.glitterSize ?? 22) / 22 * (visual.patternSize ?? 1));
    const dustCount = Math.min(marks.dust.length, Math.round(92 * density));
    for (let i = 0; i < dustCount; i += 1) {
      const glint = marks.dust[i];
      const dist = ((glint.x - cx) * cosA + (glint.y - cy) * sinA) / (WIDTH * 0.28);
      const shine = beam(dist + glint.phase * 0.32, 0.62);
      if (shine < 0.24) continue;
      const radius = Math.max(0.65, glint.radius * scale * 0.72);
      const tintHue = glint.hue + nx * 64 - ny * 42;
      context.fillStyle = hsla(tintHue, 74, 92, shine * 0.76);
      context.beginPath();
      context.arc(glint.x, glint.y, radius, 0, Math.PI * 2);
      context.fill();
    }

    const starCount = Math.min(marks.stars.length, Math.round(28 * density));
    for (let i = 0; i < starCount; i += 1) {
      const star = marks.stars[i];
      const dist = ((star.x - cx) * cosA + (star.y - cy) * sinA) / (WIDTH * 0.25);
      const shine = beam(dist + star.phase * 0.28, 0.56);
      if (shine < 0.30) continue;
      const arm = star.arm * scale * (0.58 + shine * 0.55);
      const tintHue = star.hue + nx * 70 - ny * 46;
      context.save();
      context.translate(star.x, star.y);
      context.rotate(star.tilt);
      drawFourPointStar(context, 0, 0, arm, hsla(tintHue, 82, 92, shine * 0.88), shine * 0.96);
      context.restore();
    }
  }

  const PATTERN_KEYS = {
    foil_aurora: "studio_aurora",
    foil_facet_blocks: "studio_shards",
    foil_square_grid: "studio_manufacturer",
    foil_chip_ukc: "studio_chip_1",
    foil_chip_rkc: "studio_chip_2",
    foil_dtc_squares: "studio_dtc_squares",
    foil_dot_blocks: "studio_dot_blocks",
    foil_ribbon_npr: "studio_ribbon_1",
    foil_ribbon_hpr: "studio_ribbon_2",
    foil_ribbon_espr: "studio_ribbon_3",
    foil_radial: "studio_radial",
    foil_latitude: "studio_graticule",
  };

  const SUPPLEMENTAL = {
    foil_ghost_white: paintGhostFoil,
  };

  function addCardLabels(front) {
    const title = document.createElement("span");
    title.className = "foil-material__title";
    title.textContent = "RAPI";
    title.setAttribute("aria-hidden", "true");

    const logo = document.createElement("span");
    logo.className = "foil-material__logo";
    logo.textContent = "NIKKE";
    logo.setAttribute("aria-hidden", "true");

    const emblem = document.createElement("span");
    emblem.className = "foil-material__emblem";
    emblem.setAttribute("aria-hidden", "true");
    front.append(title, logo, emblem);
  }

  const HIGH_RES_EFFECTS = new Set([
    "foil_diagonal_shard",
    "foil_diagonal_shard_a",
    "foil_diagonal_shard_b",
    "foil_diagonal_shard_c",
    "foil_diagonal_shard_c_white",
    "foil_diagonal_shard_d",
    "foil_ghost_white",
    "foil_chip_rkc",
    "foil_dtc_squares",
    "foil_dot_blocks",
  ]);
  const LEGACY_WIDTH = 360;
  const LEGACY_HEIGHT = 501;

  function addCosmosSparkles(front, seed) {
    const canvas = document.createElement("canvas");
    canvas.width = LEGACY_WIDTH;
    canvas.height = LEGACY_HEIGHT;
    canvas.className = "foil-study-cosmos-sparkles";
    canvas.setAttribute("aria-hidden", "true");
    const context = canvas.getContext("2d");
    if (!context) return;
    const random = window.NikkeHoloCards.mulberry32((seed ^ 0x63a9d17b) >>> 0);
    const tones = [[211, 234, 255], [255, 226, 244], [255, 244, 206], [220, 211, 255]];
    for (let index = 0; index < 28; index += 1) {
      const x = random() * LEGACY_WIDTH;
      const y = random() * LEGACY_HEIGHT;
      const radius = between(random, 1.4, 3.0);
      const [red, green, blue] = tones[Math.floor(random() * tones.length)];
      const glow = context.createRadialGradient(x, y, 0, x, y, radius * 3.6);
      glow.addColorStop(0, `rgba(255,255,255,${between(random, 0.25, 0.48)})`);
      glow.addColorStop(0.22, `rgba(${red},${green},${blue},0.24)`);
      glow.addColorStop(1, `rgba(${red},${green},${blue},0)`);
      context.fillStyle = glow;
      context.fillRect(x - radius * 3.6, y - radius * 3.6, radius * 7.2, radius * 7.2);
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(255,255,255,${between(random, 0.62, 0.96)})`;
      context.fill();
    }
    front.append(canvas);
  }

  function attach(card, { effect, seed, visual, miniature = false, addLabels = true, restingLight = 0 }) {
    const root = card.element;
    const front = root.querySelector(".holo-card__front");
    if (effect === "cosmos" && front && !front.querySelector(".foil-study-cosmos-sparkles")) addCosmosSparkles(front, seed);
    if (!effect.startsWith(MATERIAL_PREFIX)) return card;
    root.classList.add("foil-material", `foil-material--${effect.slice(MATERIAL_PREFIX.length).replaceAll("_", "-")}`);
    if (addLabels) addCardLabels(front);
    if (effect === "foil_flat" || effect === "foil_silver_text") return card;

    const pattern = window.NikkeCustomFoilPatterns?.[PATTERN_KEYS[effect] || effect];
    const supplemental = SUPPLEMENTAL[effect];
    if (!pattern && !supplemental) throw new Error(`No local foil pattern registered for ${effect}`);
    const isHighRes = HIGH_RES_EFFECTS.has(effect);
    const logicalW = isHighRes ? WIDTH : LEGACY_WIDTH;
    const logicalH = isHighRes ? HEIGHT : LEGACY_HEIGHT;
    const canvas = document.createElement("canvas");
    const scale = miniature ? (isHighRes ? 0.55 : 0.6) : 1;
    canvas.width = Math.round(logicalW * scale);
    canvas.height = Math.round(logicalH * scale);
    const context = canvas.getContext("2d");
    if (!context) return card;
    context.scale(canvas.width / logicalW, canvas.height / logicalH);
    canvas.className = "foil-material__surface";
    canvas.setAttribute("aria-hidden", "true");
    let ghostArt;
    let stopGhostArtSync = () => {};
    if (effect === "foil_ghost_white") {
      const artImage = root.querySelector("img.holo-card__image");
      if (artImage) {
        ghostArt = document.createElement("img");
        ghostArt.className = artImage.className;
        ghostArt.classList.add("foil-material__ghost-art");
        ghostArt.alt = "";
        ghostArt.setAttribute("aria-hidden", "true");
        ghostArt.hidden = true;
        ghostArt.decoding = "async";
        ghostArt.addEventListener("error", () => { ghostArt.hidden = true; });
        // Use the source selected by <picture>, which may not be the img's WebP src.
        const syncGhostArt = () => {
          if (!artImage.complete || !artImage.naturalWidth) return;
          const selectedSource = artImage.currentSrc || artImage.src;
          if (!selectedSource) return;
          ghostArt.src = selectedSource;
          ghostArt.hidden = false;
        };
        const hideGhostArt = () => { ghostArt.hidden = true; };
        artImage.addEventListener("load", syncGhostArt);
        artImage.addEventListener("error", hideGhostArt);
        stopGhostArtSync = () => {
          artImage.removeEventListener("load", syncGhostArt);
          artImage.removeEventListener("error", hideGhostArt);
        };
        const picture = artImage.parentElement?.tagName === "PICTURE" ? artImage.parentElement : null;
        (picture || artImage).after(ghostArt);
        syncGhostArt();
      }
    }
    front.append(canvas);
    let cutoutArt;
    if (effect === "foil_diagonal_shard_c_white") {
      cutoutArt = document.createElement("img");
      cutoutArt.src = "./references/custom/rapi-cutout.webp";
      cutoutArt.className = "foil-material__cutout";
      cutoutArt.alt = "";
      cutoutArt.setAttribute("aria-hidden", "true");
      front.append(cutoutArt);
    }

    const marks = supplemental ? markSets(seed) : null;
    const makePaint = () => pattern ? pattern({
      width: logicalW,
      height: logicalH,
      random: window.NikkeHoloCards.mulberry32(seed),
      settings: visual,
      optical,
    }) : (ctx, light) => supplemental(ctx, marks, light, visual);
    let paint = makePaint();

    let frame = 0;
    let lastPose = "";
    let destroyed = false;
    const style = root.style;
    const spotlight = !isHighRes && effect === "foil_latitude";
    function draw() {
      frame = 0;
      if (destroyed || !root.isConnected) return;
      const read = (name) => Number.parseFloat(style.getPropertyValue(name)) || 0;
      const percent = (name) => (Number.parseFloat(style.getPropertyValue(name) || "50") - 50) / 50;
      const light = {
        x: read("--pointer-dx"), y: read("--pointer-dy"),
        slide: percent("--background-x") - percent("--background-y") * 0.5,
        glossX: percent("--pointer-x"), glossY: percent("--pointer-y"),
      };
      // The card runtime drives the same light during pointer interaction and the showcase.
      const strength = isHighRes
        ? clamp(Math.max(miniature ? 0.85 : Math.max(restingLight, 0.52), read("--card-opacity")))
        : (spotlight ? clamp(Math.max(restingLight, read("--card-opacity"))) : 1);
      const pose = [strength, ...Object.values(light)].map((value) => value.toFixed(2)).join(",");
      if (pose === lastPose) return;
      lastPose = pose;
      context.clearRect(0, 0, logicalW, logicalH);
      if (!strength) return;
      context.save();
      paint(context, light);
      if (spotlight) {
        context.globalAlpha = strength;
        context.globalCompositeOperation = "destination-in";
        const x = logicalW * (light.glossX + 1) / 2;
        const y = logicalH * (light.glossY + 1) / 2;
        const radius = logicalW * 0.42;
        const mask = context.createRadialGradient(x, y, radius * 0.12, x, y, radius);
        mask.addColorStop(0, "rgba(255,255,255,0.98)");
        mask.addColorStop(0.56, "rgba(255,255,255,0.9)");
        mask.addColorStop(0.76, "rgba(255,255,255,0.48)");
        mask.addColorStop(0.93, "rgba(255,255,255,0.08)");
        mask.addColorStop(1, "rgba(255,255,255,0)");
        context.fillStyle = mask;
        context.fillRect(0, 0, logicalW, logicalH);
      } else if (isHighRes && strength < 0.999) {
        context.globalCompositeOperation = "destination-in";
        context.fillStyle = `rgba(255,255,255,${strength})`;
        context.fillRect(0, 0, logicalW, logicalH);
      }
      context.restore();
    }
    function schedule() {
      if (!frame && !destroyed) frame = requestAnimationFrame(draw);
    }
    function watchPaintAssets() {
      if (paint?.ready) paint.ready.then(() => {
        if (destroyed) return;
        lastPose = "";
        schedule();
      });
    }
    watchPaintAssets();
    const observer = new MutationObserver(schedule);
    observer.observe(root, { attributes: true, attributeFilter: ["style"] });
    schedule();
    return {
      element: root,
      setVisual(nextVisual) {
        card.setVisual(nextVisual);
        const textureChanged = ["lineSpace", "lineAngle", "glitterSize", "glareOpacity", "patternDensity", "patternSize"]
          .some((key) => nextVisual[key] !== visual[key]);
        visual = nextVisual;
        if (textureChanged) {
          paint = makePaint();
          watchPaintAssets();
        }
        lastPose = "";
        schedule();
      },
      destroy() {
        destroyed = true;
        stopGhostArtSync();
        observer.disconnect();
        cancelAnimationFrame(frame);
        canvas.remove();
        ghostArt?.remove();
        cutoutArt?.remove();
        card.destroy();
      },
    };
  }

  window.NikkeFoilMaterials = { attach };
})();
