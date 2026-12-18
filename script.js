/* ==========================================================================
   Curioniz — STEM & Robotics for Grades 4–9
   script.js
   --------------------------------------------------------------------------
   1. Google Apps Script endpoint + inquiry form (fetch POST, loading/success/error)
   2. Workshop tabs (01–04, counter, Prev/Next, keyboard arrows, 220ms fade)
   3. Grade-wise learning track tabs
   4. FAQ accordion (one answer open at a time)
   5. Program CTA pre-selection in the inquiry form
   6. Scroll reveal (IntersectionObserver, 14px upward fade, 50ms stagger)
   7. Logo image fallback and dynamic copyright year
   ========================================================================== */

/* Google Apps Script Web App URL (Deploy > New deployment > Web app, access: Anyone).
   The form sends a POST request with a JSON string body and Content-Type
   "text/plain;charset=utf-8" (a "simple" CORS request, so no preflight is needed).
   Expected JSON payload: { name, school, program, email, phone, notes } */
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzXTJLTDwbAYBJfFoJJFankRENrpikSYgKLyZrd9PKQnURA5J6tH7RtpZYFyxnY3oGACA/exec";

/* --------------------------------------------------------------------------
   1. Inquiry form
   -------------------------------------------------------------------------- */
function initInquiryForm() {
  const form = document.getElementById("inquiryForm");
  if (!form) return;

  const submitBtn = document.getElementById("submitBtn");
  const statusEl = document.getElementById("status");
  if (!submitBtn || !statusEl) return;

  const originalBtnText = submitBtn.textContent;
  const fields = {
    name: form.elements.namedItem("name"),
    school: form.elements.namedItem("school"),
    program: form.elements.namedItem("program"),
    email: form.elements.namedItem("email"),
    phone: form.elements.namedItem("phone"),
    notes: form.elements.namedItem("notes"),
  };
  const requiredFields = [fields.name, fields.school, fields.program, fields.email, fields.phone].filter(Boolean);
  let isSubmitting = false;

  function setStatus(state, message) {
    statusEl.className = state ? "status show " + state : "status";
    statusEl.textContent = message || "";
  }

  // Clear custom validity as soon as the visitor edits a field.
  requiredFields.forEach(function (field) {
    field.addEventListener("input", function () { field.setCustomValidity(""); });
    field.addEventListener("change", function () { field.setCustomValidity(""); });
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (isSubmitting) return;

    // Native `required` accepts spaces, so reject whitespace-only values explicitly.
    requiredFields.forEach(function (field) {
      const whitespaceOnly = field.value.trim() === "" && field.value !== "";
      field.setCustomValidity(whitespaceOnly ? "Please enter a valid value." : "");
    });

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const payload = {
      name: fields.name.value.trim(),
      school: fields.school.value.trim(),
      program: fields.program.value,
      email: fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      notes: fields.notes ? fields.notes.value.trim() : "",
    };

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.setAttribute("aria-busy", "true");
    submitBtn.textContent = "Submitting…";
    setStatus("loading", "Sending your inquiry…");

    try {
      const response = await fetch(SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Request failed with status " + response.status);
      }

      // Apps Script endpoints often reply with { success: false, error: "..." }.
      let data = null;
      try { data = await response.json(); } catch (_) { /* non-JSON success response */ }
      if (data && data.success === false) {
        throw new Error(data.error || "Submission was rejected.");
      }

      form.reset();
      requiredFields.forEach(function (field) { field.setCustomValidity(""); });
      setStatus("success", "Thank you! Our partnership team will contact you shortly.");
    } catch (_) {
      setStatus("error", "Something went wrong. Please check your connection and try again, or call +91 80722 87372 or email curionizinnovations@gmail.com.");
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.removeAttribute("aria-busy");
      submitBtn.textContent = originalBtnText;
    }
  });
}

/* --------------------------------------------------------------------------
   2. Workshop tabs
   -------------------------------------------------------------------------- */
function initWorkshopTabs() {
  const root = document.querySelector("[data-workshop]");
  if (!root) return;

  const tablist = root.querySelector(".workshop-tabs");
  const tabs = Array.from(root.querySelectorAll(".workshop-tab"));
  const panels = Array.from(root.querySelectorAll(".workshop-panel"));
  const currentEl = root.querySelector("[data-workshop-current]");
  const prevBtn = root.querySelector("[data-workshop-prev]");
  const nextBtn = root.querySelector("[data-workshop-next]");
  if (!tablist || !tabs.length || tabs.length !== panels.length) return;

  let index = 0;

  function activate(nextIndex, shouldFocus) {
    index = ((nextIndex % tabs.length) + tabs.length) % tabs.length;

    tabs.forEach(function (tab, i) {
      const active = i === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && shouldFocus) tab.focus();
    });

    panels.forEach(function (panel) {
      panel.classList.remove("is-active");
      panel.hidden = true;
    });

    const activePanel = panels[index];
    if (activePanel) {
      activePanel.hidden = false;
      void activePanel.offsetWidth; // restart the 220ms fade
      activePanel.classList.add("is-active");
    }

    if (currentEl) currentEl.textContent = String(index + 1).padStart(2, "0");
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { activate(i, false); });
  });

  tablist.addEventListener("keydown", function (event) {
    let target = null;
    if (event.key === "ArrowRight") target = index + 1;
    else if (event.key === "ArrowLeft") target = index - 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = tabs.length - 1;
    if (target === null) return;
    event.preventDefault();
    activate(target, true);
  });

  if (prevBtn) prevBtn.addEventListener("click", function () { activate(index - 1, false); });
  if (nextBtn) nextBtn.addEventListener("click", function () { activate(index + 1, false); });

  activate(0, false);
}

