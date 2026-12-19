/* 斜碎 · 扫光分支（参考游戏王 SER / 秘密稀有“斜细纹 + 彩虹扫光带”实拍）
   共通结构：
   1. 静态“纹理底”：全卡 45° 极细斜纹 + 微颗粒（预渲染一次）
   2. 动态“扫光带”：沿 45° 法线移动的窄彩带，彩色只透过纹理显现（纹理被点亮）
   3. 逐颗粒闪烁 + 四芒星点，亮度随倾斜相位变化
   四个分支只在彩带数量/宽度/色谱/底噪/星点上不同。 */
(() => {
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const NX = Math.SQRT1_2; // 彩带法线 (1,1)/√2 → 光带呈 “/” 方向
  const NY = Math.SQRT1_2;

  const VARIANTS = {
    // A 彩带扫光：单条宽彩虹带，最接近参考图 1
    sweep_a: {
      bands: [{ mirror: false, halfW: 0.105, peak: 0.95, hue: 18, span: 305, light: 62, gain: 1 }],
      hatch: 0.11, ambient: 0, grains: 2300, stars: 30, starScale: 1,
    },
    // B 双带扫光：宽彩虹主带 + 反向窄副带（参考图 2 的粗细双道）
    sweep_b: {
      bands: [
        { mirror: false, halfW: 0.082, peak: 1.0, hue: 14, span: 310, light: 62, gain: 1 },
        { mirror: true, halfW: 0.034, peak: 0.9, hue: 200, span: -190, light: 68, gain: 0.9 },
      ],
      hatch: 0.09, ambient: 0, grains: 2300, stars: 34, starScale: 1,
    },
    // C 星砂扫光：全卡冷色闪砂常亮，扫光带内爆发彩色星点（参考图 3 的颗粒感）
    sweep_c: {
      bands: [{ mirror: false, halfW: 0.13, peak: 0.85, hue: 24, span: 300, light: 64, gain: 1 }],
      hatch: 0.06, ambient: 0.55, ambientHue: 198, grains: 3200, stars: 52, starScale: 1.1,
    },
    // D 棱镜细纹：全卡缓变彩虹斜纹 + 一条白热核心扫光（参考图 4/5 的黑底 SER 质感）
    sweep_d: {
      bands: [
        { mirror: false, halfW: 0.32, peak: 0.52, hue: 0, span: 360, light: 60, gain: 1 },
        { mirror: false, halfW: 0.05, peak: 1.0, hue: 40, span: 90, light: 82, gain: 1 },
      ],
      hatch: 0.14, ambient: 0, grains: 2600, stars: 36, starScale: 0.95,
    },
  };

  function sweepFactory(cfg) {
    return ({ width, height, random, settings, optical }) => {
      const unit = optical.unit;
      const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
      const sizeK = Math.sqrt((settings.glitterSize ?? 20) / 20 * (settings.patternSize ?? 1));
      const pitch = clamp((settings.lineSpace ?? 3.1) * 0.92, 1.6, 9);
      const hatchAngle = ((settings.lineAngle ?? 45) * Math.PI) / 180;
      const glare = clamp(settings.glareOpacity ?? 0.3, 0, 1);

      // ---- 静态纹理：斜纹 + 微颗粒 ----
      const tex = optical.createBuffer(width, height);
      const tctx = tex.ctx;
      const diag = Math.hypot(width, height);
      tctx.save();
      tctx.translate(width / 2, height / 2);
      tctx.rotate(hatchAngle);
      tctx.lineWidth = pitch * 0.4;
      for (let v = -diag / 2; v < diag / 2; v += pitch) {
        tctx.strokeStyle = `rgba(255,255,255,${(0.45 + random() * 0.55).toFixed(2)})`;
        tctx.beginPath();
        tctx.moveTo(-diag / 2, v);
        tctx.lineTo(diag / 2, v);
        tctx.stroke();
      }
      tctx.restore();
      const specks = Math.round(2600 * density);
      for (let i = 0; i < specks; i += 1) {
        const s = (0.7 + random() * 0.9) * unit * sizeK;
        tctx.fillStyle = `rgba(255,255,255,${(0.5 + random() * 0.5).toFixed(2)})`;
        tctx.fillRect(random() * width, random() * height, s, s);
      }

      // ---- 静态环境层（淡冷色斜纹 / 冷色砂） ----
      const ambientBuf = optical.createBuffer(width, height);
      if (cfg.hatch > 0 || cfg.ambient > 0) {
        const actx = ambientBuf.ctx;
        actx.fillStyle = optical.hsla(cfg.ambientHue ?? 205, 70, 82, 1);
        actx.fillRect(0, 0, width, height);
        actx.globalCompositeOperation = "destination-in";
        actx.drawImage(tex.canvas, 0, 0);
      }

      // ---- 可闪烁颗粒 ----
      const grainCount = Math.round(cfg.grains * density);
      const grains = Array.from({ length: grainCount }, () => ({
        x: random() * width, y: random() * height,
        size: (0.9 + random() * 1.4) * unit * sizeK,
        ph: random() * Math.PI * 2, sp: 0.6 + random() * 1.6, jit: random() - 0.5,
      }));
      const stars = Array.from({ length: cfg.stars }, () => ({
        x: random() * width, y: random() * height,
        arm: (4 + random() * 8) * unit * cfg.starScale * sizeK,
        ph: random() * Math.PI * 2, jit: random(),
      }));

      const work = optical.createBuffer(width, height);
      const HUE_BUCKETS = 12;

      const hueAt = (band, t, shift) => band.hue + band.span * clamp((t + 1.3) / 2.6) + shift;

      return (ctx, light) => {
        const { cx, cy, phase } = optical.lightCenter(light, width, height);
        const twPhase = light.x * 6.5 + light.y * 5 + light.slide * 3;

        // 0. 环境层
        if (cfg.hatch > 0) {
          ctx.globalAlpha = cfg.hatch;
          ctx.drawImage(ambientBuf.canvas, 0, 0);
          ctx.globalAlpha = 1;
        }

        const resolved = cfg.bands.map((band) => ({
          band,
          bx: band.mirror ? width - cx : cx,
          by: band.mirror ? height - cy : cy,
          hw: width * band.halfW,
        }));

        // 1. 彩带透过纹理显现
        for (const { band, bx, by, hw } of resolved) {
          const ext = hw * 2.6;
          const grad = work.ctx.createLinearGradient(bx - NX * ext, by - NY * ext, bx + NX * ext, by + NY * ext);
          const stops = 25;
          for (let i = 0; i < stops; i += 1) {
            const u = i / (stops - 1);
            const dist = (u - 0.5) * 2 * ext;
            const t = clamp(dist / hw, -1.3, 1.3);
            const a = clamp(band.peak * optical.beam(dist, hw * 0.9));
            const hue = hueAt(band, t, phase * 0.5);
            grad.addColorStop(u, optical.hsla(hue, 100, band.light, a));
          }
          const w = work.ctx;
          w.save();
          w.globalCompositeOperation = "source-over";
          w.clearRect(0, 0, width, height);
          w.fillStyle = grad;
          w.fillRect(0, 0, width, height);
          w.globalCompositeOperation = "destination-in";
          w.drawImage(tex.canvas, 0, 0);
          w.restore();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = band.gain;
          ctx.drawImage(work.canvas, 0, 0);
          ctx.drawImage(work.canvas, 0, 0); // 叠一次提亮核心
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-over";

          // 极淡的光雾托底，让带子读成“一束光”而不是纯颗粒
          const haze = ctx.createLinearGradient(bx - NX * ext, by - NY * ext, bx + NX * ext, by + NY * ext);
          for (let i = 0; i < 9; i += 1) {
            const u = i / 8;
            const dist = (u - 0.5) * 2 * ext;
            haze.addColorStop(u, optical.hsla(hueAt(band, clamp(dist / hw, -1.3, 1.3), phase * 0.5), 100, 70, clamp(0.10 * band.peak * optical.beam(dist, hw * 0.8))));
          }
          ctx.fillStyle = haze;
          ctx.fillRect(0, 0, width, height);
        }

        // 2. 逐颗粒闪烁
        const buckets = Array.from({ length: HUE_BUCKETS * 2 }, () => new Path2D());
        const hot = new Path2D();
        for (const g of grains) {
          let best = 0;
          let hue = 0;
          for (const { band, bx, by, hw } of resolved) {
            const d = ((g.x - bx) * NX + (g.y - by) * NY) / hw;
            const b = optical.beam(d + g.jit * 0.22, 0.9) * band.peak;
            if (b > best) { best = b; hue = hueAt(band, clamp(d, -1.3, 1.3), phase * 0.5) + g.jit * 36; }
          }
          const tw = Math.pow(0.5 + 0.5 * Math.sin(g.ph + twPhase * g.sp), 2);
          let power = best * (0.3 + 0.7 * tw);
          if (cfg.ambient) {
            const amb = cfg.ambient * tw * tw;
            if (amb > power) { power = amb; if (best < 0.2) hue = (cfg.ambientHue ?? 200) + g.jit * 60; }
          }
          if (power < 0.14) continue;
          if (power > 0.78) { hot.rect(g.x, g.y, g.size * 1.1, g.size * 1.1); continue; }
          const hb = ((Math.floor(((hue % 360) + 360) % 360 / (360 / HUE_BUCKETS))) % HUE_BUCKETS) + (power > 0.45 ? HUE_BUCKETS : 0);
          buckets[hb].rect(g.x, g.y, g.size, g.size);
        }
        ctx.globalCompositeOperation = "lighter";
        buckets.forEach((path, i) => {
          const lvl = i >= HUE_BUCKETS;
          const h = (i % HUE_BUCKETS) * (360 / HUE_BUCKETS) + 15;
          ctx.fillStyle = optical.hsla(h, 100, lvl ? 72 : 60, lvl ? 0.95 : 0.6);
          ctx.fill(path);
        });
        ctx.fillStyle = "rgba(255,255,255,0.98)";
        ctx.fill(hot);

        // 3. 四芒星点
        const starPath = new Path2D();
        const starCore = new Path2D();
        let used = 0;
        for (const s of stars) {
          let best = 0;
          for (const { band, bx, by, hw } of resolved) {
            const d = ((s.x - bx) * NX + (s.y - by) * NY) / hw;
            best = Math.max(best, optical.beam(d + s.jit * 0.3 - 0.15, 0.85) * band.peak);
          }
          const tw = Math.pow(0.5 + 0.5 * Math.sin(s.ph + twPhase * 1.4), 2);
          const power = best * (0.45 + 0.55 * tw) * (0.7 + glare * 0.8);
          if (power < 0.42) continue;
          const arm = s.arm * (0.55 + power * 0.6);
          starPath.moveTo(s.x - arm, s.y); starPath.lineTo(s.x + arm, s.y);
          starPath.moveTo(s.x, s.y - arm); starPath.lineTo(s.x, s.y + arm);
          const d2 = arm * 0.42;
          starPath.moveTo(s.x - d2, s.y - d2); starPath.lineTo(s.x + d2, s.y + d2);
          starPath.moveTo(s.x - d2, s.y + d2); starPath.lineTo(s.x + d2, s.y - d2);
          const r = Math.max(0.8, arm * 0.13);
          starCore.moveTo(s.x + r, s.y);
          starCore.arc(s.x, s.y, r, 0, Math.PI * 2);
          used += 1;
        }
        if (used) {
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.lineWidth = Math.max(0.8, unit * 0.8);
          ctx.stroke(starPath);
          ctx.fillStyle = "#fff";
          ctx.fill(starCore);
        }
        ctx.globalCompositeOperation = "source-over";
      };
    };
  }


  /* ====== SCR v2：固定 5 条斜纹 + 全卡碎点，颜色由视角决定 ======
     - 5 条斜纹位置固定在卡面上，中间宽、两侧窄；每条沿长度方向蓝→红渐变
     - 倾斜时每条斜纹整体沿 蓝→青→绿→黄→红 滑动，并伴随亮度脉动；各条相位错开，所以同一时刻色彩各不相同
     - 碎点分布全卡，各自随角度明灭、取色（位置相关，同样蓝→红）
     - 底纹仅保留极淡的细斜纹，不再有宽色场（C 保留一圈很弱的辉光） */
  function scrFactory(cfg) {
    return ({ width, height, random, settings, optical }) => {
      const unit = optical.unit;
      const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
      const sizeK = Math.sqrt((settings.glitterSize ?? 20) / 20 * (settings.patternSize ?? 1));
      const pitch = clamp((settings.lineSpace ?? 3.1) * 2, 3, 16);
      const ang = ((settings.lineAngle ?? 135) * Math.PI) / 180;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const glare = clamp(settings.glareOpacity ?? 0.3, 0, 1);
      const diag = Math.hypot(width, height);
      const cs0 = (width / 2) * nx + (height / 2) * ny;
      const tauScale = (width + height) * 0.5 * Math.SQRT1_2;

      // 纹理：斜纹线段 + 闪砂（用于“被点亮”的蒙版）
      const tex = optical.createBuffer(width, height);
      const t = tex.ctx;
      t.save();
      t.translate(width / 2, height / 2);
      t.rotate(ang);
      t.lineWidth = pitch * 0.44;
      for (let v = -diag / 2; v < diag / 2; v += pitch) {
        t.strokeStyle = `rgba(255,255,255,${(0.55 + random() * 0.45).toFixed(2)})`;
        t.beginPath(); t.moveTo(-diag / 2, v); t.lineTo(diag / 2, v); t.stroke();
      }
      t.restore();
      for (let i = 0, n = Math.round(12000 * density); i < n; i += 1) {
        const s = (0.9 + random() * 1.2) * unit * sizeK;
        t.fillStyle = `rgba(255,255,255,${(0.35 + random() * 0.65).toFixed(2)})`;
        t.fillRect(random() * width, random() * height, s, s);
      }
      // 极淡底纹
      const rest = optical.createBuffer(width, height);
      rest.ctx.fillStyle = optical.hsla(cfg.restHue, cfg.restSat, 80, 1);
      rest.ctx.fillRect(0, 0, width, height);
      rest.ctx.globalCompositeOperation = "destination-in";
      rest.ctx.drawImage(tex.canvas, 0, 0);

      const grains = Array.from({ length: Math.round(cfg.grains * density) }, () => ({
        x: random() * width, y: random() * height,
        size: (1.1 + random() * 1.5) * unit * sizeK,
        ph: random() * Math.PI * 2, sp: 0.5 + random() * 1.8, jit: random() - 0.5,
      }));
      const work = optical.createBuffer(width, height);
      const hueOf = (u) => cfg.hueBlue + (cfg.hueRed - cfg.hueBlue) * clamp(u);
      const HB = 12;
      const stripeDefs = cfg.stripes.map((s, k) => ({
        pos: cs0 + s.off * width,
        hw: s.hw * unit / 1.4,
        k: s.off,
      }));

      return (ctx, light) => {
        const { cx, cy } = optical.lightCenter(light, width, height);
        const tau = ((cx * nx + cy * ny) - cs0) / tauScale; // ≈ -1 … 1
        const tw0 = light.x * 6.5 + light.y * 5 + light.slide * 3;

        ctx.globalAlpha = cfg.restAlpha;
        ctx.drawImage(rest.canvas, 0, 0);
        ctx.globalAlpha = 1;

        // 弱辉光（仅 C）
        if (cfg.glow > 0) {
          const E = width * 0.5;
          const cs = cx * nx + cy * ny;
          const g = ctx.createLinearGradient(nx * (cs - E), ny * (cs - E), nx * (cs + E), ny * (cs + E));
          for (let i = 0; i <= 10; i += 1) {
            const d = (i / 10 - 0.5) * 2 * E;
            g.addColorStop(i / 10, optical.hsla(hueOf(0.5 + tau * 0.5 + d / E * 0.2), 100, 62, cfg.glow * optical.beam(d, E * 0.55)));
          }
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, width, height);
          ctx.globalCompositeOperation = "source-over";
        }

        // 5 条固定斜纹
        const w = work.ctx;
        w.save();
        w.globalCompositeOperation = "source-over";
        w.clearRect(0, 0, width, height);
        w.translate(width / 2, height / 2);
        w.rotate(ang);
        w.globalCompositeOperation = "lighter";
        const L = diag / 2;
        stripeDefs.forEach((s, idx) => {
          const x = 0.5 + tau * cfg.tiltGain + s.k * cfg.spread;
          const u0 = x - cfg.along;
          const u1 = x + cfg.along;
          const pulse = 0.62 + 0.38 * Math.sin(tau * 2.6 + idx * 1.4);
          const amp = clamp(cfg.stripeAmp * pulse);
          const yc = (s.pos - cs0); // 旋转后 y 轴即法线方向
          const grad = w.createLinearGradient(-L, 0, L, 0);
          for (let i = 0; i <= 6; i += 1) {
            const u = u0 + (u1 - u0) * (i / 6);
            grad.addColorStop(i / 6, optical.hsla(hueOf(u), 100, cfg.stripeLight, amp));
          }
          w.fillStyle = grad;
          w.fillRect(-L, yc - s.hw, 2 * L, 2 * s.hw);
          // 极窄羽化边，保持锐利
          w.globalAlpha = 0.35;
          w.fillRect(-L, yc - s.hw - 1.6 * unit, 2 * L, 1.6 * unit);
          w.fillRect(-L, yc + s.hw, 2 * L, 1.6 * unit);
          w.globalAlpha = 1;
        });
        w.restore();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.45 + glare * 0.4;
        ctx.drawImage(work.canvas, 0, 0);
        ctx.globalAlpha = 1;
        w.save();
        w.globalCompositeOperation = "destination-in";
        w.drawImage(tex.canvas, 0, 0);
        w.restore();
        ctx.drawImage(work.canvas, 0, 0);
        ctx.drawImage(work.canvas, 0, 0);

        // 全卡碎点
        const buckets = Array.from({ length: HB * 2 }, () => new Path2D());
        const hot = new Path2D();
        for (const g of grains) {
          const s = g.x * nx + g.y * ny;
          let near = 0;
          for (const st of stripeDefs) near = Math.max(near, optical.beam((s - st.pos) / (st.hw * 1.5), 1));
          const tw = Math.pow(0.5 + 0.5 * Math.sin(g.ph + tw0 * g.sp), 2);
          const power = cfg.grainBase * tw + near * (0.5 + 0.5 * tw);
          if (power < 0.2) continue;
          const u = 0.5 + tau * cfg.tiltGain + (s - cs0) / (width * 1.3) + g.jit * cfg.jitter;
          if (power > 0.85) { hot.rect(g.x, g.y, g.size * 1.15, g.size * 1.15); continue; }
          const hue = hueOf(u);
          const hb = Math.floor((((hue % 360) + 360) % 360) / (360 / HB)) % HB + (power > 0.5 ? HB : 0);
          buckets[hb].rect(g.x, g.y, g.size, g.size);
        }
        buckets.forEach((path, i) => {
          const hi = i >= HB;
          ctx.fillStyle = optical.hsla((i % HB) * (360 / HB) + 15, 100, hi ? 74 : 62, hi ? 0.96 : 0.65);
          ctx.fill(path);
        });
        ctx.fillStyle = "rgba(255,255,255,0.98)";
        ctx.fill(hot);
        ctx.globalCompositeOperation = "source-over";
      };
    };
  }

  // 5 条斜纹：中间最宽，向两侧变窄
  const STRIPES5 = [
    { off: -0.36, hw: 3.5 }, { off: -0.18, hw: 6.5 }, { off: 0, hw: 10 }, { off: 0.18, hw: 6.5 }, { off: 0.36, hw: 3.5 },
  ];
  const SCR_A = { restHue: 200, restSat: 55, restAlpha: 0.14, glow: 0, grains: 3600, grainBase: 0.55, jitter: 0.3,
    hueBlue: 235, hueRed: 5, tiltGain: 0.55, spread: 0.7, along: 0.18, stripeAmp: 0.95, stripeLight: 60, stripes: STRIPES5 };
  const SCR_B = { restHue: 215, restSat: 12, restAlpha: 0.12, glow: 0, grains: 3600, grainBase: 0.6, jitter: 0.7,
    hueBlue: 245, hueRed: 350, tiltGain: 0.55, spread: 0.7, along: 0.22, stripeAmp: 0.85, stripeLight: 72, stripes: STRIPES5 };
  const SCR_C = { restHue: 200, restSat: 55, restAlpha: 0.14, glow: 0.22, grains: 3600, grainBase: 0.55, jitter: 0.3,
    hueBlue: 235, hueRed: 5, tiltGain: 0.55, spread: 0.7, along: 0.18, stripeAmp: 0.95, stripeLight: 60,
    stripes: [{ off: -0.45, hw: 2.5 }, ...STRIPES5.slice(0, 2), { off: 0, hw: 11 }, ...STRIPES5.slice(3), { off: 0.45, hw: 2.5 }] };
  /* ====== SCR v4（C 分支）：7 条宽斜纹错落明灭 + 不规则有机羽化 + 全卡小碎粒 ======
     - 色谱顺序：红（2°）→ 黄（56°）→ 绿（120°）→ 青（180°）→ 蓝（228°），不经过紫/洋红
     - 7 条斜纹固定在卡面上，间距拉大，中间最宽向外变窄
     - 错落相位 (k * 3) % 7：倾斜时同一时刻始终亮起 3–4 条非相邻斜纹，并在亮起→熄灭过程中完成红→黄→绿→青→蓝过渡
     - 每条斜纹预渲染不规则有机羽化蒙版（多层模糊膨胀收缩核 + 平行丝状散边 + 边缘云团侵蚀）
     - 全卡恢复高密度独立闪烁小碎粒（不受斜纹限制，全卡可见并按红→黄→绿→青→蓝取色） */
  function makeScrStripe7(whiteBg = false) {
    return function scrStripe7({ width, height, random, settings, optical }) {
      const unit = optical.unit;
      const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
      const sizeK = Math.sqrt((settings.glitterSize ?? 20) / 20 * (settings.patternSize ?? 1));
      const pitch = clamp((settings.lineSpace ?? 3.1) * 2, 3, 16);
      const ang = ((settings.lineAngle ?? 135) * Math.PI) / 180;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const glare = clamp(settings.glareOpacity ?? 0.3, 0, 1);
      const diag = Math.hypot(width, height);
      const L = diag / 2;
      const cs0 = (width / 2) * nx + (height / 2) * ny;
      const tauScale = (width + height) * 0.5 * Math.SQRT1_2;

      const palette = (u, alpha, boost = 0) => {
        const k = clamp(u);
        const h = 228 - 226 * k; // 228°蓝 → 180°青 → 120°绿 → 56°黄 → 2°红
        const sat = clamp((whiteBg ? 68 : 66) + 26 * Math.sin(k * Math.PI), 58, 96);
        const yellowDip = whiteBg ? Math.exp(-(((h - 56) / 28) ** 2)) * 6 : 0;
        const l = whiteBg ? clamp(48 - yellowDip - boost * 0.35, 30, 62) : Math.min(88, 50 + boost);
        return optical.hsla(h, sat, l, alpha);
      };

    const tex = optical.createBuffer(width, height);
    const t = tex.ctx;
    t.save();
    t.translate(width / 2, height / 2);
    t.rotate(ang);
    t.lineWidth = pitch * 0.44;
    for (let v = -L; v < L; v += pitch) {
      t.strokeStyle = `rgba(255,255,255,${(0.55 + random() * 0.45).toFixed(2)})`;
      t.beginPath(); t.moveTo(-L, v); t.lineTo(L, v); t.stroke();
    }
    t.restore();
    for (let i = 0, n = Math.round(12000 * density); i < n; i += 1) {
      const s = (0.9 + random() * 1.2) * unit * sizeK;
      t.fillStyle = `rgba(255,255,255,${(0.35 + random() * 0.65).toFixed(2)})`;
      t.fillRect(random() * width, random() * height, s, s);
    }

    const rest = optical.createBuffer(width, height);
    rest.ctx.fillStyle = palette(0.05, 1, whiteBg ? -15 : 22);
    rest.ctx.fillRect(0, 0, width, height);
    rest.ctx.globalCompositeOperation = "destination-in";
    rest.ctx.drawImage(tex.canvas, 0, 0);

    // 7 条斜纹：间距 0.27W，中心最宽；相位错落 (k * 3) % 7
    const HW = [11, 15, 20, 25, 20, 15, 11].map((v) => v * unit / 1.4);
    const N = 64;
    const stripeMasks = [];

    const stripes = HW.map((hw, k) => {
      const off = (k - 3) * 0.27;
      const pos = cs0 + off * width;
      const yc = pos - cs0;
      const phaseOrder = (k * 3) % 7;
      const phi = (phaseOrder * Math.PI * 2) / 7;

      // 预渲染有机不规则羽化蒙版
      const maskBuf = optical.createBuffer(width, height);
      const m = maskBuf.ctx;
      m.save();
      m.translate(width / 2, height / 2);
      m.rotate(ang);

      const p1 = random() * Math.PI * 2;
      const p2 = random() * Math.PI * 2;
      const p3 = random() * Math.PI * 2;
      const w1 = random() * Math.PI * 2;
      const w2 = random() * Math.PI * 2;
      const w3 = random() * Math.PI * 2;

      const centerDrift = [];
      const widthSwell = [];
      for (let i = 0; i <= N; i += 1) {
        const u = i / N;
        const theta = u * Math.PI * 2;
        const cMod = 0.5 * Math.sin(theta * 2 + p1) + 0.32 * Math.sin(theta * 5 + p2) + 0.18 * Math.sin(theta * 9 + p3);
        const wMod = 0.5 * Math.sin(theta * 3 + w1) + 0.32 * Math.sin(theta * 6 + w2) + 0.18 * Math.sin(theta * 11 + w3);
        centerDrift.push(cMod * 0.28 * hw);
        widthSwell.push(hw * (1 + 0.45 * wMod));
      }

      const drawOrganicCore = (scale, alpha, blurPx) => {
        m.filter = `blur(${blurPx.toFixed(1)}px)`;
        m.fillStyle = `rgba(255,255,255,${alpha})`;
        m.beginPath();
        for (let i = 0; i <= N; i += 1) {
          const x = -L + (2 * L * i) / N;
          const y = yc + centerDrift[i] - widthSwell[i] * scale;
          if (i === 0) m.moveTo(x, y); else m.lineTo(x, y);
        }
        for (let i = N; i >= 0; i -= 1) {
          const x = -L + (2 * L * i) / N;
          const y = yc + centerDrift[i] + widthSwell[i] * scale;
          m.lineTo(x, y);
        }
        m.closePath();
        m.fill();
      };

      drawOrganicCore(1.75, 0.38, hw * 0.65);
      drawOrganicCore(1.05, 0.72, hw * 0.35);
      drawOrganicCore(0.55, 0.92, hw * 0.18);

      // 平行细丝状散边羽化
      m.filter = `blur(${(1.4 * unit).toFixed(1)}px)`;
      for (let i = 0; i < 22; i += 1) {
        const len = diag * (0.15 + random() * 0.35);
        const sx = -L + random() * (2 * L - len);
        const side = random() < 0.5 ? -1 : 1;
        const lat = side * hw * (0.5 + random() * 1.9);
        const th = (1.0 + random() * 2.2) * unit;
        const fa = 0.18 + random() * 0.37;
        m.fillStyle = `rgba(255,255,255,${fa.toFixed(2)})`;
        m.fillRect(sx, yc + lat - th / 2, len, th);
      }

      // 不规则边缘侵蚀（云团状擦除）
      m.filter = "none";
      m.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 36; i += 1) {
        const ex = -L + random() * (2 * L);
        const side = random() < 0.5 ? -1 : 1;
        const ey = yc + side * hw * (0.65 + random() * 1.55);
        const er = hw * (0.7 + random() * 1.1);
        const ea = 0.25 + random() * 0.30;
        const rg = m.createRadialGradient(ex, ey, 0, ex, ey, er);
        rg.addColorStop(0, `rgba(0,0,0,${ea.toFixed(2)})`);
        rg.addColorStop(0.55, `rgba(0,0,0,${(ea * 0.45).toFixed(2)})`);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        m.fillStyle = rg;
        m.beginPath();
        m.arc(ex, ey, er, 0, Math.PI * 2);
        m.fill();
      }

      m.globalCompositeOperation = "source-over";
      m.filter = "none";
      m.restore();
      stripeMasks.push(maskBuf);

      return { k, off, hw, phi, pos };
    });

    const grains = Array.from({ length: Math.round(4200 * density) }, () => ({
      x: random() * width,
      y: random() * height,
      size: (0.95 + random() * 1.45) * unit * sizeK * (random() < 0.12 ? 1.4 : 1),
      ph: random() * Math.PI * 2,
      sp: 0.5 + random() * 1.8,
      jit: random() - 0.5,
    }));
    const work = optical.createBuffer(width, height);
    const HB = 12;

    return (ctx, light) => {
      const { cx, cy } = optical.lightCenter(light, width, height);
      const tau = clamp(((cx * nx + cy * ny) - cs0) / tauScale, -1, 1);
      const tw0 = light.x * 6.5 + light.y * 5 + light.slide * 3;
      const theta = tau * Math.PI * 1.15;

      ctx.globalAlpha = whiteBg ? 0.22 : 0.12;
      ctx.drawImage(rest.canvas, 0, 0);
      ctx.globalAlpha = 1;

      const lit = stripes.map((s) => {
        const delta = Math.atan2(Math.sin(theta - s.phi), Math.cos(theta - s.phi));
        const active = clamp((Math.cos(delta) + 0.16) / 1.16);
        const amount = active > 0 ? Math.pow(active, 1.45) : 0;
        const u = clamp(0.5 + delta / (Math.PI * 0.62));
        return { s, lit: amount, u };
      });

      const w = work.ctx;
      ctx.globalCompositeOperation = whiteBg ? "source-over" : "lighter";

      for (const { s, lit: amount, u } of lit) {
        if (amount <= 0.015) continue;

        w.save();
        w.globalCompositeOperation = "source-over";
        w.clearRect(0, 0, width, height);
        w.translate(width / 2, height / 2);
        w.rotate(ang);
        const g = w.createLinearGradient(-L, 0, L, 0);
        for (let i = 0; i <= 6; i += 1) {
          g.addColorStop(i / 6, palette(u - 0.16 + (0.32 * i) / 6, 1));
        }
        w.fillStyle = g;
        w.fillRect(-L, -L, 2 * L, 2 * L);
        w.restore();

        w.save();
        w.globalCompositeOperation = "destination-in";
        w.drawImage(stripeMasks[s.k].canvas, 0, 0);
        w.restore();

        // 柔和羽化光束
        ctx.globalAlpha = (whiteBg ? 0.38 + glare * 0.28 : 0.34 + glare * 0.34) * amount;
        ctx.drawImage(work.canvas, 0, 0);

        // 光束内部点亮细斜纹与颗粒
        w.save();
        w.globalCompositeOperation = "destination-in";
        w.drawImage(tex.canvas, 0, 0);
        w.restore();

        ctx.globalAlpha = (whiteBg ? 0.82 : 0.92) * amount;
        ctx.drawImage(work.canvas, 0, 0);
      }
      ctx.globalAlpha = 1;

      // 全卡分布的小碎粒
      const buckets = Array.from({ length: HB * 2 }, () => new Path2D());
      const hot = new Path2D();
      for (const g of grains) {
        const sp = g.x * nx + g.y * ny;
        let near = 0;
        let nearU = 0.5;
        for (const { s, lit: amount, u } of lit) {
          if (amount <= 0.02) continue;
          const v = optical.beam((sp - s.pos) / (s.hw * 1.8), 1) * amount;
          if (v > near) { near = v; nearU = u; }
        }
        const tw = Math.pow(0.5 + 0.5 * Math.sin(g.ph + tw0 * g.sp), 2);
        const power = 0.58 * tw + near * (0.52 + 0.48 * tw);
        if (power < 0.2) continue;
        if (power > 0.88) { hot.rect(g.x, g.y, g.size * 1.15, g.size * 1.15); continue; }
        const uBase = 0.5 + tau * 0.45 + (sp - cs0) / (width * 1.25) + g.jit * 0.32;
        const uFinal = clamp(near > 0.2 ? nearU * 0.65 + uBase * 0.35 : uBase);
        const hb = Math.min(HB - 1, Math.floor(uFinal * HB)) + (power > 0.52 ? HB : 0);
        buckets[hb].rect(g.x, g.y, g.size, g.size);
      }
      buckets.forEach((path, i) => {
        const hi = i >= HB;
        ctx.fillStyle = palette(((i % HB) + 0.5) / HB, hi ? 0.96 : 0.68, hi ? 22 : 10);
        ctx.fill(path);
      });
      ctx.fillStyle = whiteBg ? palette(0.5 + tau * 0.45, 0.94, 24) : "rgba(255,255,255,0.95)";
      ctx.fill(hot);
      ctx.globalCompositeOperation = "source-over";
    };
    };
  }
  Object.assign(window.NikkeCustomFoilPatterns ||= {}, {
    foil_diagonal_shard_a: scrFactory(SCR_A),
    foil_diagonal_shard_b: scrFactory(SCR_B),
    foil_diagonal_shard_c: makeScrStripe7(false),
    foil_diagonal_shard_c_white: makeScrStripe7(true),
    foil_diagonal_shard_d: sweepFactory(VARIANTS.sweep_d),
  });
})();
