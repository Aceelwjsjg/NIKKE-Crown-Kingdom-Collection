(() => {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const beam = (distance, width) => Math.exp(-((distance / width) ** 2));

  function makePattern(kind) {
    return ({ width, height, random, settings }) => {
      const density = clamp(settings.patternDensity ?? 1, 0.4, 2);
      const size = clamp(settings.patternSize ?? 1, 0.5, 1.8);
      const angle = ((settings.lineAngle ?? 133) * Math.PI) / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const marks = Array.from({ length: Math.round(300 * density) }, () => ({
        x: random(), y: random(),
        length: (0.006 + random() * 0.018) * size,
        width: (0.0014 + random() * 0.0032) * size,
        phase: random(),
        tint: random(),
      }));

      return (ctx, light) => {
        const cx = 0.5 + light.x * 0.52 + light.slide * 0.10;
        const cy = 0.5 + light.y * 0.52 - light.slide * 0.06;
        const sweep = cx * cos + cy * sin;
        const strength = 0.58 + (settings.glareOpacity ?? 0.2) * 0.55;
        const colors = kind === "ur"
          ? ["#8d5b12", "#c18a24", "#f5d87c", "#fff1b9", "#b27319"]
          : kind === "ghost"
            ? ["#516171", "#94a9bf", "#eff7ff", "#ffffff", "#a5c4dc"]
            : kind === "utr"
              ? ["#71501e", "#ad853f", "#e8d08b", "#fff0c0", "#987138"]
              : ["#fb526d", "#ffbf55", "#f4f07a", "#5ae6b8", "#63cfff", "#8c82ff", "#f181d2"];
        const band = ctx.createLinearGradient(
          width * (cx - 0.48), height * (cy - 0.24),
          width * (cx + 0.48), height * (cy + 0.24),
        );
        colors.forEach((color, index) => band.addColorStop(index / (colors.length - 1), color));

        ctx.save();
        ctx.globalAlpha = kind === "ghost" ? 0.24 : kind === "utr" ? 0.22 : 0.3;
        ctx.fillStyle = band;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;

        if (kind === "ur") {
          const brush = ctx.createLinearGradient(
            width * (cx - 0.34), height * (cy - 0.34),
            width * (cx + 0.34), height * (cy + 0.34),
          );
          brush.addColorStop(0, "#fff1b900");
          brush.addColorStop(0.43, "#fff1b91c");
          brush.addColorStop(0.5, "#fffbe89c");
          brush.addColorStop(0.54, "#d69b332f");
          brush.addColorStop(1, "#fff1b900");
          ctx.globalAlpha = strength;
          ctx.fillStyle = brush;
          ctx.fillRect(0, 0, width, height);
        } else if (kind === "ser" || kind === "pser") {
          ctx.globalAlpha = kind === "pser" ? 0.21 : 0.14;
          ctx.strokeStyle = band;
          ctx.lineWidth = Math.max(1, width * (kind === "pser" ? 0.006 : 0.003));
          const spacing = Math.max(8, width * 0.035 / density);
          for (let offset = -height; offset < width + height; offset += spacing) {
            ctx.beginPath();
            ctx.moveTo(offset + light.x * width * 0.14, 0);
            ctx.lineTo(offset - height + light.x * width * 0.14, height);
            ctx.stroke();
            if (kind === "pser") {
              ctx.beginPath();
              ctx.moveTo(offset - height * 0.5, 0);
              ctx.lineTo(offset + height * 0.5, height);
              ctx.stroke();
            }
          }
        } else if (kind === "utr") {
          const pitch = Math.max(8, width * 0.028 / density);
          const extent = Math.hypot(width, height) * 0.72;
          const normalX = -sin;
          const normalY = cos;
          const centerX = width * (0.5 + light.x * 0.08);
          const centerY = height * (0.5 + light.y * 0.08);
          const highlights = new Path2D();
          const shadows = new Path2D();
          for (let offset = -extent; offset <= extent; offset += pitch) {
            const x = centerX + normalX * offset;
            const y = centerY + normalY * offset;
            highlights.moveTo(x - cos * extent, y - sin * extent);
            highlights.lineTo(x + cos * extent, y + sin * extent);
            const shadowX = x + normalX * pitch * 0.16;
            const shadowY = y + normalY * pitch * 0.16;
            shadows.moveTo(shadowX - cos * extent, shadowY - sin * extent);
            shadows.lineTo(shadowX + cos * extent, shadowY + sin * extent);
          }
          ctx.lineWidth = Math.max(0.7, pitch * 0.075);
          ctx.strokeStyle = "rgba(255,239,188,.42)";
          ctx.stroke(highlights);
          ctx.strokeStyle = "rgba(51,33,9,.26)";
          ctx.stroke(shadows);
        }

        const paths = Array.from({ length: colors.length }, () => new Path2D());
        for (const mark of marks) {
          const u = mark.x * cos + mark.y * sin;
          const distance = u - sweep + (mark.phase - 0.5) * 0.16;
          const flash = beam(distance, kind === "ser" ? 0.16 : 0.21);
          if (flash < 0.12 && mark.phase < 0.76) continue;
          const x = mark.x * width;
          const y = mark.y * height;
          const dx = (kind === "pser" ? 0.62 : 1) * mark.length * width * cos;
          const dy = (kind === "pser" ? 0.62 : 1) * mark.length * height * sin;
          const path = paths[Math.min(colors.length - 1, Math.floor(mark.tint * colors.length))];
          path.moveTo(x - dx / 2, y - dy / 2);
          path.lineTo(x + dx / 2, y + dy / 2);
        }
        paths.forEach((path, index) => {
          ctx.beginPath();
          ctx.strokeStyle = colors[index];
          ctx.globalAlpha = (0.08 + strength * 0.22) * (index === 3 ? 1.2 : 1);
          ctx.lineWidth = Math.max(0.8, width * 0.0018 * size);
          ctx.stroke(path);
        });
        ctx.restore();
      };
    };
  }

  Object.assign(window.NikkeCustomFoilPatterns ||= {}, {
    foil_ygo_ur: makePattern("ur"),
    foil_ygo_ser: makePattern("ser"),
    foil_ygo_pser: makePattern("pser"),
    foil_ygo_ghost: makePattern("ghost"),
    foil_ygo_utr: makePattern("utr"),
  });
})();
