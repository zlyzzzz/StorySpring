import test from "node:test";
import assert from "node:assert/strict";
import { guideSteps, createOnboarding } from "../onboarding.js";

const context = {
  overall: { completed: 5, total: 14, remaining: 9 },
  category: { completed: 1, total: 2, remaining: 1 },
};

test("The guided tour has four essential steps and uses the actual progress", () => {
  const steps = guideSteps("question", context);
  assert.equal(steps.length, 4);
  assert.match(steps[0].title, /14 core answers/);
  assert.match(steps[1].title, /2 core answers/);
  assert.match(steps[1].copy, /1 \/ 2/);
  assert.match(steps[2].copy, /Current selection/);
  assert.match(steps[3].title, /story map/);
  assert.match(guideSteps("question", { ...context, category: { completed: 2, total: 2, remaining: 0 } })[1].copy, /Core answers complete/);
  assert.equal(guideSteps("home").length, 3);
  assert.equal(guideSteps("free").length, 2);
  assert.equal(guideSteps("saved").length, 3);
  assert.deepEqual(guideSteps("review"), []);
});

// Exercise the actual controller without altering the browser's real story library.
test("Tour starts on entry, skips one section, replays Home and closes until reopened", (t) => {
  const original = Object.fromEntries(["document", "window", "requestAnimationFrame", "cancelAnimationFrame"].map((key) => [key, globalThis[key]]));
  t.after(() => Object.assign(globalThis, original));
  const elements = new Map();
  const frames = new Map();
  let nextFrame = 0;
  let nativeDialogOpen = false;
  let activeView = "home";
  let visibilityChanges = 0;
  function element(key) {
    if (elements.has(key)) return elements.get(key);
    const events = new Map();
    const el = {
      hidden: false, inert: false, innerHTML: "", textContent: "", dataset: {},
      offsetWidth: 340, offsetHeight: 225,
      style: { setProperty() {} }, classList: { toggle() {} },
      addEventListener(type, handler) { events.set(type, handler); },
      click(dataset) { events.get("click")?.({ target: { closest: () => ({ dataset }) } }); },
      querySelector: (selector) => element(selector), querySelectorAll: () => [],
      setAttribute() {}, scrollIntoView() {}, focus() {},
      getBoundingClientRect() { return { top: key === "#tour-toolbar" ? 850 : 100, bottom: 150, left: 300, right: 800 }; },
    };
    elements.set(key, el);
    return el;
  }
  const toolbar = element("#tour-toolbar");
  const overlay = element("#tour-overlay");
  const card = element(".tour-card");
  toolbar.hidden = overlay.hidden = true;
  globalThis.document = {
    getElementById: (id) => element(`#${id}`),
    querySelector: (selector) => selector === "dialog[open]" ? (nativeDialogOpen ? {} : null) : element(selector),
    body: element("body"), addEventListener() {},
  };
  globalThis.window = { innerWidth: 1440, innerHeight: 900, addEventListener() {} };
  globalThis.requestAnimationFrame = (callback) => { frames.set(++nextFrame, callback); return nextFrame; };
  globalThis.cancelAnimationFrame = (id) => frames.delete(id);
  function flush() {
    while (frames.size) {
      const queued = [...frames.values()];
      frames.clear();
      queued.forEach((callback) => callback());
    }
  }
  const controller = createOnboarding({
    navigate(view) { activeView = view; controller.sync(view); },
    getContext: () => context,
    isReady: () => true,
    beforeVisibilityChange: () => visibilityChanges++,
  });

  controller.sync("home"); flush();
  assert.equal(toolbar.hidden, true);
  assert.equal(controller.isShowing(), false);

  // A new editor shows the guide automatically; a native modal takes priority.
  nativeDialogOpen = true;
  activeView = "question";
  controller.sync(activeView); flush();
  assert.equal(controller.isShowing(), false);
  nativeDialogOpen = false;
  controller.sync(activeView); flush();
  assert.equal(controller.isShowing(), true);
  assert.equal(element("#tour-step-label").textContent, "1 / 4");
  card.click({ tourAction: "next" });
  assert.equal(element("#tour-step-label").textContent, "2 / 4");
  card.click({ tourAction: "back" });
  assert.equal(element("#tour-step-label").textContent, "1 / 4");

  card.click({ tourAction: "skip" });
  assert.equal(controller.isShowing(), false);
  assert.equal(toolbar.hidden, false);
  controller.sync("question"); flush();
  assert.equal(controller.isShowing(), false);
  toolbar.click({ tourView: "free" }); flush();
  assert.equal(activeView, "free");
  assert.equal(element("#tour-step-label").textContent, "1 / 2");
  toolbar.click({ tourAction: "replay" }); flush();
  assert.equal(activeView, "home");
  assert.equal(element("#tour-step-label").textContent, "1 / 3");
  toolbar.click({ tourAction: "close" });
  assert.equal(overlay.hidden, true);
  assert.equal(toolbar.hidden, true);
  activeView = "saved";
  controller.sync(activeView); flush();
  assert.equal(controller.isShowing(), false);
  controller.open(); flush();
  assert.equal(controller.isShowing(), true);
  assert.equal(element("#tour-step-label").textContent, "1 / 3");
  assert.ok(visibilityChanges >= 6);
});
