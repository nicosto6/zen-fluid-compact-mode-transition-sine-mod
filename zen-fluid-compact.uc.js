(() => {
  if (globalThis.__zenSmoothCompactLoaded) return;
  globalThis.__zenSmoothCompactLoaded = true;

  const DURATION_MS = 450;
  let lastCompactState = null;
  let isPointerHovering = false;
  let capturedRects = new Map();

  // Curva a onda (easeInOutSine): avvio dolce, centro più rapido, chiusura morbida
  function easeInOutSine(t) {
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  function isCompactModeActive() {
    const root = document.documentElement;
    const val = root.getAttribute("zen-compact-mode");
    return val === "true" || (root.hasAttribute("zen-compact-mode") && val !== "false");
  }

  // Seleziona le icone della barra superiore / header (incluse le 3 icone in alto a sinistra)
  function getTrackedButtons() {
    return Array.from(
      document.querySelectorAll(
        "#navigator-toolbox toolbarbutton, #TabsToolbar toolbarbutton, #nav-bar toolbarbutton, #PanelUI-button"
      )
    ).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < 140;
    });
  }

  function capturePositions() {
    capturedRects.clear();
    for (const el of getTrackedButtons()) {
      const rect = el.getBoundingClientRect();
      capturedRects.set(el, { left: rect.left, top: rect.top });
    }
  }

  function playWaveGlide() {
    if (isPointerHovering || capturedRects.size === 0) return;

    const steps = 30;
    const currentButtons = getTrackedButtons();

    for (const el of currentButtons) {
      const prev = capturedRects.get(el);
      if (!prev) continue;

      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;

      // Applica l'animazione solo se l'icona si è effettivamente spostata
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;

      const keyframes = [];
      for (let i = 0; i <= steps; i++) {
        const p = i / steps;
        const e = easeInOutSine(p);
        const inv = 1 - e;
        keyframes.push({
          transform: `translate(${(dx * inv).toFixed(2)}px, ${(dy * inv).toFixed(2)}px)`,
          offset: p
        });
      }

      el.animate(keyframes, {
        duration: DURATION_MS,
        easing: "linear",
        fill: "none"
      });
    }

    capturedRects.clear();
  }

  // Cattura la posizione appena prima che parta il toggle (click o scorciatoia)
  document.addEventListener("pointerdown", () => {
    if (!isPointerHovering) capturePositions();
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) {
      if (!isPointerHovering) capturePositions();
    }
  }, true);

  // Evita l'animazione quando si passa solo il mouse sul bordo/toolbox in compact mode
  document.addEventListener("pointerenter", (e) => {
    if (e.target && e.target.closest && e.target.closest("#navigator-toolbox, #sidebar-box")) {
      isPointerHovering = true;
    }
  }, true);

  document.addEventListener("pointerleave", (e) => {
    if (e.target && e.target.closest && e.target.closest("#navigator-toolbox, #sidebar-box")) {
      isPointerHovering = false;
    }
  }, true);

  const observer = new MutationObserver(() => {
    const current = isCompactModeActive();
    if (lastCompactState === null) {
      lastCompactState = current;
      return;
    }
    if (current !== lastCompactState) {
      lastCompactState = current;
      // Attende il frame in cui Zen ha calcolato la nuova posizione del layout
      requestAnimationFrame(() => {
        playWaveGlide();
      });
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["zen-compact-mode"]
  });
})();
