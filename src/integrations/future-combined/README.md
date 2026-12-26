# Future combined-product integration boundary

This folder is intentionally dormant in the standalone Multipuzzle Studio.

## Product boundary

Multipuzzle Studio owns puzzle artwork placement, silhouette handling, inner puzzle geometry, puzzle composition, preview and puzzle exports. It does **not** enforce a per-piece paint-color budget and does **not** prepare laser-machine production files.

A future, separately scoped combined product may connect three independently versioned capabilities:
- Colovario digitization / paint-by-number workflow.
- Multipuzzle puzzle design and geometry.
- Laser-cut manufacturing preparation.

## Dormant adapters

- `artworkColorSegmentation.ts`: optional future artwork quantization adapter. Its three-color-per-piece setting belongs only to the future combined product. It must not be imported by the standalone Studio.
- `manufacturingPreflight.ts`: optional future laser/manufacturing validation adapter. Machine profiles, kerf compensation, cut ordering and device-specific output must remain outside the standalone Studio.

## Integration contract

The future host application should connect these modules through explicit, versioned contracts rather than importing them into Multipuzzle's core:
1. A versioned puzzle geometry snapshot from Multipuzzle.
2. A separate artwork/piece-mask payload for paint segmentation.
3. A target-machine profile for laser preflight and export.
4. Explicit user opt-in and validation at each hand-off.

No adapter in this folder is part of the standalone Studio's runtime path. Do not add imports from `src/App.tsx` or core puzzle generation into this folder's reverse direction. Do not treat a preflight result as machine certification.
