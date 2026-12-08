// ---------- Footer year ----------
document.getElementById("year").textContent = new Date().getFullYear();

// ---------- Theme toggle (remembers choice) ----------
const root = document.documentElement;
const themeBtn = document.getElementById("themeToggle");

function applyTheme(theme) {
  root.setAttribute("data-theme", theme);
  const dark = theme === "dark";
  themeBtn.setAttribute("aria-pressed", String(dark));
  themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
}

let savedTheme = null;
try { savedTheme = localStorage.getItem("theme"); } catch (e) {}
applyTheme(savedTheme || "dark"); // dark navy is the default

themeBtn.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) {}
});

// ---------- Mobile menu ----------
const nav = document.getElementById("nav");
const menuBtn = document.getElementById("menuToggle");

function setMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

// ---------- Highlight current section in nav ----------
const links = [...nav.querySelectorAll("a")];
const sections = links.map(a => document.querySelector(a.getAttribute("href")));

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id));
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
sections.forEach(s => s && observer.observe(s));

// ---------- Project filter ----------
const filterButtons = document.querySelectorAll(".filter");
const projects = document.querySelectorAll(".project");

filterButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const choice = btn.dataset.filter;
    filterButtons.forEach(b => {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    projects.forEach(p => {
      p.hidden = !(choice === "all" || p.dataset.category === choice);
    });
  });
});

// ---------- Contact form validation ----------
const form = document.getElementById("contactForm");
const statusEl = document.getElementById("formStatus");

function setError(id, message) {
  const input = document.getElementById(id);
  document.getElementById(id + "Error").textContent = message;
  input.closest(".field").classList.toggle("invalid", Boolean(message));
  input.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}

function validate() {
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const message = form.message.value.trim();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const results = [
    setError("name", name ? "" : "Enter your name."),
    setError("email", !email ? "Enter your email." : emailOk ? "" : "Enter a valid email, like name@example.com."),
    setError("message", message.length >= 10 ? "" : "Write a message of at least 10 characters.")
  ];
  return results.every(Boolean);
}

form.addEventListener("submit", e => {
  e.preventDefault();
  statusEl.textContent = "";
  if (!validate()) return;

  // No backend yet, so open the visitor's email app with the message filled in.
  // TODO: replace with your real email address.
  const to = "supriyaravi783@gmail.com";
  const subject = encodeURIComponent("Portfolio message from " + form.name.value.trim());
  const body = encodeURIComponent(form.message.value.trim() + "\n\n" + form.name.value.trim() + "\n" + form.email.value.trim());
  window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;

  statusEl.textContent = "Opening your email app to send the message.";
  form.reset();
});

["name", "email", "message"].forEach(id =>
  document.getElementById(id).addEventListener("input", () => setError(id, ""))
);


