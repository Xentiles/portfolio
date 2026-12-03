/* Orbital Clarity ink field, orbit and portrait. Ported from e-ink study 03. */
(() => {
  const root = document.documentElement;
  const L = Object.assign({ copied: "Copied: ", toCharcoal: "Switch to the Carbon theme", toPaper: "Switch to the Magnesium theme", charcoal: "Carbon", paper: "Magnesium", pause: "Pause motion", resume: "Resume motion" }, window.__ink_i18n || {});
  // Any script error is written into the footer, so a broken view can be diagnosed from a screenshot.
  function reportError(e) {
    const msg = (e && (e.message || e.reason && e.reason.message)) || String(e);
    const note = document.getElementById("fieldNote");
    if (note && !note.dataset.err) { note.dataset.err = "1"; note.hidden = false; note.textContent = (note.textContent ? note.textContent + " · " : "") + "Script error: " + String(msg).slice(0, 240); }
    console.error(e);
  }
  addEventListener("error", e => reportError(e.error || e.message));
  addEventListener("unhandledrejection", e => reportError(e.reason));
  // Read live, not once: a tab the browser restores at startup can see a wrong answer for a moment
  // (Chromium on Windows), which used to leave the whole page paused until reload.
  const reduceQuery = matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = reduceQuery.matches;
  // On touch screens the page scrolls on its own thread, so anything the field paints a frame later
  // than the scroll (the portrait, the scroll parallax) visibly jitters. There the portrait is a plain
  // masked image that scrolls with the page, and scroll parallax is off.
  // A first guess from the media query. Some Windows laptops with a touchscreen report no hover even with
  // a mouse plugged in, so the first real mouse movement corrects it (see adoptMouse below).
  let touch = !matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (touch) root.classList.add("touch");
  // Pages without the hero (case studies) get an invisible stand-in, so the field, orbit and portrait
  // code runs unchanged and simply draws nothing visible.
  if (!document.getElementById("orbit")) {
    const box = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;left:-9999px;top:0;width:300px;height:450px;visibility:hidden;pointer-events:none";
    box.innerHTML = '<canvas id="orbit"></canvas><figure id="portrait" style="margin:0;width:300px;height:450px"><img id="pfpImg" alt=""></figure>';
    document.body.appendChild(box);
  }
  const defaults = { mode: "charcoal" };
  let state = { ...defaults };
  try { Object.assign(state, JSON.parse(localStorage.getItem("dn-site") || "{}")); } catch (e) {}
  const save = () => { try { localStorage.setItem("dn-site", JSON.stringify(state)); } catch (e) {} };
  let paused = reduce, pausedByHand = false;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();

  /* ---------- Spring easing, sampled into CSS linear() where supported ---------- */
  function springCurve(stiffness = 170, damping = 15, mass = 1, samples = 48) {
    // Damped harmonic oscillator from 0 to 1, simulated until it settles.
    let x = 0, v = 0; const dt = 1 / 240; const pts = []; let t = 0;
    const total = 1.2;
    const stepEvery = total / samples;
    let next = 0;
    while (t <= total + 1e-6) {
      if (t >= next) { pts.push(x); next += stepEvery; }
      const a = (-stiffness * (x - 1) - damping * v) / mass;
      v += a * dt; x += v * dt; t += dt;
    }
    pts[pts.length - 1] = 1;
    return pts;
  }
  const springPts = springCurve(170, 15);
  if (CSS.supports("transition-timing-function", "linear(0, 1)")) {
    root.style.setProperty("--spring", `linear(${springPts.map(p => p.toFixed(4)).join(", ")})`);
  }
  const springLinear = `linear(${springPts.map(p => p.toFixed(4)).join(", ")})`;
  const canLinear = CSS.supports("transition-timing-function", "linear(0, 1)");
  const easeSpring = canLinear ? springLinear : "cubic-bezier(.2, 1.3, .4, 1)";
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  /* ---------- Paper fibre texture ---------- */
  (function makeTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d");
    const img = g.createImageData(256, 256);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (rnd() - 0.5) * 70;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // Fibres: short, slightly curved strokes in light and dark.
    for (let i = 0; i < 220; i++) {
      const x = rnd() * 256, y = rnd() * 256, len = 6 + rnd() * 22, ang = rnd() * Math.PI;
      g.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.30)";
      g.lineWidth = 0.6 + rnd() * 0.6;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(ang) * len * 0.5 + (rnd() - 0.5) * 6, y + Math.sin(ang) * len * 0.5 + (rnd() - 0.5) * 6, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }
    root.style.setProperty("--paper-tex", `url(${c.toDataURL("image/png")})`);
  })();

  /* ---------- Ink bloom masks: round capsules that grow until they merge ---------- */
  const maskCache = new Map();
  function bloomURL(r, c) {
    const key = r.toFixed(2) + ":" + c;
    if (maskCache.has(key)) return maskCache.get(key);
    const h = c / 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${c}" height="${c}"><circle cx="${h}" cy="${h}" r="${r.toFixed(2)}"/></svg>`;
    const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    maskCache.set(key, url); return url;
  }
  const BLOOM_STEPS = 22;
  function setBloom(el, p) {
    const c = 6;
    const r = Math.min(p, 1) * c * 0.75;
    const u = bloomURL(Math.round(r * 4) / 4, c);
    el.style.webkitMaskImage = el.style.maskImage = u;
    el.style.webkitMaskSize = el.style.maskSize = `${c}px ${c}px`;
  }
  function clearBloom(el) { el.style.webkitMaskImage = el.style.maskImage = ""; el.style.webkitMaskSize = el.style.maskSize = ""; }
  const motionOn = () => !reduce;
  let inkGo = true; // false while a view transition is getting ready

  // Content soaks in like ink while it rises with a spring.
  function bloomIn(el, delay = 0, dur = 640, rise = true) {
    if (!motionOn()) { clearBloom(el); return Promise.resolve(); }
    setBloom(el, 0);
    if (rise) el.animate([{ transform: "translateY(14px)" }, { transform: "translateY(0)" }], { duration: 1200, delay, easing: easeSpring, fill: "backwards" });
    return new Promise(res => {
      // The clock starts at the first frame actually drawn (after a view transition, the frame it starts on), so a
      // busy start-up doesn't eat the beginning of the soak.
      // A long stall (a slow first frame) pauses the soak instead of skipping ahead.
      let t0 = null, last = 0;
      const step = now => {
        if (t0 === null) { if (!inkGo) { requestAnimationFrame(step); return; } t0 = now + delay; }
        if (last && now - last > 100) t0 += now - last - 16;
        last = now;
        const t = (now - t0) / dur;
        if (t < 0) { requestAnimationFrame(step); return; }
        if (t >= 1) { clearBloom(el); res(); return; }
        setBloom(el, easeOut(t)); requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // The title that travels between pages carries a warm ember in its ink and cools to plain ink as it lands:
  // orange only on moving things.
  function ember(el, dur = 900) {
    if (!motionOn()) return;
    const ink = getComputedStyle(el).color, warm = getComputedStyle(root).getPropertyValue("--accent").trim();
    if (!warm) return;
    el.animate([{ color: `color-mix(in srgb, ${warm} 85%, ${ink})` }, { color: ink }], { duration: dur, easing: "cubic-bezier(.55, 0, 1, .45)" });
  }
  function drainOut(el, dur = 520) {
    return new Promise(res => {
      const t0 = performance.now();
      const step = now => {
        const t = Math.min((now - t0) / dur, 1);
        setBloom(el, 1 - easeOut(t));
        el.style.opacity = String(1 - t * 0.35);
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }
  // Every element inks in, in reading order. A row's title inks on its own, a beat ahead of its row, so it leads
  // and never escapes the ink while it travels: a title gliding between pages is drawn apart from its row, and only
  // its own mask goes with it. The title that travels (glide) starts first and slower, with the ember.
  const TITLE_LEAD = 150;
  function bloomAll(scope, base = 0, glide = new Set()) {
    const els = [...scope.querySelectorAll("[data-ink]")];
    // The stagger starts at the first element on screen, so a page restored part-way down (going back) doesn't make
    // the visible content wait for everything above it. Anything above the screen starts with the first. The bar
    // stays on screen, so it doesn't count.
    const first = Math.max(0, els.findIndex(el => !el.closest(".bar") && el.getBoundingClientRect().bottom > 0));
    return Promise.all(els.map((el, i) => {
      const d = base + Math.max(0, i - first) * 65;
      if (glide.has(el)) { ember(el); return bloomIn(el, 0, 900, false); }
      const title = el.querySelector("[data-ink-title]");
      if (!title) return bloomIn(el, d);
      const parts = [...el.querySelectorAll(".row-meta, .row-body > *")].filter(p => p !== title);
      const lead = glide.has(title) ? (ember(title), bloomIn(title, 0, 900, false)) : bloomIn(title, Math.max(0, d - TITLE_LEAD), 900);
      return Promise.all([lead, ...parts.map(p => bloomIn(p, d))]);
    }));
  }
  // Back to where you were. Opening a case study from the home page notes the scroll position there. "Back to all
  // work" then drops its section anchor and marks the return, and the home page scrolls back to that spot before its
  // first frame. With no saved spot (a direct visit) the link keeps its anchor. The browser's back button already
  // restores the position by itself.
  const SPOT_KEY = "home-spot:", RETURN_KEY = "home-return", here = p => p.replace(/index\.html$/, "");
  const plain = e => !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
  document.querySelectorAll(".work-item a[href]").forEach(a => a.addEventListener("click", e => {
    if (!plain(e)) return;
    try { sessionStorage.setItem(SPOT_KEY + here(location.pathname), String(Math.round(scrollY))); } catch (err) {}
  }));
  document.querySelectorAll(".case a.back, .case-nav a[href*='#']").forEach(a => a.addEventListener("click", e => {
    if (!plain(e)) return;
    try {
      const url = new URL(a.href, location.href);
      if (sessionStorage.getItem(SPOT_KEY + here(url.pathname)) === null) return;
      sessionStorage.setItem(RETURN_KEY, here(url.pathname));
      a.href = url.pathname;
    } catch (err) {}
  }));
  // Which titles travel: the page being left notes its title names, and the arriving page finds the same names.
  addEventListener("pageswap", e => {
    if (!e.viewTransition) return;
    const names = [...document.querySelectorAll(".case h1, [data-ink-title]")].map(n => getComputedStyle(n).viewTransitionName).filter(n => n && n !== "none");
    try { sessionStorage.setItem("ink-glide", JSON.stringify(names)); } catch (err) {}
  });
  function travellers() {
    let names = [];
    try { if (root.dataset.revealed === "vt") names = JSON.parse(sessionStorage.getItem("ink-glide") || "[]"); sessionStorage.removeItem("ink-glide"); } catch (err) {}
    if (!Array.isArray(names) || !names.length) return new Set();
    return new Set([...document.querySelectorAll(".case h1, [data-ink-title]")].filter(n => names.includes(getComputedStyle(n).viewTransitionName)));
  }

  addEventListener("scroll", () => { if (paused) draw(); }, { passive: true });

  /* ---------- Link hub: liquid fill from the pointer's entry point ---------- */
  document.querySelectorAll(".hub > *").forEach(el => {
    const setOrigin = e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--fx", (e.clientX - r.left) + "px");
      el.style.setProperty("--fy", (e.clientY - r.top) + "px");
    };
    el.addEventListener("pointerenter", e => { setOrigin(e); requestAnimationFrame(() => el.classList.add("on")); });
    el.addEventListener("pointerleave", e => { setOrigin(e); el.classList.remove("on"); });
    el.addEventListener("focus", () => { el.style.setProperty("--fx", "0px"); el.style.setProperty("--fy", "50%"); el.classList.add("on"); });
    el.addEventListener("blur", () => el.classList.remove("on"));
  });
  // Every contact button assembles the address only when pressed, so it never sits in the page.
  document.querySelectorAll("[data-contact]").forEach(btn => btn.addEventListener("click", async () => {
    const addr = ["domisweden", "gmail.com"].join("@"), meta = btn.querySelector(".meta");
    try { await navigator.clipboard.writeText(addr); meta.textContent = L.copied + addr; }
    catch (e) { meta.textContent = addr; }
  }));

  /* ---------- Orbit: Kepler motion with a fading trail ---------- */
  const orbit = document.getElementById("orbit");
  const og = orbit.getContext("2d");
  orbit.addEventListener("contextrestored", () => { try { sizeOrbit(); drawOrbit(); } catch (e) {} });
  const ORB = { cx: 290, cy: 165, a: 150, e: 0.42, tilt: -0.32, period: 13 };
  // Flattening reads as inclination. As the hero scrolls away the orbit turns toward edge-on, as if you
  // move past it, and opens again on the way back: scroll moves the one camera all depth shares.
  const ORB_B0 = ORB.a * Math.sqrt(1 - ORB.e * ORB.e);
  let flat = 0.62, flatTarget = 0.62;
  ORB.b = ORB_B0 * flat;
  const trail = [];
  let orbitT = 3.2;
  function keplerPos(t) {
    const M = (2 * Math.PI * t) / ORB.period;
    let E = M; for (let i = 0; i < 6; i++) E = E - (E - ORB.e * Math.sin(E) - M) / (1 - ORB.e * Math.cos(E));
    const x = ORB.a * (Math.cos(E) - ORB.e), y = ORB.b * Math.sin(E);
    const c = Math.cos(ORB.tilt), s = Math.sin(ORB.tilt);
    return { x: ORB.cx + x * c - y * s, y: ORB.cy + x * s + y * c, z: y / ORB.b };
  }
  const portraitEl = document.getElementById("portrait");
  function sizeOrbit() {
    const d = Math.min(devicePixelRatio || 1, 2);
    // Scale the orbit to the portrait and pin its focus on the head.
    // Layout boxes, not screen rects, so the shared parallax shift is not counted twice.
    const pr = { left: portraitEl.offsetLeft, top: portraitEl.offsetTop, width: portraitEl.offsetWidth, height: portraitEl.offsetHeight };
    const W = pr.width * 1.6, sc = W / 460;
    orbit.style.width = W + "px"; orbit.style.height = (320 * sc) + "px";
    orbit.style.left = (pr.left + pr.width * 0.57 - ORB.cx * sc) + "px";
    orbit.style.top = (pr.top + pr.height * 0.30 - ORB.cy * sc) + "px";
    const r = orbit.getBoundingClientRect();
    orbit.width = Math.round(r.width * d); orbit.height = Math.round(r.height * d);
    og.setTransform(orbit.width / 460, 0, 0, orbit.height / 320, 0, 0);
  }
  // Occluder for the orbit: the portrait silhouette limited to the same soft circle the field paints.
  let headMask = null;
  (function buildHeadMask() {
    const img = document.getElementById("pfpImg");
    const make = () => {
      const w = 320, h = 480, c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h);
      const g = x.createRadialGradient(w * .55, h * .29, w * .37, w * .55, h * .29, w * .62);
      g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.globalCompositeOperation = "destination-in"; x.fillStyle = g; x.fillRect(0, 0, w, h);
      headMask = c;
    };
    if (img.complete && img.naturalWidth) make(); else img.addEventListener("load", make, { once: true });
  })();
  function drawOrbit() {
    og.globalCompositeOperation = "source-over";
    og.clearRect(0, 0, 460, 320);
    const ink = css("--ink-soft"), accent = css("--accent");
    // Trail colour: the accent pulled a third of the way toward the page ink, so the dot alone carries full saturation.
    const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const a3 = hx(accent), i3 = hx(css("--ink"));
    const trailCol = `rgb(${a3.map((v, i) => Math.round(v + (i3[i] - v) * 0.35)).join(",")})`;
    // The orbit is a ring in 3D around the head. z < 0 is the far half (the upper arc on screen),
    // which is drawn first and then cut away wherever the head stands in front of it.
    const ring = [];
    for (let i = 0; i <= 240; i++) {
      const E = (i / 240) * Math.PI * 2, x = ORB.a * (Math.cos(E) - ORB.e), y = ORB.b * Math.sin(E);
      const c = Math.cos(ORB.tilt), sn = Math.sin(ORB.tilt);
      ring.push({ x: ORB.cx + x * c - y * sn, y: ORB.cy + x * sn + y * c, z: Math.sin(E) });
    }
    const n = trail.length, BANDS = 40, p = trail[n - 1];
    // Stroke the runs of pts[s0..s1] that lie on one side of the head. Each segment (q-1, q) belongs to the side
    // of its end point q, so the segment where the ring crosses from one side to the other is drawn once, not twice
    // (twice made a brighter spot on the translucent ring where it passes the sides of the head).
    function runs(pts, s0, s1, front) {
      og.beginPath(); let on = false;
      for (let q = s0; q <= s1; q++) {
        const f = pts[q].z >= 0;
        if (f === front) { if (!on) { const a = q > s0 ? pts[q - 1] : pts[q]; og.moveTo(a.x, a.y); on = true; } og.lineTo(pts[q].x, pts[q].y); }
        else on = false;
      }
      og.stroke();
    }
    function layer(front) {
      og.globalAlpha = 1; og.lineCap = "butt"; og.strokeStyle = ink; og.lineWidth = 1; // the ring is closed: its only ends are where the two sides meet, and flat ends there don't overlap
      runs(ring, 0, ring.length - 1, front);
      if (!front) { og.beginPath(); og.arc(ORB.cx, ORB.cy, 3, 0, Math.PI * 2); og.stroke(); } // the focus sits inside the head
      // Trail: tapers and fades, drawn in bands so overlapping segments never stack up their opacity.
      og.lineCap = "butt"; og.lineJoin = "round"; og.strokeStyle = trailCol;
      for (let b = 0; b < BANDS; b++) {
        const s0 = Math.floor((b * (n - 1)) / BANDS), s1 = Math.floor(((b + 1) * (n - 1)) / BANDS);
        if (s1 <= s0) continue;
        const k = (b + 1) / BANDS;
        const zf = 0.35 + 0.65 * Math.min(Math.max((trail[(s0 + s1) >> 1].z + 0.35) / 0.7, 0), 1);
        og.globalAlpha = 0.9 * Math.pow(k, 1.8) * zf; og.lineWidth = (0.8 + k * 1.8) * (0.7 + 0.3 * zf);
        runs(trail, s0, s1, front);
      }
      og.globalAlpha = 1;
      if (front && p) {
        const r = orbit.getBoundingClientRect();
        dotPt.x = r.left + p.x * r.width / 460; dotPt.y = r.top + p.y * r.height / 320;
        dotPt.on = r.bottom > 0 && r.top < innerHeight && !touch ? 1 : 0;
      }
      if (p && (p.z >= 0) === front) { const zf = Math.min(Math.max((p.z + 0.35) / 0.7, 0), 1); og.beginPath(); og.arc(p.x, p.y, 3.6 + 1.6 * zf, 0, Math.PI * 2); og.fillStyle = accent; og.globalAlpha = 0.55 + 0.45 * zf; og.fill(); og.globalAlpha = 1; }
    }
    layer(false);
    // Occlusion: erase the far half wherever the portrait's silhouette covers it.
    if (headMask) {
      const r = orbit.getBoundingClientRect(), pr = portraitEl.getBoundingClientRect();
      if (r.width && r.height) {
        const sx = 460 / r.width, sy = 320 / r.height;
        og.globalCompositeOperation = "destination-out";
        og.drawImage(headMask, (pr.left - r.left) * sx, (pr.top - r.top) * sy, pr.width * sx, pr.height * sy);
        og.globalCompositeOperation = "source-over";
      }
    }
    layer(true);
  }
  function stepOrbit(dt) {
    const hero = portraitEl.closest(".hero");
    if (hero && !reduce) { const r = hero.getBoundingClientRect(); const prog = Math.min(1, Math.max(0, -r.top / (r.height * 0.9))); flatTarget = 0.62 + (0.12 - 0.62) * prog; }
    flat += (flatTarget - flat) * (1 - Math.exp(-dt * 6));
    ORB.b = ORB_B0 * flat;
    orbitT += dt;
    // Sample densely so the trail stays smooth at perihelion speed.
    const sub = 4;
    for (let i = 1; i <= sub; i++) trail.push(keplerPos(orbitT - dt + (dt * i) / sub));
    trimTrail();
  }
  // The trail covers a tenth of the orbit's length, measured along the path, so it reads the same
  // whether the dot is racing past the head or drifting at the far end.
  const ORB_LEN = Math.PI * (3 * (ORB.a + ORB.b) - Math.sqrt((3 * ORB.a + ORB.b) * (ORB.a + 3 * ORB.b)));
  const TRAIL_LEN = ORB_LEN * 0.1;
  function trimTrail() {
    let len = 0, i = trail.length - 1;
    for (; i > 0; i--) { len += Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y); if (len >= TRAIL_LEN) break; }
    if (i > 0) trail.splice(0, i - 1);
  }
  function primeOrbit() { trail.length = 0; for (let i = 0; i < 2400; i++) trail.push(keplerPos(orbitT - (2400 - i) / 240)); trimTrail(); }

  /* ---------- Capsule field (WebGL2) ---------- */
  const canvas = document.getElementById("field");
  let gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  let glOK = false;
  // Any graphics failure falls back to the still pattern and says why, instead of leaving a black page.
  function fieldFail(reason) {
    glOK = false; root.classList.add("no-gl");
    const note = document.getElementById("fieldNote");
    if (note) { note.hidden = false; note.textContent = "Ink field unavailable: " + reason; }
    console.warn("Ink field unavailable:", reason);
  }
  // If the graphics card drops the context (sleep, GPU reset, too much load), show the still pattern
  // for the moment and bring the field back as soon as the browser restores it.
  let lostCount = 0;
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lostCount++; fieldFail("the graphics context was lost (" + lostCount + "), waiting for it to come back"); });
  canvas.addEventListener("webglcontextrestored", () => {
    glOK = initGL();
    if (!glOK) return;
    photoReady = false; uploadPhoto();
    root.classList.remove("no-gl");
    const note = document.getElementById("fieldNote"); if (note) { note.hidden = true; note.textContent = ""; }
    drawCount = 0; resize();
  });
  const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
  // The fragment shader in pieces. FRAG (one pass) is the original text exactly. Where the GPU can render to
  // float textures, the same per-capsule maths (dunes, flow, cursor pull) runs once per capsule into a small
  // texture (CELL_FRAG) and the per-pixel pass (PIX_FRAG) reads it back, so each capsule's numbers are worked
  // out once instead of for every one of its ~60-200 screen pixels. Same formulas, same inputs, same picture.
  const FRAG_HEAD = `#version 300 es
precision highp float; precision highp int;
out vec4 color;
uniform vec2 resolution; uniform vec2 cssSize; uniform float time; uniform float intensity;
uniform int mode; uniform float cell; uniform vec3 base; uniform vec3 capsule; uniform vec3 ink; uniform vec3 wall;
uniform vec4 touch[18];                        // x, y in CSS px, strength, reach: cursor, wake, resting memory, moon and its tide, meteor and its trail
uniform sampler2D photo; uniform vec4 pRect; uniform float pReveal; uniform vec3 tone0; uniform vec3 tone1;
float hash(vec2 p){ p=mod(p,289.); return fract((p.x*34.+1.)*p.x/289.+(p.y*71.+1.)*p.y/293.); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.57+noise(p*2.03+17.2)*.28+noise(p*4.11+41.7)*.15; }
float grainHash(vec2 p, uint seed){ uvec2 q=uvec2(ivec2(p)); uint h=(q.x*0x9e3779b9u)^(q.y*0x85ebca6bu)^seed;
  h=(h^(h>>16u))*0x7feb352du; h=(h^(h>>15u))*0x846ca68bu; h=h^(h>>16u); return float(h>>8u)/16777216.; }
float grainNoise(vec2 p, uint seed){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(grainHash(i,seed),grainHash(i+vec2(1.,0.),seed),f.x),mix(grainHash(i+vec2(0.,1.),seed),grainHash(i+vec2(1.,1.),seed),f.x),f.y); }
float dunesAt(vec2 pixel, float t){
  vec2 p=pixel/430.;
  vec2 warp=vec2(fbm(p*.74+vec2(t*.028,3.4)),fbm(p*.69+vec2(8.2,-t*.022)));
  float field=p.x*.78+p.y*.67+warp.x*2.2+warp.y*.9-t*.052;
  float wave=sin(field*3.5);
  float cw=(wave-.55)*5.; float crest=exp(-cw*cw);
  float broad=(fbm(p*.65+warp+vec2(t*.011,0.))-.5)*10.;
  return wave*5.5+crest*7.5+broad-3.5;
}
float fineAt(vec2 pixel, float t){
  vec2 p=pixel/430.;
  vec2 drift=vec2(sin(p.y*1.7+t*.13),cos(p.x*1.4+t*.11))*2.3;
  vec2 q=(pixel+drift)*.82;
  vec2 q2=vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8)*1.73+31.;
  vec2 q3=vec2(q.x*12./13.+q.y*5./13.,-q.x*5./13.+q.y*12./13.)*2.27+71.;
  return (grainNoise(q,11u)+grainNoise(q2,137u)+grainNoise(q3,719u)-1.5)*9.;
}
`;
  const FRAG_PIX_A = `void main(){
  vec2 frag=vec2(gl_FragCoord.x, resolution.y-gl_FragCoord.y);
  vec2 pixel=frag/resolution*cssSize;
  float t=time;
  if(mode==0){
    float value=clamp(44.+intensity*(dunesAt(pixel,t)+fineAt(pixel,t)),24.,60.);
    color=vec4(vec3(value/255.),1.); return;
  }
  // Capsules sit in offset rows, like a honeycomb of microcapsules.
  float row=floor(pixel.y/cell);
  vec2 sp=pixel; sp.x+=mod(row,2.)*.5*cell;
  vec2 cid=floor(sp/cell);
  vec2 local=(fract(sp/cell)-.5);            // -0.5..0.5 inside this capsule
  vec2 center=(cid+.5)*cell; center.x-=mod(row,2.)*.5*cell;
`;
  const FRAG_CELL_MATH = `  // How much ink this capsule holds, and which way the fluid is pushing it.
  float d0=dunesAt(center,t);
  float gx=dunesAt(center+vec2(cell,0.),t)-dunesAt(center-vec2(cell,0.),t);
  float gy=dunesAt(center+vec2(0.,cell),t)-dunesAt(center-vec2(0.,cell),t);
  vec2 flow=vec2(gx,gy); float fl=length(flow); flow=fl>1e-4?flow/fl:vec2(0.);
  float n=smoothstep(-9.,13.,intensity*d0);
  // The cursor behaves like an electrode: nearby capsules draw ink up and pool it toward the cursor.
  vec2 pull=vec2(0.); float lift=0.;
  for(int i=0;i<18;i++){
    vec4 tp=touch[i]; if(tp.z<.002) continue;
    vec2 dv=tp.xy-center; float d2=dot(dv,dv);
    float w=tp.z*exp(-d2/(2.*tp.w*tp.w));   // each point carries its own reach (cursor 25 px, moon 17 px)
    lift+=w; pull+=dv/(sqrt(d2)+1.)*w;
  }
  n=clamp(n+lift*.45,0.,1.);
  float charge=min(lift,1.);
  vec2 mixed=flow*(1.-min(lift,1.)*.6)+pull*1.; float ml=length(mixed); flow=ml>1e-4?mixed/ml:flow;
`;
  const FRAG_PIX_B = `  float ph=grainHash(cid+3.,29u)*6.2831;
  float wob=sin(t*1.7+ph)*.03;                 // each capsule breathes a little on its own clock
  float wallR=.46;
  float r=wallR*sqrt(clamp(n+wob,0.,1.));
  vec2 off=flow*(wallR-r)*.85;                 // ink pools against the wall it is pushed toward
  float aa=1.2/cell;
  float inkMask=smoothstep(r+aa,r-aa,length(local-off));
  float inCap=smoothstep(wallR+aa,wallR-aa,length(local));
  vec3 col=mix(wall,capsule,inCap);
  vec3 inkC=mix(ink,ink+(ink-capsule)*1.4,charge*.35);  // charged ink near the cursor reads a touch brighter
  col=mix(col,inkC,inkMask*inCap);
  // Fine paper tooth across everything.
  // Portrait: a solid photograph at its core that breaks into capsule-sized dots toward its edges,
  // so it melts into the field instead of ending at a line.
  if(pReveal>0.){
    vec2 puv=(pixel-pRect.xy)/pRect.zw;
    vec2 cuv=(center-pRect.xy)/pRect.zw;
    if(cuv.x>-.05&&cuv.x<1.05&&cuv.y>-.05&&cuv.y<1.05){
      // An even circle around the middle of the head: fully clear inside, fading softly outward
      // (distances measured in portrait widths, so the circle stays round on the 2:3 frame).
      const vec2 HEAD=vec2(.55,.29); const float R0=.37, R1=.62;
      float circP=1.-smoothstep(R0,R1,length((puv-HEAD)*vec2(1.,1.5)));
      float circC=1.-smoothstep(R0,R1,length((cuv-HEAD)*vec2(1.,1.5)));
      vec4 phc=texture(photo,clamp(puv,0.,1.));
      float inP=step(0.,puv.x)*step(puv.x,1.)*step(0.,puv.y)*step(puv.y,1.);
      float mP=phc.a*circP*inP;
      float mC=texture(photo,clamp(cuv,0.,1.)).a*circC;
      // The reveal grows outward from the face like ink developing.
      float grow=smoothstep(pReveal*1.25-.25,pReveal*1.25,length((cuv-vec2(.57,.32))*vec2(1.,.75))*1.6);
      grow=1.-grow;
      mP*=grow; mC*=grow;
      float lum=dot(phc.rgb,vec3(.299,.587,.114));
      vec3 duo=mix(tone0,tone1,smoothstep(.03,.97,lum));
      vec3 pcol=mix(duo,phc.rgb,.32);
      // Inside the circle the photo is whole. In the fading ring it also breaks into capsule dots
      // that shrink to nothing, so the edge dissolves into the ink rather than ending on a line.
      float ring=1.-circC;
      float core=mP;
      float rr=wallR*1.18*sqrt(clamp(mC*1.1+wob+charge*.3*step(.05,mC),0.,1.));
      float dotM=smoothstep(rr+aa,rr-aa,length(local))*step(.04,mC)*smoothstep(0.,.25,ring);
      // Toward the rim the dots take on the field's own ink colour, so the photo hands over to the
      // capsules instead of leaving a ring of hard dark (Paper) or bright (Charcoal) dots.
      vec3 dcol=mix(pcol,inkC,smoothstep(.15,.85,ring));
      col=mix(col,dcol,dotM*(1.-core));
      col=mix(col,pcol,core);
    }
  }
  float tooth=(grainHash(pixel*1.,401u)-.5)*.018;
  col+=tooth;
  color=vec4(col,1.);
}`;
  const FRAG = FRAG_HEAD + FRAG_PIX_A + FRAG_CELL_MATH + FRAG_PIX_B;
  const CELL_FRAG = FRAG_HEAD + `void main(){
  vec2 cid=floor(gl_FragCoord.xy); float row=cid.y; float t=time;
  vec2 center=(cid+.5)*cell; center.x-=mod(row,2.)*.5*cell;
` + FRAG_CELL_MATH + `  color=vec4(n,flow,charge);
}`;
  const PIX_FRAG = FRAG_HEAD.replace("uniform sampler2D photo;", "uniform highp sampler2D cells; uniform sampler2D photo;") + FRAG_PIX_A
    + `  vec4 cs=texelFetch(cells,ivec2(cid),0); float n=cs.x; vec2 flow=cs.yz; float charge=cs.w;
` + FRAG_PIX_B;
  let U = {}, UC = {}, elapsed = 0, lastDraw = -1e9;
  // Two-pass state: the per-capsule program, its float texture and framebuffer, and the texture's size.
  let progC = null, progP = null, cellTex = null, cellFB = null, cellW = 0, cellH = 0;
  function compile(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function link(fs) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(prog, 0, "a");
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    return prog;
  }
  // Two passes need float render targets (WebGL 2 with EXT_color_buffer_float, nearly every GPU). Without
  // them, or if anything about the two-pass setup fails, the original single pass draws the same field.
  // Review builds only: ?field=1 forces the single pass, for side-by-side checks.
  function initTwoPass() {
    if (/[?&]field=1(&|$)/.test(location.search) && !/(^|\.)dominiknagy\.dev$/.test(location.hostname)) return false;
    if (!gl.getExtension("EXT_color_buffer_float")) return false;
    try {
      const c = link(CELL_FRAG), p = link(PIX_FRAG);
      const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1, 1, 0, gl.RGBA, gl.FLOAT, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
      if (!ok) return false;
      progC = c; progP = p; cellTex = tex; cellFB = fb; cellW = cellH = 1;
      ["time", "intensity", "cell"].forEach(n => UC[n] = gl.getUniformLocation(c, n));
      UC.touch = gl.getUniformLocation(c, "touch[0]");
      return true;
    } catch (e) { gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return false; }
  }
  function initGL() {
    if (!gl) return false;
    try {
      progC = null; cellTex = null; cellFB = null;
      const prog = initTwoPass() ? progP : (progP = link(FRAG));
      gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      U = {};
      ["resolution", "cssSize", "time", "intensity", "mode", "cell", "base", "capsule", "ink", "wall", "photo", "pRect", "pReveal", "tone0", "tone1", "cells"].forEach(n => U[n] = gl.getUniformLocation(prog, n));
      U.touch = gl.getUniformLocation(prog, "touch[0]");
      return true;
    } catch (e) { fieldFail(String(e && e.message || e).slice(0, 300)); return false; }
  }
  glOK = initGL(); if (!gl) fieldFail("WebGL 2 is not available in this browser");
  let photoReady = false, photoT0 = 0;
  const photoReveal = () => reduce ? 1 : Math.min((performance.now() - photoT0) / 1800, 1);
  function uploadPhoto() {
    const img = document.getElementById("pfpImg");
    const upload = () => {
      if (!glOK) return;
      const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      photoReady = true; photoT0 = performance.now() + 250;
    };
    if (img.complete && img.naturalWidth) upload(); else img.addEventListener("load", upload, { once: true });
  }
  if (glOK) uploadPhoto();
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const FIELD = {
    charcoal: { capsule: "#272220", ink: "#3D332B", wall: "#1E1A17", tone0: "#17130F", tone1: "#F1EADF" },
    paper: { capsule: "#ECE5D9", ink: "#DACDB9", wall: "#E2D9CB", tone0: "#241F1B", tone1: "#F7F2EA" }
  };
  // Field colours glide between themes instead of snapping.
  let fieldCol = null, fieldFrom = null, fieldTo = null, fieldT0 = 0;
  const FIELD_MS = 700;
  function targetField() { const f = FIELD[state.mode]; return { capsule: hex(f.capsule), ink: hex(f.ink), wall: hex(f.wall), tone0: hex(f.tone0), tone1: hex(f.tone1) }; }
  function currentField(now) {
    if (!fieldCol) fieldCol = targetField();
    if (fieldTo) {
      const k = Math.min((now - fieldT0) / FIELD_MS, 1), e = 1 - Math.pow(1 - k, 3);
      for (const n of ["capsule", "ink", "wall", "tone0", "tone1"]) fieldCol[n] = fieldFrom[n].map((v, i) => v + (fieldTo[n][i] - v) * e);
      if (k >= 1) fieldTo = null;
    }
    return fieldCol;
  }
  function glideField() { if (!fieldCol || reduce) { fieldCol = targetField(); return; } fieldFrom = JSON.parse(JSON.stringify(fieldCol)); fieldTo = targetField(); fieldT0 = performance.now(); }
  let lastW = 0;
  function resize(e) {
    if (e && touch && innerWidth === lastW) return;
    lastW = innerWidth;
    if (glOK) {
      const d = Math.min(devicePixelRatio || 1, 2);  // full Retina sharpness so the portrait reads crisp
      canvas.width = Math.round(innerWidth * d); canvas.height = Math.round(innerHeight * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    }
    sizeOrbit(); drawOrbit(); sizeSky();
  }
  let drawCount = 0;
  function draw() {
    if (!glOK) return;
    try { drawField(); } catch (e) { fieldFail(String(e && e.message || e).slice(0, 300)); return; }
    // Sanity check once: the field never renders pure black, so pure black means the GPU produced nothing.
    if (++drawCount === 3) {
      const px = new Uint8Array(4);
      gl.readPixels(canvas.width >> 1, canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const err = gl.getError();
      if (err !== gl.NO_ERROR) fieldFail("graphics error " + err);
      else if (px[0] + px[1] + px[2] === 0) fieldFail("the graphics card returned an empty frame");
    }
  }
  function drawField() {
    const f = currentField(performance.now());
    const cell = innerWidth < 720 ? 7 : 7.5;
    if (progC) {
      // Pass 1: one texel per capsule. Columns cover the half-cell shift of odd rows, rows the full height.
      const w = Math.floor(innerWidth / cell) + 2, h = Math.floor(innerHeight / cell) + 2;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cellTex);
      if (w !== cellW || h !== cellH) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null); cellW = w; cellH = h; }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cellFB); gl.viewport(0, 0, w, h);
      gl.useProgram(progC);
      gl.uniform1f(UC.time, elapsed); gl.uniform1f(UC.intensity, 1.25); gl.uniform1f(UC.cell, cell);
      gl.uniform4fv(UC.touch, touchBuf);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(progP);
      gl.uniform1i(U.cells, 1);
    }
    gl.uniform2f(U.resolution, canvas.width, canvas.height);
    gl.uniform2f(U.cssSize, innerWidth, innerHeight);
    gl.uniform1f(U.time, elapsed);
    gl.uniform1f(U.intensity, 1.25);
    gl.uniform1i(U.mode, 1);
    gl.uniform1f(U.cell, cell);
    gl.uniform3f(U.capsule, ...f.capsule); gl.uniform3f(U.ink, ...f.ink); gl.uniform3f(U.wall, ...f.wall);
    gl.uniform4fv(U.touch, touchBuf);
    gl.uniform3f(U.tone0, ...f.tone0); gl.uniform3f(U.tone1, ...f.tone1);
    const pr = portraitEl.getBoundingClientRect();
    gl.uniform4f(U.pRect, pr.left, pr.top, pr.width, pr.height);
    gl.uniform1i(U.photo, 0);
    gl.uniform1f(U.pReveal, photoReady && !touch ? photoReveal() : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  let prev = performance.now();
  // Each part runs on its own, so a failure in one (reported in the footer) never stops the others.
  function safely(fn, ...args) { try { fn(...args); } catch (e) { reportError(e); } }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - prev) / 1000, 0.1); prev = now;
    if (!paused && !document.hidden) {
      const fps = 60;
      elapsed += dt * 0.85;
      safely(stepOrbit, dt);
      safely(stepPointer, dt, now);
      safely(stepMeteors, dt, now);
      safely(stepParallax, dt);
      if (now - lastDraw >= 1000 / fps - 1) { lastDraw = now; draw(); safely(drawOrbit); }
    } else if (fieldTo) { draw(); safely(drawOrbit); }
  }

  /* ---------- Cursor: electrode for the ink field, light and lean for the UI ---------- */
  // Checked live, so the cursor comes alive once a mouse shows up or the reduced-motion setting settles.
  const finePointer = () => !touch && !reduce;
  const touchBuf = new Float32Array(72);
  // Reach of each kind of point, in CSS px. Study 04 halved them; Dominik then asked for the cursor +25%
  // and the moon +50%. The tide is wider and softer than the moon itself.
  const REACH = { cursor: 25, wake: 25, memory: 27, dot: 17, tide: 24 };
  const tide = []; let tideT = 0;
  const ptr = { tx: -9999, ty: -9999, x: -9999, y: -9999, vx: 0, vy: 0, presence: 0, inside: false, wake: [], lastSample: 0, rest: null, restT: 0 };
  const dotPt = { x: -9999, y: -9999, on: 0 };
  function stepPointer(dt, now) {
    touchBuf.fill(0);
    // The orbit dot is a second, weaker hand in the field: capsules deepen in its wake and settle back.
    if (dotPt.on > 0) { touchBuf[36] = dotPt.x; touchBuf[37] = dotPt.y; touchBuf[38] = 0.5 * dotPt.on; touchBuf[39] = REACH.dot; }
    // The tide: behind the moon the ink stays lifted and sinks back slowly, like water after the moon has passed.
    if (dotPt.on > 0 && !paused && now - tideT > 220) { tide.unshift({ x: dotPt.x, y: dotPt.y, t: now }); tide.length = Math.min(tide.length, 4); tideT = now; }
    tide.forEach((p, i) => { const age = (now - p.t) / 1000, s = 0.34 * dotPt.on * Math.min(age / 0.35, 1) * Math.exp(-age / 1.5);
      touchBuf[40 + i * 4] = p.x; touchBuf[41 + i * 4] = p.y; touchBuf[42 + i * 4] = s; touchBuf[43 + i * 4] = REACH.tide; });
    if (!finePointer()) return;
    // Spring-follow the real cursor so the ink lags a little behind it, with weight.
    const k = 120, d = 18;
    if (ptr.x < -9000) { ptr.x = ptr.tx; ptr.y = ptr.ty; }
    // Small fixed substeps keep the spring stable even when frames arrive late.
    for (let left = dt; left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      ptr.vx += ((ptr.tx - ptr.x) * k - ptr.vx * d) * h; ptr.vy += ((ptr.ty - ptr.y) * k - ptr.vy * d) * h;
      ptr.x += ptr.vx * h; ptr.y += ptr.vy * h;
    }
    ptr.presence += ((ptr.inside ? 1 : 0) - ptr.presence) * Math.min(dt * 4, 1);
    const speed = Math.hypot(ptr.vx, ptr.vy);
    if (ptr.inside && now - ptr.lastSample > 70 && speed > 40) {
      ptr.wake.unshift({ x: ptr.x, y: ptr.y, t: now, s: Math.min(0.25 + speed / 1400, 0.85) });
      ptr.wake.length = Math.min(ptr.wake.length, 7); ptr.lastSample = now;
    }
    // Where the cursor rests, the ink stays a shade deeper for a few seconds after it leaves.
    if (ptr.inside && speed < 25) { if (!ptr.rest || Math.hypot(ptr.rest.x - ptr.x, ptr.rest.y - ptr.y) > 12) ptr.rest = { x: ptr.x, y: ptr.y, s: 0 }; ptr.rest.s = Math.min(ptr.rest.s + dt / 1.2, 1); ptr.restT = now; }
    touchBuf[0] = ptr.x; touchBuf[1] = ptr.y; touchBuf[2] = 0.8 * ptr.presence; touchBuf[3] = REACH.cursor;
    ptr.wake.forEach((w, i) => {
      const age = (now - w.t) / 1000;
      touchBuf[4 + i * 4] = w.x; touchBuf[5 + i * 4] = w.y; touchBuf[6 + i * 4] = w.s * Math.exp(-age / 0.7); touchBuf[7 + i * 4] = REACH.wake;
    });
    if (ptr.rest) {
      const s = 0.32 * ptr.rest.s * Math.exp(-(now - ptr.restT) / 2600);
      if (s < 0.004) ptr.rest = null; else { touchBuf[32] = ptr.rest.x; touchBuf[33] = ptr.rest.y; touchBuf[34] = s; touchBuf[35] = REACH.memory; }
    }
  }

  /* ---------- Meteors: rare, small, far away ----------
     A meteor crosses the sky between the ink field and the page, so it never covers text. It lives on a deep
     plane that scrolls at 15% of the page, lifts the capsules it passes over, and burns out in a few embers.
     Calm randomness: every meteor falls (never climbs), at a shallow 14–32° slope, left-to-right or right-to-left,
     starting somewhere in the upper half of the view. Only one at a time, about once a minute or two. */
  const sky = document.createElement("canvas"); sky.id = "sky"; sky.setAttribute("aria-hidden", "true");
  (canvas.nextSibling ? canvas.parentNode.insertBefore(sky, canvas.nextSibling) : canvas.parentNode.appendChild(sky));
  const sg = sky.getContext("2d");
  const DEPTH = 0.15;                       // the meteor plane scrolls at 15% of the page: far in the distance
  let meteor = null, embers = [], skyDirty = false, skyDpr = 1;
  let nextMeteor = performance.now() + 9000 + Math.random() * 6000;
  const mtrail = []; let mtrailT = 0;
  function sizeSky() {
    skyDpr = Math.min(devicePixelRatio || 1, 2);
    sky.width = Math.round(innerWidth * skyDpr); sky.height = Math.round(innerHeight * skyDpr);
    sg.setTransform(skyDpr, 0, 0, skyDpr, 0, 0); skyDirty = true;
  }
  sizeSky();
  function clearMeteors() { meteor = null; embers = []; mtrail.length = 0; sg.clearRect(0, 0, innerWidth, innerHeight); nextMeteor = performance.now() + 20000 + Math.random() * 40000; }
  function spawnMeteor(now) {
    const W = innerWidth, H = innerHeight, scale = Math.min(1, Math.max(0.6, W / 1100));
    const dir = Math.random() < 0.5 ? 1 : -1;
    const ang = (14 + Math.random() * 18) * Math.PI / 180;
    const len = (300 + Math.random() * 260) * scale;
    // Start where the whole path stays on screen: the far side of the view from where it is heading.
    const x0 = dir > 0 ? W * (0.06 + Math.random() * 0.45) : W * (0.49 + Math.random() * 0.45);
    const y0 = H * (0.06 + Math.random() * 0.4);
    const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const a3 = hx(css("--accent")), i3 = hx(css("--ink"));
    // Paler than the moon (pulled halfway toward the page ink), so the moon keeps the only full-strength orange.
    const col = a3.map((v, i) => Math.round(v + (i3[i] - v) * 0.5));
    meteor = { t0: now, dur: 1500 + Math.random() * 700, x0, y0, s0: scrollY, len, dx: Math.cos(ang) * dir, dy: Math.sin(ang), col, hist: [], burst: false };
  }
  const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  function meteorAt(m, t) {
    // Eases out: fast as it enters the air, slowing as it burns up. A slight sag gives it weight.
    const s = 1 - Math.pow(1 - t, 1.8), sag = 0.05 * m.len * t * t;
    const shift = -(scrollY - m.s0) * DEPTH + plx.x * -4;
    return { x: m.x0 + m.dx * m.len * s, y: m.y0 + m.dy * m.len * s + sag + shift };
  }
  function stepMeteors(dt, now) {
    if (reduce) return;
    if (!meteor && now > nextMeteor && !document.hidden) spawnMeteor(now);
    const drawing = meteor || embers.length || skyDirty;
    if (drawing) { sg.clearRect(0, 0, innerWidth, innerHeight); skyDirty = false; }
    let head = null, env = 0;
    if (meteor) {
      const m = meteor, t = (now - m.t0) / m.dur;
      if (t >= 1) { meteor = null; nextMeteor = now + 55000 + Math.random() * 65000; }
      else {
        head = meteorAt(m, t);
        // Fades in, brightens, flares once just before it burns out, then is gone.
        env = smooth(0, 0.18, t) * (1 - smooth(0.78, 1, t)) + 0.55 * Math.exp(-Math.pow((t - 0.8) / 0.05, 2));
        m.hist.unshift({ x: head.x, y: head.y, t: now, e: env }); while (m.hist.length && now - m.hist[m.hist.length - 1].t > 420) m.hist.pop();
        if (!m.burst && t > 0.82) {
          m.burst = true;
          for (let i = 0; i < 4; i++) { const sp = 30 + Math.random() * 40, a = Math.atan2(m.dy, m.dx) + (Math.random() - 0.5) * 1.1;
            embers.push({ x: head.x, y: head.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: now, life: 700 + Math.random() * 600, s0: scrollY, col: m.col }); }
        }
        // Tail: tapered segments behind the head, each fading with its age.
        const c = m.col.join(",");
        sg.lineCap = "round";
        for (let i = 1; i < m.hist.length; i++) {
          const p = m.hist[i - 1], q = m.hist[i], k = 1 - (now - q.t) / 420;
          if (k <= 0) break;
          sg.strokeStyle = `rgba(${c},${(0.75 * k * k * q.e).toFixed(3)})`; sg.lineWidth = 0.4 + 1.5 * k;
          sg.beginPath(); sg.moveTo(p.x, p.y); sg.lineTo(q.x, q.y); sg.stroke();
        }
        const g = sg.createRadialGradient(head.x, head.y, 0, head.x, head.y, 7);
        g.addColorStop(0, `rgba(${c},${(0.45 * env).toFixed(3)})`); g.addColorStop(1, `rgba(${c},0)`);
        sg.fillStyle = g; sg.beginPath(); sg.arc(head.x, head.y, 7, 0, Math.PI * 2); sg.fill();
        sg.fillStyle = `rgba(${c},${Math.min(1, env).toFixed(3)})`; sg.beginPath(); sg.arc(head.x, head.y, 1.5, 0, Math.PI * 2); sg.fill();
      }
    }
    embers = embers.filter(e => {
      const age = now - e.t; if (age > e.life) return false;
      e.vx *= Math.exp(-dt * 2.2); e.vy = e.vy * Math.exp(-dt * 2.2) + 26 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
      const k = 1 - age / e.life, y = e.y - (scrollY - e.s0) * DEPTH;
      sg.fillStyle = `rgba(${e.col.join(",")},${(0.7 * k * k).toFixed(3)})`; sg.beginPath(); sg.arc(e.x, y, 0.5 + 0.6 * k, 0, Math.PI * 2); sg.fill();
      return true;
    });
    // The ink rises under the meteor and sinks back behind it, like the moon's tide but quicker.
    if (head && now - mtrailT > 90) { mtrail.unshift({ x: head.x, y: head.y, t: now, s0: scrollY, e: env }); mtrail.length = Math.min(mtrail.length, 3); mtrailT = now; }
    if (head) { touchBuf[56] = head.x; touchBuf[57] = head.y; touchBuf[58] = 0.7 * Math.min(env, 1); touchBuf[59] = 13; }
    for (let i = 0; i < mtrail.length; i++) {
      const p = mtrail[i], age = (now - p.t) / 1000, s = 0.4 * p.e * Math.min(age / 0.2, 1) * Math.exp(-age / 0.9);
      if (s < 0.004) { mtrail.length = i; break; }
      touchBuf[60 + i * 4] = p.x; touchBuf[61 + i * 4] = p.y - (scrollY - p.s0) * DEPTH; touchBuf[62 + i * 4] = s; touchBuf[63 + i * 4] = 18;
    }
  }
  // Review builds only (not the live domain): press M to call a meteor on demand.
  if (!/(^|\.)dominiknagy\.dev$/.test(location.hostname)) addEventListener("keydown", e => { if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey && !paused && !reduce && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { meteor = null; spawnMeteor(performance.now()); } });
  // Parallax: cursor offset from the viewport centre, eased with a soft follow; scroll lag for the portrait.
  const plx = { x: 0, y: 0, sy: 0, set: "", settle: 0, settleV: 0, lastY: scrollY };
  // When scrolling stops, the portrait plane settles a few pixels on the spring with a small overshoot.
  addEventListener("scroll", () => { const y = scrollY; if (!touch && !reduce && !paused) plx.settleV += (y - plx.lastY) * 0.35; plx.lastY = y; }, { passive: true });
  function stepParallax(dt) {
    if (reduce) return;
    let tx = 0, ty = 0;
    if (finePointer() && ptr.inside && ptr.tx > -9000) { tx = (ptr.tx / innerWidth - 0.5) * 2; ty = (ptr.ty / innerHeight - 0.5) * 2; }
    const f = Math.min(dt * 3, 1);
    plx.x += (tx - plx.x) * f; plx.y += (ty - plx.y) * f;
    for (let left = dt; left > 0; left -= 1 / 240) { const h = Math.min(left, 1 / 240); plx.settleV += (-170 * plx.settle - 15 * plx.settleV) * h; plx.settle += plx.settleV * h; }
    plx.settle = Math.max(-14, Math.min(14, plx.settle));
    plx.sy = touch ? 0 : Math.min(scrollY, innerHeight) * 0.12 - plx.settle;
    const key = plx.x.toFixed(3) + plx.y.toFixed(3) + plx.sy.toFixed(1);
    if (key === plx.set) return; plx.set = key;
    root.style.setProperty("--plx", plx.x.toFixed(3)); root.style.setProperty("--ply", plx.y.toFixed(3)); root.style.setProperty("--sy", plx.sy.toFixed(1));
  }
  let tiltEl = null, magnetEl = null;
  function clearTilt() { if (!tiltEl) return; tiltEl.classList.remove("hovering", "tracking"); tiltEl.style.removeProperty("--rx"); tiltEl.style.removeProperty("--ry"); tiltEl = null; }
  function clearMagnet() { if (!magnetEl) return; magnetEl.classList.remove("tracking"); magnetEl.style.setProperty("--tx", "0px"); magnetEl.style.setProperty("--ty", "0px"); magnetEl = null; }
  let magnets = false;
  function addMagnets() { if (magnets) return; magnets = true; document.querySelectorAll(".chip, .tab, .hub > a, .hub > button").forEach(el => el.classList.add("magnet")); }
  // A real mouse moved on a device the media query called touch-only: switch to the desktop behaviour
  // (portrait in the field, orbit dot, cursor electrode) instead of ignoring the mouse for the whole visit.
  function adoptMouse() { touch = false; root.classList.remove("touch"); }
  if (finePointer()) addMagnets();
  {
    addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (touch && e.pointerType === "mouse") adoptMouse();
      ptr.tx = e.clientX; ptr.ty = e.clientY; ptr.inside = true;
      if (reduce) return;
      addMagnets();
      // Cards and link buttons tilt toward the cursor and carry a light where it sits.
      const t = null; // Tiles no longer tilt toward the cursor: their hover is the ink ripple alone.
      if (t !== tiltEl) { clearTilt(); tiltEl = t; if (t) t.classList.add("hovering", "tracking"); }
      if (t) {
        const r = t.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        const amt = 7;
        t.style.setProperty("--ry", ((px - 0.5) * amt).toFixed(2) + "deg");
        t.style.setProperty("--rx", (-(py - 0.5) * amt).toFixed(2) + "deg");
        t.style.setProperty("--mx", (e.clientX - r.left) + "px"); t.style.setProperty("--my", (e.clientY - r.top) + "px");
      }
      // Small controls lean toward the cursor, then spring back.
      const m = e.target.closest && e.target.closest(".magnet");
      if (m !== magnetEl) { clearMagnet(); magnetEl = m; if (m) m.classList.add("tracking"); }
      if (m) {
        const r = m.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        const big = m.parentElement && m.parentElement.classList.contains("hub"); // tiles follow the cursor a little further than chips
        m.style.setProperty("--tx", (dx * (big ? 5 : 3)).toFixed(1) + "px"); m.style.setProperty("--ty", (dy * (big ? 3 : 2)).toFixed(1) + "px");
      }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { ptr.inside = false; clearTilt(); clearMagnet(); });
    addEventListener("blur", () => { ptr.inside = false; });
  }

  /* ---------- Theme toggle and pause ---------- */
  const toggle = document.getElementById("themeToggle"), themeLabel = document.getElementById("themeLabel"), pauseBtn = document.getElementById("pause");
  function sync() {
    const paper = state.mode === "paper";
    toggle.setAttribute("aria-pressed", String(paper));
    toggle.setAttribute("aria-label", paper ? L.toCharcoal : L.toPaper);
    themeLabel.textContent = paper ? L.charcoal : L.paper;
    const pauseText = paused ? L.resume : L.pause;
    (document.getElementById("pauseLabel") || pauseBtn).textContent = pauseText;
    pauseBtn.setAttribute("aria-label", pauseText);
    pauseBtn.dataset.paused = String(paused);
    // Clips follow the same pause switch as the ink, and stay still for people who prefer reduced motion.
    document.querySelectorAll("video[data-loop]").forEach(v => { if (paused) v.pause(); else v.play().catch(() => {}); });
  }
  function apply() { root.dataset.mode = state.mode; resize(); sync(); save(); }
  // Keep the field sharp when the window changes size (rotation, desktop resizing). Height-only changes
  // on touch screens are the address bar sliding, which is ignored so the field never flickers.
  { let q = 0; addEventListener("resize", e => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { try { resize(e); } catch (err) { reportError(err); } }); }); }
  // Eclipse: the new theme spreads out from wherever the orbit dot is (or from the toggle when the dot is
  // off screen), on orbital timing. Without View Transitions it falls back to the 700 ms glide.
  toggle.addEventListener("click", () => {
    const next = state.mode === "paper" ? "charcoal" : "paper";
    const flip = () => { state.mode = next; root.dataset.mode = next; sync(); save(); };
    if (!document.startViewTransition || reduce) { state.mode = next; glideField(); root.dataset.mode = next; sync(); save(); drawOrbit(); return; }
    let cx, cy;
    if (dotPt.on && dotPt.y > 0 && dotPt.y < innerHeight) { cx = dotPt.x; cy = dotPt.y; }
    else { const b = toggle.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; }
    const rad = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
    root.classList.add("eclipsing");
    const vt = document.startViewTransition(() => { flip(); fieldCol = targetField(); fieldTo = null; draw(); safely(drawOrbit); });
    vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${rad}px at ${cx}px ${cy}px)`] }, { duration: 760, easing: "cubic-bezier(.65, 0, .35, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
    vt.finished.finally(() => root.classList.remove("eclipsing"));
  });
  pauseBtn.addEventListener("click", () => { paused = !paused; pausedByHand = true; clearMeteors(); sync(); });

  /* ---------- Waking up after a restored or background tab ---------- */
  // Follow the reduced-motion setting when it changes (or settles after a browser restart), unless the
  // visitor has pressed pause or play themselves.
  reduceQuery.addEventListener("change", () => {
    reduce = reduceQuery.matches;
    if (!pausedByHand) { paused = reduce; clearMeteors(); sync(); }
  });
  // A tab restored in the background can start with a zero-size window, no graphics context yet, or
  // clips the browser refused to play. When it becomes visible, check each and catch up.
  function wake() {
    if (document.hidden) return;
    if (reduceQuery.matches !== reduce) { reduce = reduceQuery.matches; if (!pausedByHand) { paused = reduce; clearMeteors(); } }
    if (!gl) { gl = canvas.getContext("webgl2", { antialias: false, alpha: false }); if (gl) { glOK = initGL(); if (glOK) { root.classList.remove("no-gl"); const n = document.getElementById("fieldNote"); if (n) { n.hidden = true; n.textContent = ""; } photoReady = false; uploadPhoto(); } } }
    const d = Math.min(devicePixelRatio || 1, 2);
    if (glOK && (canvas.width !== Math.round(innerWidth * d) || canvas.height !== Math.round(innerHeight * d))) resize();
    else if (innerWidth !== lastW) resize();
    prev = performance.now();
    sync();
  }
  document.addEventListener("visibilitychange", wake);
  addEventListener("pageshow", wake);
  addEventListener("focus", wake);

  /* ---------- Home-lab map ---------- */
  // One solar system, one camera. On phones the map starts from the desktop's side view and the camera
  // tilts up into place (transit easing) the first time it comes into view; then the labels settle in.
  // After that, every four seconds while the map is in view, the orange dot grows out of the MacBook as it
  // leaves, travels to the home PC with a short fading trail, and sinks into it; the PC answers with a small
  // arrive spring. The dot exists only in transit (orange only on moving things): between runs the MacBook is
  // an empty ring like the laptop and the arrow alone gives the direction. Nothing starts until the map has
  // finished inking in. Reduced motion or pause keeps everything at rest, with no dot.
  { const map = document.querySelector("[data-orbit-map]");
    if (map && "IntersectionObserver" in window) {
      const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      // The trip leaves a little sooner than the camera's easing, so the dot never seems to sit before it goes.
      const trip = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const place = (el, [x, y]) => { el.setAttribute("cx", x.toFixed(1)); el.setAttribute("cy", y.toFixed(1)); };
      const still = () => reduce || paused;
      const svgs = [...map.querySelectorAll("svg")].map(svg => {
        const m = svg.querySelector(".o-mover"), [a, b] = [m.dataset.from, m.dataset.to].map(v => v.split(",").map(Number));
        return { svg, m, a, b, r: +m.getAttribute("r"), trail: [...svg.querySelectorAll(".o-trail")], pc: svg.querySelector(".o-solid"), cam: JSON.parse(svg.dataset.cam), base: JSON.parse(svg.dataset.base), ready: !svg.classList.contains("orbit-tall") };
      });
      const shown = s => s.svg.getBoundingClientRect().width > 0;
      // Point the camera: move the orbits by matrix, and redraw the nodes, line and arrowhead at true size.
      const aim = (s, cam) => {
        const B = s.base, C = B.C, v = p => [cam.c[0] + cam.k * (p[0] - C[0]), cam.c[1] + cam.k * cam.t * (p[1] - C[1])];
        s.svg.querySelector(".o-scene").setAttribute("transform", `matrix(${cam.k} 0 0 ${cam.k * cam.t} ${cam.c[0] - cam.k * C[0]} ${cam.c[1] - cam.k * cam.t * C[1]})`);
        const mac = v(B.mac), pc = v(B.pc), lap = v(B.laptop);
        place(s.svg.querySelector('[data-node="mac"]'), mac); place(s.pc, pc); place(s.svg.querySelector('[data-node="laptop"]'), lap);
        const len = Math.hypot(pc[0] - mac[0], pc[1] - mac[1]), dx = (pc[0] - mac[0]) / len, dy = (pc[1] - mac[1]) / len, nx = -dy, ny = dx;
        const line = s.svg.querySelector(".o-line"); line.setAttribute("x1", mac[0]); line.setAttribute("y1", mac[1]); line.setAttribute("x2", pc[0] - dx * 13); line.setAttribute("y2", pc[1] - dy * 13);
        const tip = [pc[0] - dx * 22, pc[1] - dy * 22], bk = [tip[0] - dx * 9, tip[1] - dy * 9];
        s.svg.querySelector(".o-arrow").setAttribute("d", `M${bk[0] + nx * 5} ${bk[1] + ny * 5} L${tip[0]} ${tip[1]} L${bk[0] - nx * 5} ${bk[1] - ny * 5}`);
        place(s.m, mac); s.trail.forEach(t => place(t, mac));
        // The trip always runs between the nodes as they are drawn now, whatever the camera.
        s.a = mac; s.b = pc;
      };
      // The tilt starts from the desktop's side view, with the labels out of sight until the camera stops.
      const startCam = s => ({ k: s.svg.viewBox.baseVal.width / 720, t: 1, c: s.cam.c });
      const prime = s => { s.svg.querySelector(".o-labels").classList.add("settling"); aim(s, startCam(s)); };
      const settle = s => { aim(s, s.cam); s.svg.querySelector(".o-labels").classList.remove("settling"); s.ready = true; };
      const tilt = s => new Promise(done => {
        const end = s.cam, start = startCam(s), labels = s.svg.querySelector(".o-labels");
        labels.classList.add("settling"); aim(s, start);
        const t0 = performance.now(), dur = 1400;
        const step = now => {
          const p = still() ? 1 : ease(Math.min(1, (now - t0) / dur));
          aim(s, { k: start.k + (end.k - start.k) * p, t: start.t + (end.t - start.t) * p, c: end.c });
          if (p < 1) { requestAnimationFrame(step); return; }
          labels.classList.remove("settling"); s.ready = true; done();
        };
        requestAnimationFrame(step);
      });
      // At rest there is no dot: it waits, hidden, on the MacBook as drawn now.
      const rest = () => svgs.forEach(s => { place(s.m, s.a); s.m.style.opacity = 0; s.trail.forEach(t => t.style.opacity = 0); });
      // The map's own ink bloom (its section's mask) has to clear before anything moves; capped so a stalled
      // bloom can never hold the map still.
      const inked = () => new Promise(done => {
        const host = map.closest("[data-ink]") || map, t0 = performance.now();
        const look = now => { if ((!host.style.maskImage && !host.style.webkitMaskImage && !document.documentElement.classList.contains("ink-pending")) || now - t0 > 3000) done(); else requestAnimationFrame(look); };
        requestAnimationFrame(look);
      });
      let inView = false, running = false, timer = 0, tilting = false;
      const every = () => +(map.dataset.every || 4000);
      const run = () => {
        timer = 0;
        if (!inView || still()) { rest(); return; }
        const live = svgs.filter(s => s.ready);
        running = true;
        live.forEach(s => { s.m.setAttribute("r", 0); s.m.style.opacity = 1; });
        const t0 = performance.now(), dur = 1500, lag = [0.05, 0.1, 0.15], fade = [.5, .3, .15];
        const at = (s, k) => [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k];
        const step = now => {
          const t = Math.min(1, (now - t0) / dur);
          if (still()) { running = false; rest(); return; }
          live.forEach(s => {
            place(s.m, at(s, trip(t)));
            s.m.setAttribute("r", (s.r * Math.min(1, t / .14)).toFixed(2));   // grows out of the MacBook as it leaves
            s.trail.forEach((el, i) => { place(el, at(s, trip(Math.max(0, t - lag[i])))); el.style.opacity = t > 0 && t < 1 ? fade[i] * Math.min(1, t / lag[i]) : 0; });
          });
          if (t < 1) { requestAnimationFrame(step); return; }
          // Arrive: the dot sinks into the PC, which answers with a small spring; it is gone until the next run.
          live.forEach(s => { s.m.style.opacity = 0; s.pc.classList.remove("arrive"); void s.pc.getBBox(); s.pc.classList.add("arrive"); });
          setTimeout(() => { rest(); running = false; if (inView && !still()) timer = setTimeout(run, every() - dur); }, 700);
        };
        requestAnimationFrame(step);
      };
      let first = true;
      const begin = async () => {
        if (first) { first = false; tilting = true; await inked(); tilting = false; if (!inView) return; }
        const pending = svgs.filter(s => !s.ready && shown(s));
        if (pending.length && !still()) { tilting = true; await Promise.all(pending.map(tilt)); tilting = false; }
        svgs.forEach(s => { if (!s.ready && still()) settle(s); });
        if (inView && !running && !timer) timer = setTimeout(run, 300);
      };
      // Before the map is ever drawn, a view that will tilt is set to where the tilt begins, so the finished map
      // never shows first and then jumps back to start. With reduced motion or pause it is drawn finished.
      svgs.forEach(s => { if (!s.ready) { if (still()) s.ready = true; else prime(s); } });
      rest();
      new IntersectionObserver(es => {
        inView = es.some(e => e.isIntersecting);
        if (inView && !running && !timer && !tilting) begin();
        if (!inView && timer) { clearTimeout(timer); timer = 0; }
      }, { threshold: 0.4 }).observe(map.querySelector(".orbit-frame"));
      // Crossing the phone breakpoint while reading tilts the camera for the newly shown view.
      matchMedia("(max-width: 560px)").addEventListener("change", () => { if (inView && !tilting && !running) { clearTimeout(timer); timer = 0; begin(); } });
      // Pressing play again restarts the loop if the map is on screen.
      if (pauseBtn) pauseBtn.addEventListener("click", () => { if (inView && !running && !timer && !tilting && !still()) begin(); });
    } }

  primeOrbit();
  apply();
  requestAnimationFrame(loop);
  // Entrance: the ink blooms in, on a fresh load and after a cross-document view transition alike. Content
  // stays hidden from the first frame (head script) until the bloom has set its masks, so the finished page
  // never flashes first. pagereveal fires just before the first frame; the head script notes it if it came
  // before this script, so the bloom starts as early as it can.
  { let started = false;
    const enter = () => {
      if (started) return; started = true;
      // Coming back from a case study through "Back to all work", return to the exact spot the reader left. Otherwise,
      // arriving at a section link (#ops), land there. Both happen before the first frame, so the page doesn't show the
      // top and then jump, and the ink starts with what is on screen.
      try {
        const back = sessionStorage.getItem(RETURN_KEY) === here(location.pathname); sessionStorage.removeItem(RETURN_KEY);
        const y = back ? parseFloat(sessionStorage.getItem(SPOT_KEY + here(location.pathname))) : NaN;
        if (Number.isFinite(y)) scrollTo({ top: Math.min(y, document.documentElement.scrollHeight - innerHeight), behavior: "instant" });
        else { const tgt = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (tgt && scrollY < 1) tgt.scrollIntoView({ block: "start", behavior: "instant" }); }
      } catch (err) {}
      const vt = window.inkVT;
      if (vt && vt.ready) { inkGo = false; const go = () => { inkGo = true; }; vt.ready.then(go, go); setTimeout(go, 1500); }
      bloomAll(document.querySelector(".page"), 150, travellers());
      root.classList.remove("ink-pending");
    };
    if (root.dataset.revealed || !("onpagereveal" in window)) enter();
    else { addEventListener("pagereveal", e => { root.dataset.revealed = e.viewTransition ? "vt" : "1"; window.inkVT = e.viewTransition || null; enter(); }, { once: true }); setTimeout(enter, 1000); } }
})();

  // Show the frosted band only once the page has scrolled under the bar.
  { const bar = document.querySelector(".bar"); const onScroll = () => bar.classList.toggle("stuck", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true }); onScroll(); }

  // The name mark keeps orbiting: its dot sits at your reading position on Kepler timing, so the
  // signature stays with you after the hero. It moves only when you scroll.
  { const dot = document.getElementById("mkDot");
    if (dot) {
      const kepler = M => { let E = M; for (let i = 0; i < 6; i++) E -= (E - 0.42 * Math.sin(E) - M) / (1 - 0.42 * Math.cos(E)); return E; };
      const onScroll = () => { const max = Math.max(1, document.documentElement.scrollHeight - innerHeight); const p = Math.min(1, Math.max(0, scrollY / max)); const E = kepler(p * Math.PI * 2);
        dot.setAttribute("cx", (12 * Math.cos(E)).toFixed(2)); dot.setAttribute("cy", (6 * Math.sin(E)).toFixed(2)); };
      addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); onScroll();
    } }
