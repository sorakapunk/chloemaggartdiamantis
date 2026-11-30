/* =========================================================
   Bae & Chloe — page interactions
   (envelope, hidden music, album, falling leaves, reveals)
   ========================================================= */
(() => {
  const VIDEO_ID = "o1BBj7QerpY";   // background music (YouTube)
  const DEFAULT_VOLUME = 18;        // 0–100, kept soft on purpose

  /* ---------------- hidden YouTube music ---------------- */
  const soundEl = document.getElementById("sound");
  const toggle = document.getElementById("soundToggle");
  const vol = document.getElementById("soundVol");
  let player = null, ready = false, wantPlay = false;

  const savedVol = localStorage.getItem("bc-vol");
  vol.value = savedVol !== null ? savedVol : DEFAULT_VOLUME;

  const tag = document.createElement("script");
  tag.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(tag);

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player("yt", {
      width: 200, height: 200, videoId: VIDEO_ID,
      playerVars: {
        autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0,
        loop: 1, playlist: VIDEO_ID, playsinline: 1, iv_load_policy: 3,
        origin: location.origin
      },
      events: {
        onReady: () => {
          ready = true;
          player.setVolume(+vol.value);
          if (wantPlay) player.playVideo();
        },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) setUI(true);
          if (e.data === YT.PlayerState.PAUSED) setUI(false);
          if (e.data === YT.PlayerState.ENDED) { player.seekTo(0); player.playVideo(); }
        }
      }
    });
  };

  function setUI(playing) {
    soundEl.classList.toggle("paused", !playing);
    toggle.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  }
  function play() { wantPlay = true; if (ready) { player.unMute(); player.setVolume(+vol.value); player.playVideo(); } setUI(true); }
  function pause() { wantPlay = false; if (ready) player.pauseVideo(); setUI(false); }

  toggle.addEventListener("click", () => (soundEl.classList.contains("paused") ? play() : pause()));
  vol.addEventListener("input", () => {
    localStorage.setItem("bc-vol", vol.value);
    if (ready) player.setVolume(+vol.value);
    if (+vol.value > 0 && soundEl.classList.contains("paused") && wantPlay === false) { /* keep paused */ }
  });

  /* ---------------- envelope / seal ---------------- */
  const veil = document.getElementById("veil");
  const seal = document.getElementById("seal");
  seal.addEventListener("click", () => {
    play();                                   // user gesture → audio allowed
    seal.classList.add("broken");
    setTimeout(() => {
      veil.classList.add("gone");
      document.body.classList.remove("locked");
    }, 550);
  });

  /* ---------------- scroll reveals ---------------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------------- constellation stars (interlude) ---------------- */
  const cstars = document.getElementById("cstars");
  const starPts = [[70,180,7],[120,140,5],[150,160,4],[200,90,9],[250,110,5],[290,70,7],[190,40,5],
                   [830,180,7],[780,150,5],[760,170,4],[700,100,9],[650,120,5],[610,80,7],[715,48,5]];
  const starPath = (x, y, r) => {
    let d = "";
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      d += (i ? "L" : "M") + (x + Math.cos(a) * rr).toFixed(1) + " " + (y + Math.sin(a) * rr).toFixed(1);
    }
    return d + "Z";
  };
  cstars.innerHTML = starPts.map(([x, y, r]) =>
    `<path d="${starPath(x, y, r)}" fill="#8c7468" style="filter:drop-shadow(0 1px 2px rgba(80,50,40,.35))"/>`).join("");

  /* ---------------- album (flip book) ---------------- */
  const book = document.getElementById("book");
  const leaves = [...book.querySelectorAll(".leaf")];
  const prev = document.getElementById("prevPage");
  const next = document.getElementById("nextPage");
  const count = document.getElementById("pageCount");
  const labels = ["Cover", "I · II", "III · IV", "fin."];
  let cur = 0, busy = false;

  // graceful placeholder until the photos are added
  book.querySelectorAll(".mount img").forEach((img) => {
    const mark = () => img.closest(".mount").classList.add("missing");
    if (img.complete && img.naturalWidth === 0) mark();
    img.addEventListener("error", mark);
  });

  function layoutLeaves() {
    leaves.forEach((l, i) => {
      l.classList.toggle("flipped", i < cur);
      l.style.zIndex = i < cur ? i + 1 : leaves.length - i + 10;
    });
    book.classList.toggle("closed", cur === 0);
    book.classList.toggle("ended", cur === leaves.length);
    prev.disabled = cur === 0;
    next.disabled = cur === leaves.length;
    count.textContent = labels[cur];
  }
  function flip(dir) {
    if (busy) return;
    const target = cur + dir;
    if (target < 0 || target > leaves.length) return;
    busy = true;
    const moving = leaves[dir > 0 ? cur : cur - 1];
    moving.style.zIndex = 100;
    cur = target;
    leaves.forEach((l, i) => l.classList.toggle("flipped", i < cur));
    book.classList.toggle("closed", cur === 0);
    book.classList.toggle("ended", cur === leaves.length);
    prev.disabled = cur === 0;
    next.disabled = cur === leaves.length;
    count.textContent = labels[cur];
    setTimeout(() => { layoutLeaves(); busy = false; }, 1100);
  }
  leaves.forEach((l, i) => l.addEventListener("click", () => flip(i < cur ? -1 : 1)));
  prev.addEventListener("click", () => flip(-1));
  next.addEventListener("click", () => flip(1));
  document.addEventListener("keydown", (e) => {
    const r = book.getBoundingClientRect();
    if (r.top > innerHeight || r.bottom < 0) return;
    if (document.activeElement && document.activeElement.id === "stage") return;
    if (e.key === "ArrowRight") flip(1);
    if (e.key === "ArrowLeft") flip(-1);
  });
  layoutLeaves();

  /* ---------------- falling leaves (ambient) ---------------- */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.getElementById("leaves");
  const cx = cv.getContext("2d");
  const COLORS = ["#9a4a22", "#8b3a1e", "#b7793b", "#6e2a1a", "#c49a52", "#7a5a2a"];
  let LW, LH, DPR, flakes = [];

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    LW = innerWidth; LH = innerHeight;
    cv.width = LW * DPR; cv.height = LH * DPR;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.round(Math.min(18, Math.max(8, LW / 80)));
    while (flakes.length < n) flakes.push(newFlake(true));
    flakes.length = n;
  }
  function newFlake(anywhere) {
    return {
      x: Math.random() * LW, y: anywhere ? Math.random() * LH : -30,
      s: 8 + Math.random() * 12, vy: 0.25 + Math.random() * 0.45,
      sway: 0.4 + Math.random() * 0.9, ph: Math.random() * 6.28,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02,
      c: COLORS[(Math.random() * COLORS.length) | 0], a: 0.25 + Math.random() * 0.3
    };
  }
  function leafShape(s) {
    cx.beginPath();
    cx.moveTo(0, -s);
    cx.bezierCurveTo(s * 0.7, -s * 0.6, s * 0.75, s * 0.3, 0, s);
    cx.bezierCurveTo(-s * 0.75, s * 0.3, -s * 0.7, -s * 0.6, 0, -s);
    cx.fill();
    cx.strokeStyle = "rgba(40,20,10,.25)"; cx.lineWidth = 0.6;
    cx.beginPath(); cx.moveTo(0, -s * 0.9); cx.lineTo(0, s * 1.25); cx.stroke();
  }
  let t = 0;
  function tick() {
    t += 0.016;
    cx.clearRect(0, 0, LW, LH);
    for (const f of flakes) {
      f.y += f.vy; f.x += Math.sin(t * f.sway + f.ph) * 0.5; f.rot += f.vr;
      if (f.y > LH + 30) Object.assign(f, newFlake(false));
      cx.save();
      cx.translate(f.x, f.y);
      cx.rotate(f.rot + Math.sin(t + f.ph) * 0.5);
      cx.scale(1, 0.75 + 0.25 * Math.sin(t * 1.3 + f.ph));
      cx.globalAlpha = f.a; cx.fillStyle = f.c;
      leafShape(f.s);
      cx.restore();
    }
    requestAnimationFrame(tick);
  }
  addEventListener("resize", resize);
  resize();
  if (!reduce) tick();
})();
