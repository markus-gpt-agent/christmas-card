/* Vintage Christmas card: open/close, falling snow, twinkling lights, background music. */
(function () {
  "use strict";

  var scene = document.getElementById("scene");
  var cover = document.getElementById("cover");
  var closeBtn = document.getElementById("closeBtn");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- card opening ---------- */
  function setOpen(open) {
    scene.classList.toggle("is-open", open);
    cover.setAttribute("aria-expanded", open ? "true" : "false");
    cover.setAttribute("aria-label", open ? "Christmas card, open" : "Open the Christmas card");
    closeBtn.hidden = !open;
    document.body.classList.toggle("card-open", open);
  }
  cover.addEventListener("click", function () {
    if (!scene.classList.contains("is-open")) setOpen(true);
    startMusicFromGesture();
  });
  closeBtn.addEventListener("click", function () { setOpen(false); cover.focus(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && scene.classList.contains("is-open")) setOpen(false);
  });

  /* ---------- twinkling lights (positions in % of the cover) ---------- */
  var lights = document.querySelector(".lights");
  var spots = [
    // stars in the sky
    [11.7, 8.3, ""], [25, 14.3, ""], [40, 7.1, ""], [55, 13.1, ""], [90, 9.5, ""],
    [18.3, 23.8, ""], [93.3, 25, ""], [63.3, 4.8, ""], [5, 17.9, ""],
    // cottage and church windows (warm glow)
    [21.5, 62.0, "warm"], [28.6, 62.0, "warm"], [21.5, 64.9, "warm"], [28.6, 64.9, "warm"],
    [72.0, 61.6, "warm"], [78.6, 61.6, "warm"], [72.0, 64.4, "warm"], [78.6, 64.4, "warm"],
    [50.0, 56.5, "warm"], [45.3, 60.3, "warm"], [54.7, 60.3, "warm"],
    // lamp posts
    [37.0, 77.5, "warm"], [65.3, 78.4, "warm"],
    // coloured fairy lights on the foreground pines
    [4.5, 80.5, "red"], [8.5, 84.0, "blue"], [3.0, 88.0, "green"], [10.0, 90.5, "red"], [6.0, 94.0, "blue"],
    [93.0, 81.0, "green"], [96.5, 85.0, "red"], [91.5, 89.0, "blue"], [97.0, 92.5, "green"], [93.5, 95.5, "red"]
  ];
  spots.forEach(function (s, i) {
    var el = document.createElement("span");
    el.className = "light" + (s[2] ? " " + s[2] : "");
    el.style.left = s[0] + "%";
    el.style.top = s[1] + "%";
    el.style.animationDelay = (-(i * 0.37) % 2.4).toFixed(2) + "s";
    el.style.animationDuration = (1.8 + (i % 5) * 0.35).toFixed(2) + "s";
    lights.appendChild(el);
  });

  /* ---------- falling snow ---------- */
  var canvas = document.getElementById("snow");
  var ctx = canvas.getContext("2d");
  var flakes = [];
  var W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function makeFlake(atTop) {
    var depth = Math.random(); // 0 = far, 1 = near
    return {
      x: Math.random() * W,
      y: atTop ? -10 : Math.random() * H,
      r: 0.8 + depth * 2.6,
      vy: 12 + depth * 34,          // px per second
      sway: 8 + depth * 22,
      phase: Math.random() * Math.PI * 2,
      freq: 0.3 + Math.random() * 0.6,
      a: 0.35 + depth * 0.55
    };
  }
  function initSnow() {
    resize();
    var count = Math.round(Math.min(160, Math.max(50, (W * H) / 9000)));
    flakes = [];
    for (var i = 0; i < count; i++) flakes.push(makeFlake(false));
    if (reduceMotion) drawSnow(0);
  }
  function drawSnow(dt) {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.phase += f.freq * dt;
      var x = f.x + Math.sin(f.phase) * f.sway;
      if (f.y - f.r > H) { flakes[i] = makeFlake(true); continue; }
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,255,255," + f.a.toFixed(2) + ")";
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  var last = null;
  function loop(ts) {
    if (last === null) last = ts;
    var dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    if (!document.hidden) drawSnow(dt);
    window.requestAnimationFrame(loop);
  }
  window.addEventListener("resize", function () { resize(); if (reduceMotion) drawSnow(0); });
  initSnow();
  if (!reduceMotion) window.requestAnimationFrame(loop);

  /* ---------- background music ---------- */
  var audio = document.getElementById("music");
  var musicBtn = document.getElementById("musicBtn");
  var musicLabel = document.getElementById("musicLabel");
  var TARGET = 0.32;           // gentle background volume
  var userPaused = false;      // user explicitly pressed pause
  var fadeTimer = null;
  audio.volume = 0;

  function fadeTo(v, ms, done) {
    if (fadeTimer) clearInterval(fadeTimer);
    var start = audio.volume, t0 = Date.now();
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, start + (v - start) * k));
      if (k >= 1) { clearInterval(fadeTimer); fadeTimer = null; if (done) done(); }
    }, 40);
  }
  function updateBtn() {
    var playing = !audio.paused && !audio.ended;
    musicBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    musicBtn.classList.toggle("is-playing", playing);
    musicLabel.textContent = playing ? "Pause music" : "Play music";
  }
  function play(fromGesture) {
    var p;
    try { p = audio.play(); } catch (e) { p = Promise.reject(e); }
    if (p && p.then) {
      p.then(function () {
        fadeTo(TARGET, 2500);
        updateBtn();
      }).catch(function () {
        // Autoplay blocked (or playback failed): offer the button instead.
        if (!fromGesture) musicLabel.textContent = "Play music";
        updateBtn();
      });
    }
  }
  function startMusicFromGesture() {
    if (audio.paused && !userPaused) play(true);
  }
  musicBtn.addEventListener("click", function () {
    if (audio.paused) { userPaused = false; play(true); }
    else {
      userPaused = true;
      fadeTo(0, 500, function () { audio.pause(); updateBtn(); });
    }
  });
  audio.addEventListener("play", updateBtn);
  audio.addEventListener("pause", updateBtn);

  // Try to start gently on load; browsers often block this until a gesture.
  play(false);
  // First tap/click/key anywhere also starts the music if it was blocked.
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (musicBtn.contains(e.target)) return;
      startMusicFromGesture();
    }, { passive: true });
  });

  // Debug/verification hook (read-only state).
  window.__card = {
    isOpen: function () { return scene.classList.contains("is-open"); },
    audio: audio
  };
})();
