// Page guidance is kept separate from story content and saved-record logic.
const TOUR_VIEWS = new Set(["home", "question", "free", "saved"]);

const step = (targets, title, copy) => ({
  targets: Array.isArray(targets) ? targets : [targets],
  title,
  copy,
});

// Build the short, page-specific copy from the actual required-answer counts.
export function guideSteps(view, context = {}) {
  if (view === "home") return [
    step("#app .paths", "Start with any category", "Choose any of the five categories. There is no fixed order."),
    step("#app .secondary-entry .link", "Try free writing", "Write your own story brief instead of answering questions."),
    step('#main-navigation [data-view="saved"]', "Find your saved work", "Revisit drafts and completed stories here."),
  ];
  if (view === "question") {
    const total = context.overall.total;
    const { total: required, completed, remaining } = context.category;
    const categoryCopy = remaining
      ? `You have answered ${completed} / ${required}. Finish ${remaining} more, then explore further or switch categories.`
      : "Core answers complete. Explore further or switch categories.";
    return [
      step("#app .required-progress", `Complete ${total} core answers`, `Answer all ${total} core questions to generate a story. Follow-ups are optional.`),
      step(["#app .category-minimum", "#app .sidebar button.active"], `This category: ${required} core answers`, categoryCopy),
      step("#app .question-card .tools", "Browse and return", "Next and Previous browse ideas. Current selection returns to your chosen option."),
      step('#app .workspace-head [data-view="review"]', "Review your story map", "Review or revise your saved choices."),
    ];
  }
  if (view === "free") return [
    step("#free", "Tell us your story idea", "Describe your characters, setting, events or style in your own words."),
    step("#free-generate", "Generate when ready", "Write your brief and generate. No required question count."),
  ];
  if (view === "saved") return [
    step("#app .saved-tabs", "Revisit your work", "Find drafts, completed stories or restore deleted records."),
    step("#saved-filter-form", "Find a particular story", "Filter by mode or status, or search by keyword."),
    step("#app .saved-card .record-actions", "Read, review or download", "View choices or prompts, read, download or delete."),
  ];
  return [];
}

