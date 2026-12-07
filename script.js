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
applyTheme(savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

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