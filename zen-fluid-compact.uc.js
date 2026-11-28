// Zen Fluid Compact — Zen Browser 1.24.3b
// Intercepts only the two native sidebar animations used by animateCompactMode().
// Hover expansion, hover collapse, toolbar flash and other motion animations are untouched.

(() => {
  "use strict";

  const PATCH_KEY = "__zenFluidCompactPatch_v1";
  const DURATION_SECONDS = 0.72;
  const EASING = "easeInOut";

  if (window[PATCH_KEY]) {
    return;
  }

  let attempts = 0;
  let retryTimer = null;

  function installPatch() {
    const manager = window.gZenCompactModeManager;
    const motion = window.gZenUIManager && window.gZenUIManager.motion;

    if (
      !manager ||
      typeof manager.animateCompactMode !== "function" ||
      !motion ||
      typeof motion.animate !== "function"
    ) {
      attempts += 1;

      // Sine can evaluate a userChrome script before Zen has finished
      // constructing its compact-mode manager. Retry briefly during startup.
      if (attempts < 80) {
        retryTimer = window.setTimeout(installPatch, 250);
      } else {
        console.warn(
          "[Zen Fluid Compact] Could not find Zen's compact-mode animation API."
        );
      }
      return;
    }

    const originalCompactAnimation = manager.animateCompactMode;

    if (originalCompactAnimation.__zenFluidCompactPatched) {
      return;
    }

    function patchedCompactAnimation(...args) {
      const currentMotion =
        window.gZenUIManager && window.gZenUIManager.motion;

      if (!currentMotion || typeof currentMotion.animate !== "function") {
        return originalCompactAnimation.apply(this, args);
      }

      const originalMotionAnimate = currentMotion.animate;

      // This interception exists only for the synchronous duration of
      // Zen's animateCompactMode() call. Zen invokes motion.animate()
      // synchronously inside that function's Promise executor.
      currentMotion.animate = function (element, keyframes, options) {
        const isNativeCompactSidebarAnimation =
          element === manager.sidebar &&
          document.documentElement.hasAttribute("zen-compact-animating") &&
          keyframes &&
          (
            Object.prototype.hasOwnProperty.call(keyframes, "marginLeft") ||
            Object.prototype.hasOwnProperty.call(keyframes, "marginRight")
          );

        if (!isNativeCompactSidebarAnimation) {
          return originalMotionAnimate.apply(this, arguments);
        }

        const smoothOptions = {
          ...(options || {}),
          ease: EASING,
          duration: DURATION_SECONDS,
          type: "spring",
          bounce: 0
        };

        return originalMotionAnimate.call(
          this,
          element,
          keyframes,
          smoothOptions
        );
      };

      try {
        return originalCompactAnimation.apply(this, args);
      } finally {
        // Restore immediately: no global animation API override remains
        // while the actual animation is running.
        currentMotion.animate = originalMotionAnimate;
      }
    }

    patchedCompactAnimation.__zenFluidCompactPatched = true;
    manager.animateCompactMode = patchedCompactAnimation;

    window[PATCH_KEY] = {
      manager,
      originalCompactAnimation,
      patchedCompactAnimation
    };

    console.info(
      `[Zen Fluid Compact] Active: ${Math.round(DURATION_SECONDS * 1000)} ms, ${EASING}.`
    );
  }

  installPatch();

  window.addEventListener(
    "unload",
    () => {
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }

      const state = window[PATCH_KEY];
      if (
        state &&
        state.manager.animateCompactMode === state.patchedCompactAnimation
      ) {
        state.manager.animateCompactMode = state.originalCompactAnimation;
      }

      delete window[PATCH_KEY];
    },
    { once: true }
  );
})();