export function createOnboarding({ navigate, getContext, isReady, beforeVisibilityChange }) {
  const toolbar = document.getElementById?.("tour-toolbar");
  const overlay = document.getElementById?.("tour-overlay");
  // Older cached shells must still be able to open the main application.
  if (!toolbar || !overlay) return { sync() {}, open() {}, isShowing: () => false };

  const card = overlay.querySelector(".tour-card");
  const highlight = overlay.querySelector(".tour-highlight");
  const title = card.querySelector("#tour-title");
  const copy = card.querySelector("#tour-copy");
  const stepLabel = card.querySelector("#tour-step-label");
  const dots = card.querySelector("#tour-dots");
  const next = card.querySelector('[data-tour-action="next"]');
  const back = card.querySelector('[data-tour-action="back"]');
  let view = null;
  let manual = false;
  let closed = false;
  let pending = false;
  let showing = false;
  let steps = [];
  let index = 0;
  let frame = 0;
  const inertBefore = new Map();

  function targetFor(item) {
    return item?.targets.map((selector) => document.querySelector(selector)).find(Boolean);
  }

  function setToolbar(visible) {
    toolbar.hidden = !visible;
    document.body.classList.toggle("tour-open", visible);
    toolbar.querySelectorAll("[data-tour-view]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.tourView === view));
    });
  }

  function lockBackground(lock) {
    if (lock) {
      for (const selector of ["body > header", "#page-home-container", "#app"]) {
        const element = document.querySelector(selector);
        if (!element) continue;
        inertBefore.set(element, element.inert);
        element.inert = true;
      }
    } else {
      for (const [element, previous] of inertBefore) element.inert = previous;
      inertBefore.clear();
    }
  }

  function hideCard(restoreFocus = false) {
    if (!showing) return;
    beforeVisibilityChange();
    showing = false;
    overlay.hidden = true;
    lockBackground(false);
    if (restoreFocus) document.getElementById("onboarding-guide")?.focus({ preventScroll: true });
  }

  function closeTour() {
    pending = false;
    closed = true;
    manual = false;
    hideCard(true);
    setToolbar(false);
  }

  function skipSection() {
    pending = false;
    hideCard(true);
    // The tour bar remains available; other pages can still show their guides.
  }

  function placeCard(scrollToTarget = false) {
    if (!showing || document.querySelector("dialog[open]")) return;
    const target = targetFor(steps[index]);
    if (!target) return;
    const edge = 14;
    const gap = 15;
    const padding = 7;
    const rightEdge = window.innerWidth - edge;
    const bottomEdge = toolbar.hidden
      ? window.innerHeight - edge
      : toolbar.getBoundingClientRect().top - 10;
    let rect = target.getBoundingClientRect();
    if (scrollToTarget && (rect.top < edge || rect.bottom > bottomEdge)) {
      target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      rect = target.getBoundingClientRect();
    }
    const clamp = (value, min, max) => Math.max(min, Math.min(Math.max(min, max), value));
    const x = clamp(rect.left - padding, edge, rightEdge - 10);
    const y = clamp(rect.top - padding, edge, bottomEdge - 10);
    const right = clamp(rect.right + padding, x + 10, rightEdge);
    const bottom = clamp(rect.bottom + padding, y + 10, bottomEdge);
    Object.assign(highlight.style, {
      left: `${x}px`, top: `${y}px`, width: `${right - x}px`, height: `${bottom - y}px`,
    });

    const width = card.offsetWidth;
    const height = card.offsetHeight;
    let side, left, top, arrow;
    if (bottom + height + gap <= bottomEdge) {
      side = "below";
      left = clamp(x, edge, rightEdge - width);
      top = bottom + gap;
      arrow = clamp((x + right) / 2 - left, 18, width - 24);
    } else if (y - height - gap >= edge) {
      side = "above";
      left = clamp(x, edge, rightEdge - width);
      top = y - height - gap;
      arrow = clamp((x + right) / 2 - left, 18, width - 24);
    } else if (right + width + gap <= rightEdge) {
      side = "right";
      left = right + gap;
      top = clamp(y, edge, bottomEdge - height);
      arrow = clamp((y + bottom) / 2 - top, 18, height - 22);
    } else if (x - width - gap >= edge) {
      side = "left";
      left = x - width - gap;
      top = clamp(y, edge, bottomEdge - height);
      arrow = clamp((y + bottom) / 2 - top, 18, height - 22);
    } else {
      side = "floating";
      left = clamp(rightEdge - width, edge, rightEdge - width);
      top = clamp(bottomEdge - height, edge, bottomEdge - height);
      arrow = 24;
    }
    card.dataset.side = side;
    Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
    card.style.setProperty("--tour-arrow", `${arrow}px`);
  }

  function showStep() {
    const current = steps[index];
    if (!current) return skipSection();
    title.textContent = current.title;
    copy.textContent = current.copy;
    stepLabel.textContent = `${index + 1} / ${steps.length}`;
    dots.innerHTML = steps.map((_, i) => `<span class="${i === index ? "current" : i < index ? "done" : ""}"></span>`).join("");
    back.hidden = index === 0;
    next.textContent = index === steps.length - 1 ? "Done ✓" : "Next →";
    placeCard(true);
    card.focus({ preventScroll: true });
  }

  function start() {
    if (!TOUR_VIEWS.has(view) || !isReady() || document.querySelector("dialog[open]")) return;
    steps = guideSteps(view, getContext()).filter(targetFor);
    if (!steps.length) {
      pending = false;
      return;
    }
    pending = false;
    index = 0;
    setToolbar(true);
    if (!showing) {
      beforeVisibilityChange();
      showing = true;
      overlay.hidden = false;
      lockBackground(true);
    }
    showStep();
  }

  function schedule() {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (pending) start();
      else if (showing) placeCard(true);
    });
  }

  function sync(nextView) {
    if (nextView !== view) {
      hideCard();
      view = nextView;
      pending = !closed && TOUR_VIEWS.has(view) && (view !== "home" || manual);
      setToolbar(pending);
    }
    // Re-rendering a question must not restart a skipped or completed guide.
    schedule();
  }

  function open() {
    if (!TOUR_VIEWS.has(view)) return;
    manual = true;
    closed = false;
    pending = true;
    setToolbar(true);
    schedule();
  }

  function goTo(nextView) {
    hideCard();
    manual = true;
    closed = false;
    pending = true;
    // The application's existing navigation preserves the in-progress record.
    if (view !== nextView) navigate(nextView);
    else schedule();
  }

  toolbar.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.tourView) goTo(button.dataset.tourView);
    else if (button.dataset.tourAction === "replay") goTo("home");
    else if (button.dataset.tourAction === "close") closeTour();
  });
  card.addEventListener("click", (event) => {
    const action = event.target.closest("button")?.dataset.tourAction;
    if (action === "skip") skipSection();
    else if (action === "back" && index > 0) { index--; showStep(); }
    else if (action === "next") {
      if (index === steps.length - 1) skipSection();
      else { index++; showStep(); }
    }
  });
  document.addEventListener("keydown", (event) => {
    if (document.querySelector("dialog[open]")) return;
    if (event.key === "Escape" && (showing || !toolbar.hidden)) closeTour();
    if (event.key !== "Tab" || !showing) return;
    const focusable = [...card.querySelectorAll("button:not([hidden])"), ...toolbar.querySelectorAll("button")];
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === card)) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first?.focus();
    }
  });
  // Native waiting and category-reminder dialogs take priority over the tour.
  document.addEventListener("close", schedule, true);
  window.addEventListener("resize", () => placeCard());
  window.addEventListener("scroll", () => placeCard(), { passive: true });

  return { sync, open, isShowing: () => showing };
}
