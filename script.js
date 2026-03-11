/* ══════════════════════════════════════════════════════════════
   NIIU ENTERPRISE — script.js v3.0
   KEY FIX: Adds .js-ready to <body> BEFORE scroll-reveal runs,
   so content is always visible if JS is slow/blocked.
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  /* ── Step 1: Gate reveal animations behind JS ───────────────
     Without .js-ready, all .reveal elements are fully visible.
     This ensures content NEVER disappears due to JS failure.
  ─────────────────────────────────────────────────────────── */
  document.body.classList.add("js-ready");

  /* ── Cached refs ─────────────────────────────────────────── */
  const nav       = document.getElementById("nav");
  const hamburger = document.getElementById("hamburger");
  const form      = document.getElementById("bookingForm");
  const submitBtn = document.getElementById("submitBtn");
  const formStat  = document.getElementById("formStatus");
  const heroImg   = document.querySelector(".hero__img");
  const dateInput = document.getElementById("fd");

  /* ── Sticky nav ──────────────────────────────────────────── */
  function updateNav() {
    nav.classList.toggle("scrolled", window.scrollY > 28);
    highlightLinks();
  }
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  /* ── Active link highlight ───────────────────────────────── */
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav__link");
  const NAV_H    = 86; // nav height + buffer

  function highlightLinks() {
    let active = "";
    sections.forEach((s) => {
      if (window.scrollY + NAV_H >= s.offsetTop) active = s.id;
    });
    navLinks.forEach((a) => {
      a.classList.toggle("active", a.getAttribute("href") === "#" + active);
    });
  }

  /* ── Hamburger menu (Dynamic Creation) ──────────────────────────────────────── */
  let mobileNav = null;

  function closeMenu() {
    hamburger.classList.remove("open");
    hamburger.setAttribute("aria-expanded", "false");
    
    if (mobileNav) {
      mobileNav.classList.remove("open");
      mobileNav.setAttribute("aria-hidden", "true");
      
      // Remove from DOM when transition finishes
      setTimeout(() => {
        if (mobileNav && !hamburger.classList.contains("open")) {
          mobileNav.remove();
          mobileNav = null;
        }
      }, 400); // Wait for CSS transition (0.4s)
    }
  }

  function createMobileNav() {
    // Create the drawer div structure dynamically
    mobileNav = document.createElement("div");
    mobileNav.className = "nav__drawer";
    mobileNav.id = "mobileNav";
    mobileNav.setAttribute("aria-hidden", "true");

    // Copy links dynamically from the main nav
    const desktopLinks = document.querySelectorAll(".nav__links a");
    desktopLinks.forEach((origNode) => {
      const link = document.createElement("a");
      link.href = origNode.href;
      link.innerHTML = origNode.innerHTML; // Keeps nested elements if any
      
      // Copy appropriate styles
      if (origNode.classList.contains("btn")) {
        link.className = "btn btn--primary";
      } else {
        link.className = "drawer-link";
      }
      
      link.addEventListener("click", closeMenu);
      mobileNav.appendChild(link);
    });

    nav.appendChild(mobileNav);
    // Force browser to recalculate layout so the transition isn't skipped
    void mobileNav.offsetWidth; 
  }

  function toggleMenu(e) {
    if (e) e.stopPropagation();
    
    if (hamburger.classList.contains("open")) {
      closeMenu();
    } else {
      // Build the structure from scratch if it isn't in DOM
      if (!mobileNav) {
        createMobileNav();
      }
      
      hamburger.classList.add("open");
      hamburger.setAttribute("aria-expanded", "true");
      
      mobileNav.classList.add("open");
      mobileNav.setAttribute("aria-hidden", "false");
    }
  }

  hamburger.addEventListener("click", toggleMenu);

  document.addEventListener("click", (e) => { 
    if (!nav.contains(e.target) && hamburger.classList.contains("open")) {
      closeMenu(); 
    }
  });

  // Ensure menu closes on resize if switching to desktop view
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900 && hamburger.classList.contains("open")) {
      closeMenu();
    }
  });

  /* ── Scroll-reveal ─────────────────────────────────────────
     On mobile (<769px): mark everything visible immediately.
     On desktop: use IntersectionObserver for smooth reveals.
  ──────────────────────────────────────────────────────────*/
  const reveals = document.querySelectorAll(".reveal");

  function markAllVisible() {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  if (window.innerWidth < 769) {
    // Mobile: show everything instantly, no animation
    markAllVisible();
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("visible");
          observer.unobserve(e.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
    );
    reveals.forEach((el) => observer.observe(el));

    // Fallback: after 2s mark anything still invisible as visible
    setTimeout(() => markAllVisible(), 2000);
  }

  /* ── Hero image fallback ─────────────────────────────────── */
  if (heroImg) {
    // If image already failed (cached error)
    if (!heroImg.complete || heroImg.naturalWidth === 0) {
      heroImg.style.display = "none";
    }
  }

  /* ── Set min date = today ────────────────────────────────── */
  if (dateInput) {
    dateInput.min = new Date().toISOString().split("T")[0];
  }

  /* ── Form validation & submit ────────────────────────────── */
  if (!form) return;

  const rules = {
    fn: { el: () => document.getElementById("fn"), test: (v) => v.trim().length >= 2,           msg: "Please enter your full name." },
    fp: { el: () => document.getElementById("fp"), test: (v) => /^[\d\s\+\-]{7,}$/.test(v.trim()), msg: "Please enter a valid phone number." },
    fe: { el: () => document.getElementById("fe"), test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), msg: "Please enter a valid email." },
    fd: { el: () => document.getElementById("fd"), test: (v) => !!v,                            msg: "Please choose a date." },
  };

  function validateField(key) {
    const { el, test, msg } = rules[key];
    const input = el();
    if (!input) return true;
    const errEl = input.closest(".fld")?.querySelector(".ferr");
    const ok = test(input.value);
    if (errEl) errEl.textContent = ok ? "" : msg;
    input.style.borderColor = ok ? "" : "#ff8a80";
    return ok;
  }

  // Live validation on blur
  Object.keys(rules).forEach((k) => {
    const input = rules[k].el();
    if (!input) return;
    input.addEventListener("blur", () => validateField(k));
    input.addEventListener("input", () => {
      const errEl = input.closest(".fld")?.querySelector(".ferr");
      if (errEl?.textContent) validateField(k);
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const allValid = Object.keys(rules).map(validateField).every(Boolean);
    if (!allValid) {
      setStatus("⚠️ Please fix the errors above before submitting.", "warn");
      return;
    }

    // Loading state
    submitBtn.classList.add("loading");
    submitBtn.disabled = true;
    setStatus("", "");

    // Collect form data
    const name    = document.getElementById("fn")?.value.trim() || "there";
    const phone   = document.getElementById("fp")?.value.trim() || "";
    const email   = document.getElementById("fe")?.value.trim() || "";
    const date    = document.getElementById("fd")?.value || "";
    const service = document.getElementById("fs")?.value || "Not selected";
    const message = document.getElementById("fm")?.value.trim() || "No details provided";

    // Build WhatsApp message with all form data
    const waMsg = [
      `📋 *New Booking Request*`,
      `👤 Name: ${name}`,
      `📞 Phone: ${phone}`,
      `📧 Email: ${email}`,
      `📅 Preferred Date: ${fmtDate(date)}`,
      `🎨 Service: ${service}`,
      `📝 Details: ${message}`,
    ].join("%0A");

    const waUrl = `https://wa.me/2349050421537?text=${encodeURIComponent(waMsg)}`;

    // Brief delay so user sees loading feedback
    await pause(800);

    submitBtn.classList.remove("loading");
    submitBtn.disabled = false;
    form.reset();
    Object.keys(rules).forEach((k) => {
      const input = rules[k].el();
      if (input) input.style.borderColor = "";
    });

    setStatus(`✅ Redirecting to WhatsApp, ${name}! Complete your booking there.`, "ok");

    // Open WhatsApp in new tab with all form data
    setTimeout(() => {
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }, 400);
  });

  function setStatus(txt, type) {
    formStat.textContent = txt;
    formStat.style.color = type === "warn" ? "#ff8a80" : "rgba(255,255,255,.85)";
  }

  function pause(ms) { return new Promise((r) => setTimeout(r, ms)); }

  function fmtDate(s) {
    const d = new Date(s + "T00:00:00");
    return isNaN(d) ? s : d.toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
  }

})();
