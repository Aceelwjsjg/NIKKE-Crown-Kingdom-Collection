(() => {
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const hue = (value) => (value % 360 + 360) % 360;
  const beam = (distance, width) => Math.exp(-((distance / width) ** 2));
  let manufacturerAssets;
  function getManufacturerAssets() {
    if (manufacturerAssets) return manufacturerAssets;
    const assetRoot = document.documentElement.dataset.assetRoot || "../../";
    const logos = ["elysion", "missilis", "pilgrim", "tetra"].map((name) => {
      const image = new Image();
      image.src = new URL(`${assetRoot}logo/native/manufacturer/${name}.webp`, document.baseURI).href;
      return { name, image };
    });
    const ready = Promise.all(logos.map(({ image }) => new Promise((resolve) => {
      if (image.complete) return resolve();
      image.addEventListener("load", resolve, { once: true });
      image.addEventListener("error", resolve, { once: true });
    })));
    manufacturerAssets = { logos, ready };
    return manufacturerAssets;
  }
  const TINTED_LOGOS = new WeakMap();

  function tintedManufacturerLogo(image) {
    if (!image.complete || !image.naturalWidth) return null;
    if (TINTED_LOGOS.has(image)) return TINTED_LOGOS.get(image);
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(image, 0, 0);
    context.globalCompositeOperation = "source-in";
    const foil = context.createLinearGradient(0, 0, canvas.width, canvas.height);
    foil.addColorStop(0, "#74dcff");
    foil.addColorStop(.28, "#d8f5ff");
    foil.addColorStop(.49, "#fff9d5");
    foil.addColorStop(.68, "#ffb7d9");
    foil.addColorStop(1, "#b9a6ff");
    context.fillStyle = foil;
    context.fillRect(0, 0, canvas.width, canvas.height);
    TINTED_LOGOS.set(image, canvas);
    return canvas;
  }

  function fineGold({ width, height, random, settings }) {
    const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
    const grains = Array.from({ length: Math.round(196 * density) }, () => ({
      x: random(), y: random(), phase: random(), length: 0.65 + random() * 1.9,
    }));
    const size = Math.sqrt(settings.glitterSize / 30 * (settings.patternSize ?? 1));
    const slope = (0.36 * height * height) / (0.68 * width * width);
    return (ctx, light) => {
      const center = 0.5 + light.x * 0.58 - light.y * 0.58 + light.slide * 0.12;
      const reflection = ctx.createLinearGradient(width * center - width * .34, height * .68,
        width * center + width * .34, height * .32);
      const glare = 0.62 + settings.glareOpacity;
      reflection.addColorStop(0, "#efb44400");
      reflection.addColorStop(.31, "#ec9f5c0e");
      reflection.addColorStop(.44, `rgba(244,182,69,${.16 * glare})`);
      reflection.addColorStop(.51, `rgba(255,243,181,${.29 * glare})`);
      reflection.addColorStop(.55, `rgba(255,240,158,${.33 * glare})`);
      reflection.addColorStop(.61, "#9dfbe034");
      reflection.addColorStop(.74, "#d095f20e");
      reflection.addColorStop(1, "#d095f200");
      ctx.fillStyle = reflection;
      ctx.fillRect(0, 0, width, height);

      const glints = [new Path2D(), new Path2D(), new Path2D()];
      for (const grain of grains) {
        const distance = grain.x - (grain.y - .5) * slope - center + (grain.phase - .5) * .23;
        const strength = beam(distance, .23) * (grain.phase * .62 + .38);
        const group = strength > .62 ? 2 : strength > .29 ? 1 : 0;
        const length = grain.length * size * (.76 + strength * .67);
        glints[group].rect(grain.x * width, grain.y * height, length * .58, length);
      }
      ["#a16a2c37", "#eec4648a", "#fff1b9ed"].forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fill(glints[i]);
      });
    };
  }

  function secretGrain({ width, height, random, settings, optical }, diagonal) {
    const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
    const pitch = clamp(5.15 * Math.sqrt(settings.lineSpace / 3.4) / density, 2, 10);
    const angle = settings.lineAngle * Math.PI / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const limit = Math.ceil(Math.hypot(width, height) / pitch / 2);
    const size = Math.sqrt(settings.glitterSize / 20 * (settings.patternSize ?? 1));
    const seedA = random() * Math.PI * 2;
    const seedB = random() * Math.PI * 2;
    const seedC = random() * Math.PI * 2;
    const aspect = height / width;
    const grains = [];
    for (let row = -limit; row <= limit; row++) {
      const rowPhase = random();
      for (let col = -limit; col <= limit; col++) {
        const u = col * pitch + (diagonal && row % 2 ? pitch * .36 : 0);
        const v = row * pitch * (diagonal ? .83 : 1.04);
        const x = width / 2 + u * cos - v * sin;
        const y = height / 2 + u * sin + v * cos;
        if (x < 0 || x >= width || y < 0 || y >= height || random() < .11) continue;
        const along = diagonal || (row + col) % 4 === 0;
        const length = Math.min(pitch * .96, pitch * (.47 + .36 * random()) * size);
        const thickness = Math.min(pitch * .32, (.64 + random() * .74) * size);
        const nx = x / width;
        const ny = y / height;
        const patch = 0.5
          + 0.28 * Math.sin(nx * 14 + seedA) * Math.cos(ny * 12 + seedB)
          + 0.22 * Math.sin((nx + ny) * 19 + seedC);
        grains.push({ u, v, x, y, nx, ny, length, thickness, along, patch, edgeNoise: random(),
          phase: (rowPhase - .5) * .22 + (random() - .5) * .45 });
      }
    }

    return (ctx, light) => {
      const { cx, cy } = optical?.lightCenter
        ? optical.lightCenter(light, width, height)
        : { cx: width * (0.5 + (light.x || 0) * 0.5), cy: height * (0.5 + (light.y || 0) * 0.5) };
      const shift = light.x * .40 + light.y * .16 + light.slide * .17;
      const tint = light.y * .34 - light.x * .17;
      const rotCos = 0.883; // ~-28deg tilted diagonal major axis
      const rotSin = -0.469;
      const paths = Array.from({ length: 7 }, () => new Path2D());
      for (const grain of grains) {
        const px = (grain.x - cx) / width;
        const py = ((grain.y - cy) / height) * aspect;
        // Quick bounding-box reject before trig for smooth 60fps
        if (Math.abs(px) > 0.62 || Math.abs(py) > 0.62) continue;
        const rx = px * rotCos - py * rotSin;
        const ry = px * rotSin + py * rotCos;
        const theta = Math.atan2(ry, rx);
        const warp = 1
          + 0.24 * Math.sin(theta * 2 + seedA + tint * 0.9)
          + 0.17 * Math.cos(theta * 3 - seedB - tint * 0.7)
          + 0.13 * Math.sin(grain.nx * 9.5 - grain.ny * 7.2 + seedC);
        const d1 = Math.hypot(rx / (0.29 * warp), ry / (0.19 * warp));
        const lobe1 = Math.exp(-(d1 * d1) * 1.55);
        const rx2 = rx - 0.17;
        const ry2 = ry + 0.11;
        const d2 = Math.hypot(rx2 / (0.17 * warp), ry2 / (0.12 * warp));
        const lobe2 = Math.exp(-(d2 * d2) * 1.8) * 0.72;
        const region = Math.max(lobe1, lobe2);
        const spark = region * (0.64 + 0.36 * grain.patch);
        const phase = (diagonal ? grain.v : grain.u) / pitch;
        const flash = spark * (0.62 + Math.cos(phase * 1.28 + grain.phase * 7 + tint * 11) * 0.32);
        if (flash < 0.13 + grain.edgeNoise * 0.14) continue;
        let slot = flash > 0.52 ? 2 : flash > 0.29 ? 1 : 0;
        if (slot === 1 && Math.abs(grain.phase) > 0.11) {
          const order = Math.floor((rx * 12 + tint + grain.phase * 3) * 3);
          slot = 3 + ((order % 4 + 4) % 4);
        }
        const w = grain.along ? grain.length : grain.thickness;
        const h = grain.along ? grain.thickness : grain.length;
        paths[slot].rect(grain.u - w / 2, grain.v - h / 2, w, h);
      }
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(angle);
      const colors = ["#e2efff66", "#edf6ffa6", "#f9fcffee", "#7edff2bf", "#b7eac9ae", "#ffe8a5ae", "#c1aef7b8"];
      const rainbow = ctx.createLinearGradient(-width / 2 + shift * width * .24, -height / 2,
        width / 2 + shift * width * .24, height / 2);
      [[0, "#ff365f"], [.16, "#ff9d28"], [.32, "#fff24c"], [.49, "#35e87a"],
        [.66, "#20d9e8"], [.82, "#477bff"], [1, "#db43f5"]]
        .forEach(([stop, color]) => rainbow.addColorStop(stop, color));
      const contrast = .88 + settings.glareOpacity * .45;
      paths.forEach((path, i) => {
        ctx.globalAlpha = i === 0 ? .62 : clamp(contrast);
        ctx.fillStyle = diagonal ? rainbow : colors[i];
        ctx.fill(path);
      });
      ctx.restore();
    };
  }

  function manufacturerHolo({ width, height, random, settings }) {
    const { logos, ready } = getManufacturerAssets();
    const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
    const size = clamp(settings.patternSize ?? 1, 0.5, 1.8)
      * Math.sqrt((settings.glitterSize ?? 30) / 30);
    const stepX = 82 / density;
    const stepY = 70 / density;
    const marks = [];
    let row = 0;
    for (let y = -stepY; y <= height + stepY; y += stepY, row += 1) {
      const offset = row % 2 ? stepX * .5 : 0;
      for (let x = -stepX; x <= width + stepX; x += stepX) {
        const brand = logos[Math.floor(random() * logos.length)];
        const markHeight = (21 + random() * 5) * size;
        marks.push({
          image: brand.image,
          x: x + offset + (random() - .5) * 9,
          y: y + (random() - .5) * 8,
          height: markHeight,
          rotation: (random() - .5) * .12,
        });
      }
    }

    const paint = (context, light) => {
      const pointerX = width * (light.glossX + 1) / 2;
      const pointerY = height * (light.glossY + 1) / 2;
      const diagonal = Math.hypot(width, height);
      const normal = Math.SQRT1_2;
      const beamGradient = context.createLinearGradient(
        pointerX - normal * diagonal, pointerY - normal * diagonal,
        pointerX + normal * diagonal, pointerY + normal * diagonal,
      );
      [
        [0, "rgba(84,210,255,0)"], [.41, "rgba(84,210,255,0)"],
        [.46, "rgba(113,225,255,.08)"], [.48, "rgba(221,247,255,.22)"],
        [.50, "rgba(255,255,255,.38)"], [.52, "rgba(255,211,238,.22)"],
        [.54, "rgba(170,152,255,.08)"], [.59, "rgba(170,152,255,0)"],
        [1, "rgba(170,152,255,0)"],
      ].forEach(([stop, color]) => beamGradient.addColorStop(stop, color));
      context.save();
      context.globalCompositeOperation = "screen";
      context.fillStyle = beamGradient;
      context.fillRect(0, 0, width, height);
      context.restore();

      for (const mark of marks) {
        const logo = tintedManufacturerLogo(mark.image);
        if (!logo) continue;
        const alongNormal = (mark.x - pointerX + mark.y - pointerY) * normal;
        const shine = beam(alongNormal, diagonal * .095);
        const markWidth = mark.height * logo.width / logo.height;
        context.save();
        context.translate(mark.x, mark.y);
        context.rotate(mark.rotation);
        context.globalAlpha = .16 + shine * .76;
        context.shadowColor = "rgba(220,248,255,.9)";
        context.shadowBlur = 1 + shine * 7;
        context.drawImage(logo, -markWidth / 2, -mark.height / 2, markWidth, mark.height);
        context.restore();
      }
    };
    paint.ready = ready;
    return paint;
  }

  function goldPanels({ width, height, random, settings }) {
    const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
    const scale = Math.sqrt(settings.glitterSize / 48 * (settings.patternSize ?? 1));
    const panels = [];
    const rows = Math.max(2, Math.round(5 * density));
    const columns = Math.max(2, Math.round(3 * density));
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const x = (col + .50 + (random() - .5) * .51) * width / columns;
        const y = (row + .50 + (random() - .5) * .55) * height / rows;
        const reach = (43 + random() * 25) * scale;
        const rise = (26 + random() * 15) * scale;
        const tilt = (random() - .5) * 1.42;
        const shape = new Path2D();
        shape.moveTo(-reach * (.57 + random() * .33), -rise);
        shape.lineTo(reach * (.51 + random() * .36), -rise * (.63 + random() * .25));
        shape.lineTo(reach, rise * (.34 + random() * .53));
        shape.lineTo(reach * (.05 + random() * .4), rise);
        shape.lineTo(-reach, rise * (.32 + random() * .29));
        shape.closePath();
        panels.push({x, y, shape, reach, rise, tilt, facing: random() * 2 - 1});
      }
    }
    return (ctx, light) => {
      const viewing = light.x * .87 + light.y * .41 + light.slide * .26;
      for (const panel of panels) {
        ctx.save();
        ctx.translate(panel.x, panel.y);
        ctx.rotate(panel.tilt);
        const strength = beam(viewing - panel.facing, .40 + settings.glareOpacity * .31);
        const shift = viewing * .45 - panel.facing * .22;
        const grad = ctx.createLinearGradient(panel.reach * (-1.48 + shift), -panel.rise * .8,
          panel.reach * (1.48 + shift), panel.rise * 1.03);
        grad.addColorStop(0, "#623c1769");
        grad.addColorStop(.30, "#c18b3899");
        grad.addColorStop(.49, strength > .67 ? "#fff6bded" : "#e6ba5cba");
        grad.addColorStop(.65, "#d6a141ac");
        grad.addColorStop(1, "#8d5c2a3c");
        ctx.fillStyle = grad;
        ctx.globalAlpha = .08 + .86 * strength;
        ctx.fill(panel.shape);
        ctx.strokeStyle = "#fff0a9a6";
        ctx.globalAlpha = .07 + .55 * strength;
        ctx.lineWidth = 1;
        ctx.stroke(panel.shape);
        ctx.restore();
      }
    };
  }

  function nikkeMarks({ width, height, settings }) {
    const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
    const stepX = 166 / density;
    const stepY = 104 / density;
    const size = clamp(14 * Math.sqrt(settings.glitterSize / 22 * (settings.patternSize ?? 1)), 7, 34);
    return (ctx, light) => {
      const position = light.x * .50 - light.y * .35 + light.slide * .20;
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(-Math.PI / 10);
      ctx.font = `900 ${size}px 'Arial Black', Arial, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.letterSpacing = `${Math.max(.6, size * .07)}px`;
      for (let row = -7; row <= 7; row++) {
        for (let col = -3; col <= 3; col++) {
          const x = col * stepX + (row % 2 ? stepX / 2 : 0) - size * 2.35;
          const y = row * stepY - size * .8;
          const across = x / width + y / height * .63;
          const flash = beam(across - position, .25 + settings.glareOpacity * .23);
          const color = hue(193 + across * 290 + light.x * 57 - light.y * 60);
          const metal = ctx.createLinearGradient(x, y - size * .75, x + size * 4.1, y + size * .62);
          metal.addColorStop(0, `hsl(${color} 90% 59%)`);
          metal.addColorStop(.50, `hsl(${hue(color + 47)} 90% 91%)`);
          metal.addColorStop(.64, `hsl(${hue(color + 99)} 95% 71%)`);
          metal.addColorStop(1, `hsl(${hue(color + 146)} 85% 59%)`);
          ctx.globalAlpha = .12 + flash * .66;
          ctx.fillStyle = metal;
          ctx.fillText("NIKKE", x, y);
          ctx.globalAlpha = .07 + flash * .31;
          ctx.strokeStyle = metal;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - 4, y + size * .60);
          ctx.lineTo(x + size * 1.8, y + size * .60);
          ctx.lineTo(x + size * 2.05, y + size * .33);
          ctx.stroke();
        }
      }
      ctx.restore();
    };
  }

    function diagonalShard({ width, height, random, settings, optical }) {
    const optBeam = optical.beam;
    const unit = optical.unit;
    const density = clamp(settings.patternDensity ?? 1.15, 0.4, 2);
    const patternScale = clamp(settings.patternSize ?? 1.12, 0.5, 2.2);
    const pitch = clamp((4.2 * unit * Math.sqrt((settings.lineSpace ?? 3.1) / 3.1) * Math.pow(patternScale, 0.72)) / density, 2.0 * unit, 13 * unit);
    const angle = ((settings.lineAngle ?? 135) * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const limit = Math.ceil(Math.hypot(width, height) / pitch / 2);
    const size = Math.sqrt((settings.glitterSize ?? 20) / 20) * patternScale;
    const grains = [];

    for (let row = -limit; row <= limit; row += 1) {
      const rowPhase = random();
      for (let col = -limit; col <= limit; col += 1) {
        const u = col * pitch + (row % 2 ? pitch * 0.42 : 0);
        const v = row * pitch * 0.78;
        const x = width / 2 + u * cos - v * sin;
        const y = height / 2 + u * sin + v * cos;
        if (x < 0 || x >= width || y < 0 || y >= height || random() < 0.08) continue;
        const length = Math.min(pitch * 0.94, 3.6 * unit * (0.56 + 0.44 * random()) * size);
        const thickness = Math.min(pitch * 0.38, (0.76 + random() * 0.68) * unit * size);
        grains.push({
          u,
          v,
          x,
          y,
          length,
          thickness,
          phase: (rowPhase - 0.5) * 0.26 + (random() - 0.5) * 0.48,
          tint: random(),
        });
      }
    }

    // Offscreen buffers for delicate rainbow prism wash + fine grain masked strictly to the 2 narrow shard bands
    const sheenBuf = optical.createBuffer(width, height);
    const bandMaskBuf = optical.createBuffer(width, height);
    const microGrainBuf = optical.createBuffer(160, 160);
    const mgCtx = microGrainBuf.ctx;
    for (let i = 0; i < 1600; i += 1) {
      const gx = random() * 160;
      const gy = random() * 160;
      const alpha = 0.07 + random() * 0.22;
      mgCtx.fillStyle = random() < 0.55 ? `rgba(255,255,255,${alpha})` : `rgba(20,24,36,${alpha * 0.55})`;
      mgCtx.fillRect(gx, gy, 1.2 * unit, 1.2 * unit);
    }
    const microGrainPattern = sheenBuf.ctx.createPattern(microGrainBuf.canvas, "repeat");

    const drawBandGradient = (mctx, bx, by, peakAlpha, halfWidth) => {
      const nxAxis = 0.72;
      const nyAxis = 0.69;
      const extent = halfWidth * 2.35;
      const grad = mctx.createLinearGradient(
        bx - nxAxis * extent,
        by - nyAxis * extent,
        bx + nxAxis * extent,
        by + nyAxis * extent,
      );
      const stops = [0, 0.15, 0.3, 0.42, 0.5, 0.58, 0.7, 0.85, 1];
      for (const stop of stops) {
        const dist = (stop - 0.5) * 2 * extent;
        const a = peakAlpha * optBeam(dist, halfWidth);
        grad.addColorStop(stop, `rgba(255,255,255,${clamp(a)})`);
      }
      return grad;
    };

    const jewelHues = [348, 38, 140, 186, 224, 286];

    return (ctx, light) => {
      const { cx, cy, nx, ny, phase } = optical.lightCenter(light, width, height);
      const bandHalfW = width * 0.095;

      // 1. Render subtle prism ribbon + grain strictly inside the 2 narrow diagonal bands
      const sctx = sheenBuf.ctx;
      const mctx = bandMaskBuf.ctx;
      sctx.save();
      sctx.globalCompositeOperation = "source-over";
      sctx.clearRect(0, 0, width, height);

      const sunpillarHues = [2, 53, 93, 176, 228, 283];
      const yShift = (light.glossY || 0) * height * 0.42;
      const bandRainbow = sctx.createLinearGradient(0, -height * 0.15 + yShift, 0, height * 1.15 + yShift);
      for (let i = 0; i < 13; i += 1) {
        const t = i / 12;
        const h = sunpillarHues[i % sunpillarHues.length] + phase * 0.48;
        bandRainbow.addColorStop(t, optical.hsla(h, 96, 66, 0.90));
      }
      sctx.fillStyle = bandRainbow;
      sctx.fillRect(0, 0, width, height);
      if (microGrainPattern) {
        sctx.globalCompositeOperation = "overlay";
        sctx.fillStyle = microGrainPattern;
        sctx.fillRect(0, 0, width, height);
      }

      mctx.save();
      mctx.globalCompositeOperation = "source-over";
      mctx.clearRect(0, 0, width, height);
      mctx.fillStyle = drawBandGradient(mctx, cx, cy, 0.30, bandHalfW);
      mctx.fillRect(0, 0, width, height);
      mctx.globalCompositeOperation = "lighter";
      mctx.fillStyle = drawBandGradient(mctx, width - cx, height - cy, 0.24, bandHalfW * 0.92);
      mctx.fillRect(0, 0, width, height);
      mctx.restore();

      sctx.globalCompositeOperation = "destination-in";
      sctx.drawImage(bandMaskBuf.canvas, 0, 0);
      sctx.restore();
      ctx.drawImage(sheenBuf.canvas, 0, 0);

      // 2. Crisp 45deg diamond micro-shards with distinct per-facet jewel hues + pinpoint flares
      const paths = Array.from({ length: 8 }, () => new Path2D());
      const flares = new Path2D();
      let flareCount = 0;

      for (const grain of grains) {
        const distPrimary = ((grain.x - cx) * 0.72 + (grain.y - cy) * 0.69) / (width * 0.105);
        const distCounter = ((grain.x - (width - cx)) * 0.72 + (grain.y - (height - cy)) * 0.69) / (width * 0.105);
        const b1 = optBeam(distPrimary + grain.phase * 0.14, 0.66);
        const b2 = optBeam(distCounter - grain.phase * 0.14, 0.60) * 0.86;
        const strength = Math.max(b1, b2);

        const shimmer = 0.62 + 0.38 * Math.cos(grain.phase * 11 + nx * 4.0 - ny * 2.8);
        const flash = strength * shimmer;
        if (flash < 0.08) continue;

        let slot;
        if (flash > 0.73) {
          slot = 7; // hot white-diamond prism core
          if (flash > 0.86 && flareCount < 24 && grain.tint > 0.72) {
            const arm = grain.length * 1.45;
            flares.moveTo(grain.u - arm, grain.v);
            flares.lineTo(grain.u + arm, grain.v);
            flares.moveTo(grain.u, grain.v - arm);
            flares.lineTo(grain.u, grain.v + arm);
            flareCount += 1;
          }
        } else if (flash > 0.23) {
          slot = 1 + (Math.floor(grain.tint * 6 + phase * 0.06) % 6 + 6) % 6; // 6 contrasting jewel prism slots
        } else {
          slot = 0; // whisper silver-blue facet
        }

        paths[slot].rect(grain.u - grain.length / 2, grain.v - grain.thickness / 2, grain.length, grain.thickness);
      }

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(angle);

      const contrast = clamp(0.92 + (settings.glareOpacity ?? 0.24) * 0.36, 0.65, 1);

      paths.forEach((path, index) => {
        if (index === 0) {
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = "rgba(224,240,255,0.24)";
        } else if (index === 7) {
          ctx.globalAlpha = contrast;
          ctx.fillStyle = "rgba(255,255,255,0.98)";
        } else {
          const baseH = jewelHues[index - 1] + phase * 0.56;
          const jewelGrad = ctx.createLinearGradient(0, -height * 0.52 + yShift, 0, height * 0.52 + yShift);
          jewelGrad.addColorStop(0, optical.hsla(baseH, 98, 66, 0.96));
          jewelGrad.addColorStop(0.5, optical.hsla(baseH + 22, 100, 74, 0.98));
          jewelGrad.addColorStop(1, optical.hsla(baseH + 44, 98, 66, 0.96));
          ctx.globalAlpha = contrast;
          ctx.fillStyle = jewelGrad;
        }
        ctx.fill(path);
      });
      if (flareCount > 0) {
        ctx.globalAlpha = 0.94;
        ctx.strokeStyle = "rgba(255,255,255,0.96)";
        ctx.lineWidth = 0.95 * unit;
        ctx.stroke(flares);
      }
      ctx.restore();
    };
  }

  Object.assign(window.NikkeCustomFoilPatterns ||= {}, {
    foil_gold_flash: fineGold,
    foil_silver_shard: (options) => secretGrain(options, false),
    foil_diagonal_shard: diagonalShard,
    studio_manufacturer: manufacturerHolo,
    foil_nikke: nikkeMarks,
  });
})();
