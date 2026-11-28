# Zen Fluid Compact

Sine mod for Zen Browser 1.24.3b (Firefox 160.0.1).

## What it changes
- Changes the native Compact Mode sidebar toggle animation to 720 ms.
- Uses Zen's `easeInOut` curve.
- Keeps the native spring type with zero bounce.
- Intercepts only `gZenCompactModeManager.animateCompactMode()` calls that animate the sidebar's margin.
- Does not change hover expansion/collapse, edge-triggered reveal, toolbar flash, or unrelated animations.

## Install
1. Open Zen Settings → Sine Mods.
2. Add this folder as a local Sine mod, or publish the folder as a GitHub repository and install that repository URL through Sine.
3. Enable the mod and restart Zen if Sine requests it.

Folder structure:
- `theme.json`
- `JS/zen-fluid-compact.uc.js`

If your Sine build only accepts GitHub repository URLs, upload these two files to a new public GitHub repository and paste that repository URL into Sine.

## Tuning
In `JS/zen-fluid-compact.uc.js`:
- `DURATION_SECONDS = 0.72` controls duration.
- `EASING = "easeInOut"` controls the curve.

The script is intentionally limited to the native Compact Mode sidebar animation.
