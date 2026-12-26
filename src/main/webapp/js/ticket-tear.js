/**
 * マチリク (Machiriku) - 電子チケットもぎりアニメーションコンポーネント
 * S30（提示モーダル）および S31（単独利用画面）で共通利用する。
 */
window.MachirikuTicketTear = (function () {
  'use strict';

  const JP_FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", sans-serif';
  const ANIM_SPEED = 0.5;
  const NOTCH_R = 12;
  let globalMuted = true;

  /* -----------------------------------------------------------------------
   * 1. Deterministic PRNG & Ragged Paper-Tear Contour
   * ----------------------------------------------------------------------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed(text) {
    let h = 202612;
    const s = String(text || '');
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return (h >>> 0) || 202612;
  }

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const rangeMap = (v, a, b) => clamp01((v - a) / (b - a));
  const easeInOutSine = (t) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const easeOutQuint = (t) => 1 - Math.pow(1 - clamp01(t), 5);
  const easeInQuad = (t) => { const x = clamp01(t); return x * x; };
  const dampedImpulse = (t) => {
    const x = clamp01(t);
    return Math.sin(x * Math.PI * 2.4) * Math.exp(-x * 5.4);
  };

  function buildTearContour(width, seed) {
    const rng = mulberry32(seed || 202612);
    const step = 2.4;
    const count = Math.max(2, Math.ceil(width / step) + 1);
    const octaves = [
      { freq: (1.6 + rng() * 0.9) / width, amp: 0.48, phase: rng() * Math.PI * 2 },
      { freq: (4.4 + rng() * 2.0) / width, amp: 0.28, phase: rng() * Math.PI * 2 },
      { freq: (11.3 + rng() * 4.2) / width, amp: 0.15, phase: rng() * Math.PI * 2 },
      { freq: (25.1 + rng() * 8.0) / width, amp: 0.09, phase: rng() * Math.PI * 2 }
    ];
    const knotCount = Math.max(4, Math.round(width / 20));
    const knots = Array.from({ length: knotCount + 1 }, () => rng() * 2 - 1);
    const sampleKnot = (t) => {
      const pos = t * knotCount;
      const i = Math.min(knotCount - 1, Math.floor(pos));
      const f = pos - i;
      const u = f * f * (3 - 2 * f);
      return knots[i] + (knots[i + 1] - knots[i]) * u;
    };

    const points = [];
    let toothCarry = 0;
    for (let i = 0; i < count; i++) {
      const x = i === count - 1 ? width : i * step;
      const t = width > 0 ? x / width : 0;
      let wave = 0;
      for (let o = 0; o < octaves.length; o++) {
        wave += Math.sin(x * octaves[o].freq * Math.PI * 2 + octaves[o].phase) * octaves[o].amp;
      }
      const drift = sampleKnot(t) * 0.44;
      const rawTooth = rng() * 2 - 1;
      const notch = rng() > 0.88 ? (rng() > 0.5 ? 1 : -1) * (0.95 + rng() * 0.85) : 0;
      toothCarry = toothCarry * 0.28 + (rawTooth * 0.85 + notch) * 0.72;
      const edgeEnv = Math.min(1, t / 0.035, (1 - t) / 0.035);
      const env = 0.22 + 0.78 * edgeEnv;
      const y = ((wave + drift) * 4.6 + toothCarry * 2.6) * env;
      points.push({ x, y });
    }

    const fibers = [];
    const fiberCount = Math.round(width * 0.45);
    for (let i = 0; i < fiberCount; i++) {
      const idx = Math.floor(rng() * (points.length - 1));
      const p0 = points[idx];
      const p1 = points[idx + 1];
      const f = rng();
      const x = p0.x + (p1.x - p0.x) * f;
      const y = p0.y + (p1.y - p0.y) * f;
      const side = rng() > 0.5 ? 'upper' : 'lower';
      const dir = side === 'upper' ? 1 : -1;
      fibers.push({
        x, y, side,
        len: 1.4 + rng() * 4.2,
        angle: dir * (Math.PI / 2) + (rng() * 2 - 1) * 0.9,
        width: 0.45 + rng() * 0.75,
        alpha: 0.34 + rng() * 0.46
      });
    }
    return { width, points, fibers };
  }

  function createPaperGrainPattern(ctx, seed) {
    const size = 140;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext('2d');
    const rng = mulberry32(seed || 9001);
    tctx.fillStyle = '#fbfaf6';
    tctx.fillRect(0, 0, size, size);

    const img = tctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rng() + rng()) * 0.5 - 0.5;
      const delta = n * 10.5;
      d[i] = clamp(d[i] + delta, 0, 255);
      d[i + 1] = clamp(d[i + 1] + delta * 0.96, 0, 255);
      d[i + 2] = clamp(d[i + 2] + delta * 0.88, 0, 255);
      d[i + 3] = 255;
    }
    tctx.putImageData(img, 0, 0);

    tctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const len = 3 + rng() * 8;
      const angle = rng() * Math.PI * 2;
      tctx.strokeStyle = rng() > 0.5
        ? `rgba(255,255,255,${(0.03 + rng() * 0.03).toFixed(3)})`
        : `rgba(115,104,88,${(0.015 + rng() * 0.018).toFixed(3)})`;
      tctx.lineWidth = 0.6;
      tctx.beginPath();
      tctx.moveTo(x, y);
      tctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      tctx.stroke();
    }
    return ctx.createPattern(tile, 'repeat');
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const lines = [];
    let current = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        if (lines.length === maxLines) {
          let last = lines[maxLines - 1];
          while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
            last = last.slice(0, -1);
          }
          lines[maxLines - 1] = last + '…';
          return lines;
        }
        current = ch;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function fitSingleLineText(ctx, text, maxWidth) {
    const raw = String(text || '');
    if (ctx.measureText(raw).width <= maxWidth) return raw;
    let trimmed = raw;
    while (trimmed.length > 1 && ctx.measureText(trimmed + '…').width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return trimmed + '…';
  }

  /* -----------------------------------------------------------------------
   * 2. Distressed Circular Crimson Rubber Stamp ("利用済")
   * ----------------------------------------------------------------------- */
  function createDistressedStampCanvas(size, dpr) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(size * dpr);
    canvas.height = Math.ceil(size * dpr);
    canvas.logicalSize = size;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const outerR = size * 0.448;
    const outerStroke = size * 0.048;
    const innerR = size * 0.378;
    const innerStroke = size * 0.015;
    const barHalfGap = size * 0.146;
    const barStroke = size * 0.022;
    const color = '#b52520';
    const rand = mulberry32(104729);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'butt';

    ctx.lineWidth = outerStroke;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = innerStroke;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - outerStroke * 0.25, 0, Math.PI * 2);
    ctx.clip();
    ctx.lineWidth = barStroke;
    for (const dir of [-1, 1]) {
      const y = cy + dir * barHalfGap;
      ctx.beginPath();
      ctx.moveTo(cx - outerR, y);
      ctx.lineTo(cx + outerR, y);
      ctx.stroke();
    }
    ctx.restore();

    const fontSize = Math.round(size * 0.22);
    ctx.font = `900 ${fontSize}px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyphs = ['利', '用', '済'];
    const tracking = size * 0.22;
    const startX = cx - tracking;
    glyphs.forEach((ch, idx) => {
      ctx.fillText(ch, startX + idx * tracking, cy + size * 0.012);
    });
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 16; i++) {
      const angle = rand() * Math.PI * 2;
      const r = outerR + (rand() - 0.5) * outerStroke * 0.9;
      ctx.globalAlpha = 0.24 + rand() * 0.42;
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(angle) * r,
        cy + Math.sin(angle) * r,
        size * (0.007 + rand() * 0.016),
        size * (0.003 + rand() * 0.008),
        angle + (rand() - 0.5) * 0.5,
        0, Math.PI * 2
      );
      ctx.fill();
    }
    const nibbles = Math.round(size * 1.4);
    for (let i = 0; i < nibbles; i++) {
      const angle = rand() * Math.PI * 2;
      const side = rand() < 0.5 ? -0.5 : 0.5;
      const r = outerR + side * outerStroke + (rand() - 0.5) * outerStroke * 0.35;
      ctx.globalAlpha = 0.34 + rand() * 0.48;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, size * (0.002 + rand() * 0.0055), 0, Math.PI * 2);
      ctx.fill();
    }
    const speckles = Math.round(size * 4.4);
    for (let i = 0; i < speckles; i++) {
      const u = Math.pow(rand(), 0.72);
      const r = u * (outerR + outerStroke * 0.55);
      const a = rand() * Math.PI * 2;
      ctx.globalAlpha = 0.16 + rand() * 0.5;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(a) * r,
        cy + Math.sin(a) * r,
        size * (0.0014 + Math.pow(rand(), 2.2) * 0.0055),
        0, Math.PI * 2
      );
      ctx.fill();
    }
    ctx.strokeStyle = '#000';
    for (let i = 0; i < 4; i++) {
      const a = rand() * Math.PI * 2;
      const dist = (rand() - 0.5) * size * 0.52;
      const len = size * (0.28 + rand() * 0.24);
      const x0 = cx + Math.cos(a + Math.PI / 2) * dist - Math.cos(a) * len * 0.5;
      const y0 = cy + Math.sin(a + Math.PI / 2) * dist - Math.sin(a) * len * 0.5;
      ctx.globalAlpha = 0.12 + rand() * 0.16;
      ctx.lineWidth = Math.max(0.5, size * 0.0025);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();

    return canvas;
  }

  function sampleStampImpact(elapsedMs, durationMs, baseRotDeg) {
    const u = clamp01(elapsedMs / (durationMs || 360));
    if (u >= 1) return { scale: 1, opacity: 1, rotDeg: baseRotDeg, done: true };
    const contactT = Math.min(1, u / 0.22);
    const opacity = 1 - Math.pow(1 - contactT, 3);
    const scale = 1 + 0.82 * Math.exp(-7.8 * u) * Math.cos(13.2 * u);
    const rotDeg = baseRotDeg - 4.2 * Math.exp(-8.8 * u) * Math.cos(11.0 * u);
    return { scale, opacity, rotDeg, done: false };
  }

  /* -----------------------------------------------------------------------
   * 3. Offscreen Ticket Textures (Upper, Stub Front, Stub Backface)
   * ----------------------------------------------------------------------- */
  function formatJpDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '有効期限未設定';
    const [y, m, d] = iso.split('-').map(Number);
    return `${y}年${m}月${d}日まで有効`;
  }

  function buildConditionLines(coupon) {
    const lines = [];
    const modeText = coupon?.usageMode === 'multi' ? '期間中何度でも可' : '1人1回まで';
    const parts = [modeText];
    const minSpendNum = Number(coupon?.minSpend);
    const hasMinSpend = coupon?.minSpend !== null && coupon?.minSpend !== undefined &&
      String(coupon.minSpend).trim() !== '' && Number.isFinite(minSpendNum) && minSpendNum > 0;
    if (hasMinSpend) parts.push(`お会計${Math.floor(minSpendNum).toLocaleString('ja-JP')}円以上`);
    const rules = Array.isArray(coupon?.rules) ? coupon.rules.filter(Boolean) : [];
    if (rules.length) {
      parts.push(...rules);
    } else if (!hasMinSpend && coupon?.condition) {
      lines.push(String(coupon.condition).trim());
    }
    if (lines.length === 0) {
      lines.push(parts.slice(0, 2).join(' / '));
      if (parts.length > 2) lines.push(parts.slice(2).join(' / '));
    }
    if (coupon?.conditionNote && String(coupon.conditionNote).trim()) {
      lines.push(`※ ${String(coupon.conditionNote).trim()}`);
    }
    return lines;
  }

  function traceUpperOutline(ctx, w, h, r, notchR, tearPoints, useTornBottom) {
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - notchR);
    ctx.arc(w, h, notchR, -Math.PI / 2, -Math.PI, true);
    if (useTornBottom) {
      for (let i = tearPoints.length - 1; i >= 0; i--) {
        const pt = tearPoints[i];
        if (pt.x > w - notchR || pt.x < notchR) continue;
        ctx.lineTo(pt.x, h + pt.y);
      }
    }
    ctx.lineTo(notchR, h);
    ctx.arc(0, h, notchR, 0, -Math.PI / 2, true);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
  }

  function renderUpperTicketTextures(w, h, dpr, contour, paperPattern, coupon, isInactive) {
    const padBottom = 14;
    const r = 10;
    const notchR = NOTCH_R;
    const headerH = Math.round(h * 0.27);
    const headerColor = isInactive ? '#64706a' : '#1b4332';
    const benefitText = String(coupon?.discountValue || '特典');
    const storeText = String(coupon?.storeName || '');
    const titleText = String(coupon?.title || '');
    const expireText = formatJpDate(coupon?.expireDate);
    const isTight = h < 212;

    const build = (torn) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w * dpr);
      c.height = Math.ceil((h + padBottom) * dpr);
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.save();
      traceUpperOutline(ctx, w, h, r, notchR, contour.points, torn);
      ctx.clip();

      ctx.fillStyle = paperPattern || '#fbfaf6';
      ctx.fillRect(0, 0, w, h + padBottom);

      ctx.fillStyle = headerColor;
      ctx.fillRect(0, 0, w, headerH);

      // Fit benefit text cleanly in header
      let fontSize = Math.round(Math.min(w * 0.135, headerH * 0.60));
      const maxBenefitW = w - 28;
      ctx.font = `800 ${fontSize}px ${JP_FONT}`;
      while (fontSize > 18 && ctx.measureText(benefitText).width > maxBenefitW) {
        fontSize -= 2;
        ctx.font = `800 ${fontSize}px ${JP_FONT}`;
      }
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fitSingleLineText(ctx, benefitText, maxBenefitW), w / 2, headerH * 0.52);

      // Compact store name, coupon title, expiry & remaining count so gaze drops to the perforation line
      let cursorY = headerH + (isTight ? 9 : 11);
      ctx.fillStyle = 'rgba(71, 85, 78, 0.78)';
      ctx.font = `600 10.5px ${JP_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(fitSingleLineText(ctx, storeText, w - 32), w / 2, cursorY);
      cursorY += isTight ? 15 : 16;

      if (titleText) {
        ctx.fillStyle = 'rgba(24, 32, 28, 0.92)';
        ctx.font = `700 ${isTight ? 12.5 : 13.5}px ${JP_FONT}`;
        const tLines = wrapLines(ctx, titleText, w - 36, 2);
        const lineH = isTight ? 16 : 17.5;
        tLines.forEach((line) => {
          ctx.fillText(line, w / 2, cursorY);
          cursorY += lineH;
        });
      }

      cursorY += isTight ? 3 : 5;
      ctx.fillStyle = 'rgba(71, 85, 78, 0.78)';
      ctx.font = `500 10px ${JP_FONT}`;
      ctx.fillText(expireText, w / 2, cursorY);

      const unlimited = Boolean(coupon && (coupon.unlimited === true || coupon.maxLimit == null || Number(coupon.maxLimit) <= 0));
      const maxLimit = Number(coupon?.maxLimit);
      if (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0) {
        const unit = coupon?.usageMode === 'multi' ? '回' : '枚';
        const rem = Math.max(0, Math.floor(maxLimit) - Math.max(0, Number(coupon?.usedCount) || 0));
        cursorY += isTight ? 14 : 15;
        ctx.fillStyle = rem <= 15 || (rem / maxLimit) <= 0.2 ? 'rgba(146, 64, 14, 0.92)' : 'rgba(27, 67, 50, 0.88)';
        ctx.font = `700 10px ${JP_FONT}`;
        ctx.fillText(`利用先着${Math.floor(maxLimit).toLocaleString('ja-JP')}${unit}（残り${rem.toLocaleString('ja-JP')}${unit}）`, w / 2, cursorY);
      }

      ctx.restore();

      ctx.save();
      traceUpperOutline(ctx, w, h, r, notchR, contour.points, torn);
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.09)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      if (torn) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        let started = false;
        ctx.beginPath();
        for (let i = 0; i < contour.points.length; i++) {
          const p = contour.points[i];
          if (p.x < notchR || p.x > w - notchR) continue;
          if (!started) {
            ctx.moveTo(p.x, h + p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, h + p.y);
          }
        }
        if (started) {
          ctx.strokeStyle = 'rgba(255, 254, 250, 0.88)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        for (let i = 0; i < contour.fibers.length; i++) {
          const f = contour.fibers[i];
          if (f.side !== 'upper' || f.x < notchR || f.x > w - notchR) continue;
          const x0 = f.x;
          const y0 = h + f.y;
          const x1 = x0 + Math.cos(f.angle) * f.len;
          const y1 = y0 + Math.sin(f.angle) * f.len;
          ctx.strokeStyle = `rgba(255, 253, 248, ${f.alpha.toFixed(2)})`;
          ctx.lineWidth = f.width;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        ctx.restore();
      }
      return c;
    };

    return {
      intact: build(false),
      torn: build(true),
      padBottom,
      stampY: Math.round(headerH + (h - headerH) * 0.48),
      notchR
    };
  }

  function drawBotanicalWatermark(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.26);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(27, 67, 50, 0.065)';
    ctx.strokeStyle = 'rgba(27, 67, 50, 0.075)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, 30);
    ctx.quadraticCurveTo(-6, 4, 40, -22);
    ctx.stroke();

    const leaf = (x, y, ang, len, wid) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(len * 0.3, -wid, len * 0.78, -wid * 0.75, len, 0);
      ctx.bezierCurveTo(len * 0.78, wid * 0.75, len * 0.3, wid, 0, 0);
      ctx.fill();
      ctx.restore();
    };
    leaf(-20, 15, -1.05, 30, 9);
    leaf(-10, 8, 0.36, 28, 8.5);
    leaf(6, -2, -0.92, 34, 10);
    leaf(14, -7, 0.32, 26, 8);
    leaf(28, -15, -0.56, 24, 7.5);
    ctx.restore();
  }

  function renderLowerStubTextures(w, h, dpr, contour, paperPattern, coupon) {
    const topPad = 14;
    const totalH = h + topPad;
    const r = 10;
    const notchR = NOTCH_R;
    const condLines = buildConditionLines(coupon);

    const traceStub = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(notchR, topPad);
      for (let i = 0; i < contour.points.length; i++) {
        const pt = contour.points[i];
        if (pt.x < notchR || pt.x > w - notchR) continue;
        ctx.lineTo(pt.x, topPad + pt.y);
      }
      ctx.lineTo(w - notchR, topPad);
      ctx.arc(w, topPad, notchR, Math.PI, Math.PI / 2, true);
      ctx.lineTo(w, totalH - r);
      ctx.quadraticCurveTo(w, totalH, w - r, totalH);
      ctx.lineTo(r, totalH);
      ctx.quadraticCurveTo(0, totalH, 0, totalH - r);
      ctx.lineTo(0, topPad + notchR);
      ctx.arc(0, topPad, notchR, Math.PI / 2, 0, true);
      ctx.closePath();
    };

    const front = document.createElement('canvas');
    front.width = Math.ceil(w * dpr);
    front.height = Math.ceil(totalH * dpr);
    const fctx = front.getContext('2d');
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    fctx.save();
    traceStub(fctx);
    fctx.clip();
    fctx.fillStyle = paperPattern || '#fbfaf6';
    fctx.fillRect(0, 0, w, totalH);

    // Full-width subtle backing panel with right-aligned botanical leaf watermark (no barcode)
    const boxX = 14;
    const boxY = topPad + 16;
    const boxW = w - 28;
    const boxH = Math.max(48, h - 30);
    fctx.fillStyle = 'rgba(229, 226, 217, 0.42)';
    fctx.fillRect(boxX, boxY, boxW, boxH);
    drawBotanicalWatermark(fctx, w - 58, topPad + h * 0.56, 0.92);

    fctx.fillStyle = 'rgba(54, 64, 59, 0.90)';
    fctx.font = `700 10px ${JP_FONT}`;
    fctx.textAlign = 'left';
    fctx.textBaseline = 'top';
    let sy = boxY + 14;
    fctx.fillText(fitSingleLineText(fctx, '● お会計時にスタッフへ本画面をご提示ください', boxW - 24), boxX + 12, sy);
    sy += 20;

    fctx.fillStyle = 'rgba(65, 77, 71, 0.88)';
    fctx.font = `500 9.5px ${JP_FONT}`;
    condLines.slice(0, 2).forEach((line) => {
      if (sy > topPad + h - 24) return;
      fctx.fillText(fitSingleLineText(fctx, '・' + line, boxW - 24), boxX + 12, sy);
      sy += 15;
    });
    fctx.restore();

    fctx.save();
    traceStub(fctx);
    fctx.strokeStyle = 'rgba(28, 25, 23, 0.08)';
    fctx.lineWidth = 1;
    fctx.stroke();
    fctx.restore();

    const back = document.createElement('canvas');
    back.width = Math.ceil(w * dpr);
    back.height = Math.ceil(totalH * dpr);
    const bctx = back.getContext('2d');
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.save();
    traceStub(bctx);
    bctx.clip();
    bctx.fillStyle = '#dbd7ce';
    bctx.fillRect(0, 0, w, totalH);
    bctx.restore();

    return { front, back, topPad, totalH };
  }

  /* -----------------------------------------------------------------------
   * 4. Procedural Web Audio Foley
   * ----------------------------------------------------------------------- */
  function createTicketFoley(initialMuted) {
    let ctx = null;
    let masterGain = null;
    let noiseBuf = null;
    let fiberBuf = null;
    let drag = null;
    let muted = Boolean(initialMuted);
    let completed = false;

    function ensure() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.82;
      masterGain.connect(ctx.destination);

      const sr = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, sr * 2, sr);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

      fiberBuf = ctx.createBuffer(1, sr, sr);
      const fd = fiberBuf.getChannelData(0);
      let i = 0;
      while (i < fd.length) {
        i += Math.floor((0.008 + Math.random() * 0.028) * sr);
        const len = Math.floor((0.002 + Math.random() * 0.005) * sr);
        const amp = 0.45 + Math.random() * 0.55;
        for (let j = 0; j < len && i + j < fd.length; j++) {
          fd[i + j] = (Math.random() * 2 - 1) * Math.exp(-j / (len * 0.3)) * amp;
        }
        i += len;
      }
      return ctx;
    }

    function unlock() {
      try {
        const c = ensure();
        if (!c) return false;
        if (c.state === 'suspended') c.resume().catch(() => {});
        return true;
      } catch { return false; }
    }

    function stopDrag(fade = 0.04) {
      if (!drag || !ctx) { drag = null; return; }
      const { nSrc, fSrc, out } = drag;
      const now = ctx.currentTime;
      try {
        out.gain.cancelScheduledValues(now);
        out.gain.setTargetAtTime(0, now, fade / 3);
        nSrc.stop(now + fade + 0.02);
        fSrc.stop(now + fade + 0.02);
      } catch {}
      drag = null;
    }

    function startTear() {
      try {
        if (!unlock() || !ctx || muted) return;
        stopDrag(0.02);
        completed = false;
        const now = ctx.currentTime;

        const nSrc = ctx.createBufferSource();
        nSrc.buffer = noiseBuf;
        nSrc.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1300, now);
        bp.Q.setValueAtTime(2.4, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);

        const fSrc = ctx.createBufferSource();
        fSrc.buffer = fiberBuf;
        fSrc.loop = true;
        fSrc.playbackRate.setValueAtTime(0.65, now);
        const fbp = ctx.createBiquadFilter();
        fbp.type = 'bandpass';
        fbp.frequency.setValueAtTime(2600, now);
        fbp.Q.setValueAtTime(1.5, now);
        const fg = ctx.createGain();
        fg.gain.setValueAtTime(0.0001, now);

        const out = ctx.createGain();
        out.gain.setValueAtTime(1, now);

        nSrc.connect(bp).connect(ng).connect(out);
        fSrc.connect(fbp).connect(fg).connect(out);
        out.connect(masterGain);

        nSrc.start(now, Math.random());
        fSrc.start(now, Math.random() * 0.5);
        drag = { nSrc, fSrc, bp, fbp, ng, fg, out };
      } catch {}
    }

    function updateTear(velNorm, progress) {
      try {
        if (!ctx || muted || !drag) return;
        const v = clamp(velNorm, 0, 1.5);
        const vn = clamp01(v);
        const now = ctx.currentTime;
        const tension = 1 + clamp01(progress) * 0.22;
        drag.bp.frequency.setTargetAtTime((1100 + vn * 2900) * tension, now, 0.02);
        drag.ng.gain.setTargetAtTime(v < 0.01 ? 0 : 0.04 + Math.pow(vn, 0.85) * 0.44, now, 0.018);
        drag.fSrc.playbackRate.setTargetAtTime(0.45 + v * 2.8, now, 0.025);
        drag.fg.gain.setTargetAtTime(v < 0.01 ? 0 : 0.28 * (0.45 + vn * 0.55), now, 0.02);
      } catch {}
    }

    function playSnapRip() {
      try {
        if (completed) return;
        completed = true;
        stopDrag(0.015);
        if (!unlock() || !ctx || muted) return;
        const now = ctx.currentTime;
        const snap = ctx.createBufferSource();
        snap.buffer = noiseBuf;
        const sbp = ctx.createBiquadFilter();
        sbp.type = 'bandpass';
        sbp.frequency.setValueAtTime(1450, now);
        sbp.frequency.exponentialRampToValueAtTime(4700, now + 0.09);
        sbp.Q.setValueAtTime(1.8, now);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.0001, now);
        sg.gain.linearRampToValueAtTime(0.52, now + 0.004);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        snap.connect(sbp).connect(sg).connect(masterGain);
        snap.start(now, Math.random(), 0.14);
      } catch {}
    }

    function playStampImpact() {
      try {
        if (!unlock() || !ctx || muted) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.085);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.0001, t);
        og.gain.linearRampToValueAtTime(0.38, t + 0.004);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(og).connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.16);

        const pad = ctx.createBufferSource();
        pad.buffer = noiseBuf;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(900, t);
        lp.frequency.exponentialRampToValueAtTime(280, t + 0.055);
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.0001, t);
        pg.gain.linearRampToValueAtTime(0.22, t + 0.003);
        pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
        pad.connect(lp).connect(pg).connect(masterGain);
        pad.start(t, Math.random(), 0.08);
      } catch {}
    }

    function destroy() {
      stopDrag(0.01);
      if (ctx) {
        try { ctx.close().catch(() => {}); } catch {}
        ctx = null;
      }
    }

    return {
      unlock,
      startTear,
      updateTear,
      stopTear: () => stopDrag(0.045),
      playSnapRip,
      playStampImpact,
      reset() { completed = false; stopDrag(0.02); },
      setMuted(v) {
        muted = Boolean(v);
        if (ctx && masterGain) {
          masterGain.gain.setTargetAtTime(muted ? 0 : 0.82, ctx.currentTime, 0.015);
        }
        if (muted) stopDrag(0.02);
      },
      get isMuted() { return muted; },
      destroy
    };
  }

  /* -----------------------------------------------------------------------
   * 5. 3D Paper-Curl Mesh Deformation & Affine Quad Renderer
   * ----------------------------------------------------------------------- */
  const MESH_COLS = 22;
  const MESH_ROWS = 7;
  const FOCAL = 760;
  const VERT_COUNT = (MESH_COLS + 1) * (MESH_ROWS + 1);
  const QUAD_COUNT = MESH_COLS * MESH_ROWS;
  const L_LEN = Math.hypot(-0.35, -0.55, 0.76);
  const LIGHT = { x: -0.35 / L_LEN, y: -0.55 / L_LEN, z: 0.76 / L_LEN };

  function drawTexturedTriangle(
    ctx, texCanvas, texDpr, dpr,
    u0, v0, u1, v1, u2, v2,
    x0, y0, x1, y1, x2, y2
  ) {
    const du1 = u1 - u0, dv1 = v1 - v0;
    const du2 = u2 - u0, dv2 = v2 - v0;
    const det = du1 * dv2 - du2 * dv1;
    if (Math.abs(det) < 1e-6) return;

    const pad = 0.75 / dpr;
    const cx = (x0 + x1 + x2) * 0.33333334;
    const cy = (y0 + y1 + y2) * 0.33333334;

    let dx = x0 - cx, dy = y0 - cy, inv = pad / (Math.hypot(dx, dy) || 1);
    const px0 = x0 + dx * inv, py0 = y0 + dy * inv;
    dx = x1 - cx; dy = y1 - cy; inv = pad / (Math.hypot(dx, dy) || 1);
    const px1 = x1 + dx * inv, py1 = y1 + dy * inv;
    dx = x2 - cx; dy = y2 - cy; inv = pad / (Math.hypot(dx, dy) || 1);
    const px2 = x2 + dx * inv, py2 = y2 + dy * inv;

    const x10 = x1 - x0, y10 = y1 - y0;
    const x20 = x2 - x0, y20 = y2 - y0;
    const invDet = 1 / det;

    const a = (x10 * dv2 - x20 * dv1) * invDet;
    const b = (y10 * dv2 - y20 * dv1) * invDet;
    const c = (x20 * du1 - x10 * du2) * invDet;
    const d = (y20 * du1 - y10 * du2) * invDet;
    const e = x0 - a * u0 - c * v0;
    const f = y0 - b * u0 - d * v0;

    const minU = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 1);
    const minV = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 1);
    const maxU = Math.ceil(Math.max(u0, u1, u2)) + 1;
    const maxV = Math.ceil(Math.max(v0, v1, v2)) + 1;
    const maxTexW = texCanvas.width / texDpr;
    const maxTexH = texCanvas.height / texDpr;
    const sw = Math.min(maxTexW - minU, maxU - minU);
    const sh = Math.min(maxTexH - minV, maxV - minV);
    if (sw <= 0 || sh <= 0) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(px1, py1);
    ctx.lineTo(px2, py2);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(
      texCanvas,
      minU * texDpr, minV * texDpr, sw * texDpr, sh * texDpr,
      minU, minV, sw, sh
    );
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
   * 6. Public Mount API
   * ----------------------------------------------------------------------- */
  function mount(mountEl, options = {}) {
    if (!mountEl || typeof document === 'undefined') return null;

    const vx = new Float32Array(VERT_COUNT);
    const vy = new Float32Array(VERT_COUNT);
    const vz = new Float32Array(VERT_COUNT);
    const px = new Float32Array(VERT_COUNT);
    const py = new Float32Array(VERT_COUNT);
    const vu = new Float32Array(VERT_COUNT);
    const vv = new Float32Array(VERT_COUNT);
    const quadOrder = new Int32Array(QUAD_COUNT);
    const quadDepth = new Float32Array(QUAD_COUNT);

    mountEl.replaceChildren();
    const canvas = document.createElement('canvas');
    canvas.className = 'mt-tear-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'slider');
    canvas.setAttribute('aria-label', '電子チケットの点線を右へスワイプして利用済みにする（Enterキーでも実行可能）');
    canvas.setAttribute('aria-valuemin', '0');
    canvas.setAttribute('aria-valuemax', '100');
    canvas.setAttribute('aria-valuenow', '0');
    mountEl.appendChild(canvas);

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;

    const foley = createTicketFoley(options.muted !== undefined ? options.muted : globalMuted);
    const prefersReducedMotion = () =>
      typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let coupon = options.coupon || {};
    let usable = Boolean(options.usable);
    let statusKey = options.statusKey || (usable ? 'USABLE' : 'USED');
    let destroyed = false;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let layout = {
      canvasW: 360,
      canvasH: 430,
      ticketX: 22,
      ticketY: 18,
      ticketW: 316,
      upperH: 256,
      stubH: 124,
      tearY: 274
    };
    let contour = null;
    let paperPattern = null;
    let upperTex = null;
    let stubTex = null;
    let stampCanvas = null;

    const state = {
      phase: statusKey === 'USED' ? 'SETTLED' : 'IDLE',
      tearProgress: statusKey === 'USED' ? 1 : 0,
      fallProgress: statusKey === 'USED' ? 1 : 0,
      idleClock: 0,
      phaseClock: 0,
      stampFired: statusKey === 'USED',
      stampElapsed: statusKey === 'USED' ? 480 : 0,
      zipStartP: 0,
      zipDurMs: 120,
      springV: 0
    };

    function syncAria() {
      canvas.setAttribute('aria-valuenow', String(Math.round(state.tearProgress * 100)));
      const interactive = usable && state.phase !== 'PEEL_AND_STAMP' && state.phase !== 'SETTLED';
      canvas.classList.toggle('is-locked', !interactive);
      if (interactive) {
        canvas.removeAttribute('aria-disabled');
      } else {
        canvas.setAttribute('aria-disabled', 'true');
      }
    }

    function rebuildAssets() {
      if (destroyed) return;
      const rect = mountEl.getBoundingClientRect();
      const cssW = Math.max(240, Math.round(rect.width || 360));
      const cssH = Math.max(320, Math.round(rect.height || 430));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const backW = Math.round(cssW * dpr);
      const backH = Math.round(cssH * dpr);
      if (canvas.width !== backW || canvas.height !== backH) {
        canvas.width = backW;
        canvas.height = backH;
      }

      const padX = Math.round(cssW * 0.055);
      const ticketW = cssW - padX * 2;
      const availH = cssH - 28;
      const upperH = Math.round(Math.min(ticketW * 0.68, availH * 0.64));
      const stubH = Math.round(Math.min(ticketW * 0.36, availH * 0.36));
      const topSafe = Math.max(12, Math.round((cssH - (upperH + stubH)) / 2));

      layout = {
        canvasW: cssW,
        canvasH: cssH,
        ticketX: padX,
        ticketY: topSafe,
        ticketW,
        upperH,
        stubH,
        tearY: topSafe + upperH
      };

      const isInactive = !usable && statusKey !== 'USABLE' && statusKey !== 'USED';
      contour = buildTearContour(ticketW, hashSeed(coupon?.code || coupon?.id));
      paperPattern = createPaperGrainPattern(ctx, 9001);
      upperTex = renderUpperTicketTextures(ticketW, upperH, dpr, contour, paperPattern, coupon, isInactive);
      stubTex = renderLowerStubTextures(ticketW, stubH, dpr, contour, paperPattern, coupon);
      stampCanvas = createDistressedStampCanvas(Math.round(Math.min(ticketW * 0.50, (upperH * 0.62))), dpr);
      renderFrame();
    }

    function computeStubMesh() {
      const { ticketX, tearY, ticketW, stubH } = layout;
      const tearP = state.tearProgress;
      const fallP = state.fallProgress;
      const topPad = stubTex.topPad;
      const totalH = stubTex.totalH;
      const cx = ticketX + ticketW * 0.5;
      const cy = tearY + stubH * 0.45;

      const curlEase = easeOutQuint(rangeMap(fallP, 0, 0.62));
      const dropEase = easeInQuad(rangeMap(fallP, 0.05, 1.0));
      const driftX = easeInOutSine(rangeMap(fallP, 0.08, 1.0)) * (ticketW * 0.16);
      const dropY = dropEase * (layout.canvasH * 0.58);
      const globalTwistZ = -0.06 * tearP - 0.34 * curlEase;
      const cosZ = Math.cos(globalTwistZ);
      const sinZ = Math.sin(globalTwistZ);
      const activeRip = Math.min(1.08, tearP * 1.04 + fallP * 0.45);
      const radius = Math.max(46, ticketW * (0.34 - 0.14 * curlEase));

      let idx = 0;
      for (let r = 0; r <= MESH_ROWS; r++) {
        const tv = r / MESH_ROWS;
        const localY = tv * totalH - topPad;
        const texV = tv * totalH;
        for (let c = 0; c <= MESH_COLS; c++) {
          const tu = c / MESH_COLS;
          const localX = tu * ticketW;
          const diagBias = (1 - tv) * 0.18;
          const detach = Math.max(0, activeRip - tu + diagBias * tearP);
          const peelFactor = tearP <= 0.001 && fallP <= 0.001
            ? 0
            : Math.min(1.65, detach * (1.22 + 0.55 * curlEase));

          let x = ticketX + localX;
          let y = tearY + localY;
          let z = 0;
          if (peelFactor > 0.0001) {
            const arc = peelFactor * (ticketW * 0.44);
            const theta = Math.min(Math.PI * 1.12, arc / radius);
            const curlDropY = radius * (1 - Math.cos(theta)) * 0.62 + peelFactor * (14 + 34 * curlEase);
            const curlForwardZ = radius * Math.sin(theta) * 0.92;
            const curlPullX = (arc - radius * Math.sin(theta)) * 0.52;
            const arch = Math.sin(tv * Math.PI) * peelFactor * 8.5;
            x += curlPullX * (0.85 - 0.25 * tv);
            y += curlDropY + (1 - tv) * peelFactor * 12;
            z += curlForwardZ + arch;
          }
          if (fallP > 0.0001) {
            const rx = x - (ticketX + ticketW * 0.88);
            const ry = y - tearY;
            const nx = rx * cosZ - ry * sinZ;
            const ny = rx * sinZ + ry * cosZ;
            x = (ticketX + ticketW * 0.88) + nx + driftX;
            y = tearY + ny + dropY;
            z += curlEase * 24 * (1 - tu);
          }

          vx[idx] = x;
          vy[idx] = y;
          vz[idx] = z;
          const scale = FOCAL / Math.max(120, FOCAL - z);
          px[idx] = cx + (x - cx) * scale;
          py[idx] = cy + (y - cy) * scale;
          vu[idx] = localX;
          vv[idx] = texV;
          idx++;
        }
      }
    }

    function renderCurledStubAndShadow(stubAlpha) {
      if (stubAlpha <= 0.005) return;
      const cols1 = MESH_COLS + 1;
      let q = 0;
      for (let r = 0; r < MESH_ROWS; r++) {
        for (let c = 0; c < MESH_COLS; c++) {
          const i0 = r * cols1 + c;
          const i1 = i0 + 1;
          const i2 = i1 + cols1;
          const i3 = i0 + cols1;
          quadOrder[q] = q;
          quadDepth[q] = (vz[i0] + vz[i1] + vz[i2] + vz[i3]) * 0.25;
          q++;
        }
      }
      for (let i = 1; i < QUAD_COUNT; i++) {
        const keyIdx = quadOrder[i];
        const keyZ = quadDepth[keyIdx];
        let j = i - 1;
        while (j >= 0 && quadDepth[quadOrder[j]] > keyZ) {
          quadOrder[j + 1] = quadOrder[j];
          j--;
        }
        quadOrder[j + 1] = keyIdx;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = `rgba(42, 38, 34, ${(0.12 * stubAlpha).toFixed(3)})`;
      ctx.beginPath();
      for (let k = 0; k < QUAD_COUNT; k++) {
        const qi = quadOrder[k];
        const r = Math.floor(qi / MESH_COLS);
        const c = qi % MESH_COLS;
        const i0 = r * cols1 + c;
        const i1 = i0 + 1;
        const i2 = i1 + cols1;
        const i3 = i0 + cols1;
        if (quadDepth[qi] < 1.5) continue;
        const t0 = Math.max(0, vz[i0]) / LIGHT.z;
        const t1 = Math.max(0, vz[i1]) / LIGHT.z;
        const t2 = Math.max(0, vz[i2]) / LIGHT.z;
        const t3 = Math.max(0, vz[i3]) / LIGHT.z;
        ctx.moveTo(vx[i0] - t0 * LIGHT.x * 0.45, vy[i0] - t0 * LIGHT.y * 0.45 + 3);
        ctx.lineTo(vx[i1] - t1 * LIGHT.x * 0.45, vy[i1] - t1 * LIGHT.y * 0.45 + 3);
        ctx.lineTo(vx[i2] - t2 * LIGHT.x * 0.45, vy[i2] - t2 * LIGHT.y * 0.45 + 3);
        ctx.lineTo(vx[i3] - t3 * LIGHT.x * 0.45, vy[i3] - t3 * LIGHT.y * 0.45 + 3);
        ctx.closePath();
      }
      if ('filter' in ctx) ctx.filter = 'blur(8px)';
      ctx.fill();
      if ('filter' in ctx) ctx.filter = 'none';
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = stubAlpha;
      for (let k = 0; k < QUAD_COUNT; k++) {
        const qi = quadOrder[k];
        const r = Math.floor(qi / MESH_COLS);
        const c = qi % MESH_COLS;
        const i0 = r * cols1 + c;
        const i1 = i0 + 1;
        const i2 = i1 + cols1;
        const i3 = i0 + cols1;
        const cross2d = (px[i1] - px[i0]) * (py[i3] - py[i0]) - (py[i1] - py[i0]) * (px[i3] - px[i0]);
        const tex = cross2d < 0 ? stubTex.back : stubTex.front;

        drawTexturedTriangle(
          ctx, tex, dpr, dpr,
          vu[i0], vv[i0], vu[i1], vv[i1], vu[i2], vv[i2],
          px[i0], py[i0], px[i1], py[i1], px[i2], py[i2]
        );
        drawTexturedTriangle(
          ctx, tex, dpr, dpr,
          vu[i0], vv[i0], vu[i2], vv[i2], vu[i3], vv[i3],
          px[i0], py[i0], px[i2], py[i2], px[i3], py[i3]
        );
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath();
      ctx.moveTo(px[0], py[0]);
      for (let c = 1; c <= MESH_COLS; c++) ctx.lineTo(px[c], py[c]);
      for (let r = 1; r <= MESH_ROWS; r++) ctx.lineTo(px[r * cols1 + MESH_COLS], py[r * cols1 + MESH_COLS]);
      for (let c = MESH_COLS - 1; c >= 0; c--) ctx.lineTo(px[MESH_ROWS * cols1 + c], py[MESH_ROWS * cols1 + c]);
      for (let r = MESH_ROWS - 1; r >= 1; r--) ctx.lineTo(px[r * cols1], py[r * cols1]);
      ctx.closePath();
      const creaseGrad = ctx.createLinearGradient(px[0], py[0], px[MESH_ROWS * cols1 + MESH_COLS], py[MESH_ROWS * cols1 + MESH_COLS]);
      creaseGrad.addColorStop(0.0, 'rgba(64, 68, 74, 0.24)');
      creaseGrad.addColorStop(0.32, 'rgba(72, 76, 82, 0.14)');
      creaseGrad.addColorStop(0.58, 'rgba(255, 254, 250, 0.14)');
      creaseGrad.addColorStop(0.82, 'rgba(60, 62, 66, 0.08)');
      creaseGrad.addColorStop(1.0, 'rgba(60, 62, 66, 0.02)');
      ctx.fillStyle = creaseGrad;
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    function renderUpperDropShadow(tornProgress) {
      if (tornProgress <= 0.01) return;
      const maxX = layout.ticketW * clamp01(tornProgress);
      const pts = contour.points;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(42, 38, 34, 0.22)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 4;
      ctx.strokeStyle = 'rgba(42, 38, 34, 0.14)';
      ctx.lineWidth = 2.2;
      let started = false;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].x < NOTCH_R) continue;
        if (pts[i].x > maxX || pts[i].x > layout.ticketW - NOTCH_R) break;
        if (!started) {
          ctx.moveTo(layout.ticketX + pts[i].x, layout.tearY + pts[i].y + 1);
          started = true;
        } else {
          ctx.lineTo(layout.ticketX + pts[i].x, layout.tearY + pts[i].y + 1);
        }
      }
      if (started) ctx.stroke();
      ctx.restore();
    }

    function renderPerforationLineAndHint() {
      if (state.phase === 'PEEL_AND_STAMP' || state.phase === 'SETTLED') return;
      const y = layout.tearY;
      const leftEdge = layout.ticketX + NOTCH_R;
      const rightEdge = layout.ticketX + layout.ticketW - NOTCH_R;
      const startX = Math.max(leftEdge, layout.ticketX + layout.ticketW * state.tearProgress);
      const endX = rightEdge;
      const reduceMotion = prefersReducedMotion();

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const guideAlpha = state.phase === 'IDLE'
        ? 1
        : Math.max(0, 1 - state.tearProgress * 4.5);

      // 1. Subtle terracotta horizontal guide band right above the perforation line
      if (usable && guideAlpha > 0.02 && endX > startX) {
        const bandH = 28;
        const bandGrad = ctx.createLinearGradient(leftEdge, y, rightEdge, y);
        bandGrad.addColorStop(0.0, `rgba(130, 61, 44, ${(0.14 * guideAlpha).toFixed(3)})`);
        bandGrad.addColorStop(0.45, `rgba(130, 61, 44, ${(0.065 * guideAlpha).toFixed(3)})`);
        bandGrad.addColorStop(1.0, 'rgba(130, 61, 44, 0)');
        ctx.fillStyle = bandGrad;
        ctx.fillRect(leftEdge, y - bandH, rightEdge - leftEdge, bandH);
      }

      // High-contrast dashed perforation line strictly aligned between the semicircular notches
      if (endX > startX) {
        ctx.strokeStyle = usable ? '#8b9991' : '#c4cbc7';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3. Left-to-right shimmering highlight sweeping along the perforation line
        if (usable && state.phase === 'IDLE' && !reduceMotion) {
          const cycle = (state.idleClock % 1800) / 1150;
          if (cycle <= 1) {
            const span = rightEdge - leftEdge;
            const sx = leftEdge + easeInOutSine(cycle) * span;
            const grad = ctx.createLinearGradient(sx - 48, y, sx + 48, y);
            grad.addColorStop(0, 'rgba(130, 61, 44, 0)');
            grad.addColorStop(0.5, 'rgba(130, 61, 44, 0.72)');
            grad.addColorStop(1, 'rgba(130, 61, 44, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 3;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(startX, y);
            ctx.lineTo(endX, y);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      // 2. Small pulsing start dot at left edge (no knob / handle)
      if (usable && guideAlpha > 0.02) {
        const dotX = leftEdge + 5;
        const dotY = y;
        if (!reduceMotion) {
          const pulseT = (state.idleClock % 1400) / 1400;
          const ringR = 3.5 + easeOutCubic(pulseT) * 7.5;
          const ringAlpha = (1 - pulseT) * 0.42 * guideAlpha;
          ctx.beginPath();
          ctx.arc(dotX, dotY, ringR, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(130, 61, 44, ${ringAlpha.toFixed(3)})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(dotX, dotY, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(130, 61, 44, ${(0.92 * guideAlpha).toFixed(3)})`;
        ctx.fill();
      }

      // 4. Swipe instruction copy directly above the perforation line
      if (usable && guideAlpha > 0.02) {
        const hintAlpha = state.phase === 'IDLE'
          ? (reduceMotion
              ? 0.94
              : 0.70 + 0.28 * easeInOutSine(((state.idleClock % 1600) / 800) % 2 <= 1 ? (state.idleClock % 800) / 800 : 1 - (state.idleClock % 800) / 800))
          : guideAlpha;
        const nudge = state.phase === 'IDLE' && !reduceMotion
          ? Math.sin(state.idleClock * 0.004) * 2.5
          : 0;
        ctx.globalAlpha = hintAlpha;
        ctx.fillStyle = '#823d2c';
        ctx.font = `700 11px ${JP_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('ミシン目を右へスワイプ  ›››', layout.ticketX + layout.ticketW / 2 + nudge, y - 8);
      }
      ctx.restore();
    }

    function renderFrame() {
      if (destroyed || !upperTex || !stubTex || !stampCanvas) return;
      const { canvasW, canvasH, ticketX, ticketY, ticketW, upperH, tearY } = layout;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ebe8e0';
      ctx.fillRect(0, 0, canvasW, canvasH);

      const recoilY = state.stampFired && !prefersReducedMotion()
        ? 3.2 * dampedImpulse(clamp01(state.stampElapsed / 180))
        : 0;

      ctx.save();
      ctx.shadowColor = 'rgba(28, 25, 23, 0.10)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#fbfaf6';
      ctx.fillRect(ticketX + NOTCH_R, ticketY + 6 + recoilY, Math.max(0, ticketW - NOTCH_R * 2), Math.max(0, upperH - 18));
      ctx.restore();

      renderUpperDropShadow(state.tearProgress);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const splitX = ticketX + ticketW * state.tearProgress;
      if (state.tearProgress < 0.999) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(splitX, ticketY + recoilY - 2, ticketW - (splitX - ticketX) + 4, upperH + 20);
        ctx.clip();
        ctx.drawImage(
          upperTex.intact,
          0, 0, upperTex.intact.width, upperTex.intact.height,
          ticketX, ticketY + recoilY, ticketW, upperH + upperTex.padBottom
        );
        ctx.restore();
      }
      if (state.tearProgress > 0.001) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ticketX - 4, ticketY + recoilY - 2, (splitX - ticketX) + 6, upperH + 22);
        ctx.clip();
        ctx.drawImage(
          upperTex.torn,
          0, 0, upperTex.torn.width, upperTex.torn.height,
          ticketX, ticketY + recoilY, ticketW, upperH + upperTex.padBottom
        );
        ctx.restore();
      }
      ctx.restore();

      if (state.stampFired) {
        const pose = prefersReducedMotion()
          ? { scale: 1, opacity: 1, rotDeg: -10 }
          : sampleStampImpact(state.stampElapsed, 360, -10);
        const sz = stampCanvas.logicalSize;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(ticketX + ticketW * 0.5, ticketY + upperTex.stampY + recoilY);
        ctx.rotate((pose.rotDeg * Math.PI) / 180);
        ctx.scale(pose.scale, pose.scale);
        ctx.globalAlpha = pose.opacity * 0.91;
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(stampCanvas, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }

      const stubAlpha = state.phase === 'SETTLED'
        ? 0
        : state.phase === 'PEEL_AND_STAMP'
          ? 1 - easeOutCubic(rangeMap(state.fallProgress, 0.72, 1.0))
          : 1;

      if (stubAlpha > 0.005) {
        if (state.tearProgress <= 0.002 && state.fallProgress <= 0.002) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(
            stubTex.front,
            0, stubTex.topPad * dpr, stubTex.front.width, (stubTex.totalH - stubTex.topPad) * dpr,
            ticketX, tearY, ticketW, layout.stubH
          );
          ctx.restore();
        } else {
          computeStubMesh();
          renderCurledStubAndShadow(stubAlpha);
        }
      }

      renderPerforationLineAndHint();
      syncAria();
    }

    let rafId = 0;
    let lastTs = 0;

    function wake() {
      if (destroyed || rafId) return;
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    }

    function commitTear() {
      if (typeof options.onCommit === 'function') {
        const result = options.onCommit();
        if (result && result.ok === false) {
          foley.stopTear();
          state.phase = 'IDLE';
          state.tearProgress = 0;
          state.fallProgress = 0;
          state.springV = 0;
          if (result.coupon) coupon = result.coupon;
          if (result.statusKey) statusKey = result.statusKey;
          usable = false;
          rebuildAssets();
          return false;
        }
        if (result && result.coupon) {
          coupon = result.coupon;
        }
      }

      state.tearProgress = 1;
      if (prefersReducedMotion()) {
        state.fallProgress = 1;
        state.phase = 'SETTLED';
        state.phaseClock = 0;
        state.stampFired = true;
        state.stampElapsed = 480;
        foley.playStampImpact();
        renderFrame();
        if (typeof options.onSettled === 'function') options.onSettled(coupon);
        return true;
      }

      state.fallProgress = 0;
      state.phase = 'PEEL_AND_STAMP';
      state.phaseClock = 0;
      state.stampFired = false;
      state.stampElapsed = 0;
      foley.playSnapRip();
      wake();
      return true;
    }

    function loop(ts) {
      if (destroyed) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      const animDt = dt * ANIM_SPEED;
      const animDtMs = animDt * 1000;
      lastTs = ts;
      state.phaseClock += animDtMs;

      if (state.phase === 'IDLE') {
        state.idleClock += animDtMs;
      } else if (state.phase === 'ZIPPING') {
        const t = clamp01(state.phaseClock / state.zipDurMs);
        const prevP = state.tearProgress;
        state.tearProgress = state.zipStartP + (1 - state.zipStartP) * easeOutCubic(t);
        const speed = Math.abs(state.tearProgress - prevP) / dt;
        foley.updateTear(clamp(speed * 0.55, 0.25, 1.3), state.tearProgress);
        if (t >= 1) {
          commitTear();
        }
      } else if (state.phase === 'SPRING') {
        const k = 380;
        const c = 24;
        const acc = -k * state.tearProgress - c * state.springV;
        state.springV += acc * animDt;
        state.tearProgress = clamp01(state.tearProgress + state.springV * animDt);
        if (state.tearProgress < 0.002 && Math.abs(state.springV) < 0.015) {
          state.tearProgress = 0;
          state.springV = 0;
          state.phase = 'IDLE';
          state.phaseClock = 0;
        }
      } else if (state.phase === 'PEEL_AND_STAMP') {
        state.fallProgress = clamp01(state.phaseClock / 840);
        if (!state.stampFired && state.fallProgress >= 0.16) {
          state.stampFired = true;
          state.stampElapsed = (state.fallProgress - 0.16) * 840;
          foley.playStampImpact();
        } else if (state.stampFired) {
          state.stampElapsed += animDtMs;
        }
        if (state.fallProgress >= 1) {
          state.phase = 'SETTLED';
          state.phaseClock = 0;
          if (typeof options.onSettled === 'function') options.onSettled(coupon);
        }
      } else if (state.phase === 'SETTLED') {
        if (state.stampFired && state.stampElapsed < 480) {
          state.stampElapsed += animDtMs;
        }
      }

      renderFrame();

      const keepRunning =
        (usable && state.phase === 'IDLE' && !prefersReducedMotion()) ||
        (state.phase !== 'IDLE' && state.phase !== 'SETTLED') ||
        (state.phase === 'SETTLED' && state.stampFired && state.stampElapsed < 480);

      if (keepRunning) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    }

    let activePointerId = null;
    let dragOriginX = 0;
    let dragSpan = 1;
    let fromLeft = false;
    const samples = [];

    function recordSample(x, t) {
      samples.push({ x, t });
      while (samples.length > 2 && samples[0].t < t - 90) samples.shift();
    }

    function computeVelocity(now) {
      if (samples.length < 2) return 0;
      const last = samples[samples.length - 1];
      if (now - last.t > 65) return 0;
      const first = samples[0];
      const dt = last.t - first.t;
      if (dt <= 0) return 0;
      const winV = (last.x - first.x) / dt;
      const prev = samples[samples.length - 2];
      const instDt = last.t - prev.t;
      const instV = instDt > 0 ? (last.x - prev.x) / instDt : winV;
      return Math.max(winV, instV * 0.65 + winV * 0.35);
    }

    function canvasCoords(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!usable) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (state.phase === 'PEEL_AND_STAMP' || state.phase === 'SETTLED') return;
      if (activePointerId !== null) return;

      const pt = canvasCoords(e);
      if (Math.abs(pt.y - layout.tearY) > 56) return;

      foley.unlock();
      foley.startTear();
      state.phase = 'DRAGGING';
      state.phaseClock = 0;
      activePointerId = e.pointerId;

      const relX = (pt.x - layout.ticketX) / Math.max(1, layout.ticketW);
      fromLeft = relX <= 0.38;
      dragOriginX = pt.x;
      dragSpan = Math.max(1, (layout.ticketX + layout.ticketW) - pt.x);
      samples.length = 0;
      recordSample(pt.x, e.timeStamp || performance.now());
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
      state.tearProgress = fromLeft ? clamp(relX, 0.03, 0.35) : 0.03;
      wake();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (state.phase !== 'DRAGGING' || e.pointerId !== activePointerId) return;
      const pt = canvasCoords(e);
      const now = e.timeStamp || performance.now();
      recordSample(pt.x, now);
      const vel = computeVelocity(now);
      const p = fromLeft
        ? clamp01((pt.x - layout.ticketX) / Math.max(1, layout.ticketW))
        : clamp01((pt.x - dragOriginX) / Math.max(1, dragSpan * 0.85));
      state.tearProgress = p;
      foley.updateTear(Math.abs(vel) * 0.9, p);
      if (p >= 0.90 || (p >= 0.30 && vel >= 0.78)) {
        activePointerId = null;
        try { canvas.releasePointerCapture(e.pointerId); } catch {}
        state.phase = 'ZIPPING';
        state.phaseClock = 0;
        state.zipStartP = p;
        state.zipDurMs = 95;
      }
      wake();
    });

    function endDrag(e) {
      if (state.phase !== 'DRAGGING' || e.pointerId !== activePointerId) return;
      const pt = canvasCoords(e);
      const now = e.timeStamp || performance.now();
      recordSample(pt.x, now);
      const vel = computeVelocity(now);
      activePointerId = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch {}

      if (state.tearProgress >= 0.56 || (state.tearProgress >= 0.18 && vel >= 0.52)) {
        state.phase = 'ZIPPING';
        state.phaseClock = 0;
        state.zipStartP = state.tearProgress;
        state.zipDurMs = 115;
      } else {
        foley.stopTear();
        state.phase = 'SPRING';
        state.phaseClock = 0;
        state.springV = Math.max(0, (vel * 1000) / Math.max(1, layout.ticketW));
      }
      wake();
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    function triggerTear() {
      if (!usable || state.phase === 'PEEL_AND_STAMP' || state.phase === 'SETTLED') return false;
      foley.unlock();
      if (prefersReducedMotion()) {
        return commitTear();
      }
      foley.startTear();
      state.phase = 'ZIPPING';
      state.phaseClock = 0;
      state.zipStartP = state.tearProgress;
      state.zipDurMs = 360;
      wake();
      return true;
    }

    canvas.addEventListener('keydown', (e) => {
      if (!usable || state.phase === 'PEEL_AND_STAMP' || state.phase === 'SETTLED') return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        triggerTear();
      }
    });

    function reset(nextCoupon, nextUsable, nextStatusKey) {
      if (nextCoupon) coupon = nextCoupon;
      if (typeof nextUsable === 'boolean') usable = nextUsable;
      if (nextStatusKey) statusKey = nextStatusKey;
      activePointerId = null;
      foley.reset();
      state.phase = statusKey === 'USED' ? 'SETTLED' : 'IDLE';
      state.tearProgress = statusKey === 'USED' ? 1 : 0;
      state.fallProgress = statusKey === 'USED' ? 1 : 0;
      state.idleClock = 0;
      state.phaseClock = 0;
      state.stampFired = statusKey === 'USED';
      state.stampElapsed = statusKey === 'USED' ? 480 : 0;
      state.springV = 0;
      rebuildAssets();
      if (usable && !prefersReducedMotion()) wake();
    }

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!destroyed) requestAnimationFrame(rebuildAssets);
      });
      ro.observe(mountEl);
    }

    rebuildAssets();
    if (usable && !prefersReducedMotion()) wake();

    return {
      triggerTear,
      reset,
      setMuted(v) {
        globalMuted = Boolean(v);
        foley.setMuted(globalMuted);
      },
      isMuted() {
        return foley.isMuted;
      },
      destroy() {
        destroyed = true;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        foley.destroy();
      }
    };
  }

  return {
    mount,
    isMuted: () => globalMuted,
    setGlobalMuted: (v) => { globalMuted = Boolean(v); }
  };
})();