/* --------------------------------------------------------------------------
   3. Grade-wise learning track
   -------------------------------------------------------------------------- */
function initGradeTabs() {
  const root = document.querySelector("[data-grade-track]");
  if (!root) return;

  const tablist = root.querySelector(".grade-tabs");
  const tabs = Array.from(root.querySelectorAll(".grade-tab"));
  const panels = Array.from(root.querySelectorAll(".grade-panel"));
  if (!tablist || !tabs.length || tabs.length !== panels.length) return;

  let index = 0;

  function activate(nextIndex, shouldFocus) {
    index = ((nextIndex % tabs.length) + tabs.length) % tabs.length;

    tabs.forEach(function (tab, i) {
      const active = i === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && shouldFocus) tab.focus();
    });

    panels.forEach(function (panel) {
      panel.classList.remove("is-active");
      panel.hidden = true;
    });

    const activePanel = panels[index];
    if (activePanel) {
      activePanel.hidden = false;
      void activePanel.offsetWidth; // restart the 220ms fade
      activePanel.classList.add("is-active");
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { activate(i, false); });
  });

  tablist.addEventListener("keydown", function (event) {
    let target = null;
    if (event.key === "ArrowRight") target = index + 1;
    else if (event.key === "ArrowLeft") target = index - 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = tabs.length - 1;
    if (target === null) return;
    event.preventDefault();
    activate(target, true);
  });

  activate(0, false);
}

/* --------------------------------------------------------------------------
   4. FAQ accordion (one answer open at a time)
   -------------------------------------------------------------------------- */
function initFaq() {
  const items = Array.from(document.querySelectorAll(".faq-item"));
  if (!items.length) return;

  function setOpen(item, open) {
    item.classList.toggle("open", open);
    const button = item.querySelector(".faq-q");
    const icon = item.querySelector(".faq-icon");
    if (button) button.setAttribute("aria-expanded", String(open));
    if (icon) icon.textContent = open ? "−" : "+";
  }

  items.forEach(function (item) {
    const button = item.querySelector(".faq-q");
    if (!button) return;
    button.addEventListener("click", function () {
      const wasOpen = item.classList.contains("open");
      items.forEach(function (other) {
        setOpen(other, other === item ? !wasOpen : false);
      });
    });
  });
}

/* --------------------------------------------------------------------------
   5. Program CTA pre-selection
   -------------------------------------------------------------------------- */
function initProgramPreselect() {
  const select = document.getElementById("program");
  const links = Array.from(document.querySelectorAll("[data-program-select]"));
  if (!select || !links.length) return;

  links.forEach(function (link) {
    link.addEventListener("click", function () {
      const program = link.getAttribute("data-program-select");
      if (!program) return;
      select.value = program;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      window.setTimeout(function () {
        try { select.focus({ preventScroll: true }); } catch (_) { select.focus(); }
      }, 0);
    });
  });
}

/* --------------------------------------------------------------------------
   6. Scroll reveal — IntersectionObserver, opacity + transform only.
      Cards in the same visual row are staggered by at most 50ms.
   -------------------------------------------------------------------------- */
function initScrollReveal() {
  const elements = Array.from(document.querySelectorAll(".reveal"));
  if (!elements.length) return;

  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function clearReveal(el) {
    el.classList.remove("reveal", "is-visible");
    el.style.removeProperty("--reveal-delay");
  }

  if (reduceMotionQuery.matches || !("IntersectionObserver" in window)) {
    elements.forEach(clearReveal);
    return;
  }

  const STAGGER_MS = 50;
  const MAX_STAGGER_MS = 100;
  const FALLBACK_BUFFER_MS = 650;

  function getStaggerDelay(el) {
    if (!el.parentElement) return 0;
    let rowPosition = 0;
    let sibling = el.previousElementSibling;
    while (sibling) {
      if (sibling.classList.contains("reveal") && Math.abs(sibling.offsetTop - el.offsetTop) <= 2) {
        rowPosition += 1;
      }
      sibling = sibling.previousElementSibling;
    }
    return Math.min(rowPosition * STAGGER_MS, MAX_STAGGER_MS);
  }

  function revealElement(el) {
    const delay = getStaggerDelay(el);
    if (delay > 0) el.style.setProperty("--reveal-delay", delay + "ms");
    el.classList.add("is-visible");

    window.setTimeout(function () {
      clearReveal(el); // hand layout back to the stylesheet and remove inline delay
    }, 450 + delay + FALLBACK_BUFFER_MS);
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      revealElement(entry.target);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

  elements.forEach(function (el) { observer.observe(el); });

  if (typeof reduceMotionQuery.addEventListener === "function") {
    reduceMotionQuery.addEventListener("change", function (event) {
      if (!event.matches) return;
      observer.disconnect();
      elements.forEach(clearReveal);
    });
  }
}

/* --------------------------------------------------------------------------
   7. Logo fallback and copyright year
   -------------------------------------------------------------------------- */
function initLogoFallback() {
  Array.from(document.querySelectorAll(".brand-img")).forEach(function (img) {
    function showFallback() {
      const brand = img.closest(".brand");
      if (brand) brand.classList.add("brand--fallback");
    }
    img.addEventListener("error", showFallback, { once: true });
    if (img.complete && img.naturalWidth === 0) showFallback();
  });
}

function initCopyrightYear() {
  const year = String(new Date().getFullYear());
  Array.from(document.querySelectorAll("[data-current-year]")).forEach(function (el) {
    el.textContent = year;
  });
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */
function initCurioniz() {
  initInquiryForm();
  initWorkshopTabs();
  initGradeTabs();
  initFaq();
  initProgramPreselect();
  initScrollReveal();
  initLogoFallback();
  initCopyrightYear();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCurioniz);
} else {
  initCurioniz();
}
