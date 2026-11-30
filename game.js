/* =========================================================
   IV · The Invisible String
   Little Bae walks through the stars in order, unspooling his
   red thread, until it finds the loose end of Chloe's.
   ========================================================= */
(() => {
  /* ✎ Edit the sentence here — one entry per star, in order. */
  const PHRASE = [
    "All this time,",
    "a thread",
    "no one could see",
    "was quietly",
    "leading me",
    "home to you."
  ];

  const INK = "#2b221d", RED = "#9b1219", GOLD = "#b08a4a", PAPER = "#f6efe2";
  const STAR = "#8c7468", HAIR_BAE = "#2a201b", HAIR_CHLOE = "#d2b07a";
  const COAT_BAE = "#3a2e28", DRESS_CHLOE = "#efe3cc";

  // normalized positions (0–1) for a wide and a tall (mobile) stage
  const LAYOUTS = {
    wide: {
      bae: [0.08, 0.88], chloe: [0.915, 0.88],
      stars: [[0.17, 0.56], [0.27, 0.3], [0.39, 0.5], [0.5, 0.24], [0.61, 0.46], [0.79, 0.32]],
      chloeThread: [[0.85, 0.76], [0.83, 0.66], [0.865, 0.6], [0.89, 0.655], [0.845, 0.68], [0.795, 0.6]]
    },
    tall: {
      bae: [0.14, 0.94], chloe: [0.85, 0.94],
      stars: [[0.2, 0.74], [0.66, 0.63], [0.24, 0.48], [0.7, 0.37], [0.26, 0.22], [0.72, 0.12]],
      chloeThread: [[0.76, 0.86], [0.73, 0.79], [0.785, 0.745], [0.82, 0.79], [0.76, 0.81], [0.62, 0.8]]
    }
  };

  const stage = document.getElementById("stage");
  const canvas = document.getElementById("string-canvas");
  const ctx = canvas.getContext("2d");
  const hint = document.getElementById("stageHint");
  const finale = document.getElementById("finale");
  const phraseEl = document.getElementById("phrase");
  document.getElementById("retie").addEventListener("click", reset);

  let W = 0, H = 0, DPR = 1, L = LAYOUTS.wide, layoutName = "wide", S = 100;
  let st, pointerDown = false, keys = {}, time = 0, last = performance.now(), visible = true;
  const leaves = [];

  /* ---------------- helpers ---------------- */
  const px = (n) => ({ x: n[0] * W, y: n[1] * H });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const handOf = (x, y, f) => ({ x: x + f * S * 0.15, y: y - S * 0.46 });

  function buildPhrase() {
    phraseEl.innerHTML = PHRASE.map((w, i) => `<span class="w" data-i="${i}">${w}</span>`).join(" ");
    phraseEl.classList.remove("complete");
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const name = W / H < 1 ? "tall" : "wide";
    S = Math.max(52, Math.min(H * 0.2, W * (name === "tall" ? 0.2 : 0.11)));
    if (name !== layoutName || !st) { layoutName = name; L = LAYOUTS[name]; reset(); }
    if (!leaves.length) for (let i = 0; i < 7; i++) leaves.push(newLeaf(true));
  }

  function reset() {
    const b = L.bae;
    st = {
      bae: { x: b[0], y: b[1], f: 1, ph: 0, walking: false },
      target: null, trail: [], idx: 0, mode: "play",
      flashes: [], tieT: 0, knot: null, doneT: 0, started: false
    };
    const h = handOf(b[0] * W, b[1] * H, 1);
    st.spool = { x: h.x / W, y: h.y / H };
    st.trail.push({ x: h.x / W, y: h.y / H });
    buildPhrase();
    finale.classList.remove("show");
    hint.classList.remove("hide");
    hint.textContent = "hold & drag — or tap — to guide him";
  }

  /* ---------------- input ---------------- */
  function setTarget(e) {
    if (st.mode !== "play" && st.mode !== "seek") return;
    const r = canvas.getBoundingClientRect();
    st.target = { x: (e.clientX - r.left) / W, y: (e.clientY - r.top) / H + S * 0.5 / H }; // aim his body at the finger
    if (!st.started) { st.started = true; hint.classList.add("hide"); }
  }
  canvas.addEventListener("pointerdown", (e) => { pointerDown = true; canvas.setPointerCapture(e.pointerId); setTarget(e); });
  canvas.addEventListener("pointermove", (e) => { if (pointerDown) setTarget(e); });
  addEventListener("pointerup", () => (pointerDown = false));
  stage.addEventListener("keydown", (e) => {
    if (e.key.startsWith("Arrow")) { keys[e.key] = true; e.preventDefault(); if (!st.started) { st.started = true; hint.classList.add("hide"); } }
  });
  stage.addEventListener("keyup", (e) => (keys[e.key] = false));

  /* ---------------- update ---------------- */
  function update(dt) {
    const b = st.bae;
    const bp = { x: b.x * W, y: b.y * H };

    // keyboard
    if (st.mode === "play" || st.mode === "seek") {
      const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
      const ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
      if (kx || ky) st.target = { x: b.x + kx * 0.06, y: b.y + ky * 0.06 };
    }

    // walking
    b.walking = false;
    if (st.target) {
      const tx = Math.min(0.96, Math.max(0.04, st.target.x)) * W;
      const ty = Math.min(0.975, Math.max(0.16, st.target.y)) * H;
      const dx = tx - bp.x, dy = ty - bp.y, d = Math.hypot(dx, dy);
      const speed = (st.mode === "walk" ? 1.5 : 2.6) * (S / 90) * dt;
      if (d > 1.2) {
        const step = Math.min(d, speed);
        bp.x += (dx / d) * step; bp.y += (dy / d) * step;
        if (Math.abs(dx) > 0.6) b.f = dx > 0 ? 1 : -1;
        b.walking = true; b.ph += 0.2 * dt;
        b.x = bp.x / W; b.y = bp.y / H;
      } else if (st.mode === "walk") {
        st.mode = "done"; st.doneT = 0; b.f = 1;
        finale.classList.add("show");
        phraseEl.classList.add("complete");
      }
    }

    const hand = handOf(bp.x, bp.y, b.f);

    // lay down thread while free
    if (st.mode === "play" || st.mode === "seek") {
      const lt = st.trail[st.trail.length - 1];
      if (Math.hypot(lt.x * W - hand.x, lt.y * H - hand.y) > 3.5) st.trail.push({ x: hand.x / W, y: hand.y / H });
    }

    // stars, in order
    if (st.mode === "play") {
      const s = px(L.stars[st.idx]);
      const body = { x: bp.x, y: bp.y - S * 0.5 };
      if (Math.min(dist(s, body), dist(s, hand)) < S * 0.3) {
        st.flashes.push({ x: s.x, y: s.y, t: 0 });
        const w = phraseEl.querySelector(`.w[data-i="${st.idx}"]`);
        if (w) w.classList.add("on");
        st.idx++;
        if (st.idx >= PHRASE.length) {
          st.mode = "seek";
          hint.textContent = "now — find the end of her thread";
          hint.classList.remove("hide");
          setTimeout(() => hint.classList.add("hide"), 3500);
        }
      }
    }

    // the loose end of Chloe's thread
    if (st.mode === "seek") {
      const end = px(L.chloeThread[L.chloeThread.length - 1]);
      if (dist(end, hand) < S * 0.24) {
        st.mode = "tie"; st.tieT = 0; st.target = null;
        st.knot = { x: end.x / W, y: end.y / H };
        st.trail.push({ ...st.knot });
        st.flashes.push({ x: end.x, y: end.y, t: 0, red: true });
      }
    }
    if (st.mode === "tie") {
      st.tieT += dt / 60;
      if (st.tieT > 1.1) {
        st.mode = "walk";
        const c = L.chloe;
        st.target = { x: c[0] - (S * 0.42) / W, y: c[1] };
      }
    }
    if (st.mode === "done") st.doneT += dt / 60;

    st.flashes.forEach((f) => (f.t += dt / 60));
    st.flashes = st.flashes.filter((f) => f.t < 1.6);

    leaves.forEach((l) => {
      l.y += l.vy * dt; l.x += Math.sin(time * l.sw + l.ph) * 0.0006 * dt; l.r += l.vr * dt;
      if (l.y > 1.05) Object.assign(l, newLeaf(false));
    });
  }

  /* ---------------- drawing ---------------- */
  function spline(pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      ctx.bezierCurveTo(
        p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6,
        p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6,
        p2.x, p2.y);
    }
  }
  function threadStroke(w = 1) {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = RED; ctx.lineWidth = Math.max(1.4, S * 0.02) * w; ctx.stroke();
    ctx.strokeStyle = "rgba(225,110,105,.35)"; ctx.lineWidth = Math.max(0.5, S * 0.006) * w; ctx.stroke();
  }
  function starShape(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }

  function drawLeaves() {
    leaves.forEach((l) => {
      ctx.save();
      ctx.translate(l.x * W, l.y * H); ctx.rotate(l.r);
      ctx.globalAlpha = l.a; ctx.fillStyle = l.c;
      const s = l.s * S * 0.07;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.7, -s * 0.6, s * 0.75, s * 0.3, 0, s);
      ctx.bezierCurveTo(-s * 0.75, s * 0.3, -s * 0.7, -s * 0.6, 0, -s);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawStars() {
    const r = Math.max(7, S * 0.085);
    const fs = Math.max(13, Math.min(22, S * 0.17));

    // constellation lines between reached stars
    const reached = Math.min(st.idx, L.stars.length);
    if (reached > 1) {
      ctx.save();
      ctx.strokeStyle = st.mode === "done" ? "rgba(176,138,74,.7)" : "rgba(43,34,29,.4)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i < reached; i++) { const p = px(L.stars[i]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
      ctx.stroke();
      ctx.restore();
    }

    L.stars.forEach((n, i) => {
      const p = px(n), got = i < st.idx, isNext = i === st.idx && st.mode === "play";
      ctx.save();
      if (isNext) {
        const pr = r * (2 + 0.35 * Math.sin(time * 3));
        ctx.strokeStyle = "rgba(176,138,74,.55)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "rgba(176,138,74,.2)";
        ctx.beginPath(); ctx.arc(p.x, p.y, pr * 1.45, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowColor = got ? "rgba(176,138,74,.8)" : "rgba(80,55,45,.4)";
      ctx.shadowBlur = got ? 14 : 5; ctx.shadowOffsetY = got ? 0 : 1.5;
      ctx.fillStyle = got ? GOLD : STAR;
      const tw = 1 + 0.06 * Math.sin(time * 2 + i);
      starShape(p.x, p.y, r * tw * (got ? 1.12 : 1));
      ctx.fill();
      ctx.restore();

      // the word, written beside its star
      const rightSide = n[0] < (layoutName === "tall" ? 0.5 : 0.7);
      ctx.save();
      ctx.font = `italic ${got ? 500 : 400} ${fs}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = rightSide ? "left" : "right";
      ctx.fillStyle = got ? "rgba(43,34,29,.92)" : isNext ? "rgba(43,34,29,.62)" : "rgba(43,34,29,.32)";
      ctx.fillText(PHRASE[i] || "", p.x + (rightSide ? r * 1.7 : -r * 1.7), p.y + fs * 0.35);
      ctx.restore();
    });
  }

  function drawChloeThread() {
    const c = px(L.chloe);
    const hand = handOf(c.x, c.y, -1);
    const pts = [hand, ...L.chloeThread.map(px)];
    spline(pts);
    threadStroke();
    const end = pts[pts.length - 1];
    if (st.mode === "seek") {
      const pr = S * (0.12 + 0.03 * Math.sin(time * 3.2));
      ctx.save();
      ctx.fillStyle = "rgba(155,18,25,.08)"; ctx.strokeStyle = "rgba(155,18,25,.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(end.x, end.y, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (!st.knot) { // frayed loose end
      ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 0.7; ctx.lineCap = "round";
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - S * 0.035 + k * 1.5, end.y - S * 0.02 + k * S * 0.02); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawSpool() {
    const s = { x: st.spool.x * W, y: st.spool.y * H + S * 0.04 };
    const w = S * 0.09, h = S * 0.11;
    ctx.save();
    ctx.translate(s.x - S * 0.05, s.y);
    ctx.rotate(-0.25);
    ctx.fillStyle = "#b08a5a"; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.fillRect(-w / 2 - 2, -h / 2, w + 4, h * 0.14); ctx.strokeRect(-w / 2 - 2, -h / 2, w + 4, h * 0.14);
    ctx.fillRect(-w / 2 - 2, h / 2 - h * 0.14, w + 4, h * 0.14); ctx.strokeRect(-w / 2 - 2, h / 2 - h * 0.14, w + 4, h * 0.14);
    ctx.fillStyle = RED; ctx.fillRect(-w / 2, -h / 2 + h * 0.14, w, h * 0.72);
    ctx.strokeStyle = "rgba(255,180,170,.4)"; ctx.lineWidth = 0.6;
    for (let i = 1; i < 6; i++) { const yy = -h / 2 + h * 0.14 + (h * 0.72 * i) / 6; ctx.beginPath(); ctx.moveTo(-w / 2, yy); ctx.lineTo(w / 2, yy + 1); ctx.stroke(); }
    ctx.restore();
  }

  function drawTrail() {
    const pts = st.trail.map((p) => ({ x: p.x * W, y: p.y * H }));
    const b = st.bae, hand = handOf(b.x * W, b.y * H, b.f);
    if (!st.knot) {
      pts.push(hand);
      if (pts.length > 1) { spline(pts); threadStroke(); }
    } else {
      if (pts.length > 1) { spline(pts); threadStroke(); }
      // the short length between the knot and his hand, softly sagging
      const k = { x: st.knot.x * W, y: st.knot.y * H };
      const mx = (k.x + hand.x) / 2, my = (k.y + hand.y) / 2 + Math.min(S * 0.25, dist(k, hand) * 0.25);
      ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.quadraticCurveTo(mx, my, hand.x, hand.y);
      threadStroke();
      drawBow(k.x, k.y, Math.min(1, st.tieT / 0.8));
    }
  }

  function drawBow(x, y, p) {
    const s = S * 0.07 * p;
    if (s <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = RED; ctx.fillStyle = "rgba(155,18,25,.15)"; ctx.lineWidth = Math.max(1.2, S * 0.016);
    ctx.lineCap = "round";
    [-1, 1].forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(d * s * 1.3, -s * 1.1, d * s * 1.7, s * 0.2, 0, 0);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(d * s * 0.4, s * 0.9, d * s * 0.9, s * 1.5);
      ctx.stroke();
    });
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* line-drawn little people, in the spirit of the moodboard */
  function person(x, y, o) {
    const f = o.f, sw = o.walking ? Math.sin(o.ph) * S * 0.06 : 0;
    const lw = Math.max(1.2, S * 0.018);
    ctx.save();
    ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineCap = "round"; ctx.lineJoin = "round";

    // soft shadow
    ctx.fillStyle = "rgba(70,45,30,.12)";
    ctx.beginPath(); ctx.ellipse(x, y + 1, S * 0.15, S * 0.028, 0, 0, Math.PI * 2); ctx.fill();

    const hemY = y - S * (o.chloe ? 0.3 : 0.36);
    const bob = o.walking ? Math.abs(Math.sin(o.ph)) * S * 0.012 : 0;

    // legs + little feet
    ctx.beginPath();
    ctx.moveTo(x - S * 0.035, hemY - bob); ctx.lineTo(x - S * 0.035 + sw, y);
    ctx.lineTo(x - S * 0.035 + sw + f * S * 0.03, y);
    ctx.moveTo(x + S * 0.035, hemY - bob); ctx.lineTo(x + S * 0.035 - sw, y);
    ctx.lineTo(x + S * 0.035 - sw + f * S * 0.03, y);
    ctx.stroke();

    const neckY = y - S * 0.74 - bob;
    // long hair behind (Chloe)
    if (o.chloe) {
      const sway = Math.sin(time * 1.4) * S * 0.008;
      ctx.fillStyle = HAIR_CHLOE;
      ctx.beginPath();
      ctx.moveTo(x - S * 0.09, y - S * 0.86 - bob);
      ctx.quadraticCurveTo(x - S * 0.13 + sway, y - S * 0.7, x - S * 0.1 + sway, y - S * 0.6 - bob);
      ctx.lineTo(x + S * 0.1 + sway, y - S * 0.6 - bob);
      ctx.quadraticCurveTo(x + S * 0.13 + sway, y - S * 0.7, x + S * 0.09, y - S * 0.86 - bob);
      ctx.closePath(); ctx.fill(); ctx.lineWidth = lw * 0.7; ctx.stroke(); ctx.lineWidth = lw;
    }

    // coat / dress
    ctx.fillStyle = o.chloe ? DRESS_CHLOE : COAT_BAE;
    ctx.beginPath();
    const topW = S * 0.065, botW = o.chloe ? S * 0.15 : S * 0.115;
    ctx.moveTo(x - topW, neckY);
    ctx.lineTo(x + topW, neckY);
    ctx.quadraticCurveTo(x + botW * 0.9, y - S * 0.55, x + botW, hemY - bob);
    ctx.lineTo(x - botW, hemY - bob);
    ctx.quadraticCurveTo(x - botW * 0.9, y - S * 0.55, x - topW, neckY);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (o.chloe) { // delicate waist line
      ctx.lineWidth = lw * 0.6; ctx.beginPath();
      ctx.moveTo(x - S * 0.08, y - S * 0.58 - bob); ctx.lineTo(x + S * 0.08, y - S * 0.58 - bob); ctx.stroke(); ctx.lineWidth = lw;
    }

    // front arm reaching toward the thread
    const hand = handOf(x, y - bob, f);
    ctx.beginPath();
    ctx.moveTo(x + f * S * 0.05, neckY + S * 0.04);
    ctx.quadraticCurveTo(x + f * S * 0.13, y - S * 0.6, hand.x, hand.y);
    ctx.stroke();

    // head
    const hy = y - S * 0.85 - bob, hr = S * 0.085;
    ctx.fillStyle = PAPER;
    ctx.beginPath(); ctx.arc(x, hy, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // hair on top
    ctx.fillStyle = o.chloe ? HAIR_CHLOE : HAIR_BAE;
    ctx.beginPath();
    if (o.chloe) {
      ctx.arc(x, hy, hr, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(x + f * hr * 0.1, hy - hr * 0.2, x - f * hr * 0.6, hy - hr * 0.15);
      ctx.closePath();
    } else {
      ctx.arc(x, hy, hr * 1.04, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(x + f * hr * 0.4, hy - hr * 0.35, x - f * hr * 0.2, hy - hr * 0.25);
      ctx.quadraticCurveTo(x - f * hr * 0.6, hy - hr * 0.3, x - hr, hy - hr * 0.1);
      ctx.closePath();
    }
    ctx.fill(); ctx.lineWidth = lw * 0.7; ctx.stroke();

    // tiny eye, looking the way they face
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(x + f * hr * 0.42, hy + hr * 0.12, Math.max(0.9, S * 0.008), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawHeart(x, y, s, a) {
    ctx.save();
    ctx.globalAlpha = a; ctx.fillStyle = RED;
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0.35);
    ctx.bezierCurveTo(-0.9, -0.25, -0.45, -0.95, 0, -0.45);
    ctx.bezierCurveTo(0.45, -0.95, 0.9, -0.25, 0, 0.35);
    ctx.fill();
    ctx.restore();
  }

  function drawFlashes() {
    st.flashes.forEach((f) => {
      const p = f.t / 1.6;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = f.red ? RED : GOLD; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(f.x, f.y, S * (0.08 + p * 0.35), 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + f.t;
        const rr = S * (0.1 + p * 0.3);
        ctx.fillStyle = f.red ? RED : GOLD;
        ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr, 1.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawLeaves();
    drawStars();
    drawSpool();
    drawChloeThread();
    drawTrail();

    const c = px(L.chloe);
    const b = st.bae;
    person(c.x, c.y, { f: -1, chloe: true, walking: false, ph: 0 });
    person(b.x * W, b.y * H, { f: b.f, walking: b.walking, ph: b.ph });

    if (st.mode === "done") {
      const p = Math.min(1, st.doneT / 1.2);
      const hx = (c.x + b.x * W) / 2, hy = c.y - S * 1.12 - p * S * 0.12;
      drawHeart(hx, hy, S * 0.1 * (1 + 0.06 * Math.sin(time * 3)), p);
    }
    drawFlashes();
  }

  /* ---------------- ambient leaves in the stage ---------------- */
  function newLeaf(anywhere) {
    const C = ["#9a4a22", "#b7793b", "#7a3218", "#c49a52"];
    return {
      x: Math.random(), y: anywhere ? Math.random() : -0.05,
      vy: 0.0006 + Math.random() * 0.0008, sw: 0.5 + Math.random(), ph: Math.random() * 6,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.015, s: 0.6 + Math.random() * 0.7,
      a: 0.18 + Math.random() * 0.2, c: C[(Math.random() * C.length) | 0]
    };
  }

  /* ---------------- loop ---------------- */
  function loop(now) {
    const dt = Math.min(3, (now - last) / 16.667);
    last = now;
    if (visible) {
      time += dt / 60;
      update(dt);
      draw();
    }
    requestAnimationFrame(loop);
  }

  new IntersectionObserver((e) => (visible = e[0].isIntersecting), { threshold: 0 }).observe(stage);
  new ResizeObserver(() => resize()).observe(stage);
  resize();
  if (document.fonts) document.fonts.ready.then(() => draw());
  requestAnimationFrame(loop);
})();
