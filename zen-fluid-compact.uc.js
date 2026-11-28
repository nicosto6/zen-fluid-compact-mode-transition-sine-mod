(() => {
  if (globalThis.__zenSmoothCompactV2) return;
  globalThis.__zenSmoothCompactV2 = true;

  const DURATION_MS = 450;
  let lastCompact = null;
  let hoverLeftEdge = false;
  let snapshot = new Map();

  // Onda easeInOutSine: parte piano, accelera al centro, frena dolce
  const waveEase = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

  function getCompactState() {
    const root = document.documentElement;
    return (
      root.getAttribute("zen-compact-mode") === "true" ||
      root.hasAttribute("zen-compact-mode") && root.getAttribute("zen-compact-mode") !== "false"
    );
  }

  // Prende sidebar, barra superiore e icone visibili (esclusi i preferiti)
  function getElements() {
    const selectors = [
      "#sidebar-box",
      "#zen-sidebar-main-wrapper",
      "#nav-bar",
      "#TabsToolbar",
      "#nav-bar toolbarbutton",
      "#TabsToolbar toolbarbutton",
      "#PanelUI-button"
    ];
    return Array.from(document.querySelectorAll(selectors.join(","))).filter((el) => {
      if (el.closest && el.closest("#PersonalToolbar")) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  function takeSnapshot() {
    snapshot.clear();
    for (const el of getElements()) {
      const r = el.getBoundingClientRect();
      snapshot.set(el, { x: r.left, y: r.top, w: r.width });
    }
  }

  function runWaveAnimation() {
    if (hoverLeftEdge || snapshot.size === 0) return;

    const steps = 28;
    const currentEls = getElements();

    for (const el of currentEls) {
      const prev = snapshot.get(el);
      if (!prev) continue;

      const next = el.getBoundingClientRect();
      const dx = prev.x - next.left;
      const dy = prev.y - next.top;

      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;

      const frames = [];
      for (let i = 0; i <= steps; i++) {
        const p = i / steps;
        const eased = waveEase(p);
        const rem = 1 - eased;
        frames.push({
          transform: `translate(${(dx * rem).toFixed(1)}px, ${(dy * rem).toFixed(1)}px)`,
          offset: p
        });
      }

      el.animate(frames, {
        duration: DURATION_MS,
        easing: "linear",
        fill: "none"
      });
    }

    snapshot.clear();
  }

  // Cattura prima che parta il toggle (click o scorciatoia)
  window.addEventListener("mousedown", () => {
    if (!hoverLeftEdge) takeSnapshot();
  }, true);

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) && !hoverLeftEdge) {
      takeSnapshot();
    }
  }, true);

  // Ignora l'animazione quando richiami la barra col cursore sul bordo sinistro
  window.addEventListener("mousemove", (e) => {
    hoverLeftEdge = getCompactState() && e.clientX <= 12;
  }, { passive: true, capture: true });

  const obs = new MutationObserver(() => {
    const now = getCompactState();
    if (lastCompact === null) {
      lastCompact = now;
      return;
    }
    if (now !== lastCompact) {
      lastCompact = now;
      // Due rAF permettono a Zen di applicare il nuovo layout prima di invertire lo spostamento
      requestAnimationFrame(() => {
        requestAnimationFrame(() => runWaveAnimation());
      });
    }
  });

  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["zen-compact-mode"]
  });
})();
