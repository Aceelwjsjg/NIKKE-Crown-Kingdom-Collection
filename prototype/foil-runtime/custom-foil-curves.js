(() => {
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const tau = Math.PI * 2;
  const hueColor = (hue, lightness, alpha) => `hsla(${hue}, 94%, ${lightness}%, ${clamp(alpha)})`;

  function ribbonShape(width, height, center, thickness, stripCount) {
    const knots = Array.from({ length: 57 }, (_, index) => {
      const t = index / 56;
      const x = -.13 + t * 1.26;
      const dx = .006;
      const slope = (center(x + dx) - center(x - dx)) * height / (2 * dx * width);
      const normal = Math.hypot(1, slope);
      return { t, x: x * width, y: center(x) * height, nx: -slope / normal,
        ny: 1 / normal, spread: thickness(t) * width };
    });

    function trace(path, offset, reverse = false, move = false) {
      for (let index = 0; index < knots.length; index += 1) {
        const { x, y, nx, ny, spread } = knots[reverse ? knots.length - 1 - index : index];
        const offsetX = x + nx * spread * offset;
        const offsetY = y + ny * spread * offset;
        if (index === 0 && move) path.moveTo(offsetX, offsetY);
        else path.lineTo(offsetX, offsetY);
      }
    }

    const parts = Array.from({ length: stripCount }, (_, index) => {
      const edge = index / stripCount * 2 - 1;
      const step = 2 / stripCount;
      const path = new Path2D();
      trace(path, edge, false, true);
      trace(path, edge + step * 1.08, true);
      path.closePath();
      return { path, offset: edge + step / 2 };
    });
    const crease = new Path2D();
    trace(crease, -.28, false, true);
    return { parts, crease, knots };
  }

  function ribbonGrooves(knots, random, density = 110) {
    const path = new Path2D();
    for (let index = 0; index < density; index += 1) {
      const point = knots[Math.floor(random() * knots.length)];
      const progress = (random() * 2 - 1) * .86;
      const x = point.x + point.nx * point.spread * progress + (random() - .5) * 8;
      const y = point.y + point.ny * point.spread * progress;
      const length = .45 + random() * 3;
      path.moveTo(x, y);
      path.lineTo(x + point.ny * length, y - point.nx * length);
    }
    return path;
  }

  function paintRibbon(ctx, width, ribbon, light, options) {
    const { strength, hueStart, hueRange, hotX, range, groove, intensity } = options;
    const sweep = hotX + light.x * .13 + light.y * .055;
    const facing = .8 + .2 * Math.abs(light.glossX * .64 + light.glossY * .36);
    const spectrumShift = light.x * 48 + light.y * 34 + light.slide * 10;
    const alpha = strength * intensity * facing;
    const stops = [0, .15, .34, .53, .69, .86, 1];
    for (const { path, offset } of ribbon.parts) {
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      const brightness = Math.pow(Math.cos(offset * Math.PI / 2), .67);
      const hue = hueStart + (offset + 1) * .5 * hueRange + spectrumShift;
      for (const stop of stops) {
        const distance = (stop - sweep) / range;
        const reflected = Math.exp(-distance * distance * 1.25);
        gradient.addColorStop(stop, hueColor(hue + (stop - .5) * 26, 60 + reflected * 15, reflected * brightness * alpha));
      }
      ctx.fillStyle = gradient;
      ctx.fill(path);
    }
    const glint = ctx.createLinearGradient(0, 0, width, 0);
    for (const stop of stops) {
      const distance = (stop - sweep + .04) / (range * .64);
      glint.addColorStop(stop, hueColor(hueStart + hueRange * .37 + spectrumShift, 90, alpha * .31 * Math.exp(-distance * distance)));
    }
    ctx.strokeStyle = glint;
    ctx.lineWidth = .68;
    ctx.stroke(ribbon.crease);
    if (groove) {
      ctx.lineWidth = .75;
      ctx.stroke(groove);
    }
  }

  const ribbonIntensity = (settings) => .85 + (settings.glareOpacity ?? .195) * .74;
  const ribbonScale = (settings) => Math.sqrt((settings.glitterSize ?? 25) / 25 * (settings.patternSize ?? 1));
  const ribbonDensity = (settings) => clamp(settings.patternDensity ?? 1, 0.4, 2);

  function aurora({ width, height, random, settings }) {
    const size = ribbonScale(settings);
    const intensity = ribbonIntensity(settings);
    const curtain = (x) => .83 - 1.04 * x + Math.sin(x * 12 + .85) * .063 + Math.sin(x * 24) * .018;
    const echo = (x) => .69 - .97 * x + Math.sin(x * 13 + 1.06) * .061;
    const main = ribbonShape(width, height, curtain, (t) => (.018 + .092 * Math.pow(Math.sin(t * Math.PI), 1.9)) * size, 17);
    const upper = ribbonShape(width, height, echo, (t) => (.016 + .053 * Math.pow(Math.sin(t * Math.PI), 2.5)) * size, 13);
    const grooves = ribbonGrooves(main.knots, random, Math.round(220 * ribbonDensity(settings)));
    const folds = new Path2D();
    for (const { t, x, y, nx, ny, spread } of main.knots) {
      if (t < .18 || t > .89) continue;
      const wind = .33 + random() * 1.16;
      folds.moveTo(x - nx * spread * .17, y - ny * spread * .17);
      folds.lineTo(x + nx * spread * wind - 4, y + ny * spread * wind + 5);
    }
    return (ctx, light) => {
      paintRibbon(ctx, width, upper, light, { strength: .39, hueStart: 308, hueRange: -98, hotX: .50, range: .3, intensity });
      paintRibbon(ctx, width, main, light, { strength: .76, hueStart: 82, hueRange: 116, hotX: .58, range: .48, groove: grooves, intensity });
      const foldLight = ctx.createLinearGradient(width * .27, height * .6, width * .74, height * .29);
      foldLight.addColorStop(0, hueColor(166 + light.x * 58, 75, 0));
      foldLight.addColorStop(.46, hueColor(166 + light.x * 58, 86, .28 * intensity));
      foldLight.addColorStop(1, hueColor(250 + light.y * 48, 71, 0));
      ctx.strokeStyle = foldLight;
      ctx.lineWidth = .8;
      ctx.stroke(folds);
    };
  }

  function firstRibbon({ width, height, random, settings }) {
    const size = ribbonScale(settings);
    const intensity = ribbonIntensity(settings);
    const main = ribbonShape(width, height, (x) => .57 - .17 * x + .082 * Math.sin((x - .18) * Math.PI * 1.45),
      (t) => (.015 + .047 * Math.pow(t, .74) + .052 * Math.exp(-Math.pow((t - .72) * 4, 2))) * size, 17);
    const turn = ribbonShape(width, height, (x) => .5 + .053 * Math.sin((x - .32) * Math.PI * 1.65),
      (t) => (.012 + .038 * Math.pow(Math.sin(t * Math.PI), 1.85)) * size, 12);
    const groove = ribbonGrooves(main.knots, random, Math.round(145 * ribbonDensity(settings)));
    return (ctx, light) => {
      paintRibbon(ctx, width, turn, light, { strength: .62, hueStart: 356, hueRange: -66, hotX: .76, range: .36, intensity });
      paintRibbon(ctx, width, main, light, { strength: .91, hueStart: 233, hueRange: -230, hotX: .69, range: .45, groove, intensity });
    };
  }

  function secondRibbon({ width, height, random, settings }) {
    const size = ribbonScale(settings);
    const intensity = ribbonIntensity(settings);
    const high = ribbonShape(width, height, (x) => .345 - .055 * x + .08 * Math.sin(x * Math.PI * 1.24 + .15),
      (t) => (.014 + .07 * Math.pow(Math.sin(t * Math.PI), 1.35)) * size, 16);
    const low = ribbonShape(width, height, (x) => .59 - .16 * x + .05 * Math.sin(x * Math.PI * 1.2 - .2),
      (t) => (.016 + .07 * Math.pow(Math.sin(t * Math.PI), 1.15)) * size, 18);
    const tail = ribbonShape(width, height, (x) => .63 - .135 * x + .055 * Math.sin(x * Math.PI * 1.2 - .25),
      (t) => (.013 + .054 * Math.pow(Math.sin(t * Math.PI), 1.35)) * size, 13);
    const groove = ribbonGrooves(low.knots, random, Math.round(170 * ribbonDensity(settings)));
    return (ctx, light) => {
      paintRibbon(ctx, width, high, light, { strength: .67, hueStart: 90, hueRange: 183, hotX: .64, range: .49, intensity });
      paintRibbon(ctx, width, tail, light, { strength: .47, hueStart: 184, hueRange: -92, hotX: .75, range: .48, intensity });
      paintRibbon(ctx, width, low, light, { strength: .77, hueStart: 15, hueRange: 189, hotX: .7, range: .5, groove, intensity });
    };
  }

  function thirdRibbon({ width, height, settings }) {
    const size = ribbonScale(settings);
    const intensity = ribbonIntensity(settings);
    const pitch = Math.max(1.15, (settings.lineSpace ?? 5) * .46 / ribbonDensity(settings));
    const angle = (settings.lineAngle ?? 133) * Math.PI / 180;
    const diagonal = new Path2D();
    const cardinal = Math.cos(angle);
    const vertical = Math.sin(angle);
    const reach = Math.hypot(width, height);
    for (let offset = -reach / 2; offset < reach / 2; offset += pitch) {
      const x = width / 2 - vertical * offset;
      const y = height / 2 + cardinal * offset;
      diagonal.moveTo(x - cardinal * reach, y - vertical * reach);
      diagonal.lineTo(x + cardinal * reach, y + vertical * reach);
    }
    const top = ribbonShape(width, height, (x) => .41 + Math.sin((x - .36) * Math.PI * 1.58) * .091 - .145 * x,
      (t) => (.014 + .102 * Math.pow(Math.sin(t * Math.PI), 2.35)) * size, 17);
    const bottom = ribbonShape(width, height, (x) => .63 + Math.sin((x - .37) * Math.PI * 1.33) * .101 - .15 * x,
      (t) => (.012 + .069 * Math.pow(Math.sin(t * Math.PI), 1.7)) * size, 13);
    const apertures = [[top, .91], [bottom, .69]].map(([band, strength]) => {
      const path = new Path2D();
      for (const part of band.parts) path.addPath(part.path);
      return { path, strength };
    });
    return (ctx, light) => {
      const dimAngles = ctx.createLinearGradient(0, height * .76, width, height * .23);
      dimAngles.addColorStop(0, hueColor(155, 67, 0));
      dimAngles.addColorStop(.36, hueColor(177 + light.x * 40, 71, .16 * intensity));
      dimAngles.addColorStop(.68, hueColor(271 + light.y * 40, 70, .17 * intensity));
      dimAngles.addColorStop(1, hueColor(258, 67, 0));
      ctx.strokeStyle = dimAngles;
      ctx.lineWidth = .66;
      ctx.stroke(diagonal);

      paintRibbon(ctx, width, top, light, { strength: .52, hueStart: 271, hueRange: -230, hotX: .55, range: .53, intensity });
      paintRibbon(ctx, width, bottom, light, { strength: .44, hueStart: 337, hueRange: -178, hotX: .72, range: .43, intensity });
      for (const { path, strength } of apertures) {
        ctx.save();
        ctx.clip(path);
        const glint = ctx.createLinearGradient(0, height * .63, width, height * .33);
        const frequency = light.x * 72 + light.y * 44;
        for (const [stop, hue, alpha] of [[0, 229, 0], [.21, 194, .21], [.39, 119, .68], [.58, 45, .97], [.72, 344, .56], [.9, 251, .63], [1, 230, .08]]) {
          glint.addColorStop(stop, hueColor(hue + frequency, 78, alpha * intensity * strength));
        }
        ctx.strokeStyle = glint;
        ctx.lineWidth = 1.05;
        ctx.stroke(diagonal);
        ctx.restore();
      }
    };
  }

  function radial({ width, height, random, settings }) {
    const originX = width * .5;
    const originY = height * .46;
    const reach = Math.hypot(width * .58, height * .62);
    const count = Math.round((55 + 175 / Math.sqrt(settings.lineSpace ?? 5)) * ribbonDensity(settings));
    const beamScale = Math.sqrt(settings.patternSize ?? 1);
    const rays = Array.from({ length: count }, (_, index) => {
      const angle = (index + random() * .65) / count * tau;
      const start = 13 + random() * 47;
      const end = reach * (.4 + random() * .6);
      const bend = (random() - .5) * .092;
      const path = new Path2D();
      path.moveTo(originX + Math.cos(angle) * start, originY + Math.sin(angle) * start);
      path.quadraticCurveTo(originX + Math.cos(angle - bend) * end * .48, originY + Math.sin(angle - bend) * end * .48,
        originX + Math.cos(angle + bend) * end, originY + Math.sin(angle + bend) * end);
        return { angle, path, width: (.47 + random() * 1.38) * beamScale, tone: random() };
    });
    const fan = Array.from({ length: 28 }, (_, index) => {
      const angle = (index + random() * .42) / 28 * tau;
      const split = .034 + random() * .101;
      const start = 12 + random() * 22;
      const end = reach * (.48 + random() * .43);
      const path = new Path2D();
      path.moveTo(originX + Math.cos(angle) * start, originY + Math.sin(angle) * start);
      path.lineTo(originX + Math.cos(angle - split) * end, originY + Math.sin(angle - split) * end);
      path.arc(originX, originY, end, angle - split, angle + split);
      path.closePath();
      return { angle, path, weight: .55 + random() * .45 };
    });
    return (ctx, light) => {
      const rotation = light.x * 1.18 - light.y * .8 + light.slide * .38;
      const spectral = light.x * 45 + light.y * 33;
      const intensity = .82 + (settings.glareOpacity ?? .195) * .46;
      for (const { angle, path, weight } of fan) {
        const hue = angle / tau * 360 + spectral;
        const strength = (.31 + .69 * Math.pow(.5 + .5 * Math.cos(angle * 3 + rotation), 2)) * weight;
        const reflected = ctx.createRadialGradient(originX, originY, 5, originX, originY, reach);
        reflected.addColorStop(0, hueColor(hue, 67, 0));
        reflected.addColorStop(.19, hueColor(hue, 65, .28 * intensity * strength));
        reflected.addColorStop(.55, hueColor(hue - 15, 59, .15 * intensity * strength));
        reflected.addColorStop(.9, hueColor(hue - 22, 55, 0));
        ctx.fillStyle = reflected;
        ctx.fill(path);
      }
      for (const ray of rays) {
        const shine = Math.pow(.5 + .5 * Math.cos(ray.angle * 3 - rotation), 2.1);
        ctx.strokeStyle = hueColor(ray.angle / tau * 360 + spectral + ray.tone * 35, 63, (.035 + shine * .25) * ray.tone);
        ctx.lineWidth = ray.width;
        ctx.stroke(ray.path);
      }
    };
  }

  function coordinateLines(width, height, isLongitude, random, settings) {
    const result = [];
    const majorCount = isLongitude ? 5 : 7;
    const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
    const count = Math.max(3, Math.round((9 - (settings.lineSpace ?? 5) * .64) * density));
    for (let group = 0; group < majorCount; group += 1) {
      const location = (group + .54) / majorCount;
      const bow = (location - .5) * (isLongitude ? .28 : .22);
      const warp = (t) => location + bow * (4 * (t - .5) ** 2 - .45) + Math.sin(t * Math.PI * 1.13) * .014;
      const paths = new Path2D();
      const etched = new Path2D();
      for (let lane = 0; lane < count; lane += 1) {
        const position = (lane - (count - 1) / 2) * (isLongitude ? .0041 : .0030);
        for (let step = 0; step <= 32; step += 1) {
          const t = step / 32;
          const cross = warp(t) + position;
          const x = (isLongitude ? cross : t) * width;
          const y = (isLongitude ? t : cross) * height;
          if (step === 0) paths.moveTo(x, y);
          else paths.lineTo(x, y);
        }
      }
      for (let mark = 0, markCount = Math.round(105 * density); mark < markCount; mark += 1) {
        const t = random();
        const cross = warp(t) + (random() - .5) * .031;
        const x = (isLongitude ? cross : t) * width;
        const y = (isLongitude ? t : cross) * height;
        const length = 1 + random() * 3;
        etched.moveTo(x, y);
        etched.lineTo(x + (isLongitude ? length : 0), y + (isLongitude ? 0 : length));
      }
      result.push({ location, phase: random() * 54, paths, etched });
    }
    return result;
  }

  function graticule({ width, height, random, settings }) {
    const longitude = coordinateLines(width, height, true, random, settings);
    const latitude = coordinateLines(width, height, false, random, settings);
    const intensity = ribbonIntensity(settings);
    const lineScale = Math.sqrt(settings.patternSize ?? 1);
    function paintCoordinates(ctx, lines, crossCenter, alongCenter, isLongitude, light) {
      for (const line of lines) {
        const separation = (line.location - crossCenter) * 6.3;
        const secondary = (line.location - crossCenter + (isLongitude ? .27 : -.25)) * 9;
        const brightness = .09 + .72 * Math.exp(-separation * separation) + .38 * Math.exp(-secondary * secondary);
        const gradient = ctx.createLinearGradient(0, 0, isLongitude ? 0 : width, isLongitude ? height : 0);
        const hue = (isLongitude ? 244 : 183) + line.location * 360 + line.phase + light.slide * 72;
        for (const stop of [0, .12, .29, .46, .64, .81, 1]) {
          const distance = (stop - alongCenter) * 2.45;
          const section = .22 + .78 * Math.exp(-distance * distance * 1.1);
          const opening = .49 + .51 * Math.abs(Math.sin(stop * 11 + line.phase));
          gradient.addColorStop(stop, hueColor(hue + stop * 235, 68 + opening * 12, section * opening * brightness * intensity));
        }
        ctx.strokeStyle = gradient;
        ctx.lineWidth = (isLongitude ? 1.22 : .82) * lineScale;
        ctx.stroke(line.paths);
        ctx.lineWidth = (isLongitude ? .74 : .62) * lineScale;
        ctx.stroke(line.etched);
      }
    }
    return (ctx, light) => {
      paintCoordinates(ctx, longitude, .5 + light.x * .48, .5 + light.y * .46, true, light);
      paintCoordinates(ctx, latitude, .5 + light.y * .48, .5 + light.x * .46, false, light);
    };
  }

  Object.assign(window.NikkeCustomFoilPatterns ||= {}, {
    studio_aurora: aurora,
    studio_ribbon_1: firstRibbon,
    studio_ribbon_2: secondRibbon,
    studio_ribbon_3: thirdRibbon,
    studio_radial: radial,
    studio_graticule: graticule,
  });
})();