// =========================================================
// 3D animated background (plain canvas, no library needed)
// Flying stars + slowly rotating wireframe shapes, with
// mouse and scroll parallax. Only drawn in the dark theme.
// =========================================================
(function () {
  const canvas = document.createElement("canvas");
  canvas.id = "bg3d";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = window.innerWidth < 700;
  let W = 0, H = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", () => { resize(); if (reduceMotion) draw(0); });

  // camera follows the mouse and the scroll position
  const mouse = { x: 0, y: 0 };
  const cam = { x: 0, y: 0 };
  let scrollP = 0;
  window.addEventListener("mousemove", e => {
    mouse.x = e.clientX / W - 0.5;
    mouse.y = e.clientY / H - 0.5;
  });
  function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollP = max > 0 ? window.scrollY / max : 0;
    if (reduceMotion) draw(0);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ----- stars -----
  const COLORS = ["#7dd3fc", "#a5b4fc", "#f9a8d4", "#ffffff", "#5eead4"];
  const FAR = 14, NEAR = 0.5;
  const stars = [];
  function spawn(s, initial) {
    s.x = (Math.random() - 0.5) * 18;
    s.y = cam.y + (Math.random() - 0.5) * 12;
    s.z = initial ? NEAR + Math.random() * (FAR - NEAR) : FAR;
    s.c = COLORS[(Math.random() * COLORS.length) | 0];
    s.r = Math.random() * 1.2 + 0.6;
  }
  for (let i = 0; i < (isSmall ? 110 : 220); i++) {
    const s = {};
    spawn(s, true);
    stars.push(s);
  }

  // ----- wireframe shapes -----
  function build(verts) {
    let min = Infinity;
    for (let i = 0; i < verts.length; i++)
      for (let j = i + 1; j < verts.length; j++) min = Math.min(min, dist(verts[i], verts[j]));
    const edges = [];
    for (let i = 0; i < verts.length; i++)
      for (let j = i + 1; j < verts.length; j++)
        if (dist(verts[i], verts[j]) < min * 1.01) edges.push([i, j]);
    return { verts, edges };
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }

  const phi = (1 + Math.sqrt(5)) / 2;
  const SHAPES = {
    cube: build([[1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]]),
    octa: build([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]),
    tetra: build([[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]),
    ico: build([[0,1,phi],[0,1,-phi],[0,-1,phi],[0,-1,-phi],[1,phi,0],[1,-phi,0],[-1,phi,0],[-1,-phi,0],[phi,0,1],[phi,0,-1],[-phi,0,1],[-phi,0,-1]])
  };

  // x, y, z are world positions; y spreads down the page so shapes slide by as you scroll
  const objects = [
    { s: SHAPES.ico,   x: -3.6, y: 0.4,  z: 6.0, size: 1.1, color: "#38bdf8", sp: 0.30 },
    { s: SHAPES.cube,  x:  3.7, y: 1.8,  z: 7.0, size: 0.9, color: "#a78bfa", sp: 0.40 },
    { s: SHAPES.octa,  x: -3.4, y: 3.8,  z: 6.5, size: 1.2, color: "#f472b6", sp: 0.35 },
    { s: SHAPES.tetra, x:  3.5, y: 5.6,  z: 6.0, size: 1.1, color: "#2dd4bf", sp: 0.45 },
    { s: SHAPES.ico,   x: -3.7, y: 7.4,  z: 7.0, size: 1.0, color: "#fb923c", sp: 0.30 },
    { s: SHAPES.cube,  x:  3.6, y: 9.2,  z: 6.5, size: 1.1, color: "#38bdf8", sp: 0.38 },
    { s: SHAPES.octa,  x: -3.4, y: 11.0, z: 6.0, size: 1.0, color: "#a78bfa", sp: 0.42 }
  ];
  objects.forEach(o => { o.rx = Math.random() * 6; o.ry = Math.random() * 6; o.rz = Math.random() * 6; });

  function rotate(p, rx, ry, rz) {
    let [x, y, z] = p, t;
    t = y * Math.cos(rx) - z * Math.sin(rx); z = y * Math.sin(rx) + z * Math.cos(rx); y = t;
    t = x * Math.cos(ry) + z * Math.sin(ry); z = -x * Math.sin(ry) + z * Math.cos(ry); x = t;
    t = x * Math.cos(rz) - y * Math.sin(rz); y = x * Math.sin(rz) + y * Math.cos(rz); x = t;
    return [x, y, z];
  }

  const root = document.documentElement;
  let last = performance.now();

  function draw(dt) {
    const f = H * 0.9;
    ctx.clearRect(0, 0, W, H);

    cam.x += (mouse.x * 1.4 - cam.x) * 0.06;
    cam.y += (scrollP * 11 + mouse.y * 0.9 - cam.y) * 0.06;

    // stars fly toward the viewer
    for (const s of stars) {
      s.z -= dt * 0.9;
      if (s.z < NEAR) spawn(s, false);
      const px = W / 2 + ((s.x - cam.x) * f) / s.z;
      const py = H / 2 + ((s.y - cam.y) * f) / s.z;
      if (px < -10 || px > W + 10 || py < -10 || py > H + 10) continue;
      ctx.globalAlpha = Math.min(1, (FAR - s.z) / (FAR * 0.6)) * 0.9;
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.arc(px, py, Math.min(4, Math.max(0.5, (s.r * 6) / s.z)), 0, Math.PI * 2);
      ctx.fill();
    }

    // rotating wireframe shapes
    const aspect = Math.min(1, W / H / 1.6);
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 14;
    for (const o of objects) {
      o.rx += dt * o.sp; o.ry += dt * o.sp * 1.3; o.rz += dt * o.sp * 0.6;
      const pts = o.s.verts.map(v => {
        const r = rotate(v, o.rx, o.ry, o.rz);
        const x = o.x * aspect + r[0] * o.size - cam.x;
        const y = o.y + r[1] * o.size - cam.y;
        const z = o.z + r[2] * o.size;
        return [W / 2 + (x * f) / z, H / 2 + (y * f) / z];
      });
      ctx.strokeStyle = o.color;
      ctx.shadowColor = o.color;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      for (const [a, b] of o.s.edges) {
        ctx.moveTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[b][0], pts[b][1]);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (root.getAttribute("data-theme") !== "light") draw(dt);
    requestAnimationFrame(frame);
  }
  if (reduceMotion) draw(0); else requestAnimationFrame(frame);
})();

// =========================================================
// 3D tilt on cards (mouse devices only)
// =========================================================
(function () {
  if (!window.matchMedia("(hover: hover)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.querySelectorAll(".project, .skill-group, .timeline li, .facts li, .now").forEach(el => {
    el.addEventListener("mousemove", e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform =
        "perspective(700px) rotateX(" + (-py * 10).toFixed(2) + "deg) rotateY(" + (px * 10).toFixed(2) + "deg) translateZ(8px)";
    });
    el.addEventListener("mouseleave", () => { el.style.transform = ""; });
  });
})();
