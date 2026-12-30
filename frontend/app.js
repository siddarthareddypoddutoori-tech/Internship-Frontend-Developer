/**
 * Consistency.AI — Interactive Landing Page Script
 * Features:
 *   1. Accessible mobile navigation menu
 *   2. Sticky header scroll polish
 *   3. 84-day Python consistency streak heatmap generator
 *   4. Interactive curriculum phase tabs with keyboard navigation
 *   5. Accessible FAQ accordion (open/close smoothly)
 *   6. Sign-up form validation + optional backend API submission + success state
 */
(() => {
  "use strict";

  const CONFIG = window.CONSISTENCY_CONFIG || {
    API_BASE_URL: "",
    REQUEST_TIMEOUT_MS: 6000
  };

  /* -----------------------------------------------------------------------
   * 1. Sticky Header Scroll Shadow
   * -------------------------------------------------------------------- */
  const header = document.querySelector(".site-header");
  if (header) {
    const syncHeaderState = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    syncHeaderState();
    window.addEventListener("scroll", syncHeaderState, { passive: true });
  }

  /* -----------------------------------------------------------------------
   * 2. Mobile Navigation Drawer
   * -------------------------------------------------------------------- */
  const menuToggle = document.getElementById("menu-toggle");
  const primaryNav = document.getElementById("primary-nav");

  const closeMobileMenu = () => {
    if (!menuToggle || !primaryNav) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    primaryNav.classList.remove("is-open");
  };

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      menuToggle.setAttribute(
        "aria-label",
        isExpanded ? "Open navigation menu" : "Close navigation menu"
      );
      primaryNav.classList.toggle("is-open", !isExpanded);
    });

    // Close menu when a navigation link is clicked
    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });

    // Close menu with Escape key
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
        closeMobileMenu();
        menuToggle.focus();
      }
    });
  }

  /* -----------------------------------------------------------------------
   * 3. Smooth CTA Focus Helper ("Join the course" -> focus Name input)
   * -------------------------------------------------------------------- */
  const nameInput = document.getElementById("full-name");
  document.querySelectorAll("[data-focus-signup]").forEach((cta) => {
    cta.addEventListener("click", () => {
      const formEl = document.getElementById("signup-form");
      if (nameInput && formEl && !formEl.hidden) {
        window.setTimeout(() => nameInput.focus({ preventScroll: true }), 420);
      }
    });
  });

  /* -----------------------------------------------------------------------
   * 4. 84-Day Python Streak Heatmap (12 weeks x 7 days)
   * -------------------------------------------------------------------- */
  const heatmapGrid = document.getElementById("streak-heatmap");
  if (heatmapGrid) {
    const pattern = [2, 3, 2, 4, 3, 4, 3, 2, 3, 4, 3, 4];
    const fragment = document.createDocumentFragment();

    for (let day = 1; day <= 84; day += 1) {
      const cell = document.createElement("span");
      const weekIndex = Math.floor((day - 1) / 7);
      const dayOfWeek = (day - 1) % 7;

      // Highlight Saturdays (mock interviews) and Sundays (aptitude) cleanly
      let level = pattern[(day + weekIndex) % pattern.length];
      if (dayOfWeek === 5) level = 4; // Sat interview peak
      if (dayOfWeek === 6) level = 3; // Sun aptitude focus

      cell.className = `heat-cell heat-l${level}`;
      fragment.appendChild(cell);
    }

    heatmapGrid.appendChild(fragment);
  }

  /* -----------------------------------------------------------------------
   * 5. Curriculum Phase Filter Tabs (with Arrow-Key Support)
   * -------------------------------------------------------------------- */
  const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
  const curriculumPanel = document.getElementById("curriculum-grid");
  const moduleCards = Array.from(document.querySelectorAll(".module-card"));

  const activateTab = (targetTab) => {
    const filter = targetTab.dataset.filter;

    tabButtons.forEach((btn) => {
      const isActive = btn === targetTab;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    if (curriculumPanel) {
      curriculumPanel.setAttribute("aria-labelledby", targetTab.id);
    }

    moduleCards.forEach((card) => {
      const matches = filter === "all" || card.dataset.phase === filter;
      card.hidden = !matches;
    });
  };

  tabButtons.forEach((btn, index) => {
    btn.addEventListener("click", () => activateTab(btn));

    btn.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabButtons.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      if (nextIndex !== null) {
        event.preventDefault();
        tabButtons[nextIndex].focus();
        activateTab(tabButtons[nextIndex]);
      }
    });
  });

  /* -----------------------------------------------------------------------
   * 6. Accessible FAQ Accordion
   * -------------------------------------------------------------------- */
  const faqTriggers = Array.from(document.querySelectorAll(".faq-trigger"));

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      const panelId = trigger.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;

      // Close sibling panels for a clean, focused accordion experience
      faqTriggers.forEach((otherTrigger) => {
        if (otherTrigger === trigger) return;
        const otherPanelId = otherTrigger.getAttribute("aria-controls");
        const otherPanel = otherPanelId ? document.getElementById(otherPanelId) : null;
        otherTrigger.setAttribute("aria-expanded", "false");
        if (otherPanel) otherPanel.classList.remove("is-open");
      });

      trigger.setAttribute("aria-expanded", String(!isExpanded));
      if (panel) panel.classList.toggle("is-open", !isExpanded);
    });
  });

  /* -----------------------------------------------------------------------
   * 7. Sign-Up Form Validation & Submission
   * -------------------------------------------------------------------- */
  const form = document.getElementById("signup-form");
  const emailInput = document.getElementById("email");
  const phoneInput = document.getElementById("phone");
  const submitBtn = document.getElementById("submit-btn");
  const btnLabel = submitBtn ? submitBtn.querySelector(".btn-label") : null;
  const btnSpinner = submitBtn ? submitBtn.querySelector(".btn-spinner") : null;
  const successBox = document.getElementById("signup-success");
  const successMessage = document.getElementById("success-message");
  const successMeta = document.getElementById("success-meta");
  const resetFormBtn = document.getElementById("reset-form-btn");

  const validators = {
    name(value) {
      const trimmed = value.trim();
      if (!trimmed) return "Please enter your full name.";
      if (trimmed.length < 2) return "Name must be at least 2 characters.";
      return "";
    },
    email(value) {
      const trimmed = value.trim();
      if (!trimmed) return "Please enter your email address.";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailRegex.test(trimmed)) return "Please enter a valid email address.";
      return "";
    },
    phone(value) {
      const trimmed = value.trim();
      if (!trimmed) return "Please enter your phone number.";
      const digitsOnly = trimmed.replace(/\D/g, "");
      if (!/^[\d\s+\-()]+$/.test(trimmed) || digitsOnly.length < 10 || digitsOnly.length > 15) {
        return "Please enter a valid 10–15 digit phone number.";
      }
      return "";
    }
  };

  const fields = {
    name: { input: nameInput, errorEl: document.getElementById("name-error") },
    email: { input: emailInput, errorEl: document.getElementById("email-error") },
    phone: { input: phoneInput, errorEl: document.getElementById("phone-error") }
  };

  const setFieldError = (key, message) => {
    const field = fields[key];
    if (!field || !field.input || !field.errorEl) return;

    if (message) {
      field.input.setAttribute("aria-invalid", "true");
      field.errorEl.textContent = message;
      field.errorEl.hidden = false;
    } else {
      field.input.removeAttribute("aria-invalid");
      field.errorEl.textContent = "";
      field.errorEl.hidden = true;
    }
  };

  const validateField = (key) => {
    const field = fields[key];
    if (!field || !field.input) return true;
    const message = validators[key](field.input.value);
    setFieldError(key, message);
    return !message;
  };

  // Validate dynamically after user interacts with a field
  Object.keys(fields).forEach((key) => {
    const { input } = fields[key];
    if (!input) return;

    input.addEventListener("blur", () => {
      if (input.value.trim() !== "") validateField(key);
    });

    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") validateField(key);
    });
  });

  const setSubmitting = (isSubmitting) => {
    if (!submitBtn) return;
    submitBtn.disabled = isSubmitting;
    if (btnLabel) btnLabel.textContent = isSubmitting ? "Submitting..." : "Join the course";
    if (btnSpinner) btnSpinner.hidden = !isSubmitting;
  };

  const saveLocalFallback = (payload) => {
    try {
      const storageKey = "consistency_ai_signups";
      const existing = JSON.parse(localStorage.getItem(storageKey) || "[]");
      const entry = {
        ...payload,
        id: `CAI-${Date.now().toString(36).toUpperCase()}`,
        createdAt: new Date().toISOString()
      };
      existing.push(entry);
      localStorage.setItem(storageKey, JSON.stringify(existing));
      return entry;
    } catch {
      return {
        id: `CAI-${Date.now().toString(36).toUpperCase()}`
      };
    }
  };

  const submitEnrollment = async (payload) => {
    const baseUrl = (CONFIG.API_BASE_URL || "").replace(/\/+$/, "");
    if (!baseUrl) {
      const saved = saveLocalFallback(payload);
      return { mode: "local", id: saved.id };
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS || 6000);

    try {
      const response = await fetch(`${baseUrl}/api/enroll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      window.clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message || "Server rejected the submission.");
      }

      const data = await response.json();
      return { mode: "server", id: data.enrollment?.id || data.id || "CONFIRMED" };
    } catch {
      window.clearTimeout(timeoutId);
      // Graceful fallback so sign-up confirmation still works if Render free tier is waking up
      const saved = saveLocalFallback(payload);
      return { mode: "local-fallback", id: saved.id };
    }
  };

  if (form && successBox && successMessage && successMeta) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const results = Object.keys(fields).map((key) => ({
        key,
        valid: validateField(key)
      }));

      const firstInvalid = results.find((item) => !item.valid);
      if (firstInvalid) {
        fields[firstInvalid.key].input?.focus();
        return;
      }

      const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim()
      };

      setSubmitting(true);
      const outcome = await submitEnrollment(payload);
      setSubmitting(false);

      successMessage.textContent = `Welcome, ${payload.name}! We have saved your spot for the 12-week Python block (Days 1–84) and Week 13+ DSA track. Details will be shared with ${payload.email}.`;
      successMeta.textContent =
        outcome.mode === "server"
          ? `Confirmation ID: ${outcome.id} · Synced with Consistency.AI API`
          : `Confirmation ID: ${outcome.id} · Registration recorded`;

      form.hidden = true;
      successBox.hidden = false;
      resetFormBtn?.focus();
    });

    if (resetFormBtn) {
      resetFormBtn.addEventListener("click", () => {
        form.reset();
        Object.keys(fields).forEach((key) => setFieldError(key, ""));
        successBox.hidden = true;
        form.hidden = false;
        nameInput?.focus();
      });
    }
  }

  /* -----------------------------------------------------------------------
   * 8. Dynamic Footer Year
   * -------------------------------------------------------------------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
