(() => {
  if (globalThis.__zenSmoothCompactLoaded) return;
  globalThis.__zenSmoothCompactLoaded = true;

  const DURATION_MS = 420;
  let lastCompactState = null;
  let isPointerHoveringCompact = false;

  // Curva a onda pura (easeInOutSine): avvio dolce, centro fluido, chiusura morbida
  function easeInOutSine(t) {
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  function animateWave(el, fromTransform, toTransform, fromOpacity, toOpacity) {
    if (!el || typeof el.animate !== "function") return;

    const steps = 24;
    const keyframes = [];
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const e = easeInOutSine(p);
      const op = fromOpacity + (toOpacity - fromOpacity) * e;
      keyframes.push({
        opacity: op,
        offset: p
      });
    }

    el.animate(keyframes, {
      duration: DURATION_MS,
      easing: "linear",
      fill: "none"
    });
  }

  function isCompactModeActive() {
    const root = document.documentElement;
    return (
      root.getAttribute("zen-compact-mode") === "true" ||
      root.hasAttribute("zen-compact-mode") && root.getAttribute("zen-compact-mode") !== "false"
    );
  }

  function getTargets() {
    const navButtons = Array.from(
      document.querySelectorAll("#nav-bar-customization-target > toolbarbutton, #PanelUI-button")
    );
    const bookmarks = document.getElementById("PersonalToolbar");
    return { navButtons, bookmarks };
  }

  function onCompactToggle(enteringCompact) {
    if (isPointerHoveringCompact) return;

    const { navButtons, bookmarks } = getTargets();

    // Animazione a onda sull'opacità delle icone senza spostarle dal loro posto
    for (const btn of navButtons) {
      animateWave(
        btn,
        null,
        null,
        enteringCompact ? 1 : 0.82,
        enteringCompact ? 0.82 : 1
      );
    }

    if (bookmarks) {
      animateWave(
        bookmarks,
        null,
        null,
        enteringCompact ? 1 : 0.7,
        enteringCompact ? 0.7 : 1
      );
    }
  }

  // Traccia quando il cursore entra/esce dal bordo/toolbox in Compact Mode
  document.addEventListener("pointerenter", (e) => {
    if (e.target && e.target.closest && e.target.closest("#navigator-toolbox")) {
      isPointerHoveringCompact = true;
    }
  }, true);

  document.addEventListener("pointerleave", (e) => {
    if (e.target && e.target.closest && e.target.closest("#navigator-toolbox")) {
      isPointerHoveringCompact = false;
    }
  }, true);

  // Osserva il cambio dell'attributo di Compact Mode su documentElement
  const observer = new MutationObserver(() => {
    const current = isCompactModeActive();
    if (lastCompactState === null) {
      lastCompactState = current;
      return;
    }
    if (current !== lastCompactState) {
      lastCompactState = current;
      onCompactToggle(current);
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["zen-compact-mode"]
  });
})();
